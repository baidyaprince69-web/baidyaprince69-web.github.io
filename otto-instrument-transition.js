(function () {
  "use strict";

  var section = document.getElementById("instrument");
  if (!section || !window.requestAnimationFrame) return;

  var motionPreference = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)");

  if (motionPreference && motionPreference.matches) return;

  var frameId = 0;
  var lastSeparation = -1;
  var transitionVariables = [
    "--otto-separation",
    "--otto-body-shift",
    "--otto-bridge-shift",
    "--otto-fingerboard-shift",
    "--otto-scroll-x",
    "--otto-scroll-shift",
    "--otto-strings-scale"
  ];

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function smooth(value) {
    var t = clamp(value, 0, 1);
    return t * t * (3 - 2 * t);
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
      ENTRY: begin assembling the photographic components as the section
      first enters the viewport.
      HOLD: keep the complete violin together while the section is on screen.
      EXIT: separate the same components as the section leaves.
      All values are derived from the live section edges, so upward scrolling
      retraces the movement naturally.
    */
    var entryStart = viewportHeight * 0.98;
    var entryFinish = viewportHeight * 0.34;
    var entryProgress = smooth(
      (entryStart - rect.top) /
        Math.max(entryStart - entryFinish, 1)
    );

    var exitStart = Math.min(
      viewportHeight * 0.98,
      viewportHeight * 0.34 + rect.height - viewportHeight * 0.15
    );
    exitStart = Math.max(viewportHeight * 0.20, exitStart);
    var exitFinish = Math.max(0, exitStart - viewportHeight * 0.64);
    var exitProgress = smooth(
      (exitStart - rect.bottom) /
        Math.max(exitStart - exitFinish, 1)
    );

    var separation = entryProgress < 1
      ? 1 - entryProgress
      : exitProgress;
    separation = clamp(separation, 0, 1);

    if (Math.abs(separation - lastSeparation) < 0.001) return;
    lastSeparation = separation;

    setVariable("--otto-separation", separation.toFixed(4));
    setVariable("--otto-body-shift", (14 * separation).toFixed(2) + "px");
    setVariable("--otto-bridge-shift", (54 * separation).toFixed(2) + "px");
    setVariable("--otto-fingerboard-shift", (68 * separation).toFixed(2) + "px");
    setVariable("--otto-scroll-x", (-18 * separation).toFixed(2) + "px");
    setVariable("--otto-scroll-shift", (-82 * separation).toFixed(2) + "px");
    setVariable("--otto-strings-scale", (1 - 0.12 * separation).toFixed(4));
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
