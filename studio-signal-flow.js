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
      copy: "Begin with a clear, confident performance and an intentional microphone perspective. Gain and room character set the foundation before processing.",
      status: "FOUNDATION"
    },
    tone: {
      index: "02",
      kicker: "CORRECTION / TONE",
      title: "Keep the instrument balanced.",
      copy: "Shape the raw recording with sensible gain, corrective EQ and gentle dynamics. Make adjustments that clarify the violin without taking away its natural character.",
      status: "CLARITY"
    },
    character: {
      index: "03",
      kicker: "COLOUR / EXPRESSION",
      title: "Add character with intention.",
      copy: "Treat saturation and creative effects as optional colours. Introduce them when they strengthen the mood or phrasing, not simply because another processor is available.",
      status: "OPTIONAL COLOUR"
    },
    space: {
      index: "04",
      kicker: "SPACE / FINAL BALANCE",
      title: "Let the melody stay close.",
      copy: "Use ambience, delay and stereo placement to create depth while keeping the lead clear. Judge the result in the context of the whole mix.",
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
