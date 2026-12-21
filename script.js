/* =========================================================
   원광쇼트산업 – 인터랙티브 스크립트 (외부 라이브러리 없음)
   1) 스크롤 진행률·헤더  2) 모바일 메뉴  3) 실시간 가동 시계
   4) 쇼트블라스트 스파크 캔버스  5) 숫자 카운트업  6) 스크롤 등장
   7) 10초 공정찾기 시뮬레이터  8) 전·후 비교 슬라이더·필터·라이트박스
   9) 보유장비 필터·스펙 모달  10) FAQ 아코디언  11) 복사 토스트
  12) 쇼트 녹 박리 미니게임 (Canvas 2D + Web Audio)
   ========================================================= */
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('js');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PHONE = '010-2747-4369';
  var PHONE_TEL = 'tel:' + PHONE;
  var PHONE_SMS = 'sms:' + PHONE;

  /* ---------- 공통: 토스트 ---------- */
  var toastEl = document.getElementById('toast');
  var toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-show');
    }, 2600);
  }

  function copyText(text, okMsg) {
    var done = function () { showToast(okMsg || '복사됐습니다.'); };
    var fail = function () { showToast('복사가 안 됐어요. 길게 눌러 선택해 주세요.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        fallbackCopy(text) ? done() : fail();
      });
    } else {
      fallbackCopy(text) ? done() : fail();
    }
  }
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  }

  /* ---------- 1) 스크롤 진행률 · 헤더 ---------- */
  var scrollBar = document.getElementById('scrollBar');
  var header = document.getElementById('siteHeader');
  var scrollTicking = false;
  function updateScroll() {
    scrollTicking = false;
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var y = window.scrollY || doc.scrollTop || 0;
    var p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
    if (scrollBar) scrollBar.style.width = (p * 100).toFixed(2) + '%';
    if (header) header.classList.toggle('is-scrolled', y > 8);
  }
  window.addEventListener('scroll', function () {
    if (!scrollTicking) {
      scrollTicking = true;
      window.requestAnimationFrame(updateScroll);
    }
  }, { passive: true });
  window.addEventListener('resize', updateScroll);
  updateScroll();

  /* ---------- 2) 모바일 메뉴 ---------- */
  var navToggle = document.getElementById('navToggle');
  var primaryNav = document.getElementById('primaryNav');
  if (navToggle && primaryNav) {
    var closeNav = function () {
      primaryNav.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.setAttribute('aria-label', '메뉴 열기');
    };
    navToggle.addEventListener('click', function () {
      var open = primaryNav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      navToggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    });
    primaryNav.addEventListener('click', function (e) {
      if (e.target.closest('a') && window.innerWidth <= 860) closeNav();
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 860) closeNav();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && primaryNav.classList.contains('is-open')) closeNav();
    });
  }

  /* ---------- 3) 실시간 가동 시계 ---------- */
  (function liveClock() {
    var el = document.getElementById('liveClock');
    if (!el) return;
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var tick = function () {
      var d = new Date();
      el.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
    };
    tick();
    setInterval(tick, 1000);
  })();

  /* ---------- 마퀴 복제(끊김 없는 루프) ---------- */
  (function initMarquee() {
    var track = document.getElementById('marqueeTrack');
    if (!track) return;
    track.style.gap = '0px';
    Array.prototype.forEach.call(track.children, function (el) {
      el.style.marginRight = '26px';
    });
    track.innerHTML = track.innerHTML + track.innerHTML;
  })();

  /* ---------- 4) 쇼트블라스트 스파크 캔버스 ---------- */
  (function initSparks() {
    var canvas = document.getElementById('sparkCanvas');
    if (!canvas) return;
    var hero = canvas.closest('.hero') || canvas.parentNode;
    var ctx = canvas.getContext ? canvas.getContext('2d') : null;
    if (!ctx) return;

    var isMobile = window.matchMedia('(max-width: 860px)').matches;
    var W = 0, H = 0, dpr = 1;
    var MAX = isMobile ? 85 : 155;
    var particles = [];
    var heroVisible = true;
    var rect = { left: 0, top: 0 };

    if (reduceMotion) {
      canvas.style.display = 'none';
      return;
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = canvas.clientWidth || hero.clientWidth || window.innerWidth;
      H = canvas.clientHeight || hero.clientHeight || 600;
      canvas.width = Math.max(1, Math.floor(W * dpr));
      canvas.height = Math.max(1, Math.floor(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      rect = canvas.getBoundingClientRect();
    }
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('scroll', function () { rect = canvas.getBoundingClientRect(); }, { passive: true });

    var colors = ['#ff7a1a', '#ffb066', '#ffd9a8', '#fff3e0', '#cfd8e3'];
    function rand(a, b) { return a + Math.random() * (b - a); }

    function spawnSpark(x, y, vx, vy, opt) {
      if (particles.length >= MAX) return;
      opt = opt || {};
      particles.push({
        type: 'spark',
        x: x, y: y, vx: vx, vy: vy,
        life: 1,
        decay: opt.decay || rand(0.018, 0.042),
        size: opt.size || rand(1, 2.2),
        color: colors[(Math.random() * colors.length) | 0],
        grav: opt.grav === undefined ? 0.08 : opt.grav,
        drag: 0.985
      });
    }
    function spawnBall(x, y, vx, vy) {
      if (particles.length >= MAX) return;
      particles.push({
        type: 'ball',
        x: x, y: y, vx: vx, vy: vy,
        life: 1,
        decay: rand(0.012, 0.022),
        r: rand(1.8, 3.6),
        color: '#cfd8e3',
        grav: 0.16,
        drag: 0.992
      });
    }
    function burst(x, y, n, power) {
      n = n || 18; power = power || 5;
      for (var i = 0; i < n; i++) {
        var a = Math.random() * Math.PI * 2;
        var sp = rand(0.5, power) * (Math.random() < 0.3 ? 1.6 : 1);
        spawnSpark(x, y, Math.cos(a) * sp, Math.sin(a) * sp - 0.6, { grav: 0.12 });
      }
      var balls = Math.max(2, Math.round(n / 6));
      for (var j = 0; j < balls; j++) {
        var a2 = Math.random() * Math.PI * 2;
        spawnBall(x, y, Math.cos(a2) * rand(0.5, 2.4), Math.sin(a2) * rand(0.5, 2.4) - 1);
      }
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        heroVisible = entries[0].isIntersecting;
      }, { threshold: 0.02 }).observe(hero);
    }
    document.addEventListener('visibilitychange', function () {
      lastFrame = performance.now();
    });

    var lastX = null, lastY = null, lastT = 0;
    hero.addEventListener('pointermove', function (e) {
      var x = e.clientX - rect.left;
      var y = e.clientY - rect.top;
      if (x < 0 || y < 0 || x > W || y > H) return;
      var now = performance.now();
      if (lastX !== null && now - lastT < 90) {
        var dx = x - lastX, dy = y - lastY;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 1.5) return;
        var speed = Math.min(dist, 40);
        var count = Math.min(4, 1 + Math.floor(speed / 10));
        var baseAng = Math.atan2(dy, dx) + Math.PI;
        for (var i = 0; i < count; i++) {
          var ang = baseAng + rand(-0.9, 0.9);
          var sp = rand(0.8, 2.6) * (0.6 + speed / 30);
          spawnSpark(
            x + rand(-3, 3), y + rand(-3, 3),
            Math.cos(ang) * sp + dx * 0.08,
            Math.sin(ang) * sp + dy * 0.08 - rand(0, 0.8),
            { grav: 0.1 }
          );
        }
        if (speed > 18 && Math.random() < 0.25) {
          spawnBall(x, y, dx * 0.12 + rand(-0.6, 0.6), dy * 0.12 + rand(-0.6, 0.6));
        }
      }
      lastX = x; lastY = y; lastT = now;
    }, { passive: true });
    hero.addEventListener('pointerleave', function () { lastX = null; });
    hero.addEventListener('pointerdown', function (e) {
      if (e.target.closest && e.target.closest('a,button,input,select,textarea')) return;
      var x = e.clientX - rect.left;
      var y = e.clientY - rect.top;
      if (x < 0 || y < 0 || x > W || y > H) return;
      burst(x, y, 22, 5.5);
    }, { passive: true });

    var ambientTimer = 0;
    var lastFrame = performance.now();

    function frame(now) {
      window.requestAnimationFrame(frame);
      if (!heroVisible || document.hidden) { lastFrame = now; return; }
      var dt = Math.min(2.5, (now - lastFrame) / 16.67 || 1);
      lastFrame = now;
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';

      ambientTimer += dt;
      if (ambientTimer > (isMobile ? 26 : 14) && particles.length < MAX - 8) {
        ambientTimer = 0;
        var ox = Math.random() < 0.65 ? rand(0, W * 0.35) : rand(0, W);
        var oy = H + 6;
        var n = 1 + ((Math.random() * 2) | 0);
        for (var k = 0; k < n; k++) {
          spawnSpark(ox + rand(-8, 8), oy, rand(-0.6, 0.8), rand(-3.2, -1.2), {
            grav: 0.05, decay: rand(0.006, 0.013), size: rand(0.8, 1.8)
          });
        }
      }

      for (var i = particles.length - 1; i >= 0; i--) {
        var p = particles[i];
        var dragD = Math.pow(p.drag, dt);
        p.vx *= dragD;
        p.vy = p.vy * dragD + p.grav * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= p.decay * dt;
        if (p.life <= 0 || p.y > H + 30 || p.x < -30 || p.x > W + 30) {
          particles.splice(i, 1);
          continue;
        }
        if (p.type === 'spark') {
          var a = Math.max(0, Math.min(1, p.life));
          ctx.globalAlpha = a;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size * (0.6 + a * 0.6);
          ctx.lineCap = 'round';
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.moveTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        } else {
          var b = Math.max(0, Math.min(1, p.life));
          ctx.globalAlpha = b;
          var g = ctx.createRadialGradient(p.x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.1, p.x, p.y, p.r * 1.2);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.45, '#cfd8e3');
          g.addColorStop(1, 'rgba(120,140,165,0)');
          ctx.fillStyle = g;
          ctx.shadowColor = 'rgba(255,176,102,0.8)';
          ctx.shadowBlur = 6;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * (0.7 + b * 0.5), 0, 6.283);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
      ctx.globalCompositeOperation = 'source-over';
    }
    window.requestAnimationFrame(frame);
    setTimeout(function () { burst(W * 0.16, H * 0.62, 26, 5); }, 350);
  })();

  /* ---------- 5) 숫자 카운트업 ---------- */
  (function initCounters() {
    var counters = Array.prototype.slice.call(document.querySelectorAll('.count'));
    if (!counters.length) return;
    function animate(el) {
      var target = parseFloat(el.getAttribute('data-target'));
      if (isNaN(target)) return;
      var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
      var dur = reduceMotion ? 1 : 1500;
      var start = null;
      function fmt(v) { return decimals ? v.toFixed(decimals) : String(Math.round(v)); }
      function step(ts) {
        if (start === null) start = ts;
        var p = Math.min(1, (ts - start) / dur);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(target * eased);
        if (p < 1) window.requestAnimationFrame(step);
        else el.textContent = fmt(target);
      }
      window.requestAnimationFrame(step);
    }
    if ('IntersectionObserver' in window) {
      var cio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            animate(en.target);
            cio.unobserve(en.target);
          }
        });
      }, { threshold: 0.35 });
      counters.forEach(function (c) { cio.observe(c); });
    } else {
      counters.forEach(animate);
    }
  })();

  /* ---------- 6) 스크롤 등장 효과 ---------- */
  (function initReveal() {
    var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
    if (!reveals.length) return;
    reveals.forEach(function (el) {
      var sibs = el.parentElement ? Array.prototype.filter.call(el.parentElement.children, function (c) {
        return c.classList && c.classList.contains('reveal');
      }) : [el];
      var idx = sibs.indexOf(el);
      if (idx > 0) el.style.setProperty('--rd', Math.min(idx, 5) * 70 + 'ms');
    });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
      reveals.forEach(function (el) { io.observe(el); });
    } else {
      reveals.forEach(function (el) { el.classList.add('is-visible'); });
    }
  })();

  /* ---------- 7) 10초 공정찾기 시뮬레이터 ---------- */
  (function initFinder() {
    var opts = Array.prototype.slice.call(document.querySelectorAll('.opt[data-group]'));
    if (!opts.length) return;

    var LABELS = {
      mat: { steel: '철 · 주물', sus: 'SUS · 스텐', alu: '알루미늄', plate: '도금·피막 박리' },
      surf: { rust: '녹·흑피 제거', weld: '용접비드·스케일', prep: '도장 전처리', matte: '무광 샌딩 마감' },
      vol: { small: '소량 샘플', bulk: '대량 양산', rush: '야간·당일 긴급' }
    };
    var state = { mat: null, surf: null, vol: null };
    var summaryText = '';

    var placeholder = document.getElementById('frPlaceholder');
    var content = document.getElementById('frContent');
    var pickedEl = document.getElementById('frPicked');
    var equipEl = document.getElementById('frEquip');
    var descEl = document.getElementById('frDesc');
    var machineEl = document.getElementById('frMachine');
    var flowEl = document.getElementById('frFlow');
    var pointsEl = document.getElementById('frPoints');
    var particleEl = document.getElementById('frParticle');
    var timingEl = document.getElementById('frTiming');
    var callEl = document.getElementById('frCall');
    var smsEl = document.getElementById('frSms');
    var copyEl = document.getElementById('frCopy');
    var resetEl = document.getElementById('frReset');
    var barEl = document.getElementById('finderBar');
    var countEl = document.getElementById('finderCount');
    var steps = Array.prototype.slice.call(document.querySelectorAll('.fstep'));

    function buildRec(mat, surf, vol) {
      var equipName, equipLine, equipDesc, particle, timing;

      if (mat === 'steel') {
        if (surf === 'matte' && vol !== 'bulk') {
          equipName = '에이프론 쇼트기 (노즐 6개) + 수동 샌딩';
          equipLine = '에이프론 쇼트기(노즐 6개)로 넓은 면을 고르게 쏘고, 모서리는 수동 샌딩으로 마무리합니다.';
          equipDesc = '노즐 6개가 달린 에이프론 챔버라 평판·판재류를 고르게 샌딩 마감할 수 있습니다.';
          particle = '쇼트볼 + 수동 샌딩 (필요 시 0.3mm 서스라운드볼)';
        } else if (vol === 'bulk') {
          equipName = '컨베이어 쇼트기 · 대형 행거쇼트기';
          equipLine = '작은 부품은 링 행거에 걸어 컨베이어로, 크고 무거운 부품은 대형 행거쇼트기로 처리합니다.';
          equipDesc = '대량 물량은 컨베이어 라인으로 한 번에, 부피가 큰 철판·H빔·주물은 대형 행거 챔버로 나눠 작업합니다.';
          particle = '쇼트볼 (강재용)';
        } else if (vol === 'rush') {
          equipName = '대형 행거쇼트기 (야간 라인)';
          equipLine = '24시간 가동 라인에서 대형 행거쇼트기로 밤사이 작업해 납기에 맞춥니다.';
          equipDesc = '야간·새벽에도 설비가 돌아가 급한 물량을 바로 입고해 작업할 수 있습니다.';
          particle = '쇼트볼 (강재용)';
        } else {
          equipName = '중형 행거쇼트기 + 수동 샌딩';
          equipLine = '부품을 행거에 걸어 중형 챔버에서 쏘고, 구멍 안쪽·모서리는 수동 샌딩으로 보완합니다.';
          equipDesc = '소량·중형 부품을 걸이대에 걸어 고르게 처리하고, 손이 닿기 어려운 곳은 수동으로 마무리합니다.';
          particle = '쇼트볼 (강재용) + 수동 샌딩';
        }
      } else if (mat === 'sus') {
        if (vol === 'bulk') {
          equipName = '컨베이어 쇼트기 + 0.3mm 서스라운드볼';
          equipLine = '작은 SUS 부품을 링 행거에 여러 개 걸어 0.3mm 서스라운드볼로 대량 샌딩합니다.';
          equipDesc = '링 행거에 여러 개를 걸어 한 번에 돌려 대량 물량도 고른 무광 면으로 맞춥니다.';
        } else if (vol === 'rush') {
          equipName = '행거쇼트기 (야간 라인) + 0.3mm 서스라운드볼';
          equipLine = '야간 라인에서 행거쇼트기와 0.3mm 서스라운드볼로 스테인리스 표면을 바로 잡습니다.';
          equipDesc = '24시간 가동으로 급한 SUS 부품도 당일·야간 작업 상담이 가능합니다.';
        } else {
          equipName = '행거쇼트기 + 0.3mm 서스라운드볼 샌딩';
          equipLine = '행거쇼트기로 기본 스케일을 제거하고 0.3mm 서스라운드볼로 모재 손상을 줄여 고른 무광 면을 냅니다.';
          equipDesc = '스테인리스 모재가 상하지 않게 부드러운 0.3mm 서스라운드볼을 사용합니다.';
        }
        particle = '0.3mm 서스라운드볼';
      } else if (mat === 'alu') {
        if (vol === 'bulk') {
          equipName = '에이프론 쇼트기 · 컨베이어 쇼트기';
          equipLine = '에이프론 쇼트기(노즐 6개)와 컨베이어 라인을 물량에 맞게 나눠 씁니다.';
          equipDesc = '알루미늄은 부드러운 소재라 노즐 6개 에이프론으로 압력과 입자를 조절해 고르게 쏩니다.';
        } else if (vol === 'rush') {
          equipName = '에이프론 쇼트기 (야간 라인)';
          equipLine = '야간에도 에이프론 쇼트기로 알루미늄 표면을 바로 정리합니다.';
          equipDesc = '노즐 6개 에이프론 샌딩기로 문을 열고 넣어 고르게 쏩니다.';
        } else {
          equipName = '에이프론 쇼트기 (노즐 6개)';
          equipLine = '에이프론 쇼트기에 넣어 노즐 6개로 알루미늄 표면을 부드럽고 고르게 처리합니다.';
          equipDesc = '알루미늄 압출재·가스관·프레임·휠의 산화층과 오염을 모재 손상 없이 정리합니다.';
        }
        particle = '알루미늄용 부드러운 입자 (글라스비드 등)';
      } else {
        if (vol === 'bulk') {
          equipName = '컨베이어 쇼트기 (링 행거 대량)';
          equipLine = '링 행거에 여러 개를 걸어 컨베이어로 한 번에 도금·피막을 벗겨냅니다.';
          equipDesc = '아연도금·니켈·크롬·열처리 피막·도장층을 쇼트로 깨끗하게 박리합니다.';
        } else if (vol === 'rush') {
          equipName = '대형 행거쇼트기 (야간 라인)';
          equipLine = '야간 라인에서 대형 행거쇼트기로 도금층·피막을 벗겨냅니다.';
          equipDesc = '긴 철봉·판재처럼 부피가 있는 부품도 통째로 들어가 박리할 수 있습니다.';
        } else {
          equipName = '대형 행거쇼트기';
          equipLine = '대형 행거쇼트기 챔버에 매달아 도금층·코팅층·열처리 피막을 벗겨냅니다.';
          equipDesc = '긴 철봉·판재처럼 부피가 있는 부품도 통째로 들어가 박리할 수 있습니다.';
        }
        particle = '쇼트볼 (도금·피막 박리용)';
      }

      var surfPoint;
      if (surf === 'rust') surfPoint = '녹·흑피가 앉은 부위를 쇼트로 벗겨내 금속 모재를 드러냅니다.';
      else if (surf === 'weld') surfPoint = '용접비드 자국과 열에 그을린 스케일을 고르게 정리합니다.';
      else if (surf === 'prep') surfPoint = '도장·분체도장·아노다이징 전에 접착력 좋은 고른 면을 만듭니다.';
      else surfPoint = mat === 'sus'
        ? '0.3mm 서스라운드볼로 모재 손상을 줄이고 고른 무광 면을 냅니다.'
        : '쇼트로 고른 무광 샌딩 면을 만들어 도장·도금 없이도 깔끔하게 마감합니다.';

      var matPoint = mat === 'steel' ? '철판·형강·H빔·파이프·주물까지 크기와 두께에 맞는 챔버를 골라 쏩니다.'
        : mat === 'sus' ? '0.3mm 서스라운드볼을 써서 스테인리스 모재가 상하지 않게 고른 무광 면을 만듭니다.'
        : mat === 'alu' ? '알루미늄은 모재가 부드러워 노즐 6개 에이프론으로 압력과 입자를 조절해 씁니다.'
        : '아연도금·니켈·크롬·열처리 피막·도장층을 벗겨 재도금·재도장 전처리로 씁니다.';

      var volPoint = vol === 'small' ? '부품 1개부터 소량 샘플까지 받습니다. 사진 한 장이면 견적이 빠릅니다.'
        : vol === 'bulk' ? '팔레트·링 행거 단위로 한 번에 처리해 대량 양산 납기에 맞춥니다.'
        : '24시간 연중무휴라 야간·새벽·주말 입고도 바로 상담합니다.';

      timing = vol === 'small' ? '소량은 당일 출고 상담 가능'
        : vol === 'bulk' ? '물량에 맞춰 작업 일정 미리 안내'
        : '야간·당일 긴급 작업 상담 가능';

      var step3 = mat === 'alu' && vol !== 'bulk' ? '에이프론 챔버 투입'
        : vol === 'bulk' && mat !== 'steel' ? '링 행거 투입'
        : '행거·트레이 투입';
      var step4 = mat === 'plate' ? '쇼트 블라스트 박리' : '쇼트 블라스트';
      var step5 = surf === 'matte' ? '표면 균일도 검수' : '표면 검수';
      var step6 = vol === 'rush' ? '야간 작업·당일 출고' : '검수·포장·출고';
      var flow = ['전화·문자 접수', '입고·검수', step3, step4, step5, step6];

      return {
        equipName: equipName, equipLine: equipLine, equipDesc: equipDesc,
        particle: particle, timing: timing, flow: flow,
        points: [surfPoint, matPoint, volPoint]
      };
    }

    function render() {
      var chosen = ['mat', 'surf', 'vol'].filter(function (g) { return !!state[g]; });
      if (countEl) countEl.textContent = String(chosen.length);
      if (barEl) barEl.style.width = (chosen.length / 3 * 100) + '%';
      steps.forEach(function (st) {
        var g = st.getAttribute('data-step');
        var key = g === '1' ? 'mat' : g === '2' ? 'surf' : 'vol';
        st.classList.toggle('is-current', !state[key] && chosen.length === parseInt(g, 10) - 1);
      });

      if (chosen.length < 3) {
        if (content) content.hidden = true;
        if (placeholder) placeholder.hidden = false;
        return;
      }
      var r = buildRec(state.mat, state.surf, state.vol);
      if (placeholder) placeholder.hidden = true;
      if (content) {
        content.hidden = false;
        content.style.animation = 'none';
        void content.offsetWidth;
        content.style.animation = '';
      }

      if (pickedEl) {
        pickedEl.innerHTML = '';
        ['mat', 'surf', 'vol'].forEach(function (g) {
          var s = document.createElement('span');
          s.textContent = LABELS[g][state[g]];
          pickedEl.appendChild(s);
        });
      }
      if (equipEl) equipEl.textContent = r.equipName;
      if (descEl) descEl.textContent = r.equipDesc;
      if (machineEl) machineEl.textContent = r.equipLine;
      if (particleEl) particleEl.textContent = r.particle;
      if (timingEl) timingEl.textContent = r.timing;
      if (flowEl) {
        flowEl.innerHTML = '';
        r.flow.forEach(function (step) {
          var li = document.createElement('li');
          li.textContent = step;
          flowEl.appendChild(li);
        });
      }
      if (pointsEl) {
        pointsEl.innerHTML = '';
        r.points.forEach(function (pt) {
          var li = document.createElement('li');
          li.textContent = pt;
          pointsEl.appendChild(li);
        });
      }

      summaryText = '[원광쇼트산업 공정 찾기 결과]\n' +
        '· 재질: ' + LABELS.mat[state.mat] + '\n' +
        '· 표면: ' + LABELS.surf[state.surf] + '\n' +
        '· 물량/긴급도: ' + LABELS.vol[state.vol] + '\n' +
        '· 추천 설비: ' + r.equipName + '\n' +
        '· 예상 공정: ' + r.flow.join(' → ') + '\n' +
        '· 예상 일정: ' + r.timing;

      if (smsEl) smsEl.href = PHONE_SMS + '?body=' + encodeURIComponent(summaryText + '\n\n부품 사진 첨부합니다.');
      if (callEl) callEl.href = PHONE_TEL;
    }

    opts.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var g = btn.getAttribute('data-group');
        var v = btn.getAttribute('data-val');
        state[g] = v;
        opts.forEach(function (o) {
          if (o.getAttribute('data-group') === g) {
            var on = o === btn;
            o.classList.toggle('is-active', on);
            o.setAttribute('aria-pressed', on ? 'true' : 'false');
          }
        });
        render();
        if (window.innerWidth <= 1024) {
          var res = document.getElementById('finderResult');
          if (res && state.mat && state.surf && state.vol && res.getBoundingClientRect().top > window.innerHeight * 0.6) {
            res.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
          }
        }
      });
    });

    if (resetEl) {
      resetEl.addEventListener('click', function () {
        state = { mat: null, surf: null, vol: null };
        opts.forEach(function (o) {
          o.classList.remove('is-active');
          o.setAttribute('aria-pressed', 'false');
        });
        render();
        var first = document.querySelector('.fstep');
        if (first) first.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      });
    }

    if (copyEl) {
      copyEl.addEventListener('click', function () {
        if (!summaryText) return;
        copyText(summaryText, '선택 내용이 복사됐어요. 문자에 붙여넣어 주세요.');
      });
    }

    render();
  })();

  /* ---------- 8) 갤러리: 비교 슬라이더 · 필터 · 라이트박스 ---------- */
  (function initGallery() {
    var grid = document.getElementById('galleryGrid');
    if (!grid) return;
    var cards = Array.prototype.slice.call(grid.querySelectorAll('.g-card'));
    var chips = Array.prototype.slice.call(document.querySelectorAll('.gallery .filter-bar .chip'));
    var emptyMsg = document.getElementById('galleryEmpty');

    // 비교 슬라이더
    Array.prototype.forEach.call(document.querySelectorAll('[data-compare]'), function (box) {
      var range = box.querySelector('.g-range');
      if (!range) return;
      var sync = function () {
        box.style.setProperty('--pos', range.value + '%');
      };
      range.addEventListener('input', sync);
      sync();
    });

    // 필터 개수 표시
    function cardTags(card) {
      return (card.getAttribute('data-tags') || '').split(/\s+/).filter(Boolean);
    }
    chips.forEach(function (chip) {
      var f = chip.getAttribute('data-filter');
      var n = f === 'all' ? cards.length : cards.filter(function (c) { return cardTags(c).indexOf(f) !== -1; }).length;
      var cnt = chip.querySelector('.chip-count');
      if (cnt) cnt.textContent = n ? String(n) : '';
    });

    function applyFilter(cat) {
      var shown = 0;
      cards.forEach(function (card) {
        var match = cat === 'all' || cardTags(card).indexOf(cat) !== -1;
        card.classList.toggle('is-hidden', !match);
        if (match) {
          shown++;
          card.classList.add('is-visible');
        }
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

    // 라이트박스
    var lightbox = document.getElementById('lightbox');
    var lbCompare = document.getElementById('lbCompare');
    var lbBefore = document.getElementById('lbBefore');
    var lbAfter = document.getElementById('lbAfter');
    var lbImg = document.getElementById('lbImg');
    var lbCap = document.getElementById('lbCap');
    var lbHint = document.getElementById('lbHint');
    var lbRange = document.getElementById('lbRange');
    var lbClose = document.getElementById('lbClose');
    var lbPrev = document.getElementById('lbPrev');
    var lbNext = document.getElementById('lbNext');
    var currentList = [];
    var currentIndex = 0;
    var lastFocused = null;

    function visibleCards() {
      return cards.filter(function (c) { return !c.classList.contains('is-hidden'); });
    }

    function buildItems() {
      return visibleCards().map(function (card) {
        var title = card.querySelector('.g-body h3');
        var titleText = title ? title.textContent.trim() : '';
        var isSingle = !!card.querySelector('.g-compare.is-single');
        if (isSingle) {
          var img = card.querySelector('.g-before');
          return {
            single: true,
            src: img ? img.getAttribute('src') : '',
            alt: img ? (img.getAttribute('alt') || '') : '',
            caption: titleText
          };
        }
        var before = card.querySelector('.g-before');
        var after = card.querySelector('.g-after');
        return {
          single: false,
          before: before ? before.getAttribute('src') : '',
          beforeAlt: before ? (before.getAttribute('alt') || '') : '',
          after: after ? after.getAttribute('src') : '',
          afterAlt: after ? (after.getAttribute('alt') || '') : '',
          caption: titleText
        };
      });
    }

    function showLb(i) {
      if (!currentList.length) return;
      currentIndex = (i + currentList.length) % currentList.length;
      var item = currentList[currentIndex];
      if (item.single) {
        if (lbCompare) lbCompare.hidden = true;
        if (lbImg) {
          lbImg.hidden = false;
          lbImg.src = item.src;
          lbImg.alt = item.alt;
        }
        if (lbHint) lbHint.textContent = '← → 키로 다른 사진 보기';
      } else {
        if (lbImg) lbImg.hidden = true;
        if (lbCompare) {
          lbCompare.hidden = false;
          lbBefore.src = item.before;
          lbBefore.alt = item.beforeAlt;
          lbAfter.src = item.after;
          lbAfter.alt = item.afterAlt;
          if (lbRange) {
            lbRange.value = 50;
            lbCompare.style.setProperty('--pos', '50%');
          }
        }
        if (lbHint) lbHint.textContent = '← → 키로 다른 사진 · 슬라이더를 드래그해 전·후 비교';
      }
      if (lbCap) lbCap.textContent = item.caption + '  (' + (currentIndex + 1) + ' / ' + currentList.length + ')';
    }

    function openLightbox(card) {
      if (!lightbox) return;
      currentList = buildItems();
      var vis = visibleCards();
      var idx = vis.indexOf(card);
      if (idx < 0) idx = 0;
      lastFocused = document.activeElement;
      showLb(idx);
      lightbox.hidden = false;
      document.body.style.overflow = 'hidden';
      if (lbClose) lbClose.focus();
    }
    function closeLightbox() {
      if (!lightbox) return;
      lightbox.hidden = true;
      document.body.style.overflow = '';
      if (lbBefore) lbBefore.removeAttribute('src');
      if (lbAfter) lbAfter.removeAttribute('src');
      if (lbImg) lbImg.removeAttribute('src');
      if (lastFocused && lastFocused.focus) lastFocused.focus();
    }

    Array.prototype.forEach.call(grid.querySelectorAll('.g-zoom'), function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        var card = btn.closest('.g-card');
        if (card) openLightbox(card);
      });
    });

    if (lbRange && lbCompare) {
      lbRange.addEventListener('input', function () {
        lbCompare.style.setProperty('--pos', lbRange.value + '%');
      });
    }
    if (lightbox) {
      lbClose.addEventListener('click', closeLightbox);
      lbPrev.addEventListener('click', function () { showLb(currentIndex - 1); });
      lbNext.addEventListener('click', function () { showLb(currentIndex + 1); });
      lightbox.addEventListener('click', function (e) {
        if (e.target === lightbox) closeLightbox();
      });
      document.addEventListener('keydown', function (e) {
        if (lightbox.hidden) return;
        if (e.key === 'Escape') { closeLightbox(); return; }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          if (e.target === lbRange) return;
          showLb(currentIndex + (e.key === 'ArrowRight' ? 1 : -1));
        }
      });
    }
  })();

  /* ---------- 9) 보유장비 필터 · 스펙 모달 ---------- */
  (function initEquipment() {
    var grid = document.getElementById('equipGrid');
    if (!grid) return;
    var cards = Array.prototype.slice.call(grid.querySelectorAll('.equip-card'));
    var chips = Array.prototype.slice.call(document.querySelectorAll('.equip-filter .chip'));

    chips.forEach(function (chip) {
      var f = chip.getAttribute('data-ecat');
      var n = f === 'all' ? cards.length : cards.filter(function (c) { return c.getAttribute('data-ecat') === f; }).length;
      var cnt = chip.querySelector('.chip-count');
      if (cnt) cnt.textContent = n ? String(n) : '';
    });

    function applyFilter(cat) {
      cards.forEach(function (card) {
        var match = cat === 'all' || card.getAttribute('data-ecat') === cat;
        card.classList.toggle('is-hidden', !match);
        if (match) card.classList.add('is-visible');
      });
      chips.forEach(function (chip) {
        var active = chip.getAttribute('data-ecat') === cat;
        chip.classList.toggle('is-active', active);
        chip.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        applyFilter(chip.getAttribute('data-ecat'));
      });
    });

    var EQUIP = {
      'hanger-large-front': {
        name: '대형 행거쇼트기', tag: '대형 행거',
        img: 'images/equipment/equip-hanger-large-front.jpg',
        desc: '철골·H빔·중장비부품처럼 크고 무거운 것을 매달아 쏘는 대형 챔버입니다.',
        specs: [
          ['설비 유형', '대형 행거형 쇼트 챔버'],
          ['투입 방식', '호이스트로 부품을 매달아 투입'],
          ['잘 맞는 부품', '철골·H빔·중장비부품·대형 주물'],
          ['분진 처리', '사이클론 집진기 연동']
        ],
        best: ['H빔', '철골 프레임', '중장비부품', '대형 주물']
      },
      'hanger-large-side': {
        name: '대형 행거쇼트기 · 호이스트·집진 쪽', tag: '대형 행거',
        img: 'images/equipment/equip-hanger-large-side.jpg',
        desc: '호이스트로 무거운 부품을 올리고, 사이클론 집진기로 분진을 빼냅니다.',
        specs: [
          ['구성', '호이스트 + 대형 챔버 + 집진 라인'],
          ['기능', '무거운 부품 인양·투입'],
          ['집진', '사이클론 집진기'],
          ['위치', '시흥 공장 대형 행거쇼트기 측면']
        ],
        best: ['철판·형강', 'H빔', '대형 구조물', '중장비부품']
      },
      'conveyor': {
        name: '컨베이어 쇼트기', tag: '컨베이어',
        img: 'images/equipment/equip-conveyor.jpg',
        desc: '작은 부품을 링 행거에 여러 개 걸어 한 번에 쏩니다. 대량 작업에 좋습니다.',
        specs: [
          ['방식', '링 행거 컨베이어 연속 투입'],
          ['적합 물량', '대량 양산'],
          ['잘 맞는 부품', '작은 부품·와샤·볼트류'],
          ['장점', '여러 개를 걸어 한 번에 처리']
        ],
        best: ['와샤·볼트류', '소형 가공품', '자동차부품', '대량 물량']
      },
      'hanger-medium': {
        name: '중형 행거쇼트기', tag: '중형 행거',
        img: 'images/equipment/equip-hanger-medium.jpg',
        desc: '중간 크기 부품용 챔버입니다. 걸이대에 걸어 넣고 안에서 고르게 쏩니다.',
        specs: [
          ['설비 유형', '중형 행거형 쇼트 챔버'],
          ['투입 방식', '걸이대에 걸어 투입'],
          ['잘 맞는 부품', '중소형 부품·주물·기계부품'],
          ['작업 단위', '소량~중량']
        ],
        best: ['기계부품 블록', '기어·원통 부품', '주물 하우징', '중형 구조물']
      },
      'apron': {
        name: '에이프론 쇼트기', tag: '에이프론',
        img: 'images/equipment/equip-apron.jpg',
        desc: '노즐 6개가 달린 에이프론 샌딩기입니다. 문을 열고 넣어 고르게 쏩니다.',
        specs: [
          ['노즐', '6개'],
          ['방식', '문을 열고 넣는 에이프론형'],
          ['잘 맞는 부품', '알루미늄·판재·프레임'],
          ['장점', '압력·입자를 조절해 고른 마감']
        ],
        best: ['알루미늄 가스관', '컨베이어 프레임', '자동차 휠', '평판·판재']
      },
      'hanger-large-door': {
        name: '대형 행거쇼트기 · 도어 쪽', tag: '대형 행거',
        img: 'images/equipment/equip-hanger-large-door.jpg',
        desc: '큰 도어를 열면 챔버가 넓게 열립니다. 부피가 큰 부품도 통째로 들어갑니다.',
        specs: [
          ['도어', '대형 개방형 도어'],
          ['투입', '부피가 큰 부품 통째 투입'],
          ['잘 맞는 부품', '대형 프레임·구조물'],
          ['챔버', '넓은 대형 챔버']
        ],
        best: ['대형 구조물', '철골 프레임', 'H빔', '대형 주물']
      },
      'hanger-medium-front': {
        name: '중형 행거쇼트기 · 작업구', tag: '중형 행거',
        img: 'images/equipment/equip-hanger-medium-front.jpg',
        desc: '작업구 안쪽입니다. 메쉬 벨트 위로 부품이 들어갔다 나옵니다.',
        specs: [
          ['작업구', '메쉬 벨트 투입구'],
          ['방식', '메쉬 벨트 위로 부품이 드나드는 구조'],
          ['잘 맞는 부품', '중소형 부품'],
          ['확인 포인트', '작업 전 메쉬 벨트 위 적재 상태 확인']
        ],
        best: ['중소형 주물', '기계부품', '압출 부품', '소량 샘플']
      },
      'factory-wide': {
        name: '공장 전경', tag: '공장',
        img: 'images/equipment/equip-factory-wide.jpg',
        desc: '시흥 공장 전경입니다. 쇼트·샌딩 설비가 한 라인에 들어서 있습니다.',
        specs: [
          ['위치', '경기 시흥시 군자천로 219'],
          ['구성', '쇼트·샌딩 설비 라인'],
          ['운영', '24시간 연중무휴'],
          ['주차', '무료 주차 가능']
        ],
        best: ['시화공단', '반월공단', '시흥·안산', '당일 입고']
      },
      'factory-inside': {
        name: '공장 내부', tag: '공장',
        img: 'images/equipment/equip-factory-inside.jpg',
        desc: '천장 크레인으로 자재를 옮기고, 설비별로 나눠 작업합니다. 경기 시흥시 군자천로 219.',
        specs: [
          ['장비', '천장 크레인'],
          ['운영', '설비별 분리 작업'],
          ['주소', '경기 시흥시 군자천로 219 2나503-1 102동'],
          ['가동', '24시간 연중무휴']
        ],
        best: ['대형 자재 이동', 'H빔', '철골', '중장비부품']
      },
      'hanger-parts': {
        name: '행거쇼트기 · 부품 걸이', tag: '대형 행거',
        img: 'images/equipment/equip-hanger-parts.jpg',
        desc: '부품을 행거에 여러 개 걸어 챔버 안에서 한 번에 쏩니다.',
        specs: [
          ['걸이 방식', '행거에 여러 개를 걸어 한 번에 쇼트'],
          ['잘 맞는 부품', '기계부품 블록 등 중형 부품'],
          ['장점', '부품 사이 간격을 두어 고르게 쏨'],
          ['작업 단위', '소량~중량']
        ],
        best: ['기계부품 블록', '주물 하우징', '금형 부품', '소량~중량']
      }
    };

    var modal = document.getElementById('equipModal');
    var emClose = document.getElementById('emClose');
    var emImg = document.getElementById('emImg');
    var emTag = document.getElementById('emTag');
    var emTitle = document.getElementById('emTitle');
    var emDesc = document.getElementById('emDesc');
    var emSpecs = document.getElementById('emSpecs');
    var emBest = document.getElementById('emBest');
    var emSms = document.getElementById('emSms');
    var emLastFocus = null;

    function openEquip(id, trigger) {
      var d = EQUIP[id];
      if (!d || !modal) return;
      emImg.src = d.img;
      emImg.alt = '원광쇼트산업 ' + d.name + ' 사진';
      emTag.textContent = d.tag;
      emTitle.textContent = d.name;
      emDesc.textContent = d.desc;
      emSpecs.innerHTML = '';
      d.specs.forEach(function (row) {
        var wrap = document.createElement('div');
        var dt = document.createElement('dt');
        dt.textContent = row[0];
        var dd = document.createElement('dd');
        dd.textContent = row[1];
        wrap.appendChild(dt);
        wrap.appendChild(dd);
        emSpecs.appendChild(wrap);
      });
      emBest.innerHTML = '';
      d.best.forEach(function (b) {
        var li = document.createElement('li');
        li.textContent = b;
        emBest.appendChild(li);
      });
      if (emSms) {
        emSms.href = PHONE_SMS + '?body=' + encodeURIComponent('[원광쇼트산업 설비 문의]\n· 설비: ' + d.name + '\n· 부품/재질: \n· 수량: ');
      }
      emLastFocus = trigger || document.activeElement;
      modal.hidden = false;
      document.body.style.overflow = 'hidden';
      if (emClose) emClose.focus();
    }
    function closeEquip() {
      if (!modal || modal.hidden) return;
      modal.hidden = true;
      document.body.style.overflow = '';
      if (emLastFocus && emLastFocus.focus) emLastFocus.focus();
    }

    Array.prototype.forEach.call(grid.querySelectorAll('.equip-btn'), function (btn) {
      btn.addEventListener('click', function () {
        openEquip(btn.getAttribute('data-equip'), btn);
      });
    });
    if (modal) {
      emClose.addEventListener('click', closeEquip);
      modal.addEventListener('click', function (e) {
        if (e.target === modal) closeEquip();
      });
      document.addEventListener('keydown', function (e) {
        if (!modal.hidden && e.key === 'Escape') closeEquip();
      });
    }
  })();

  /* ---------- 10) FAQ 아코디언 (하나씩 열기) ---------- */
  (function initFaq() {
    var items = Array.prototype.slice.call(document.querySelectorAll('.faq-item'));
    items.forEach(function (item) {
      item.addEventListener('toggle', function () {
        if (item.open) {
          items.forEach(function (other) { if (other !== item) other.open = false; });
        }
      });
    });
  })();

  /* ---------- 11) 문자 링크 기본 문구 ---------- */
  (function initSmsLinks() {
    var sms = document.getElementById('contactSms');
    if (sms) {
      sms.href = PHONE_SMS + '?body=' + encodeURIComponent(
        '[원광쇼트산업 견적 문의]\n· 품목/재질: \n· 원하는 표면 상태: \n· 수량/납기: \n부품 사진 첨부합니다.'
      );
    }
  })();


  /* ---------- 12) 쇼트·샌딩 미니게임: 원광쇼트 녹 박리 챌린지 ---------- */
  (function initShotGame() {
    var canvas = document.getElementById('gameCanvas');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');

    var introEl = document.getElementById('gIntro');
    var resultEl = document.getElementById('gResult');
    var startBtn = document.getElementById('gStart');
    var soundBtn = document.getElementById('gSound');
    var soundIco = document.getElementById('gSoundIco');
    var soundTxt = document.getElementById('gSoundTxt');
    var peelEl = document.getElementById('gPeel');
    var gaugeEl = document.getElementById('gGauge');
    var timeEl = document.getElementById('gTime');
    var timeBoxEl = document.getElementById('gTimeBox');
    var scoreEl = document.getElementById('gScore');
    var comboEl = document.getElementById('gCombo');
    var comboBoxEl = document.getElementById('gComboBox');
    var turboChip = document.getElementById('gTurbo');
    var turboTimeEl = document.getElementById('gTurboTime');
    var introTag = document.getElementById('gIntroTag');
    var introTitle = document.getElementById('gIntroTitle');
    var introDesc = document.getElementById('gIntroDesc');
    var introBest = document.getElementById('gIntroBest');
    var grTag = document.getElementById('grTag');
    var grRank = document.getElementById('grRank');
    var grTitle = document.getElementById('grTitle');
    var grPeel = document.getElementById('grPeel');
    var grTime = document.getElementById('grTime');
    var grScore = document.getElementById('grScore');
    var grBest = document.getElementById('grBest');
    var grMsg = document.getElementById('grMsg');
    var grNext = document.getElementById('grNext');
    var grRetry = document.getElementById('grRetry');
    var grStage = document.getElementById('grStage');
    var stageBtns = Array.prototype.slice.call(document.querySelectorAll('.g-stage'));

    var TAU = Math.PI * 2;
    var W = 960, H = 600;
    var CELL = 6;
    var CLEAR_AT = 0.95;
    var BASE_RATE = 2100;
    var HARD_MULT = 2.4;
    var BASE_RADIUS = 46;
    var TURBO_TIME = 4.5;
    var TURBO_RATE = 1.9;
    var TURBO_RADIUS = 1.6;
    var MAX_PARTS = 380;
    var STORE_KEY = 'wonkwangShotGameBest_v1';
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- 작은 도우미 ---------- */
    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
    function makeCanvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    function hexA(hex, a) {
      var h = hex.replace('#', '');
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      var n = parseInt(h, 16);
      return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
    }
    function rng(seed) {
      var s = seed >>> 0;
      return function () {
        s = (s + 0x6D2B79F5) >>> 0;
        var t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    function rrPath(p, x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      p.moveTo(x + r, y);
      p.lineTo(x + w - r, y); p.arcTo(x + w, y, x + w, y + r, r);
      p.lineTo(x + w, y + h - r); p.arcTo(x + w, y + h, x + w - r, y + h, r);
      p.lineTo(x + r, y + h); p.arcTo(x, y + h, x, y + h - r, r);
      p.lineTo(x, y + r); p.arcTo(x, y, x + r, y, r);
      p.closePath();
    }
    function boxPath(c, x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      c.beginPath();
      c.moveTo(x + r, y);
      c.arcTo(x + w, y, x + w, y + h, r);
      c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r);
      c.arcTo(x, y, x + w, y, r);
      c.closePath();
    }

    /* ---------- 레이어 캔버스 ---------- */
    var bgC = makeCanvas(W, H), bgX = bgC.getContext('2d');
    var metalC = makeCanvas(W, H), metalX = metalC.getContext('2d');
    var coatC = makeCanvas(W, H), coatX = coatC.getContext('2d');

    /* ---------- 금속/녹 표현 공용 ---------- */
    function metalBase(c, x0, y0, x1, y1, seed) {
      var g = c.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, '#eef4fb');
      g.addColorStop(0.18, '#c2cfdd');
      g.addColorStop(0.36, '#8ea1b6');
      g.addColorStop(0.48, '#e2eaf3');
      g.addColorStop(0.58, '#9fb0c3');
      g.addColorStop(0.78, '#71859b');
      g.addColorStop(1, '#b9c7d6');
      c.fillStyle = g;
      c.fillRect(x0 - 30, y0 - 30, x1 - x0 + 60, y1 - y0 + 60);
      var rnd = rng(seed);
      var i, y, xs, len;
      for (i = 0; i < 160; i++) {
        y = y0 + rnd() * (y1 - y0);
        c.strokeStyle = rnd() < 0.55 ? 'rgba(255,255,255,' + (0.04 + rnd() * 0.13) + ')' : 'rgba(10,22,38,' + (0.04 + rnd() * 0.11) + ')';
        c.lineWidth = 0.6 + rnd() * 1.2;
        xs = x0 + rnd() * (x1 - x0) * 0.6;
        len = (x1 - x0) * (0.12 + rnd() * 0.5);
        c.beginPath(); c.moveTo(xs, y); c.lineTo(xs + len, y + (rnd() - 0.5) * 4); c.stroke();
      }
      c.save();
      c.globalCompositeOperation = 'lighter';
      var sg = c.createLinearGradient(x0, y0, x1, y1);
      sg.addColorStop(0, 'rgba(255,255,255,0)');
      sg.addColorStop(0.38, 'rgba(255,255,255,0)');
      sg.addColorStop(0.46, 'rgba(255,255,255,.4)');
      sg.addColorStop(0.53, 'rgba(255,255,255,.1)');
      sg.addColorStop(0.6, 'rgba(255,255,255,0)');
      sg.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = sg;
      c.fillRect(x0 - 30, y0 - 30, x1 - x0 + 60, y1 - y0 + 60);
      c.restore();
    }

    function drawBolt(c, x, y, r) {
      var g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
      g.addColorStop(0, '#f4f8fc'); g.addColorStop(0.6, '#93a6ba'); g.addColorStop(1, '#3a4b5e');
      c.fillStyle = g;
      c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(8,16,28,.7)'; c.lineWidth = 2; c.stroke();
      c.fillStyle = 'rgba(8,16,28,.55)';
      c.beginPath(); c.arc(x, y, r * 0.42, 0, TAU); c.fill();
    }

    function drawWeld(c, h) {
      var rx = h.r * 0.94, ry = h.ry * 0.95;
      var rnd = rng(Math.round(h.x * 13 + h.y * 7 + 11));
      var n = Math.max(5, Math.round(h.r / 5.5));
      var i, t, bx, by, br;
      c.fillStyle = 'rgba(16,8,4,.55)';
      c.beginPath(); c.ellipse(h.x, h.y + 2, rx, ry, 0, 0, TAU); c.fill();
      for (i = 0; i < n; i++) {
        t = (i + 0.5) / n * 2 - 1;
        bx = h.x + t * rx;
        by = h.y - Math.cos(t * Math.PI / 2) * ry * 0.28 + (rnd() - 0.5) * 2;
        br = ry * (0.62 + rnd() * 0.24) * (1 - Math.abs(t) * 0.28);
        var bg = c.createRadialGradient(bx - br * 0.3, by - br * 0.45, br * 0.1, bx, by, br * 1.05);
        bg.addColorStop(0, '#b6c2cf'); bg.addColorStop(0.45, '#5f6d7c'); bg.addColorStop(0.85, '#2b333d'); bg.addColorStop(1, '#1a2028');
        c.fillStyle = bg;
        c.beginPath(); c.arc(bx, by, br, 0, TAU); c.fill();
      }
      for (i = 0; i < 26; i++) {
        var sx = h.x + (rnd() * 2 - 1) * rx, sy = h.y + (rnd() * 2 - 1) * ry * 0.6;
        c.fillStyle = 'rgba(140,72,28,' + (0.25 + rnd() * 0.35) + ')';
        c.beginPath(); c.arc(sx, sy, 1 + rnd() * 2.5, 0, TAU); c.fill();
      }
    }
    function drawRustSpot(c, h) {
      var rnd = rng(Math.round(h.x * 3 + h.y * 11 + 5));
      var g0 = c.createRadialGradient(h.x, h.y, h.r * 0.1, h.x, h.y, h.r);
      g0.addColorStop(0, 'rgba(46,24,10,.96)');
      g0.addColorStop(0.55, 'rgba(110,58,22,.95)');
      g0.addColorStop(0.85, 'rgba(176,92,34,.92)');
      g0.addColorStop(1, 'rgba(190,105,45,0)');
      c.fillStyle = g0;
      c.beginPath(); c.arc(h.x, h.y, h.r, 0, TAU); c.fill();
      var i, a, d, px, py, pr;
      for (i = 0; i < 46; i++) {
        a = rnd() * TAU; d = Math.sqrt(rnd()) * h.r * 0.85;
        px = h.x + Math.cos(a) * d; py = h.y + Math.sin(a) * d; pr = 2 + rnd() * 6;
        c.fillStyle = rnd() < 0.55 ? 'rgba(40,20,8,' + (0.35 + rnd() * 0.4) + ')' : 'rgba(224,138,58,' + (0.25 + rnd() * 0.4) + ')';
        c.beginPath(); c.arc(px, py, pr, 0, TAU); c.fill();
      }
    }
    function drawScaleSpot(c, h) {
      var g0 = c.createRadialGradient(h.x, h.y, h.r * 0.1, h.x, h.y, h.r);
      g0.addColorStop(0, 'rgba(6,7,9,.98)');
      g0.addColorStop(0.65, 'rgba(26,23,22,.95)');
      g0.addColorStop(0.9, 'rgba(52,40,32,.86)');
      g0.addColorStop(1, 'rgba(60,46,36,0)');
      c.fillStyle = g0;
      c.beginPath(); c.arc(h.x, h.y, h.r, 0, TAU); c.fill();
      var rnd = rng(Math.round(h.x + h.y * 5 + 21));
      var i, a, d, px, py;
      for (i = 0; i < 40; i++) {
        a = rnd() * TAU; d = Math.sqrt(rnd()) * h.r * 0.8;
        px = h.x + Math.cos(a) * d; py = h.y + Math.sin(a) * d;
        c.fillStyle = rnd() < 0.5 ? 'rgba(90,110,135,' + (0.15 + rnd() * 0.3) + ')' : 'rgba(8,9,11,' + (0.3 + rnd() * 0.4) + ')';
        c.beginPath(); c.ellipse(px, py, 2 + rnd() * 7, 1.5 + rnd() * 4, rnd() * TAU, 0, TAU); c.fill();
      }
    }
    function drawPaintSpot(c, h) {
      var g0 = c.createRadialGradient(h.x - h.r * 0.2, h.y - h.r * 0.2, h.r * 0.1, h.x, h.y, h.r);
      g0.addColorStop(0, 'rgba(96,152,202,.99)');
      g0.addColorStop(0.6, 'rgba(40,92,138,.97)');
      g0.addColorStop(0.9, 'rgba(22,56,90,.92)');
      g0.addColorStop(1, 'rgba(22,56,90,0)');
      c.fillStyle = g0;
      c.beginPath(); c.arc(h.x, h.y, h.r, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(190,225,255,.4)'; c.lineWidth = 3;
      c.beginPath(); c.arc(h.x, h.y, h.r * 0.62, Math.PI * 1.05, Math.PI * 1.65); c.stroke();
      var rnd = rng(Math.round(h.x * 7 + h.y + 3));
      var i, a, d;
      for (i = 0; i < 16; i++) {
        a = rnd() * TAU; d = Math.sqrt(rnd()) * h.r * 0.75;
        c.fillStyle = 'rgba(150,200,240,' + (0.12 + rnd() * 0.22) + ')';
        c.beginPath(); c.arc(h.x + Math.cos(a) * d, h.y + Math.sin(a) * d, 2 + rnd() * 5, 0, TAU); c.fill();
      }
    }
    function drawPlateSpot(c, h) {
      var g0 = c.createRadialGradient(h.x - h.r * 0.25, h.y - h.r * 0.3, h.r * 0.05, h.x, h.y, h.r);
      g0.addColorStop(0, 'rgba(240,246,252,.99)');
      g0.addColorStop(0.45, 'rgba(176,194,213,.97)');
      g0.addColorStop(0.82, 'rgba(110,130,152,.95)');
      g0.addColorStop(1, 'rgba(110,130,152,0)');
      c.fillStyle = g0;
      c.beginPath(); c.arc(h.x, h.y, h.r, 0, TAU); c.fill();
      var rnd = rng(Math.round(h.x * 3 + h.y * 9 + 2));
      var i, a, d, px, py, sz;
      for (i = 0; i < 14; i++) {
        a = rnd() * TAU; d = Math.sqrt(rnd()) * h.r * 0.7;
        px = h.x + Math.cos(a) * d; py = h.y + Math.sin(a) * d; sz = 4 + rnd() * 9;
        c.fillStyle = i % 2 ? 'rgba(255,255,255,.35)' : 'rgba(70,92,116,.35)';
        c.save(); c.translate(px, py); c.rotate(rnd() * TAU);
        c.beginPath(); c.moveTo(-sz, 0); c.lineTo(0, -sz * 0.6); c.lineTo(sz, 0); c.lineTo(0, sz * 0.6); c.closePath(); c.fill();
        c.restore();
      }
    }
    function drawHardVisual(c, h) {
      if (h.type === 'weld') drawWeld(c, h);
      else if (h.type === 'rust') drawRustSpot(c, h);
      else if (h.type === 'scale') drawScaleSpot(c, h);
      else if (h.type === 'paint') drawPaintSpot(c, h);
      else drawPlateSpot(c, h);
    }

    /* ---------- 스테이지 1: 녹슨 철판 · H빔 ---------- */
    function beamMetal(c, g) {
      metalBase(c, g.x0, g.yTop, g.x0 + g.fw, g.y1, 11);
      c.strokeStyle = 'rgba(10,22,38,.5)'; c.lineWidth = 5;
      c.beginPath(); c.moveTo(g.x0, g.yTop + g.fh); c.lineTo(g.x0 + g.fw, g.yTop + g.fh); c.stroke();
      c.beginPath(); c.moveTo(g.x0, g.yBot); c.lineTo(g.x0 + g.fw, g.yBot); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(g.x0, g.yTop + g.fh + 5); c.lineTo(g.x0 + g.fw, g.yTop + g.fh + 5); c.stroke();
      c.beginPath(); c.moveTo(g.x0, g.yBot + 5); c.lineTo(g.x0 + g.fw, g.yBot + 5); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.36)'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(g.cx - g.webW / 2 + 4, g.yTop + g.fh); c.lineTo(g.cx - g.webW / 2 + 4, g.yBot); c.stroke();
      c.strokeStyle = 'rgba(10,22,38,.45)'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(g.cx + g.webW / 2 - 4, g.yTop + g.fh); c.lineTo(g.cx + g.webW / 2 - 4, g.yBot); c.stroke();
      var xs = [0.1, 0.3, 0.5, 0.7, 0.9];
      var br = Math.min(17, g.fh * 0.24);
      xs.forEach(function (t) {
        drawBolt(c, g.x0 + g.fw * t, g.yTop + g.fh / 2, br);
        drawBolt(c, g.x0 + g.fw * t, g.yBot + g.fh / 2, br);
      });
      c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 8; c.stroke(g.path);
    }
    function beamCoat(c, g) {
      var x0 = g.x0, x1 = g.x0 + g.fw, y0 = g.yTop, y1 = g.y1;
      var lg = c.createLinearGradient(0, y0, 0, y1);
      lg.addColorStop(0, '#8a4a1e'); lg.addColorStop(0.3, '#6b3615');
      lg.addColorStop(0.55, '#93501f'); lg.addColorStop(0.8, '#5a2e12'); lg.addColorStop(1, '#7c421b');
      c.fillStyle = lg;
      c.fillRect(x0 - 6, y0 - 6, x1 - x0 + 12, y1 - y0 + 12);
      var rnd = rng(101);
      var cols = ['#b85f24', '#d9772a', '#e08a3a', '#4a2510', '#2e180a', '#a04d1c', '#c97433', '#3a1d0b'];
      var i, px, py, pr, col, rg;
      for (i = 0; i < 110; i++) {
        px = x0 + rnd() * (x1 - x0); py = y0 + rnd() * (y1 - y0); pr = 8 + rnd() * 56;
        col = cols[(rnd() * cols.length) | 0];
        rg = c.createRadialGradient(px, py, 0, px, py, pr);
        rg.addColorStop(0, hexA(col, 0.14 + rnd() * 0.3)); rg.addColorStop(1, hexA(col, 0));
        c.fillStyle = rg; c.beginPath(); c.arc(px, py, pr, 0, TAU); c.fill();
      }
      for (i = 0; i < 540; i++) {
        var sx = x0 + rnd() * (x1 - x0), sy = y0 + rnd() * (y1 - y0), sr = 0.7 + rnd() * 2.2;
        c.fillStyle = rnd() < 0.6 ? 'rgba(30,14,5,' + (0.2 + rnd() * 0.45) + ')' : 'rgba(240,170,95,' + (0.12 + rnd() * 0.3) + ')';
        c.beginPath(); c.arc(sx, sy, sr, 0, TAU); c.fill();
      }
      // 플랜지 단면의 짙은 녹 띠
      var eg = c.createLinearGradient(0, g.yBot, 0, g.yBot + g.fh);
      eg.addColorStop(0, 'rgba(30,14,5,.45)'); eg.addColorStop(0.25, 'rgba(30,14,5,0)'); eg.addColorStop(1, 'rgba(30,14,5,.4)');
      c.fillStyle = eg;
      c.fillRect(x0, g.yBot, g.fw, g.fh);
      c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 7; c.stroke(g.path);
    }

    /* ---------- 스테이지 2: 녹·흑피 낀 주물 부품(기어) ---------- */
    function gearPath(g) {
      var p = new Path2D();
      var N = 12, pitch = TAU / N, R = g.R, Rout = g.R * 1.14;
      var first = true, i, k;
      for (i = 0; i < N; i++) {
        var a = i * pitch - Math.PI / 2;
        var pts = [[R, a + pitch * 0.06], [Rout, a + pitch * 0.16], [Rout, a + pitch * 0.34], [R, a + pitch * 0.44]];
        for (k = 0; k < 4; k++) {
          var x = g.cx + Math.cos(pts[k][1]) * pts[k][0], y = g.cy + Math.sin(pts[k][1]) * pts[k][0];
          if (first) { p.moveTo(x, y); first = false; } else p.lineTo(x, y);
        }
      }
      p.closePath();
      p.moveTo(g.cx + g.hub, g.cy); p.arc(g.cx, g.cy, g.hub, 0, TAU);
      for (i = 0; i < 4; i++) {
        var ha = i * Math.PI / 2 + Math.PI / 4;
        var hx = g.cx + Math.cos(ha) * g.holeR, hy = g.cy + Math.sin(ha) * g.holeR;
        p.moveTo(hx + g.hole, hy); p.arc(hx, hy, g.hole, 0, TAU);
      }
      return p;
    }
    function gearMetal(c, g) {
      var lg = c.createRadialGradient(g.cx - g.R * 0.35, g.cy - g.R * 0.4, g.R * 0.05, g.cx, g.cy, g.R * 1.2);
      lg.addColorStop(0, '#f2f7fc'); lg.addColorStop(0.22, '#c6d3e1'); lg.addColorStop(0.48, '#8fa2b7');
      lg.addColorStop(0.68, '#d5e0eb'); lg.addColorStop(0.88, '#7e92a8'); lg.addColorStop(1, '#b3c2d3');
      c.fillStyle = lg;
      c.fillRect(g.cx - g.R * 1.25, g.cy - g.R * 1.25, g.R * 2.5, g.R * 2.5);
      var rnd = rng(202);
      var i, r, a0, len;
      for (i = 0; i < 90; i++) {
        r = g.R * (0.15 + rnd() * 1.0);
        c.strokeStyle = rnd() < 0.5 ? 'rgba(255,255,255,' + (0.06 + rnd() * 0.16) + ')' : 'rgba(20,36,54,' + (0.05 + rnd() * 0.12) + ')';
        c.lineWidth = 0.8 + rnd() * 1.6;
        a0 = rnd() * TAU; len = 0.4 + rnd() * 1.4;
        c.beginPath(); c.arc(g.cx, g.cy, r, a0, a0 + len); c.stroke();
      }
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 6;
      c.beginPath(); c.arc(g.cx, g.cy, g.R * 0.34, 0, TAU); c.stroke();
      c.strokeStyle = 'rgba(12,24,38,.42)'; c.lineWidth = 4;
      c.beginPath(); c.arc(g.cx, g.cy, g.R * 0.34 + 7, 0, TAU); c.stroke();
      c.save(); c.globalCompositeOperation = 'lighter';
      var sg = c.createLinearGradient(g.cx - g.R, g.cy - g.R, g.cx + g.R, g.cy + g.R);
      sg.addColorStop(0.35, 'rgba(255,255,255,0)'); sg.addColorStop(0.46, 'rgba(255,255,255,.34)');
      sg.addColorStop(0.55, 'rgba(255,255,255,.06)'); sg.addColorStop(0.62, 'rgba(255,255,255,0)');
      c.fillStyle = sg;
      c.fillRect(g.cx - g.R * 1.25, g.cy - g.R * 1.25, g.R * 2.5, g.R * 2.5);
      c.restore();
      c.strokeStyle = 'rgba(255,255,255,.42)'; c.lineWidth = 8; c.stroke(g.path);
    }
    function gearCoat(c, g) {
      var lg = c.createRadialGradient(g.cx - g.R * 0.3, g.cy - g.R * 0.35, g.R * 0.1, g.cx, g.cy, g.R * 1.2);
      lg.addColorStop(0, '#36322e'); lg.addColorStop(0.35, '#24211f'); lg.addColorStop(0.7, '#1a1a1c'); lg.addColorStop(1, '#2c2521');
      c.fillStyle = lg;
      c.fillRect(g.cx - g.R * 1.25, g.cy - g.R * 1.25, g.R * 2.5, g.R * 2.5);
      var rnd = rng(303);
      var cols = ['#0d0e10', '#3a2c20', '#7a431c', '#9c5522', '#b86226', '#26221f', '#e08a3a', '#151618'];
      var i, a, d, px, py, pr, col, rg;
      for (i = 0; i < 90; i++) {
        a = rnd() * TAU; d = Math.sqrt(rnd()) * g.R * 1.1;
        px = g.cx + Math.cos(a) * d; py = g.cy + Math.sin(a) * d; pr = 10 + rnd() * 50;
        col = cols[(rnd() * cols.length) | 0];
        rg = c.createRadialGradient(px, py, 0, px, py, pr);
        rg.addColorStop(0, hexA(col, 0.18 + rnd() * 0.32)); rg.addColorStop(1, hexA(col, 0));
        c.fillStyle = rg; c.beginPath(); c.arc(px, py, pr, 0, TAU); c.fill();
      }
      for (i = 0; i < 26; i++) {
        var ra = rnd() * TAU, rr = g.R * (0.94 + rnd() * 0.2);
        var rx2 = g.cx + Math.cos(ra) * rr, ry2 = g.cy + Math.sin(ra) * rr, r2 = 14 + rnd() * 26;
        rg = c.createRadialGradient(rx2, ry2, 0, rx2, ry2, r2);
        rg.addColorStop(0, 'rgba(176,90,34,.55)'); rg.addColorStop(0.6, 'rgba(120,58,22,.3)'); rg.addColorStop(1, 'rgba(120,58,22,0)');
        c.fillStyle = rg; c.beginPath(); c.arc(rx2, ry2, r2, 0, TAU); c.fill();
      }
      for (i = 0; i < 700; i++) {
        var sa = rnd() * TAU, sd = Math.sqrt(rnd()) * g.R * 1.12;
        var sx = g.cx + Math.cos(sa) * sd, sy = g.cy + Math.sin(sa) * sd, sr = 0.7 + rnd() * 2.2;
        c.fillStyle = rnd() < 0.6 ? 'rgba(5,6,8,' + (0.25 + rnd() * 0.45) + ')' : 'rgba(150,120,95,' + (0.08 + rnd() * 0.26) + ')';
        c.beginPath(); c.arc(sx, sy, sr, 0, TAU); c.fill();
      }
      c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 7; c.stroke(g.path);
    }

    /* ---------- 스테이지 3: 도금·페인트 낀 자동차·기계 부품(도르래) ---------- */
    function pulleyPath(g) {
      var p = new Path2D();
      p.moveTo(g.cx + g.R, g.cy); p.arc(g.cx, g.cy, g.R, 0, TAU);
      p.moveTo(g.cx + g.bore, g.cy); p.arc(g.cx, g.cy, g.bore, 0, TAU);
      for (var i = 0; i < 5; i++) {
        var a = i * TAU / 5 - Math.PI / 2;
        var hx = g.cx + Math.cos(a) * g.holeR, hy = g.cy + Math.sin(a) * g.holeR;
        p.moveTo(hx + g.hole, hy); p.arc(hx, hy, g.hole, 0, TAU);
      }
      return p;
    }
    function pulleyMetal(c, g) {
      var lg = c.createRadialGradient(g.cx - g.R * 0.32, g.cy - g.R * 0.38, g.R * 0.05, g.cx, g.cy, g.R * 1.1);
      lg.addColorStop(0, '#f6fafd'); lg.addColorStop(0.22, '#ccd8e4'); lg.addColorStop(0.5, '#93a6ba');
      lg.addColorStop(0.68, '#dfe8f1'); lg.addColorStop(0.9, '#7c90a5'); lg.addColorStop(1, '#b6c5d4');
      c.fillStyle = lg;
      c.fillRect(g.cx - g.R * 1.1, g.cy - g.R * 1.1, g.R * 2.2, g.R * 2.2);
      [0.9, 0.78, 0.66].forEach(function (t) {
        var r = g.R * t;
        c.strokeStyle = 'rgba(14,28,44,.4)'; c.lineWidth = 9;
        c.beginPath(); c.arc(g.cx, g.cy, r, 0, TAU); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3;
        c.beginPath(); c.arc(g.cx, g.cy, r - 7, 0, TAU); c.stroke();
        c.strokeStyle = 'rgba(14,28,44,.3)'; c.lineWidth = 2.5;
        c.beginPath(); c.arc(g.cx, g.cy, r + 7, 0, TAU); c.stroke();
      });
      var rnd = rng(404);
      var i, r2, a0, len;
      for (i = 0; i < 100; i++) {
        r2 = g.R * (0.2 + rnd() * 0.8);
        c.strokeStyle = rnd() < 0.5 ? 'rgba(255,255,255,' + (0.06 + rnd() * 0.15) + ')' : 'rgba(16,32,50,' + (0.05 + rnd() * 0.12) + ')';
        c.lineWidth = 0.8 + rnd() * 1.4;
        a0 = rnd() * TAU; len = 0.3 + rnd() * 1.1;
        c.beginPath(); c.arc(g.cx, g.cy, r2, a0, a0 + len); c.stroke();
      }
      c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 5;
      c.beginPath(); c.arc(g.cx, g.cy, g.bore + 14, 0, TAU); c.stroke();
      c.save(); c.globalCompositeOperation = 'lighter';
      var sg = c.createLinearGradient(g.cx - g.R, g.cy - g.R, g.cx + g.R, g.cy + g.R);
      sg.addColorStop(0.3, 'rgba(255,255,255,0)'); sg.addColorStop(0.44, 'rgba(255,255,255,.36)');
      sg.addColorStop(0.54, 'rgba(255,255,255,.06)'); sg.addColorStop(0.62, 'rgba(255,255,255,0)');
      c.fillStyle = sg;
      c.fillRect(g.cx - g.R * 1.1, g.cy - g.R * 1.1, g.R * 2.2, g.R * 2.2);
      c.restore();
      c.strokeStyle = 'rgba(255,255,255,.48)'; c.lineWidth = 8; c.stroke(g.path);
    }
    function pulleyCoat(c, g) {
      var lg = c.createLinearGradient(g.cx - g.R, g.cy - g.R, g.cx + g.R, g.cy + g.R);
      lg.addColorStop(0, '#3d77a8'); lg.addColorStop(0.35, '#2a5f8c'); lg.addColorStop(0.6, '#1f4a70');
      lg.addColorStop(0.82, '#2e6796'); lg.addColorStop(1, '#20496e');
      c.fillStyle = lg;
      c.fillRect(g.cx - g.R * 1.1, g.cy - g.R * 1.1, g.R * 2.2, g.R * 2.2);
      var rnd = rng(505);
      var pcols = ['#4d89ba', '#183c5c', '#3672a3', '#1a4468', '#5a97c8'];
      var i, a, d, px, py, pr, col, rg;
      for (i = 0; i < 70; i++) {
        a = rnd() * TAU; d = Math.sqrt(rnd()) * g.R * 1.05;
        px = g.cx + Math.cos(a) * d; py = g.cy + Math.sin(a) * d; pr = 10 + rnd() * 46;
        col = pcols[(rnd() * pcols.length) | 0];
        rg = c.createRadialGradient(px, py, 0, px, py, pr);
        rg.addColorStop(0, hexA(col, 0.16 + rnd() * 0.3)); rg.addColorStop(1, hexA(col, 0));
        c.fillStyle = rg; c.beginPath(); c.arc(px, py, pr, 0, TAU); c.fill();
      }
      for (i = 0; i < 42; i++) {
        var ca = rnd() * TAU, cr = g.R * (0.86 + rnd() * 0.14);
        var cxp = g.cx + Math.cos(ca) * cr, cyp = g.cy + Math.sin(ca) * cr, cs = 4 + rnd() * 11;
        c.fillStyle = rnd() < 0.6 ? 'rgba(196,210,224,' + (0.65 + rnd() * 0.3) + ')' : 'rgba(150,170,190,' + (0.5 + rnd() * 0.3) + ')';
        c.save(); c.translate(cxp, cyp); c.rotate(rnd() * TAU);
        c.beginPath(); c.moveTo(-cs, -cs * 0.4); c.lineTo(cs * 0.6, -cs * 0.7); c.lineTo(cs, cs * 0.5); c.lineTo(-cs * 0.4, cs * 0.8); c.closePath(); c.fill();
        c.restore();
      }
      for (i = 0; i < 5; i++) {
        var ha = i * TAU / 5 - Math.PI / 2;
        var hx = g.cx + Math.cos(ha) * g.holeR, hy = g.cy + Math.sin(ha) * g.holeR;
        var pg = c.createRadialGradient(hx - 12, hy - 12, 2, hx, hy, g.hole * 2.6);
        pg.addColorStop(0, 'rgba(200,216,232,.5)'); pg.addColorStop(1, 'rgba(200,216,232,0)');
        c.fillStyle = pg; c.beginPath(); c.arc(hx, hy, g.hole * 2.6, 0, TAU); c.fill();
      }
      for (i = 0; i < 60; i++) {
        var sa = rnd() * TAU, sr0 = rnd() * g.R * 0.9;
        var sx = g.cx + Math.cos(sa) * sr0, sy = g.cy + Math.sin(sa) * sr0;
        var sl = 8 + rnd() * 34, sA = rnd() * TAU;
        c.strokeStyle = rnd() < 0.5 ? 'rgba(200,225,250,.28)' : 'rgba(8,24,40,.35)';
        c.lineWidth = 1 + rnd() * 2;
        c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + Math.cos(sA) * sl, sy + Math.sin(sA) * sl); c.stroke();
      }
      for (i = 0; i < 320; i++) {
        var ta = rnd() * TAU, td = Math.sqrt(rnd()) * g.R;
        c.fillStyle = rnd() < 0.6 ? 'rgba(6,20,36,' + (0.2 + rnd() * 0.4) + ')' : 'rgba(220,238,255,' + (0.08 + rnd() * 0.25) + ')';
        c.beginPath(); c.arc(g.cx + Math.cos(ta) * td, g.cy + Math.sin(ta) * td, 0.6 + rnd() * 2.2, 0, TAU); c.fill();
      }
      c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 7; c.stroke(g.path);
    }

    /* ---------- 스테이지 정의 ---------- */
    var stages = [];
    function makeStages() {
      var list = [];
      // 1) H빔
      (function () {
        var cx = W / 2, cy = H / 2;
        var fw = Math.min(W * 0.8, 800), fh = Math.max(70, H * 0.155);
        var webW = fw * 0.24, webH = Math.max(130, H * 0.4);
        var totalH = fh * 2 + webH;
        var x0 = cx - fw / 2, y0 = cy - totalH / 2, yTop = y0, yBot = y0 + fh + webH, y1 = y0 + totalH;
        var g = { cx: cx, cy: cy, fw: fw, fh: fh, webW: webW, webH: webH, x0: x0, yTop: yTop, yBot: yBot, y1: y1 };
        var path = new Path2D();
        rrPath(path, x0, yTop, fw, fh, 10);
        rrPath(path, cx - webW / 2, yTop + fh - 4, webW, webH + 8, 2);
        rrPath(path, x0, yBot - 2, fw, fh, 10);
        g.path = path;
        var hard = [
          { x: cx - webW * 0.06, y: cy - webH * 0.24, r: 27, ry: 14, label: '용접비드', type: 'weld' },
          { x: cx + webW * 0.06, y: cy + webH * 0.26, r: 27, ry: 14, label: '용접비드', type: 'weld' },
          { x: x0 + fw * 0.8, y: yTop + fh / 2, r: 36, ry: 36, label: '찌든 녹', type: 'rust' }
        ];
        list.push({
          num: '01', name: '녹슨 철판 · H빔', short: '녹슨 철판·H빔',
          desc: '오래 방치된 H빔 겉면의 붉은 녹과 단단한 용접비드를 쇼트로 벗겨내세요.',
          time: 28, geom: g, path: path, hard: hard,
          turbo: { x: x0 + fw * 0.22, y: yBot + fh / 2 },
          chunks: ['#6b3a17', '#8a4a1c', '#a35a22', '#4a2a12', '#c9773a', '#2e180a'],
          dust: '150,100,60', metal: beamMetal, coat: beamCoat
        });
      })();
      // 2) 주물 기어
      (function () {
        var cx = W / 2, cy = H / 2;
        var R = Math.min(W * 0.215, H * 0.335);
        var g = { cx: cx, cy: cy, R: R, hub: R * 0.2, hole: R * 0.085, holeR: R * 0.44 };
        var hard = [
          { x: cx, y: cy, r: R * 0.2, ry: R * 0.2, label: '중심 흑피', type: 'scale' },
          { x: cx - R * 0.66, y: cy - R * 0.66, r: R * 0.165, ry: R * 0.165, label: '찌든 녹', type: 'rust' },
          { x: cx + R * 0.72, y: cy + R * 0.2, r: R * 0.15, ry: R * 0.15, label: '두꺼운 흑피', type: 'scale' }
        ];
        var path = gearPath(g);
        g.path = path;
        list.push({
          num: '02', name: '녹·흑피 낀 주물 부품', short: '녹·흑피 주물',
          desc: '주물 기어 표면의 까만 흑피와 곳곳의 찌든 녹을 벗겨 금속 본연의 은빛을 드러내세요.',
          time: 30, geom: g, path: path, hard: hard,
          turbo: { x: cx + R * 0.44, y: cy + R * 0.62 },
          chunks: ['#0d0e10', '#2a2622', '#7a431c', '#9c5522', '#3a2c20', '#151618'],
          dust: '80,72,64', metal: gearMetal, coat: gearCoat
        });
      })();
      // 3) 도금·페인트 도르래
      (function () {
        var cx = W / 2, cy = H / 2;
        var R = Math.min(W * 0.225, H * 0.345);
        var g = { cx: cx, cy: cy, R: R, bore: R * 0.17, hole: R * 0.082, holeR: R * 0.44 };
        var hard = [
          { x: cx - R * 0.6, y: cy + R * 0.02, r: R * 0.185, ry: R * 0.185, label: '두꺼운 도장', type: 'paint' },
          { x: cx + R * 0.34, y: cy + R * 0.56, r: R * 0.15, ry: R * 0.15, label: '도금층', type: 'plate' },
          { x: cx + R * 0.02, y: cy - R * 0.66, r: R * 0.15, ry: R * 0.15, label: '페인트 뭉침', type: 'paint' }
        ];
        var path = pulleyPath(g);
        g.path = path;
        list.push({
          num: '03', name: '도금·페인트 낀 자동차·기계 부품', short: '도금·페인트 부품',
          desc: '자동차·기계에 쓰는 도르래 부품의 도금층과 두꺼운 페인트를 쇼트로 깨끗하게 박리하세요.',
          time: 30, geom: g, path: path, hard: hard,
          turbo: { x: cx + R * 0.56, y: cy - R * 0.5 },
          chunks: ['#2a5f8c', '#1f4a70', '#4d89ba', '#c4d2e0', '#173c5e', '#3d77a8'],
          dust: '80,130,175', metal: pulleyMetal, coat: pulleyCoat
        });
      })();
      return list;
    }

    /* ---------- 배경 ---------- */
    function drawBackdrop(c, s) {
      var g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#0b1a2e'); g.addColorStop(0.55, '#071120'); g.addColorStop(1, '#040910');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.strokeStyle = 'rgba(148,170,196,.055)'; c.lineWidth = 1;
      var x, y;
      for (x = 0; x <= W; x += 48) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
      for (y = 0; y <= H; y += 48) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
      var g1 = c.createRadialGradient(W * 0.86, H * 0.08, 10, W * 0.86, H * 0.08, W * 0.5);
      g1.addColorStop(0, 'rgba(255,122,26,.16)'); g1.addColorStop(1, 'rgba(255,122,26,0)');
      c.fillStyle = g1; c.fillRect(0, 0, W, H);
      var g2 = c.createRadialGradient(W * 0.1, H * 0.9, 10, W * 0.1, H * 0.9, W * 0.5);
      g2.addColorStop(0, 'rgba(80,140,210,.12)'); g2.addColorStop(1, 'rgba(80,140,210,0)');
      c.fillStyle = g2; c.fillRect(0, 0, W, H);
      // 위험 표시 줄무늬(은은하게)
      c.save();
      c.globalAlpha = 0.06;
      c.beginPath(); c.rect(W - 200, H - 26, 200, 26); c.clip();
      for (var i = -40; i < 240; i += 18) {
        c.fillStyle = i % 36 === 0 ? '#ffb066' : '#0a1322';
        c.beginPath();
        c.moveTo(W - 200 + i, H); c.lineTo(W - 200 + i + 9, H);
        c.lineTo(W - 200 + i + 35, H - 26); c.lineTo(W - 200 + i + 26, H - 26);
        c.closePath(); c.fill();
      }
      c.restore();
      // 부품 그림자
      var bx = s.geom.cx, by = s.geom.cy + H * 0.06;
      c.save();
      c.translate(bx, by); c.scale(1, 0.5); c.translate(-bx, -by);
      var sh = c.createRadialGradient(bx, by, 10, bx, by, W * 0.38);
      sh.addColorStop(0, 'rgba(0,0,0,.62)'); sh.addColorStop(0.65, 'rgba(0,0,0,.3)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = sh; c.beginPath(); c.arc(bx, by, W * 0.38, 0, TAU); c.fill();
      c.restore();
      // 비네트
      var vg = c.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, W * 0.7);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)');
      c.fillStyle = vg; c.fillRect(0, 0, W, H);
    }

    /* ---------- 상태 ---------- */
    var stageIdx = 0;
    var state = 'intro'; // intro | playing | result
    var uiK = 1;
    var cols = 0, rows = 0, inside = null, rem = null, hardArr = null;
    var total = 0, totalCells = 0, removed = 0, peel = 0;
    var hardPath = null;
    var hardAlive = [];
    var nozzle = { x: 480, y: 300, has: false };
    var pointerDown = false, blasting = false, blastSoundOn = false;
    var elapsed = 0, peakCombo = 1, comboTime = 0, comboTimer = 0;
    var turboTimer = 0, turboCollected = false;
    var goFlash = 0, fxTime = 0;
    var particles = [];
    var emitAcc = { spark: 0, ball: 0, chunk: 0, dust: 0 };
    var best = {};
    var rafId = null, lastT = 0, visible = true;
    var lastPct = -1, lastScore = -1, lastTimeTxt = '', lastHardTick = -1;

    function loadBest() {
      try {
        var raw = localStorage.getItem(STORE_KEY);
        if (raw) best = JSON.parse(raw) || {};
      } catch (e) { best = {}; }
    }
    function saveBest() {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(best)); } catch (e) {}
    }

    /* ---------- Web Audio 효과음 ---------- */
    var audio = { ctx: null, master: null, blastGain: null, blastFilter: null, noiseBuf: null, muted: false, crackleAt: 0 };

    function ensureAudio() {
      if (audio.muted) return;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (audio.ctx) {
        if (audio.ctx.state === 'suspended') { try { audio.ctx.resume(); } catch (e) {} }
        return;
      }
      try {
        var ac = new AC();
        audio.ctx = ac;
        var master = ac.createGain(); master.gain.value = 0.85; master.connect(ac.destination);
        audio.master = master;
        var len = Math.floor(ac.sampleRate * 2);
        var buf = ac.createBuffer(1, len, ac.sampleRate);
        var d = buf.getChannelData(0);
        for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        audio.noiseBuf = buf;
        var src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
        var hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
        var bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 0.8;
        var bgain = ac.createGain(); bgain.gain.value = 0;
        src.connect(hp); hp.connect(bp); bp.connect(bgain); bgain.connect(master);
        src.start(0);
        audio.blastGain = bgain; audio.blastFilter = bp;
        if (ac.state === 'suspended') ac.resume();
      } catch (e) { audio.ctx = null; }
    }
    function setBlastSound(on, turbo) {
      if (!audio.ctx || !audio.blastGain) return;
      var t = audio.ctx.currentTime;
      var g = on && !audio.muted ? (turbo ? 0.13 : 0.09) : 0;
      try {
        audio.blastGain.gain.setTargetAtTime(g, t, 0.035);
        audio.blastFilter.frequency.setTargetAtTime(turbo ? 3400 : 2300, t, 0.08);
      } catch (e) {}
    }
    function crackle() {
      if (!audio.ctx || audio.muted || !audio.noiseBuf) return;
      try {
        var ac = audio.ctx, t = ac.currentTime;
        var src = ac.createBufferSource(); src.buffer = audio.noiseBuf;
        src.playbackRate.value = 0.8 + Math.random() * 0.8;
        var f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800 + Math.random() * 2600; f.Q.value = 1.2;
        var g = ac.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.05 + Math.random() * 0.05, t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05 + Math.random() * 0.05);
        src.connect(f); f.connect(g); g.connect(audio.master);
        src.start(t, Math.random() * 1.5, 0.12);
      } catch (e) {}
    }
    function tone(freq, when, dur, type, vol, slideTo) {
      if (!audio.ctx || audio.muted) return;
      try {
        var ac = audio.ctx, t = ac.currentTime + Math.max(0, when);
        var o = ac.createOscillator(), g = ac.createGain();
        o.type = type || 'triangle';
        o.frequency.setValueAtTime(freq, t);
        if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol || 0.12), t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(audio.master);
        o.start(t); o.stop(t + dur + 0.03);
      } catch (e) {}
    }
    function sfxBlip(step) { tone(520 + Math.min(step, 10) * 70, 0, 0.07, 'triangle', 0.09); }
    function sfxTurbo() {
      tone(280, 0, 0.28, 'sawtooth', 0.11, 1200);
      tone(560, 0.05, 0.26, 'triangle', 0.09, 1800);
    }
    function sfxStart() { tone(330, 0, 0.09, 'square', 0.06); tone(660, 0.07, 0.14, 'triangle', 0.09); }
    function sfxClear(rank) {
      var notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach(function (f, i) {
        tone(f, i * 0.09, 0.22, 'triangle', 0.14);
        tone(f / 2, i * 0.09, 0.22, 'sine', 0.08);
      });
      var base = 0.42;
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f) { tone(f, base, 0.7, 'triangle', 0.11); });
      if (rank === 'S') {
        [1318.5, 1568, 2093].forEach(function (f, i) { tone(f, base + 0.12 + i * 0.08, 0.4, 'sine', 0.1); });
      }
    }
    function sfxTimeup() {
      [392, 329.6, 261.6, 196].forEach(function (f, i) { tone(f, i * 0.16, 0.28, 'sawtooth', 0.08); });
    }
    function updateSoundUi() {
      if (!soundBtn) return;
      soundBtn.setAttribute('aria-pressed', audio.muted ? 'false' : 'true');
      if (soundIco) soundIco.textContent = audio.muted ? '🔇' : '🔊';
      if (soundTxt) soundTxt.textContent = audio.muted ? '효과음 꺼짐' : '효과음 켜짐';
    }
    if (soundBtn) {
      soundBtn.addEventListener('click', function () {
        audio.muted = !audio.muted;
        updateSoundUi();
        if (!audio.muted) {
          ensureAudio();
          setBlastSound(blasting, turboTimer > 0);
          sfxStart();
        } else {
          setBlastSound(false);
        }
      });
    }

    /* ---------- 스테이지 준비 ---------- */
    function initGrid(s) {
      cols = Math.ceil(W / CELL); rows = Math.ceil(H / CELL);
      var mc = makeCanvas(cols, rows), mx = mc.getContext('2d');
      mx.clearRect(0, 0, cols, rows);
      mx.setTransform(cols / W, 0, 0, rows / H, 0, 0);
      mx.fillStyle = '#fff';
      mx.fill(s.path, 'evenodd');
      var data = mx.getImageData(0, 0, cols, rows).data;
      var n = cols * rows, i;
      inside = new Uint8Array(n); rem = new Uint8Array(n); hardArr = new Float32Array(n);
      for (i = 0; i < n; i++) {
        hardArr[i] = 1;
        if (data[i * 4 + 3] > 110) { inside[i] = 1; rem[i] = 255; }
      }
      s.hard.forEach(function (h) {
        var c0 = Math.max(0, Math.floor((h.x - h.r) / CELL)), c1 = Math.min(cols - 1, Math.floor((h.x + h.r) / CELL));
        var r0 = Math.max(0, Math.floor((h.y - h.ry) / CELL)), r1 = Math.min(rows - 1, Math.floor((h.y + h.ry) / CELL));
        for (var r = r0; r <= r1; r++) {
          for (var c = c0; c <= c1; c++) {
            var idx = r * cols + c;
            if (!inside[idx]) continue;
            var dx = (c + 0.5) * CELL - h.x, dy = (r + 0.5) * CELL - h.y;
            if ((dx * dx) / (h.r * h.r) + (dy * dy) / (h.ry * h.ry) <= 1) hardArr[idx] = HARD_MULT;
          }
        }
      });
      var cnt = 0;
      for (i = 0; i < n; i++) if (inside[i]) cnt++;
      totalCells = cnt;
      total = cnt * 255;
      removed = 0;
      peel = 0;
    }

    function prepStage() {
      var s = stages[stageIdx];
      bgC.width = W; bgC.height = H;
      metalC.width = W; metalC.height = H;
      coatC.width = W; coatC.height = H;
      bgX.setTransform(1, 0, 0, 1, 0, 0);
      metalX.setTransform(1, 0, 0, 1, 0, 0);
      coatX.setTransform(1, 0, 0, 1, 0, 0);
      drawBackdrop(bgX, s);

      metalX.save();
      metalX.clip(s.path, 'evenodd');
      s.metal(metalX, s.geom);
      metalX.restore();
      metalX.strokeStyle = 'rgba(5,10,18,.9)';
      metalX.lineWidth = 4;
      metalX.stroke(s.path);

      coatX.save();
      coatX.clip(s.path, 'evenodd');
      s.coat(coatX, s.geom);
      coatX.restore();
      coatX.save();
      coatX.clip(s.path, 'evenodd');
      s.hard.forEach(function (h) { drawHardVisual(coatX, h); });
      coatX.restore();
      coatX.strokeStyle = 'rgba(5,9,16,.6)';
      coatX.lineWidth = 4;
      coatX.stroke(s.path);

      initGrid(s);

      hardPath = new Path2D();
      s.hard.forEach(function (h) {
        hardPath.moveTo(h.x + h.r, h.y);
        if (h.ry !== h.r) hardPath.ellipse(h.x, h.y, h.r, h.ry, 0, 0, TAU);
        else hardPath.arc(h.x, h.y, h.r, 0, TAU);
      });
      hardAlive = s.hard.map(function () { return true; });
    }

    /* ---------- 파티클 ---------- */
    var spriteCache = {};
    function sparkSprite(col) {
      if (spriteCache[col]) return spriteCache[col];
      var c = makeCanvas(48, 48), x = c.getContext('2d');
      var g = x.createRadialGradient(24, 24, 0, 24, 24, 24);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.22, 'rgba(' + col + ',1)');
      g.addColorStop(0.55, 'rgba(' + col + ',.5)');
      g.addColorStop(1, 'rgba(' + col + ',0)');
      x.fillStyle = g; x.fillRect(0, 0, 48, 48);
      spriteCache[col] = c;
      return c;
    }
    function spawnParticle(p) {
      if (particles.length >= MAX_PARTS) particles.splice(0, 16);
      particles.push(p);
    }
    function updateParticles(dt) {
      for (var i = particles.length - 1; i >= 0; i--) {
        var p = particles[i];
        p.life += dt;
        if (p.life >= p.max) { particles.splice(i, 1); continue; }
        if (p.t === 'ring') continue;
        p.vy += (p.g || 0) * dt;
        var dr = Math.max(0, 1 - (p.drag || 0) * dt);
        p.vx *= dr; p.vy *= dr;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.t === 'chunk') p.rot += p.vr * dt;
      }
    }
    function drawParticles(c) {
      var i, p, lr, sz;
      for (i = 0; i < particles.length; i++) {
        p = particles[i];
        if (p.t !== 'dust') continue;
        lr = 1 - p.life / p.max;
        c.globalAlpha = lr * 0.17;
        c.fillStyle = 'rgb(' + p.col + ')';
        c.beginPath(); c.arc(p.x, p.y, p.size * (1.7 - lr * 0.7), 0, TAU); c.fill();
      }
      c.globalAlpha = 1;
      for (i = 0; i < particles.length; i++) {
        p = particles[i];
        if (p.t === 'ball') {
          lr = 1 - p.life / p.max;
          c.globalAlpha = Math.min(1, lr * 2.2);
          c.fillStyle = '#d7e2ee';
          c.beginPath(); c.arc(p.x, p.y, p.size * (0.5 + lr * 0.5) * uiK, 0, TAU); c.fill();
          c.fillStyle = 'rgba(255,255,255,.85)';
          c.beginPath(); c.arc(p.x - p.size * 0.25 * uiK, p.y - p.size * 0.25 * uiK, p.size * 0.3 * uiK, 0, TAU); c.fill();
        } else if (p.t === 'chunk') {
          lr = 1 - p.life / p.max;
          c.globalAlpha = Math.min(1, lr * 3);
          c.save(); c.translate(p.x, p.y); c.rotate(p.rot);
          c.fillStyle = p.col;
          c.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.75);
          c.restore();
        }
      }
      c.globalAlpha = 1;
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (i = 0; i < particles.length; i++) {
        p = particles[i];
        if (p.t === 'spark') {
          lr = 1 - p.life / p.max;
          sz = p.size * (0.5 + lr) * uiK * 2.6;
          c.globalAlpha = Math.min(1, lr * 1.6);
          c.drawImage(sparkSprite(p.col), p.x - sz / 2, p.y - sz / 2, sz, sz);
          c.strokeStyle = 'rgba(' + p.col + ',' + (lr * 0.55).toFixed(2) + ')';
          c.lineWidth = Math.max(1, p.size * 0.55 * uiK);
          c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); c.stroke();
        } else if (p.t === 'ring') {
          lr = 1 - p.life / p.max;
          c.globalAlpha = lr * 0.8;
          c.strokeStyle = p.col || '#ffb066';
          c.lineWidth = 3 * uiK * lr;
          c.beginPath(); c.arc(p.x, p.y, p.r0 + (p.r1 - p.r0) * (1 - lr), 0, TAU); c.stroke();
        }
      }
      c.restore();
      c.globalAlpha = 1;
    }

    /* ---------- 그리기: 마커·터보·노즐 ---------- */
    function drawHardMarkers(c, now) {
      var s = stages[stageIdx];
      for (var i = 0; i < s.hard.length; i++) {
        if (!hardAlive[i]) continue;
        var h = s.hard[i];
        var pulse = 0.5 + 0.5 * Math.sin(now * 0.006 + i * 1.7);
        c.save();
        c.setLineDash([7 * uiK, 6 * uiK]);
        c.lineDashOffset = -now * 0.02 * uiK;
        c.strokeStyle = 'rgba(255,150,70,' + (0.5 + pulse * 0.45) + ')';
        c.lineWidth = Math.max(2, 2.4 * uiK);
        c.beginPath(); c.ellipse(h.x, h.y, h.r + 4 * uiK, h.ry + 4 * uiK, 0, 0, TAU); c.stroke();
        c.setLineDash([]);
        var fs = Math.round(13 * uiK);
        c.font = '800 ' + fs + 'px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
        var tw = c.measureText(h.label).width;
        var pw = tw + 16 * uiK, ph = fs + 9 * uiK;
        var lx = clamp(h.x - pw / 2, 6, W - pw - 6);
        var ly = clamp(h.y - h.ry - ph - 10 * uiK, 6, H - ph - 6);
        boxPath(c, lx, ly, pw, ph, ph / 2);
        c.fillStyle = 'rgba(7,13,22,.88)'; c.fill();
        c.strokeStyle = 'rgba(255,150,70,.7)'; c.lineWidth = 1.4 * uiK * 0.7; c.stroke();
        c.fillStyle = '#ffd9b8';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(h.label, lx + pw / 2, ly + ph / 2 + 1);
        c.restore();
      }
    }
    function drawTurboPickup(c, now) {
      var s = stages[stageIdx];
      if (turboCollected) return;
      var t = s.turbo, r = 17 * uiK;
      var pulse = 0.5 + 0.5 * Math.sin(now * 0.005);
      c.save();
      c.globalCompositeOperation = 'lighter';
      var g = c.createRadialGradient(t.x, t.y, 0, t.x, t.y, r * 2.6);
      g.addColorStop(0, 'rgba(255,190,90,' + (0.55 + pulse * 0.3) + ')');
      g.addColorStop(0.5, 'rgba(255,122,26,.28)');
      g.addColorStop(1, 'rgba(255,122,26,0)');
      c.fillStyle = g;
      c.beginPath(); c.arc(t.x, t.y, r * 2.6, 0, TAU); c.fill();
      c.restore();
      c.save();
      c.translate(t.x, t.y);
      c.rotate(Math.sin(now * 0.002) * 0.2);
      c.beginPath();
      for (var i = 0; i < 6; i++) {
        var a = i * TAU / 6 - Math.PI / 2;
        var px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.closePath();
      var hg = c.createLinearGradient(-r, -r, r, r);
      hg.addColorStop(0, '#ffe0b0'); hg.addColorStop(0.5, '#ff8a2a'); hg.addColorStop(1, '#c2410c');
      c.fillStyle = hg; c.fill();
      c.strokeStyle = '#fff3e0'; c.lineWidth = 1.6 * uiK; c.stroke();
      c.fillStyle = '#150b02';
      c.beginPath();
      c.moveTo(r * 0.12, -r * 0.55); c.lineTo(-r * 0.3, r * 0.08); c.lineTo(-r * 0.02, r * 0.08);
      c.lineTo(-r * 0.14, r * 0.58); c.lineTo(r * 0.32, -r * 0.1); c.lineTo(r * 0.04, -r * 0.1);
      c.closePath(); c.fill();
      c.restore();
    }
    function drawNozzle(c, now) {
      if (!nozzle.has) return;
      var nx = nozzle.x, ny = nozzle.y, k = uiK;
      var turboOn = turboTimer > 0;
      var rad = BASE_RADIUS * (turboOn ? TURBO_RADIUS : 1);
      if (blasting && state === 'playing') {
        c.save();
        c.globalCompositeOperation = 'lighter';
        var g = c.createRadialGradient(nx, ny, 0, nx, ny, rad);
        if (turboOn) {
          g.addColorStop(0, 'rgba(190,238,255,.34)');
          g.addColorStop(0.55, 'rgba(90,190,255,.16)');
          g.addColorStop(1, 'rgba(90,190,255,0)');
        } else {
          g.addColorStop(0, 'rgba(255,214,150,.3)');
          g.addColorStop(0.55, 'rgba(255,122,26,.18)');
          g.addColorStop(1, 'rgba(255,122,26,0)');
        }
        c.fillStyle = g;
        c.beginPath(); c.arc(nx, ny, rad, 0, TAU); c.fill();
        c.restore();
        c.save();
        c.translate(nx, ny);
        c.rotate(now * 0.004 * (turboOn ? 2.2 : 1));
        c.strokeStyle = turboOn ? 'rgba(130,220,255,.85)' : 'rgba(255,176,102,.6)';
        c.lineWidth = Math.max(1.5, 1.6 * k);
        c.setLineDash([rad * 0.24, rad * 0.2]);
        c.beginPath(); c.arc(0, 0, rad, 0, TAU); c.stroke();
        c.restore();
      } else if (state !== 'result') {
        c.strokeStyle = 'rgba(255,176,102,.5)';
        c.lineWidth = Math.max(1.2, 1.2 * k);
        c.beginPath(); c.arc(nx, ny, rad * 0.5, 0, TAU); c.stroke();
      }
      var r = 15 * k;
      c.save();
      c.translate(nx, ny);
      c.fillStyle = 'rgba(0,0,0,.35)';
      c.beginPath(); c.arc(r * 0.25, r * 0.35, r * 1.1, 0, TAU); c.fill();
      var og = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.15);
      og.addColorStop(0, '#6c8199'); og.addColorStop(0.5, '#263b54'); og.addColorStop(1, '#0a1422');
      c.fillStyle = og;
      c.beginPath(); c.arc(0, 0, r * 1.1, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.28)';
      c.lineWidth = Math.max(1, 1 * k);
      c.stroke();
      c.fillStyle = blasting ? (turboOn ? '#e6f8ff' : '#ffe2bf') : '#16283d';
      c.beginPath(); c.arc(0, 0, r * 0.66, 0, TAU); c.fill();
      c.fillStyle = blasting ? (turboOn ? '#2a8fd0' : '#ff7a1a') : '#060d17';
      for (var i = 0; i < 6; i++) {
        var a = i * TAU / 6 + (blasting ? now * 0.008 : 0);
        c.beginPath(); c.arc(Math.cos(a) * r * 0.34, Math.sin(a) * r * 0.34, r * 0.13, 0, TAU); c.fill();
      }
      if (blasting) {
        var cg = c.createRadialGradient(0, 0, 0, 0, 0, r * 0.5);
        cg.addColorStop(0, '#ffffff');
        cg.addColorStop(0.5, turboOn ? 'rgba(180,235,255,.9)' : 'rgba(255,210,150,.9)');
        cg.addColorStop(1, 'rgba(255,122,26,0)');
        c.fillStyle = cg;
        c.beginPath(); c.arc(0, 0, r * 0.5, 0, TAU); c.fill();
      }
      c.restore();
    }

    /* ---------- 렌더 ---------- */
    function render(now) {
      ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(bgC, 0, 0, W, H);
      ctx.drawImage(metalC, 0, 0, W, H);
      ctx.drawImage(coatC, 0, 0, W, H);
      drawHardMarkers(ctx, now);
      drawTurboPickup(ctx, now);
      drawParticles(ctx);
      drawNozzle(ctx, now);
      if (goFlash > 0 && state === 'playing') {
        ctx.save();
        ctx.globalAlpha = Math.min(1, goFlash / 0.5);
        ctx.font = '900 ' + Math.round(72 * uiK) + 'px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ff9a3d';
        ctx.shadowColor = 'rgba(255,122,26,.8)';
        ctx.shadowBlur = 30;
        ctx.fillText('GO!', W / 2, H / 2);
        ctx.restore();
      }
    }

    /* ---------- HUD ---------- */
    function liveScore() {
      return Math.round(peel * 100) * 20 + Math.max(0, peakCombo - 1) * 120;
    }
    function updateHud(remaining) {
      var s = stages[stageIdx];
      var pct = Math.floor(peel * 100);
      if (pct !== lastPct) {
        lastPct = pct;
        peelEl.textContent = String(Math.min(100, pct));
        gaugeEl.style.width = Math.min(100, peel * 100).toFixed(1) + '%';
      }
      var rem = remaining != null ? remaining : Math.max(0, s.time - elapsed);
      var rtxt = (rem < 10 ? '0' : '') + rem.toFixed(1);
      if (rtxt !== lastTimeTxt) {
        lastTimeTxt = rtxt;
        timeEl.textContent = rtxt;
      }
      timeBoxEl.classList.toggle('is-low', state === 'playing' && rem <= 5);
      var sc = liveScore();
      if (sc !== lastScore) {
        lastScore = sc;
        scoreEl.textContent = sc.toLocaleString();
      }
      if (turboTimer > 0) {
        turboChip.hidden = false;
        turboTimeEl.textContent = turboTimer.toFixed(1);
      } else {
        turboChip.hidden = true;
      }
      if (state === 'playing') {
        var ht = Math.floor(elapsed * 8);
        if (ht !== lastHardTick) { lastHardTick = ht; refreshHardAlive(); }
      }
    }
    function refreshHardAlive() {
      var s = stages[stageIdx];
      for (var h = 0; h < s.hard.length; h++) {
        var sp = s.hard[h];
        var c0 = Math.max(0, Math.floor((sp.x - sp.r) / CELL)), c1 = Math.min(cols - 1, Math.floor((sp.x + sp.r) / CELL));
        var r0 = Math.max(0, Math.floor((sp.y - sp.ry) / CELL)), r1 = Math.min(rows - 1, Math.floor((sp.y + sp.ry) / CELL));
        var alive = false;
        for (var r = r0; r <= r1 && !alive; r++) {
          for (var c = c0; c <= c1; c++) {
            var idx = r * cols + c;
            if (!inside[idx] || rem[idx] < 40) continue;
            var dx = (c + 0.5) * CELL - sp.x, dy = (r + 0.5) * CELL - sp.y;
            if ((dx * dx) / (sp.r * sp.r) + (dy * dy) / (sp.ry * sp.ry) <= 1) { alive = true; break; }
          }
        }
        hardAlive[h] = alive;
      }
    }
    function updateComboUi() {
      comboEl.textContent = String(peakCombo);
      comboBoxEl.classList.toggle('is-hot', peakCombo >= 2);
    }
    function updateTurboUi() {
      if (turboTimer > 0) {
        turboChip.hidden = false;
        turboTimeEl.textContent = turboTimer.toFixed(1);
      } else {
        turboChip.hidden = true;
      }
    }

    /* ---------- 블라스트(박리) 처리 ---------- */
    function eraseGrad(c, x, y, rad, a) {
      var g = c.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, 'rgba(0,0,0,' + a.toFixed(3) + ')');
      g.addColorStop(0.5, 'rgba(0,0,0,' + (a * 0.7).toFixed(3) + ')');
      g.addColorStop(0.85, 'rgba(0,0,0,' + (a * 0.28).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    function applyBlast(dt) {
      var turboOn = turboTimer > 0;
      var rad = BASE_RADIUS * (turboOn ? TURBO_RADIUS : 1);
      var rate = BASE_RATE * (turboOn ? TURBO_RATE : 1) * dt;
      var nx = nozzle.x, ny = nozzle.y;
      var cx = nx / CELL, cy = ny / CELL, rc = rad / CELL;
      var c0 = Math.max(0, Math.floor(cx - rc)), c1 = Math.min(cols - 1, Math.floor(cx + rc));
      var r0 = Math.max(0, Math.floor(cy - rc)), r1 = Math.min(rows - 1, Math.floor(cy + rc));
      var cleared = null;
      for (var r = r0; r <= r1; r++) {
        for (var c = c0; c <= c1; c++) {
          var idx = r * cols + c;
          if (!inside[idx] || rem[idx] === 0) continue;
          var dx = (c + 0.5) - cx, dy = (r + 0.5) - cy;
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d >= rc) continue;
          var f = 1 - d / rc;
          f = f * f * (3 - 2 * f);
          var amt = rate * f / hardArr[idx];
          if (amt <= 0) continue;
          var old = rem[idx];
          if (amt >= old) {
            rem[idx] = 0;
            removed += old;
            if (!cleared) cleared = [];
            cleared.push(c * CELL, r * CELL);
          } else {
            rem[idx] = old - amt;
            removed += amt;
          }
        }
      }
      peel = total > 0 ? Math.min(1, removed / total) : 0;

      coatX.save();
      coatX.globalCompositeOperation = 'destination-out';
      var a = Math.min(0.85, 12 * dt * (turboOn ? TURBO_RATE : 1));
      if (hardPath) {
        var gp = new Path2D();
        gp.rect(0, 0, W, H);
        gp.addPath(hardPath);
        coatX.save(); coatX.clip(gp, 'evenodd');
        eraseGrad(coatX, nx, ny, rad, a);
        coatX.restore();
        coatX.save(); coatX.clip(hardPath);
        eraseGrad(coatX, nx, ny, rad, a / HARD_MULT);
        coatX.restore();
      } else {
        eraseGrad(coatX, nx, ny, rad, a);
      }
      if (cleared) {
        coatX.fillStyle = '#000';
        for (var i = 0; i < cleared.length; i += 2) {
          coatX.fillRect(cleared[i], cleared[i + 1], CELL + 0.6, CELL + 0.6);
        }
      }
      coatX.restore();
    }

    function emitBlast(dt, s) {
      var turboOn = turboTimer > 0;
      var rad = BASE_RADIUS * (turboOn ? TURBO_RADIUS : 1);
      var nx = nozzle.x, ny = nozzle.y;
      emitAcc.spark += dt * (turboOn ? 165 : 100);
      emitAcc.ball += dt * (turboOn ? 78 : 56);
      emitAcc.chunk += dt * (peel < 0.96 ? 30 : 8);
      emitAcc.dust += dt * 6;
      var a, sp;
      while (emitAcc.spark >= 1) {
        emitAcc.spark--;
        a = Math.random() * TAU; sp = 170 + Math.random() * 540;
        spawnParticle({
          t: 'spark', x: nx + (Math.random() - 0.5) * rad * 0.7, y: ny + (Math.random() - 0.5) * rad * 0.7,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 100,
          life: 0, max: 0.2 + Math.random() * 0.42, size: 2 + Math.random() * 3, g: 250, drag: 1.5,
          col: Math.random() < 0.3 ? '255,244,214' : (Math.random() < 0.6 ? '255,176,102' : '255,122,26')
        });
      }
      while (emitAcc.ball >= 1) {
        emitAcc.ball--;
        a = Math.random() * TAU; sp = 110 + Math.random() * 360;
        spawnParticle({
          t: 'ball', x: nx + (Math.random() - 0.5) * rad * 0.5, y: ny + (Math.random() - 0.5) * rad * 0.5,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80,
          life: 0, max: 0.32 + Math.random() * 0.45, size: 1.3 + Math.random() * 2, g: 380, drag: 0.5
        });
      }
      while (emitAcc.chunk >= 1) {
        emitAcc.chunk--;
        a = Math.random() * TAU; sp = 70 + Math.random() * 260;
        spawnParticle({
          t: 'chunk', x: nx + (Math.random() - 0.5) * rad * 0.6, y: ny + (Math.random() - 0.5) * rad * 0.6,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 140,
          life: 0, max: 0.4 + Math.random() * 0.5, size: (2.6 + Math.random() * 4.2) * uiK * 0.75, g: 640, drag: 0.35,
          rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 18, col: s.chunks[(Math.random() * s.chunks.length) | 0]
        });
      }
      while (emitAcc.dust >= 1) {
        emitAcc.dust--;
        a = Math.random() * TAU; sp = 20 + Math.random() * 50;
        spawnParticle({
          t: 'dust', x: nx + (Math.random() - 0.5) * rad * 0.6, y: ny + (Math.random() - 0.5) * rad * 0.6,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, life: 0, max: 0.5 + Math.random() * 0.5,
          size: (14 + Math.random() * 14) * uiK * 0.8, g: -24, drag: 1.2, col: s.dust || '150,120,100'
        });
      }
    }
    function collectTurbo() {
      turboCollected = true;
      turboTimer = TURBO_TIME;
      sfxTurbo();
      var t = stages[stageIdx].turbo;
      spawnParticle({ t: 'ring', x: t.x, y: t.y, r0: 12 * uiK, r1: 150 * uiK, life: 0, max: 0.5, col: '#ffb066' });
      for (var i = 0; i < 36; i++) {
        var a = i / 36 * TAU + Math.random() * 0.2, sp = 240 + Math.random() * 260;
        spawnParticle({
          t: 'spark', x: t.x, y: t.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0,
          max: 0.5 + Math.random() * 0.3, size: 2.6 + Math.random() * 2.4, g: 120, drag: 1.8,
          col: i % 3 === 0 ? '255,244,214' : '255,170,90'
        });
      }
      setBlastSound(blasting, true);
      updateTurboUi();
      showToast('⚡ 터보 노즐! ' + TURBO_TIME + '초 동안 분사 반경이 넓어집니다');
    }

    /* ---------- 게임 진행 ---------- */
    function updatePlaying(dt) {
      var s = stages[stageIdx];
      elapsed += dt;
      goFlash = Math.max(0, goFlash - dt);
      blasting = !!(pointerDown && nozzle.has);
      if (blasting !== blastSoundOn) {
        blastSoundOn = blasting;
        setBlastSound(blasting, turboTimer > 0);
      }
      if (blasting) {
        applyBlast(dt);
        emitBlast(dt, s);
        comboTime += dt;
        comboTimer = 0;
        var nc = Math.min(9, 1 + Math.floor(comboTime / 0.55));
        if (nc !== peakCombo) {
          peakCombo = nc;
          if (nc >= 2) sfxBlip(nc);
          updateComboUi();
        }
        audio.crackleAt -= dt;
        if (audio.crackleAt <= 0) { crackle(); audio.crackleAt = 0.06 + Math.random() * 0.05; }
        if (turboTimer > 0) {
          turboTimer -= dt;
          if (turboTimer <= 0) { turboTimer = 0; updateTurboUi(); setBlastSound(blasting, false); }
        }
        if (!turboCollected) {
          var t = s.turbo;
          var dx = nozzle.x - t.x, dy = nozzle.y - t.y;
          var rad = BASE_RADIUS * (turboTimer > 0 ? TURBO_RADIUS : 1);
          if (dx * dx + dy * dy < Math.pow(rad * 0.75, 2)) collectTurbo();
        }
      } else {
        comboTimer += dt;
        if (comboTimer > 0.9 && comboTime > 0) {
          comboTime = 0;
          if (peakCombo !== 1) { peakCombo = 1; updateComboUi(); }
        }
        if (turboTimer > 0) {
          turboTimer -= dt;
          if (turboTimer <= 0) { turboTimer = 0; updateTurboUi(); }
        }
      }
      var remaining = Math.max(0, s.time - elapsed);
      updateHud(remaining);
      if (peel >= CLEAR_AT) { finishRound(true); return; }
      if (elapsed >= s.time) { finishRound(false); return; }
    }

    function finishRound(cleared) {
      if (state !== 'playing') return;
      var s = stages[stageIdx];
      var used = Math.min(s.time, elapsed);
      var remaining = Math.max(0, s.time - used);
      var pct = Math.min(100, peel * 100);
      blasting = false; blastSoundOn = false; pointerDown = false;
      setBlastSound(false, false);
      turboTimer = 0;
      turboChip.hidden = true;
      var rank = '-', rankBonus = 0;
      if (cleared) {
        var r = remaining / s.time;
        rank = r >= 0.45 ? 'S' : (r >= 0.2 ? 'A' : 'B');
        rankBonus = rank === 'S' ? 2500 : rank === 'A' ? 1500 : 800;
      }
      var comboBonus = Math.max(0, peakCombo - 1) * 120;
      var score = Math.round(pct * 20) + Math.round(remaining * 250) + comboBonus + rankBonus;
      if (!cleared) score = Math.round(pct * 20) + comboBonus;
      var prev = best[stageIdx];
      var isRecord = cleared && (!prev || score > prev.score);
      if (isRecord) {
        best[stageIdx] = { score: score, rank: rank, peel: Math.round(pct * 10) / 10, time: Math.round(used * 10) / 10 };
        saveBest();
      }
      var bestNow = best[stageIdx];

      grTag.textContent = cleared ? ('STAGE ' + s.num + ' CLEAR') : ('STAGE ' + s.num + ' · TIME UP');
      grRank.textContent = cleared ? rank : '—';
      grRank.setAttribute('data-rank', cleared ? rank : '-');
      grTitle.textContent = cleared
        ? (rank === 'S' ? '완벽한 박리! S랭크' : rank === 'A' ? '깔끔하게 클리어!' : '클리어!')
        : '아쉽게 시간 초과!';
      grPeel.textContent = pct.toFixed(1) + '%';
      grTime.textContent = used.toFixed(1) + '초';
      grScore.textContent = score.toLocaleString() + '점';
      grBest.textContent = bestNow ? bestNow.score.toLocaleString() + '점' : '-';
      if (cleared) {
        grMsg.textContent = isRecord
          ? (prev ? '🎉 신기록 달성! 이전 기록 ' + prev.score.toLocaleString() + '점 → ' + score.toLocaleString() + '점' : '🎉 첫 클리어! 최고 기록을 세웠어요.')
          : '최고 기록까지 ' + Math.max(0, bestNow.score - score).toLocaleString() + '점 남았어요!';
      } else {
        grMsg.textContent = '박리율 95%까지 ' + Math.max(0, 95 - pct).toFixed(1) + '% 남았어요. 다시 도전해 보세요!';
      }
      grNext.hidden = !(cleared && stageIdx < stages.length - 1);
      grRetry.textContent = cleared ? '다시 하기' : '다시 도전';
      introEl.hidden = true;
      resultEl.hidden = false;
      resultEl.scrollTop = 0;

      state = 'result';
      fxTime = cleared ? 1.5 : 0.7;
      if (cleared) {
        sfxClear(rank);
        spawnParticle({ t: 'ring', x: W / 2, y: H / 2, r0: 20 * uiK, r1: 340 * uiK, life: 0, max: 0.7, col: '#ffb066' });
        for (var i = 0; i < 76; i++) {
          var a = Math.random() * TAU, sp = 120 + Math.random() * 460;
          spawnParticle({
            t: 'spark', x: W / 2 + (Math.random() - 0.5) * 120, y: H / 2 + (Math.random() - 0.5) * 120,
            vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 140, life: 0, max: 0.5 + Math.random() * 0.7,
            size: 2.4 + Math.random() * 3.2, g: 260, drag: 1.2,
            col: Math.random() < 0.35 ? '255,244,214' : (Math.random() < 0.6 ? '255,176,102' : '255,122,26')
          });
        }
      } else {
        sfxTimeup();
      }
      updateHud(remaining);
      render(performance.now());
      if (window.matchMedia('(max-width: 600px)').matches) {
        try { resultEl.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' }); }
        catch (e) { try { resultEl.scrollIntoView(); } catch (e2) {} }
      }
    }

    /* ---------- 스테이지/라운드 전환 ---------- */
    function updateStageUi() {
      var s = stages[stageIdx];
      stageBtns.forEach(function (b, i) {
        var on = i === stageIdx;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      introTag.textContent = 'STAGE ' + s.num + ' · 제한시간 ' + s.time + '초';
      introTitle.textContent = s.name;
      introDesc.textContent = s.desc;
      var b = best[stageIdx];
      introBest.textContent = b ? ('최고 기록 ' + b.score.toLocaleString() + '점 · ' + b.rank + '랭크') : '아직 기록이 없어요';
    }
    function setStage(idx) {
      stopLoop();
      state = 'intro';
      stageIdx = clamp(idx, 0, stages.length - 1);
      elapsed = 0; removed = 0; peel = 0; peakCombo = 1; comboTime = 0; comboTimer = 0;
      turboTimer = 0; turboCollected = false;
      particles.length = 0;
      emitAcc.spark = 0; emitAcc.ball = 0; emitAcc.chunk = 0; emitAcc.dust = 0;
      goFlash = 0; fxTime = 0;
      pointerDown = false; blasting = false; blastSoundOn = false;
      setBlastSound(false, false);
      nozzle.has = false; nozzle.x = W / 2; nozzle.y = H / 2 - H * 0.15;
      prepStage();
      introEl.hidden = false;
      resultEl.hidden = true;
      lastPct = -1; lastScore = -1; lastTimeTxt = ''; lastHardTick = -1;
      updateStageUi();
      updateComboUi();
      updateTurboUi();
      updateHud();
      render(performance.now());
    }
    function startRound() {
      stopLoop();
      ensureAudio();
      prepStage();
      state = 'playing';
      elapsed = 0; removed = 0; peel = 0; peakCombo = 1; comboTime = 0; comboTimer = 0;
      turboTimer = 0; turboCollected = false;
      particles.length = 0;
      emitAcc.spark = 0; emitAcc.ball = 0; emitAcc.chunk = 0; emitAcc.dust = 0;
      fxTime = 0; goFlash = 0.8;
      pointerDown = false; blasting = false; blastSoundOn = false;
      nozzle.has = false; nozzle.x = W / 2; nozzle.y = H / 2;
      introEl.hidden = true;
      resultEl.hidden = true;
      lastPct = -1; lastScore = -1; lastTimeTxt = ''; lastHardTick = -1;
      updateComboUi();
      updateTurboUi();
      sfxStart();
      updateHud();
      render(performance.now());
      startLoop();
      if (window.matchMedia('(max-width: 600px)').matches) {
        try { canvas.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' }); }
        catch (e) { try { canvas.scrollIntoView(); } catch (e2) {} }
      }
    }

    /* ---------- 루프 ---------- */
    function startLoop() {
      if (rafId != null) return;
      lastT = performance.now();
      rafId = requestAnimationFrame(frame);
    }
    function stopLoop() {
      if (rafId != null) { cancelAnimationFrame(rafId); rafId = null; }
    }
    function frame(now) {
      rafId = null;
      var dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
      lastT = now;
      if (!visible) return;
      if (state === 'playing') {
        updatePlaying(dt);
        updateParticles(dt);
        render(now);
        if (state === 'playing' || fxTime > 0) rafId = requestAnimationFrame(frame);
      } else if (fxTime > 0) {
        fxTime -= dt;
        updateParticles(dt);
        render(now);
        if (fxTime > 0) rafId = requestAnimationFrame(frame);
      }
    }

    /* ---------- 입력 ---------- */
    function toWorld(e) {
      var rect = canvas.getBoundingClientRect();
      var x = (e.clientX - rect.left) / (rect.width || 1) * W;
      var y = (e.clientY - rect.top) / (rect.height || 1) * H;
      return { x: clamp(x, 0, W), y: clamp(y, 0, H) };
    }
    canvas.addEventListener('pointerdown', function (e) {
      if (state !== 'playing') return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.cancelable) e.preventDefault();
      var p = toWorld(e);
      nozzle.x = p.x; nozzle.y = p.y; nozzle.has = true;
      pointerDown = true;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      ensureAudio();
      lastHardTick = -1;
    });
    canvas.addEventListener('pointermove', function (e) {
      if (state === 'playing' && rafId != null) {
        var p = toWorld(e);
        nozzle.x = p.x; nozzle.y = p.y; nozzle.has = true;
      } else if (state === 'intro' || state === 'playing') {
        var p2 = toWorld(e);
        nozzle.x = p2.x; nozzle.y = p2.y; nozzle.has = true;
        render(performance.now());
      }
    }, { passive: true });
    function endPointer(e) {
      pointerDown = false;
      if (e && e.pointerId != null) {
        try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}
      }
    }
    canvas.addEventListener('pointerup', endPointer);
    canvas.addEventListener('pointercancel', endPointer);
    canvas.addEventListener('pointerleave', function () {
      if (state !== 'playing') { nozzle.has = false; render(performance.now()); }
      pointerDown = false;
    });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    canvas.addEventListener('touchmove', function (e) {
      if (state === 'playing' && e.cancelable) e.preventDefault();
    }, { passive: false });

    if (startBtn) startBtn.addEventListener('click', startRound);
    stageBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var idx = parseInt(b.getAttribute('data-stage'), 10) || 0;
        if (state === 'playing' && idx === stageIdx) return;
        setStage(idx);
      });
    });
    if (grNext) grNext.addEventListener('click', function () {
      if (stageIdx < stages.length - 1) { setStage(stageIdx + 1); startRound(); }
    });
    if (grRetry) grRetry.addEventListener('click', startRound);
    if (grStage) grStage.addEventListener('click', function () { setStage(stageIdx); });

    /* ---------- 크기 동기화 ---------- */
    function syncSize() {
      var cw = canvas.clientWidth || 960;
      var ch = canvas.clientHeight || 600;
      W = 960;
      H = Math.max(560, Math.min(860, Math.round(W * ch / cw)));
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      uiK = Math.max(1, Math.min(2.5, (W / cw) * 0.85));
      bgC.width = W; bgC.height = H;
      metalC.width = W; metalC.height = H;
      coatC.width = W; coatC.height = H;
      stages = makeStages();
      if (stageIdx >= stages.length) stageIdx = 0;
      setStage(stageIdx);
    }
    var resizeTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (state === 'playing') { setStage(stageIdx); return; }
        syncSize();
      }, 220);
    });

    /* ---------- 보일 때만 실행 ---------- */
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          visible = en.isIntersecting;
          if (visible) {
            if (state === 'playing' || fxTime > 0) startLoop();
            else render(performance.now());
          } else {
            stopLoop();
            pointerDown = false; blasting = false; blastSoundOn = false;
            setBlastSound(false, false);
          }
        });
      }, { threshold: 0.05 });
      io.observe(canvas);
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        visible = false;
        stopLoop();
        pointerDown = false; blasting = false; blastSoundOn = false;
        setBlastSound(false, false);
      } else {
        visible = true;
        if (state === 'playing' || fxTime > 0) startLoop();
        else render(performance.now());
      }
    });

    /* ---------- 시작 ---------- */
    loadBest();
    updateSoundUi();
    syncSize();
  })();

})();
