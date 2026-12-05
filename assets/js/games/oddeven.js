/* ============================================================
   TT GAMES · 홀짝 (주사위 2개)
   ============================================================ */
(function () {
  'use strict';
  var T = window.TT;

  var pick = null;
  var busy = false;
  var stats = { odd: 0, even: 0, win: 0, lose: 0 };

  function el(id) { return document.getElementById(id); }

  function setPick(v) {
    pick = v;
    T.sfx.click(); T.haptic('light');
    document.querySelectorAll('#oe-picks .pick').forEach(function (b) {
      b.classList.toggle('active', b.dataset.pick === pick);
    });
    var note = el('oe-result');
    if (note && !busy) note.innerHTML = '<b>' + (pick === 'odd' ? '홀' : '짝') + '</b>에 배팅하고 주사위를 굴려보세요';
  }

  function renderStats() {
    var s = el('oe-stats');
    if (!s) return;
    s.innerHTML =
      '<span>홀 <b>' + stats.odd + '</b></span>' +
      '<span>짝 <b>' + stats.even + '</b></span>' +
      '<span>승 <b>' + stats.win + '</b></span>' +
      '<span>패 <b>' + stats.lose + '</b></span>';
  }

  function setBusy(v) {
    busy = v;
    var btn = el('oe-play');
    if (btn) {
      btn.disabled = v;
      btn.textContent = v ? '주사위 굴리는 중…' : '주사위 굴리기';
    }
  }

  function shuffleFaces() {
    var d1 = el('oe-die1'), d2 = el('oe-die2');
    d1.dataset.face = String(1 + T.rand(6));
    d2.dataset.face = String(1 + T.rand(6));
    el('oe-sum').innerHTML = '합 <b>' + (Number(d1.dataset.face) + Number(d2.dataset.face)) + '</b>';
  }

  function rollAnimation() {
    return new Promise(function (resolve) {
      var d1 = el('oe-die1'), d2 = el('oe-die2');
      var sumEl = el('oe-sum');
      d1.classList.remove('settle');
      d2.classList.remove('settle');
      d1.classList.add('rolling');
      d2.classList.add('rolling');
      T.sfx.roll();

      var t0 = performance.now();
      var iv = setInterval(function () {
        var a = 1 + T.rand(6), b = 1 + T.rand(6);
        d1.dataset.face = String(a);
        d2.dataset.face = String(b);
        sumEl.innerHTML = '합 <b>' + (a + b) + '</b>';
        if (performance.now() - t0 > 950) {
          clearInterval(iv);
          var fa = 1 + T.rand(6), fb = 1 + T.rand(6);
          d1.dataset.face = String(fa);
          d2.dataset.face = String(fb);
          d1.classList.remove('rolling');
          d2.classList.remove('rolling');
          d1.classList.add('settle');
          d2.classList.add('settle');
          sumEl.innerHTML = '합 <b>' + (fa + fb) + '</b>';
          T.sfx.tick();
          setTimeout(function () { resolve({ a: fa, b: fb }); }, 300);
        }
      }, 65);
    });
  }

  function play() {
    if (busy) return;
    if (!pick) { T.toast('홀 또는 짝을 먼저 선택하세요'); return; }
    var bet = T.state.bet;
    if (!T.ensureFunds(bet)) return;

    setBusy(true);
    T.spend(bet);

    rollAnimation().then(function (r) {
      var sum = r.a + r.b;
      var isOdd = sum % 2 === 1;
      var win = (pick === 'odd') === isOdd;
      var payout = win ? bet * 2 : 0;

      if (payout) T.credit(payout);
      stats[isOdd ? 'odd' : 'even']++;
      stats[win ? 'win' : 'lose']++;
      renderStats();

      var label = isOdd ? '홀' : '짝';
      var note = el('oe-result');
      if (note) {
        note.innerHTML = '주사위 <b>' + r.a + '</b> · <b>' + r.b + '</b> → 합 <b>' + sum + '</b> (' + label + ') ' +
          (win ? '<b>적중!</b>' : '빗나감');
      }
      T.record({
        game: '홀짝', bet: bet, payout: payout,
        detail: '합 ' + sum + ' ' + label + ' · ' + (pick === 'odd' ? '홀' : '짝') + ' 선택'
      });

      setBusy(false);
      if (win) T.haptic('success'); else T.haptic('error');
      T.showResult({
        win: win,
        amount: payout - bet,
        detail: '주사위 ' + r.a + ' · ' + r.b + ' = 합 ' + sum + ' (' + label + ')',
        replay: play
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var picks = document.getElementById('oe-picks');
    if (picks) {
      picks.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-pick]');
        if (b && !busy) setPick(b.dataset.pick);
      });
    }
    var btn = document.getElementById('oe-play');
    if (btn) btn.addEventListener('click', play);
    renderStats();
    shuffleFaces();
  });

  T.registerView('oddeven', {
    enter: function () { renderStats(); }
  });
}());
