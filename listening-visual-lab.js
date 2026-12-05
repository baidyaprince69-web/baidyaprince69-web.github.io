(function () {
  "use strict";

  var section = document.getElementById("listen-visual-lab");
  if (!section) return;

  var stage = section.querySelector(".listen-visual-stage");
  var buttons = Array.prototype.slice.call(
    section.querySelectorAll("[data-listen-visual]")
  );
  var index = section.querySelector("[data-listen-index]");
  var kicker = section.querySelector("[data-listen-kicker]");
  var title = section.querySelector("[data-listen-title]");
  var copy = section.querySelector("[data-listen-copy]");
  var tag = section.querySelector("[data-listen-tag]");

  if (!stage || !buttons.length || !index || !kicker ||
      !title || !copy || !tag) return;

  var lessons = {
    phrasing: {
      index: "01",
      kicker: "CONTOUR / MUSICAL SENTENCE",
      title: "Let the melody breathe.",
      copy: "A phrase has a direction: it begins, gathers movement, reaches a point of arrival and settles. The small gaps are part of the music too. They give the listener room to understand one musical thought before the next begins.",
      tag: "RISE · ARRIVE · RELEASE"
    },
    articulation: {
      index: "02",
      kicker: "ARTICULATION / BOW LANGUAGE",
      title: "Connect some notes. Shape others.",
      copy: "A smooth line joins notes into one gesture, while a more separated attack gives individual notes a clear edge. The bow determines how the phrase speaks, not just which pitches are played.",
      tag: "LEGATO · SEPARATED"
    },
    dynamics: {
      index: "03",
      kicker: "DYNAMICS / EXPRESSION",
      title: "Intensity has a shape.",
      copy: "A phrase can begin gently, gather energy and relax again. Dynamics are not simply loud versus soft: they help a melody lean forward, pause, glow or return to intimacy.",
      tag: "GROW · HOLD · EASE"
    },
    space: {
      index: "04",
      kicker: "SPACE / LISTENING PERSPECTIVE",
      title: "Give the note somewhere to live.",
      copy: "The direct violin sound carries the detail. A little room or reverb can place it in a wider space, while too much can blur the next phrase. The aim is depth without losing closeness.",
      tag: "DIRECT · AMBIENCE"
    }
  };

  function select(button) {
    var key = button.getAttribute("data-listen-visual");
    var lesson = lessons[key];
    if (!lesson) return;

    buttons.forEach(function (item) {
      item.setAttribute("aria-pressed", item === button ? "true" : "false");
    });

    stage.setAttribute("data-visual-stage", key);
    index.textContent = lesson.index;
    kicker.textContent = lesson.kicker;
    title.textContent = lesson.title;
    copy.textContent = lesson.copy;
    tag.textContent = lesson.tag;
  }

  buttons.forEach(function (button, position) {
    button.addEventListener("click", function () {
      select(button);
    });

    button.addEventListener("keydown", function (event) {
      var next = position;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        next = (position + 1) % buttons.length;
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        next = (position - 1 + buttons.length) % buttons.length;
      } else if (event.key === "Home") {
        next = 0;
      } else if (event.key === "End") {
        next = buttons.length - 1;
      } else {
        return;
      }

      event.preventDefault();
      buttons[next].focus();
      select(buttons[next]);
    });
  });

  var initial = buttons.find(function (button) {
    return button.getAttribute("aria-pressed") === "true";
  });

  if (initial) select(initial);
}());
