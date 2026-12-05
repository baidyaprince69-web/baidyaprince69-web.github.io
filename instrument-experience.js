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
      copy: "The scroll finishes the violin's silhouette. Its carved spiral and pegbox give the instrument a recognisable profile while keeping the tuning pegs close to the player's hand."
    },
    fingerboard: {
      index: "02 / THE FINGERBOARD",
      title: "Where the melody is shaped",
      copy: "The strings pass above the fingerboard. The player's fingers change the vibrating length of each string to create different pitches, while small shifts in placement shape intonation and expression."
    },
    strings: {
      index: "03 / THE STRINGS",
      title: "Four paths of vibration",
      copy: "The four strings carry different pitches. When a bow draws across them, friction sets a string vibrating; the bridge transfers that energy into the wooden body."
    },
    bridge: {
      index: "04 / THE BRIDGE",
      title: "A small part with a big role",
      copy: "The bridge supports the strings at playing height and passes their vibration into the violin's body. Its position and shape are important to the instrument's response."
    },
    body: {
      index: "05 / THE BODY",
      title: "Wood becomes resonance",
      copy: "The hollow wooden body helps amplify and colour the string vibration. The arched top, back and internal construction all contribute to the violin's distinctive voice."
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
