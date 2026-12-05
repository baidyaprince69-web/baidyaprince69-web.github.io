(function () {
  "use strict";

  var reducedMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reducedMotion) return;

  var headings = Array.prototype.slice.call(
    document.querySelectorAll("main h1, main h2, main h3")
  );

  if (!headings.length) return;

  function wrapHeadingLines(heading) {
    if (heading.classList.contains("cinematic-type-ready")) return;

    var originalNodes = Array.prototype.slice.call(heading.childNodes);
    var fragment = document.createDocumentFragment();
    var pending = [];
    var lineIndex = 0;

    function flushLine() {
      if (!pending.length) return;

      var line = document.createElement("span");
      line.className = "cinematic-type-line";
      line.style.setProperty("--cinematic-type-line-index", String(lineIndex));
      lineIndex += 1;

      pending.forEach(function (node) {
        line.appendChild(node);
      });

      fragment.appendChild(line);
      pending = [];
    }

    originalNodes.forEach(function (node) {
      if (node.nodeType === 1 && node.tagName === "BR") {
        flushLine();
      } else {
        pending.push(node);
      }
    });

    flushLine();

    if (!lineIndex) return;

    heading.appendChild(fragment);
    heading.classList.add("cinematic-type-ready");
  }

  headings.forEach(wrapHeadingLines);

  var heroHeading = document.querySelector(".hero h1.cinematic-type-ready");
  if (heroHeading) {
    if (window.requestAnimationFrame) {
      window.requestAnimationFrame(function () {
        heroHeading.classList.add("is-cinematic-type-visible");
      });
    } else {
      heroHeading.classList.add("is-cinematic-type-visible");
    }
  }

  var remaining = headings.filter(function (heading) {
    return heading !== heroHeading &&
      heading.classList.contains("cinematic-type-ready");
  });

  if (!remaining.length) return;

  if (!("IntersectionObserver" in window)) {
    remaining.forEach(function (heading) {
      heading.classList.add("is-cinematic-type-visible");
    });
    return;
  }

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-cinematic-type-visible");
      observer.unobserve(entry.target);
    });
  }, {
    threshold: 0.2,
    rootMargin: "0px 0px -8% 0px"
  });

  remaining.forEach(function (heading) {
    observer.observe(heading);
  });
}());
