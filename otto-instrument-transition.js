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
      Start while the chapter is just entering the lower part of the viewport.
      Finish before its heading leaves the upper quarter. Progress reverses
      naturally when the visitor scrolls back up.
    */
    var start = viewportHeight * 0.90;
    var finish = viewportHeight * 0.24;
    var progress = clamp(
      (start - rect.top) / Math.max(start - finish, 1),
      0,
      1
    );

    if (Math.abs(progress - lastProgress) < 0.001) return;
    lastProgress = progress;

    var separation = 1 - progress;

    setVariable("--otto-progress", progress.toFixed(4));
    setVariable("--otto-svg-opacity", (0.78 + progress * 0.22).toFixed(3));
    setVariable("--otto-svg-scale", (0.965 + progress * 0.035).toFixed(4));
    setVariable("--otto-scroll-shift", (-22 * separation).toFixed(2) + "px");
    setVariable("--otto-fingerboard-shift", (19 * separation).toFixed(2) + "px");
    setVariable("--otto-strings-scale", (0.92 + progress * 0.08).toFixed(4));
    setVariable("--otto-bridge-shift", (15 * separation).toFixed(2) + "px");
    setVariable("--otto-fholes-shift", (9 * separation).toFixed(2) + "px");
    setVariable("--otto-callout-opacity", (0.38 + progress * 0.62).toFixed(3));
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
