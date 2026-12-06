import { chromium } from "playwright";

const baseUrl = process.env.INSTRUMENT_BASE_URL || "http://127.0.0.1:4173/instrument-3d/";
const browser = await chromium.launch({
  headless: true,
  args: [
    "--enable-webgl",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader"
  ]
});

async function verifyVerticalScrollFromCanvas(page, frame = page) {
  const canvas = frame.locator("#viewer canvas").first();
  await canvas.scrollIntoViewIfNeeded();
  const bounds = await canvas.boundingBox();
  const viewport = page.viewportSize();
  if (!bounds || !viewport) throw new Error("Could not locate the mobile 3D canvas for the scroll gesture test.");

  // Use the open right side of the canvas, away from the mobile toolbar and
  // the bottom component panel, then swipe vertically as a phone user would.
  const x = bounds.x + Math.min(bounds.width * 0.86, bounds.width - 24);
  const startY = Math.min(bounds.y + (bounds.height >= 1000 ? 620 : 520), viewport.height - 45);
  const endY = Math.max(35, startY - 180);
  if (startY - endY < 100) throw new Error("The mobile canvas does not have enough visible room for a vertical scroll test.");

  const before = await page.evaluate(() => window.scrollY);
  const client = await page.context().newCDPSession(page);
  try {
    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ id: 1, x, y: startY, radiusX: 4, radiusY: 4, force: 1 }]
    });
    for (let step = 1; step <= 4; step += 1) {
      const y = startY + (endY - startY) * step / 4;
      await client.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ id: 1, x, y, radiusX: 4, radiusY: 4, force: 1 }]
      });
    }
    await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  } finally {
    await client.detach();
  }
  await page.waitForTimeout(250);
  const after = await page.evaluate(() => window.scrollY);
  if (after <= before + 12) {
    throw new Error(`A vertical swipe on the mobile 3D canvas did not scroll the page (before=${before}, after=${after}).`);
  }
  return { before, after, scrollDelta: after - before };
}

