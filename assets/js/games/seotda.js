/* ============================================================
   TT GAMES · games/seotda.js — 한게임 섯다
   2장 화투 · 38광땡~망통 · 패 쪼기 · 하프/따당/콜/체크/다이
   암행어사 · 땡잡이 · 49파토 재경기 · 인게임 족보표
   ============================================================ */
(function () {
  'use strict';
  var T = window.TT;
  var H = window.HWATU;
  var G = null;

  var AI_NAMES = ['한강', '백호', '벽계수'];
  var AI_AVS = [2, 5, 3];

  var RANKS = [
    ['38광땡', '3광 + 8광', '최강'],
    ['18광땡', '1광 + 8광', ''],
    ['13광땡', '1광 + 3광', ''],
    ['장땡', '10월 두 장', '땡 중 최강'],
    ['9땡', '9월 두 장', ''],
    ['8땡', '8월 두 장', ''],
    ['7땡', '7월 두 장', ''],
    ['6땡', '6월 두 장', ''],
    ['5땡', '5월 두 장', ''],
    ['4땡', '4월 두 장', ''],
    ['3땡', '3월 두 장', ''],
    ['2땡', '2월 두 장', ''],
    ['1땡', '1월 두 장', ''],
    ['알리', '1월 + 2월', ''],
    ['독사', '1월 + 4월', '암행어사 · 땡을 이김'],
    ['구삥', '1월 + 9월', ''],
    ['장삥', '1월 + 10월', ''],
    ['장사', '4월 + 10월', '49 · 사구'],
    ['세륙', '4월 + 6월', ''],
    ['갑오', '9끗', ''],
    ['땡잡이', '3월 + 7월', '땡을 이김'],
    ['멍텅구리', '4월 + 7월', ''],
    ['구사', '9월 + 4월', ''],
    ['망통', '0끗', '최약']
  ];

  var game = {
    id: 'seotda',
    name: '한게임 섯다',
    short: '섯다',
    sub: 'SEOTDA · 화투 2장/3장',
    tagline: '화투 두 장, 단숨의 승부',
    badge: '인기',
    live: 'AI 대전',
    tint: 'rgba(255,150,110,.5)',
    chClass: 'po-seotda',
    minStake: 1000,
    rule: '38광땡 > 땡 > 알리 > 독사 > … > 끗 > 망통',
    art: function () {
      return '<div class="hw-fan">' +
        '<span class="hw-mini">' + H.svg({ m: 4, type: 'yeol' }) + '</span>' +
        '<span class="hw-mini">' + H.svg({ m: 10, type: 'yeol' }) + '</span>' +
        '</div>';
    },
    mount: mount,
    unmount: unmount,
    abort: function () { if (G) { G.dead = true; G.done = true; } }
  };

  function mount(host, ctx) {
    G = {
      host: host, ctx: ctx, dead: false, busy: false,
      room: ctx.room, stake: ctx.stake || 5000,
      aiName: AI_NAMES[T.rand(AI_NAMES.length)],
      me: [], ai: [], pot: 0, level: 0, round: 0,
      stack: { me: 0, ai: 0 }, roundBet: { me: 0, ai: 0 },
      revealed: false, done: true, peeks: 0, ante: 0,
      handResolve: null, variant: '2'
    };
    host.innerHTML =
      '<div class="tbl seotda">' +
        '<div class="felt"></div><div class="woodrim"></div>' +
        '<div class="pk-jackpot"><span>JACKPOT</span><b id="sd-jackpot">12,480,000</b><i>P</i></div>' +
        '<div class="sd-stage">' +
          '<div class="sd-topbar">' +
            '<div class="seatchip">' +
              '<div class="avatar sm" data-av="ai"></div>' +
              '<div class="seat-id"><b>' + G.aiName + '</b><small>AI · <b data-stack="ai">-</b>P</small></div>' +
            '</div>' +
            '<button class="rulebtn" id="sd-rankbtn" type="button">📖 족보표</button>' +
          '</div>' +
          '<div class="sd-aihand" id="sd-aihand"></div>' +
          '<div class="sd-center">' +
            '<div class="roundtag" id="sd-round">테이블 입장</div>' +
            '<div class="pk-tc">' +
              '<div class="box"><span>TOTAL</span><b id="sd-total">0</b></div>' +
              '<div class="box call"><span>CALL</span><b id="sd-call">0</b></div>' +
            '</div>' +
            '<div class="pot" id="sd-pot"><span>POT</span><b>0</b><i>P</i></div>' +
          '</div>' +
          '<div class="sd-myzone">' +
            '<div class="seatchip">' +
              '<div class="avatar sm" data-av="me"></div>' +
              '<div class="seat-id"><b>나</b><small><b data-stack="me">-</b>P</small></div>' +
            '</div>' +
            '<div class="sd-myhand" id="sd-mehand"></div>' +
            '<div class="sd-rank" id="sd-rank"></div>' +
          '</div>' +
        '</div>' +
        '<div class="actionbar" id="sd-act"></div>' +
      '</div>';
    G.root = host.querySelector('.tbl');
    var a1 = G.root.querySelector('[data-av="ai"]');
    if (a1) a1.innerHTML = T.avatar(AI_AVS[T.rand(AI_AVS.length)]);
    var a2 = G.root.querySelector('[data-av="me"]');
    if (a2) a2.innerHTML = T.avatar(0);
    idle();
  }

  function unmount() { if (G) { G.dead = true; G.done = true; } G = null; }
  function $(s) { return G && G.root ? G.root.querySelector(s) : null; }

  function idle() {
    G.busy = false; G.ctx.setBusy(false); G.done = true;
    $('#sd-pot').querySelector('b').textContent = '0';
    $('#sd-round').textContent = '테이블 입장';
    $('#sd-rank').innerHTML = '';
    $('#sd-aihand').innerHTML = '';
    $('#sd-mehand').innerHTML = '';
    G.root.querySelectorAll('[data-stack]').forEach(function (e) { e.textContent = '-'; });
    var bar = $('#sd-act');
    bar.innerHTML = '';
    bar.className = 'actionbar idle';
    var panel = T.el('div', 'intro-panel');
    panel.style.position = 'relative'; panel.style.left = 'auto'; panel.style.top = 'auto';
    panel.style.transform = 'none'; panel.style.width = '100%';
    panel.innerHTML =
      '<h4><span>' + G.room.name + '</span>' + T.fmt(G.stake) + ' P</h4>' +
      '<div class="sd-opt"><button type="button" data-var="2" class="' + (G.variant !== '3' ? 'on' : '') + '">2장 섯다</button>' +
      '<button type="button" data-var="3" class="' + (G.variant === '3' ? 'on' : '') + '">3장 섯다</button></div>' +
      '<div class="intro-row"><b>족보</b><span>38광땡 &gt; 땡 &gt; 알리 &gt; 독사 &gt; 구삥 &gt; 장삥 &gt; 장사 &gt; 세륙 &gt; 끗 &gt; 망통</span></div>' +
      '<div class="intro-row"><b>특수</b><span>독사 = 암행어사(땡 승) · 3월+7월 = 땡잡이 · 49파토는 재경기' + (G.variant === '3' ? '<br>3장 섯다: 세 장 중 가장 강한 두 장 조합으로 승부' : '') + '</span></div>';
    panel.querySelectorAll('[data-var]').forEach(function (b2) {
      b2.addEventListener('click', function () { T.sfx.click(); G.variant = b2.dataset.var; idle(); });
    });
    bar.appendChild(panel);
    bar.appendChild(T.mkBtn('패 돌리기', 'primary big', start, { sub: G.room.name + ' · ' + T.fmt(G.stake) + 'P · ' + (G.variant === '3' ? '3장' : '2장') }));
    bar.appendChild(T.el('p', 'tbl-note', '패를 쪼개 보고 베팅하세요 · 다이하면 판돈을 잃습니다'));
  }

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

  async function start() {
    var stake = G.stake;
    if (!T.ensureFunds(stake)) return;
    if (!T.spend(stake)) return;

    G.busy = true; G.ctx.setBusy(true); G.done = false;
    G.pot = 0; G.level = 0; G.round = 0; G.revealed = false;
    G.me = []; G.ai = []; G.peeks = 0;
    G.stack = { me: stake, ai: stake };
    G.roundBet = { me: 0, ai: 0 };
    $('#sd-aihand').innerHTML = '';
    $('#sd-mehand').innerHTML = '';
    $('#sd-rank').innerHTML = '';
    $('#sd-round').textContent = '카드 배분';
    G.root.querySelector('[data-stack="me"]').textContent = T.fmt(stake);
    G.root.querySelector('[data-stack="ai"]').textContent = T.fmt(stake);
    var bar = $('#sd-act');
    bar.className = 'actionbar';
    bar.innerHTML = '<div class="wait-note">패를 나눕니다…</div>';

    var deck = T.shuffle(deckSeotda());
    T.sfx.shuffle();
    await T.sleep(300); if (!G || G.dead) return;

    var nCards = G.variant === '3' ? 3 : 2;
    for (var d = 0; d < nCards; d++) {
      G.me.push(deck.pop());
      G.ai.push(deck.pop());
    }
    paint(true);
    for (var i = 0; i < nCards * 2; i++) {
      T.sfx.deal(i);
      await T.sleep(140);
      if (!G || G.dead) return;
    }
    await T.sleep(320); if (!G || G.dead) return;

    /* 패 쪼기 */
    $('#sd-round').textContent = '패 쪼기';
    var bar2 = $('#sd-act');
    bar2.innerHTML = '';
    bar2.className = 'actionbar';
    bar2.appendChild(T.el('div', 'wait-note on', '내 패 두 장을 눌러 쪼개 보세요'));
    var allBtn = T.mkBtn('한 번에 보기', 'dark', function () { peekAll(); });
    allBtn.style.flex = '0 0 42%';
    bar2.appendChild(allBtn);

    await new Promise(function (res) {
      G.handResolve = res;
      setTimeout(function () { if (G && G.handResolve) peekAll(); }, 12000);
    });
    if (!G || G.dead) return;
    G.handResolve = null;

    G.ante = Math.max(100, Math.round(stake * 0.1 / 100) * 100);
    G.unit = G.ante;
    put('me', G.ante); put('ai', G.ante);
    G.level = G.ante;
    paint();
    T.sfx.chip(2);
    $('#sd-round').textContent = '1차 베팅';
    await betting();
  }

  function evalHand(cards) {
    if (!cards || !cards.length) return { name: '-', rank: -1, note: '', kind: 'normal' };
    if (cards.length <= 2) return H.seotda(cards);
    var best = null;
    for (var i = 0; i < cards.length; i++) {
      for (var j = i + 1; j < cards.length; j++) {
        var ev = H.seotda([cards[i], cards[j]]);
        if (!best || H.seotdaCompare(ev, best) > 0) best = ev;
      }
    }
    best = best || H.seotda(cards.slice(0, 2));
    best.note = '3장 중 최고 조합' + (best.note ? ' · ' + best.note : '');
    return best;
  }

  function peekAll() {
    if (!G || G.revealed) return;
    G.revealed = true;
    paint(true);
    T.sfx.flip();
    var r = G.handResolve;
    G.handResolve = null;
    if (r) r();
  }

  function put(who, amt) {
    amt = Math.min(amt, G.stack[who]);
    if (amt <= 0) return 0;
    G.stack[who] -= amt;
    G.roundBet[who] += amt;
    G.pot += amt;
    return amt;
  }

  /* ══════════════════════ 그리기 ══════════════════════ */
  function paint(force) {
    if (!G || !G.root) return;
    var meBox = $('#sd-mehand'), aiBox = $('#sd-aihand');
    if (force) meBox.innerHTML = '';
    while (meBox.children.length < G.me.length) {
      var i = meBox.children.length;
      meBox.appendChild(T.hwatuCard(G.revealed ? G.me[i] : null, { down: !G.revealed }));
    }
    if (force || aiBox.children.length !== G.ai.length || aiBox.dataset.show !== String(!!G.showAI)) {
      aiBox.innerHTML = '';
      G.ai.forEach(function (c) {
        aiBox.appendChild(T.hwatuCard(G.showAI ? c : null, { down: !G.showAI }));
      });
      aiBox.dataset.show = String(!!G.showAI);
    }
    $('#sd-pot').querySelector('b').textContent = T.fmt(G.pot);
    var tot = document.getElementById('sd-total'); if (tot) tot.textContent = T.fmt(G.pot);
    var jp = document.getElementById('sd-jackpot'); if (jp) jp.textContent = T.fmt(12480000 + Math.floor(G.pot * 3.7));
    var cal = document.getElementById('sd-call'); if (cal) cal.textContent = T.fmt(G.level || 0);
    G.root.querySelector('[data-stack="me"]').textContent = T.fmt(G.stack.me);
    G.root.querySelector('[data-stack="ai"]').textContent = T.fmt(G.stack.ai);
    if (G.revealed && G.me.length) {
      var ev = evalHand(G.me);
      $('#sd-rank').innerHTML = '<span class="handname">' + ev.name + '</span>' +
        (ev.note ? '<small>' + ev.note + '</small>' : '');
    }
  }

  function peekHand() {
    if (!G || !G.root) return;
    if (G.revealed) return;
    $('#sd-mehand').querySelectorAll('.hw').forEach(function (n) {
      n.addEventListener('click', function () {
        if (G.revealed) return;
        T.sfx.snap();
        n.classList.add('peeking');
        setTimeout(function () { peekAll(); }, 180);
      });
    });
  }

  /* ══════════════════════ 베팅 ══════════════════════ */
  async function betting() {
    G.round++;
    var order = G.round % 2 === 1 ? ['me', 'ai'] : ['ai', 'me'];
    var guard = 0;
    $('#sd-round').textContent = (G.round === 1 ? '1차 베팅' : '2차 베팅');

    while (order.length && guard++ < 10) {
      var who = order.shift();
      var other = who === 'me' ? 'ai' : 'me';
      var toCall = Math.max(0, G.level - G.roundBet[who]);
      var canRaise = G.stack[who] > toCall + G.unit;

      if (who === 'me') {
        $('#sd-round').textContent = (G.round === 1 ? '1차 베팅' : '2차 베팅') + ' · 내 차례';
        var act = await askPlayer(toCall, canRaise);
        if (!G || G.dead) return;
        var res = apply('me', act, toCall);
        if (res === 'fold') return endEarly('ai', '다이');
        if (res === 'raise') { order = [other]; continue; }
      } else {
        await T.sleep(620 + T.rand(380));
        if (!G || G.dead) return;
        var actAi = aiAct(toCall, canRaise);
        showAiAct(actAi);
        var res2 = apply('ai', actAi, toCall);
        paint();
        if (res2 === 'fold') return endEarly('me', 'AI 다이');
        if (res2 === 'raise') { order = [other]; continue; }
      }
      paint();
      await T.sleep(240); if (!G || G.dead) return;
    }

    if (G.round < 2) {
      await T.sleep(200); if (!G || G.dead) return;
      return betting();
    }
    showdown();
  }

  function showAiAct(act) {
    if (!G || !G.root) return;
    var txt = act.type === 'fold' ? '다이' : act.type === 'raise' ? (act.kind || '하프') : act.type === 'call' ? '콜' : '체크';
    var chip = T.el('div', 'roundtag', G.aiName + ' · ' + txt);
    chip.style.position = 'absolute';
    chip.style.left = '50%'; chip.style.top = '40%'; chip.style.transform = 'translate(-50%,-50%)';
    chip.style.zIndex = 7;
    G.root.appendChild(chip);
    setTimeout(function () { chip.remove(); }, 900);
  }

  function apply(who, act, toCall) {
    if (act.type === 'fold') { T.sfx.fold(); return 'fold'; }
    if (act.type === 'check') { T.sfx.tick(); return 'check'; }
    if (act.type === 'call') { put(who, toCall); T.sfx.chip(); floatChip(who, toCall); return 'call'; }
    if (act.type === 'raise') {
      var add = toCall + (act.amount || G.unit);
      put(who, add);
      G.level = G.roundBet[who];
      T.sfx.chip(3);
      floatChip(who, add);
      return 'raise';
    }
    return 'check';
  }

  function floatChip(who, amt) {
    if (!G || !G.root) return;
    if (!amt) return;
    var el = T.el('div', 'badge-chip gold', (who === 'me' ? '+' : '-') + T.fmt(amt) + 'P');
    el.style.position = 'absolute';
    el.style.left = who === 'me' ? '22%' : '70%';
    el.style.top = '58%';
    el.style.zIndex = 7;
    el.style.animation = 'fxTxt .9s ease-out forwards';
    G.root.appendChild(el);
    setTimeout(function () { el.remove(); }, 950);
  }

  function askPlayer(toCall, canRaise) {
    return new Promise(function (resolve) {
      var bar = $('#sd-act');
      bar.innerHTML = '';
      bar.className = 'actionbar';
      var done = false;
      function a(x) { if (done) return; done = true; resolve(x); }
      var cal = document.getElementById('sd-call'); if (cal) cal.textContent = T.fmt(Math.max(0, toCall || 0));
      var room = Math.max(0, G.stack.me - toCall);
      var half = Math.min(room, Math.max(G.unit, Math.round(G.pot * 0.5 / G.unit) * G.unit));
      if (toCall <= 0) {
        bar.appendChild(T.mkBtn('체크', 'primary', function () { a({ type: 'check' }); }, { sub: '베팅 없이' }));
      } else {
        bar.appendChild(T.mkBtn('콜', 'primary', function () { a({ type: 'call' }); }, { sub: T.fmt(toCall) + 'P' }));
      }
      if (canRaise) {
        bar.appendChild(T.mkBtn('하프', 'gold', function () { a({ type: 'raise', amount: half, kind: '하프' }); }, { sub: '+' + T.fmt(half) + 'P' }));
        bar.appendChild(T.mkBtn('따당', 'dark', function () { a({ type: 'raise', amount: Math.min(room, G.unit * 2), kind: '따당' }); }, { sub: '+' + T.fmt(Math.min(room, G.unit * 2)) + 'P' }));
        bar.appendChild(T.mkBtn('풀', 'violet', function () { a({ type: 'raise', amount: Math.max(G.unit, G.stack.me - toCall), kind: '올인' }); }, { sub: '올인' }));
      }
      bar.appendChild(T.mkBtn('다이', 'red', function () { a({ type: 'fold' }); }, { sub: '포기' }));
    });
  }

  function aiAct(toCall, canRaise) {
    var ev = evalHand(G.ai);
    var s = ev.rank >= 1000 ? 0.99 : ev.rank >= 900 ? 0.96 : ev.rank >= 850 ? 0.8 : ev.rank >= 800 ? 0.48 : 0.22;
    s += Math.random() * 0.14 - 0.07;
    var bluff = Math.random() < 0.1;
    if (toCall <= 0) {
      if (s > 0.66 && canRaise && Math.random() < 0.65) return { type: 'raise', amount: G.unit, kind: '하프' };
      return { type: 'check' };
    }
    if (s < 0.3 && !bluff) return { type: 'fold' };
    if (s > 0.86 && canRaise && Math.random() < 0.5) return { type: 'raise', amount: G.unit * 2, kind: '따당' };
    if (s < 0.45 && toCall > G.stack.ai * 0.5) return { type: 'fold' };
    return { type: 'call' };
  }

  /* ══════════════════════ 결과 ══════════════════════ */
  function endEarly(winner, why) {
    G.showAI = true;
    paint(true);
    finish(winner === 'me', why, null, null);
  }

  function showdown() {
    G.showAI = true;
    G.revealed = true;
    paint(true);
    T.sfx.flip();
    var me = evalHand(G.me), ai = evalHand(G.ai);
    $('#sd-rank').innerHTML = '<span class="handname">' + me.name + (me.note ? ' · ' + me.note : '') + '</span><small>' + G.aiName + ': ' + ai.name + '</small>';
    if (me.kind === 'gwang' || me.kind === 'ttaeng' || me.name === '알리' || me.name === '독사') {
      if (window.FX) { FX.fireworks(); FX.confetti({ count: 50 }); }
      T.sfx.jackpot();
      var bn = T.el('div', 'mg-banner gold', '<span class="bn-main">' + me.name + '</span><span class="bn-sub">특수 족보</span>');
      G.root.appendChild(bn);
      setTimeout(function () { bn.remove(); }, 1600);
    }
    T.sleep(700).then(function () {
      if (!G || G.dead) return;
      /* 49파토 재경기 */
      if (me.name === '장사' && ai.name === '장사') {
        finish(null, '49파토 · 재경기', me, ai);
        return;
      }
      var cmp = H.seotdaCompare(me, ai);
      if (cmp > 0) finish(true, me.name + ' > ' + ai.name, me, ai);
      else if (cmp < 0) finish(false, me.name + ' < ' + ai.name, me, ai);
      else finish(null, me.name + ' = ' + ai.name, me, ai);
    });
  }

  function finish(win, detail, me, ai) {
    G.done = true;
    G.busy = false; G.ctx.setBusy(false);
    var stake = G.stake;
    var potShare = win === true ? G.pot : (win === null ? Math.floor(G.pot / 2) : 0);
    var payout = (G.stack.me || 0) + potShare;
    if (detail.indexOf('49파토') >= 0) payout = stake;
    var net = payout - stake;

    if (payout) T.credit(payout);
    T.record({
      game: game.id, gameName: '섯다', ico: '🌸',
      bet: stake, payout: payout, detail: detail
    });

    var receipt =
      '<div class="receipt">' +
        '<div class="rhead">정산 내역서 · ' + G.room.name + '</div>' +
        '<div class="rrow"><b>내 패</b><span>' + (me ? me.name : '-') + '</span></div>' +
        '<div class="rrow"><b>' + G.aiName + '</b><span>' + (ai ? ai.name : '다이') + '</span></div>' +
        '<div class="rrow"><b>팟</b><span>' + T.fmt(G.pot) + ' P</span></div>' +
        '<div class="rrow"><b>남은 칩 환급</b><span>' + T.fmt(G.stack.me) + ' P</span></div>' +
      '</div>';

    T.result({
      net: net,
      icon: win === true ? '🌸' : (win === null ? '🤝' : '💧'),
      title: win === true ? '한 장에 이겼습니다!' : win === null ? '무승부 · 재경기' : '아쉽습니다',
      desc: detail,
      body: receipt,
      replay: start,
      leave: idle
    });
  }

  /* ══════════════════════ 족보표 ══════════════════════ */
  function openRanks() {
    var root = document.getElementById('modal-root');
    root.innerHTML =
      '<div class="rank-modal" id="rank-modal">' +
        '<div class="rank-card">' +
          '<h3>📖 섯다 족보</h3>' +
          '<p>위쪽이 강한 족보입니다. 광땡 3종이 최강이며, 독사(1·4)는 암행어사로 땡을 이깁니다. 3·7은 땡잡이입니다.</p>' +
          '<div class="rank-grid">' +
            RANKS.map(function (r, i) {
              return '<div class="rank-row"><b>' + (i + 1) + '</b><span>' + r[0] + '</span><small>' + r[1] + '</small></div>';
            }).join('') +
          '</div>' +
          '<button class="gbtn ghost block" data-rclose type="button" style="margin-top:12px;height:44px">닫기</button>' +
        '</div>' +
      '</div>';
    var modal = root.querySelector('#rank-modal');
    requestAnimationFrame(function () { modal.classList.add('open'); });
    function close() {
      modal.classList.remove('open');
      setTimeout(function () { root.innerHTML = ''; }, 200);
    }
    root.querySelector('[data-rclose]').addEventListener('click', close);
    modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
  }

  var _mount = game.mount;
  game.mount = function (host, ctx) {
    _mount(host, ctx);
    var b = document.getElementById('sd-rankbtn');
    if (b) b.addEventListener('click', function () { T.sfx.click(); openRanks(); });
    /* 패 쪼기 리스너 */
    var mo = new MutationObserver(function () { peekHand(); });
    mo.observe(G.root.querySelector('#sd-mehand'), { childList: true });
    G.observer = mo;
    peekHand();
  };

  var _unmount = game.unmount;
  game.unmount = function () {
    if (G && G.observer) { try { G.observer.disconnect(); } catch (e) { } }
    _unmount();
  };

  T.registerGame(game);
}());
