import { chromium } from "playwright";

const baseUrl = process.env.INSTRUMENT_BASE_URL || "http://127.0.0.1:4173/instrument-3d/";
const pageErrors = [];
const runtimeConsoleErrors = [];
const failedRequests = [];
const assetResponses = new Map();
const moduleResponses = new Map();

const browser = await chromium.launch({
  headless: true,
  args: [
    "--enable-webgl",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader"
  ]
});

try {
  const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
  page.on("pageerror", error => pageErrors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error") runtimeConsoleErrors.push(message.text());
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

  const response = await page.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: 30000 });
  if (!response || response.status() !== 200) {
    throw new Error(`Production route returned HTTP ${response?.status() ?? "no response"}.`);
  }

  // The production viewer intentionally creates the 17 topology-backed
  // candidate regions on first component interaction, not during GLB parsing.
  try {
    await page.waitForFunction(() => {
      const status = document.querySelector("#model-status")?.textContent || "";
      return status.includes("MODEL LOADED") ||
             status.includes("MODEL ASSET PENDING") ||
             status.includes("GLB COULD NOT BE READ");
    }, undefined, { timeout: 45000 });
  } catch {
    // Capture the actual page state below if the model never reaches a terminal load state.
  }

  const beforeBuild = await page.evaluate(() => ({
    modelStatus: document.querySelector("#model-status")?.textContent?.trim() || "",
    partsStatus: document.querySelector("#parts-state")?.textContent?.trim() || "",
    explodeDisabled: document.querySelector("#explode-btn")?.disabled ?? true,
    loadingKicker: document.querySelector("#loading-kicker")?.textContent?.trim() || "",
    loadingTitle: document.querySelector("#loading-title")?.textContent?.trim() || "",
    loadingCopy: document.querySelector("#loading-copy")?.textContent?.trim() || "",
    canvasCount: document.querySelectorAll("#viewer canvas").length
  }));

  if (!beforeBuild.modelStatus.includes("MODEL LOADED") || beforeBuild.explodeDisabled) {
    throw new Error("Hosted model did not reach the interactive state. Diagnostics: " + JSON.stringify({
      beforeBuild,
      assetResponses: Object.fromEntries(assetResponses),
      moduleResponses: Object.fromEntries(moduleResponses),
      failedRequests,
      pageErrors,
      consoleErrors: runtimeConsoleErrors
    }));
  }

  // This documented control triggers lazy construction of the 17 candidate groups.
  await page.locator("#explode-btn").click();

  try {
    await page.waitForFunction(() => {
      const status = document.querySelector("#model-status")?.textContent || "";
      return status.includes("CANDIDATE COMPONENTS READY") ||
             status.includes("COMPONENT MAP DOES NOT MATCH") ||
             status.includes("COMPONENT SPLIT REQUIRES");
    }, undefined, { timeout: 90000 });
  } catch {
    // Continue to a diagnostic snapshot below.
  }

  const diagnostics = await page.evaluate(() => ({
    modelStatus: document.querySelector("#model-status")?.textContent?.trim() || "",
    partsStatus: document.querySelector("#parts-state")?.textContent?.trim() || "",
    loadingKicker: document.querySelector("#loading-kicker")?.textContent?.trim() || "",
    loadingTitle: document.querySelector("#loading-title")?.textContent?.trim() || "",
    loadingCopy: document.querySelector("#loading-copy")?.textContent?.trim() || "",
    modelErrorHidden: document.querySelector("#model-error")?.hidden ?? null,
    modelErrorCopy: document.querySelector("#model-error-copy")?.textContent?.trim() || "",
    canvasCount: document.querySelectorAll("#viewer canvas").length,
    explodeDisabled: document.querySelector("#explode-btn")?.disabled ?? true,
    reviewState: document.querySelector("#creator-review-state")?.textContent?.trim() || "",
    reviewProgress: document.querySelector("#creator-review-progress")?.textContent?.trim() || "",
    reviewCards: document.querySelectorAll("#creator-review-list .creator-review-card").length
  }));

  if (!diagnostics.modelStatus.includes("CANDIDATE COMPONENTS READY")) {
    throw new Error("Candidate assembly did not become ready after the Explode parts control. Diagnostics: " + JSON.stringify({
      beforeBuild,
      ...diagnostics,
      assetResponses: Object.fromEntries(assetResponses),
      moduleResponses: Object.fromEntries(moduleResponses),
      failedRequests,
      pageErrors,
      consoleErrors: runtimeConsoleErrors
    }));
  }

  // Return to the assembled overview after verifying component generation.
  await page.locator("#assemble-btn").click();

  await page.waitForFunction(() => {
    const state = document.querySelector("#creator-review-state")?.textContent || "";
    return state.includes("Published creator review loaded");
  }, undefined, { timeout: 30000 });

  const result = await page.evaluate(() => {
    const cards = [...document.querySelectorAll("#creator-review-list .creator-review-card")];
    const confirmed = cards.filter(card => card.querySelector("select")?.value === "confirmed").length;
    return {
      modelStatus: document.querySelector("#model-status")?.textContent?.trim() || "",
      reviewStatus: document.querySelector("#creator-review-state")?.textContent?.trim() || "",
      reviewProgress: document.querySelector("#creator-review-progress")?.textContent?.trim() || "",
      candidateCards: cards.length,
      confirmedCards: confirmed,
      assembledControlEnabled: !document.querySelector("#assemble-btn")?.disabled,
      attributionVisibleInDocument: document.body.innerText.includes("AGUNG.IHACKSTUFF")
    };
  });

  if (result.candidateCards !== 17 || result.confirmedCards !== 17) {
    throw new Error(`Expected 17 confirmed component cards, received ${result.confirmedCards}/${result.candidateCards}.`);
  }
  if (!result.reviewProgress.includes("17 / 17")) {
    throw new Error(`Unexpected review progress: ${result.reviewProgress}`);
  }
  if (!result.attributionVisibleInDocument) {
    throw new Error("The model attribution is missing from the page.");
  }

  const glbStatus = [...assetResponses.entries()].find(([url]) => url.endsWith("/rigged_violin.glb"))?.[1];
  const reviewStatus = [...assetResponses.entries()].find(([url]) => url.endsWith("/creator-review.json"))?.[1];
  if (glbStatus !== 200) throw new Error(`GLB asset did not load successfully (HTTP ${glbStatus ?? "not requested"}).`);
  if (reviewStatus !== 200) throw new Error(`Creator review asset did not load successfully (HTTP ${reviewStatus ?? "not requested"}).`);

  await page.locator("#creator-review > summary").click();
  await page.locator(".creator-review-inspect").first().click();
  await page.waitForTimeout(500);

  if (pageErrors.length) {
    throw new Error("Browser runtime error(s): " + pageErrors.join(" | "));
  }

  console.log(JSON.stringify({
    route: baseUrl,
    result: "PASS",
    ...result,
    glbHttpStatus: glbStatus,
    reviewHttpStatus: reviewStatus,
    componentBuildTriggeredBy: "Explode parts",
    assembleInteraction: "PASS",
    inspectInteraction: "PASS",
    runtimePageErrors: pageErrors.length,
    consoleErrors: runtimeConsoleErrors
  }, null, 2));
} finally {
  await browser.close();
}
