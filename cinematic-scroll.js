(function () {
  "use strict";

  var reducedMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reducedMotion || !window.requestAnimationFrame) return;

  var hero = document.querySelector(".hero");
  var genre = document.querySelector(".genre-strip");
  var artist = document.getElementById("artist");

  if (!hero || !genre || !artist) return;

  var genreInner = genre.querySelector(".genre-inner");
  var glint = genre.querySelector(".cinematic-genre-glint");

  if (!glint) {
    glint = document.createElement("span");
    glint.className = "cinematic-genre-glint";
    glint.setAttribute("aria-hidden", "true");
    genre.insertBefore(glint, genreInner || genre.firstChild);
  }

  hero.classList.add("has-cinematic-scroll");
  genre.classList.add("has-cinematic-scroll");
  artist.classList.add("has-cinematic-scroll");

  var frameId = 0;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function render() {
    frameId = 0;

    var viewportHeight = window.innerHeight ||
      document.documentElement.clientHeight || 1;

    /* Read geometry first, then write styles: no layout read/write interleaving. */
    var heroRect = hero.getBoundingClientRect();
    var genreRect = genre.getBoundingClientRect();
    var artistRect = artist.getBoundingClientRect();

    var heroProgress = clamp(
      (heroRect.top * -1 + heroRect.height * .15) /
        Math.max(heroRect.height * .65, viewportHeight * .5),
      0,
      1
    );

    var genreProgress = clamp(
      (viewportHeight - genreRect.top) /
        Math.max(viewportHeight + genreRect.height, 1),
      0,
      1
    );

    var artistProgress = clamp(
      (viewportHeight * .88 - artistRect.top) /
        Math.max(viewportHeight * .88, 1),
      0,
      1
    );

    hero.style.setProperty("--hero-scroll-shift", (heroProgress * 10).toFixed(2) + "px");
    hero.style.setProperty("--hero-scroll-scale", (1 + heroProgress * .045).toFixed(4));
    hero.style.setProperty("--hero-copy-opacity", (1 - heroProgress * .08).toFixed(3));

    genre.style.setProperty(
      "--genre-glint-x",
      (-28 + genreProgress * 610).toFixed(2) + "%"
    );

    artist.style.setProperty("--artist-image-shift", ((1 - artistProgress) * 12).toFixed(2) + "px");
    artist.style.setProperty("--artist-image-scale", (1.06 - artistProgress * .06).toFixed(4));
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
