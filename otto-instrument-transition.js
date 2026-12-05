(function () {
  "use strict";

  var section = document.getElementById("instrument");
  if (!section || !window.requestAnimationFrame) return;

  var motionPreference = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)");

  if (motionPreference && motionPreference.matches) return;

  var frameId = 0;
  var lastProgress = -1;
  var transitionVariables = [
    "--otto-progress",
    "--otto-separation",
    "--otto-svg-opacity",
    "--otto-svg-scale",
    "--otto-scroll-shift",
    "--otto-fingerboard-shift",
    "--otto-strings-scale",
    "--otto-bridge-shift",
    "--otto-fholes-shift",
    "--otto-callout-opacity"
  ];

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function setVariable(name, value) {
    section.style.setProperty(name, value);
  }

  function resetVariables() {
    transitionVariables.forEach(function (name) {
      section.style.removeProperty(name);
    });
  }

  function render() {
    frameId = 0;

    var viewportHeight = window.innerHeight ||
      document.documentElement.clientHeight || 1;
    var rect = section.getBoundingClientRect();

    /*
      The timeline spans the entire chapter crossing the viewport:
      0 = chapter just entering, .5 = chapter centred, 1 = chapter leaving.
      This produces a real assemble-then-disassemble arc. Since it is tied to
      scroll position, scrolling upward reverses the same sequence precisely.
    */
    var progress = clamp(
      (viewportHeight - rect.top) /
        Math.max(viewportHeight + rect.height, 1),
      0,
      1
    );

    if (Math.abs(progress - lastProgress) < 0.001) return;
    lastProgress = progress;

    var separation = Math.abs(progress - 0.5) * 2;
    var easedSeparation = separation * separation * (3 - 2 * separation);
    var assembled = 1 - easedSeparation;

    setVariable("--otto-progress", progress.toFixed(4));
    setVariable("--otto-separation", easedSeparation.toFixed(4));
    setVariable("--otto-svg-opacity", (0.96 + assembled * 0.04).toFixed(3));
    setVariable("--otto-svg-scale", (0.955 + assembled * 0.045).toFixed(4));
    setVariable("--otto-scroll-shift", (-72 * easedSeparation).toFixed(2) + "px");
    setVariable("--otto-fingerboard-shift", (64 * easedSeparation).toFixed(2) + "px");
    setVariable("--otto-strings-scale", (1 - 0.18 * easedSeparation).toFixed(4));
    setVariable("--otto-bridge-shift", (48 * easedSeparation).toFixed(2) + "px");
    setVariable("--otto-fholes-shift", (34 * easedSeparation).toFixed(2) + "px");
    setVariable("--otto-callout-opacity", (0.38 + assembled * 0.62).toFixed(3));
  }

  function queueRender() {
    if (frameId) return;
    frameId = window.requestAnimationFrame(render);
  }

  section.classList.add("has-otto-product-transition");

  window.addEventListener("scroll", queueRender, { passive: true });
  window.addEventListener("resize", queueRender, { passive: true });
  window.addEventListener("pageshow", queueRender);

  if (motionPreference && motionPreference.addEventListener) {
    motionPreference.addEventListener("change", function (event) {
      if (event.matches) {
        if (frameId) window.cancelAnimationFrame(frameId);
        frameId = 0;
        section.classList.remove("has-otto-product-transition");
        resetVariables();
        window.removeEventListener("scroll", queueRender);
        window.removeEventListener("resize", queueRender);
        window.removeEventListener("pageshow", queueRender);
      }
    });
  }

  queueRender();
}());
