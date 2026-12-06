/* ============================================================
   TT GAMES · games/onecard.js — 원카드 (One Card)
   7장 시작 · 무늬/숫자 매칭 · 2·A·조커 공격 · 원카드 선언 · AI 대전
   ============================================================ */
(function () {
  'use strict';
  var T = window.TT;
  var C = window.TT_CARDS;
  var G = null;

  var game = {
    id: 'onecard',
    name: '원카드',
    short: '원카드',
    sub: 'ONE CARD BATTLE',
    tagline: '먼저 다 내면 승리, 1장 남으면 선언',
    badge: '캐주얼',
    tint: '#c084fc',
    minStake: 1000,
    rule: '무늬나 숫자가 같은 카드를 냅니다 · 2·조커는 상대에게 2장, A는 상대 턴 스킵 · 마지막 1장 남으면 원카드 선언!',
    art: '<div class="chan-stack"><span></span><span></span><span></span></div><div class="chan-art-big sm">1</div>',

    mount: mount,
    unmount: unmount
  };

  function mount(host, ctx) {
    G = {
      host: host, ctx: ctx, dead: false, busy: false,
      stake: T.state.stakes[game.id] || 5000,
      meHand: [], aiHand: [], draw: [], discard: [],
      turn: 'me', over: true, meDeclared: false, aiDeclared: false,
      canPick: false, pickResolve: null
    };
    host.innerHTML =
      '<div class="tbl onecard">' +
        '<div class="oc-top">' +
          '<div class="oc-seat ai"><span class="ava ai">🤖</span>' +
            '<div class="seat-id"><b>한강</b><small>AI</small></div>' +
            '<span class="oc-count" id="oc-aicount">7장</span>' +
            '<span class="oc-declare" id="oc-aideclare" hidden>원카드!</span>' +
          '</div>' +
        '</div>' +
        '<div class="oc-aihand" id="oc-aihand"></div>' +
        '<div class="oc-mid">' +
          '<div class="oc-pile draw" id="oc-draw">' +
            '<div class="pc back b2"></div>' +
            '<div class="pc back b3"></div>' +
            '<div class="pc back"><span class="pc-back-mark">TT</span></div>' +
            '<b id="oc-drawcount">40</b>' +
          '</div>' +
          '<div class="oc-center-arrow">→</div>' +
          '<div class="oc-pile discard" id="oc-discard"></div>' +
        '</div>' +
        '<div class="oc-status"><span id="oc-color" class="oc-color">-</span><span id="oc-msg" class="oc-msg">-</span></div>' +
        '<div class="oc-hand" id="oc-hand"></div>' +
        '<div class="actionbar" id="oc-act"></div>' +
      '</div>';
    G.root = host.querySelector('.tbl');
    idle();
  }

  function unmount() { if (G) G.dead = true; G = null; }
  function $(s) { return G.root.querySelector(s); }

  function idle() {
    G.busy = false; G.ctx.setBusy(false); G.over = true; G.canPick = false;
    $('#oc-hand').innerHTML = '';
    $('#oc-aihand').innerHTML = '';
    $('#oc-discard').innerHTML = '';
    $('#oc-drawcount').textContent = '40';
    $('#oc-color').textContent = '-';
    $('#oc-msg').textContent = '테이블 입장';
    $('#oc-aicount').textContent = '7장';
    $('#oc-aideclare').hidden = true;
    var bar = $('#oc-act');
    bar.innerHTML = '';
    bar.className = 'actionbar idle';
    bar.appendChild(T.stakePicker({
      label: '판돈', hint: '이 포인트로 대전 (보유 ' + T.fmt(T.state.points) + 'P)',
      value: G.stake, min: 1000, step: 1000,
      max: Math.max(1000, Math.min(100000, T.state.points)),
      chips: [1, 5, 10, 20],
      onChange: function (v) { G.stake = v; T.updateStake(game.id, v); }
    }));
    bar.appendChild(T.mkBtn('대전 시작', 'primary big', start, { sub: 'AI와 1:1' }));
    bar.appendChild(T.el('p', 'tbl-note', '원카드 선언을 잊으면 마지막 카드를 낼 수 없습니다'));
  }

  async function start() {
    var stake = G.stake;
    if (!T.ensureFunds(stake)) return;
    if (!T.spend(stake)) return;

    G.busy = true; G.ctx.setBusy(true); G.over = false;
    G.meHand = []; G.aiHand = []; G.discard = [];
    G.meDeclared = false; G.aiDeclared = false;
    $('#oc-aideclare').hidden = true;
    $('#oc-msg').textContent = '카드를 나눕니다';
    $('#oc-hand').innerHTML = '';
    $('#oc-aihand').innerHTML = '';
    $('#oc-discard').innerHTML = '';
    var bar = $('#oc-act');
    bar.innerHTML = '<div class="wait-note">딜링 중…</div>';
    bar.className = 'actionbar';

    var deck = T.shuffle(C.deckOneCard());
    G.meHand = deck.splice(0, 7);
    G.aiHand = deck.splice(0, 7);

    // 첫 장은 특수카드가 아닌 카드로
    var idx = deck.findIndex(function (c) { return !c.joker && c.r !== 2 && c.r !== 14; });
    if (idx < 0) idx = 0;
    var first = deck.splice(idx, 1)[0];
    G.discard = [first];
    G.draw = deck;

    renderAll();
    T.sfx.shuffle();
    await T.sleep(300); if (G.dead) return;
    for (var i = 0; i < 7; i++) { T.sfx.deal(i % 3); await T.sleep(70); if (G.dead) return; }
    await T.sleep(280); if (G.dead) return;

    G.turn = Math.random() < 0.5 ? 'me' : 'ai';
    loop();
  }

  function top() { return G.discard[G.discard.length - 1]; }

  function playable(card) {
    var t = top();
    if (!t) return true;
    if (card.joker || t.joker) return true;
    return card.s === t.s || card.r === t.r;
  }

  function loop() {
    if (G.over || G.dead) return;
    if (G.turn === 'me') meTurn();
    else aiTurn();
  }

  function waitPick() {
    return new Promise(function (resolve) {
      G.pickResolve = resolve;
      G.canPick = true;
      renderHand();
      $('#oc-msg').textContent = '낼 카드를 고르세요';
      $('#oc-color').textContent = suitName(top().s) + ' ' + top().rank;
    });
  }

  async function meTurn() {
    if (G.over || G.dead) return;
    var has = G.meHand.some(playable);
    if (!has) {
      $('#oc-msg').textContent = '낼 카드가 없어 한 장 받습니다';
      await T.sleep(600); if (G.dead) return;
      await drawFor('me', 1);
      if (G.dead || G.over) return;
      var got = G.meHand[G.meHand.length - 1];
      if (got && playable(got)) {
        await T.sleep(350); if (G.dead) return;
        await play('me', got);
        return;
      }
      G.turn = 'ai';
      await T.sleep(300); if (G.dead) return;
      loop();
      return;
    }

    var card = await waitPick();
    if (G.dead || G.over) return;
    if (!card) return;
    await play('me', card);
  }

  async function aiTurn() {
    if (G.over || G.dead) return;
    G.canPick = false;
    renderHand();
    $('#oc-msg').textContent = 'AI가 고민 중…';
    await T.sleep(650 + T.rand(450));
    if (G.dead || G.over) return;

    var options = G.aiHand.filter(playable);
    if (!options.length) {
      await drawFor('ai', 1);
      if (G.dead || G.over) return;
      var got = G.aiHand[G.aiHand.length - 1];
      if (got && playable(got)) { await T.sleep(320); await play('ai', got); return; }
      G.turn = 'me';
      await T.sleep(250); if (G.dead) return;
      loop();
      return;
    }
    // 전략: 공격 카드 우선, 그다음 많이 가진 무늬
    options.sort(function (a, b) { return scoreCard(b) - scoreCard(a); });
    await play('ai', options[0]);
  }

  function scoreCard(c) {
    if (c.joker) return 10;
    if (c.r === 2) return 9;
    if (c.r === 14) return 8;
    return 1;
  }

  async function play(who, card) {
    if (G.over) return;
    G.canPick = false;
    G.pickResolve = null;
    var hand = who === 'me' ? G.meHand : G.aiHand;
    var i = hand.indexOf(card);
    if (i < 0) return;
    hand.splice(i, 1);
    G.discard.push(card);
    T.sfx.flip();
    renderAll();

    var msg = who === 'me' ? '내가 ' : 'AI가 ';
    msg += card.joker ? '조커' : (suitName(card.s) + ' ' + card.rank);
    msg += '를 냈습니다';

    if (card.joker) {
      $('#oc-color').textContent = '조커 · 와일드';
    } else {
      $('#oc-color').textContent = suitName(card.s) + ' ' + card.rank;
    }

    // 승리 확인
    if (hand.length === 0) {
      $('#oc-msg').textContent = msg;
      await T.sleep(450); if (G.dead) return;
      return finish(who === 'me');
    }

    // 원카드 선언 상태 갱신
    if (hand.length === 1) {
      if (who === 'me') { G.meDeclared = false; }
      else {
        G.aiDeclared = true;
        $('#oc-aideclare').hidden = false;
        T.toast('AI: 원카드!');
        T.sfx.alert ? T.sfx.alert() : T.sfx.tick();
      }
    }

    // 특수 카드
    var skip = false;
    if (card.r === 2 && !card.joker) {
      await T.sleep(300); if (G.dead) return;
      await drawFor(who === 'me' ? 'ai' : 'me', 2, '2 공격! 두 장 받습니다');
      skip = true;
    } else if (card.joker) {
      await T.sleep(300); if (G.dead) return;
      await drawFor(who === 'me' ? 'ai' : 'me', 2, '조커 공격! 두 장 받습니다');
      skip = true;
    } else if (card.r === 14) {
      T.toast('A · 상대 턴을 건너뜁니다');
      skip = true;
    }

    renderAll();
    if (G.over || G.dead) return;

    if (skip) {
      // 같은 사람이 한 번 더
      G.turn = who;
    } else {
      G.turn = who === 'me' ? 'ai' : 'me';
    }
    await T.sleep(320); if (G.dead) return;
    loop();
  }

  async function drawFor(who, n, why) {
    var hand = who === 'me' ? G.meHand : G.aiHand;
    for (var k = 0; k < n; k++) {
      if (!G.draw.length) reshuffle();
      if (!G.draw.length) break;
      hand.push(G.draw.pop());
      T.sfx.deal(k);
      renderAll();
      await T.sleep(160);
      if (G.dead) return;
    }
    if (why) T.toast((who === 'me' ? '내가 ' : 'AI가 ') + why.replace('공격! ', '공격! '));
  }

  function reshuffle() {
    if (G.discard.length <= 1) return;
    var t = G.discard.pop();
    G.draw = T.shuffle(G.discard);
    G.discard = [t];
    T.toast('더미를 다시 섞었습니다');
  }

  function suitName(s) {
    return { S: '♠', H: '♥', D: '♦', C: '♣', JK: '★' }[s] || s;
  }

  /* ---------------------------------------------------------- 그리기 */
  function renderAll() {
    renderHands();
    renderCenter();
  }

  function renderCenter() {
    var box = $('#oc-discard');
    box.innerHTML = '';
    var med = G.discard.slice(-3);
    med.forEach(function (c, i) {
      var n = T.playingCard(c, { cls: 'oc-discard-card' + (i === med.length - 1 ? ' top' : '') });
      box.appendChild(n);
    });
    $('#oc-drawcount').textContent = G.draw.length;
    $('#oc-aicount').textContent = G.aiHand.length + '장';
  }

  function renderHands() {
    var mine = $('#oc-hand');
    mine.innerHTML = '';
    G.meHand.forEach(function (c) {
      var ok = playable(c);
      var n = T.playingCard(c, { cls: 'oc-hand-card' + (ok && G.canPick ? ' playable' : '') });
      if (!G.meDeclared && G.meHand.length === 1) n.classList.add('locked');
      n.addEventListener('click', function () { onPick(c); });
      mine.appendChild(n);
    });

    var ai = $('#oc-aihand');
    ai.innerHTML = '';
    for (var i = 0; i < Math.min(G.aiHand.length, 7); i++) {
      ai.appendChild(T.playingCard(null, { down: true, cls: 'oc-ai-card' }));
    }
    if (G.aiHand.length > 7) {
      var more = document.createElement('span');
      more.className = 'oc-more';
      more.textContent = '+' + (G.aiHand.length - 7);
      ai.appendChild(more);
    }
    renderAction();
  }

  function renderAction() {
    var bar = $('#oc-act');
    if (G.over) return;
    bar.innerHTML = '';
    bar.className = 'actionbar';
    if (G.meHand.length === 1 && !G.meDeclared) {
      var b = T.mkBtn('원카드!', 'gold pulse', function () {
        G.meDeclared = true;
        T.toast('원카드 선언 완료!');
        T.sfx.coin();
        renderHands();
      }, { sub: '지금 선언해야 낼 수 있습니다' });
      b.id = 'oc-declare-btn';
      bar.appendChild(b);
    } else if (G.meHand.length === 1 && G.meDeclared) {
      bar.innerHTML = '<div class="wait-note on">원카드 선언 완료 · 마지막 카드를 내세요</div>';
    } else if (G.turn === 'ai') {
      bar.innerHTML = '<div class="wait-note">AI의 차례입니다…</div>';
    } else {
      bar.innerHTML = '<div class="wait-note">카드를 고르세요</div>';
    }
  }

  function renderHand() {
    renderHands();
  }

  function onPick(card) {
    if (!G.canPick || G.over) return;
    if (!playable(card)) {
      T.toast('무늬나 숫자가 같아야 낼 수 있습니다');
      return;
    }
    if (G.meHand.length === 1 && !G.meDeclared) {
      T.toast('원카드 선언을 먼저 눌러주세요!');
      return;
    }
    var r = G.pickResolve;
    G.pickResolve = null;
    G.canPick = false;
    if (r) r(card);
  }

  /* ---------------------------------------------------------- 결과 */
  function finish(iWon) {
    G.over = true; G.busy = false; G.ctx.setBusy(false); G.canPick = false;
    var payout = iWon ? G.stake * 2 : 0;
    if (payout) T.credit(payout);
    var bar = $('#oc-act');
    bar.innerHTML = '';
    bar.className = 'actionbar';

    T.record({
      game: game.id, gameName: game.name, ico: '🃏',
      bet: G.stake, payout: payout,
      detail: iWon ? '원카드 승리' : 'AI 승리 · 남은 ' + G.meHand.length + '장'
    });

    T.result({
      net: payout - G.stake,
      title: iWon ? '원카드 승리!' : '아쉽습니다',
      desc: iWon ? '모든 카드를 먼저 냈습니다.' : 'AI가 먼저 카드를 다 냈습니다. 다시 도전해 보세요.',
      replay: start,
      leave: idle
    });
  }

  T.registerGame(game);
}());
