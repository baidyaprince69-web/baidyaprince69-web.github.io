(function () {
  "use strict";

  var section = document.getElementById("instrument");
  var stage = section && section.querySelector(".instrument-stage");
  if (!section || !stage || !window.requestAnimationFrame) return;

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

    /* Track the actual product stage, not the taller text-and-image section. */
    var rect = stage.getBoundingClientRect();
    var stageHeight = Math.max(rect.height, 1);

    /*
      ENTER: the photo's top edge crosses the bottom of the viewport.
      ASSEMBLE: pieces move together until the whole stage fits into view.
      HOLD: the assembled violin remains together while the stage is in view.
      EXIT: pieces separate only as the stage itself leaves the viewport.

      The geometry is mirrored for upward scrolling, so the same path is
      naturally reversed. The calculation adapts to both short and tall stages.
    */
    var entryFinishTop = Math.max(0, viewportHeight - stageHeight);
    var exitStartTop = Math.min(0, viewportHeight - stageHeight);
    var exitFinishTop = -stageHeight;
    var separation;

    if (rect.top > entryFinishTop) {
      var entryProgress = smooth(
        (viewportHeight - rect.top) /
          Math.max(viewportHeight - entryFinishTop, 1)
      );
      separation = 1 - entryProgress;
    } else if (rect.top < exitStartTop) {
      var exitProgress = smooth(
        (exitStartTop - rect.top) /
          Math.max(exitStartTop - exitFinishTop, 1)
      );
      separation = exitProgress;
    } else {
      separation = 0;
    }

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
