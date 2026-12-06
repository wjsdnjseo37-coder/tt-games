/* ============================================================
   TT GAMES · games/matgo.js — 한게임 신맞고 (1:1 AI 고스톱)
   10장씩 · 바닥 8장 · 먹은 패 4칸(광/열끗/띠/피) 실시간 진열
   뻑 · 쪽 · 따닥 · 쓸 · 폭탄 · 흔들기 · 보너스피 · 고/스톱
   피박 · 광박 · 고박 정산 내역서
   ============================================================ */
(function () {
  'use strict';
  var T = window.TT;
  var H = window.HWATU;
  var G = null;

  var AI_NAME = '한강';
  var AI_CANDIDATES = [1, 2, 4];

  var game = {
    id: 'matgo',
    name: '한게임 신맞고',
    short: '신맞고',
    sub: 'GO-STOP 1:1',
    tagline: '10장의 계산, 고·스톱의 승부',
    badge: '인기',
    live: 'AI 대전',
    tint: 'rgba(90,230,170,.55)',
    chClass: 'po-matgo',
    minStake: 1000,
    rule: '10장씩 · 바닥 8장 · 7점 이상에서 고/스톱',
    art: function () {
      return '<span class="hw-fan">' +
        '<span class="hw-mini">' + H.svg({ m: 3, type: 'gwang' }) + '</span>' +
        '<span class="hw-mini">' + H.svg({ m: 8, type: 'gwang' }) + '</span>' +
        '<span class="hw-mini">' + H.svg({ m: 1, type: 'gwang' }) + '</span>' +
        '</span>';
    },
    mount: mount,
    unmount: unmount,
    abort: function () { if (G) { G.dead = true; G.over = true; } }
  };

  /* ══════════════════════ 마운트 ══════════════════════ */
  function mount(host, ctx) {
    G = {
      host: host, ctx: ctx, dead: false, busy: false,
      room: ctx.room, stake: ctx.stake || 5000,
      meHand: [], aiHand: [], floor: [], deck: [],
      meCap: [], aiCap: [],
      meBonus: 0, aiBonus: 0,
      meGo: 0, aiGo: 0, meShake: 0, aiShake: 0,
      meLastGo: 0, aiLastGo: 0, meBomb: 0, aiBomb: 0,
      turn: 'me', over: false, extra: false,
      canPick: false, pickResolve: null,
      lastCapture: false, bbeok: null, turnNo: 0,
      speechTimer: null
    };
    host.innerHTML =
      '<div class="tbl matgo">' +
        '<div class="felt"></div><div class="woodrim"></div>' +

        '<div class="mg-top">' +
          '<div class="mg-oppo">' +
            '<div class="seatline">' +
              '<div class="seatchip">' +
                '<div class="avatar sm" data-av="ai"></div>' +
                '<div class="seat-id"><b>' + AI_NAME + '</b><small>AI · <b id="mg-aicount">10</b>장</small></div>' +
                '<div class="scoreball"><b id="mg-aiscore">0</b><i>점</i></div>' +
              '</div>' +
              '<div class="mg-backs" id="mg-aihand"></div>' +
            '</div>' +
            '<div class="mg-speech" id="mg-speech-ai">한 판 가볼까!</div>' +
          '</div>' +
          '<div class="caps" id="mg-aicaps"></div>' +
        '</div>' +

        '<div class="mg-badges" id="mg-badges"></div>' +

        '<div class="mg-stage" id="mg-stage">' +
          '<div class="mg-floor" id="mg-floor"></div>' +
          '<div class="mg-deck"><i class="b1"></i><i class="b2"></i><i class="b3"></i><b id="mg-deck">20</b><span>남은 패</span></div>' +
        '</div>' +

        '<div class="mg-myrow">' +
          '<div class="seatchip me">' +
            '<div class="avatar sm" data-av="me"></div>' +
            '<div class="seat-id"><b>나</b><small>PLAYER</small></div>' +
            '<div class="scoreball me"><b id="mg-myscore">0</b><i>점</i></div>' +
          '</div>' +
          '<div class="mg-speech me off" id="mg-speech-me"></div>' +
          '<div class="caps" id="mg-mycaps"></div>' +
        '</div>' +

        '<div class="mg-handwrap">' +
          '<div class="mg-hand" id="mg-hand"></div>' +
          '<div class="mg-caption" id="mg-caption">패를 골라 주세요</div>' +
        '</div>' +
        '<div class="actionbar" id="mg-act"></div>' +
      '</div>';
    G.root = host.querySelector('.tbl');
    var av = G.root.querySelector('[data-av="ai"]');
    if (av) av.innerHTML = T.avatar(AI_CANDIDATES[T.rand(AI_CANDIDATES.length)]);
    var avm = G.root.querySelector('[data-av="me"]');
    if (avm) avm.innerHTML = T.avatar('me');

    idle();
  }

  /* ══════════════════════ 연출 도우미 ══════════════════════ */
  function center(el) {
    if (!el) el = G && G.root;
    if (!el) return { x: 195, y: 420 };
    var r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  function impact(el) {
    if (!G || !G.root) return;
    var c = center(el || $('#mg-stage'));
    if (window.FX) {
      FX.shock(c.x, c.y, { speed: 18, w: 5 });
      FX.burst(c.x, c.y, { count: 26, speed: 6.4, size: 3.6, g: 0.28 });
      FX.gold(c.x, c.y - 10, { count: 14, w: 120 });
    }
    if (T.haptic) T.haptic('light');
    if (G.root) {
      G.root.classList.remove('shake');
      void G.root.offsetWidth;
      G.root.classList.add('shake');
      setTimeout(function () { if (G && G.root) G.root.classList.remove('shake'); }, 460);
    }
  }

  function banner(main, sub, tone) {
    if (!G || !G.root) return;
    var b = T.el('div', 'mg-banner ' + (tone || 'gold'),
      '<span class="bn-main">' + main + '</span>' + (sub ? '<span class="bn-sub">' + sub + '</span>' : ''));
    G.root.appendChild(b);
    var box = b.getBoundingClientRect();
    if (window.FX) {
      FX.burst(box.left + box.width / 2, box.top + box.height / 2, { count: 30, speed: 7, size: 4 });
      FX.gold(box.left + box.width / 2, box.top + box.height / 2, { count: 20, w: box.width });
    }
    setTimeout(function () { b.remove(); }, 1550);
  }

  function hitFx(el, strong) {
    if (!G || !G.root) return;
    var c = center(el || $('#mg-floor'));
    if (window.FX) {
      FX.burst(c.x, c.y, { count: strong ? 26 : 12, speed: strong ? 6.4 : 4, size: 3.2, g: 0.3 });
      if (strong) FX.shock(c.x, c.y, { speed: 16, w: 4 });
    }
    var n = T.el('div', 'mg-hit', '타악!');
    n.style.left = (c.x - G.root.getBoundingClientRect().left) + 'px';
    n.style.top = (c.y - G.root.getBoundingClientRect().top - 10) + 'px';
    G.root.appendChild(n);
    setTimeout(function () { n.remove(); }, 700);
  }

  function say(who, text) {
    if (!G || !G.root) return;
    var n = $(who === 'ai' ? '#mg-speech-ai' : '#mg-speech-me');
    if (!n) return;
    n.textContent = text;
    n.classList.remove('off');
    clearTimeout(G.speechTimer);
    G.speechTimer = setTimeout(function () { if (n) n.classList.add('off'); }, 2100);
  }

  function unmount() { if (G) { G.dead = true; G.over = true; } G = null; }
  function $(s) { return G && G.root ? G.root.querySelector(s) : null; }

  /* ══════════════════════ 대기 · 시작 ══════════════════════ */
  function idle() {
    G.busy = false; G.ctx.setBusy(false); G.over = true; G.canPick = false;
    $('#mg-floor').innerHTML = '';
    $('#mg-hand').innerHTML = '';
    $('#mg-aihand').innerHTML = '';
    $('#mg-aicaps').innerHTML = '';
    $('#mg-mycaps').innerHTML = '';
    $('#mg-badges').innerHTML = '';
    $('#mg-aiscore').textContent = '0';
    $('#mg-myscore').textContent = '0';
    $('#mg-deck').textContent = '20';
    $('#mg-aicount').textContent = '10';
    $('#mg-caption').textContent = '경기장에 입장했습니다';
    say('ai', '한 판 가볼까!');

    var bar = $('#mg-act');
    bar.innerHTML = '';
    bar.className = 'actionbar idle';
    var panel = T.el('div', 'intro-panel');
    panel.style.position = 'relative';
    panel.style.left = 'auto'; panel.style.top = 'auto'; panel.style.transform = 'none';
    panel.style.width = '100%';
    panel.innerHTML =
      '<h4><span>' + G.room.name + '</span>' + T.fmt(G.stake) + ' P</h4>' +
      '<div class="intro-row"><b>고스톱</b><span>10장씩 나누고 바닥 8장 · 7점 이상에서 고/스톱</span></div>' +
      '<div class="intro-row"><b>족보</b><span>광 3장 3점 · 열끗 5장 1점 · 고도리 5점 · 띠 5장 1점 · 피 10장 1점</span></div>' +
      '<div class="intro-row"><b>특수</b><span>뻑 · 쪽 · 따닥 · 쓸 · 폭탄 · 흔들기 · 피박/광박</span></div>';
    bar.appendChild(panel);
    bar.appendChild(T.mkBtn('판 시작', 'primary big', start, { sub: G.room.name + ' · ' + T.fmt(G.stake) + 'P' }));
    bar.appendChild(T.el('p', 'tbl-note', '무료 가상 포인트로 즐기는 연습 대국입니다'));
  }

  async function start() {
    var stake = G.stake;
    if (!T.ensureFunds(stake)) return;
    if (!T.spend(stake)) return;

    G.busy = true; G.ctx.setBusy(true); G.over = false;
    G.meCap = []; G.aiCap = []; G.meBonus = 0; G.aiBonus = 0;
    G.meGo = 0; G.aiGo = 0; G.meShake = 0; G.aiShake = 0;
    G.meLastGo = 0; G.aiLastGo = 0; G.meBomb = 0; G.aiBomb = 0; G.extra = false; G.lastCapture = false; G.bbeok = null; G.turnNo = 0;

    var bar = $('#mg-act');
    bar.className = 'actionbar';
    bar.innerHTML = '<div class="wait-note">패를 섞습니다…</div>';
    $('#mg-caption').textContent = '패 나누는 중';

    var deck = T.shuffle(H.deck());
    G.meHand = deck.splice(0, 10);
    G.aiHand = deck.splice(0, 10);
    G.floor = deck.splice(0, 8);
    G.deck = deck;
    G.turn = 'me';

    T.sfx.shuffle();
    renderAll();
    await T.sleep(360); if (!G || G.dead) return;
    for (var i = 0; i < 8; i++) {
      T.sfx.deal(i % 4);
      await T.sleep(55);
      if (!G || G.dead) return;
    }
    await T.sleep(220); if (!G || G.dead) return;
    T.sfx.snap();
    $('#mg-caption').textContent = '내 차례 · 낼 패를 고르세요';
    loop();
  }

  /* ══════════════════════ 진행 ══════════════════════ */
  async function loop() {
    while (G && !G.over && !G.dead) {
      G.extra = false;
      await playTurn(G.turn);
      if (!G || G.over || G.dead) return;
      if (G.extra) {
        await T.sleep(260);
        continue;
      }
      await afterTurn(G.turn);
      if (!G || G.over || G.dead) return;
      if (G.deck.length === 0 && (!G.meHand.length || !G.aiHand.length)) {
        endGame(null, '패가 모두 떨어졌습니다');
        return;
      }
      G.turn = G.turn === 'me' ? 'ai' : 'me';
      await T.sleep(240);
    }
  }

  async function playTurn(who) {
    G.turnNo++;
    if (who === 'me') {
      if (!G.meHand.length) return;
      setTurnUI('me');
      var card = await waitPick();
      if (!G || G.dead || G.over) return;
      if (!card) return;
      if (card.bomb) {
        G.canPick = false;
        await doBomb(card.bomb);
        if (!G || G.dead || G.over) return;
        await flipCard('me');
        return;
      }
      await layCard('me', card);
    } else {
      setTurnUI('ai');
      await T.sleep(560 + T.rand(420));
      if (!G || G.dead || G.over) return;
      if (!G.aiHand.length) return;
      var aic = aiChoose();
      if (!aic) return;
      await layCard('ai', aic);
    }
    if (!G || G.dead || G.over) return;
    await flipCard(who);
  }

  function setTurnUI(who) {
    var bar = $('#mg-act');
    bar.innerHTML = '';
    bar.className = 'actionbar';
    if (who === 'me') {
      $('#mg-caption').textContent = '낼 패를 고르세요';
      var groups = handGroups();
      var notes = [];
      if (groups.shake) notes.push('흔들기 가능');
      if (groups.bomb) notes.push('폭탄 가능');
      bar.innerHTML = '<div class="wait-note on">' + (notes.length ? notes.join(' · ') + ' · 패를 고르세요' : '바닥의 같은 월 패를 노려보세요') + '</div>';
      if (groups.shake) {
        var hb = T.mkBtn('흔들기', 'gold', function () { declareShake(groups.shake); }, { sub: '이길 때 배당 2배' });
        hb.style.flex = '0 0 33%';
        bar.appendChild(hb);
      }
      if (groups.bomb) {
        var bb = T.mkBtn('폭탄', 'red', function () {
          if (!G.canPick || !G.pickResolve) return;
          G.canPick = false;
          var r = G.pickResolve;
          G.pickResolve = null;
          r({ bomb: groups.bomb });
        }, { sub: '3장 한꺼번에' });
        bb.style.flex = '0 0 33%';
        bar.appendChild(bb);
      }
    } else {
      $('#mg-caption').textContent = AI_NAME + '이(가) 생각 중…';
      bar.innerHTML = '<div class="wait-note">' + AI_NAME + '의 차례입니다…</div>';
    }
    renderHand();
  }

  function handGroups() {
    var m = {};
    G.meHand.forEach(function (c) { (m[c.m] = m[c.m] || []).push(c); });
    var shake = null, bomb = null;
    Object.keys(m).forEach(function (k) {
      if (m[k].length >= 3) {
        if (!bomb) bomb = m[k].slice(0, 3);
        if (!shake) shake = m[k][0];
      }
    });
    return { shake: shake, bomb: bomb, map: m };
  }

  function declareShake(card) {
    if (G.over || !G.canPick) return;
    G.meShake++;
    T.sfx.go();
    banner('흔들기!', '이길 때 배당 2배', 'gold');
    impact($('#mg-hand'));
    say('me', '흔들기!');
    T.toast('흔들기 선언 · 이번 판 승리 시 배당 2배', 'gold');
    paintBadges();
    var bar = $('#mg-act');
    bar.innerHTML = '<div class="wait-note on">흔들기 완료 · 낼 패를 고르세요</div>';
  }

  /* ══════════════════════ 패 내기 ══════════════════════ */
  async function layCard(who, card, silent) {
    var hand = who === 'me' ? G.meHand : G.aiHand;
    var cap = who === 'me' ? G.meCap : G.aiCap;
    var i = hand.indexOf(card);
    if (i < 0) return;
    var fromEl = null;
    if (who === 'me') {
      fromEl = $('#mg-hand .hw[data-id="' + card.id + '"]');
    } else {
      fromEl = $('#mg-aihand');
    }
    var stage = $('#mg-stage');
    var cardEl = T.hwatuCard(card);

    hand.splice(i, 1);
    renderHand();
    renderAiHand();

    if (fromEl && stage) await T.fx.fly(fromEl, stage, cardEl);
    T.sfx.snap(who === 'me' ? 0 : 1);
    if (!G || G.dead) return;

    var same = G.floor.filter(function (f) { return f.m === card.m; });

    if (same.length >= 3) {
      /* 쪽 · 상대가 뻑 낸 3장을 4번째로 쓸어 먹기 */
      same.forEach(function (f) { G.floor.splice(G.floor.indexOf(f), 1); cap.push(f); });
      cap.push(card);
      G.meBonus += (who === 'me' ? 1 : 0);
      G.bbeok = null;
      banner('쪽!', '4장 쓸기 · 보너스 1점', 'gold');
      impact();
      T.sfx.jackpot();
      say(who, '쪽!');
      G.extra = true;
      addScore(who, 1);
    } else if (same.length === 2) {
      /* 뻑 · 3장이 바닥에 남는다 */
      G.floor.push(card);
      G.bbeok = card.m;
      banner('뻑!', card.m + '월 3장', 'red');
      impact($('.mg-floor'));
      T.sfx.snap(2);
      say(who, '뻑!');
    } else if (same.length === 1) {
      var f = same[0];
      G.floor.splice(G.floor.indexOf(f), 1);
      cap.push(f); cap.push(card);
      captureFx(who, 2);
      G.lastCapture = true;
    } else {
      G.floor.push(card);
      G.lastCapture = false;
    }
    renderFloor();
    paintScores();
    hitFx($('#mg-floor'), same.length >= 1);

    if (same.length >= 1 && same.length < 3) {
      /* 쓸 · 같은 월 4장을 한 번에 다 모은 경우 */
      var mine = cap.filter(function (c) { return c.m === card.m; });
      if (mine.length === 4 && same.length === 1) {
        G.extra = true;
        T.fx.text('쓸!', 'gold');
        addScore(who, 1);
        flash(who, '쓸! ' + card.m + '월 4장');
      }
    }
    await T.sleep(240);
  }

  function captureFx(who, n) {
    T.sfx.chip(Math.min(n, 4));
    impact($('#mg-stage'));
    if (who === 'me') { say('me', ['좋아!', '먹었다!', '한 장 더!'][T.rand(3)]); }
    else { say('ai', ['앗!', '이런…', '제법인데?'][T.rand(3)]); }
  }

  async function flipCard(who) {
    if (!G.deck.length) return;
    var top = G.deck.pop();
    var deckEl = $('.mg-deck');
    var stage = $('#mg-stage');
    var cardEl = T.hwatuCard(top);
    if (deckEl && stage) await T.fx.fly(deckEl, stage, cardEl);
    T.sfx.flip();
    if (!G || G.dead) return;

    var cap = who === 'me' ? G.meCap : G.aiCap;
    var same = G.floor.filter(function (f) { return f.m === top.m; });
    var captured = false;

    if (same.length >= 2) {
      same.forEach(function (f) { G.floor.splice(G.floor.indexOf(f), 1); cap.push(f); });
      cap.push(top);
      captured = true;
      banner('뻑 먹기!', '바닥 3장 싹쓸이', 'gold');
    } else if (same.length === 1) {
      var f = same[0];
      G.floor.splice(G.floor.indexOf(f), 1);
      cap.push(f); cap.push(top);
      captured = true;
      if (G.lastCapture) {
        /* 따닥 · 낸 패와 뒤집은 패로 연속 두 번 먹기 */
        G.extra = true;
        banner('따닥!', '한 번 더 · 보너스 1점', 'gold');
        impact();
        addScore(who, 1);
        G.lastCapture = false;
      }
    } else {
      G.floor.push(top);
      G.lastCapture = false;
    }
    if (captured) {
      captureFx(who, same.length + 1);
      await T.sleep(160);
    }
    renderFloor(true);
    paintScores();
    G.lastCapture = captured || G.lastCapture;
    await T.sleep(200);
  }

  function addScore(who, n) {
    if (who === 'me') G.meBonus += n; else G.aiBonus += n;
  }

  function flash(who, text) {
    if (!G || !G.root) return;
    var box = T.el('div', 'mg-ribbon', text);
    box.style.color = who === 'me' ? '#c9ffe6' : '#ffd2d8';
    G.root.appendChild(box);
    setTimeout(function () { box.remove(); }, 1100);
  }

  /* ══════════════════════ AI ══════════════════════ */
  function aiChoose() {
    var best = null, bestVal = -1e9;
    G.aiHand.forEach(function (c) {
      var same = G.floor.filter(function (f) { return f.m === c.m; });
      var v;
      if (same.length >= 2) v = 30 + c.m;
      else if (same.length === 1) v = 16 + cardValue(c) * 2 + cardValue(same[0]) * 2;
      else v = -cardValue(c) * 3 - (c.type === 'gwang' ? 2 : 0);
      v += Math.random() * 1.2;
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

  /* ══════════════════════ 고 · 스톱 ══════════════════════ */
  async function afterTurn(who) {
    if (!G || G.over || G.dead) return;
    var s = scoreOf(who);
    if (who === 'me') {
      if (s.total >= 7 && s.total > G.meLastGo) {
        var pick = await askGoStop(s);
        if (!G || G.dead) return;
        if (pick === 'stop') { endGame('me', '스톱'); return; }
        G.meGo++;
        G.meLastGo = s.total;
        T.sfx.go();
        banner('고!', '배당 ×' + Math.pow(2, G.meGo + 1), 'gold');
        impact();
        say('me', '고!');
        paintBadges();
        await T.sleep(420);
      }
    } else {
      if (s.total >= 7 && s.total > G.aiLastGo) {
        var stopAt = 9 + (G.aiGo >= 1 ? 1 : 0);
        var willStop = s.total >= stopAt || G.aiGo >= 2 || Math.random() < 0.42;
        if (willStop) { endGame('ai', AI_NAME + ' 스톱'); return; }
        G.aiGo++;
        G.aiLastGo = s.total;
        T.sfx.go();
        banner(AI_NAME + ' 고!', '상대가 고를 외쳤습니다', 'red');
        say('ai', '고!');
        paintBadges();
        await T.sleep(430);
      }
    }
  }

  function askGoStop(score) {
    return new Promise(function (resolve) {
      var root = document.getElementById('modal-root');
      var nextMult = Math.pow(2, G.meGo + 1);
      var expectNow = Math.round((G.stake * 2 + G.stake * 0.15 * Math.max(0, score.total - 7)) * Math.pow(2, G.meGo) * Math.pow(2, G.meShake));
      var expectGo = Math.round((G.stake * 2 + G.stake * 0.15 * Math.max(0, score.total - 7)) * nextMult * Math.pow(2, G.meShake));
      root.innerHTML =
        '<div class="gs-modal" id="gs-modal">' +
          '<div class="gs-card">' +
            '<div class="gs-head"><b>GO · STOP</b></div>' +
            '<div class="gs-score"><b>' + score.total + '</b><i>점</i></div>' +
            '<div class="gs-items">' + score.items.map(function (i) { return '<span>' + i.label + ' ' + i.pts + '점</span>'; }).join('') + '</div>' +
            '<div class="gs-calc">' +
              '<div class="row"><span>지금 스톱하면</span><b>+' + T.fmt(expectNow) + ' P</b></div>' +
              '<div class="row"><span>한 번 더 고 하면</span><b>+' + T.fmt(expectGo) + ' P</b></div>' +
              '<div class="row"><span>현재 배당</span><b>×' + Math.pow(2, G.meGo) + (G.meShake ? ' · 흔들기 ×' + Math.pow(2, G.meShake) : '') + '</b></div>' +
            '</div>' +
            '<div class="gs-btns">' +
              '<button class="gbtn gold" data-gs="go" type="button"><span class="bi"><b>고</b><i>계속 · 배당 ×' + nextMult + '</i></span></button>' +
              '<button class="gbtn primary" data-gs="stop" type="button"><span class="bi"><b>스톱</b><i>지금 정산</i></span></button>' +
            '</div>' +
            '<p class="gs-note">고를 할 때마다 정산 배당이 2배가 됩니다.<br>고 선언 후 지면 상대에게 고박이 적용됩니다.</p>' +
          '</div>' +
        '</div>';
      var modal = root.querySelector('#gs-modal');
      requestAnimationFrame(function () { modal.classList.add('open'); });
      var done = false;
      function answer(v) {
        if (done) return;
        done = true;
        modal.classList.remove('open');
        setTimeout(function () { root.innerHTML = ''; }, 200);
        resolve(v);
      }
      root.querySelectorAll('[data-gs]').forEach(function (b) {
        b.addEventListener('click', function () { T.sfx.click(); answer(b.dataset.gs); });
      });
    });
  }

  /* ══════════════════════ 점수 ══════════════════════ */
  function scoreOf(who) {
    var caps = who === 'me' ? G.meCap : G.aiCap;
    var bonus = who === 'me' ? G.meBonus : G.aiBonus;
    var s = H.matgoScore(caps);
    var total = s.total + bonus;
    var items = s.items.slice();
    if (bonus) items.push({ label: '특수 보너스', pts: bonus });
    return { total: total, items: items, base: s, gwang: s.gwang, yeol: s.yeol, tti: s.tti, pi: s.pi };
  }

  function paintScores() {
    if (!G || !G.root) return;
    if (!G || !G.root) return;
    var ms = scoreOf('me'), as = scoreOf('ai');
    var me = $('#mg-myscore'), ai = $('#mg-aiscore');
    if (me) me.textContent = ms.total;
    if (ai) ai.textContent = as.total;
    renderCaps('#mg-mycaps', G.meCap, ms);
    renderCaps('#mg-aicaps', G.aiCap, as);
  }

  /* ══════════════════════ 종료 · 정산 ══════════════════════ */
  function endGame(stopper, reason) {
    if (G.over) return;
    G.over = true; G.busy = false; G.ctx.setBusy(false); G.canPick = false;
    G.pickResolve = null;
    var bar = $('#mg-act');
    bar.innerHTML = '<div class="wait-note">정산 중…</div>';
    bar.className = 'actionbar';

    var ms = scoreOf('me'), as = scoreOf('ai');
    var win = null;
    if (stopper === 'me') win = true;
    else if (stopper === 'ai') win = false;
    else win = ms.total > as.total ? true : (ms.total < as.total ? false : null);
    if (win === true && ms.total < 7 && !stopper) win = null;
    if (win === false && as.total < 7 && !stopper) win = null;
    if (stopper === 'me' && ms.total < 7) win = null;

    var lines = [];
    var payout = 0;
    var mult = 1;
    var parks = [];

    if (win === true) {
      if (ms.gwang >= 3) { mult *= 2; parks.push({ label: '광박', val: '×2', why: '광 ' + ms.gwang + '장' }); }
      if (ms.pi >= 10) { mult *= 2; parks.push({ label: '피박', val: '×2', why: '피 ' + ms.pi + '점' }); }
      if (G.aiGo > 0) { mult *= Math.pow(2, G.aiGo); parks.push({ label: '고박', val: '×' + Math.pow(2, G.aiGo), why: '상대 고 ' + G.aiGo + '회' }); }
      if (G.meGo > 0) { mult *= Math.pow(2, G.meGo); parks.push({ label: '고 배당', val: '×' + Math.pow(2, G.meGo), why: '내 고 ' + G.meGo + '회' }); }
      if (G.meShake > 0) { mult *= Math.pow(2, G.meShake); parks.push({ label: '흔들기', val: '×' + Math.pow(2, G.meShake), why: '흔들기 ' + G.meShake + '회' }); }
      var base = G.stake * 2;
      var bonusPts = Math.round(G.stake * 0.15 * Math.max(0, ms.total - 7));
      payout = Math.min(Math.round((base + bonusPts) * mult), G.stake * 8);
      payout = Math.max(payout, G.stake + 100);
      lines.push({ label: '승리 기본 (판돈 ×2)', val: '+' + T.fmt(base) });
      if (bonusPts) lines.push({ label: '점수 보너스 (' + ms.total + '점)', val: '+' + T.fmt(bonusPts) });
      parks.forEach(function (p) { lines.push({ label: p.label + ' · ' + p.why, val: p.val }); });
    } else if (win === null) {
      payout = G.stake;
      lines.push({ label: '무승부 · 나가리', val: '판돈 반환' });
    } else {
      payout = 0;
      lines.push({ label: '패배', val: '-' + T.fmt(G.stake) });
      if (G.meGo > 0) lines.push({ label: '멍따 · 고 선언 후 패배', val: '정산 없음' });
    }

    if (payout) T.credit(payout);
    T.record({
      game: game.id, gameName: '신맞고', ico: '🌺',
      bet: G.stake, payout: payout,
      detail: '나 ' + ms.total + '점 vs AI ' + as.total + '점' + (G.meGo ? ' · 고 ' + G.meGo : '') + (stopper ? ' · ' + reason : '')
    });

    $('#mg-caption').textContent = reason;
    var receipt =
      '<div class="receipt">' +
        '<div class="rhead">정산 내역서 · ' + G.room.name + '</div>' +
        '<div class="rrow"><b>나</b><span>' + ms.total + '점</span></div>' +
        '<div class="rrow"><b>' + AI_NAME + '</b><span>' + as.total + '점</span></div>' +
        lines.map(function (l) {
          return '<div class="rrow' + (l.val.charAt(0) === '-' ? ' minus' : '') + '"><b>' + l.label + '</b><span>' + l.val + '</span></div>';
        }).join('') +
        '<div class="rrow"><b>건 판돈</b><span>' + T.fmt(G.stake) + ' P</span></div>' +
        '<div class="rrow"><b>배당 배수</b><span>×' + mult + '</span></div>' +
        '<div class="rrow"><b>최종 정산 (순이익)</b><span>' + ((payout - G.stake) > 0 ? '+' : '') + T.fmt(payout - G.stake) + ' P</span></div>' +
      '</div>';

    setTimeout(function () {
      if (!G || G.dead) return;
      T.result({
        net: payout - G.stake,
        icon: win === true ? '🌺' : (win === null ? '🤝' : '💧'),
        title: win === true ? '이겼습니다!' : win === null ? '무승부 (나가리)' : '아쉽습니다',
        desc: '나 <b>' + ms.total + '점</b> · ' + AI_NAME + ' <b>' + as.total + '점</b>' +
          (G.meGo ? '<br>고 ' + G.meGo + '회 · 흔들기 ' + G.meShake + '회' : ''),
        body: receipt,
        replay: function () { start(); },
        leave: function () { idle(); }
      });
      if (win === true) {
        if (window.FX) FX.confetti({ count: 80 });
        if (G.meShake || ms.total >= 10) T.sfx.jackpot();
      }
    }, 520);
  }

  /* ══════════════════════ 그리기 ══════════════════════ */
  function renderFloor(pop) {
    if (!G || !G.root) return;
    var box = $('#mg-floor');
    if (!box) return;
    box.innerHTML = '';
    var canMonths = {};
    if (G.canPick) G.meHand.forEach(function (c) { canMonths[c.m] = true; });
    G.floor.forEach(function (c) {
      var n = T.hwatuCard(c, { cls: 'fl' + (canMonths[c.m] ? ' hint' : '') + (G.bbeok === c.m ? ' same' : '') });
      n.dataset.id = c.id;
      box.appendChild(n);
    });
    var d = $('#mg-deck');
    if (d) d.textContent = G.deck.length;
  }

  function renderHand() {
    if (!G || !G.root) return;
    var box = $('#mg-hand');
    if (!box) return;
    box.innerHTML = '';
    var n = G.meHand.length;
    G.meHand.forEach(function (c, i) {
      var matched = G.floor.some(function (f) { return f.m === c.m; });
      var node = T.hwatuCard(c, { cls: (G.canPick && matched ? 'can' : '') });
      node.dataset.id = c.id;
      void n; void i;
      node.addEventListener('click', function () {
        if (!G.canPick || !G.pickResolve) return;
        T.sfx.tap ? T.sfx.tap() : T.sfx.deal();
        node.classList.add('picked');
        var r = G.pickResolve;
        G.pickResolve = null; G.canPick = false;
        r(c);
      });
      box.appendChild(node);
    });
    var ac = $('#mg-aicount');
    if (ac) ac.textContent = G.aiHand.length;
  }

  function renderAiHand() {
    if (!G || !G.root) return;
    var box = $('#mg-aihand');
    if (!box) return;
    box.innerHTML = '';
    for (var i = 0; i < G.aiHand.length; i++) {
      box.appendChild(T.hwatuCard(null, { down: true }));
    }
  }

  function renderCaps(sel, cards, score) {
    if (!G || !G.root) return;
    var box = $(sel);
    if (!box) return;
    var groups = { gwang: [], yeol: [], tti: [], pi: [] };
    cards.forEach(function (c) {
      if (c.type === 'ssangpi') groups.pi.push(c);
      else if (groups[c.type]) groups[c.type].push(c);
    });
    var defs = [
      { k: 'gwang', label: '광', cls: 'g', count: score.gwang },
      { k: 'yeol', label: '열끗', cls: 'y', count: score.yeol },
      { k: 'tti', label: '띠', cls: 't', count: score.tti },
      { k: 'pi', label: '피', cls: 'p', count: score.pi }
    ];
    box.innerHTML = defs.map(function (d) {
      var list = groups[d.k];
      var shown = list.slice(-3);
      var minis = shown.map(function (c, i) {
        return '<span class="hw-mini" style="top:' + (i * 5) + 'px">' + H.svg(c) + '</span>';
      }).join('');
      return '<div class="cap-col">' +
        '<span class="cl ' + d.cls + '">' + d.label + '</span>' +
        '<span class="pile">' + minis + '</span>' +
        (d.count ? '<b class="cnt">' + d.count + '</b>' : '') +
        '</div>';
    }).join('');
    box.classList.toggle('empty-ghost', !cards.length);
  }

  function paintBadges() {
    if (!G || !G.root) return;
    var box = $('#mg-badges');
    if (!box) return;
    var out = '';
    if (G.meGo) out += '<span class="badge-chip gold">고 ×' + Math.pow(2, G.meGo) + '</span>';
    if (G.meShake) out += '<span class="badge-chip red">흔들기 ×' + G.meShake + '</span>';
    if (G.meBomb) out += '<span class="badge-chip red">폭탄 ×' + G.meBomb + '</span>';
    if (G.bbeok) out += '<span class="badge-chip dark">뻑 ' + G.bbeok + '월</span>';
    box.innerHTML = out;
  }

  function renderAll() {
    renderFloor();
    renderHand();
    renderAiHand();
    paintScores();
    paintBadges();
    var d = $('#mg-deck');
    if (d) d.textContent = G.deck.length;
  }

  function waitPick() {
    return new Promise(function (resolve) {
      G.canPick = true;
      G.pickResolve = resolve;
      renderHand();
      renderFloor();
    });
  }

  /* ══════════════════════ 폭탄 ══════════════════════ */
  async function doBomb(cards) {
    if (G.over || !cards || cards.length < 3) return;
    var m = cards[0].m;
    var bar = $('#mg-act');
    bar.innerHTML = '<div class="wait-note on">폭탄! ' + m + '월 3장을 한꺼번에 냅니다</div>';
    banner('폭탄!', m + '월 3장 한꺼번에', 'gold');
    impact();
    if (window.FX) FX.fireworks({ spots: [[120, 300], [270, 260], [195, 400]] });
    T.sfx.jackpot();

    cards.forEach(function (c) {
      var i = G.meHand.indexOf(c);
      if (i >= 0) G.meHand.splice(i, 1);
    });
    var same = G.floor.filter(function (f) { return f.m === m; });
    same.forEach(function (f) { G.floor.splice(G.floor.indexOf(f), 1); G.meCap.push(f); });
    cards.forEach(function (c) { G.meCap.push(c); });
    G.meBonus += 1;
    G.meBomb++;
    renderAll();
    say('me', '폭탄!');
    await T.sleep(600);
    if (!G || G.dead) return;

    if (G.deck.length) {
      var extra = G.deck.pop();
      G.meHand.push(extra);
      T.sfx.deal();
      renderHand();
      T.toast('폭탄 보너스 패 1장');
    }
    await T.sleep(300);
    if (!G || G.dead) return;
  }

  T.registerGame(game);
}());