async function runViewportCheck(name, options) {
  const pageErrors = [];
  const consoleErrors = [];
  const failedRequests = [];
  const assetResponses = new Map();
  const moduleResponses = new Map();
  const context = await browser.newContext(options);
  const page = await context.newPage();

  page.on("pageerror", error => pageErrors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("requestfailed", request => {
    failedRequests.push({ url: request.url(), error: request.failure()?.errorText || "request failed" });
  });
  page.on("response", response => {
    const url = response.url();
    if (url.includes("/instrument-3d/assets/rigged_violin.glb") ||
        url.includes("/instrument-3d/assets/creator-review.json")) {
      assetResponses.set(url, response.status());
    }
    if (/cdn\.jsdelivr\.net|viewer\.js/.test(url)) {
      moduleResponses.set(url, response.status());
    }
  });

  try {
    const response = await page.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: 30000 });
    if (!response || response.status() !== 200) {
      throw new Error(`${name}: route returned HTTP ${response?.status() ?? "no response"}.`);
    }

    // Component groups are intentionally built on first component interaction.
    await page.waitForFunction(() => {
      const status = document.querySelector("#model-status")?.textContent || "";
      return status.includes("MODEL LOADED") ||
             status.includes("MODEL ASSET PENDING") ||
             status.includes("GLB COULD NOT BE READ");
    }, undefined, { timeout: 60000 });

    const beforeBuild = await page.evaluate(() => ({
      modelStatus: document.querySelector("#model-status")?.textContent?.trim() || "",
      explodeDisabled: document.querySelector("#explode-btn")?.disabled ?? true,
      canvasCount: document.querySelectorAll("#viewer canvas").length,
      canvasTouchAction: getComputedStyle(document.querySelector("#viewer canvas")).touchAction
    }));

    if (options.hasTouch && beforeBuild.canvasTouchAction !== "pan-y") {
      throw new Error(`${name}: touch canvas must allow native vertical scrolling; received ${beforeBuild.canvasTouchAction}.`);
    }
    if (!beforeBuild.modelStatus.includes("MODEL LOADED") || beforeBuild.explodeDisabled || beforeBuild.canvasCount < 1) {
      throw new Error(`${name}: model did not reach the interactive state. Diagnostics: ` +
        JSON.stringify({ beforeBuild, assetResponses: Object.fromEntries(assetResponses), moduleResponses: Object.fromEntries(moduleResponses), failedRequests, pageErrors, consoleErrors }));
    }

    const explode = page.locator("#explode-btn");
    if (options.hasTouch) await explode.tap();
    else await explode.click();

    await page.waitForFunction(() => {
      const status = document.querySelector("#model-status")?.textContent || "";
      return status.includes("CANDIDATE COMPONENTS READY") ||
             status.includes("COMPONENT MAP DOES NOT MATCH") ||
             status.includes("COMPONENT SPLIT REQUIRES");
    }, undefined, { timeout: 90000 });

    const assemblyStatus = await page.locator("#model-status").innerText();
    if (!assemblyStatus.includes("CANDIDATE COMPONENTS READY")) {
      throw new Error(`${name}: candidate assembly did not become ready. Status: ${assemblyStatus}`);
    }

    const assemble = page.locator("#assemble-btn");
    if (options.hasTouch) await assemble.tap();
    else await assemble.click();

    await page.waitForFunction(() => {
      const state = document.querySelector("#creator-review-state")?.textContent || "";
      return state.includes("Published creator review loaded");
    }, undefined, { timeout: 30000 });

    const review = await page.evaluate(() => {
      const cards = [...document.querySelectorAll("#creator-review-list .creator-review-card")];
      const confirmed = cards.filter(card => card.querySelector("select")?.value === "confirmed").length;
      const root = document.documentElement;
      return {
        reviewStatus: document.querySelector("#creator-review-state")?.textContent?.trim() || "",
        reviewProgress: document.querySelector("#creator-review-progress")?.textContent?.trim() || "",
        candidateCards: cards.length,
        confirmedCards: confirmed,
        assembledControlEnabled: !document.querySelector("#assemble-btn")?.disabled,
        attributionVisibleInDocument: document.body.innerText.includes("AGUNG.IHACKSTUFF"),
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        mobileBreakpointActive: window.matchMedia("(max-width: 700px)").matches,
        horizontalOverflowPx: Math.max(0, root.scrollWidth - root.clientWidth)
      };
    });

    if (review.candidateCards !== 17 || review.confirmedCards !== 17) {
      throw new Error(`${name}: expected 17 confirmed component cards, received ${review.confirmedCards}/${review.candidateCards}.`);
    }
    if (!review.reviewProgress.includes("17 / 17")) {
      throw new Error(`${name}: unexpected creator-review progress: ${review.reviewProgress}`);
    }
    if (!review.attributionVisibleInDocument) {
      throw new Error(`${name}: model attribution is missing.`);
    }
    if (review.horizontalOverflowPx > 2) {
      throw new Error(`${name}: page has ${review.horizontalOverflowPx}px of horizontal overflow at ${review.viewportWidth}px.`);
    }
    if (name === "mobile" && !review.mobileBreakpointActive) {
      throw new Error("Mobile check did not activate the mobile CSS breakpoint.");
    }

    const glbStatus = [...assetResponses.entries()].find(([url]) => url.endsWith("/rigged_violin.glb"))?.[1];
    const reviewAssetStatus = [...assetResponses.entries()].find(([url]) => url.endsWith("/creator-review.json"))?.[1];
    if (glbStatus !== 200) throw new Error(`${name}: GLB asset returned HTTP ${glbStatus ?? "not requested"}.`);
    if (reviewAssetStatus !== 200) throw new Error(`${name}: creator-review asset returned HTTP ${reviewAssetStatus ?? "not requested"}.`);

    const summary = page.locator("#creator-review > summary");
    if (options.hasTouch) await summary.tap();
    else await summary.click();
    const inspect = page.locator(".creator-review-inspect").first();
    if (options.hasTouch) await inspect.tap();
    else await inspect.click();

    const verticalScroll = options.hasTouch
      ? await verifyVerticalScrollFromCanvas(page)
      : null;

    if (pageErrors.length) {
      throw new Error(`${name}: browser runtime error(s): ${pageErrors.join(" | ")}`);
    }
    if (failedRequests.length) {
      throw new Error(`${name}: failed network request(s): ${JSON.stringify(failedRequests)}`);
    }

    return {
      viewport: name,
      result: "PASS",
      modelStatus: assemblyStatus,
      ...review,
      verticalScrollFromCanvas: verticalScroll,
      glbHttpStatus: glbStatus,
      reviewHttpStatus: reviewAssetStatus,
      componentBuildTriggeredBy: options.hasTouch ? "Explode parts (touch tap)" : "Explode parts (click)",
      assembleInteraction: "PASS",
      inspectInteraction: "PASS",
      runtimePageErrors: pageErrors.length,
      consoleErrors
    };
  } finally {
    await context.close();
  }
}


