/* 원광쇼트산업 홈페이지 스크립트 – 외부 라이브러리 없이 동작 */
(function () {
  'use strict';

  document.documentElement.classList.add('js');

  /* ---------- 헤더 그림자 ---------- */
  var header = document.getElementById('siteHeader');
  function onScroll() {
    if (!header) return;
    if (window.scrollY > 8) header.classList.add('is-scrolled');
    else header.classList.remove('is-scrolled');
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- 모바일 메뉴 ---------- */
  var navToggle = document.getElementById('navToggle');
  var primaryNav = document.getElementById('primaryNav');
  if (navToggle && primaryNav) {
    navToggle.addEventListener('click', function () {
      var open = primaryNav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      navToggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    });
    primaryNav.addEventListener('click', function (e) {
      if (e.target.closest('a') && window.innerWidth <= 860) {
        primaryNav.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.setAttribute('aria-label', '메뉴 열기');
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 860) {
        primaryNav.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- 작업 사례 분류 필터 ---------- */
  var chips = Array.prototype.slice.call(document.querySelectorAll('.filter-bar .chip'));
  var cards = Array.prototype.slice.call(document.querySelectorAll('#galleryGrid .g-card'));
  var emptyMsg = document.getElementById('galleryEmpty');

  function applyFilter(cat) {
    var shown = 0;
    cards.forEach(function (card) {
      var match = cat === 'all' || card.getAttribute('data-cat') === cat;
      card.classList.toggle('is-hidden', !match);
      if (match) shown++;
    });
    if (emptyMsg) emptyMsg.hidden = shown !== 0;
    chips.forEach(function (chip) {
      var active = chip.getAttribute('data-filter') === cat;
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      applyFilter(chip.getAttribute('data-filter'));
    });
  });

  /* ---------- 사진 확대(라이트박스) ---------- */
  var lightbox = document.getElementById('lightbox');
  var lbImg = document.getElementById('lbImg');
  var lbCap = document.getElementById('lbCap');
  var lbClose = document.getElementById('lbClose');
  var lbPrev = document.getElementById('lbPrev');
  var lbNext = document.getElementById('lbNext');
  var currentList = [];
  var currentIndex = 0;
  var lastFocused = null;

  function visibleGalleryImages() {
    var list = [];
    cards.forEach(function (card) {
      if (card.classList.contains('is-hidden')) return;
      var title = card.querySelector('.g-body h3');
      var titleText = title ? title.textContent.trim() : '';
      Array.prototype.forEach.call(card.querySelectorAll('.g-pair figure'), function (fig) {
        var img = fig.querySelector('img');
        if (!img) return;
        var label = fig.querySelector('figcaption');
        var state = label ? label.textContent.trim() : '';
        list.push({
          src: img.getAttribute('src'),
          alt: img.getAttribute('alt') || '',
          caption: (titleText ? titleText + ' · ' : '') + state
        });
      });
    });
    return list;
  }

  function showImage(i) {
    if (!currentList.length) return;
    currentIndex = (i + currentList.length) % currentList.length;
    var item = currentList[currentIndex];
    lbImg.src = item.src;
    lbImg.alt = item.alt;
    lbCap.textContent = item.caption + '  (' + (currentIndex + 1) + ' / ' + currentList.length + ')';
  }

  function equipmentImages() {
    var buttons = Array.prototype.slice.call(document.querySelectorAll('.equip-grid .equip-photo'));
    return buttons.map(function (btn) {
      var img = btn.querySelector('img');
      var card = btn.closest ? btn.closest('.equip-card') : btn.parentNode;
      var title = card ? card.querySelector('figcaption strong') : null;
      var desc = card ? card.querySelector('figcaption .equip-desc') : null;
      return {
        src: img ? img.getAttribute('src') : '',
        alt: img ? (img.getAttribute('alt') || '') : '',
        caption: (title ? title.textContent.trim() : '') + (desc ? ' · ' + desc.textContent.trim() : '')
      };
    });
  }

  function openLightboxAt(list, idx) {
    if (!lightbox || !list.length) return;
    currentList = list;
    lastFocused = document.activeElement;
    showImage(idx || 0);
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    lbClose.focus();
  }

  function openLightbox(src) {
    var list = visibleGalleryImages();
    var idx = 0;
    for (var k = 0; k < list.length; k++) {
      if (list[k].src === src) { idx = k; break; }
    }
    openLightboxAt(list, idx);
  }

  function closeLightbox() {
    lightbox.hidden = true;
    lbImg.src = '';
    document.body.style.overflow = '';
    if (lastFocused && lastFocused.focus) lastFocused.focus();
  }

  document.querySelectorAll('#galleryGrid .g-pair figure').forEach(function (fig) {
    fig.addEventListener('click', function () {
      var img = fig.querySelector('img');
      if (img) openLightbox(img.getAttribute('src'));
    });
  });

  document.querySelectorAll('.equip-grid .equip-photo').forEach(function (btn, i) {
    btn.addEventListener('click', function () {
      openLightboxAt(equipmentImages(), i);
    });
  });

  if (lightbox) {
    lbClose.addEventListener('click', closeLightbox);
    lbPrev.addEventListener('click', function () { showImage(currentIndex - 1); });
    lbNext.addEventListener('click', function () { showImage(currentIndex + 1); });
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener('keydown', function (e) {
      if (lightbox.hidden) return;
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') showImage(currentIndex - 1);
      else if (e.key === 'ArrowRight') showImage(currentIndex + 1);
    });
  }

  /* ---------- 스크롤 등장 효과 ---------- */
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window && reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  }
})();
