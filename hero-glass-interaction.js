(function () {
  "use strict";

  var reducedMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (reducedMotion || !finePointer || !window.requestAnimationFrame) return;

  var frame = document.querySelector(".hero-frame");
  if (!frame) return;

  frame.classList.add("has-glass-interaction");

  var pointerX = 0;
  var pointerY = 0;
  var frameId = 0;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function renderReflection() {
    frameId = 0;

    var rect = frame.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    var x = clamp((pointerX - rect.left) / rect.width, 0, 1);
    var y = clamp((pointerY - rect.top) / rect.height, 0, 1);

    frame.style.setProperty("--hero-glass-x", (x * 100).toFixed(2) + "%");
    frame.style.setProperty("--hero-glass-y", (y * 100).toFixed(2) + "%");
    frame.style.setProperty(
      "--hero-glass-tilt-x",
      ((0.5 - y) * 2.1).toFixed(2) + "deg"
    );
    frame.style.setProperty(
      "--hero-glass-tilt-y",
      ((x - 0.5) * 2.6).toFixed(2) + "deg"
    );
  }

  function onPointerMove(event) {
    if (event.pointerType === "touch") return;

    pointerX = event.clientX;
    pointerY = event.clientY;
    frame.classList.add("is-hero-glass-active");

    if (!frameId) {
      frameId = window.requestAnimationFrame(renderReflection);
    }
  }

  function resetReflection() {
    if (frameId) {
      window.cancelAnimationFrame(frameId);
      frameId = 0;
    }

    frame.classList.remove("is-hero-glass-active");
    frame.style.removeProperty("--hero-glass-x");
    frame.style.removeProperty("--hero-glass-y");
    frame.style.removeProperty("--hero-glass-tilt-x");
    frame.style.removeProperty("--hero-glass-tilt-y");
  }

  frame.addEventListener("pointermove", onPointerMove, { passive: true });
  frame.addEventListener("pointerleave", resetReflection);
  frame.addEventListener("pointercancel", resetReflection);
  window.addEventListener("blur", resetReflection);
}());
