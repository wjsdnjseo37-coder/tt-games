/* ============================================================
   TT GAMES · games/seotda.js — 섯다 (2장 화투 족보 대전)
   38광땡 ~ 망통 · 자체 SVG 화투패 · 1:1 베팅
   ============================================================ */
(function () {
  'use strict';
  var T = window.TT;
  var H = window.HWATU;
  var G = null;

  var game = {
    id: 'seotda',
    name: '섯다',
    short: '섯다',
    sub: 'SEOTDA · 2 CARDS',
    tagline: '화투 두 장, 단숨의 승부',
    badge: '인기',
    tint: '#e0705a',
    minStake: 1000,
    rule: '1~10월 화투 20장에서 두 장을 받아 족보를 겨룹니다 · 38광땡 > 땡 > 알리 > 독사 > … > 끗 > 망통',
    art: function () {
      var H = window.HWATU;
      return '<div class="chan-hw">' +
        '<span class="hw-mini">' + H.svg({ m: 3, type: 'gwang' }) + '</span>' +
        '<span class="hw-mini">' + H.svg({ m: 8, type: 'gwang' }) + '</span>' +
        '</div>';
    },

    mount: mount,
    unmount: unmount
  };

  function deckSeotda() {
    var full = window.HWATU.deck();
    var out = [];
    for (var m = 1; m <= 10; m++) {
      var month = full.filter(function (c) { return c.m === m; });
      var gwang = month.filter(function (c) { return c.type === 'gwang'; })[0];
      var normal = month.filter(function (c) { return c.type !== 'gwang'; });
      if (gwang) out.push(gwang);
      out.push(normal[0]);
    }
    return out;
  }

  function mount(host, ctx) {
    G = {
      host: host, ctx: ctx, dead: false, busy: false,
      stake: T.state.stakes[game.id] || 5000,
      me: [], ai: [], pot: 0, level: 0, round: 0, done: true
    };
    host.innerHTML =
      '<div class="tbl seotda">' +
        '<div class="sd-row ai">' +
          '<div class="sd-tag">AI 상대 <span id="sd-ai-name">한강</span></div>' +
          '<div class="sd-hand" id="sd-ai-hand"></div>' +
          '<div class="sd-state" id="sd-ai-state">대기</div>' +
        '</div>' +
        '<div class="sd-center">' +
          '<div class="roundtag" id="sd-round">테이블 입장</div>' +
          '<div class="sd-mat"></div>' +
          '<div class="pot"><span>POT</span><b id="sd-pot">0</b><i>P</i></div>' +
          '<div class="felt-mark"><span>SEOTDA</span><b>光</b><i>화투 두 장</i></div>' +
        '</div>' +
        '<div class="sd-row mine">' +
          '<div class="sd-hand" id="sd-me-hand"></div>' +
          '<div class="sd-rank" id="sd-rank">-</div>' +
        '</div>' +
        '<div class="actionbar" id="sd-act"></div>' +
      '</div>';
    G.root = host.querySelector('.tbl');
    idle();
  }

  function unmount() { if (G) G.dead = true; G = null; }
  function $(s) { return G.root.querySelector(s); }

  function idle() {
    G.busy = false; G.ctx.setBusy(false); G.done = true;
    $('#sd-pot').textContent = '0';
    $('#sd-round').textContent = '테이블 입장';
    $('#sd-ai-state').textContent = '대기';
    $('#sd-rank').textContent = '-';
    $('#sd-ai-hand').innerHTML = '';
    $('#sd-me-hand').innerHTML = '';
    var bar = $('#sd-act');
    bar.innerHTML = '';
    bar.className = 'actionbar idle';
    bar.appendChild(T.stakePicker({
      label: '판돈', hint: '이 포인트로 승부합니다 (보유 ' + T.fmt(T.state.points) + 'P)',
      value: G.stake, min: 1000, step: 1000,
      max: Math.max(1000, Math.min(100000, T.state.points)),
      chips: [1, 5, 10, 20],
      onChange: function (v) { G.stake = v; T.updateStake(game.id, v); }
    }));
    bar.appendChild(T.mkBtn('패 돌리기', 'primary big', start, { sub: '한 장에 승부' }));
    bar.appendChild(T.el('p', 'tbl-note', '광땡 3종 · 땡 10종 · 특수 족보 6종'));
  }

  async function start() {
    var stake = G.stake;
    if (!T.ensureFunds(stake)) return;
    if (!T.spend(stake)) return;

    G.busy = true; G.ctx.setBusy(true); G.done = false;
    G.pot = 0; G.level = 0; G.round = 0; G.revealed = false;
    G.me = []; G.ai = [];
    G.stack = { me: stake, ai: stake };
    G.roundBet = { me: 0, ai: 0 };
    $('#sd-ai-hand').innerHTML = '';
    $('#sd-me-hand').innerHTML = '';
    $('#sd-rank').textContent = '-';
    $('#sd-ai-state').textContent = '패 확인';
    $('#sd-round').textContent = '카드 배분';
    var bar = $('#sd-act');
    bar.className = 'actionbar';
    bar.innerHTML = '<div class="wait-note">패를 나눕니다…</div>';

    var deck = T.shuffle(deckSeotda());
    T.sfx.shuffle();
    await T.sleep(320); if (G.dead) return;

    G.me.push(deck.pop());
    G.ai.push(deck.pop());
    G.me.push(deck.pop());
    G.ai.push(deck.pop());
    paint(true);
    T.sfx.deal(0); await T.sleep(150); if (G.dead) return;
    T.sfx.deal(1); await T.sleep(150); if (G.dead) return;
    T.sfx.deal(2); await T.sleep(150); if (G.dead) return;
    T.sfx.deal(3);
    await T.sleep(420); if (G.dead) return;

    var ante = Math.max(100, Math.round(stake * 0.1 / 100) * 100);
    G.unit = ante;
    put('me', ante); put('ai', ante);
    G.level = ante;
    paint();
    T.sfx.chip(2);
    $('#sd-rank').textContent = H.seotda(G.me).name;
    $('#sd-ai-state').textContent = '베팅 중';

    await betting(ante);
  }

  function put(who, amt) {
    amt = Math.min(amt, G.stack[who]);
    if (amt <= 0) return 0;
    G.stack[who] -= amt;
    G.roundBet[who] += amt;
    G.pot += amt;
    return amt;
  }

  function paint(force) {
    var meBox = $('#sd-me-hand'), aiBox = $('#sd-ai-hand');
    if (force) { meBox.innerHTML = ''; aiBox.innerHTML = ''; }
    while (meBox.children.length < G.me.length) {
      meBox.appendChild(T.hwatuCard(G.me[meBox.children.length], { cls: 'lg deal-in' }));
    }
    while (aiBox.children.length < G.ai.length) {
      var i = aiBox.children.length;
      aiBox.appendChild(T.hwatuCard(G.revealed ? G.ai[i] : null, { down: !G.revealed, cls: 'lg deal-in' }));
    }
    $('#sd-pot').textContent = T.fmt(G.pot);
  }

  async function betting(unit) {
    G.round++;
    var queue = G.round % 2 === 1 ? ['me', 'ai'] : ['ai', 'me'];
    var guard = 0;
    $('#sd-round').textContent = (G.round === 1 ? '1차 베팅' : '2차 베팅');

    while (queue.length && guard++ < 8) {
      var who = queue.shift();
      var other = who === 'me' ? 'ai' : 'me';
      var toCall = Math.max(0, G.level - G.roundBet[who]);
      var canRaise = G.stack[who] > toCall + unit;

      if (who === 'me') {
        $('#sd-round').textContent = (G.round === 1 ? '1차 베팅' : '2차 베팅') + ' · 내 차례';
        var act = await askPlayer(toCall, unit, canRaise);
        if (G.dead) return;
        var res = apply('me', act, toCall, unit, canRaise);
        if (res === 'fold') return endEarly('ai');
        if (res === 'raise') { queue = [other]; continue; }
      } else {
        await T.sleep(620 + T.rand(380));
        if (G.dead) return;
        var actAi = aiAct(toCall, unit, canRaise);
        $('#sd-ai-state').textContent = actAi.type === 'fold' ? '폴드' : (actAi.type === 'raise' ? '레이즈' : actAi.type === 'call' ? '콜' : '체크');
        var res2 = apply('ai', actAi, toCall, unit, canRaise);
        paint();
        if (res2 === 'fold') return endEarly('me');
        if (res2 === 'raise') { queue = [other]; continue; }
      }
      paint();
      await T.sleep(220); if (G.dead) return;
    }

    if (G.round < 2) {
      await T.sleep(150); if (G.dead) return;
      return betting(unit);
    }
    showdown();
  }

  function apply(who, act, toCall, unit) {
    if (act.type === 'fold') { T.sfx.fold(); return 'fold'; }
    if (act.type === 'check') return 'check';
    if (act.type === 'call') { put(who, toCall); T.sfx.chip(); return 'call'; }
    if (act.type === 'raise') {
      put(who, toCall + unit);
      G.level = G.roundBet[who];
      T.sfx.chip(3);
      return 'raise';
    }
    return 'check';
  }

  function askPlayer(toCall, unit, canRaise) {
    return new Promise(function (resolve) {
      var bar = $('#sd-act');
      bar.innerHTML = '';
      bar.className = 'actionbar';
      var done = false;
      function a(x) { if (done) return; done = true; resolve(x); }
      if (toCall <= 0) {
        bar.appendChild(T.mkBtn('체크', 'dark', function () { a({ type: 'check' }); }, { sub: '베팅 없이' }));
        if (canRaise) bar.appendChild(T.mkBtn('따당', 'gold', function () { a({ type: 'raise' }); }, { sub: '+' + T.fmt(unit) + 'P' }));
      } else {
        bar.appendChild(T.mkBtn('콜', 'primary', function () { a({ type: 'call' }); }, { sub: T.fmt(toCall) + 'P' }));
        if (canRaise) bar.appendChild(T.mkBtn('레이즈', 'gold', function () { a({ type: 'raise' }); }, { sub: '+' + T.fmt(unit) + 'P' }));
      }
      bar.appendChild(T.mkBtn('다이', 'danger', function () { a({ type: 'fold' }); }));
    });
  }

  function aiAct(toCall, unit, canRaise) {
    var ev = H.seotda(G.ai);
    var r = ev.rank;
    var s = r >= 900 ? 0.97 : r >= 850 ? 0.85 : r >= 800 ? 0.5 : 0.24;
    s += Math.random() * 0.14 - 0.07;
    var bluff = Math.random() < 0.1;
    if (toCall <= 0) {
      if (s > 0.7 && canRaise && Math.random() < 0.7) return { type: 'raise' };
      return { type: 'check' };
    }
    if (s < 0.3 && !bluff) return { type: 'fold' };
    if (s > 0.86 && canRaise && Math.random() < 0.5) return { type: 'raise' };
    if (s < 0.45 && toCall > G.stack.ai * 0.5) return { type: 'fold' };
    return { type: 'call' };
  }

  function endEarly(winner) {
    G.revealed = true;
    paint(true);
    finish(winner === 'me', '상대가 다이했습니다');
  }

  function showdown() {
    G.revealed = true;
    paint(true);
    T.sfx.flip();
    var me = H.seotda(G.me), ai = H.seotda(G.ai);
    $('#sd-rank').textContent = me.name;
    $('#sd-ai-state').textContent = ai.name;
    T.sleep(650).then(function () {
      if (G.dead) return;
      if (me.rank > ai.rank) finish(true, me.name + ' > ' + ai.name);
      else if (me.rank < ai.rank) finish(false, me.name + ' < ' + ai.name);
      else finish(null, me.name + ' = ' + ai.name);
    });
  }

  function finish(win, detail) {
    G.done = true;
    G.busy = false; G.ctx.setBusy(false);
    var stake = G.stake;
    var potShare = win === true ? G.pot : (win === null ? Math.floor(G.pot / 2) : 0);
    var payout = (G.stack.me || 0) + potShare;
    var net = payout - stake;

    if (payout) T.credit(payout);
    T.record({
      game: game.id, gameName: game.name, ico: '🌸',
      bet: stake, payout: payout, detail: detail
    });

    T.result({
      net: net,
      title: win === true ? '한 장에 이겼습니다!' : win === null ? '무승부' : '아쉽습니다',
      desc: detail + '<br>팟 <b>' + T.fmt(G.pot) + 'P</b> · 남은 칩 <b>' + T.fmt(G.stack.me || 0) + 'P</b>' + (payout ? ' 환급' : ''),
      tone: win === null ? 'push' : undefined,
      replay: start,
      leave: idle
    });
  }

  T.registerGame(game);
}());
