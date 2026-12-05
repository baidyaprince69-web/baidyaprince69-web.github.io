(function () {
  "use strict";
  var chapters = [{"after":"artist","index":"I","chapter":"01 / THE APPROACH","eyebrow":"A melody begins with listening","title":"First, understand <em>the song.</em>","signature":"VOICE / INTENTION"},{"after":"instrument","index":"II","chapter":"02 / THE REPERTOIRE","eyebrow":"One instrument, many musical worlds","title":"Every melody has <em>its own language.</em>","signature":"WOOD / STRINGS"},{"after":"performances","index":"III","chapter":"03 / THE LISTENING PATH","eyebrow":"Move through the music at your pace","title":"Let the feeling <em>lead the way.</em>","signature":"MELODY / MOOD"},{"after":"studio","index":"IV","chapter":"04 / THE LISTENER'S GUIDE","eyebrow":"Listen beyond the first impression","title":"Notice what lives <em>between notes.</em>","signature":"DETAIL / EXPRESSION"}];
  var scoreSvg = [
    '<svg class="cinematic-score-bridge__notation" viewBox="0 0 760 88" role="presentation" aria-hidden="true">',
    '<path class="cinematic-score-bridge__staff" d="M0 18H760 M0 30H760 M0 42H760 M0 54H760 M0 66H760"/>',
    '<path class="cinematic-score-bridge__phrase" d="M0 52 C90 52 102 20 178 28 S278 78 360 44 S488 8 566 34 S674 60 760 24"/>',
    '<g class="cinematic-score-bridge__note-flow"><g class="cinematic-score-bridge__notes">',
    '<ellipse cx="42" cy="54" rx="6.5" ry="4.2" transform="rotate(-18 42 54)"/>',
    '<ellipse cx="112" cy="42" rx="6.5" ry="4.2" transform="rotate(-18 112 42)"/>',
    '<ellipse cx="188" cy="30" rx="6.5" ry="4.2" transform="rotate(-18 188 30)"/>',
    '<ellipse cx="270" cy="59" rx="6.5" ry="4.2" transform="rotate(-18 270 59)"/>',
    '<ellipse cx="350" cy="46" rx="6.5" ry="4.2" transform="rotate(-18 350 46)"/>',
    '<ellipse cx="432" cy="21" rx="6.5" ry="4.2" transform="rotate(-18 432 21)"/>',
    '<ellipse cx="518" cy="40" rx="6.5" ry="4.2" transform="rotate(-18 518 40)"/>',
    '<ellipse cx="598" cy="54" rx="6.5" ry="4.2" transform="rotate(-18 598 54)"/>',
    '</g><path class="cinematic-score-bridge__stems" d="M48 53V20 M118 41V8 M194 29V-2 M276 58V25 M356 45V12 M438 20V-13 M524 39V6 M604 53V20"/></g></svg>'
  ].join("");

  function createBridge(chapter) {
    var bridge = document.createElement("div");
    bridge.className = "cinematic-score-bridge";
    bridge.setAttribute("data-score-index", chapter.index);
    bridge.setAttribute("aria-hidden", "true");
    bridge.innerHTML =
      '<div class="cinematic-score-bridge__inner">' +
        '<span class="cinematic-score-bridge__chapter">' + chapter.chapter + '</span>' +
        '<span class="cinematic-score-bridge__copy">' +
          '<span class="cinematic-score-bridge__eyebrow">' + chapter.eyebrow + '</span>' +
          '<span class="cinematic-score-bridge__title">' + chapter.title + '</span>' +
        '</span>' + scoreSvg +
        '<span class="cinematic-score-bridge__signature"><strong>VP</strong>' + chapter.signature + '</span>' +
      '</div>';
    return bridge;
  }

  var bridges = [];
  chapters.forEach(function (chapter) {
    var section = document.getElementById(chapter.after);
    if (!section || !section.parentNode) return;
    var next = section.nextElementSibling;
    if (next && next.classList.contains("cinematic-score-bridge")) return;
    var bridge = createBridge(chapter);
    section.insertAdjacentElement("afterend", bridge);
    bridges.push(bridge);
  });
  if (!bridges.length) return;

  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-score-bridge-visible");
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    bridges.forEach(function (bridge) { observer.observe(bridge); });
  } else {
    bridges.forEach(function (bridge) { bridge.classList.add("is-score-bridge-visible"); });
  }
}());
