(function () {
  "use strict";

  var section = document.getElementById("studio-signal-lab");
  if (!section) return;

  var consolePanel = section.querySelector(".studio-signal-console");
  var buttons = Array.prototype.slice.call(
    section.querySelectorAll("[data-signal-stage]")
  );
  var index = section.querySelector("[data-signal-index]");
  var kicker = section.querySelector("[data-signal-kicker]");
  var title = section.querySelector("[data-signal-title]");
  var copy = section.querySelector("[data-signal-copy]");
  var status = section.querySelector("[data-signal-status]");

  if (!consolePanel || !buttons.length || !index || !kicker ||
      !title || !copy || !status) return;

  var stages = {
    capture: {
      index: "01",
      kicker: "INPUT / CAPTURE",
      title: "Preserve the source.",
      copy: "Start with a confident performance, clean capture and an intentional mic position.",
      status: "FOUNDATION"
    },
    tone: {
      index: "02",
      kicker: "CORRECTION / TONE",
      title: "Keep the instrument balanced.",
      copy: "Use gain, EQ and light dynamics to clarify the violin without changing its character.",
      status: "CLARITY"
    },
    character: {
      index: "03",
      kicker: "COLOUR / EXPRESSION",
      title: "Add character with intention.",
      copy: "Add colour only when it serves the song.",
      status: "OPTIONAL COLOUR"
    },
    space: {
      index: "04",
      kicker: "SPACE / FINAL BALANCE",
      title: "Let the melody stay close.",
      copy: "Create depth while keeping the melody clear.",
      status: "MIX CONTEXT"
    }
  };

  function selectStage(button) {
    var key = button.getAttribute("data-signal-stage");
    var stage = stages[key];
    if (!stage) return;

    buttons.forEach(function (item) {
      item.setAttribute("aria-pressed", item === button ? "true" : "false");
    });

    consolePanel.setAttribute("data-active-stage", key);
    index.textContent = stage.index;
    kicker.textContent = stage.kicker;
    title.textContent = stage.title;
    copy.textContent = stage.copy;
    status.textContent = stage.status;
  }

  buttons.forEach(function (button, position) {
    button.addEventListener("click", function () {
      selectStage(button);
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
      selectStage(buttons[next]);
    });
  });

  var initial = buttons.find(function (button) {
    return button.getAttribute("aria-pressed") === "true";
  });

  if (initial) selectStage(initial);
}());
