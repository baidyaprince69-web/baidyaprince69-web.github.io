/* Violin Prince — scroll-scrubbed 3D photo spiral */
(function () {
  'use strict';

  var root = document.querySelector('[data-video-spiral]');
  if (!root) return;

  var runway = root.querySelector('[data-spiral-runway]');
  var stage = root.querySelector('[data-spiral-stage]');
  var list = root.querySelector('[data-spiral-list]');
  var items = Array.prototype.slice.call(root.querySelectorAll('[data-spiral-item]'));
  var countOutput = root.querySelector('[data-spiral-count]');
  var titleOutput = root.querySelector('[data-spiral-title]');
  var reducedMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!runway || !stage || !list || items.length < 2) return;

  /* Prefer original 1280×720 thumbnails; fall back only when a size is unavailable. */
  function upgradeThumbnailSources() {
    var variants = ['maxresdefault.jpg', 'hq720.jpg', 'sddefault.jpg', 'hqdefault.jpg'];

    items.forEach(function (item) {
      var image = item.querySelector('img');
      var link = item.querySelector('.video-spiral__link');
      var videoId = item.getAttribute('data-video-id');
      if (!image || !link || !videoId) return;

      var original = image.getAttribute('data-thumbnail-original');
      var index = 0;
      var checkedIndex = -1;
      var candidates = variants.map(function (name) {
        return 'https://i.ytimg.com/vi/' + videoId + '/' + name;
      });
      if (original) candidates.push(original);

      function setBackdrop() {
        var current = image.currentSrc || image.src;
        link.style.setProperty('--spiral-thumbnail-bg', 'url("' + current.replace(/"/g, '%22') + '")');
      }

      function checkImage() {
        if (checkedIndex === index) return;
        checkedIndex = index;

        if (image.naturalWidth >= 640 && image.naturalHeight >= 360) {
          setBackdrop();
          return;
        }

        if (index < candidates.length - 1) {
          index += 1;
          checkedIndex = -1;
          image.src = candidates[index];
          if (image.complete) checkImage();
          return;
        }

        /* Keep the image rather than dropping a video from the gallery. */
        setBackdrop();
      }

      image.addEventListener('load', checkImage);
      image.addEventListener('error', function () {
        if (index < candidates.length - 1) {
          index += 1;
          checkedIndex = -1;
          image.src = candidates[index];
          if (image.complete) checkImage();
        }
      });

      image.src = candidates[0];
      if (image.complete) checkImage();
      else setBackdrop();
    });
  }

  upgradeThumbnailSources();
  if (reducedMotion) return;

  var activeIndex = -1;
  var frame = 0;
  var step = 0;
  var lastIndex = items.length - 1;
  var stickyTop = 0;
  var entryDistance = 0;
  var galleryDistance = 0;
  var exitDistance = 0;

  function clamp(value, minimum, maximum) {
    return Math.min(maximum, Math.max(minimum, value));
  }

  function setActive(index) {
    if (index === activeIndex) return;
    activeIndex = index;

    items.forEach(function (item, itemIndex) {
      var active = itemIndex === index;
      item.classList.toggle('is-active', active);
      var link = item.querySelector('a');
      if (link) {
        link.setAttribute('tabindex', active ? '0' : '-1');
        if (active) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      }
    });

    var activeItem = items[index];
    if (countOutput) {
      countOutput.textContent =
        String(index + 1).padStart(2, '0') + ' / ' +
        String(items.length).padStart(2, '0');
    }
    if (titleOutput && activeItem) {
      titleOutput.textContent = activeItem.getAttribute('data-video-title') || '';
    }
    stage.setAttribute(
      'aria-label',
      'Spiral gallery. Video ' + (index + 1) + ' of ' + items.length + ': ' +
      (activeItem ? activeItem.getAttribute('data-video-title') : '') +
      '. Scroll or use the arrow keys to move between videos.'
    );
  }

  function update() {
    frame = 0;
    var bounds = runway.getBoundingClientRect();
    var passed = stickyTop - bounds.top;

    /* Hold the first image for its entrance, then run the full helix. */
    var entryProgress = clamp(passed / Math.max(1, entryDistance), 0, 1);
    var galleryPassed = clamp(passed - entryDistance, 0, galleryDistance);
    var progress = clamp(galleryPassed / Math.max(1, galleryDistance), 0, 1);
    var exitProgress = clamp(
      (passed - entryDistance - galleryDistance) / Math.max(1, exitDistance),
      0,
      1
    );

    var rotation = -progress * lastIndex * 60;
    var translateY = -progress * lastIndex * step;

    list.style.transform =
      'translate3d(0,' + translateY.toFixed(2) + 'px,0) rotateY(' +
      rotation.toFixed(2) + 'deg)';

    /* Opening: the first photograph resolves into focus. */
    items[0].style.setProperty('--spiral-edge-opacity', entryProgress.toFixed(3));
    items[0].style.setProperty(
      '--spiral-edge-scale',
      (0.72 + entryProgress * 0.28).toFixed(3)
    );
    items[0].style.setProperty(
      '--spiral-edge-rotation',
      (-16 * (1 - entryProgress)).toFixed(2) + 'deg'
    );

    /* Closing: hold the final photograph in front, then let it recede. */
    items[lastIndex].style.setProperty(
      '--spiral-edge-opacity',
      (1 - exitProgress).toFixed(3)
    );
    items[lastIndex].style.setProperty(
      '--spiral-edge-scale',
      (1 - exitProgress * 0.24).toFixed(3)
    );
    items[lastIndex].style.setProperty(
      '--spiral-edge-rotation',
      (14 * exitProgress).toFixed(2) + 'deg'
    );

    setActive(clamp(Math.round(progress * lastIndex), 0, lastIndex));
  }

  function scheduleUpdate() {
    if (!frame) frame = window.requestAnimationFrame(update);
  }

  function layout() {
    var stageHeight = Math.max(1, stage.clientHeight);
    step = stageHeight / 6.5;
    stickyTop = parseFloat(window.getComputedStyle(stage).top) || 0;
    entryDistance = stageHeight * 0.34;
    galleryDistance = lastIndex * step;
    exitDistance = stageHeight * 0.38;

    root.style.setProperty('--spiral-radius',
      (window.innerWidth <= 760 ? Math.min(320, Math.max(245, window.innerWidth * 0.76)) :
        Math.min(440, Math.max(300, window.innerWidth * 0.32))) + 'px'
    );
    runway.style.setProperty(
      '--spiral-runway-height',
      (stageHeight + entryDistance + galleryDistance + exitDistance) + 'px'
    );

    items.forEach(function (item, index) {
      var tiltPattern = [-7, 4, 6, -5];
      item.style.setProperty('--spiral-angle', (index * 60) + 'deg');
      item.style.setProperty('--spiral-y', (index * step) + 'px');
      item.style.setProperty('--spiral-tilt', tiltPattern[index % tiltPattern.length] + 'deg');
    });

    scheduleUpdate();
  }

  function goTo(index) {
    var next = clamp(index, 0, lastIndex);
    var bounds = runway.getBoundingClientRect();
    var startAt = window.scrollY + bounds.top - stickyTop;
    window.scrollTo({
      top: startAt + entryDistance + next * step,
      behavior: 'smooth'
    });
  }

  stage.addEventListener('keydown', function (event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault();
      goTo(activeIndex + 1);
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault();
      goTo(activeIndex - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      goTo(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      goTo(lastIndex);
    }
  });

  root.classList.add('is-enhanced');
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', layout, { passive: true });
  layout();
  setActive(0);
  scheduleUpdate();
}());
