/* ============================================================
   TT GAMES · games/matgo.js — 뉴맞고 (1:1 AI 고스톱)
   10장씩 나눠 바닥 8장 · 패 먹기/뒤집기 · 광/열끗/띠/피 점수 · 고/스톱
   ============================================================ */
(function () {
  'use strict';
  var T = window.TT;
  var H = window.HWATU;
  var G = null;

  var game = {
    id: 'matgo',
    name: '뉴맞고',
    short: '맞고',
    sub: 'GO-STOP 1:1',
    tagline: '화투 열 장으로 겨루는 고스톱',
    badge: '추천',
    tint: '#4fbf8f',
    minStake: 1000,
    rule: '나와 AI가 10장씩, 바닥에 8장 · 같은 월 패를 먹고 뒤집기로 한 장 더 · 7점 이상이면 고 또는 스톱',
    art: function () {
      var H = window.HWATU;
      return '<div class="chan-fan">' +
        '<span class="hw-mini">' + H.svg({ m: 1, type: 'gwang' }) + '</span>' +
        '<span class="hw-mini">' + H.svg({ m: 2, type: 'tti', tti: 'hong' }) + '</span>' +
        '<span class="hw-mini">' + H.svg({ m: 9, type: 'tti', tti: 'cheong' }) + '</span>' +
        '</div>';
    },

    mount: mount,
    unmount: unmount
  };

  function mount(host, ctx) {
    G = {
      host: host, ctx: ctx, dead: false, busy: false,
      stake: T.state.stakes[game.id] || 5000,
      meHand: [], aiHand: [], floor: [], deck: [],
      meCap: [], aiCap: [], turn: 'me', go: 0, goChecked: 0,
      over: true, canPick: false, handResolve: null
    };
    host.innerHTML =
      '<div class="tbl matgo">' +
        '<div class="mg-top">' +
          '<div class="mg-side">' +
            '<span class="ava ai">🤖</span>' +
            '<div class="seat-id"><b>한강</b><small>AI · <b id="mg-aicount">10</b>장</small></div>' +
          '</div>' +
          '<div class="mg-aiscore" id="mg-aiscore"><span>AI</span><b>0</b><i>점</i></div>' +
        '</div>' +
        '<div class="mg-aihand" id="mg-aihand"></div>' +
        '<div class="mg-mid">' +
          '<div class="mg-mat"></div>' +
          '<div class="roundtag" id="mg-turn">테이블 입장</div>' +
          '<div class="mg-floor" id="mg-floor"></div>' +
          '<div class="mg-deck"><i></i><b id="mg-deck">20</b><span>장</span></div>' +
        '</div>' +
        '<div class="mg-caprow">' +
          '<div class="mg-cap me" id="mg-mycap"></div>' +
          '<div class="mg-cap ai" id="mg-aicap"></div>' +
        '</div>' +
        '<div class="mg-hand" id="mg-hand"></div>' +
        '<div class="mg-myrow">' +
          '<div class="mg-myscore" id="mg-myscore"><span>나</span><b>0</b><i>점</i></div>' +
          '<div class="mg-caption" id="mg-caption">패를 골라 주세요</div>' +
        '</div>' +
        '<div class="actionbar" id="mg-act"></div>' +
      '</div>';
    G.root = host.querySelector('.tbl');
    idle();
  }

  function unmount() { if (G) G.dead = true; G = null; }
  function $(s) { return G.root.querySelector(s); }

  /* ---------------------------------------------------------- 대기 */
  function idle() {
    G.busy = false; G.ctx.setBusy(false); G.over = true; G.canPick = false;
    $('#mg-turn').textContent = '테이블 입장';
    $('#mg-floor').innerHTML = '';
    $('#mg-hand').innerHTML = '';
    $('#mg-aihand').innerHTML = '';
    $('#mg-mycap').innerHTML = '';
    $('#mg-aicap').innerHTML = '';
    $('#mg-myscore').innerHTML = '<span>나</span><b>0</b><i>점</i>';
    $('#mg-aiscore').innerHTML = '<span>AI</span><b>0</b><i>점</i>';
    $('#mg-deck').textContent = '20';
    $('#mg-caption').textContent = '패를 골라 주세요';
    var bar = $('#mg-act');
    bar.innerHTML = '';
    bar.className = 'actionbar idle';
    bar.appendChild(T.stakePicker({
      label: '판돈', hint: '이 포인트로 한 판 (보유 ' + T.fmt(T.state.points) + 'P)',
      value: G.stake, min: 1000, step: 1000,
      max: Math.max(1000, Math.min(100000, T.state.points)),
      chips: [1, 5, 10, 20],
      onChange: function (v) { G.stake = v; T.updateStake(game.id, v); }
    }));
    bar.appendChild(T.mkBtn('판 시작', 'primary big', start, { sub: '10장 고스톱' }));
    bar.appendChild(T.el('p', 'tbl-note', '7점 이상에서 고/스톱 · 고 1회마다 정산 2배'));
  }

  /* ---------------------------------------------------------- 시작 */
  async function start() {
    var stake = G.stake;
    if (!T.ensureFunds(stake)) return;
    if (!T.spend(stake)) return;

    G.busy = true; G.ctx.setBusy(true); G.over = false;
    G.go = 0; G.goChecked = 0; G.aiGoChecked = 0;
    G.meCap = []; G.aiCap = [];
    $('#mg-mycap').innerHTML = '';
    $('#mg-aicap').innerHTML = '';
    $('#mg-floor').innerHTML = '';
    $('#mg-hand').innerHTML = '';
    $('#mg-aihand').innerHTML = '';
    $('#mg-turn').textContent = '패 나누는 중';
    var mbar = $('#mg-act');
    mbar.className = 'actionbar';
    mbar.innerHTML = '<div class="wait-note">패를 나눕니다…</div>';

    var deck = T.shuffle(H.deck());
    G.meHand = deck.splice(0, 10);
    G.aiHand = deck.splice(0, 10);
    G.floor = deck.splice(0, 8);
    G.deck = deck;
    G.turn = 'me';

    renderFloor();
    renderHands();
    paintScore();
    T.sfx.shuffle();
    await T.sleep(300); if (G.dead) return;
    for (var i = 0; i < 8; i++) { T.sfx.deal(i % 4); await T.sleep(60); if (G.dead) return; }
    await T.sleep(320); if (G.dead) return;

    loop();
  }

  /* ---------------------------------------------------------- 진행 */
  async function loop() {
    while (!G.over && !G.dead) {
      if (G.turn === 'me') await myTurn();
      else await aiTurn();
      if (G.over || G.dead) return;
      G.turn = G.turn === 'me' ? 'ai' : 'me';
      await T.sleep(240);
      if (G.deck.length === 0 && G.meHand.length === 0) { endGame(null, '패가 모두 떨어졌습니다'); return; }
    }
  }

  function myTurn() {
    return new Promise(function (resolve) {
      $('#mg-turn').textContent = '내 차례';
      $('#mg-caption').textContent = '낼 패를 고르세요';
      var bar = $('#mg-act');
      bar.className = 'actionbar';
      bar.innerHTML = '<div class="wait-note">바닥의 같은 월 패를 노려보세요</div>';
      G.canPick = true;
      G.handResolve = function (card) {
        if (!G.canPick) return;
        G.canPick = false;
        G.handResolve = null;
        $('#mg-caption').textContent = '';
        resolve(card);
      };
      renderHands();
      if (!G.meHand.length) {
        G.canPick = false;
        resolve(null);
      }
    }).then(async function (card) {
      if (!card || G.dead) return;
      await playCard('me', card);
      if (G.dead || G.over) return;
      await afterTurn('me');
    });
  }

  async function aiTurn() {
    $('#mg-turn').textContent = 'AI 차례';
    $('#mg-caption').textContent = '';
    var bar = $('#mg-act');
    bar.className = 'actionbar';
    bar.innerHTML = '<div class="wait-note">AI가 패를 고르는 중…</div>';
    renderHands();
    await T.sleep(700 + T.rand(400));
    if (G.dead || G.over) return;
    var card = aiChoose();
    if (!card) return;
    await playCard('ai', card);
    if (G.dead || G.over) return;
    await afterTurn('ai');
  }

  function aiChoose() {
    var best = null, bestVal = -999;
    G.aiHand.forEach(function (c) {
      var matches = G.floor.filter(function (f) { return f.m === c.m; });
      var v;
      if (matches.length) {
        v = 12 + cardValue(c) * 2 + matches.reduce(function (s, m) { return s + cardValue(m) * 2; }, 0);
      } else {
        v = -cardValue(c) * 3;
      }
      v += Math.random() * 0.8;
      if (v > bestVal) { bestVal = v; best = c; }
    });
    return best;
  }

  function cardValue(c) {
    if (c.type === 'gwang') return 5;
    if (c.type === 'yeol') return 3;
    if (c.type === 'tti') return 2;
    if (c.type === 'ssangpi') return 1.6;
    return 1;
  }

  function removeFrom(arr, card) {
    var i = arr.indexOf(card);
    if (i >= 0) arr.splice(i, 1);
  }

  async function playCard(who, card) {
    var hand = who === 'me' ? G.meHand : G.aiHand;
    var cap = who === 'me' ? G.meCap : G.aiCap;
    removeFrom(hand, card);
    renderHands();

    var matches = G.floor.filter(function (f) { return f.m === card.m; });
    if (matches.length) {
      matches.forEach(function (m) { removeFrom(G.floor, m); cap.push(m); });
      cap.push(card);
      renderFloor(true);
      T.sfx.chip(2);
      flash(who, matches.length + 1 + '장 먹음');
    } else {
      G.floor.push(card);
      renderFloor(true);
      T.sfx.deal();
    }
    paintScore();
    await T.sleep(340); if (G.dead) return;

    // 뒤집기
    if (G.deck.length) {
      var top = G.deck.pop();
      var m2 = G.floor.filter(function (f) { return f.m === top.m; });
      if (m2.length) {
        m2.forEach(function (m) { removeFrom(G.floor, m); cap.push(m); });
        cap.push(top);
        renderFloor(true);
        T.sfx.chip(2);
        flash(who, '뒤집어 ' + (m2.length + 1) + '장 먹음');
      } else {
        G.floor.push(top);
        renderFloor(true);
        T.sfx.deal();
      }
      paintScore();
      await T.sleep(320); if (G.dead) return;
    }
  }

  function flash(who, text) {
    var box = document.createElement('div');
    box.className = 'mg-flash ' + who;
    box.textContent = text;
    G.root.appendChild(box);
    setTimeout(function () { box.remove(); }, 900);
  }

  /* ---------------------------------------------------------- 점수·고스톱 */
  async function afterTurn(who) {
    var ms = H.matgoScore(G.meCap), as = H.matgoScore(G.aiCap);

    if (who === 'me') {
      if (ms.total >= 7 && ms.total > G.goChecked) {
        var choice = await askGoStop(ms);
        if (G.dead) return;
        if (choice === 'stop') { endGame('me', '스톱'); return; }
        G.go++; G.goChecked = ms.total;
        flash('me', '고! ×' + Math.pow(2, G.go + 1));
      }
    } else {
      if (as.total >= 7 && as.total > (G.aiGoChecked || 0)) {
        if (as.total >= 9 || G.go >= 2 || Math.random() < 0.45) {
          endGame('ai', 'AI 스톱');
          return;
        }
        G.aiGoChecked = as.total;
        flash('ai', 'AI 고!');
      }
    }

    if (G.deck.length === 0) { endGame(null, '패가 모두 떨어졌습니다'); return; }
    if (ms.total >= 7 && as.total >= 7 && G.deck.length < 2) { endGame(null, '패 소진'); }
  }

  function askGoStop(score) {
    return new Promise(function (resolve) {
      var bar = $('#mg-act');
      bar.innerHTML = '';
      bar.className = 'actionbar gostop';
      var info = T.el('div', 'gs-info',
        '<b>' + score.total + '점</b><span>' + score.text + '</span>');
      bar.appendChild(info);
      var done = function (v) {
        bar.innerHTML = '';
        bar.className = 'actionbar';
        resolve(v);
      };
      bar.appendChild(T.mkBtn('고', 'gold', function () { done('go'); }, { sub: '계속 · 배당 2배' }));
      bar.appendChild(T.mkBtn('스톱', 'primary', function () { done('stop'); }, { sub: '지금 정산' }));
      $('#mg-caption').textContent = '고 또는 스톱을 선택하세요';
    });
  }

  /* ---------------------------------------------------------- 종료 */
  function endGame(stopper, reason) {
    if (G.over) return;
    G.over = true; G.busy = false; G.ctx.setBusy(false); G.canPick = false;
    if (G.handResolve) { G.handResolve = null; }
    var bar = $('#mg-act');
    bar.innerHTML = '';
    bar.className = 'actionbar';

    var ms = H.matgoScore(G.meCap), as = H.matgoScore(G.aiCap);
    var win = null;
    if (stopper === 'me') win = true;
    else if (stopper === 'ai') win = false;
    else win = ms.total > as.total ? true : (ms.total < as.total ? false : null);

    var mult = Math.pow(2, G.go);
    var payout = 0;
    if (win === true) payout = Math.round(G.stake * 2 * mult);
    else if (win === null) payout = G.stake;
    if (payout) T.credit(payout);

    var detail = '나 ' + ms.total + '점 vs AI ' + as.total + '점' + (G.go ? ' · 고 ' + G.go + '회' : '');
    T.record({
      game: game.id, gameName: game.name, ico: '🌺',
      bet: G.stake, payout: payout, detail: detail
    });

    $('#mg-turn').textContent = reason;
    T.result({
      net: payout - G.stake,
      title: win === true ? '이겼습니다!' : win === null ? '무승부' : '아쉽습니다',
      desc: (win === true ? '스톱 승리 · ' : win === false ? 'AI 승리 · ' : '') +
        '<br>나 <b>' + ms.total + '점</b> (' + ms.text + ')' +
        '<br>AI <b>' + as.total + '점</b> (' + as.text + ')' +
        (G.go ? '<br>고 ' + G.go + '회 · 정산 ×' + (2 * mult) : ''),
      tone: win === null ? 'push' : undefined,
      replay: start,
      leave: idle
    });
  }

  /* ---------------------------------------------------------- 그리기 */
  function renderFloor(pop) {
    var box = $('#mg-floor');
    box.innerHTML = '';
    G.floor.forEach(function (c) {
      var n = T.hwatuCard(c, { cls: 'fl' + (pop ? '' : ' deal-in') });
      box.appendChild(n);
    });
    $('#mg-deck').textContent = G.deck.length;
  }

  function renderHands() {
    var mine = $('#mg-hand');
    mine.innerHTML = '';
    G.meHand.forEach(function (c) {
      var n = T.hwatuCard(c, { cls: 'hd' });
      n.dataset.id = c.id;
      n.addEventListener('click', function () {
        if (!G.canPick || !G.handResolve) return;
        T.sfx.deal();
        n.classList.add('picked');
        G.handResolve(c);
      });
      mine.appendChild(n);
    });

    var ai = $('#mg-aihand');
    ai.innerHTML = '';
    for (var i = 0; i < G.aiHand.length; i++) {
      ai.appendChild(T.hwatuCard(null, { down: true, cls: 'aihd' }));
    }
    var ac = $('#mg-aicount');
    if (ac) ac.textContent = G.aiHand.length;
    mine.classList.toggle('active', G.canPick);
  }

  function paintScore() {
    var ms = H.matgoScore(G.meCap), as = H.matgoScore(G.aiCap);
    $('#mg-myscore').innerHTML = '<span>나</span><b>' + ms.total + '</b><i>점</i>';
    $('#mg-aiscore').innerHTML = '<span>AI</span><b>' + as.total + '</b><i>점</i>';
    $('#mg-mycap').innerHTML = capHtml(ms);
    $('#mg-aicap').innerHTML = capHtml(as);
  }

  function capHtml(s) {
    var parts = [];
    if (s.gwang) parts.push('<i class="cg">광' + s.gwang + '</i>');
    if (s.yeol) parts.push('<i class="cy">열' + s.yeol + '</i>');
    if (s.tti) parts.push('<i class="ct">띠' + s.tti + '</i>');
    if (s.pi) parts.push('<i class="cp">피' + s.pi + '</i>');
    return parts.join('') || '<i class="c0">-</i>';
  }

  T.registerGame(game);
}());
