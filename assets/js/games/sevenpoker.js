/* ============================================================
   TT GAMES · games/sevenpoker.js — 한게임 세븐포커 (4인)
   3장(히든 2 · 오픈 1) → 초이스 → 5차 베팅 → 7장 최고 5장
   타원 우드+그린 펠트 · 칩 팟 · 족보 하이라이트
   ============================================================ */
(function () {
  'use strict';
  var T = window.TT;
  var C = window.TT_CARDS;
  var G = null;

  var AI_NAMES = ['벚꽃', '한강', '백호'];
  var AI_AVS = [3, 2, 5];

  var game = {
    id: 'sevenpoker',
    name: '한게임 세븐포커',
    short: '세븐포커',
    sub: '7 CARD POKER',
    tagline: '7장으로 완성하는 최고의 패',
    badge: '인기',
    live: 'AI 3명',
    tint: 'rgba(120,170,255,.5)',
    chClass: 'po-poker',
    minStake: 1000,
    rule: '3장 → 초이스 → 4·5·6·7장 · 스트리트마다 베팅',
    art: function () {
      return '<div class="pips"><i>♠</i><i>♥</i></div><span class="big">7</span>';
    },
    mount: mount,
    unmount: unmount,
    abort: function () { if (G) { G.dead = true; } }
  };

  function mount(host, ctx) {
    G = {
      host: host, ctx: ctx, dead: false, busy: false,
      room: ctx.room, stake: ctx.stake || 5000,
      players: [], pot: 0, phase: 0, resolvePlayer: null, choiceResolve: null, peel: 0, peelResolve: null
    };
    host.innerHTML =
      '<div class="tbl poker">' +
        '<div class="felt"></div><div class="woodrim"></div>' +
        '<div class="pk-table"></div>' +
        '<div class="pk-jackpot"><span>JACKPOT</span><b id="pk-jackpot">12,480,000</b><i>P</i></div>' +
        '<div class="pk-dealer">D</div>' +
        '<div class="pk-emblem"><b>HANGAME POKER</b><span>SEVEN CARD</span><i>♠ ♥ ♦ ♣</i></div>' +
        '<button class="pk-rankbtn" id="pk-rankbtn" type="button">📖 족보표</button>' +
        '<div class="pk-seats">' +
          [1, 2, 3].map(function (i) {
            return '<div class="pk-seat p' + i + '" data-seat="' + i + '">' +
              '<div class="seatchip">' +
                '<div class="avatar sm" data-av="' + i + '"></div>' +
                '<div class="seat-id"><b>' + AI_NAMES[i - 1] + '</b><small><b data-chips="' + i + '">-</b>P</small></div>' +
              '</div>' +
              '<div class="mini" data-cards="' + i + '"></div>' +
              '<div class="pk-bet" data-bet="' + i + '" hidden></div>' +
              '<span class="chipstack" data-stack-i="' + i + '"></span>' +
            '</div>';
          }).join('') +
          '<div class="pk-center">' +
            '<div class="roundtag" id="pk-round">테이블 입장</div>' +
            '<div class="pk-tc">' +
              '<div class="box"><span>TOTAL</span><b id="pk-total">0</b></div>' +
              '<div class="box call"><span>CALL</span><b id="pk-call">0</b></div>' +
            '</div>' +
            '<div class="pot"><span>POT</span><b id="pk-pot">0</b><i>P</i></div>' +
            '<div class="potchips"><i></i><i></i><i></i></div>' +
            '<span class="chipstack" id="pk-potstack"></span>' +
          '</div>' +
        '</div>' +
        '<div class="pk-me">' +
          '<div class="rowtop">' +
            '<div class="seatchip" style="padding:3px 8px 3px 3px">' +
              '<div class="avatar sm" data-av="0"></div>' +
              '<div class="seat-id"><b>나</b><small><b data-chips="0">-</b>P</small></div>' +
            '</div>' +
            '<span class="handname dim" id="pk-hand">-</span>' +
          '</div>' +
          '<div class="mycards" data-cards="0"></div>' +
          '<span class="chipstack" data-stack-i="0"></span>' +
        '</div>' +
        '<div class="actionbar" id="pk-actions"></div>' +
      '</div>';
    G.root = host.querySelector('.tbl');
    G.root.querySelectorAll('[data-av]').forEach(function (n) {
      var i = Number(n.dataset.av);
      n.innerHTML = T.avatar(i === 0 ? 0 : AI_AVS[i - 1]);
    });
    idle();
  }

  function unmount() { if (G) { G.dead = true; G.resolvePlayer = null; G.choiceResolve = null; } G = null; }
  function $(s) { return G && G.root ? G.root.querySelector(s) : null; }

  /* ══════════════════════ 대기 ══════════════════════ */
  function idle() {
    G.busy = false; G.ctx.setBusy(false);
    $('#pk-round').textContent = '테이블 입장';
    G.peel = 0;
    $('#pk-pot').textContent = '0';
    var tot = $('#pk-total'); if (tot) tot.textContent = '0';
    var cal = $('#pk-call'); if (cal) cal.textContent = '0';
    var js = $('#pk-jackpot'); if (js) js.textContent = T.fmt(jackpotNow());
    $('#pk-hand').textContent = '-';
    $('#pk-hand').className = 'handname dim';
    [0, 1, 2, 3].forEach(function (i) {
      var c = $('[data-cards="' + i + '"]');
      if (c) c.innerHTML = '';
      var ch = $('[data-chips="' + i + '"]');
      if (ch) ch.textContent = '-';
      var bt = $('[data-bet="' + i + '"]');
      if (bt) bt.hidden = true;
    });
    T.$$('.pk-seat', G.root).forEach(function (s) { s.classList.remove('fold', 'turn', 'win'); });

    var bar = $('#pk-actions');
    bar.innerHTML = '';
    bar.className = 'actionbar idle';
    var panel = T.el('div', 'intro-panel');
    panel.style.position = 'relative'; panel.style.left = 'auto'; panel.style.top = 'auto';
    panel.style.transform = 'none'; panel.style.width = '100%';
    panel.innerHTML =
      '<h4><span>' + G.room.name + '</span>' + T.fmt(G.stake) + ' P</h4>' +
      '<div class="intro-row"><b>3장</b><span>히든 2장 + 오픈 1장으로 시작 · 초이스로 1장 교체</span></div>' +
      '<div class="intro-row"><b>5번</b><span>4~7번째 카드를 받으며 스트리트마다 베팅</span></div>' +
      '<div class="intro-row"><b>7장</b><span>최고 5장 조합으로 팟을 가져갑니다</span></div>';
    bar.appendChild(panel);
    bar.appendChild(T.mkBtn('게임 시작', 'primary big', startHand, { sub: 'AI 3명과 대결' }));
    bar.appendChild(T.el('p', 'tbl-note', '앤티 ' + T.fmt(anteOf(G.stake)) + 'P · 베팅 단위 ' + T.fmt(betUnit(G.stake)) + 'P'));
  }

  function betUnit(stake) { return Math.max(100, Math.round(stake * 0.1 / 100) * 100); }
  function anteOf(stake) { return Math.max(100, Math.round(stake * 0.05 / 100) * 100); }

  /* ══════════════════════ 한 판 ══════════════════════ */
  async function startHand() {
    var stake = G.stake;
    if (!T.ensureFunds(stake)) { return; }
    if (!T.spend(stake)) return;

    var unit = betUnit(stake);
    G.busy = true; G.ctx.setBusy(true);
    G.pot = 0; G.phase = 0;
    G.jackpot = jackpotNow() + 50 + T.rand(180) * 10;
    G.players = [
      { i: 0, name: '나', human: true, cards: [], stack: stake, folded: false, roundBet: 0 },
      { i: 1, name: AI_NAMES[0], human: false, cards: [], stack: stake, folded: false, roundBet: 0 },
      { i: 2, name: AI_NAMES[1], human: false, cards: [], stack: stake, folded: false, roundBet: 0 },
      { i: 3, name: AI_NAMES[2], human: false, cards: [], stack: stake, folded: false, roundBet: 0 }
    ];
    var deck = T.shuffle(C.deck52());
    T.$$('.pk-seat', G.root).forEach(function (s) { s.classList.remove('fold', 'win', 'turn'); });

    G.players.forEach(function (p) { pay(p, anteOf(stake)); });
    paintAll();
    T.sfx.shuffle();
    $('#pk-round').textContent = '카드 배분';
    var bar = $('#pk-actions');
    bar.className = 'actionbar';
    bar.innerHTML = '<div class="wait-note">카드를 배분합니다…</div>';
    await T.sleep(360); if (!G || G.dead) return;

    for (var r = 0; r < 3; r++) {
      for (var k = 0; k < G.players.length; k++) {
        G.players[k].cards.push(deck.pop());
        paintAll();
        T.sfx.deal(r * 3 + k);
        await T.sleep(90);
        if (!G || G.dead) return;
      }
    }
    await T.sleep(200); if (!G || G.dead) return;

    /* 패 쪼기 */
    var barPeel = $('#pk-actions');
    barPeel.className = 'actionbar';
    await peelMyCards();
    if (!G || G.dead) return;

    /* 초이스 */
    var choice = await askChoice();
    if (!G || G.dead) return;
    if (choice != null) {
      G.players[0].cards.splice(choice, 1);
      G.players[0].cards.push(deck.pop());
      T.sfx.snap();
      paintCards(true);
      paintAll();
      T.toast('카드 1장을 교체했습니다');
      await T.sleep(330);
      if (!G || G.dead) return;
    }
    /* AI 초이스 */
    G.players.slice(1).forEach(function (p) {
      var ev = C.evaluate(p.cards);
      if (ev.cat === 0 && Math.random() < 0.45) {
        var worst = 0, wr = 99;
        p.cards.forEach(function (c, idx) { if (idx < 2 && c.r < wr) { wr = c.r; worst = idx; } });
        p.cards.splice(worst, 1);
        p.cards.push(deck.pop());
      }
    });
    paintAll();

    var labels = ['3장 베팅', '4번째 카드', '5번째 카드', '6번째 카드', '7번째 카드'];
    for (var r2 = 0; r2 < 5; r2++) {
      $('#pk-round').textContent = labels[r2];
      if (r2 > 0) {
        for (var j = 0; j < G.players.length; j++) {
          var p = G.players[j];
          if (p.folded) continue;
          p.cards.push(deck.pop());
          paintAll();
          T.sfx.deal(j);
          await T.sleep(150);
          if (!G || G.dead) return;
        }
      }
      await T.sleep(220); if (!G || G.dead) return;
      if (G.players.filter(function (x) { return !x.folded; }).length < 2) break;
      await betRound(unit);
      if (!G || G.dead) return;
      if (G.players.filter(function (x) { return !x.folded; }).length < 2) break;
    }

    await showdown();
  }

  function pay(p, amt) {
    amt = Math.min(amt, p.stack);
    if (amt <= 0) return 0;
    p.stack -= amt;
    p.roundBet += amt;
    G.pot += amt;
    return amt;
  }

  /* 초이스 UI */
  function askChoice() {
    return new Promise(function (resolve) {
      var bar = $('#pk-actions');
      bar.innerHTML = '';
      bar.className = 'actionbar';
      bar.appendChild(T.el('div', 'wait-note on', '버릴 카드를 고르거나 그냥 진행하세요'));
      var skip = T.mkBtn('그냥 진행', 'dark', function () { done(null); }, { sub: '교체 없이' });
      skip.style.flex = '0 0 38%';
      bar.appendChild(skip);
      var doneFn = resolve;
      var me = G.players[0];
      var cards = $('[data-cards="0"]').children;
      [0, 1].forEach(function (idx) {
        if (cards[idx]) {
          cards[idx].classList.add('kept');
          cards[idx].style.cursor = 'pointer';
          cards[idx].addEventListener('click', function () { done(idx); });
        }
      });
      function done(v) {
        if (G.choiceResolve === null) return;
        G.choiceResolve = null;
        bar.innerHTML = '';
        resolve(v);
      }
      G.choiceResolve = done;
      void doneFn;
    });
  }

  /* ══════════════════════ 베팅 ══════════════════════ */
  async function betRound(unit) {
    var actives = G.players.filter(function (p) { return !p.folded; });
    actives.forEach(function (p) { p.roundBet = 0; });
    var level = 0;
    var queue = actives.slice();
    var guard = 0;

    while (queue.length && guard++ < 40) {
      var p = queue.shift();
      if (p.folded) continue;
      var toCall = level - p.roundBet;
      var canRaise = p.stack > toCall + unit;
      var act;
      markTurn(p.i);
      if (p.human) {
        act = await askPlayer(p, toCall, unit, canRaise);
        if (!G || G.dead) return;
      } else {
        await T.sleep(380 + T.rand(300));
        if (!G || G.dead) return;
        act = aiDecision(p, toCall, unit, canRaise);
        showAct(p, act);
      }
      clearTurn();

      if (act.type === 'fold') {
        p.folded = true;
        paintAll();
        T.sfx.fold();
        if (p.human) {
          var ab = $('#pk-actions');
          ab.innerHTML = '<div class="wait-note">폴드했습니다</div>';
          ab.className = 'actionbar';
        }
        await T.sleep(160);
        if (!G || G.dead) return;
        continue;
      }
      if (act.type === 'check') continue;
      if (act.type === 'call') {
        pay(p, toCall);
        T.sfx.chip();
        paintAll();
        await T.sleep(150);
        if (!G || G.dead) return;
        continue;
      }
      if (act.type === 'raise') {
        pay(p, toCall + (act.amount || unit));
        level = p.roundBet;
        T.sfx.chip(3);
        paintAll();
        await T.sleep(200);
        if (!G || G.dead) return;
        queue = G.players.filter(function (x) { return !x.folded && x.i !== p.i; });
        continue;
      }
    }
    paintAll();
  }

  function showAct(p, act) {
    if (!G || !G.root) return;
    var txt = act.type === 'fold' ? '폴드' : act.type === 'raise' ? (act.kind || '레이즈') : act.type === 'call' ? '콜' : '체크';
    var el = T.el('div', 'roundtag', txt);
    el.style.position = 'absolute'; el.style.zIndex = 8;
    el.style.fontSize = '9px';
    var seat = $('[data-seat="' + p.i + '"]');
    if (seat) {
      seat.appendChild(el);
      el.style.left = '50%'; el.style.top = 'calc(100% + 2px)'; el.style.transform = 'translateX(-50%)';
      setTimeout(function () { el.remove(); }, 950);
    }
  }

  function askPlayer(p, toCall, unit, canRaise) {
    return new Promise(function (resolve) {
      var bar = $('#pk-actions');
      bar.innerHTML = '';
      bar.className = 'actionbar';
      var done = false;
      function answer(a) { if (done) return; done = true; G.resolvePlayer = null; resolve(a); }
      G.resolvePlayer = answer;

      var room = Math.max(0, p.stack - toCall);
      var pot = Math.max(G.pot, unit * 4);
      var quarter = Math.max(unit, Math.round(pot * 0.25 / unit) * unit);
      var half = Math.max(unit * 2, Math.round(pot * 0.5 / unit) * unit);
      quarter = Math.min(quarter, room);
      half = Math.min(half, room);

      setCallBox(toCall);

      if (toCall <= 0) {
        bar.appendChild(T.mkBtn('체크', 'primary', function () { answer({ type: 'check' }); }, { sub: '베팅 없이' }));
      } else {
        bar.appendChild(T.mkBtn('콜', 'primary', function () { answer({ type: 'call' }); }, { sub: T.fmt(toCall) + 'P' }));
      }
      if (canRaise && quarter > 0) {
        bar.appendChild(T.mkBtn('쿼터', 'dark', function () { answer({ type: 'raise', amount: quarter, kind: '쿼터' }); }, { sub: '+' + T.fmt(quarter) + 'P' }));
      }
      if (canRaise && half > 0) {
        bar.appendChild(T.mkBtn('하프', 'gold', function () { answer({ type: 'raise', amount: half, kind: '하프' }); }, { sub: '+' + T.fmt(half) + 'P' }));
      }
      if (canRaise) {
        bar.appendChild(T.mkBtn('풀', 'violet', function () { answer({ type: 'raise', amount: Math.max(unit, p.stack - toCall), kind: '올인' }); }, { sub: '올인' }));
      }
      bar.appendChild(T.mkBtn('다이', 'red', function () { answer({ type: 'fold' }); }, { sub: '포기' }));
    });
  }

  function setCallBox(toCall) {
    var cal = $('#pk-call');
    if (cal) cal.textContent = T.fmt(Math.max(0, toCall || 0));
    var tot = $('#pk-total');
    if (tot) tot.textContent = T.fmt(G.pot || 0);
  }

  function jackpotNow() {
    if (G && G.jackpot) return G.jackpot;
    return 12480000;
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
    if (toCall <= 0) {
      if (s > 0.62 && canRaise && Math.random() < 0.55) return { type: 'raise', amount: unit, kind: '하프' };
      return { type: 'check' };
    }
    var cheap = toCall <= unit * 1.2;
    if (s < 0.16 && Math.random() < 0.5) return { type: 'fold' };
    if (!cheap && s < 0.4 && toCall > p.stack * 0.45) return { type: 'fold' };
    if (s > 0.86 && canRaise && Math.random() < 0.4) return { type: 'raise', amount: unit * 2, kind: '따당' };
    return { type: 'call' };
  }

  function markTurn(i) {
    if (!G || !G.root) return;
    T.$$('.pk-seat', G.root).forEach(function (s) { s.classList.remove('turn'); });
    if (i === 0) { var me = $('.pk-me .seatchip'); if (me) me.style.boxShadow = 'inset 0 0 0 1.5px rgba(255,220,120,.8),0 0 18px rgba(255,200,80,.4)'; return; }
    var seat = $('[data-seat="' + i + '"]');
    if (seat) seat.classList.add('turn');
  }
  function clearTurn() {
    if (!G || !G.root) return;
    T.$$('.pk-seat', G.root).forEach(function (s) { s.classList.remove('turn'); });
    var me = $('.pk-me .seatchip'); if (me) me.style.boxShadow = '';
  }

  /* ══════════════════════ 그리기 ══════════════════════ */
  function paintAll() {
    if (!G || !G.root) return;
    paintCards();
    paintChips();
    $('#pk-pot').textContent = T.fmt(G.pot);
    var totEl = $('#pk-total'); if (totEl) totEl.textContent = T.fmt(G.pot);
    var jsEl = $('#pk-jackpot'); if (jsEl) jsEl.textContent = T.fmt(G.jackpot || jackpotNow());
    G.players.forEach(function (p) {
      var st = $('[data-stack-i="' + p.i + '"]');
      if (st) {
        var n = Math.min(7, Math.ceil((p.roundBet || 0) / Math.max(1, betUnit(G.stake))));
        var html = '';
        for (var c = 0; c < n; c++) html += '<i class="' + (c < 2 ? 'c25' : (c < 4 ? 'c5' : 'c1')) + '"></i>';
        st.innerHTML = html;
      }
      if (!p.i) return;
      var seat = $('[data-seat="' + p.i + '"]');
      if (seat) {
        seat.classList.toggle('fold', p.folded);
        var bt = $('[data-bet="' + p.i + '"]');
        if (bt) { bt.hidden = !p.roundBet; bt.textContent = T.fmt(p.roundBet) + 'P'; }
      }
    });
    var me = G.players[0];
    if (me && me.cards.length >= 2) {
      var ev = C.evaluate(me.cards);
      var hn = $('#pk-hand');
      hn.textContent = me.folded ? '폴드' : (me.cards.length >= 5 ? ev.name : bestName(me.cards));
      hn.className = 'handname' + (me.folded ? ' dim' : '');
    }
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
    if (!G || !G.root) return;
    G.players.forEach(function (p) {
      var ch = $('[data-chips="' + p.i + '"]');
      if (ch) ch.textContent = T.fmt(p.stack);
    });
  }

  function paintCards(force) {
    if (!G || !G.root) return;
    G.players.forEach(function (p) {
      var box = $('[data-cards="' + p.i + '"]');
      if (!box) return;
      if (force) box.innerHTML = '';
      if (box.children.length > p.cards.length) box.innerHTML = '';
      for (var i = box.children.length; i < p.cards.length; i++) {
        var peel = p.human ? (G.peel || 0) : 99;
        var down = (!p.human && i < 2 && !p.revealed) || (p.human && !p.revealed && i >= peel);
        var card = down ? null : p.cards[i];
        var node = T.playingCard(card, { down: down });
        if (p.human && i < 3 && !p.revealed) node.dataset.peel = i;
        box.appendChild(node);
      }
      if (p.hiddenSixth != null) { /* reserved */ }
    });
  }

  /* ══════════════════════ 결과 ══════════════════════ */
  async function showdown() {
    var alive = G.players.filter(function (p) { return !p.folded; });
    var me = G.players[0];
    var bar = $('#pk-actions');
    bar.innerHTML = '<div class="wait-note">쇼다운…</div>';
    bar.className = 'actionbar';
    G.players.forEach(function (p) { p.revealed = true; });
    $('#pk-round').textContent = '쇼다운';
    paintCards(true);
    T.$$('.pk-seat .mini .pc.back', G.root).forEach(function (n) { });
    await T.sleep(560);
    if (!G || G.dead) return;

    alive.forEach(function (p) { p.eval = C.evaluate(p.cards); });

    if (alive.length === 1) return finish(alive[0], null);

    alive.sort(function (a, b) { return b.eval.score - a.eval.score; });
    var top = alive[0];
    var tie = alive.filter(function (p) { return p.eval.score === top.eval.score; });
    if (tie.length === 1) return finish(top, top.eval);

    var share = Math.floor(G.pot / tie.length);
    tie.forEach(function (p) { p.win = true; });
    var humanIn = tie.some(function (p) { return p.human; });
    var payout = (me.stack || 0) + (humanIn ? share : 0);
    if (payout) T.credit(payout);
    G.busy = false; G.ctx.setBusy(false);
    T.record({ game: game.id, gameName: '세븐포커', ico: '♠', bet: G.stake, payout: payout, detail: '스플릿 팟 · ' + top.eval.name });
    T.result({
      icon: '🤝', kicker: 'SPLIT', title: '무승부 (스플릿)',
      net: payout - G.stake,
      desc: '두 명 이상이 <b>' + top.eval.name + '</b>으로 팟을 나눴습니다.',
      replay: startHand,
      leave: idle
    });
  }

  function finish(winner, ev) {
    var me = G.players[0];
    var iWon = winner.human;
    var jackpotBonus = 0;
    if (iWon && ev && ev.cat >= 5) {
      jackpotBonus = Math.min(G.jackpot || 0, G.stake * 20);
      G.jackpot = 12480000;
      T.credit(jackpotBonus);
      if (window.FX) { FX.fireworks(); FX.confetti({ count: 90 }); }
      T.sfx.jackpot();
      T.toast('JACKPOT! +' + T.fmt(jackpotBonus) + ' P', 'gold');
    }
    var payout = (me.stack || 0) + (iWon ? G.pot : 0) + jackpotBonus;
    if (payout) T.credit(payout);
    G.busy = false; G.ctx.setBusy(false);
    var bar = $('#pk-actions');
    bar.innerHTML = '<div class="wait-note">' + (iWon ? '팟을 가져왔습니다' : '아쉽습니다') + '</div>';
    bar.className = 'actionbar';

    if (winner.i !== 0) {
      var seat = $('[data-seat="' + winner.i + '"]');
      if (seat) seat.classList.add('win');
    } else {
      var ms = $('.pk-me .seatchip');
      if (ms) ms.style.boxShadow = 'inset 0 0 0 1.5px rgba(120,240,190,.9),0 0 18px rgba(80,240,180,.45)';
    }
    paintAll();
    if (iWon) {
      T.fx.text('WIN!', 'gold');
      var c0 = T.$('.pk-me') || null;
      var pt = c0 ? c0.getBoundingClientRect() : null;
      if (window.FX) {
        FX.confetti({ count: 60 });
        FX.burst(pt ? pt.left + pt.width / 2 : 195, pt ? pt.top + 20 : 420, { count: 26, speed: 6 });
      }
    }

    var detail = iWon
      ? '내 패: ' + (ev ? ev.name : '상대 전원 폴드')
      : (ev ? winner.name + ' 승 · ' + ev.name : winner.name + ' 승');

    T.record({ game: game.id, gameName: '세븐포커', ico: '♠', bet: G.stake, payout: payout, detail: detail });

    var receipt =
      '<div class="receipt">' +
        '<div class="rhead">정산 내역서 · ' + G.room.name + '</div>' +
        '<div class="rrow"><b>팟</b><span>' + T.fmt(G.pot) + ' P</span></div>' +
        '<div class="rrow"><b>내 패</b><span>' + (ev && iWon ? ev.name : '-' ) + '</span></div>' +
        '<div class="rrow"><b>남은 칩 환급</b><span>' + T.fmt(me.stack) + ' P</span></div>' +
        (jackpotBonus ? '<div class="rrow"><b>잭팟 보너스</b><span>+' + T.fmt(jackpotBonus) + ' P</span></div>' : '') +
      '</div>';

    T.result({
      net: payout - G.stake,
      icon: iWon ? '♠' : '💧',
      title: iWon ? '팟을 가져왔습니다!' : '아쉽습니다',
      desc: detail,
      body: receipt,
      replay: startHand,
      leave: idle
    });
  }

  /* ══════════════════════ 패 쪼기 ══════════════════════ */
  function peelMyCards() {
    return new Promise(function (resolve) {
      G.peel = 0;
      paintCards(true);
      var bar = $('#pk-actions');
      bar.innerHTML = '';
      bar.className = 'actionbar';
      bar.appendChild(T.el('div', 'wait-note on', '내 패 3장을 눌러 한 장씩 쪼개 보세요'));
      var all = T.mkBtn('한 번에 보기', 'dark', function () { reveal(3); }, { sub: '3장 모두' });
      all.style.flex = '0 0 40%';
      bar.appendChild(all);
      var done = false;
      function reveal(n) {
        if (done) return;
        G.peel = n;
        T.sfx.flip();
        paintCards(true);
        if (n >= 3) {
          done = true;
          G.peelResolve = null;
          bar.innerHTML = '<div class="wait-note">패를 확인했습니다</div>';
          setTimeout(resolve, 260);
        } else {
          bindPeel();
        }
      }
      function bindPeel() {
        var box = $('[data-cards="0"]');
        if (!box) return;
        T.$$('.pc', box).forEach(function (node) {
          var i = Number(node.dataset.peel);
          if (isNaN(i)) return;
          node.style.cursor = 'pointer';
          node.addEventListener('click', function () {
            if (done) return;
            if (i <= G.peel) return;
            node.classList.add('peel-open');
            reveal(i + 1);
            var pt = node.getBoundingClientRect();
            if (window.FX) {
              FX.burst(pt.left + pt.width / 2, pt.top + pt.height / 2, { count: 10, speed: 3.4, size: 2.6, g: 0.18 });
              FX.gold(pt.left + pt.width / 2, pt.top + pt.height / 2, { count: 8, w: 50 });
            }
            T.haptic && T.haptic('light');
          });
        });
      }
      G.peelResolve = reveal;
      bindPeel();
    });
  }

  /* ══════════════════════ 족보표 ══════════════════════ */
  var RANKS = [
    ['로열 플러시', '10·J·Q·K·A 같은 무늬', '최강'],
    ['스트레이트 플러시', '같은 무늬 5장 연속', ''],
    ['포카드', '같은 숫자 4장', ''],
    ['풀하우스', '트리플 + 원페어', ''],
    ['플러시', '같은 무늬 5장', ''],
    ['스트레이트', '숫자 5장 연속', ''],
    ['트리플', '같은 숫자 3장', ''],
    ['투페어', '원페어 2개', ''],
    ['원페어', '같은 숫자 2장', ''],
    ['탑', '가장 높은 카드', '']
  ];

  function openRanks() {
    var root = document.getElementById('modal-root');
    root.innerHTML =
      '<div class="rank-modal" id="rank-modal">' +
        '<div class="rank-card">' +
          '<h3>📖 세븐포커 족보</h3>' +
          '<p>7장 중 가장 좋은 5장으로 승부합니다. 위쪽이 강한 족보입니다.</p>' +
          '<div class="rank-grid">' +
            RANKS.map(function (r, i) {
              return '<div class="rank-row"><b>' + (i + 1) + '</b><span>' + r[0] + '</span><small>' + r[1] + '</small></div>';
            }).join('') +
          '</div>' +
          '<p class="tiny-note" style="margin-top:8px">초이스: 3장 중 1장을 바꿀 수 있습니다 · 베팅: 체크/콜 · 쿼터 · 하프 · 풀 · 다이</p>' +
          '<button class="gbtn ghost block" data-rclose type="button" style="margin-top:8px;height:44px">닫기</button>' +
        '</div>' +
      '</div>';
    var modal = root.querySelector('#rank-modal');
    requestAnimationFrame(function () { modal.classList.add('open'); });
    function close() { modal.classList.remove('open'); setTimeout(function () { root.innerHTML = ''; }, 200); }
    root.querySelector('[data-rclose]').addEventListener('click', close);
    modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
  }

  var _mount = game.mount;
  game.mount = function (host, ctx) {
    _mount(host, ctx);
    var btn = document.getElementById('pk-rankbtn');
    if (btn) btn.addEventListener('click', function () { T.sfx.click(); openRanks(); });
  };

  T.registerGame(game);
}());
