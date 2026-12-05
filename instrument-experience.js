(function () {
  "use strict";

  var section = document.getElementById("instrument");
  if (!section) return;

  var stage = section.querySelector(".instrument-stage");
  var toggle = section.querySelector(".instrument-motion-toggle");
  var toggleLabel = section.querySelector("[data-motion-label]");
  var detailIndex = section.querySelector("[data-detail-index]");
  var detailTitle = section.querySelector("[data-detail-title]");
  var detailCopy = section.querySelector("[data-detail-copy]");
  var detailButtons = Array.prototype.slice.call(
    section.querySelectorAll("[data-instrument-detail]")
  );

  if (!stage || !toggle || !toggleLabel || !detailIndex ||
      !detailTitle || !detailCopy || !detailButtons.length) return;

  var reducedMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var details = {
    scroll: {
      index: "01 / THE SCROLL",
      title: "A signature in the carving",
      copy: "Carved spiral and pegbox give the violin its signature shape."
    },
    fingerboard: {
      index: "02 / THE FINGERBOARD",
      title: "Where the melody is shaped",
      copy: "Fingers change each string's vibrating length to shape pitch and intonation."
    },
    strings: {
      index: "03 / THE STRINGS",
      title: "Four paths of vibration",
      copy: "The bow sets each string vibrating; the bridge carries that energy to the body."
    },
    bridge: {
      index: "04 / THE BRIDGE",
      title: "A small part with a big role",
      copy: "It supports the strings and transfers their vibration into the body."
    },
    body: {
      index: "05 / THE BODY",
      title: "Wood becomes resonance",
      copy: "The hollow, arched body amplifies and colours the strings' vibration."
    }
  };

  function selectDetail(button) {
    var key = button.getAttribute("data-instrument-detail");
    var detail = details[key];
    if (!detail) return;

    detailButtons.forEach(function (item) {
      item.setAttribute("aria-pressed", item === button ? "true" : "false");
    });

    stage.setAttribute("data-active-detail", key);
    detailIndex.textContent = detail.index;
    detailTitle.textContent = detail.title;
    detailCopy.textContent = detail.copy;
  }

  detailButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      selectDetail(button);
    });
  });

  function setMotion(active) {
    stage.classList.toggle("is-playing", active);
    toggle.setAttribute("aria-pressed", active ? "true" : "false");
    toggleLabel.textContent = reducedMotion
      ? (active ? "Bow path highlighted" : "Highlight the bow path")
      : (active ? "Pause bow motion" : "Animate the bow");
    toggle.setAttribute(
      "aria-label",
      reducedMotion
        ? (active ? "Bow path highlighted; motion is reduced" : "Highlight the bow path")
        : (active ? "Pause bow motion" : "Animate the bow")
    );
  }

  toggle.addEventListener("click", function () {
    setMotion(toggle.getAttribute("aria-pressed") !== "true");
  });

  var initial = detailButtons.find(function (button) {
    return button.getAttribute("aria-pressed") === "true";
  });
  if (initial) selectDetail(initial);
}());
