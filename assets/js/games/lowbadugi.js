/* ============================================================
   TT GAMES · games/lowbadugi.js — 한게임 로우바둑이
   4장 · 아침/점심/저녁 3회 교환(최대 4장) · 베팅
   골프 · 메이드 · 베이스 · 투베이스 판정 (낮을수록 강함)
   ============================================================ */
(function () {
  'use strict';
  var T = window.TT;
  var C = window.TT_CARDS;
  var G = null;

  var AI_NAME = '백호';
  var AI_AV = 5;

  var game = {
    id: 'lowbadugi',
    name: '한게임 로우바둑이',
    short: '로우바둑이',
    sub: 'LOW BADUGI',
    tagline: '낮은 패 네 장, 세 번의 교환',
    badge: 'NEW',
    live: 'AI 대전',
    tint: 'rgba(190,150,255,.5)',
    chClass: 'po-poker',
    minStake: 1000,
    rule: '4장 · 아침/점심/저녁 3회 교환 · 낮을수록 강함',
    art: function () {
      return '<div class="stack"><span></span><span></span><span></span></div><span class="big gold">A</span>';
    },
    mount: mount,
    unmount: unmount,
    abort: function () { if (G) { G.dead = true; G.done = true; } }
  };

  function mount(host, ctx) {
    G = {
      host: host, ctx: ctx, dead: false, busy: false,
      room: ctx.room, stake: ctx.stake || 5000,
      me: [], ai: [], deck: [], pot: 0, level: 0,
      stack: { me: 0, ai: 0 }, roundBet: { me: 0, ai: 0 },
      done: true, sel: {}, changeResolve: null, betResolve: null, selCount: 0
    };
    host.innerHTML =
      '<div class="tbl badugi">' +
        '<div class="felt"></div><div class="woodrim"></div>' +
        '<div class="pk-jackpot"><span>JACKPOT</span><b id="bd-jackpot">12,480,000</b><i>P</i></div>' +
        '<div class="bd-stage">' +
          '<div class="sd-topbar">' +
            '<div class="seatchip">' +
              '<div class="avatar sm" data-av="ai"></div>' +
              '<div class="seat-id"><b>' + AI_NAME + '</b><small>AI · <b data-stack="ai">-</b>P</small></div>' +
            '</div>' +
            '<span class="bd-street" id="bd-change"></span>' +
          '</div>' +
          '<div class="bd-aihand" id="bd-aihand"></div>' +
          '<div class="bd-center">' +
            '<div class="pk-tc">' +
              '<div class="box"><span>TOTAL</span><b id="bd-total">0</b></div>' +
              '<div class="box call"><span>CALL</span><b id="bd-call">0</b></div>' +
            '</div>' +
            '<div class="pot"><span>POT</span><b id="bd-pot">0</b><i>P</i></div>' +
            '<div class="bd-vs">LOW BADUGI · 낮을수록 강함</div>' +
          '</div>' +
          '<div class="bd-myzone">' +
            '<div class="bd-myhead">' +
              '<div class="seatchip">' +
                '<div class="avatar sm" data-av="me"></div>' +
                '<div class="seat-id"><b>나</b><small><b data-stack="me">-</b>P · <b id="bd-hand">-</b></small></div>' +
              '</div>' +
            '</div>' +
            '<div class="bd-myhand" id="bd-myhand"></div>' +
            '<div class="bd-info" id="bd-info"></div>' +
          '</div>' +
        '</div>' +
        '<div class="actionbar" id="bd-act"></div>' +
      '</div>';
    G.root = host.querySelector('.tbl');
    G.root.querySelectorAll('[data-av]').forEach(function (n) {
      n.innerHTML = T.avatar(n.dataset.av === 'me' ? 0 : AI_AV);
    });
    idle();
  }

  function unmount() { if (G) { G.dead = true; G.done = true; G.changeResolve = null; G.betResolve = null; } G = null; }
  function $(s) { return G && G.root ? G.root.querySelector(s) : null; }

  function idle() {
    G.busy = false; G.ctx.setBusy(false); G.done = true;
    $('#bd-pot').textContent = '0';
    $('#bd-aihand').innerHTML = '';
    $('#bd-myhand').innerHTML = '';
    $('#bd-info').innerHTML = '';
    $('#bd-change').innerHTML = '';
    $('#bd-hand').textContent = '-';
    G.root.querySelectorAll('[data-stack]').forEach(function (e) { e.textContent = '-'; });
    var bar = $('#bd-act');
    bar.innerHTML = '';
    bar.className = 'actionbar idle';
    var panel = T.el('div', 'intro-panel');
    panel.style.position = 'relative'; panel.style.left = 'auto'; panel.style.top = 'auto';
    panel.style.transform = 'none'; panel.style.width = '100%';
    panel.innerHTML =
      '<h4><span>' + G.room.name + '</span>' + T.fmt(G.stake) + ' P</h4>' +
      '<div class="intro-row"><b>교환</b><span>아침·점심·저녁 세 번, 최대 4장까지 바꿉니다</span></div>' +
      '<div class="intro-row"><b>족보</b><span>무늬·숫자가 겹치지 않은 4장 (골프 A-2-3-4가 최강)</span></div>' +
      '<div class="intro-row"><b>승부</b><span>장수가 많을수록, 탑이 낮을수록 이깁니다</span></div>';
    bar.appendChild(panel);
    bar.appendChild(T.mkBtn('게임 시작', 'primary big', start, { sub: G.room.name + ' · ' + T.fmt(G.stake) + 'P' }));
    bar.appendChild(T.el('p', 'tbl-note', '베이스(3장) · 투베이스(2장)로도 승부할 수 있습니다'));
  }

  /* ══════════════════════ 시작 ══════════════════════ */
  async function start() {
    var stake = G.stake;
    if (!T.ensureFunds(stake)) return;
    if (!T.spend(stake)) return;

    G.busy = true; G.ctx.setBusy(true); G.done = false;
    G.pot = 0; G.level = 0;
    G.stack = { me: stake, ai: stake };
    G.roundBet = { me: 0, ai: 0 };
    G.sel = {};
    G.deck = T.shuffle(C.deck52());
    G.me = [G.deck.pop(), G.deck.pop(), G.deck.pop(), G.deck.pop()];
    G.ai = [G.deck.pop(), G.deck.pop(), G.deck.pop(), G.deck.pop()];

    T.sfx.shuffle();
    $('#bd-pot').textContent = '0';
    G.root.querySelector('[data-stack="me"]').textContent = T.fmt(stake);
    G.root.querySelector('[data-stack="ai"]').textContent = T.fmt(stake);
    var bar = $('#bd-act');
    bar.className = 'actionbar';
    bar.innerHTML = '<div class="wait-note">카드를 나눕니다…</div>';
    paint(true);
    for (var i = 0; i < 8; i++) { T.sfx.deal(i % 4); await T.sleep(80); if (!G || G.dead) return; }
    await T.sleep(280); if (!G || G.dead) return;

    var streets = ['아침', '점심', '저녁'];
    for (var s = 0; s < 3; s++) {
      await changePhase(streets[s]);
      if (!G || G.dead) return;
      await betRound(s + 1);
      if (!G || G.dead) return;
      if (G.done) return;
    }
    showdown();
  }

  function ante() { return Math.max(100, Math.round(G.stake * 0.06 / 100) * 100); }
  function unit() { return Math.max(100, Math.round(G.stake * 0.1 / 100) * 100); }

  function pay(who, amt) {
    amt = Math.min(amt, G.stack[who]);
    if (amt <= 0) return 0;
    G.stack[who] -= amt;
    G.roundBet[who] += amt;
    G.pot += amt;
    return amt;
  }

  /* ══════════════════════ 교환 ══════════════════════ */
  function changePhase(name) {
    return new Promise(function (resolve) {
      G.sel = {};
      paint(true);
      $('#bd-change').innerHTML = '<span class="bd-street"><b>' + name + '</b> 교환</span>';
      var bar = $('#bd-act');
      bar.innerHTML = '';
      bar.className = 'actionbar';
      bar.appendChild(T.el('div', 'wait-note on', '바꿀 카드를 눌러 선택하세요 (최대 4장)'));
      var btn = T.mkBtn('교환', 'primary', function () {
        var idx = Object.keys(G.sel).filter(function (k) { return G.sel[k]; }).map(Number).sort(function (a, b) { return b - a; });
        var r = G.changeResolve;
        G.changeResolve = null;
        if (r) r(idx);
      }, { sub: '0장이면 그냥 진행' });
      btn.style.flex = '0 0 48%';
      bar.appendChild(btn);
      var skip = T.mkBtn('체인지 없음', 'dark', function () {
        var r = G.changeResolve;
        G.changeResolve = null;
        if (r) r([]);
      });
      skip.style.flex = '0 0 36%';
      bar.appendChild(skip);

      G.changeResolve = function (idx) {
        bar.innerHTML = '<div class="wait-note">카드를 교환합니다…</div>';
        exchange(idx, function () { resolve(); });
      };
      renderHand();
    });
  }

  function exchange(idx, done) {
    var newCards = [];
    idx.forEach(function (i) {
      G.deck.push(G.me[i]);
    });
    G.deck = T.shuffle(G.deck);
    idx.forEach(function () { newCards.push(G.deck.pop()); });
    idx.slice().sort(function (a, b) { return a - b; }).forEach(function (i, k) {
      G.me[i] = newCards[k];
    });
    /* AI 교환 */
    var aiIdx = aiChangeIdx();
    var aiNew = [];
    aiIdx.forEach(function (i) { G.deck.push(G.ai[i]); });
    G.deck = T.shuffle(G.deck);
    aiIdx.forEach(function () { aiNew.push(G.deck.pop()); });
    aiIdx.forEach(function (i, k) { G.ai[i] = aiNew[k]; });

    T.sfx.snap();
    paint(true);
    setTimeout(function () {
      if (!G || G.dead) return;
      var bd = C.badugi(G.me);
      T.toast('내 최고 패 · ' + bd.text);
      if (idx.length) T.sfx.deal();
      done();
    }, 420);
  }

  function aiChangeIdx() {
    var idx = [];
    var seenS = {}, seenR = {};
    G.ai.forEach(function (c, i) {
      var r = c.r === 14 ? 1 : c.r;
      if (seenS[c.s] || seenR[r]) idx.push(i);
      seenS[c.s] = 1; seenR[r] = 1;
    });
    if (!idx.length) {
      var bd = C.badugi(G.ai);
      if (bd.top && bd.top !== 'A' && bd.top !== '2') {
        var worst = 0, wr = -1;
        G.ai.forEach(function (c, i) {
          var r = c.r === 14 ? 1 : c.r;
          if (r > wr) { wr = r; worst = i; }
        });
        if (Math.random() < 0.6) idx.push(worst);
      }
    }
    return idx.slice(0, 4);
  }

  /* ══════════════════════ 베팅 ══════════════════════ */
  function betRound(n) {
    return new Promise(function (resolve) {
      if (!G) { resolve(); return; }
      G.roundBet = { me: 0, ai: 0 };
      G.level = unit();
      var u = unit();
      pay('me', Math.min(u, G.stack.me));
      pay('ai', Math.min(u, G.stack.ai));
      G.level = u;
      paint(false);
      T.sfx.chip(2);

      var turn = n % 2 === 1 ? 'me' : 'ai';
      var guard = 0;
      var roundDone = false;

      function next() {
        if (G.dead || G.done) { resolve(); return; }
        if (roundDone) { resolve(); return; }
        guard++;
        if (guard > 12) { resolve(); return; }
        var toCall = Math.max(0, G.level - (turn === 'me' ? G.roundBet.me : G.roundBet.ai));
        var canRaise = G.stack[turn] > toCall + u;
        if (turn === 'me') {
          askBet(toCall, canRaise).then(function (act) {
            if (G.dead) { resolve(); return; }
            var r = applyBet('me', act, toCall);
            if (r === 'fold') { resolve(); return; }
            if (r === 'raise') { turn = 'ai'; next(); return; }
            turn = 'ai';
            setTimeout(next, 220);
          });
        } else {
          setTimeout(function () {
            if (G.dead) { resolve(); return; }
            var act = aiBet(toCall, canRaise);
            showAi(act);
            var r = applyBet('ai', act, toCall);
            if (r === 'fold') { resolve(); return; }
            if (r === 'raise') { turn = 'me'; next(); return; }
            roundDone = true;
            resolve();
          }, 520 + T.rand(320));
        }
      }
      
      function applyBet(who, act, toCall) {
        if (act.type === 'fold') {
          T.sfx.fold();
          finish(who === 'me' ? false : true, '다이');
          return 'fold';
        }
        if (act.type === 'check') { T.sfx.tick(); return 'check'; }
        if (act.type === 'call') { pay(who, toCall); T.sfx.chip(); paint(false); return 'call'; }
        if (act.type === 'raise') {
          pay(who, toCall + (act.amount || u));
          G.level = who === 'me' ? G.roundBet.me : G.roundBet.ai;
          T.sfx.chip(3);
          paint(false);
          return 'raise';
        }
        return 'check';
      }

      function showAi(act) {
    if (!G || !G.root) return;
        var txt = act.type === 'fold' ? '다이' : act.type === 'raise' ? '하프' : act.type === 'call' ? '콜' : '체크';
        var el = T.el('div', 'roundtag', AI_NAME + ' · ' + txt);
        el.style.position = 'absolute'; el.style.left = '50%'; el.style.top = '34%';
        el.style.transform = 'translate(-50%,-50%)'; el.style.zIndex = 7;
        G.root.appendChild(el);
        setTimeout(function () { el.remove(); }, 850);
      }

      next();
    });
  }

  function askBet(toCall, canRaise) {
    return new Promise(function (resolve) {
      var bar = $('#bd-act');
      bar.innerHTML = '';
      bar.className = 'actionbar';
      var done = false;
      function a(x) { if (done) return; done = true; resolve(x); }
      var cal = document.getElementById('bd-call'); if (cal) cal.textContent = T.fmt(Math.max(0, toCall || 0));
      var room = Math.max(0, G.stack.me - toCall);
      if (toCall <= 0) bar.appendChild(T.mkBtn('체크', 'primary', function () { a({ type: 'check' }); }, { sub: '베팅 없이' }));
      else bar.appendChild(T.mkBtn('콜', 'primary', function () { a({ type: 'call' }); }, { sub: T.fmt(toCall) + 'P' }));
      if (canRaise) {
        var half = Math.min(room, Math.max(unit(), Math.round(G.pot * 0.5 / unit()) * unit()));
        bar.appendChild(T.mkBtn('하프', 'gold', function () { a({ type: 'raise', amount: half }); }, { sub: '+' + T.fmt(half) + 'P' }));
        bar.appendChild(T.mkBtn('따당', 'dark', function () { a({ type: 'raise', amount: Math.min(room, unit() * 2) }); }, { sub: '+' + T.fmt(Math.min(room, unit() * 2)) + 'P' }));
        bar.appendChild(T.mkBtn('풀', 'violet', function () { a({ type: 'raise', amount: Math.max(unit(), G.stack.me - toCall) }); }, { sub: '올인' }));
      }
      bar.appendChild(T.mkBtn('다이', 'red', function () { a({ type: 'fold' }); }, { sub: '포기' }));
    });
  }

  function aiBet(toCall, canRaise) {
    var bd = C.badugi(G.ai);
    var s = bd.size === 4 ? (bd.top === 'A' || bd.top === '2' ? 0.97 : bd.top === '3' ? 0.86 : 0.72)
      : bd.size === 3 ? 0.5 : 0.22;
    s += Math.random() * 0.14 - 0.07;
    if (toCall <= 0) {
      if (s > 0.68 && canRaise && Math.random() < 0.6) return { type: 'raise', amount: unit() };
      return { type: 'check' };
    }
    if (s < 0.28 && Math.random() < 0.7) return { type: 'fold' };
    if (s > 0.85 && canRaise && Math.random() < 0.45) return { type: 'raise', amount: unit() * 2 };
    if (s < 0.42 && toCall > G.stack.ai * 0.5) return { type: 'fold' };
    return { type: 'call' };
  }

  /* ══════════════════════ 그리기 ══════════════════════ */
  function paint(force) {
    if (!G || !G.root) return;
    var meBox = $('#bd-myhand'), aiBox = $('#bd-aihand');
    if (force) { meBox.innerHTML = ''; aiBox.innerHTML = ''; }
    while (meBox.children.length < G.me.length) {
      var i = meBox.children.length;
      var node = T.playingCard(G.me[i], { cls: G.sel[i] ? 'sel' : '' });
      node.dataset.i = i;
      node.addEventListener('click', function () {
        if (!G.changeResolve) return;
        var k = Number(this.dataset.i);
        G.sel[k] = !G.sel[k];
        T.sfx.tick();
        paint(true);
        renderHand();
      });
      meBox.appendChild(node);
    }
    while (aiBox.children.length < G.ai.length) {
      aiBox.appendChild(T.playingCard(null, { down: true }));
    }
    $('#bd-pot').textContent = T.fmt(G.pot);
    var bt = document.getElementById('bd-total'); if (bt) bt.textContent = T.fmt(G.pot);
    var bj = document.getElementById('bd-jackpot'); if (bj) bj.textContent = T.fmt(12480000 + Math.floor(G.pot * 3.7));
    G.root.querySelector('[data-stack="me"]').textContent = T.fmt(G.stack.me);
    G.root.querySelector('[data-stack="ai"]').textContent = T.fmt(G.stack.ai);
    var bd = C.badugi(G.me);
    var hand = $('#bd-hand');
    if (hand) { hand.textContent = bd.size ? bd.name : '노메이드'; hand.style.color = bd.size === 4 ? '#8ef0c8' : '#bfd6e4'; }
    $('#bd-info').innerHTML = bd.size
      ? '<span class="handname' + (bd.size === 4 ? '' : ' dim') + '">' + bd.text + '</span><small>탑 ' + bd.top + '</small>'
      : '<small>무늬·숫자가 모두 달라야 합니다</small>';
  }

  function renderHand() {
    if (!G || !G.root) return;
    var meBox = $('#bd-myhand');
    meBox.querySelectorAll('.pc').forEach(function (n, i) {
      n.classList.toggle('sel', !!G.sel[i]);
    });
    var count = Object.keys(G.sel).filter(function (k) { return G.sel[k]; }).length;
    var bar = $('#bd-act');
    var btns = bar.querySelectorAll('.gbtn');
    if (btns[0]) {
      btns[0].querySelector('b').textContent = count ? count + '장 교환' : '교환';
      btns[0].querySelector('i').textContent = count ? '선택한 카드를 바꿉니다' : '0장이면 그냥 진행';
    }
  }



  /* ══════════════════════ 결과 ══════════════════════ */
  function finish(win, detail, me, ai) {
    if (G.done) return;
    G.done = true;
    G.busy = false; G.ctx.setBusy(false);
    var stake = G.stake;
    var payout = (G.stack.me || 0) + (win === true ? G.pot : (win === null ? Math.floor(G.pot / 2) : 0));
    var net = payout - stake;
    if (payout) T.credit(payout);
    T.record({ game: game.id, gameName: '로우바둑이', ico: '🃏', bet: stake, payout: payout, detail: detail });

    var receipt =
      '<div class="receipt">' +
        '<div class="rhead">정산 내역서 · ' + G.room.name + '</div>' +
        '<div class="rrow"><b>내 패</b><span>' + (me ? me.text : '-') + '</span></div>' +
        '<div class="rrow"><b>' + AI_NAME + '</b><span>' + (ai ? ai.text : '다이') + '</span></div>' +
        '<div class="rrow"><b>팟</b><span>' + T.fmt(G.pot) + ' P</span></div>' +
        '<div class="rrow"><b>남은 칩 환급</b><span>' + T.fmt(G.stack.me) + ' P</span></div>' +
      '</div>';

    T.result({
      net: net,
      icon: win === true ? '🃏' : (win === null ? '🤝' : '💧'),
      title: win === true ? '낮은 패로 이겼습니다!' : win === null ? '무승부' : '아쉽습니다',
      desc: detail,
      body: receipt,
      replay: start,
      leave: idle
    });
  }

  function showdown() {
    $('#bd-aihand').innerHTML = '';
    G.ai.forEach(function (c) { $('#bd-aihand').appendChild(T.playingCard(c)); });
    var me = C.badugi(G.me), ai = C.badugi(G.ai);
    T.sfx.flip();
    paint(true);
    setTimeout(function () {
      if (!G || G.dead) return;
      if (me.size === ai.size && me.key.join() === ai.key.join()) {
        finish(null, '같은 패 · 무승부', me, ai);
        return;
      }
      if (C.betterBadugi(me.key, ai.key)) finish(true, me.text + ' > ' + ai.text, me, ai);
      else finish(false, me.text + ' < ' + ai.text, me, ai);
    }, 650);
  }

  T.registerGame(game);
}());
