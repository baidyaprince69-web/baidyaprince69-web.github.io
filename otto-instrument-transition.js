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
      ENTRANCE: begin as soon as the top edge enters the lower viewport.
      ASSEMBLED HOLD: stay together while the section occupies the viewport.
      EXIT: separate only as the bottom edge leaves the viewport.

      The same absolute scroll geometry is used in both directions, so
      scrolling upward exactly retraces the animation.
    */
    var entryStart = viewportHeight * 0.98;
    var entryFinish = viewportHeight * 0.34;
    /* Keep a short assembled hold even on unusually short viewports. */
    var exitStart = Math.min(
      viewportHeight * 0.98,
      viewportHeight * 0.34 + rect.height - viewportHeight * 0.15
    );
    exitStart = Math.max(viewportHeight * 0.20, exitStart);
    var exitFinish = Math.max(
      0,
      exitStart - viewportHeight * 0.64
    );

    var entryProgress = smooth(
      (entryStart - rect.top) /
        Math.max(entryStart - entryFinish, 1)
    );

    var exitProgress = smooth(
      (exitStart - rect.bottom) /
        Math.max(exitStart - exitFinish, 1)
    );

    var separation;
    if (entryProgress < 1) {
      separation = 1 - entryProgress;
    } else {
      separation = exitProgress;
    }

    separation = clamp(separation, 0, 1);
    if (Math.abs(separation - lastSeparation) < 0.001) return;
    lastSeparation = separation;

    var assembled = 1 - separation;

    setVariable("--otto-separation", separation.toFixed(4));
    setVariable("--otto-svg-opacity", (0.98 + assembled * 0.02).toFixed(3));
    setVariable("--otto-svg-scale", (0.955 + assembled * 0.045).toFixed(4));
    setVariable("--otto-scroll-shift", (-72 * separation).toFixed(2) + "px");
    setVariable("--otto-fingerboard-shift", (64 * separation).toFixed(2) + "px");
    setVariable("--otto-strings-scale", (1 - 0.18 * separation).toFixed(4));
    setVariable("--otto-bridge-shift", (48 * separation).toFixed(2) + "px");
    setVariable("--otto-fholes-shift", (34 * separation).toFixed(2) + "px");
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
