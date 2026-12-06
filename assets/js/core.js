/* ============================================================
   TT GAMES · core.js
   지갑 · 효과음(Web Audio) · 화면 전환 · 시트 · 텔레그램 · 공용 카드 UI
   ============================================================ */
(function () {
  'use strict';

  // 진단용: 페이지 오류를 브라우저 콘솔 대신 모아 둡니다 (사용자 화면에는 영향 없음)
  window.__ttErrors = window.__ttErrors || [];
  window.addEventListener('error', function (e) {
    window.__ttErrors.push((e.message || 'error') + ' @' + (e.filename || '') + ':' + (e.lineno || 0));
  });
  window.addEventListener('unhandledrejection', function (e) {
    window.__ttErrors.push('promise: ' + (e.reason && e.reason.message ? e.reason.message : String(e.reason)));
  });

  var KEY = 'tt-games-demo-v3';
  var START_POINTS = 100000;
  var REFILL = 10000;

  var state = {
    points: START_POINTS,
    sound: true,
    history: [],
    stakes: {}
  };

  /* ---------------------------------------------------------- 저장 */
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return;
      var d = JSON.parse(raw);
      if (!d || typeof d !== 'object') return;
      if (typeof d.points === 'number' && isFinite(d.points)) state.points = Math.max(0, Math.floor(d.points));
      if (typeof d.sound === 'boolean') state.sound = d.sound;
      if (Array.isArray(d.history)) state.history = d.history.slice(0, 80);
      if (d.stakes && typeof d.stakes === 'object') state.stakes = d.stakes;
    } catch (e) { /* 저장소를 쓸 수 없는 환경 */ }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        v: 3,
        points: state.points,
        sound: state.sound,
        history: state.history.slice(0, 80),
        stakes: state.stakes
      }));
    } catch (e) { /* 저장 실패 무시 */ }
  }

  /* ---------------------------------------------------------- 유틸 */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function fmt(n) { return Math.round(Number(n) || 0).toLocaleString('ko-KR'); }
  function rand(n) { return Math.floor(Math.random() * n); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function pick(a) { return a[rand(a.length)]; }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function won(n) { return fmt(n) + ' P'; }

  /* ---------------------------------------------------------- 효과음 */
  var ac = null;
  var noiseBuf = null;

  function ctx() {
    if (!state.sound) return null;
    try {
      if (!ac) {
        var C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        ac = new C();
      }
      if (ac.state === 'suspended') ac.resume();
      return ac;
    } catch (e) { return null; }
  }

  function tone(opt) {
    var c = ctx(); if (!c) return;
    try {
      var t0 = c.currentTime + (opt.when || 0);
      var o = c.createOscillator();
      var g = c.createGain();
      o.type = opt.type || 'sine';
      o.frequency.setValueAtTime(opt.freq || 440, t0);
      if (opt.to) o.frequency.exponentialRampToValueAtTime(opt.to, t0 + (opt.dur || 0.12));
      var vol = opt.vol == null ? 0.05 : opt.vol;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + (opt.dur || 0.12));
      o.connect(g); g.connect(c.destination);
      o.start(t0); o.stop(t0 + (opt.dur || 0.12) + 0.03);
    } catch (e) { /* 무음 */ }
  }

  function noise(opt) {
    var c = ctx(); if (!c) return;
    try {
      if (!noiseBuf) {
        var len = Math.floor(c.sampleRate * 0.6);
        noiseBuf = c.createBuffer(1, len, c.sampleRate);
        var data = noiseBuf.getChannelData(0);
        for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      }
      var t0 = c.currentTime + (opt.when || 0);
      var src = c.createBufferSource();
      src.buffer = noiseBuf;
      var f = c.createBiquadFilter();
      f.type = opt.filterType || 'bandpass';
      f.frequency.setValueAtTime(opt.freq || 1400, t0);
      if (opt.to) f.frequency.exponentialRampToValueAtTime(opt.to, t0 + (opt.dur || 0.2));
      f.Q.value = opt.q == null ? 1.1 : opt.q;
      var g = c.createGain();
      var vol = opt.vol == null ? 0.06 : opt.vol;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + (opt.dur || 0.2));
      src.connect(f); f.connect(g); g.connect(c.destination);
      src.start(t0); src.stop(t0 + (opt.dur || 0.2) + 0.05);
    } catch (e) { /* 무음 */ }
  }

  var sfx = {
    click: function () { tone({ freq: 720, dur: 0.05, type: 'triangle', vol: 0.035 }); },
    tick: function () { tone({ freq: 1080, dur: 0.035, type: 'square', vol: 0.014 }); },
    flip: function () { noise({ dur: 0.09, freq: 2600, to: 700, vol: 0.05, q: 0.8 }); },
    deal: function (i) {
      noise({ dur: 0.10, freq: 2200, to: 900, vol: 0.055, when: (i || 0) * 0.055, q: 0.9 });
      tone({ freq: 300, dur: 0.05, type: 'sine', vol: 0.02, when: (i || 0) * 0.055 });
    },
    shuffle: function () {
      for (var i = 0; i < 7; i++) noise({ dur: 0.07, freq: 1800 + Math.random() * 2200, to: 900, vol: 0.045, when: i * 0.05, q: 1.6 });
    },
    chip: function (i) {
      tone({ freq: 1600 + Math.random() * 400, dur: 0.06, type: 'triangle', vol: 0.03, when: (i || 0) * 0.03 });
      noise({ dur: 0.05, freq: 4200, vol: 0.02, when: (i || 0) * 0.03, q: 3 });
    },
    coin: function () {
      tone({ freq: 880, dur: 0.09, type: 'sine', vol: 0.05 });
      tone({ freq: 1320, dur: 0.16, type: 'sine', vol: 0.045, when: 0.07 });
    },
    win: function () {
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
        tone({ freq: f, dur: 0.2, type: 'sine', vol: 0.05, when: i * 0.1 });
        tone({ freq: f / 2, dur: 0.2, type: 'triangle', vol: 0.02, when: i * 0.1 });
      });
    },
    jackpot: function () {
      [523, 659, 784, 1046, 1318, 1568].forEach(function (f, i) {
        tone({ freq: f, dur: 0.26, type: 'triangle', vol: 0.055, when: i * 0.075 });
      });
      sfx.coin();
    },
    lose: function () {
      [392, 330, 262].forEach(function (f, i) { tone({ freq: f, dur: 0.22, type: 'sine', vol: 0.042, when: i * 0.1 }); });
    },
    fold: function () { noise({ dur: 0.18, freq: 1200, to: 400, vol: 0.05 }); }
  };

  function haptic(type) {
    try {
      var tg = window.Telegram && window.Telegram.WebApp;
      if (tg && tg.HapticFeedback) {
        if (type === 'success') tg.HapticFeedback.notificationOccurred('success');
        else if (type === 'error') tg.HapticFeedback.notificationOccurred('error');
        else if (type === 'warning') tg.HapticFeedback.notificationOccurred('warning');
        else tg.HapticFeedback.impactOccurred(type || 'light');
      }
    } catch (e) { /* 무시 */ }
  }

  /* ---------------------------------------------------------- 포인트 */
  function renderPoints(animate) {
    $$('[data-points]').forEach(function (n) { n.textContent = fmt(state.points); });
    if (animate) {
      var p = document.getElementById('points');
      if (p) { p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); }
    }
  }

  function spend(n) {
    n = Math.round(n);
    if (state.points < n) return false;
    state.points -= n; save(); renderPoints(true);
    return true;
  }

  function credit(n) {
    n = Math.round(n);
    if (!n) return;
    state.points += n; save(); renderPoints(true);
  }

  function refill() {
    state.points += REFILL;
    save(); renderPoints(true);
    sfx.coin(); haptic('light');
    toast('무료 포인트 +' + fmt(REFILL) + ' P', 'gold');
  }

  function ensureFunds(n, cb) {
    if (state.points >= n) return true;
    sheet({
      icon: '🪙',
      title: '포인트가 부족합니다',
      desc: '보유 ' + won(state.points) + ' · 필요 ' + won(n) + '<br>무료 포인트를 충전하고 계속 즐기세요.',
      actions: [
        { label: '+' + fmt(REFILL) + ' P 무료 충전', cls: 'gold', onClick: function () { refill(); if (cb) cb(); } },
        { label: '닫기', cls: 'ghost' }
      ]
    });
    return false;
  }

  /* ---------------------------------------------------------- 기록 */
  function timeAgo(t) {
    var s = Math.max(1, Math.floor((Date.now() - t) / 1000));
    if (s < 60) return '방금';
    if (s < 3600) return Math.floor(s / 60) + '분 전';
    if (s < 86400) return Math.floor(s / 3600) + '시간 전';
    if (s < 86400 * 7) return Math.floor(s / 86400) + '일 전';
    return new Date(t).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' });
  }

  function record(entry) {
    entry.t = Date.now();
    state.history.unshift(entry);
    if (state.history.length > 80) state.history.length = 80;
    save();
    renderHistory();
    renderLobbyStats();
  }

  function histRow(h) {
    var net = (h.payout || 0) - (h.bet || 0);
    var cls = net > 0 ? 'up' : (net < 0 ? 'down' : 'zero');
    var sign = net > 0 ? '+' : '';
    return '<div class="hrow">' +
      '<span class="h-ico ' + (h.game || '') + '">' + (h.ico || '♠') + '</span>' +
      '<span class="h-mid"><b>' + h.gameName + '</b><small>' + (h.detail || '') + '</small></span>' +
      '<span class="h-net ' + cls + '">' + sign + fmt(net) + '<i>P</i></span>' +
      '<span class="h-time">' + timeAgo(h.t) + '</span>' +
      '</div>';
  }

  function renderHistory() {
    var list = document.getElementById('history-list');
    if (list) {
      list.innerHTML = state.history.length
        ? state.history.slice(0, 50).map(histRow).join('')
        : '<div class="empty">아직 플레이 기록이 없습니다.<br>로비에서 게임을 골라 한 판 즐겨보세요.</div>';
    }
    var sum = document.getElementById('history-summary');
    if (sum) {
      var plays = state.history.length, bet = 0, payout = 0, wins = 0;
      state.history.forEach(function (h) {
        bet += h.bet || 0; payout += h.payout || 0;
        if ((h.payout || 0) > (h.bet || 0)) wins++;
      });
      var net = payout - bet;
      sum.innerHTML =
        '<div class="sum-item"><span>플레이</span><b>' + plays + '<i>판</i></b></div>' +
        '<div class="sum-item"><span>승리</span><b>' + wins + '<i>판</i></b></div>' +
        '<div class="sum-item"><span>순손익</span><b class="' + (net > 0 ? 'up' : net < 0 ? 'down' : '') + '">' +
          (net > 0 ? '+' : '') + fmt(net) + '</b></div>';
    }
  }

  function renderLobbyStats() {
    var box = document.getElementById('lobby-stats');
    if (!box) return;
    var plays = state.history.length, wins = 0, best = 0, g = {};
    state.history.forEach(function (h) {
      var net = (h.payout || 0) - (h.bet || 0);
      if (net > 0) wins++;
      if (net > best) best = net;
      g[h.game] = (g[h.game] || 0) + 1;
    });
    var fav = Object.keys(g).sort(function (a, b) { return g[b] - g[a]; })[0];
    var favName = favorites[fav] || '-';
    box.innerHTML =
      '<div class="stat"><span>총 플레이</span><b>' + plays + '판</b></div>' +
      '<div class="stat"><span>승리</span><b>' + wins + '판</b></div>' +
      '<div class="stat"><span>최고 수익</span><b class="up">' + (best ? '+' + fmt(best) : '-') + '</b></div>' +
      '<div class="stat"><span>최애 게임</span><b>' + favName + '</b></div>';
  }

  /* ---------------------------------------------------------- 토스트 */
  var toastTimer = null;
  function toast(msg, tone) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.className = 'toast show' + (tone ? ' ' + tone : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = 'toast' + (tone ? ' ' + tone : ''); }, 1900);
  }

  /* ---------------------------------------------------------- 바텀시트 */
  function sheet(opt) {
    var root = document.getElementById('sheet');
    if (!root) return;
    var actions = opt.actions || [{ label: '확인' }];
    root.innerHTML =
      '<div class="sheet-card' + (opt.tone ? ' ' + opt.tone : '') + '">' +
        '<div class="sheet-grab"></div>' +
        (opt.icon ? '<div class="sheet-icon">' + opt.icon + '</div>' : '') +
        (opt.kicker ? '<div class="sheet-kicker">' + opt.kicker + '</div>' : '') +
        '<h3 class="sheet-title">' + opt.title + '</h3>' +
        (opt.amount != null ? '<div class="sheet-amount ' + (opt.tone || '') + '">' + opt.amount + '</div>' : '') +
        (opt.desc ? '<p class="sheet-desc">' + opt.desc + '</p>' : '') +
        (opt.body || '') +
        '<div class="sheet-btns">' +
          actions.map(function (a, i) {
            return '<button class="btn ' + (a.cls || 'ghost') + '" data-act="' + i + '" type="button">' + a.label + '</button>';
          }).join('') +
        '</div>' +
      '</div>';
    root.hidden = false;
    root.classList.remove('open');
    void root.offsetWidth;
    root.classList.add('open');

    var closed = false;
    function close() {
      if (closed) return;
      closed = true;
      root.classList.remove('open');
      setTimeout(function () { root.hidden = true; }, 220);
      if (opt.onClose) opt.onClose();
    }
    $$('[data-act]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var a = actions[Number(b.dataset.act)];
        close();
        if (a && a.onClick) setTimeout(a.onClick, 40);
      });
    });
    root.onclick = function (ev) { if (ev.target === root && opt.dismissible !== false) close(); };
    return close;
  }

  function result(opt) {
    var amount = Math.round(opt.net || 0);
    var win = amount > 0;
    var tone = opt.tone || (win ? 'win' : (amount === 0 ? 'push' : 'lose'));
    sheet({
      tone: tone,
      icon: opt.icon || (win ? '🏆' : (amount === 0 ? '🤝' : '💧')),
      kicker: opt.kicker || (win ? 'WIN' : (amount === 0 ? 'PUSH' : 'LOSE')),
      title: opt.title || (win ? '승리!' : (amount === 0 ? '무승부' : '아쉽습니다')),
      amount: (amount > 0 ? '+' : '') + fmt(amount) + ' P',
      desc: opt.desc || '',
      actions: opt.actions || [
        { label: opt.replayLabel || '한 판 더', cls: 'primary', onClick: opt.replay },
        { label: '나가기', cls: 'ghost', onClick: opt.leave }
      ]
    });
    if (win) { sfx.win(); haptic('success'); }
    else if (amount === 0) { sfx.coin(); }
    else { sfx.lose(); haptic('error'); }
  }

  /* ---------------------------------------------------------- 텔레그램 */
  function initTelegram() {
    var tg = window.Telegram && window.Telegram.WebApp;
    var nameEl = document.getElementById('who-name');
    var badgeEl = document.getElementById('who-badge');
    if (!tg) {
      if (nameEl) nameEl.textContent = '게스트';
      if (badgeEl) badgeEl.textContent = '웹';
      return null;
    }
    try {
      if (tg.ready) tg.ready();
      if (tg.expand) tg.expand();
      if (tg.setHeaderColor) tg.setHeaderColor('#05090f');
      if (tg.setBackgroundColor) tg.setBackgroundColor('#05090f');
      if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
      if (tg.enableClosingConfirmation) tg.enableClosingConfirmation();
      if (tg.requestFullscreen && tg.isVersionAtLeast && tg.isVersionAtLeast('8.0')) {
        try { tg.requestFullscreen(); } catch (e2) { /* 미지원 */ }
      }
    } catch (e) { /* 구버전 SDK */ }

    var u = tg.initDataUnsafe && tg.initDataUnsafe.user;
    if (u && (u.first_name || u.username)) {
      if (nameEl) nameEl.textContent = u.first_name || u.username;
      if (badgeEl) badgeEl.textContent = u.username ? '@' + u.username : '텔레그램';
    } else {
      if (nameEl) nameEl.textContent = '게스트';
      if (badgeEl) badgeEl.textContent = '웹';
    }
    return tg;
  }

  function fitViewport() {
    var vh = window.innerHeight;
    try {
      var tg = window.Telegram && window.Telegram.WebApp;
      if (tg && tg.viewportStableHeight) vh = tg.viewportStableHeight;
    } catch (e) { /* 무시 */ }
    document.documentElement.style.setProperty('--app-h', vh + 'px');
  }

  /* ---------------------------------------------------------- 화면 */
  var SCREENS = ['lobby', 'table', 'records', 'info'];
  var screenStack = ['lobby'];

  function showScreen(name, opts) {
    opts = opts || {};
    SCREENS.forEach(function (s) {
      var node = document.getElementById(s + '-screen');
      if (node) node.hidden = (s !== name);
    });
    $$('.tab').forEach(function (t) {
      t.classList.toggle('active', t.dataset.tab === name);
    });
    if (opts.push !== false && name !== 'table') screenStack.push(name);
    var sc = document.getElementById(name + '-screen');
    if (sc) {
      var body = $('.screen-body', sc);
      if (body) body.scrollTop = 0;
    }
    if (name === 'records') renderHistory();
    if (name === 'lobby') { renderLobbyStats(); renderPoints(); }
  }

  function tabTo(name) {
    if (name === 'table') return;
    showScreen(name);
  }

  /* ---------------------------------------------------------- 게임 레지스트리 */
  var games = {};
  var favorites = {};
  var active = null;

  function registerGame(def) {
    games[def.id] = def;
    favorites[def.id] = def.short || def.name;
    if (document.getElementById('channels')) renderChannels();
  }

  function openGame(id) {
    var def = games[id];
    if (!def) return;
    if (active && active.def.unmount) {
      try { active.def.unmount(); } catch (e) { /* 무시 */ }
    }
    var host = document.getElementById('table-body');
    host.innerHTML = '';
    var scr = document.getElementById('table-screen');
    scr.dataset.game = def.id;
    $('#tbar-name').textContent = def.name;
    $('#tbar-sub').textContent = def.sub || '';
    var strip = document.getElementById('tbar-strip');
    if (strip) strip.innerHTML = def.rule ? '<b>게임 규칙</b> ' + def.rule : '';
    showScreen('table', { push: false });
    active = { def: def, busy: false };
    def.mount(host, {
      setBusy: function (v) { if (active) active.busy = !!v; },
      setPointsLabel: function (txt) {
        var p = $('#tbar-points');
        if (p) p.textContent = txt;
      },
      leave: closeGame
    });
    sfx.click();
  }

  function closeGame(force) {
    if (!active) { showScreen('lobby'); return; }
    if (active.busy && !force) {
      sheet({
        icon: '🚪',
        title: '게임을 나갈까요?',
        desc: '진행 중인 판은 나가면 판돈을 돌려받을 수 없습니다.',
        actions: [
          { label: '계속하기', cls: 'primary' },
          { label: '나가기', cls: 'ghost', onClick: function () { leaveNow(); } }
        ]
      });
      return;
    }
    leaveNow();

    function leaveNow() {
      if (active && active.def.unmount) {
        try { active.def.abort && active.def.abort(); } catch (e) { /* 무시 */ }
        try { active.def.unmount(); } catch (e) { /* 무시 */ }
      }
      var host = document.getElementById('table-body');
      if (host) host.innerHTML = '';
      active = null;
      showScreen('lobby');
      renderPoints();
    }
  }

  /* ---------------------------------------------------------- 판돈 선택 */
  function stakePicker(opt) {
    var min = opt.min || 1000;
    var step = opt.step || 1000;
    var max = Math.min(opt.max || 100000, Math.max(min, state.points));
    var value = clamp(opt.value || opt.default || 5000, min, max);
    var wrap = el('div', 'stake-picker');
    var chipsStep = opt.chips || [1, 5, 10, 50];
    wrap.innerHTML =
      '<div class="sp-head"><span>' + (opt.label || '판돈') + '</span><small>' + (opt.hint || '한 판에 걸리는 포인트') + '</small></div>' +
      '<div class="sp-row">' +
        '<button class="sp-step" data-d="-1" type="button">−</button>' +
        '<div class="sp-value"><b>0</b><i>P</i></div>' +
        '<button class="sp-step" data-d="1" type="button">+</button>' +
      '</div>' +
      '<div class="sp-chips">' +
        chipsStep.map(function (c) { return '<button data-mult="' + c + '" type="button">×' + c + '</button>'; }).join('') +
      '</div>';
    var valEl = $('.sp-value b', wrap);

    function paint() {
      valEl.textContent = fmt(value);
      $$('[data-mult]', wrap).forEach(function (b) {
        b.classList.toggle('on', Number(b.dataset.mult) * min === value);
      });
      if (opt.onChange) opt.onChange(value);
    }
    wrap.addEventListener('click', function (ev) {
      var st = ev.target.closest('[data-d]');
      var mu = ev.target.closest('[data-mult]');
      if (st) {
        value = clamp(value + Number(st.dataset.d) * step, min, max);
        sfx.tick(); paint();
      } else if (mu) {
        value = clamp(Number(mu.dataset.mult) * min, min, max);
        sfx.chip(); paint();
      }
    });
    wrap.getValue = function () { return value; };
    wrap.setMax = function (m) { max = Math.max(min, m); value = clamp(value, min, max); paint(); };
    wrap.refresh = paint;
    paint();
    return wrap;
  }

  function updateStake(id, v) { state.stakes[id] = v; save(); }

  /* ---------------------------------------------------------- 카드 UI */
  var SUIT_GLYPH = { S: '♠', D: '♦', H: '♥', C: '♣' };

  function playingCard(card, opt) {
    opt = opt || {};
    var e = document.createElement('div');
    e.className = 'pc' + (opt.cls ? ' ' + opt.cls : '');
    if (!card || opt.down) {
      e.classList.add('back');
      e.innerHTML = '<span class="pc-back-mark">TT</span>';
      return e;
    }
    e.classList.add(card.suit === 'D' || card.suit === 'H' ? 'red' : 'black');
    if (card.joker) {
      e.classList.add('joker');
      e.innerHTML = '<span class="pc-pip">★</span><span class="pc-joker">JOKER</span>';
      return e;
    }
    var g = SUIT_GLYPH[card.suit];
    e.innerHTML =
      '<span class="pc-corner tl"><b>' + card.rank + '</b><i>' + g + '</i></span>' +
      '<span class="pc-pip">' + g + '</span>' +
      '<span class="pc-corner br"><b>' + card.rank + '</b><i>' + g + '</i></span>';
    return e;
  }

  function hwatuCard(card, opt) {
    opt = opt || {};
    var e = document.createElement('div');
    e.className = 'hw' + (opt.cls ? ' ' + opt.cls : '');
    if (!card || opt.down) {
      e.classList.add('back');
      e.innerHTML = '<span class="hw-back-mark">花</span>';
      return e;
    }
    if (window.HWATU) e.innerHTML = window.HWATU.svg(card);
    return e;
  }

  /* ---------------------------------------------------------- 공용 버튼 */
  function actionBar(host) {
    var bar = el('div', 'actions');
    host.appendChild(bar);
    return bar;
  }

  function mkBtn(label, cls, onClick, opt) {
    var b = el('button', 'act ' + (cls || ''), label);
    b.type = 'button';
    if (opt && opt.disabled) b.disabled = true;
    if (opt && opt.sub) b.innerHTML = '<b>' + label + '</b><i>' + opt.sub + '</i>';
    b.addEventListener('click', function () {
      if (b.disabled) return;
      sfx.click();
      onClick && onClick(b);
    });
    return b;
  }

  /* ---------------------------------------------------------- 초기화 */
  function init() {
    try {
      if (/[?&]reset=1/.test(location.search)) localStorage.removeItem(KEY);
    } catch (e) { /* 저장소를 쓸 수 없는 환경 */ }
    load();
    initTelegram();
    fitViewport();
    window.addEventListener('resize', fitViewport);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', fitViewport);

    renderPoints();
    renderHistory();
    renderLobbyStats();
    renderChannels();

    var refillBtn = document.getElementById('refill-btn');
    if (refillBtn) refillBtn.addEventListener('click', function () { refill(); });

    var soundBtns = $$('.sound-btn');
    function paintSound() {
      soundBtns.forEach(function (btn) {
        btn.classList.toggle('off', !state.sound);
        btn.setAttribute('aria-pressed', state.sound ? 'true' : 'false');
        btn.innerHTML = state.sound
          ? '<svg viewBox="0 0 24 24"><path d="M4 9h3l4-4v14l-4-4H4zM15.5 8.2a5 5 0 0 1 0 7.6l-1.2-1.3a3.2 3.2 0 0 0 0-5zM17.8 5.6a8.4 8.4 0 0 1 0 12.8l-1.2-1.3a6.6 6.6 0 0 0 0-10.2z"/></svg>'
          : '<svg viewBox="0 0 24 24"><path d="M4 9h3l4-4v14l-4-4H4zM16 9.4 14.6 8l6 6-1.4 1.4zM14.6 14l1.4-1.4 6 6L20.6 20z"/></svg>';
      });
    }
    soundBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.sound = !state.sound;
        save(); paintSound();
        toast(state.sound ? '효과음을 켰습니다' : '효과음을 껐습니다');
        if (state.sound) sfx.click();
      });
    });
    paintSound();

    $$('.tab').forEach(function (t) {
      t.addEventListener('click', function (ev) {
        ev.preventDefault();
        tabTo(t.dataset.tab);
      });
    });

    var backBtn = document.getElementById('tbar-back');
    if (backBtn) backBtn.addEventListener('click', function () { closeGame(false); });

    var clearBtn = document.getElementById('history-clear');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        if (!state.history.length) { toast('지울 기록이 없습니다'); return; }
        sheet({
          icon: '🧹', title: '기록을 지울까요?',
          desc: '이 기기에 저장된 기록 ' + state.history.length + '건이 삭제됩니다. 포인트는 그대로 남습니다.',
          actions: [
            { label: '기록 지우기', cls: 'danger', onClick: function () { state.history = []; save(); renderHistory(); renderLobbyStats(); toast('기록을 지웠습니다'); } },
            { label: '취소', cls: 'ghost' }
          ]
        });
      });
    }

    document.addEventListener('pointerdown', function once() {
      ctx();
      document.removeEventListener('pointerdown', once);
    });

    showScreen('lobby');
    rotateBanner();
  }

  /* ---------------------------------------------------------- 로비 채널 */
  var bannerTimer = null;
  var bannerIdx = 0;
  var BANNERS = [
    { tag: 'TT ORIGINAL', title: '세븐포커 · 블랙잭', desc: '정통 카드게임을 한 손에', tone: 'a', art: 'suits' },
    { tag: '한국 대표', title: '섯다 · 뉴맞고', desc: '화투 두 장의 승부, 열 장의 계산', tone: 'b', art: 'hwatu' },
    { tag: '캐주얼', title: '원카드 배틀', desc: 'AI와 1:1, 먼저 다 내면 승리', tone: 'c', art: 'stack' }
  ];

  function bannerArt(kind) {
    if (kind === 'hwatu' && window.HWATU) {
      return '<div class="bnr-hw">' +
        '<span>' + window.HWATU.svg({ m: 8, type: 'gwang' }) + '</span>' +
        '<span>' + window.HWATU.svg({ m: 3, type: 'gwang' }) + '</span>' +
        '</div>';
    }
    if (kind === 'stack') {
      return '<div class="bnr-stack"><i></i><i></i><i></i><b>1</b></div>';
    }
    return '<div class="bnr-suits"><i>♠</i><i>♥</i><i>♣</i><i>♦</i></div>';
  }

  function renderChannels() {
    var box = document.getElementById('channels');
    if (!box) return;
    var order = ['sevenpoker', 'blackjack', 'seotda', 'matgo', 'onecard'];
    box.innerHTML = order.map(function (id) {
      var g = games[id];
      if (!g) return '';
      var art = typeof g.art === 'function' ? g.art() : (g.art || '');
      return '<button class="chan" type="button" data-id="' + id + '" style="--tint:' + (g.tint || '#2fbf8f') + '">' +
        '<div class="chan-art">' + art +
          (g.badge ? '<span class="chan-badge">' + g.badge + '</span>' : '') +
          '<span class="chan-play">▶</span>' +
        '</div>' +
        '<div class="chan-info">' +
          '<div class="chan-name"><b>' + g.name + '</b><small>' + (g.sub || '') + '</small></div>' +
          '<p>' + (g.tagline || '') + '</p>' +
          '<div class="chan-foot"><span class="chan-stake">' + fmt(g.minStake || 1000) + 'P~</span>' +
          '<span class="chan-status"><i></i>무료 입장</span></div>' +
        '</div>' +
      '</button>';
    }).join('');

    $$('.chan', box).forEach(function (b) {
      b.addEventListener('click', function () { openGame(b.dataset.id); });
    });
  }

  function rotateBanner() {
    var box = document.getElementById('banner');
    if (!box) return;
    function paint() {
      var b = BANNERS[bannerIdx % BANNERS.length];
      box.className = 'banner tone-' + b.tone;
      box.innerHTML =
        '<div class="banner-tag">' + b.tag + '</div>' +
        '<div class="banner-title">' + b.title + '</div>' +
        '<div class="banner-desc">' + b.desc + '</div>' +
        '<div class="banner-art">' + bannerArt(b.art) + '</div>' +
        '<div class="banner-dots">' +
          BANNERS.map(function (_, i) { return '<i class="' + (i === bannerIdx % BANNERS.length ? 'on' : '') + '"></i>'; }).join('') +
        '</div>';
      bannerIdx++;
    }
    paint();
    clearInterval(bannerTimer);
    bannerTimer = setInterval(paint, 4200);
  }

  /* ---------------------------------------------------------- 공개 */
  window.TT = {
    state: state,
    REFILL: REFILL,
    $: $, $$: $$,
    fmt: fmt, won: won, rand: rand, rand_int: rand, clamp: clamp, sleep: sleep,
    shuffle: shuffle, pick: pick, el: el,
    save: save, spend: spend, credit: credit, renderPoints: renderPoints,
    refill: refill, ensureFunds: ensureFunds,
    record: record, renderHistory: renderHistory, renderLobbyStats: renderLobbyStats,
    toast: toast, sheet: sheet, result: result,
    sfx: sfx, haptic: haptic,
    registerGame: registerGame, games: games, openGame: openGame, closeGame: closeGame,
    stakePicker: stakePicker, updateStake: updateStake,
    playingCard: playingCard, hwatuCard: hwatuCard, SUIT_GLYPH: SUIT_GLYPH,
    mkBtn: mkBtn, timeAgo: timeAgo,
    showScreen: showScreen
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}());
