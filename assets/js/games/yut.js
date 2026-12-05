/* ============================================================
   TT GAMES · 윷놀이 (AI 1:1)
   도·개·걸·윷·모 확률 + 말판 이동 + 완주 보너스
   ============================================================ */
(function () {
  'use strict';
  var T = window.TT;

  var GOAL = 16;
  var g = null;            // { bet, p, a, turn:'p'|'a', over }
  var busy = false;
  var timers = [];

  function $(id) { return document.getElementById(id); }

  function later(fn, ms) {
    var id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  }
  function clearTimers() {
    timers.forEach(function (id) { clearTimeout(id); clearInterval(id); });
    timers = [];
  }

  /* ------------------------------------------------ 윷 확률 */
  // 윷가락 4개, 앞면(배) 확률 1/2
  // 배 1개=도, 2개=개, 3개=걸, 4개=윷, 0개=모
  function rollYut() {
    var sticks = [0, 0, 0, 0].map(function () { return Math.random() < 0.5; });
    var bae = sticks.filter(Boolean).length;
    var map = {
      0: { name: '모', step: 5 },
      1: { name: '도', step: 1 },
      2: { name: '개', step: 2 },
      3: { name: '걸', step: 3 },
      4: { name: '윷', step: 4 }
    };
    var r = map[bae];
    return { sticks: sticks, name: r.name, step: r.step, extra: r.step >= 4 };
  }

  /* ------------------------------------------------ 화면 */
  function renderBoard() {
    var board = $('yut-board');
    if (!board) return;
    var html = '';
    for (var i = 1; i <= GOAL; i++) {
      var me = g && g.p === i;
      var ai = g && g.a === i;
      html +=
        '<div class="cell' + (i === GOAL ? ' goal' : '') + (me || ai ? ' occupied' : '') + '">' +
          '<span class="cnum">' + (i === GOAL ? '완주' : i) + '</span>' +
          '<span class="tokens">' +
            (me ? '<i class="tok me">나</i>' : '') +
            (ai ? '<i class="tok ai">AI</i>' : '') +
          '</span>' +
        '</div>';
    }
    board.innerHTML = html;
  }

  function posText(v) { return v >= GOAL ? '완주!' : (v === 0 ? '출발' : v + '칸'); }

  function updatePos() {
    var p = $('yut-p-pos'), a = $('yut-a-pos');
    if (p) p.textContent = posText(g ? g.p : 0);
    if (a) a.textContent = posText(g ? g.a : 0);
  }

  function showMsg(msg) {
    var el = $('yut-result');
    if (el) el.innerHTML = msg;
  }

  function setTurn(side) {
    var pill = $('yut-turn');
    var btn = $('yut-play');
    if (pill) {
      pill.classList.remove('ai');
      if (side === 'p') pill.textContent = '내 차례';
      else if (side === 'a') { pill.textContent = 'AI 차례'; pill.classList.add('ai'); }
      else if (side === 'end') pill.textContent = '판 종료';
      else pill.textContent = '대기 중';
    }
    if (btn) {
      var on = side === 'p' && g && !g.over;
      btn.disabled = !on;
      btn.textContent = on ? '윷 던지기' : (side === 'a' ? 'AI가 던지는 중…' : '윷 던지기');
    }
  }

  function lockBet(lock) {
    var b = $('yut-bet');
    if (b) b.classList.toggle('locked', !!lock);
  }

  /* ------------------------------------------------ 윷가락 애니메이션 */
  function animateSticks(res) {
    var els = Array.prototype.slice.call(document.querySelectorAll('#yut-sticks i'));
    T.sfx.roll();
    els.forEach(function (el) { el.classList.add('flip'); el.classList.remove('settle'); });
    return new Promise(function (resolve) {
      var n = 0;
      var iv = setInterval(function () {
        els.forEach(function (el) { el.dataset.side = Math.random() < 0.5 ? 'bae' : 'deung'; });
        if (++n >= 9) {
          clearInterval(iv);
          els.forEach(function (el, i) {
            el.dataset.side = res.sticks[i] ? 'bae' : 'deung';
            el.classList.remove('flip');
            el.classList.add('settle');
          });
          T.sfx.tick();
          setTimeout(function () {
            els.forEach(function (el) { el.classList.remove('settle'); });
            resolve();
          }, 300);
        }
      }, 65);
      timers.push(iv);
    });
  }

  function showRoll(res, who) {
    var extra = res.extra ? ' · 한 번 더!' : '';
    showMsg((who === 'AI' ? 'AI ' : '') + '<b>' + res.name + '</b> · ' + res.step + '칸' + extra);
  }

  /* ------------------------------------------------ 이동 */
  function move(side, step) {
    return new Promise(function (resolve) {
      var left = step;
      function tick() {
        if (!g || g.over || left <= 0 || g[side] >= GOAL) { resolve(); return; }
        g[side] += 1;
        left -= 1;
        renderBoard();
        updatePos();
        T.sfx.tick();
        if (g[side] >= GOAL) { later(resolve, 160); return; }
        later(tick, left > 0 ? 145 : 160);
      }
      tick();
    });
  }

  /* ------------------------------------------------ 진행 */
  function start() {
    if (g && !g.over) { T.toast('지금 판이 진행 중이에요'); return; }
    var bet = T.state.bet;
    if (!T.ensureFunds(bet)) return;

    T.spend(bet);
    g = { bet: bet, p: 0, a: 0, turn: 'p', over: false };
    busy = false;
    lockBet(true);
    var nw = $('yut-new');
    if (nw) { nw.classList.remove('primary'); nw.classList.add('secondary'); }
    renderBoard();
    updatePos();
    setTurn('p');
    showMsg('내 차례 · 윷을 던져 보세요');
    T.sfx.coin();
  }

  function endGame(winner) {
    if (!g || g.over) return;
    g.over = true;
    busy = false;
    var win = winner === 'p';
    var payout = win ? g.bet * 2 : 0;
    if (payout) T.credit(payout);
    T.record({
      game: '윷놀이', bet: g.bet, payout: payout,
      detail: (win ? '내가 완주' : 'AI 완주') + ' · ' + g.p + ':' + g.a
    });
    lockBet(false);
    var nwb = $('yut-new');
    if (nwb) { nwb.classList.add('primary'); nwb.classList.remove('secondary'); }
    setTurn('end');
    showMsg(win ? '완주! 🎉 판돈을 가져갑니다' : 'AI가 먼저 완주했어요');
    T.haptic(win ? 'success' : 'error');
    T.showResult({
      win: win,
      amount: payout - g.bet,
      title: win ? '완주 승리!' : '아쉬워요',
      detail: '말 위치 · 나 ' + g.p + '칸 / AI ' + g.a + '칸',
      replay: start
    });
  }

  function playerRoll() {
    if (!g || g.over || busy || g.turn !== 'p') return;
    busy = true;
    setTurn(null);
    var res = rollYut();

    animateSticks(res).then(function () {
      showRoll(res, '나');
      return move('p', res.step);
    }).then(function () {
      if (!g || g.over) { busy = false; return; }
      if (g.p >= GOAL) { endGame('p'); return; }
      if (res.extra) {
        busy = false;
        setTurn('p');
        showMsg('<b>' + res.name + '</b>! 한 번 더 던지세요');
      } else {
        g.turn = 'a';
        busy = false;
        setTurn('a');
        later(aiTurn, 850);
      }
    });
  }

  function aiTurn() {
    if (!g || g.over) return;
    busy = true;
    var res = rollYut();

    animateSticks(res).then(function () {
      showRoll(res, 'AI');
      return move('a', res.step);
    }).then(function () {
      if (!g || g.over) { busy = false; return; }
      if (g.a >= GOAL) { endGame('a'); return; }
      if (res.extra) {
        showMsg('AI <b>' + res.name + '</b>! 한 번 더');
        later(aiTurn, 750);
      } else {
        g.turn = 'p';
        busy = false;
        setTurn('p');
        showMsg('내 차례예요');
      }
    });
  }

  /* ------------------------------------------------ 나가기: 판돈 반환 */
  function leave() {
    clearTimers();
    if (g && !g.over) {
      T.credit(g.bet);
      T.toast('진행 중이던 판을 정리하고 판돈을 돌려받았어요');
      g = null;
      busy = false;
      lockBet(false);
      var nwl = $('yut-new');
      if (nwl) { nwl.classList.add('primary'); nwl.classList.remove('secondary'); }
      renderBoard();
      updatePos();
      setTurn('idle');
      showMsg('새 판을 시작해 보세요');
    }
  }

  /* ------------------------------------------------ 이벤트 */
  document.addEventListener('DOMContentLoaded', function () {
    var nw = $('yut-new');
    var pl = $('yut-play');
    if (nw) nw.addEventListener('click', start);
    if (pl) pl.addEventListener('click', playerRoll);

    renderBoard();
    updatePos();
    setTurn('idle');
  });

  T.registerView('yut', {
    enter: function () {
      renderBoard();
      updatePos();
      setTurn(g && !g.over ? g.turn : 'idle');
    },
    leave: leave
  });
}());
