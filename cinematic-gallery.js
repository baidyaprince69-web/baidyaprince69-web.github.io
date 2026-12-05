(function () {
  "use strict";

  var reducedMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reducedMotion || !window.requestAnimationFrame) return;

  var section = document.getElementById("performances");
  if (!section) return;

  var nodes = Array.prototype.slice.call(
    section.querySelectorAll(".track-card")
  ).map(function (card) {
    return {
      card: card,
      image: card.querySelector(".track-image img")
    };
  }).filter(function (item) {
    return !!item.image;
  });

  if (!nodes.length) return;

  var frameId = 0;
  var viewportHeight = window.innerHeight || 1;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  /* Reveal only the copy in a staggered sequence. The card and its link stay put. */
  if ("IntersectionObserver" in window) {
    section.classList.add("has-cinematic-gallery");

    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-gallery-visible");
        revealObserver.unobserve(entry.target);
      });
    }, {
      rootMargin: "0px 0px -8% 0px",
      threshold: 0.08
    });

    nodes.forEach(function (item) {
      revealObserver.observe(item.card);
    });
  }

  function render() {
    frameId = 0;
    viewportHeight = window.innerHeight || viewportHeight || 1;

    /* All geometry reads are completed before style writes begin. */
    var measurements = nodes.map(function (item) {
      return {
        item: item,
        rect: item.card.getBoundingClientRect()
      };
    });

    measurements.forEach(function (measurement) {
      var item = measurement.item;
      var rect = measurement.rect;
      var nearViewport =
        rect.bottom > -viewportHeight * .22 &&
        rect.top < viewportHeight * 1.22;

      if (!nearViewport) {
        item.card.classList.remove("is-gallery-active");
        item.image.style.setProperty("--performance-image-y", "0px");
        item.image.style.setProperty("--performance-image-scale", "1.018");
        return;
      }

      var progress = clamp(
        (viewportHeight - rect.top) /
          Math.max(viewportHeight + rect.height, 1),
        0,
        1
      );

      var travel = (0.5 - progress) * 18;
      var depthScale = 1.018 + (1 - Math.abs(progress - 0.5) * 2) * 0.010;

      item.card.classList.add("is-gallery-active");
      item.image.style.setProperty("--performance-image-y", travel.toFixed(2) + "px");
      item.image.style.setProperty("--performance-image-scale", depthScale.toFixed(4));
    });
  }

  function queueRender() {
    if (frameId) return;
    frameId = window.requestAnimationFrame(render);
  }

  window.addEventListener("scroll", queueRender, { passive: true });
  window.addEventListener("resize", queueRender, { passive: true });
  window.addEventListener("pageshow", queueRender);

  queueRender();
}());
