/* ============================================================
   TT GAMES · games/sevenpoker.js — 세븐 포커 (7 Card Poker)
   플레이어 + AI 2명 · 3장 시작(2장 히든·1장 오픈) · 5차 베팅 · 7장 족보
   ============================================================ */
(function () {
  'use strict';
  var T = window.TT;
  var C = window.TT_CARDS;

  var AI_NAMES = ['벚꽃', '한강', '백호'];

  var G = null; // 현재 마운트 상태

  var game = {
    id: 'sevenpoker',
    name: '세븐포커',
    short: '세븐포커',
    sub: '7 CARD POKER',
    tagline: '7장으로 완성하는 최고의 패',
    badge: '인기',
    tint: '#5b8dff',
    minStake: 1000,
    rule: '3장(2장 히든·1장 오픈)으로 시작 → 4·5·6·7번째 카드를 한 장씩 받으며 5번 베팅 → 7장 중 최고 5장으로 승부',
    art: '<div class="chan-suits"><i>♠</i><i>♥</i><i>♣</i><i>♦</i></div><div class="chan-art-big">7</div>',

    mount: mount,
    unmount: unmount
  };

  function mount(host, context) {
    G = {
      host: host,
      ctx: context,
      dead: false,
      stake: T.state.stakes[game.id] || 5000,
      busy: false,
      players: [],
      pot: 0,
      phase: 0,
      resolvePlayer: null,
      root: null
    };
    host.innerHTML =
      '<div class="tbl poker" data-emblem="7">' +
        '<div class="seats">' +
          '<div class="seat" data-seat="1">' +
            '<div class="seat-top"><span class="ava ai">🤖</span>' +
              '<div class="seat-id"><b>' + AI_NAMES[1] + '</b><small>AI</small></div>' +
              '<span class="chips" data-chips="1">-</span></div>' +
            '<div class="mini-cards" data-cards="1"></div>' +
          '</div>' +
          '<div class="seat" data-seat="2">' +
            '<div class="seat-top"><span class="ava ai">🤖</span>' +
              '<div class="seat-id"><b>' + AI_NAMES[2] + '</b><small>AI</small></div>' +
              '<span class="chips" data-chips="2">-</span></div>' +
            '<div class="mini-cards" data-cards="2"></div>' +
          '</div>' +
        '</div>' +
        '<div class="potzone">' +
          '<div class="roundtag" id="pk-round">테이블 입장</div>' +
          '<div class="pot"><span>POT</span><b id="pk-pot">0</b><i>P</i></div>' +
          '<div class="table-intro" id="pk-intro">' +
            '<div class="ti-row"><b>3장</b><span>2장 히든 + 1장 오픈으로 시작</span></div>' +
            '<div class="ti-row"><b>5번</b><span>카드마다 베팅 · 체크·콜·레이즈·폴드</span></div>' +
            '<div class="ti-row"><b>7장</b><span>최고 5장 조합으로 팟을 가져갑니다</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="mezone">' +
          '<div class="seat me-seat">' +
            '<div class="seat-top"><span class="ava me">나</span>' +
              '<div class="seat-id"><b>나</b><small>PLAYER</small></div>' +
              '<span class="handname" id="pk-hand">-</span>' +
              '<span class="chips" data-chips="0">-</span></div>' +
          '</div>' +
          '<div class="mycards" data-cards="0"></div>' +
          '<div class="myline"><span class="mystack" data-stack="0"></span></div>' +
        '</div>' +
        '<div class="actionbar" id="pk-actions"></div>' +
      '</div>';
    G.root = host.querySelector('.tbl');
    idle();
  }

  function unmount() {
    if (G) G.dead = true;
    G = null;
  }

  function $(s) { return G.root.querySelector(s); }

  /* ---------------------------------------------------------- 대기 화면 */
  function idle() {
    G.busy = false;
    G.ctx.setBusy(false);
    $('#pk-round').textContent = '테이블 입장';
    $('#pk-pot').textContent = '0';
    $('#pk-hand').textContent = '-';
    [0, 1, 2].forEach(function (i) {
      var c = $('[data-cards="' + i + '"]');
      if (c) c.innerHTML = '';
      var ch = $('[data-chips="' + i + '"]');
      if (ch) ch.textContent = i === 0 ? '-' : '-';
    });
    var st = $('[data-stack="0"]');
    if (st) st.textContent = '';
    T.$$('.seat', G.root).forEach(function (s) { s.classList.remove('fold', 'turn', 'win'); });

    var bar = $('#pk-actions');
    bar.innerHTML = '';
    bar.className = 'actionbar idle';
    var intro = $('#pk-intro');
    if (intro) intro.hidden = false;
    var picker = T.stakePicker({
      label: '판돈',
      hint: '이 포인트로 입장합니다 (보유 ' + T.fmt(T.state.points) + 'P)',
      value: G.stake,
      min: 1000,
      step: 1000,
      max: Math.max(1000, Math.min(100000, T.state.points)),
      chips: [1, 5, 10, 20],
      onChange: function (v) { G.stake = v; T.updateStake(game.id, v); }
    });
    bar.appendChild(picker);
    var start = T.mkBtn('게임 시작', 'primary big', function () { startHand(); }, { sub: 'AI 2명과 대결' });
    bar.appendChild(start);
    var note = T.el('p', 'tbl-note', '앤티 ' + T.fmt(Math.max(100, Math.round(G.stake * 0.1 / 100) * 100)) + 'P · 베팅 단위 ' + T.fmt(betUnit(G.stake)) + 'P');
    bar.appendChild(note);
  }

  function betUnit(stake) { return Math.max(100, Math.round(stake * 0.1 / 100) * 100); }

  /* ---------------------------------------------------------- 한 판 */
  async function startHand() {
    var stake = G.stake;
    if (!T.ensureFunds(stake)) return;
    if (!T.spend(stake)) return;

    var unit = betUnit(stake);
    var ante = unit;
    G.busy = true;
    G.ctx.setBusy(true);
    G.pot = 0;
    G.phase = 0;
    G.players = [
      { i: 0, name: '나', human: true, cards: [], stack: stake, folded: false, roundBet: 0, total: 0 },
      { i: 1, name: AI_NAMES[1], human: false, cards: [], stack: stake, folded: false, roundBet: 0, total: 0 },
      { i: 2, name: AI_NAMES[2], human: false, cards: [], stack: stake, folded: false, roundBet: 0, total: 0 }
    ];

    var deck = T.shuffle(C.deck52());
    T.$$('.seat', G.root).forEach(function (s) { s.classList.remove('fold', 'win', 'turn'); });

    // 앤티
    G.players.forEach(function (p) { pay(p, ante); });
    paintAll();
    T.sfx.shuffle();
    $('#pk-round').textContent = '카드 배분';
    var wait = $('#pk-actions');
    wait.className = 'actionbar';
    wait.innerHTML = '<div class="wait-note">카드를 배분합니다…</div>';
    var intro = $('#pk-intro');
    if (intro) intro.hidden = true;
    await T.sleep(420);
    if (G.dead) return;

    // 3장 배분: 히든 2장 + 오픈 1장
    for (var round = 0; round < 3; round++) {
      for (var k = 0; k < G.players.length; k++) {
        G.players[k].cards.push(deck.pop());
        paintCards();
        T.sfx.deal(round * 3 + k);
        await T.sleep(110);
        if (G.dead) return;
      }
    }

    var labels = ['3장 오픈', '4번째 카드', '5번째 카드', '6번째 카드', '7번째 카드'];
    for (var r = 0; r < 5; r++) {
      if (r > 0) {
        $('#pk-round').textContent = labels[r];
        for (var j = 0; j < G.players.length; j++) {
          var p = G.players[j];
          if (p.folded) continue;
          p.cards.push(deck.pop());
          paintCards();
          T.sfx.deal(j);
          await T.sleep(180);
          if (G.dead) return;
        }
      } else {
        $('#pk-round').textContent = labels[0];
        paintAll();
      }
      await T.sleep(260);
      if (G.dead) return;
      var alive = G.players.filter(function (x) { return !x.folded; });
      if (alive.length < 2) break;
      await betRound(unit);
      if (G.dead) return;
      if (G.players[0].folded) break;
      if (G.players.filter(function (x) { return !x.folded; }).length < 2) break;
    }

    await showdown();
  }

  function pay(p, amt) {
    amt = Math.min(amt, p.stack);
    if (amt <= 0) return 0;
    p.stack -= amt;
    p.roundBet += amt;
    p.total += amt;
    G.pot += amt;
    return amt;
  }

  function potShare() { return G.pot; }

  /* ---------------------------------------------------------- 베팅 라운드 */
  async function betRound(unit) {
    var actives = G.players.filter(function (p) { return !p.folded; });
    actives.forEach(function (p) { p.roundBet = 0; });
    var level = 0;
    var queue = actives.slice();
    var actedOnce = {};
    var guard = 0;

    while (queue.length && guard++ < 40) {
      var p = queue.shift();
      if (p.folded) continue;
      var toCall = level - p.roundBet;
      var canRaise = p.stack > toCall + unit;
      var act;

      markTurn(p.i);
      if (p.human) {
        act = await askPlayer(toCall, unit, canRaise, level);
        if (G.dead) return;
      } else {
        await T.sleep(420 + T.rand(320));
        if (G.dead) return;
        act = aiDecision(p, toCall, unit, canRaise);
      }
      clearTurn();

      if (act.type === 'fold') {
        p.folded = true;
        paintAll();
        T.sfx.fold();
        if (p.human) { var ab = $('#pk-actions'); ab.innerHTML = '<div class="wait-note">폴드했습니다</div>'; ab.className = 'actionbar'; }
        await T.sleep(180);
        if (G.dead) return;
        continue;
      }
      if (act.type === 'check') {
        actedOnce[p.i] = true;
        continue;
      }
      if (act.type === 'call') {
        pay(p, toCall);
        actedOnce[p.i] = true;
        T.sfx.chip();
        paintAll();
        await T.sleep(180);
        if (G.dead) return;
        continue;
      }
      if (act.type === 'raise') {
        var add = toCall + unit;
        pay(p, add);
        level = p.roundBet;
        T.sfx.chip(2);
        paintAll();
        await T.sleep(220);
        if (G.dead) return;
        // 다른 활성 플레이어에게 응답 기회
        queue = G.players.filter(function (x) { return !x.folded && x.i !== p.i; });
        continue;
      }
    }

    // 남은 플레이어 정리
    paintAll();
  }

  function askPlayer(toCall, unit, canRaise, level) {
    return new Promise(function (resolve) {
      var bar = $('#pk-actions');
      bar.innerHTML = '';
      bar.className = 'actionbar';
      var done = false;
      function answer(a) {
        if (done) return;
        done = true;
        G.resolvePlayer = null;
        resolve(a);
      }
      G.resolvePlayer = answer;

      if (toCall <= 0) {
        bar.appendChild(T.mkBtn('체크', 'dark', function () { answer({ type: 'check' }); }, { sub: '베팅 없이 넘기기' }));
        if (canRaise) bar.appendChild(T.mkBtn('베팅', 'gold', function () { answer({ type: 'raise' }); }, { sub: '+' + T.fmt(unit) + 'P' }));
      } else {
        bar.appendChild(T.mkBtn('콜', 'primary', function () { answer({ type: 'call' }); }, { sub: T.fmt(toCall) + 'P' }));
        if (canRaise) bar.appendChild(T.mkBtn('레이즈', 'gold', function () { answer({ type: 'raise' }); }, { sub: '+' + T.fmt(unit) + 'P' }));
      }
      bar.appendChild(T.mkBtn('폴드', 'danger', function () { answer({ type: 'fold' }); }));
    });
  }

  function strength(p) {
    var ev = C.evaluate(p.cards);
    var base;
    switch (ev.cat) {
      case 0: base = 0.14 + ((ev.tb[0] || 2) - 2) * 0.012; break;
      case 1: base = 0.36 + ((ev.tb[0] || 2) - 2) * 0.016; break;
      case 2: base = 0.56; break;
      case 3: base = 0.70; break;
      case 4: base = 0.82; break;
      case 5: base = 0.80; break;
      case 6: base = 0.93; break;
      default: base = 0.97;
    }
    return T.clamp(base + (Math.random() * 0.16 - 0.08), 0, 1);
  }

  function aiDecision(p, toCall, unit, canRaise) {
    var s = strength(p);
    var bluff = Math.random() < 0.12;
    if (toCall <= 0) {
      if (s > 0.62 && canRaise) return { type: 'raise' };
      return { type: 'check' };
    }
    if (s < 0.24 && !bluff) return { type: 'fold' };
    if (s > 0.84 && canRaise && Math.random() < 0.55) return { type: 'raise' };
    if (s < 0.4 && toCall > p.stack * 0.4) return { type: 'fold' };
    return { type: 'call' };
  }

  function markTurn(i) {
    T.$$('.seat', G.root).forEach(function (s) { s.classList.remove('turn'); });
    var seat = i === 0 ? $('.me-seat') : $('[data-seat="' + i + '"]');
    if (seat) seat.classList.add('turn');
  }
  function clearTurn() {
    T.$$('.seat', G.root).forEach(function (s) { s.classList.remove('turn'); });
  }

  /* ---------------------------------------------------------- 그리기 */
  function paintAll() {
    paintCards();
    paintChips();
    $('#pk-pot').textContent = T.fmt(G.pot);
    G.players.forEach(function (p) {
      var seat = p.i === 0 ? $('.me-seat') : $('[data-seat="' + p.i + '"]');
      if (seat) seat.classList.toggle('fold', p.folded);
    });
    var me = G.players[0];
    if (me && me.cards.length >= 2) {
      var ev = C.evaluate(me.cards);
      $('#pk-hand').textContent = me.folded ? '폴드' : (me.cards.length >= 5 ? ev.name : bestName(me.cards));
    }
    var st = $('[data-stack="0"]');
    if (st && me) st.textContent = '스택 ' + T.fmt(me.stack) + ' P';
  }

  function bestName(cards) {
    if (cards.length === 2) return cards[0].r === cards[1].r ? '원페어 가능' : cards[0].rank + ' 하이';
    if (cards.length === 3) {
      if (cards[0].r === cards[1].r && cards[1].r === cards[2].r) return '트리플';
      if (cards[0].r === cards[1].r || cards[1].r === cards[2].r || cards[0].r === cards[2].r) return '원페어';
      return '탑';
    }
    return C.evaluate(cards).name;
  }

  function paintChips() {
    G.players.forEach(function (p) {
      var ch = $('[data-chips="' + p.i + '"]');
      if (ch) ch.textContent = T.fmt(p.stack) + 'P';
    });
  }

  function paintCards(force) {
    G.players.forEach(function (p) {
      var box = $('[data-cards="' + p.i + '"]');
      if (!box) return;
      if (force) box.innerHTML = '';
      var want = p.cards.length;
      var showing = box.children.length;
      if (showing > want) box.innerHTML = '';
      for (var i = box.children.length; i < want; i++) {
        var down = (i < 2) && !p.revealed && !p.human;
        var card = p.human ? p.cards[i] : (down ? null : p.cards[i]);
        var node = T.playingCard(card, { down: down, cls: p.i === 0 ? 'md' : 'xs' });
        node.classList.add('deal-in');
        box.appendChild(node);
      }
      // 완성 패 강조
      if (p.cards.length >= 5 && !p.folded) {
        var best = C.evaluate(p.cards).best || [];
        Array.prototype.forEach.call(box.children, function (n, idx) {
          n.classList.remove('best');
        });
      }
    });
  }

  /* ---------------------------------------------------------- 결과 */
  async function showdown() {
    var alive = G.players.filter(function (p) { return !p.folded; });
    var me = G.players[0];
    var bar = $('#pk-actions');
    bar.innerHTML = '<div class="wait-note">쇼다운…</div>';
    bar.className = 'actionbar';
    G.players.forEach(function (p) { p.revealed = true; });
    $('#pk-round').textContent = '쇼다운';
    paintCards(true);
    await T.sleep(500);
    if (G.dead) return;

    alive.forEach(function (p) { p.eval = C.evaluate(p.cards); });

    if (alive.length === 1) {
      var winner = alive[0];
      finish(winner, null);
      return;
    }

    // 족보 비교
    alive.sort(function (a, b) { return b.eval.score - a.eval.score; });
    var top = alive[0];
    var tie = alive.filter(function (p) { return p.eval.score === top.eval.score; });
    var share = Math.floor(G.pot / tie.length);
    tie.forEach(function (p) { p.win = true; });

    if (tie.length === 1) {
      finish(top, top.eval);
    } else {
      // 무승부(스플릿)
      var humanIn = tie.some(function (p) { return p.human; });
      var creditBack = humanIn ? (share + (me.stack || 0)) : (me.stack || 0);
      if (creditBack) T.credit(creditBack);
      T.record({
        game: game.id, gameName: game.name, ico: '♠',
        bet: G.stake, payout: creditBack,
        detail: '스플릿 팟 · ' + (humanIn ? top.eval.name : 'AI 승리')
      });
      G.busy = false; G.ctx.setBusy(false);
      T.sheet({
        icon: '🤝', kicker: 'SPLIT', title: '무승부 (스플릿)',
        amount: (creditBack - G.stake > 0 ? '+' : '') + T.fmt(creditBack - G.stake) + ' P',
        tone: 'push',
        desc: '두 명이 같은 <b>' + top.eval.name + '</b>으로 팟을 나눴습니다.',
        actions: [
          { label: '한 판 더', cls: 'primary', onClick: startHand },
          { label: '나가기', cls: 'ghost', onClick: function () { idle(); } }
        ]
      });
    }
  }

  function finish(winner, ev) {
    var me = G.players[0];
    var iWon = winner.human;
    var payout = (me.stack || 0) + (iWon ? G.pot : 0);
    if (payout) T.credit(payout);
    G.busy = false;
    G.ctx.setBusy(false);
    var bar0 = $('#pk-actions');
    bar0.innerHTML = '';
    bar0.className = 'actionbar';

    var seat = winner.i === 0 ? $('.me-seat') : $('[data-seat="' + winner.i + '"]');
    if (seat) seat.classList.add('win');
    paintAll();

    var detail;
    if (iWon) detail = '내 패: ' + (ev ? ev.name : '상대 전원 폴드');
    else if (winner.folded) detail = '폴드';
    else if (ev) detail = winner.name + ' 승 · ' + ev.name;
    else detail = winner.name + ' 승';

    T.record({
      game: game.id, gameName: game.name, ico: '♠',
      bet: G.stake, payout: payout,
      detail: detail
    });

    T.result({
      net: payout - G.stake,
      title: iWon ? '팟을 가져왔습니다!' : '아쉽습니다',
      desc: iWon
        ? (ev ? '내 최고 패 <b>' + ev.name + '</b> · 팟 ' + T.fmt(G.pot) + 'P + 남은 칩 ' + T.fmt(me.stack) + 'P'
              : '상대가 모두 폴드했습니다 · 팟 ' + T.fmt(G.pot) + 'P')
        : (ev ? winner.name + '의 <b>' + ev.name + '</b>에 밀렸습니다. 남은 칩 ' + T.fmt(me.stack) + 'P은 돌려받습니다.'
              : winner.name + '이 팟을 가져갔습니다. 남은 칩 ' + T.fmt(me.stack) + 'P은 돌려받습니다.'),
      replay: startHand,
      leave: idle
    });
  }

  T.registerGame(game);
}());