async function runHomepageEmbedCheck(name, options) {
  const pageErrors = [];
  const consoleErrors = [];
  const failedInstrumentRequests = [];
  const assetResponses = new Map();
  const context = await browser.newContext(options);
  const page = await context.newPage();
  const homepageUrl = new URL("/", baseUrl).href;

  page.on("pageerror", error => pageErrors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("requestfailed", request => {
    if (request.url().includes("/instrument-3d/")) {
      failedInstrumentRequests.push({
        url: request.url(),
        error: request.failure()?.errorText || "request failed"
      });
    }
  });
  page.on("response", response => {
    const url = response.url();
    if (url.includes("/instrument-3d/assets/rigged_violin.glb") ||
        url.includes("/instrument-3d/assets/creator-review.json")) {
      assetResponses.set(url, response.status());
    }
  });

  try {
    const response = await page.goto(homepageUrl, { waitUntil: "domcontentloaded", timeout: 30000 });
    if (!response || response.status() !== 200) {
      throw new Error(`${name}: artist homepage returned HTTP ${response?.status() ?? "no response"}.`);
    }

    const iframeLocator = page.locator("#instrument-3d-embed-frame");
    await iframeLocator.waitFor({ state: "attached", timeout: 15000 });
    await iframeLocator.scrollIntoViewIfNeeded();
    const iframeHandle = await iframeLocator.elementHandle();
    const frame = await iframeHandle?.contentFrame();
    if (!frame) throw new Error(`${name}: the homepage's 3D viewer iframe did not attach.`);

    await frame.waitForFunction(() => {
      const status = document.querySelector("#model-status")?.textContent || "";
      return status.includes("MODEL LOADED") ||
             status.includes("MODEL ASSET PENDING") ||
             status.includes("GLB COULD NOT BE READ");
    }, undefined, { timeout: 60000 });

    const placement = await page.evaluate(async () => {
      const section = document.querySelector("#instrument");
      const iframe = document.querySelector("#instrument-3d-embed-frame");
      const rect = iframe?.getBoundingClientRect();
      return {
        iframeInsideInstrumentSection: Boolean(section && iframe && section.contains(iframe)),
        iframeVisible: Boolean(rect && rect.width > 0 && rect.height > 0),
        iframeWidth: rect?.width || 0,
        iframeHeight: rect?.height || 0,
        iframeSource: iframe?.getAttribute("src") || "",
        creditVisible: Boolean(document.querySelector(".instrument-3d-embed-credit")?.innerText.includes("AGUNG.IHACKSTUFF")),
        introVisible: Boolean(section?.querySelector("#instrument-intro")),
        labVisible: Boolean(section?.querySelector("#instrument-3d-lab")),
        legacy2DCount: section?.querySelectorAll(".instrument-stage,.instrument-svg,.instrument-photo-layer,[data-instrument-detail],.instrument-motion-toggle").length || 0,
        pageTitle: document.title,
        canonicalUrl: document.querySelector('link[rel="canonical"]')?.href || "",
        description: document.querySelector('meta[name="description"]')?.content || "",
        robots: document.querySelector('meta[name="robots"]')?.content || "",
        structuredData: [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap(script => {
          try {
            const value = JSON.parse(script.textContent || "{}");
            return Array.isArray(value["@graph"]) ? value["@graph"] : [value];
          } catch {
            return [];
          }
        }),
        sitemapStatus: null,
        sitemapText: ""
      };
    });
    const sitemapResponse = await page.request.get(new URL("/sitemap.xml", homepageUrl).href);
    placement.sitemapStatus = sitemapResponse.status();
    placement.sitemapText = await sitemapResponse.text();
    const websiteEntity = placement.structuredData.find(item => item["@type"] === "WebSite");
    const artistEntity = placement.structuredData.find(item => item["@type"] === "Person");
    if (!placement.iframeInsideInstrumentSection || !placement.iframeVisible ||
        !placement.iframeSource.includes("/instrument-3d/?embed=1") || !placement.creditVisible ||
        !placement.introVisible || !placement.labVisible || placement.legacy2DCount !== 0) {
      throw new Error(`${name}: homepage embed placement or attribution failed: ${JSON.stringify(placement)}`);
    }
    const titleIsArtistOfficialSite = placement.pageTitle.includes("Prince Baidya") &&
      placement.pageTitle.includes("Violin Prince") &&
      placement.pageTitle.includes("Official Artist Website");
    const officialCanonical = placement.canonicalUrl === "https://baidyaprince69-web.github.io/";
    const indexable = /index/i.test(placement.robots) && !/noindex/i.test(placement.robots);
    const clearDescription = placement.description.includes("Prince Baidya") &&
      placement.description.includes("Violin Prince");
    const schemaMatches = websiteEntity?.url === "https://baidyaprince69-web.github.io/" &&
      artistEntity?.name === "Prince Baidya" &&
      artistEntity?.alternateName === "Violin Prince" &&
      artistEntity?.url === "https://baidyaprince69-web.github.io/" &&
      Array.isArray(artistEntity?.sameAs) && artistEntity.sameAs.length >= 5;
    const sitemapHasMainSite = placement.sitemapStatus === 200 &&
      placement.sitemapText.includes("<loc>https://baidyaprince69-web.github.io/</loc>") &&
      placement.sitemapText.includes("<loc>https://baidyaprince69-web.github.io/instrument-3d/</loc>");
    if (!titleIsArtistOfficialSite || !officialCanonical || !indexable ||
        !clearDescription || !schemaMatches || !sitemapHasMainSite) {
      throw new Error(`${name}: primary artist-site SEO signals failed: ${JSON.stringify({
        pageTitle:placement.pageTitle,
        canonicalUrl:placement.canonicalUrl,
        description:placement.description,
        robots:placement.robots,
        websiteEntity,
        artistEntity,
        sitemapStatus:placement.sitemapStatus,
        sitemapHasMainSite
      })}`);
    }

    const embedState = await frame.evaluate(() => ({
      embedMode: document.documentElement.classList.contains("embed-mode"),
      introHidden: getComputedStyle(document.querySelector(".intro")).display === "none",
      closingHidden: getComputedStyle(document.querySelector(".closing")).display === "none",
      canvasCount: document.querySelectorAll("#viewer canvas").length,
      canvasTouchAction: getComputedStyle(document.querySelector("#viewer canvas")).touchAction,
      modelStatus: document.querySelector("#model-status")?.textContent?.trim() || "",
      explodeEnabled: !document.querySelector("#explode-btn")?.disabled,
      labelsEnabled: !document.querySelector("#labels-btn")?.disabled,
      horizontalOverflowPx: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth)
    }));
    if (options.hasTouch && embedState.canvasTouchAction !== "pan-y") {
      throw new Error(`${name}: embedded touch canvas must allow native vertical scrolling; received ${embedState.canvasTouchAction}.`);
    }
    if (!embedState.embedMode || !embedState.introHidden || !embedState.closingHidden ||
        embedState.canvasCount < 1 || !embedState.modelStatus.includes("MODEL LOADED") ||
        !embedState.explodeEnabled || !embedState.labelsEnabled || embedState.horizontalOverflowPx > 2) {
      throw new Error(`${name}: embedded viewer did not reach a clean, responsive model state: ${JSON.stringify(embedState)}`);
    }

    const glbStatus = [...assetResponses.entries()].find(([url]) => url.endsWith("/rigged_violin.glb"))?.[1];
    if (glbStatus !== 200) {
      throw new Error(`${name}: embedded GLB asset returned HTTP ${glbStatus ?? "not requested"}.`);
    }

    if (options.hasTouch) {
      // Verify a real vertical swipe through the embedded canvas scrolls the artist page.
      const verticalScroll = await verifyVerticalScrollFromCanvas(page, frame);

      // Full component assembly and touch interactions are covered by the standalone
      // mobile check above. Here verify that the embedded mobile control remains usable.
      const labels = frame.locator("#labels-btn");
      const before = await labels.getAttribute("aria-pressed");
      await labels.click();
      const after = await labels.getAttribute("aria-pressed");
      await labels.click();
      if (before === after) {
        throw new Error(`${name}: embedded mobile Labels control did not toggle.`);
      }
      if (pageErrors.length || failedInstrumentRequests.length) {
        throw new Error(`${name}: embedded mobile runtime/network failure: ${JSON.stringify({ pageErrors, failedInstrumentRequests })}`);
      }
      return {
        viewport: name,
        result: "PASS",
        location: "Inside homepage #instrument section",
        embedMode: "PASS",
        modelStatus: embedState.modelStatus,
        modelCanvas: "PRESENT",
        responsiveOverflowPx: embedState.horizontalOverflowPx,
        verticalScrollFromCanvas: verticalScroll,
        labelsControl: "CLICK TOGGLE PASS",
        glbHttpStatus: glbStatus,
        touchAssemblyCoverage: "Covered by standalone mobile test",
        runtimePageErrors: pageErrors.length,
        consoleErrors
      };
    }

    const explode = frame.locator("#explode-btn");
    await explode.click();

    await frame.waitForFunction(() => {
      const status = document.querySelector("#model-status")?.textContent || "";
      return status.includes("CANDIDATE COMPONENTS READY") ||
             status.includes("COMPONENT MAP DOES NOT MATCH") ||
             status.includes("COMPONENT SPLIT REQUIRES") ||
             status.includes("COMPONENT SPLIT FAILED");
    }, undefined, { timeout: 90000 });

    const assemblyStatus = await frame.locator("#model-status").innerText();
    if (!assemblyStatus.includes("CANDIDATE COMPONENTS READY")) {
      throw new Error(`${name}: embedded component assembly failed: ${assemblyStatus}`);
    }

    const assemble = frame.locator("#assemble-btn");
    await assemble.click();
    await frame.waitForFunction(() =>
      (document.querySelector("#creator-review-state")?.textContent || "").includes("Published creator review loaded"),
    undefined, { timeout: 30000 });

    const review = await frame.evaluate(() => ({
      progress: document.querySelector("#creator-review-progress")?.textContent?.trim() || "",
      cards: document.querySelectorAll("#creator-review-list .creator-review-card").length,
      confirmed: [...document.querySelectorAll("#creator-review-list .creator-review-card")]
        .filter(card => card.querySelector("select")?.value === "confirmed").length
    }));
    if (!review.progress.includes("17 / 17") || review.cards !== 17 || review.confirmed !== 17) {
      throw new Error(`${name}: embedded viewer did not load all 17 approved component reviews: ${JSON.stringify(review)}`);
    }

    const reviewAssetStatus = [...assetResponses.entries()].find(([url]) => url.endsWith("/creator-review.json"))?.[1];
    if (reviewAssetStatus !== 200) {
      throw new Error(`${name}: embedded creator-review asset returned HTTP ${reviewAssetStatus ?? "not requested"}.`);
    }
    if (pageErrors.length || failedInstrumentRequests.length) {
      throw new Error(`${name}: embedded runtime/network failure: ${JSON.stringify({ pageErrors, failedInstrumentRequests })}`);
    }

    return {
      viewport: name,
      result: "PASS",
      location: "Inside homepage #instrument section",
      layoutSections: ["Instrument overview", "Interactive 3D lab"],
      legacy2DArtwork: "ABSENT",
      embedMode: "PASS",
      modelStatus: assemblyStatus,
      componentReviews: `${review.confirmed}/${review.cards}`,
      glbHttpStatus: glbStatus,
      reviewHttpStatus: reviewAssetStatus,
      controlInteraction: "CLICK PASS",
      runtimePageErrors: pageErrors.length,
      consoleErrors
    };
  } finally {
    await context.close();
  }
}

try {
  const desktop = await runViewportCheck("desktop", {
    viewport: { width: 1365, height: 900 },
    deviceScaleFactor: 1
  });
  const mobile = await runViewportCheck("mobile", {
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true
  });
  const homepageDesktop = await runHomepageEmbedCheck("homepage desktop embed", {
    viewport: { width: 1365, height: 900 },
    deviceScaleFactor: 1
  });
  const homepageMobile = await runHomepageEmbedCheck("homepage mobile embed", {
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true
  });

  console.log(JSON.stringify({
    route: baseUrl,
    overallResult: "PASS",
    checks: [desktop, mobile, homepageDesktop, homepageMobile],
    windowsHardwareBenchmark: "OPTIONAL — not part of the cloud release gate"
  }, null, 2));
} finally {
  await browser.close();
}
