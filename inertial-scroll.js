(function () {
  "use strict";

  var motionPreference = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)");
  if ((motionPreference && motionPreference.matches) ||
      !window.requestAnimationFrame) return;

  var root = document.documentElement;
  var currentY = window.scrollY || window.pageYOffset || 0;
  var targetY = currentY;
  var frameId = 0;
  var previousTime = 0;
  var TIME_CONSTANT = 205;
  var MAX_WHEEL_DELTA = 180;

  function readScrollY() {
    return window.scrollY || window.pageYOffset || 0;
  }

  function maxScrollY() {
    return Math.max(0, root.scrollHeight - window.innerHeight);
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function writeScrollY(value) {
    try {
      window.scrollTo({ left: 0, top: value, behavior: "instant" });
    } catch (error) {
      window.scrollTo(0, value);
    }
  }

  function stopMotion() {
    if (frameId) window.cancelAnimationFrame(frameId);
    frameId = 0;
    previousTime = 0;
    currentY = readScrollY();
    targetY = currentY;
  }

  function render(timestamp) {
    frameId = 0;

    var elapsed = previousTime ?
      clamp(timestamp - previousTime, 1, 40) : 16;
    previousTime = timestamp;

    targetY = clamp(targetY, 0, maxScrollY());
    var distance = targetY - currentY;
    var amount = 1 - Math.exp(-elapsed / TIME_CONSTANT);
    currentY += distance * amount;

    if (Math.abs(targetY - currentY) < 0.45) {
      currentY = targetY;
    }

    writeScrollY(currentY);

    if (Math.abs(targetY - currentY) >= 0.45) {
      frameId = window.requestAnimationFrame(render);
    } else {
      previousTime = 0;
    }
  }

  function moveTo(position) {
    if (!frameId) currentY = readScrollY();
    targetY = clamp(position, 0, maxScrollY());

    if (Math.abs(targetY - currentY) < 0.5) {
      stopMotion();
      return;
    }

    if (!frameId) {
      previousTime = 0;
      frameId = window.requestAnimationFrame(render);
    }
  }

  function isEditableTarget(target) {
    return !!(target && target.closest &&
      target.closest("input, textarea, select, [contenteditable='true']"));
  }

  function canScrollInside(target, delta) {
    var node = target && target.nodeType === 1 ?
      target : target && target.parentElement;

    while (node && node !== document.body &&
           node !== root) {
      var style = window.getComputedStyle(node);
      var hasVerticalOverflow =
        /(auto|scroll|overlay)/.test(style.overflowY) &&
        node.scrollHeight > node.clientHeight + 1;

      if (hasVerticalOverflow) {
        var atTop = node.scrollTop <= 0;
        var atBottom =
          node.scrollTop + node.clientHeight >= node.scrollHeight - 1;

        if ((delta < 0 && !atTop) || (delta > 0 && !atBottom)) {
          return true;
        }
      }

      node = node.parentElement;
    }

    return false;
  }

  function onWheel(event) {
    if (event.defaultPrevented || event.ctrlKey || event.shiftKey ||
        !event.cancelable || !event.deltaY ||
        isEditableTarget(event.target) ||
        canScrollInside(event.target, event.deltaY)) {
      return;
    }

    var delta = event.deltaY;
    if (event.deltaMode === 1) delta *= 16;
    else if (event.deltaMode === 2) delta *= window.innerHeight;

    delta = clamp(delta, -MAX_WHEEL_DELTA, MAX_WHEEL_DELTA);

    if (!frameId) {
      currentY = readScrollY();
      targetY = currentY;
    }

    var nextTarget = clamp(targetY + delta, 0, maxScrollY());
    if (!frameId && Math.abs(nextTarget - currentY) < 0.5) return;

    event.preventDefault();
    targetY = nextTarget;

    if (!frameId) {
      previousTime = 0;
      frameId = window.requestAnimationFrame(render);
    }
  }

  function getAnchorPosition(element) {
    var elementStyle = window.getComputedStyle(element);
    var rootStyle = window.getComputedStyle(root);
    var scrollPadding = parseFloat(rootStyle.scrollPaddingTop) || 0;
    var scrollMargin = parseFloat(elementStyle.scrollMarginTop) || 0;

    return readScrollY() + element.getBoundingClientRect().top -
      scrollPadding - scrollMargin;
  }

  function onAnchorClick(event) {
    if (event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }

    var link = event.target && event.target.closest ?
      event.target.closest("a[href^='#']") : null;

    if (!link || link.hasAttribute("download") ||
        (link.target && link.target !== "_self")) {
      return;
    }

    var hash = link.getAttribute("href");
    var destination = null;

    if (hash && hash !== "#") {
      try {
        destination = document.getElementById(
          decodeURIComponent(hash.slice(1))
        );
      } catch (error) {
        return;
      }
      if (!destination) return;
    }

    event.preventDefault();

    var nextUrl = hash === "#" ?
      window.location.pathname + window.location.search : hash;

    if (window.location.hash !== hash) {
      window.history.pushState(null, "", nextUrl);
    }

    if (event.detail === 0 && destination &&
        typeof destination.focus === "function") {
      var canFocus = destination.hasAttribute("tabindex") ||
        /^(A|AREA|BUTTON|INPUT|SELECT|TEXTAREA|SUMMARY)$/.test(
          destination.tagName
        );

      if (!canFocus) {
        destination.setAttribute("tabindex", "-1");
        destination.addEventListener("blur", function removeTemporaryTabindex() {
          destination.removeAttribute("tabindex");
        }, { once: true });
      }

      destination.focus({ preventScroll: true });
    }

    moveTo(destination ? getAnchorPosition(destination) : 0);
  }

  function onHistoryNavigation() {
    if (!window.location.hash) return;

    var id;
    try {
      id = decodeURIComponent(window.location.hash.slice(1));
    } catch (error) {
      return;
    }

    var destination = document.getElementById(id);
    if (destination) moveTo(getAnchorPosition(destination));
  }

  function onNativeScrollKey(event) {
    if (isEditableTarget(event.target)) return;

    var scrollKeys = [
      "ArrowDown", "ArrowUp", "PageDown", "PageUp",
      "Home", "End", " "
    ];

    if (scrollKeys.indexOf(event.key) !== -1) stopMotion();
  }

  function syncWhenIdle() {
    if (frameId) return;
    currentY = readScrollY();
    targetY = currentY;
  }

  window.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("scroll", syncWhenIdle, { passive: true });
  window.addEventListener("resize", syncWhenIdle, { passive: true });
  window.addEventListener("keydown", onNativeScrollKey);
  window.addEventListener("pointerdown", stopMotion, { passive: true });
  window.addEventListener("touchstart", stopMotion, { passive: true });
  window.addEventListener("pageshow", stopMotion);
  document.addEventListener("click", onAnchorClick);
  window.addEventListener("popstate", onHistoryNavigation);

  if (motionPreference && motionPreference.addEventListener) {
    motionPreference.addEventListener("change", function (event) {
      if (event.matches) {
        stopMotion();
        window.removeEventListener("wheel", onWheel);
        document.removeEventListener("click", onAnchorClick);
        window.removeEventListener("popstate", onHistoryNavigation);
      }
    });
  }
}());
