/* =========================================================
   원광쇼트산업 – 인터랙티브 스크립트 (외부 라이브러리 없음)
   1) 스크롤 진행률·헤더  2) 모바일 메뉴  3) 실시간 가동 시계
   4) 쇼트블라스트 스파크 캔버스  5) 숫자 카운트업  6) 스크롤 등장
   7) 10초 공정찾기 시뮬레이터  8) 전·후 비교 슬라이더·필터·라이트박스
   9) 보유장비 필터·스펙 모달  10) FAQ 아코디언  11) 복사 토스트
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

})();
