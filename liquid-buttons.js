(function () {
  "use strict";

  var reducedMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Keep the current navigation item in sync with the section in view.
     This is semantic state only; it also runs for reduced-motion visitors. */
  function setupSectionMarker() {
    var links = Array.prototype.slice.call(
      document.querySelectorAll('.site-header .nav > a[href^="#"]')
    );
    if (!links.length || !("IntersectionObserver" in window)) return;

    var sections = new Map();
    links.forEach(function (link) {
      var id = link.getAttribute("href").slice(1);
      var section = document.getElementById(id);
      if (section) sections.set(section, link);
    });
    if (!sections.size) return;

    var visible = new Set();
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      });

      var markerLine = window.innerHeight * 0.30;
      var activeSection = null;
      var nearestDistance = Infinity;

      visible.forEach(function (section) {
        var rect = section.getBoundingClientRect();
        var distance = Math.abs(rect.top - markerLine);
        if (rect.bottom > markerLine && distance < nearestDistance) {
          nearestDistance = distance;
          activeSection = section;
        }
      });

      sections.forEach(function (link, section) {
        if (section === activeSection) {
          link.setAttribute("aria-current", "location");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    }, {
      rootMargin: "-22% 0px -68% 0px",
      threshold: 0
    });

    sections.forEach(function (link, section) {
      observer.observe(section);
    });
  }

  function setupLiquidSectionSeams() {
    var boundaries = [
      { selector: ".genre-strip", edge: "bottom", tone: "dark-to-paper" },
      { selector: "#artist", edge: "bottom", tone: "paper-to-dark" },
      { selector: ".approach-section", edge: "bottom", tone: "dark-to-paper" },
      { selector: "#repertoire", edge: "bottom", tone: "paper-to-dark" }
    ];
    var seams = [];

    boundaries.forEach(function (boundary) {
      var section = document.querySelector(boundary.selector);
      if (!section || section.querySelector(".liquid-section-seam")) return;

      var seam = document.createElement("span");
      seam.className = "liquid-section-seam liquid-section-seam--" +
        boundary.edge + " liquid-section-seam--" + boundary.tone;
      seam.setAttribute("aria-hidden", "true");
      section.appendChild(seam);
      seams.push(seam);
    });

    if (!seams.length) return;

    if (reducedMotion || !("IntersectionObserver" in window)) {
      seams.forEach(function (seam) {
        seam.classList.add("is-seam-visible");
      });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-seam-visible");
        } else {
          entry.target.classList.remove("is-seam-visible");
        }
      });
    }, {
      rootMargin: "80px 0px 80px 0px",
      threshold: 0
    });

    seams.forEach(function (seam) {
      observer.observe(seam);
    });
  }

  setupSectionMarker();
  setupLiquidSectionSeams();

  /* Add decorative light layers even for reduced-motion visitors.
     Their static appearance is controlled by CSS; pointer movement is optional. */
  var peripheralSurfaceElements = [];

  function setupPeripheralSurfaceMarkup() {
    var surfaces = [
      { selector: ".social-section .social-card", className: "liquid-social-glow" },
      { selector: ".contact-band", className: "liquid-contact-glow" },
      { selector: ".closing", className: "liquid-footer-glow" }
    ];

    surfaces.forEach(function (surface) {
      Array.prototype.forEach.call(
        document.querySelectorAll(surface.selector),
        function (element) {
          var glow = element.querySelector("." + surface.className);
          if (!glow) {
            glow = document.createElement("span");
            glow.className = surface.className;
            glow.setAttribute("aria-hidden", "true");
            element.appendChild(glow);
          }
          peripheralSurfaceElements.push({ element: element, glow: glow });
        }
      );
    });
  }

  setupPeripheralSurfaceMarkup();

  if (reducedMotion || !window.requestAnimationFrame) return;

  var controls = Array.prototype.slice.call(
    document.querySelectorAll(
      ".button, .listening-mood-choice, .menu-toggle, .site-header .nav > a[href^='#']"
    )
  );
  if (!controls.length) return;

  var states = [];
  var frameId = 0;
  var SPRING = 0.18;
  var DAMPING = 0.70;
  var REST_EPSILON = 0.006;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function makeState(element) {
    return {
      element: element,
      hovered: false,
      pressed: false,
      focused: false,
      current: {
        x: 50,
        y: 50,
        shiftX: 0,
        shiftY: 0,
        rotate: 0,
        scaleX: 1,
        scaleY: 1
      },
      target: {
        x: 50,
        y: 50,
        shiftX: 0,
        shiftY: 0,
        rotate: 0,
        scaleX: 1,
        scaleY: 1
      },
      velocity: {
        x: 0,
        y: 0,
        shiftX: 0,
        shiftY: 0,
        rotate: 0,
        scaleX: 0,
        scaleY: 0
      }
    };
  }

  states = controls.map(makeState);
  var portraitStates = [];
  var listeningSurfaceStates = [];
  var listeningSurfaceObserver = null;
  var peripheralSurfaceStates = [];

  function addListeningSurface(element) {
    if (!element || element.querySelector(".liquid-listening-glow")) return;

    var glow = document.createElement("span");
    glow.className = "liquid-listening-glow";
    glow.setAttribute("aria-hidden", "true");
    element.appendChild(glow);

    var state = {
      element: element,
      glow: glow,
      hovered: false,
      current: { x: 50, y: 50, strength: 0 },
      target: { x: 50, y: 50, strength: 0 },
      velocity: { x: 0, y: 0, strength: 0 }
    };

    function pointTo(event) {
      var rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      state.target.x = clamp(((event.clientX - rect.left) / rect.width) * 100, 0, 100);
      state.target.y = clamp(((event.clientY - rect.top) / rect.height) * 100, 0, 100);
      state.target.strength = 1;
      element.classList.add("is-liquid-listening");
      wake();
    }

    element.addEventListener("pointerenter", function (event) {
      if (event.pointerType === "touch") return;
      state.hovered = true;
      pointTo(event);
    });

    element.addEventListener("pointermove", function (event) {
      if (event.pointerType === "touch") return;
      state.hovered = true;
      pointTo(event);
    });

    element.addEventListener("pointerleave", function (event) {
      if (event.pointerType === "touch") return;
      state.hovered = false;
      state.target.x = 50;
      state.target.y = 50;
      state.target.strength = 0;
      wake();
    });

    listeningSurfaceStates.push(state);
  }

  function setupListeningSurfaces() {
    Array.prototype.forEach.call(
      document.querySelectorAll("#performances .track-card, #discover .listening-track"),
      addListeningSurface
    );

    var output = document.getElementById("listeningJourneyOutput");
    if (output && "MutationObserver" in window) {
      listeningSurfaceObserver = new MutationObserver(function () {
        /* Recommendations are replaced when a new mood is selected.
           Drop detached cards so repeated choices do not retain stale nodes. */
        listeningSurfaceStates = listeningSurfaceStates.filter(function (state) {
          return state.element.isConnected !== false;
        });

        Array.prototype.forEach.call(
          output.querySelectorAll(".listening-track"),
          addListeningSurface
        );
      });
      listeningSurfaceObserver.observe(output, { childList: true, subtree: true });
    }
  }

  function setupPeripheralSurfaceInteractions() {
    peripheralSurfaceElements.forEach(function (surface) {
      var state = {
        element: surface.element,
        glow: surface.glow,
        current: { x: 50, y: 50, strength: 0 },
        target: { x: 50, y: 50, strength: 0 },
        velocity: { x: 0, y: 0, strength: 0 }
      };

      function aimAtPointer(event) {
        if (event.pointerType === "touch") return;
        var rect = state.element.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        state.target.x = clamp(((event.clientX - rect.left) / rect.width) * 100, 0, 100);
        state.target.y = clamp(((event.clientY - rect.top) / rect.height) * 100, 0, 100);
        state.target.strength = 1;
        wake();
      }

      state.element.addEventListener("pointerenter", aimAtPointer);
      state.element.addEventListener("pointermove", aimAtPointer);
      state.element.addEventListener("pointerleave", function (event) {
        if (event.pointerType === "touch") return;
        state.target.x = 50;
        state.target.y = 50;
        state.target.strength = 0;
        wake();
      });

      peripheralSurfaceStates.push(state);
    });
  }

  function setupPortraitLight() {
    var portraits = Array.prototype.slice.call(
      document.querySelectorAll("#artist .artist-photo")
    );

    portraits.forEach(function (figure) {
      if (figure.querySelector(".artist-photo-liquid-light")) return;

      var light = document.createElement("span");
      light.className = "artist-photo-liquid-light";
      light.setAttribute("aria-hidden", "true");

      var caption = figure.querySelector("figcaption");
      figure.insertBefore(light, caption || null);

      var state = {
        figure: figure,
        light: light,
        hovered: false,
        current: { x: 50, y: 50, strength: 0 },
        target: { x: 50, y: 50, strength: 0 },
        velocity: { x: 0, y: 0, strength: 0 }
      };

      function aimAtPointer(event) {
        var rect = figure.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        state.target.x = clamp(((event.clientX - rect.left) / rect.width) * 100, 0, 100);
        state.target.y = clamp(((event.clientY - rect.top) / rect.height) * 100, 0, 100);
        state.target.strength = 1;
        figure.classList.add("is-portrait-lit");
        wake();
      }

      figure.addEventListener("pointerenter", function (event) {
        if (event.pointerType === "touch") return;
        state.hovered = true;
        aimAtPointer(event);
      });

      figure.addEventListener("pointermove", function (event) {
        if (event.pointerType === "touch") return;
        state.hovered = true;
        aimAtPointer(event);
      });

      figure.addEventListener("pointerleave", function (event) {
        if (event.pointerType === "touch") return;
        state.hovered = false;
        state.target.x = 50;
        state.target.y = 50;
        state.target.strength = 0;
        wake();
      });

      portraitStates.push(state);
    });
  }

  function setPointerTarget(state, event) {
    var rect = state.element.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    var nx = clamp(((event.clientX - rect.left) / rect.width - 0.5) * 2, -1, 1);
    var ny = clamp(((event.clientY - rect.top) / rect.height - 0.5) * 2, -1, 1);

    state.target.x = 50 + nx * 30;
    state.target.y = 50 + ny * 40;
    state.target.shiftX = nx * 2.6;
    state.target.shiftY = ny * 1.7;
    state.target.rotate = nx * 1.15;
    if (!state.pressed) {
      state.target.scaleX = 1 + Math.abs(nx) * 0.012;
      state.target.scaleY = 1 + Math.abs(ny) * 0.009;
    }
  }

  function returnToRest(state) {
    state.target.x = 50;
    state.target.y = 50;
    state.target.shiftX = 0;
    state.target.shiftY = 0;
    state.target.rotate = 0;
    state.target.scaleX = 1;
    state.target.scaleY = 1;
  }

  function wake() {
    if (!frameId) frameId = window.requestAnimationFrame(tick);
  }

  setupPortraitLight();
  setupListeningSurfaces();
  setupPeripheralSurfaceInteractions();

  function spring(state, key) {
    var current = state.current[key];
    var velocity = state.velocity[key];
    var target = state.target[key];

    velocity += (target - current) * SPRING;
    velocity *= DAMPING;
    current += velocity;

    if (Math.abs(target - current) < REST_EPSILON &&
        Math.abs(velocity) < REST_EPSILON) {
      current = target;
      velocity = 0;
    }

    state.current[key] = current;
    state.velocity[key] = velocity;
    return current;
  }

  function isSettled(state) {
    return Object.keys(state.target).every(function (key) {
      return Math.abs(state.target[key] - state.current[key]) < REST_EPSILON &&
        Math.abs(state.velocity[key]) < REST_EPSILON;
    });
  }

  function paint(state) {
    var element = state.element;
    var current = state.current;

    element.style.setProperty("--liquid-x", current.x.toFixed(2) + "%");
    element.style.setProperty("--liquid-y", current.y.toFixed(2) + "%");
    element.style.setProperty("--liquid-shift-x", current.shiftX.toFixed(2) + "px");
    element.style.setProperty("--liquid-shift-y", current.shiftY.toFixed(2) + "px");
    element.style.setProperty("--liquid-rotate", current.rotate.toFixed(3) + "deg");
    element.style.setProperty("--liquid-scale-x", current.scaleX.toFixed(4));
    element.style.setProperty("--liquid-scale-y", current.scaleY.toFixed(4));
  }

  function tick() {
    var moving = false;

    states.forEach(function (state) {
      spring(state, "x");
      spring(state, "y");
      spring(state, "shiftX");
      spring(state, "shiftY");
      spring(state, "rotate");
      spring(state, "scaleX");
      spring(state, "scaleY");
      paint(state);

      if (!isSettled(state)) {
        moving = true;
      } else if (!state.hovered && !state.pressed && !state.focused) {
        state.element.classList.remove("is-liquid-active");
      }
    });

    portraitStates.forEach(function (state) {
      spring(state, "x");
      spring(state, "y");
      spring(state, "strength");

      state.light.style.setProperty("--portrait-liquid-x", state.current.x.toFixed(2) + "%");
      state.light.style.setProperty("--portrait-liquid-y", state.current.y.toFixed(2) + "%");
      state.light.style.setProperty("--portrait-liquid-strength", state.current.strength.toFixed(3));

      if (!isSettled(state)) {
        moving = true;
      } else if (!state.hovered) {
        state.figure.classList.remove("is-portrait-lit");
      }
    });

    listeningSurfaceStates.forEach(function (state) {
      spring(state, "x");
      spring(state, "y");
      spring(state, "strength");

      state.glow.style.setProperty("--listening-liquid-x", state.current.x.toFixed(2) + "%");
      state.glow.style.setProperty("--listening-liquid-y", state.current.y.toFixed(2) + "%");
      state.glow.style.setProperty("--listening-liquid-strength", state.current.strength.toFixed(3));

      if (!isSettled(state)) {
        moving = true;
      } else if (!state.hovered) {
        state.element.classList.remove("is-liquid-listening");
      }
    });

    peripheralSurfaceStates.forEach(function (state) {
      spring(state, "x");
      spring(state, "y");
      spring(state, "strength");

      state.glow.style.setProperty("--peripheral-liquid-x", state.current.x.toFixed(2) + "%");
      state.glow.style.setProperty("--peripheral-liquid-y", state.current.y.toFixed(2) + "%");
      state.glow.style.setProperty("--peripheral-liquid-strength", state.current.strength.toFixed(3));

      if (!isSettled(state)) moving = true;
    });

    frameId = moving ? window.requestAnimationFrame(tick) : 0;
  }

  states.forEach(function (state) {
    var element = state.element;

    element.addEventListener("pointerenter", function (event) {
      if (event.pointerType === "touch") return;
      state.hovered = true;
      element.classList.add("is-liquid-active");
      setPointerTarget(state, event);
      wake();
    });

    element.addEventListener("pointermove", function (event) {
      if (event.pointerType === "touch") return;
      state.hovered = true;
      element.classList.add("is-liquid-active");
      setPointerTarget(state, event);
      wake();
    });

    element.addEventListener("pointerleave", function (event) {
      if (event.pointerType === "touch") return;
      state.hovered = false;
      if (!state.pressed) returnToRest(state);
      wake();
    });

    element.addEventListener("pointerdown", function () {
      state.pressed = true;
      state.target.scaleX = 1.035;
      state.target.scaleY = 0.925;
      element.classList.add("is-liquid-active", "is-liquid-pressed");
      wake();
    });

    element.addEventListener("focus", function () {
      state.focused = true;
      element.classList.add("is-liquid-active");
    });

    element.addEventListener("blur", function () {
      state.focused = false;
      if (!state.hovered && !state.pressed) returnToRest(state);
      wake();
    });
  });

  function releasePresses() {
    states.forEach(function (state) {
      if (!state.pressed) return;
      state.pressed = false;
      state.element.classList.remove("is-liquid-pressed");
      if (!state.hovered) returnToRest(state);
      else {
        state.target.scaleX = 1;
        state.target.scaleY = 1;
      }
    });
    wake();
  }

  function resetAll() {
    states.forEach(function (state) {
      state.hovered = false;
      state.pressed = false;
      state.focused = false;
      returnToRest(state);
      state.element.classList.remove("is-liquid-pressed");
    });
    portraitStates.forEach(function (state) {
      state.hovered = false;
      state.target.x = 50;
      state.target.y = 50;
      state.target.strength = 0;
    });
    listeningSurfaceStates.forEach(function (state) {
      state.hovered = false;
      state.target.x = 50;
      state.target.y = 50;
      state.target.strength = 0;
    });
    peripheralSurfaceStates.forEach(function (state) {
      state.target.x = 50;
      state.target.y = 50;
      state.target.strength = 0;
    });
    wake();
  }

  window.addEventListener("pointerup", releasePresses);
  window.addEventListener("pointercancel", releasePresses);
  window.addEventListener("blur", resetAll);
}());
