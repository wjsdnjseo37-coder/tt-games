/* ============================================================
   TT GAMES · 룰렛 (Canvas 원판)
   8칸 / 12칸 · 회전 애니메이션 + 배당 정산
   ============================================================ */
(function () {
  'use strict';
  var T = window.TT;

  // 칸별 배당표 (환수율 8칸 94% / 12칸 96%) — 꽝과 배당이 번갈아 나오도록 배치
  var TABLES = {
    8: [0, 1, 0, 2, 0.5, 0, 1, 3],
    12: [0, 1, 0.5, 2, 0, 1, 0.5, 3, 0, 1, 0.5, 2]
  };
  var STYLE = {
    0: { fill: '#243a56', text: '#8ea4c2', label: '꽝' },
    0.5: { fill: '#35597f', text: '#cfe2ff', label: '×0.5' },
    1: { fill: '#2563d8', text: '#ffffff', label: '×1' },
    2: { fill: '#0f8f7c', text: '#eafff9', label: '×2' },
    3: { fill: '#c28b1f', text: '#fff7e0', label: '×3' }
  };

  var seg = 8;
  var rot = 0;
  var spinning = false;
  var canvas = null, ctx = null, SZ = 320, dpr = 1;
  var rafId = 0;

  function $(id) { return document.getElementById(id); }
  function table() { return TABLES[seg]; }

  function resize() {
    canvas = $('rl-canvas');
    if (!canvas) return;
    var w = Math.min(260, Math.max(230, canvas.parentElement.clientWidth - 10));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    SZ = w;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(w * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = w + 'px';
    ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  function draw() {
    if (!ctx) return;
    var n = seg, t = table();
    var cx = SZ / 2, cy = SZ / 2, R = SZ / 2 - 6;
    var step = Math.PI * 2 / n;

    ctx.clearRect(0, 0, SZ, SZ);

    // 바깥 링
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R + 2, 0, Math.PI * 2);
    ctx.fillStyle = '#0b1728';
    ctx.fill();
    ctx.restore();

    for (var i = 0; i < n; i++) {
      var a0 = -Math.PI / 2 + i * step + rot;
      var a1 = a0 + step;
      var st = STYLE[t[i]] || STYLE[1];

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R, a0, a1);
      ctx.closePath();
      ctx.fillStyle = st.fill;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(7,13,24,.75)';
      ctx.stroke();

      // 라벨 (왼쪽 반원에서는 글자가 뒤집히지 않도록 180° 회전)
      ctx.save();
      ctx.translate(cx, cy);
      var mid = a0 + step / 2;
      ctx.rotate(mid);
      var norm = mid % (Math.PI * 2);
      if (norm > Math.PI) norm -= Math.PI * 2;
      if (norm < -Math.PI) norm += Math.PI * 2;
      ctx.textBaseline = 'middle';
      ctx.fillStyle = st.text;
      ctx.font = '800 ' + (n === 8 ? 15 : 12) + 'px -apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif';
      if (Math.abs(norm) > Math.PI / 2) {
        ctx.rotate(Math.PI);
        ctx.textAlign = 'left';
        ctx.fillText(st.label, -(R - 14), 0);
      } else {
        ctx.textAlign = 'right';
        ctx.fillText(st.label, R - 14, 0);
      }
      ctx.restore();
    }

    // 테두리
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(140,190,255,.35)';
    ctx.stroke();

    // 안쪽 링
    ctx.beginPath();
    ctx.arc(cx, cy, 30, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(7,13,24,.92)';
    ctx.fill();
  }

  function renderLegend() {
    var box = $('rl-legend');
    if (!box) return;
    var t = table();
    var counts = {};
    t.forEach(function (v) { counts[v] = (counts[v] || 0) + 1; });
    var order = [0, 0.5, 1, 2, 3];
    var sum = t.reduce(function (a, b) { return a + b; }, 0);
    var html = order.filter(function (v) { return counts[v]; }).map(function (v) {
      return '<span>' + STYLE[v].label + ' ×' + counts[v] + '</span>';
    }).join('');
    html += '<span>환수율 약 ' + Math.round(sum / t.length * 100) + '%</span>';
    box.innerHTML = html;
  }

  function setSeg(v) {
    if (spinning) return;
    seg = v;
    rot = 0;
    document.querySelectorAll('#rl-modes button').forEach(function (b) {
      b.classList.toggle('active', Number(b.dataset.seg) === seg);
    });
    resize();
    renderLegend();
    var note = $('rl-result');
    if (note) note.textContent = seg + '칸 원판 · 배팅하고 돌려보세요';
    T.sfx.click();
  }

  function setBtn(v) {
    var b = $('rl-play');
    if (!b) return;
    b.disabled = v;
    b.textContent = v ? '룰렛 도는 중…' : '룰렛 돌리기';
  }

  function spin() {
    if (spinning) return;
    var bet = T.state.bet;
    if (!T.ensureFunds(bet)) return;

    spinning = true;
    setBtn(true);
    T.spend(bet);
    T.haptic('light');

    var n = seg, t = table();
    var idx = T.rand(n);
    var mult = t[idx];
    var step = Math.PI * 2 / n;
    var jitter = (Math.random() * 0.6 - 0.3) * step;
    var base = -(idx * step + step / 2) + jitter;
    var turns = Math.ceil((rot + Math.PI * 2 * 5 - base) / (Math.PI * 2));
    var target = base + turns * Math.PI * 2;
    var from = rot;
    var dur = 3900;
    var t0 = performance.now();
    var lastTick = 0;

    cancelAnimationFrame(rafId);

    function frame(now) {
      var p = Math.min(1, (now - t0) / dur);
      var e = 1 - Math.pow(1 - p, 4);   // easeOutQuart
      rot = from + (target - from) * e;
      draw();

      if (now - lastTick > 110 - p * 80) {
        lastTick = now;
        if (p < 0.98) T.sfx.tick();
      }

      if (p < 1) {
        rafId = requestAnimationFrame(frame);
      } else {
        rot = target;
        draw();
        settle(bet, mult, idx);
      }
    }
    rafId = requestAnimationFrame(frame);
  }

  function settle(bet, mult, idx) {
    var payout = Math.round(bet * mult);
    var win = payout > bet;
    var tone = (payout === bet) ? 'even' : '';
    if (payout) T.credit(payout);

    var label = STYLE[mult].label;
    var detail = '멈춘 칸 · ' + (mult === 0 ? '꽝' : label + ' 배당');

    var note = $('rl-result');
    if (note) note.innerHTML = '<b>' + label + '</b> 칸에 멈췄어요' + (mult === 0 ? ' · 아쉬워요' : '');

    T.record({ game: '룰렛', bet: bet, payout: payout, detail: seg + '칸 · ' + label + ' 칸' });

    spinning = false;
    setBtn(false);
    if (win) T.haptic('success'); else T.haptic(mult === 0 ? 'error' : 'light');

    T.showResult({
      win: win,
      tone: tone,
      amount: payout - bet,
      title: mult === 0 ? '꽝이에요' : (win ? '배당 적중!' : (payout === bet ? '본전이에요' : '아쉬워요')),
      detail: detail + ' · 배팅 ' + T.fmt(bet) + ' P',
      replay: spin
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var modes = $('rl-modes');
    if (modes) {
      modes.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-seg]');
        if (b) setSeg(Number(b.dataset.seg));
      });
    }
    var btn = $('rl-play');
    if (btn) btn.addEventListener('click', spin);

    renderLegend();

    window.addEventListener('resize', function () {
      var v = document.querySelector('[data-view="roulette"]');
      if (v && v.classList.contains('is-active') && !spinning) resize();
    });
  });

  T.registerView('roulette', {
    enter: function () {
      requestAnimationFrame(function () { resize(); renderLegend(); });
    }
  });
}());
