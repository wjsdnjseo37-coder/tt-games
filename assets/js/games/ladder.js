/* ============================================================
   TT GAMES · 사다리 (Canvas)
   좌/우 · 3줄 · 4줄 · 홀/짝
   ============================================================ */
(function () {
  'use strict';
  var T = window.TT;

  var MODES = {
    lr: { lanes: 2, prizes: ['×2', '꽝'], kind: 'lane', rows: 8 },
    l3: { lanes: 3, prizes: ['×2', '×1', '꽝'], kind: 'lane', rows: 9 },
    l4: { lanes: 4, prizes: ['×2', '×1.5', '×0.5', '꽝'], kind: 'lane', rows: 10 },
    oe: { lanes: 4, prizes: null, kind: 'parity', rows: 9 }
  };
  var MULT = { '×2': 2, '×1.5': 1.5, '×1': 1, '×0.5': 0.5, '꽝': 0 };
  var PRIZE_COLOR = {
    '×2': '#ffd166', '×1.5': '#5ff0c4', '×1': '#7db6ff',
    '×0.5': '#9fb2cc', '꽝': '#5b7292'
  };

  var canvas = null, ctx = null;
  var W = 0, H = 360;
  var mode = 'lr', target = 0, parity = '홀';
  var rungs = [], prizes = [], revealed = false;
  var pathPts = null, progress = 1;
  var busy = false;
  var rafId = 0;

  var PAD_X = 24, PAD_TOP = 54, PAD_BOTTOM = 76;

  function $(id) { return document.getElementById(id); }
  function cfg() { return MODES[mode]; }
  function lanes() { return cfg().lanes; }

  /* ---------------------------------------------------- 판 만들기 */
  function makeRungs(n, rows) {
    var out = [];
    for (var r = 0; r < rows; r++) {
      var set = [];
      var c = 0;
      while (c < n - 1) {
        if (Math.random() < 0.55) { set.push(c); c += 2; } else { c += 1; }
      }
      out.push(set);
    }
    // 너무 비어 보이지 않게 최소 3개의 발판을 보장
    var total = out.reduce(function (a, s) { return a + s.length; }, 0);
    if (total < 3) return makeRungs(n, rows);
    return out;
  }

  function newBoard() {
    var c = cfg();
    rungs = makeRungs(c.lanes, c.rows);
    prizes = c.prizes ? T.shuffle(c.prizes.slice()) : null;
    revealed = false;
    pathPts = null;
    progress = 1;
  }

  function pathFor(start) {
    var pts = [{ x: start, y: 0 }];
    var cur = start;
    for (var r = 0; r < rungs.length; r++) {
      if (rungs[r].indexOf(cur) >= 0) {
        pts.push({ x: cur, y: r + 0.5 }, { x: cur + 1, y: r + 0.5 });
        cur += 1;
      } else if (cur > 0 && rungs[r].indexOf(cur - 1) >= 0) {
        pts.push({ x: cur, y: r + 0.5 }, { x: cur - 1, y: r + 0.5 });
        cur -= 1;
      }
    }
    pts.push({ x: cur, y: rungs.length });
    return { pts: pts, end: cur };
  }

  /* ---------------------------------------------------- 좌표 */
  function xOf(lane) {
    var n = lanes();
    if (n === 1) return W / 2;
    return PAD_X + (W - PAD_X * 2) * (lane / (n - 1));
  }
  function yOf(row) {
    return PAD_TOP + (H - PAD_TOP - PAD_BOTTOM) * (row / rungs.length);
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  /* ---------------------------------------------------- 그리기 */
  function draw() {
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);

    var n = lanes();
    var y0 = yOf(0), y1 = yOf(rungs.length);
    var chipW = Math.min(78, (W - PAD_X * 2) / n - 8);

    /* 세로줄 */
    for (var i = 0; i < n; i++) {
      var x = xOf(i);
      var active = (cfg().kind === 'lane' && i === target);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineWidth = active ? 6 : 4;
      ctx.strokeStyle = active ? 'rgba(92,195,255,.9)' : 'rgba(70,110,166,.55)';
      if (active) { ctx.shadowColor = 'rgba(42,171,238,.8)'; ctx.shadowBlur = 12; }
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.lineTo(x, y1);
      ctx.stroke();
      ctx.restore();
    }

    /* 가로줄 */
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(96,140,200,.55)';
    for (var r = 0; r < rungs.length; r++) {
      var y = yOf(r + 0.5);
      for (var k = 0; k < rungs[r].length; k++) {
        var c0 = rungs[r][k];
        ctx.beginPath();
        ctx.moveTo(xOf(c0), y);
        ctx.lineTo(xOf(c0 + 1), y);
        ctx.stroke();
      }
    }
    ctx.restore();

    /* 윗줄 번호 */
    for (var j = 0; j < n; j++) {
      var cx = xOf(j), cy = 22;
      var on = (cfg().kind === 'lane' && j === target);
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0, Math.PI * 2);
      ctx.fillStyle = on ? '#3d7bff' : 'rgba(255,255,255,.07)';
      if (on) { ctx.shadowColor = 'rgba(61,123,255,.9)'; ctx.shadowBlur = 16; }
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = on ? '#fff' : '#8ea4c2';
      ctx.font = '700 11px -apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(j + 1), cx, cy + 0.5);
    }

    /* 아랫줄 결과 */
    for (var q = 0; q < n; q++) {
      var bx = xOf(q);
      var label, color;
      if (cfg().kind === 'parity') {
        label = ((q + 1) % 2 === 1) ? '홀' : '짝';
        color = label === '홀' ? '#ffd166' : '#7db6ff';
      } else {
        label = revealed ? prizes[q] : '?';
        color = revealed ? (PRIZE_COLOR[prizes[q]] || '#cfe2ff') : '#5b7292';
      }
      var reached = (pathPts && progress >= 1 && lastEnd === q);
      var by = H - PAD_BOTTOM + 18;
      var bh = 40;
      ctx.save();
      roundRect(ctx, bx - chipW / 2, by, chipW, bh, 11);
      ctx.fillStyle = reached ? 'rgba(42,171,238,.22)' : 'rgba(255,255,255,.045)';
      ctx.fill();
      ctx.lineWidth = reached ? 1.6 : 1;
      ctx.strokeStyle = reached ? 'rgba(92,195,255,.95)' : 'rgba(80,120,180,.35)';
      if (reached) { ctx.shadowColor = 'rgba(42,171,238,.75)'; ctx.shadowBlur = 14; }
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = color;
      ctx.font = '800 14px -apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, bx, by + bh / 2 + 0.5);
    }

    /* 지나온 길 */
    if (pathPts && progress > 0) drawPath();
  }

  var lastEnd = -1;

  function drawPath() {
    var px = pathPts.map(function (p) { return [xOf(p.x), yOf(p.y)]; });
    var total = 0, segs = [];
    for (var i = 1; i < px.length; i++) {
      var dx = px[i][0] - px[i - 1][0], dy = px[i][1] - px[i - 1][1];
      var d = Math.sqrt(dx * dx + dy * dy);
      segs.push({ a: px[i - 1], b: px[i], d: d });
      total += d;
    }
    var remain = total * progress;
    var cur = px[0];

    ctx.save();
    ctx.strokeStyle = '#5cc3ff';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(42,171,238,.95)';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(px[0][0], px[0][1]);
    for (var k = 0; k < segs.length; k++) {
      var s = segs[k];
      if (remain >= s.d) {
        ctx.lineTo(s.b[0], s.b[1]);
        remain -= s.d;
        cur = s.b;
      } else {
        var t = s.d ? remain / s.d : 0;
        var x = s.a[0] + (s.b[0] - s.a[0]) * t;
        var y = s.a[1] + (s.b[1] - s.a[1]) * t;
        ctx.lineTo(x, y);
        cur = [x, y];
        break;
      }
    }
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cur[0], cur[1], 7, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#2aabee';
    ctx.shadowBlur = 20;
    ctx.fill();
    ctx.restore();
  }

  /* ---------------------------------------------------- 크기 */
  function resize() {
    canvas = $('lad-canvas');
    if (!canvas) return;
    var panel = canvas.parentElement;
    var w = Math.max(240, panel.clientWidth - 12);
    var h = 360;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = w; H = h;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  /* ---------------------------------------------------- 대상 선택 UI */
  function renderTargets() {
    var wrap = $('lad-targets');
    if (!wrap) return;
    var c = cfg();
    var html = '';
    if (c.kind === 'parity') {
      html =
        '<button class="pick ' + (parity === '홀' ? 'active' : '') + '" data-parity="홀" type="button"><b>홀</b><small>×2</small></button>' +
        '<button class="pick ' + (parity === '짝' ? 'active' : '') + '" data-parity="짝" type="button"><b>짝</b><small>×2</small></button>';
      wrap.style.gridTemplateColumns = 'repeat(2,1fr)';
      wrap.style.gridAutoFlow = 'row';
    } else {
      for (var i = 0; i < c.lanes; i++) {
        var name = mode === 'lr' ? (i === 0 ? '좌' : '우') : String(i + 1);
        var sub = mode === 'lr' ? '줄' : '번 줄';
        html += '<button class="pick ' + (target === i ? 'active' : '') + '" data-lane="' + i + '" type="button"><b>' + name + '</b><small>' + sub + '</small></button>';
      }
      wrap.style.gridTemplateColumns = 'repeat(' + c.lanes + ',1fr)';
      wrap.style.gridAutoFlow = 'row';
    }
    wrap.innerHTML = html;
  }

  function setMode(m) {
    if (busy || !MODES[m]) return;
    mode = m;
    target = 0;
    parity = '홀';
    document.querySelectorAll('#lad-modes button').forEach(function (b) {
      b.classList.toggle('active', b.dataset.mode === mode);
    });
    newBoard();
    renderTargets();
    draw();
    var note = $('lad-result');
    if (note) note.textContent = '줄을 선택하고 시작하세요';
    T.sfx.click();
  }

  /* ---------------------------------------------------- 진행 */
  function easeInOut(p) {
    return p < 0.5 ? 2 * p * p : -1 + (4 - 2 * p) * p;
  }

  function animate(done) {
    var dur = 1500;
    var t0 = performance.now();
    cancelAnimationFrame(rafId);
    function step(now) {
      var p = Math.min(1, (now - t0) / dur);
      progress = easeInOut(p);
      draw();
      if (p < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        progress = 1;
        draw();
        done();
      }
    }
    rafId = requestAnimationFrame(step);
  }

  function setBtn(v) {
    var b = $('lad-play');
    if (!b) return;
    b.disabled = v;
    b.textContent = v ? '사다리 타는 중…' : '사다리 타기';
  }

  function play() {
    if (busy) return;
    var bet = T.state.bet;
    if (!T.ensureFunds(bet)) return;

    busy = true;
    setBtn(true);
    T.spend(bet);
    T.haptic('light');

    newBoard();
    renderTargets();
    draw();

    var startLane = cfg().kind === 'parity' ? T.rand(lanes()) : target;
    var p = pathFor(startLane);
    pathPts = p.pts;
    progress = 0;
    lastEnd = p.end;
    T.sfx.roll();

    animate(function () {
      revealed = true;
      draw();

      var end = p.end;
      var win, payout, detail, tone = '';

      if (cfg().kind === 'parity') {
        var par = ((end + 1) % 2 === 1) ? '홀' : '짝';
        win = par === parity;
        payout = win ? bet * 2 : 0;
        detail = '도착 ' + (end + 1) + '번 줄 → ' + par + (win ? ' 적중!' : ' 빗나감');
        if (!win) tone = 'lose';
      } else {
        var label = prizes[end];
        var m = MULT[label] != null ? MULT[label] : 1;
        payout = bet * m;
        win = payout > bet;
        if (payout === bet) tone = 'even';
        detail = '도착 ' + (end + 1) + '번 줄 → ' + label + (payout === bet ? ' (본전)' : '');
      }

      if (payout) T.credit(payout);
      T.record({
        game: '사다리', bet: bet, payout: payout,
        detail: detail.replace('번 줄', '번') + ' · ' + (cfg().kind === 'parity' ? parity : (mode === 'lr' ? (target === 0 ? '좌' : '우') : (target + 1) + '번')) + ' 선택'
      });

      var note = $('lad-result');
      if (note) note.innerHTML = detail;

      busy = false;
      setBtn(false);
      if (win) T.haptic('success'); else T.haptic('error');
      T.showResult({
        win: win,
        tone: tone,
        amount: payout - bet,
        detail: detail,
        replay: play
      });
    });
  }

  /* ---------------------------------------------------- 이벤트 */
  document.addEventListener('DOMContentLoaded', function () {
    var modes = document.getElementById('lad-modes');
    if (modes) {
      modes.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-mode]');
        if (b) setMode(b.dataset.mode);
      });
    }
    var targets = document.getElementById('lad-targets');
    if (targets) {
      targets.addEventListener('click', function (ev) {
        if (busy) return;
        var lane = ev.target.closest('[data-lane]');
        var par = ev.target.closest('[data-parity]');
        if (lane) { target = Number(lane.dataset.lane); renderTargets(); draw(); T.sfx.click(); }
        if (par) { parity = par.dataset.parity; renderTargets(); T.sfx.click(); }
      });
    }
    var playBtn = document.getElementById('lad-play');
    if (playBtn) playBtn.addEventListener('click', play);

    window.addEventListener('resize', function () {
      var v = document.querySelector('[data-view="ladder"]');
      if (v && v.classList.contains('is-active')) resize();
    });
  });

  T.registerView('ladder', {
    enter: function () {
      newBoard();
      renderTargets();
      requestAnimationFrame(function () { resize(); });
    }
  });
}());
