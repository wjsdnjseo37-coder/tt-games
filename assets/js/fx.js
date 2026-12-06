/* ============================================================
   TT GAMES · fx.js — Canvas 파티클 이펙트 엔진
   패 내리치기 충격파 · 금가루 · 칩 궤적 · 불꽃 폭발 · 색종이
   ============================================================ */
(function () {
  'use strict';
  var cvs = null, ctx = null, W = 0, H = 0, dpr = 1;
  var parts = [], raf = null, rings = [];

  function appRect() {
    var app = document.getElementById('app');
    return app ? app.getBoundingClientRect() : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
  }

  function resize() {
    if (!cvs) return;
    var r = appRect();
    W = r.width; H = r.height;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cvs.width = Math.round(W * dpr);
    cvs.height = Math.round(H * dpr);
    cvs.style.width = W + 'px';
    cvs.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function init() {
    if (cvs) return;
    var app = document.getElementById('app');
    if (!app) return;
    cvs = document.createElement('canvas');
    cvs.id = 'fx-canvas';
    cvs.setAttribute('aria-hidden', 'true');
    app.appendChild(cvs);
    ctx = cvs.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
  }

  /* 좌표: 앱 기준 (뷰포트 좌표에서 앱 좌상단을 뺀 값) */
  function local(x, y) {
    var r = appRect();
    return { x: x - r.left, y: y - r.top };
  }

  function start() {
    if (raf) return;
    raf = requestAnimationFrame(tick);
  }

  function tick() {
    raf = null;
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);

    for (var i = rings.length - 1; i >= 0; i--) {
      var g = rings[i];
      g.r += g.v; g.v *= 0.92; g.a *= 0.9;
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(' + g.col + ',' + g.a.toFixed(3) + ')';
      ctx.lineWidth = g.w * (g.a);
      ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
      ctx.stroke();
      if (g.a < 0.02) rings.splice(i, 1);
    }

    for (var k = parts.length - 1; k >= 0; k--) {
      var p = parts[k];
      p.vy += p.g;
      p.vx *= p.drag; p.vy *= p.drag;
      p.x += p.vx; p.y += p.vy;
      p.life -= 1;
      p.rot += p.vr;
      var a = Math.max(0, p.life / p.max);
      if (p.glow) {
        ctx.shadowBlur = 12; ctx.shadowColor = p.color;
      } else {
        ctx.shadowBlur = 0;
      }
      ctx.globalAlpha = p.fade ? a : Math.min(1, a * 1.6);
      if (p.shape === 'rect') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      } else if (p.shape === 'spark') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size * 0.5;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.fillStyle = p.color;
        ctx.arc(p.x, p.y, p.size * (0.4 + a * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
      if (p.life <= 0 || p.y > H + 40) parts.splice(k, 1);
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    if (parts.length || rings.length) raf = requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, W, H);
  }

  function push(p) {
    if (parts.length > 460) parts.shift();
    parts.push(p);
    start();
  }

  /* 충격파 링 */
  function shock(x, y, opt) {
    init(); if (!ctx) return;
    opt = opt || {};
    var l = local(x, y);
    rings.push({ x: l.x, y: l.y, r: opt.r0 || 8, v: opt.speed || 16, a: 1, w: opt.w || 4, col: opt.col || '255,236,180' });
    start();
  }

  /* 폭발 파티클 */
  function burst(x, y, opt) {
    init(); if (!ctx) return;
    opt = opt || {};
    var l = local(x, y);
    var n = opt.count || 28;
    var cols = opt.colors || ['#ffe9a0', '#ffc63c', '#fff6d0', '#ff9a3c'];
    for (var i = 0; i < n; i++) {
      var ang = opt.dir != null ? (opt.dir + (Math.random() - 0.5) * (opt.spread || Math.PI * 2)) : Math.random() * Math.PI * 2;
      var sp = (opt.speed || 5) * (0.35 + Math.random() * 0.9);
      push({
        x: l.x, y: l.y,
        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - (opt.up || 1.4),
        g: opt.g != null ? opt.g : 0.22, drag: 0.975,
        size: (opt.size || 4) * (0.6 + Math.random() * 0.9),
        color: cols[(Math.random() * cols.length) | 0],
        shape: opt.shape || (Math.random() < 0.3 ? 'spark' : 'circle'),
        glow: opt.glow !== false,
        rot: 0, vr: 0, life: 40 + Math.random() * 30, max: 70, fade: true
      });
    }
  }

  /* 금가루 (위에서 천천히) */
  function gold(x, y, opt) {
    init(); if (!ctx) return;
    opt = opt || {};
    var l = local(x, y);
    for (var i = 0; i < (opt.count || 24); i++) {
      push({
        x: l.x + (Math.random() - 0.5) * (opt.w || 120),
        y: l.y + (Math.random() - 0.5) * 30,
        vx: (Math.random() - 0.5) * 1.6, vy: -Math.random() * 1.8,
        g: 0.045, drag: 0.995,
        size: 2 + Math.random() * 3,
        color: ['#fff3c4', '#ffd257', '#ffe9a0', '#fff'][(Math.random() * 4) | 0],
        shape: Math.random() < 0.35 ? 'rect' : 'circle',
        glow: true, rot: Math.random() * 6, vr: 0.08,
        life: 60 + Math.random() * 50, max: 110, fade: true
      });
    }
  }

  /* 화면 전체 불꽃 (광땡·폭탄·잭팟) */
  function fireworks(opt) {
    init(); if (!ctx) return;
    opt = opt || {};
    var spots = opt.spots || [[W * 0.24, H * 0.34], [W * 0.74, H * 0.3], [W * 0.5, H * 0.55]];
    spots.forEach(function (s, i) {
      setTimeout(function () {
        burst(s[0], s[1], { count: 34, speed: 6.5, colors: opt.colors, size: 4.5, g: 0.13 });
        shock(s[0], s[1], { speed: 11, col: opt.ring || '255,220,120' });
      }, i * 170);
    });
    gold(W / 2, H * 0.3, { count: 40, w: W * 0.9 });
  }

  /* 칩이 팟으로 날아가는 궤적 */
  function chipFly(fromX, fromY, toX, toY, opt) {
    init(); if (!ctx) return;
    opt = opt || {};
    var a = local(fromX, fromY), b = local(toX, toY);
    var n = opt.count || 4;
    for (var i = 0; i < n; i++) {
      var t = i * 3;
      (function (delay) {
        setTimeout(function () {
          var col = opt.color || '#ffd257';
          push({
            x: a.x, y: a.y,
            vx: (b.x - a.x) / 22 + (Math.random() - 0.5), vy: (b.y - a.y) / 22 - 3.6,
            g: 0.42, drag: 0.99,
            size: 5.5, color: col, shape: 'circle', glow: true,
            rot: 0, vr: 0, life: 30, max: 30, fade: false
          });
        }, delay);
      }(t * 26));
    }
    start();
  }

  /* 색종이 */
  function confetti(opt) {
    init(); if (!ctx) return;
    opt = opt || {};
    var cols = opt.colors || ['#ffd257', '#ff6b8a', '#5fe3b0', '#7ea9ff', '#fff3c4'];
    for (var i = 0; i < (opt.count || 90); i++) {
      push({
        x: Math.random() * W, y: -20 - Math.random() * 120,
        vx: (Math.random() - 0.5) * 2.2, vy: 1.4 + Math.random() * 2.4,
        g: 0.02, drag: 0.997,
        size: 5 + Math.random() * 7,
        color: cols[(Math.random() * cols.length) | 0],
        shape: 'rect', glow: false,
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
        life: 150 + Math.random() * 90, max: 240, fade: true
      });
    }
  }

  window.FX = {
    init: init,
    resize: resize,
    shock: shock,
    burst: burst,
    gold: gold,
    fireworks: fireworks,
    chipFly: chipFly,
    confetti: confetti,
    at: function (el) {
      if (!el) return { x: W / 2 + appRect().left, y: H / 2 + appRect().top };
      var r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}());
