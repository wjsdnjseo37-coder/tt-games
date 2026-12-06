/* ============================================================
   TT GAMES · core.js
   지갑(가상 포인트) · 효과음(Web Audio) · 화면 전환 · 시트 · 경기장 선택
   아바타 · 연출(fx) · 텔레그램 · 공용 카드 UI
   ============================================================ */
(function () {
  'use strict';

  window.__ttErrors = window.__ttErrors || [];
  window.addEventListener('error', function (e) {
    window.__ttErrors.push((e.message || 'error') + ' @' + (e.filename || '') + ':' + (e.lineno || 0));
  });
  window.addEventListener('unhandledrejection', function (e) {
    window.__ttErrors.push('promise: ' + (e.reason && e.reason.message ? e.reason.message : String(e.reason)));
  });

  var KEY = 'tt-games-hangame-v4';
  var START_POINTS = 100000;
  var REFILL = 10000;

  var state = {
    points: START_POINTS,
    sound: true,
    history: [],
    stakes: {},
    lastAttend: '',
    attendStreak: 0,
    missionClaimed: ''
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
      if (Array.isArray(d.history)) state.history = d.history.slice(0, 100);
      if (d.stakes && typeof d.stakes === 'object') state.stakes = d.stakes;
      if (typeof d.lastAttend === 'string') state.lastAttend = d.lastAttend;
      if (typeof d.attendStreak === 'number') state.attendStreak = d.attendStreak;
      if (typeof d.missionClaimed === 'string') state.missionClaimed = d.missionClaimed;
    } catch (e) { /* 저장소 사용 불가 */ }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        v: 4,
        points: state.points,
        sound: state.sound,
        history: state.history.slice(0, 100),
        stakes: state.stakes,
        lastAttend: state.lastAttend,
        attendStreak: state.attendStreak,
        missionClaimed: state.missionClaimed
      }));
    } catch (e) { /* 무시 */ }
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
  function dateKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }

  /* ---------------------------------------------------------- 아바타 */
  var AVATARS = [
    { bg: ['#2f6d9e', '#12304a'], hair: '#241a14', skin: '#f6d2ae', shirt: '#e0495a', style: 'short', lip: '#c0574f' },
    { bg: ['#5b4a9e', '#221a45'], hair: '#3a2114', skin: '#f9dcc0', shirt: '#3c7fd1', style: 'bob', lip: '#cf6b72' },
    { bg: ['#2f8b6c', '#0e3a2b'], hair: '#141414', skin: '#efc79f', shirt: '#e8b23c', style: 'cap', lip: '#b95b54' },
    { bg: ['#9e4a3f', '#3d1712'], hair: '#4a2d1c', skin: '#f7d6b8', shirt: '#2f8b6c', style: 'long', lip: '#cc5f68' },
    { bg: ['#3e6f9e', '#0f2740'], hair: '#1d1d22', skin: '#f3cba6', shirt: '#6d5bbf', style: 'side', lip: '#bd5d5b' },
    { bg: ['#7a5c1f', '#2e2006'], hair: '#2b1a10', skin: '#f8dcbe', shirt: '#d9534f', style: 'short', lip: '#c4615a' }
  ];

  function avatarSvg(seed) {
    var i = typeof seed === 'number' ? seed % AVATARS.length : Math.abs(String(seed || '').split('').reduce(function (a, c) { return a + c.charCodeAt(0); }, 0)) % AVATARS.length;
    var p = AVATARS[i];
    var hair = '';
    if (p.style === 'bob') {
      hair = '<path d="M13 30c-1-12 7-21 19-21s20 9 19 21c-1 6 1 12 3 15-3 1-6-1-7-5-2 2-4 3-6 3 3-3 4-8 4-13 0-8-5-13-13-13s-13 5-13 13c0 5 1 10 4 13-2 0-4-1-6-3-1 4-4 6-7 5 2-3 4-9 3-15z" fill="' + p.hair + '"/>';
    } else if (p.style === 'long') {
      hair = '<path d="M12 34c0-14 8-24 20-24s20 10 20 24c0 9 3 16 5 20-4 2-8 0-10-4-3 3-8 5-15 5s-12-2-15-5c-2 4-6 6-10 4 2-4 5-11 5-20z" fill="' + p.hair + '"/>';
    } else if (p.style === 'cap') {
      hair = '<path d="M13 26c0-10 8-17 19-17s19 7 19 17c-6-4-12-6-19-6s-13 2-19 6z" fill="#1d2c3a"/>' +
        '<path d="M13 26c6-4 12-5 19-5s13 1 19 5l4 4c-8 3-16 4-23 4s-15-1-23-4z" fill="#27455e"/>' +
        '<path d="M45 28c5 0 9 2 11 6-3 1-7 1-11-1z" fill="#1b3548"/>';
    } else if (p.style === 'side') {
      hair = '<path d="M13 27c0-11 8-18 19-18 12 0 20 8 19 20-1-5-4-9-9-11-4 3-11 5-19 4-1 4-3 7-6 9-1-2-3-3-4-4z" fill="' + p.hair + '"/>';
    } else {
      hair = '<path d="M14 26c0-10 8-17 18-17s18 7 18 17c-2-5-6-8-10-8-3 0-4 2-8 2s-6-2-9-2c-4 0-7 3-9 8z" fill="' + p.hair + '"/>';
    }
    return '<svg viewBox="0 0 64 64" aria-hidden="true">' +
      '<defs><linearGradient id="ag' + i + '" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="' + p.bg[0] + '"/><stop offset="1" stop-color="' + p.bg[1] + '"/></linearGradient></defs>' +
      '<rect width="64" height="64" fill="url(#ag' + i + ')"/>' +
      '<circle cx="32" cy="34" r="22" fill="rgba(255,255,255,.06)"/>' +
      '<path d="M6 64c2-14 13-22 26-22s24 8 26 22z" fill="' + p.shirt + '"/>' +
      '<path d="M24 44h16l-2 9-6 4-6-4z" fill="#f4d6b8"/>' +
      '<circle cx="32" cy="29" r="15" fill="' + p.skin + '"/>' +
      hair +
      '<ellipse cx="26" cy="30" rx="2.2" ry="2.9" fill="#241a14"/>' +
      '<ellipse cx="38" cy="30" rx="2.2" ry="2.9" fill="#241a14"/>' +
      '<circle cx="26.7" cy="29" r=".7" fill="#fff" opacity=".85"/>' +
      '<circle cx="38.7" cy="29" r=".7" fill="#fff" opacity=".85"/>' +
      '<path d="M28 37c1.4 1.6 6.6 1.6 8 0" stroke="' + p.lip + '" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="21.5" cy="34.5" rx="2.4" ry="1.4" fill="#f29a9a" opacity=".55"/>' +
      '<ellipse cx="42.5" cy="34.5" rx="2.4" ry="1.4" fill="#f29a9a" opacity=".55"/>' +
      '</svg>';
  }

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
      g.gain.linearRampToValueAtTime(vol, t0 + (opt.attack || 0.008));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + (opt.dur || 0.12));
      o.connect(g); g.connect(c.destination);
      o.start(t0); o.stop(t0 + (opt.dur || 0.12) + 0.04);
    } catch (e) { /* 무음 */ }
  }

  function noise(opt) {
    var c = ctx(); if (!c) return;
    try {
      if (!noiseBuf) {
        var len = Math.floor(c.sampleRate * 0.8);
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
      src.start(t0); src.stop(t0 + (opt.dur || 0.2) + 0.06);
    } catch (e) { /* 무음 */ }
  }

  var sfx = {
    click: function () { tone({ freq: 760, dur: 0.045, type: 'triangle', vol: 0.03 }); },
    tick: function () { tone({ freq: 1180, dur: 0.03, type: 'square', vol: 0.012 }); },
    /* 화투패 찰싹 */
    snap: function (i) {
      var w = (i || 0) * 0.05;
      noise({ dur: 0.055, freq: 3400, to: 1100, vol: 0.10, q: 0.9, when: w });
      tone({ freq: 240, to: 120, dur: 0.06, type: 'triangle', vol: 0.045, when: w });
      noise({ dur: 0.13, freq: 900, to: 300, vol: 0.03, when: w + 0.02, filterType: 'lowpass' });
    },
    flip: function () { noise({ dur: 0.10, freq: 2800, to: 700, vol: 0.055, q: 0.8 }); },
    deal: function (i) {
      noise({ dur: 0.075, freq: 2400, to: 1000, vol: 0.05, when: (i || 0) * 0.055, q: 0.9 });
      tone({ freq: 320, dur: 0.04, type: 'sine', vol: 0.016, when: (i || 0) * 0.055 });
    },
    shuffle: function () {
      for (var i = 0; i < 8; i++) noise({ dur: 0.065, freq: 1600 + Math.random() * 2400, to: 900, vol: 0.042, when: i * 0.045, q: 1.7 });
    },
    /* 칩 차르르 */
    chip: function (n) {
      n = n || 1;
      for (var i = 0; i < Math.min(n, 4); i++) {
        tone({ freq: 1750 + Math.random() * 500, dur: 0.05, type: 'triangle', vol: 0.028, when: i * 0.028 });
        noise({ dur: 0.045, freq: 4400, vol: 0.018, when: i * 0.028, q: 3.4 });
      }
    },
    coin: function () {
      tone({ freq: 980, dur: 0.08, type: 'sine', vol: 0.05 });
      tone({ freq: 1470, dur: 0.16, type: 'sine', vol: 0.042, when: 0.06 });
    },
    /* 고! 북소리 */
    go: function () {
      tone({ freq: 150, to: 60, dur: 0.24, type: 'sine', vol: 0.11 });
      noise({ dur: 0.16, freq: 260, to: 90, vol: 0.07, filterType: 'lowpass' });
      tone({ freq: 660, dur: 0.12, type: 'triangle', vol: 0.03, when: 0.05 });
    },
    win: function () {
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
        tone({ freq: f, dur: 0.22, type: 'sine', vol: 0.05, when: i * 0.09 });
        tone({ freq: f / 2, dur: 0.22, type: 'triangle', vol: 0.02, when: i * 0.09 });
      });
      noise({ dur: 0.5, freq: 6000, to: 3000, vol: 0.02, when: 0.1, q: 0.6 });
    },
    jackpot: function () {
      [523, 659, 784, 1046, 1318, 1568, 2093].forEach(function (f, i) {
        tone({ freq: f, dur: 0.3, type: 'triangle', vol: 0.05, when: i * 0.07 });
      });
      for (var i = 0; i < 5; i++) noise({ dur: 0.35, freq: 5200 + i * 500, vol: 0.018, when: 0.1 + i * 0.06, q: 2 });
      sfx.coin();
    },
    lose: function () {
      [392, 330, 262].forEach(function (f, i) { tone({ freq: f, dur: 0.24, type: 'sine', vol: 0.04, when: i * 0.11 }); });
    },
    fold: function () { noise({ dur: 0.2, freq: 1200, to: 380, vol: 0.05 }); },
    whoosh: function () { noise({ dur: 0.18, freq: 700, to: 2600, vol: 0.035, q: 0.7 }); }
  };

  function haptic(type) {
    try {
      var tg = window.Telegram && window.Telegram.WebApp;
      if (tg && tg.HapticFeedback) {
        if (type === 'success') tg.HapticFeedback.notificationOccurred('success');
        else if (type === 'error') tg.HapticFeedback.notificationOccurred('error');
        else if (type === 'warning') tg.HapticFeedback.notificationOccurred('warning');
        else tg.HapticFeedback.impactOccurred(type || 'light');
      } else if (navigator.vibrate) {
        navigator.vibrate(type === 'success' ? [18, 40, 22] : 14);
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

  function refill(silent) {
    state.points += REFILL;
    save(); renderPoints(true);
    if (!silent) {
      sfx.coin(); haptic('light');
      toast('무료 포인트 +' + fmt(REFILL) + ' P', 'gold');
      fx.coinBurst(window.innerWidth / 2, 120);
    }
  }

  function ensureFunds(n, cb) {
    if (state.points >= n) return true;
    sheet({
      icon: '🪙',
      kicker: 'FREE POINT',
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
    if (state.history.length > 100) state.history.length = 100;
    save();
    renderHistory();
    renderLobbyStats();
    renderLevel();
  }

  function histRow(h) {
    var net = (h.payout || 0) - (h.bet || 0);
    var cls = net > 0 ? 'up' : (net < 0 ? 'down' : 'zero');
    var sign = net > 0 ? '+' : '';
    return '<div class="hrow">' +
      '<span class="h-ico">' + (h.ico || '♠') + '</span>' +
      '<span class="h-mid"><b>' + h.gameName + '</b><small>' + (h.detail || '') + '</small></span>' +
      '<span class="h-net ' + cls + '">' + sign + fmt(net) + '<i>P</i></span>' +
      '<span class="h-time">' + timeAgo(h.t) + '</span>' +
      '</div>';
  }

  function renderHistory() {
    var list = document.getElementById('history-list');
    if (list) {
      list.innerHTML = state.history.length
        ? state.history.slice(0, 60).map(histRow).join('')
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
      '<div class="sum-item"><span>총 플레이</span><b>' + plays + '<i>판</i></b></div>' +
      '<div class="sum-item"><span>승리</span><b>' + wins + '<i>판</i></b></div>' +
      '<div class="sum-item"><span>최고 수익</span><b class="up">' + (best ? '+' + fmt(best) : '-') + '</b></div>' +
      '';
    if (!plays) box.innerHTML =
      '<div class="sum-item"><span>총 플레이</span><b>0<i>판</i></b></div>' +
      '<div class="sum-item"><span>승리</span><b>0<i>판</i></b></div>' +
      '<div class="sum-item"><span>최애 게임</span><b>-</b></div>';
  }

  function renderLevel() {
    var lv = 1 + Math.min(99, Math.floor(state.history.length / 4));
    var lvn = document.getElementById('user-lv');
    if (lvn) lvn.textContent = 'Lv.' + lv;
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

  /* ---------------------------------------------------------- 연출 */
  function appRect() {
    var app = document.getElementById('app');
    return app ? app.getBoundingClientRect() : { left: 0, top: 0, width: 390, height: 844 };
  }

  var fxLayer = null;
  function layer() {
    if (!fxLayer) fxLayer = document.getElementById('fx-layer');
    return fxLayer;
  }

  var fx = {
    text: function (txt, tone) {
      var L = layer(); if (!L) return;
      var n = el('div', 'fx-txt' + (tone ? ' ' + tone : ''), txt);
      L.appendChild(n);
      setTimeout(function () { n.remove(); }, 1100);
    },
    ring: function (x, y) {
      var L = layer(); if (!L) return;
      var a = appRect();
      var n = el('div', 'fx-ring');
      n.style.left = (x - a.left) + 'px';
      n.style.top = (y - a.top) + 'px';
      L.appendChild(n);
      setTimeout(function () { n.remove(); }, 640);
    },
    spark: function (x, y, n) {
      var L = layer(); if (!L) return;
      var a = appRect();
      n = n || 10;
      for (var i = 0; i < n; i++) {
        var s = el('div', 'fx-spark');
        var ang = Math.random() * Math.PI * 2;
        var dist = 30 + Math.random() * 70;
        s.style.left = (x - a.left) + 'px';
        s.style.top = (y - a.top) + 'px';
        s.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
        s.style.setProperty('--dy', Math.sin(ang) * dist + 'px');
        s.style.background = ['#ffe9a0', '#ffd25c', '#fff6d0', '#8ef0c8'][i % 4];
        L.appendChild(s);
        (function (node) { setTimeout(function () { node.remove(); }, 900); }(s));
      }
    },
    flash: function () {
      var L = layer(); if (!L) return;
      var n = el('div', 'fx-flash');
      L.appendChild(n);
      setTimeout(function () { n.remove(); }, 520);
    },
    shake: function (root) {
      root = root || document.getElementById('table-body');
      if (!root) return;
      root.classList.remove('shake'); void root.offsetWidth; root.classList.add('shake');
      setTimeout(function () { root.classList.remove('shake'); }, 460);
    },
    coinBurst: function (x, y) {
      fx.ring(x, y); fx.spark(x, y, 14);
    },
    /* 카드가 화면을 가로질러 날아가는 연출 */
    fly: function (fromEl, toEl, node, cls) {
      return new Promise(function (resolve) {
        var L = layer();
        if (!L || !fromEl || !toEl) { resolve(); return; }
        var a = appRect();
        var f = fromEl.getBoundingClientRect();
        var t = toEl.getBoundingClientRect();
        var wrap = el('div', 'fx-card' + (cls ? ' ' + cls : ''));
        var w = f.width || 44, h = f.height || 66;
        wrap.style.width = w + 'px';
        wrap.style.height = h + 'px';
        wrap.style.transform = 'translate(' + (f.left - a.left) + 'px,' + (f.top - a.top) + 'px)';
        var inner = node || el('div', 'hw back');
        inner.style.width = '100%'; inner.style.height = '100%';
        if (!node) inner.innerHTML = '<span class="hw-back-mark">花</span>';
        wrap.appendChild(inner);
        L.appendChild(wrap);
        void wrap.offsetWidth;
        var tx = t.left - a.left + (t.width - w) / 2;
        var ty = t.top - a.top + (t.height - h) / 2;
        wrap.style.transform = 'translate(' + tx + 'px,' + ty + 'px) rotate(' + (Math.random() * 16 - 8) + 'deg) scale(.94)';
        wrap.style.opacity = '.98';
        setTimeout(function () { wrap.style.opacity = '0'; }, 300);
        setTimeout(function () { wrap.remove(); resolve(); }, 400);
      });
    },
    countUp: function (target, to, dur, suffix) {
      if (!target) return;
      var from = 0, t0 = performance.now();
      dur = dur || 620;
      function tick(now) {
        var p = clamp((now - t0) / dur, 0, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        target.textContent = fmt(Math.round(from + (to - from) * eased)) + (suffix || '');
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }
  };

  /* ---------------------------------------------------------- 시트 */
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
            return '<button class="gbtn ' + (a.cls || 'ghost') + '" data-act="' + i + '" type="button"><span class="bi"><b>' + a.label + '</b></span></button>';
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
    var tone = opt.tone || (win ? '' : (amount === 0 ? 'push' : 'lose'));
    sheet({
      tone: tone,
      icon: opt.icon || (win ? '🏆' : (amount === 0 ? '🤝' : '💧')),
      kicker: opt.kicker || (win ? 'WIN' : (amount === 0 ? 'PUSH' : 'LOSE')),
      title: opt.title || (win ? '승리!' : (amount === 0 ? '무승부' : '아쉽습니다')),
      amount: (amount > 0 ? '+' : '') + fmt(amount) + ' P',
      desc: opt.desc || '',
      body: opt.body || '',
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
      if (tg.setHeaderColor) tg.setHeaderColor('#0a2130');
      if (tg.setBackgroundColor) tg.setBackgroundColor('#040a10');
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

  function showScreen(name) {
    SCREENS.forEach(function (s) {
      var node = document.getElementById(s + '-screen');
      if (node) node.hidden = (s !== name);
    });
    $$('.tab').forEach(function (t) {
      t.classList.toggle('active', t.dataset.tab === name);
    });
    var sc = document.getElementById(name + '-screen');
    if (sc) {
      var body = $('.screen-body', sc);
      if (body) body.scrollTop = 0;
    }
    if (name === 'records') renderHistory();
    if (name === 'lobby') { renderLobbyStats(); renderPoints(); renderLevel(); }
  }

  /* ---------------------------------------------------------- 경기장(룸) */
  var ROOMS = [
    { id: 'practice', name: '연습방', icon: '🎯', stake: 1000, desc: '부담 없이 규칙부터 익히기', tag: '입문' },
    { id: 'beginner', name: '초보방', icon: '🌱', stake: 5000, desc: '처음 오셨다면 여기부터', tag: '추천' },
    { id: 'expert', name: '고수방', icon: '🔥', stake: 20000, desc: '실력자들의 진짜 승부처', tag: '인기' },
    { id: 'premium', name: '프리미엄방', icon: '👑', stake: 50000, desc: '큰 판, 한 수의 승부', tag: 'VIP' }
  ];

  function openRooms(gameId) {
    var g = games[gameId];
    if (!g) return;
    var root = document.getElementById('room-modal');
    if (!root) return;
    var chosen = 1;
    var art = typeof g.art === 'function' ? g.art() : (g.art || '');

    function paint() {
      root.innerHTML =
        '<div class="room-panel">' +
          '<div class="sheet-grab"></div>' +
          '<div class="room-head">' +
            '<div class="room-art">' + art + '</div>' +
            '<div class="rt"><b>' + g.name + '</b><small>' + (g.sub || '') + ' · 경기장 선택</small></div>' +
            '<button class="room-close" data-close type="button">✕</button>' +
          '</div>' +
          '<div class="room-tabs">' +
            ROOMS.map(function (r, i) {
              return '<button class="room-tab' + (i === chosen ? ' on' : '') + '" data-room="' + i + '" type="button">' + r.name + '</button>';
            }).join('') +
          '</div>' +
          '<div class="room-list">' +
            ROOMS.map(function (r, i) {
              return '<button class="room-item' + (i === chosen ? ' on' : '') + '" data-room="' + i + '" type="button">' +
                '<span class="rmedal">' + r.icon + '</span>' +
                '<span class="rmid"><b>' + r.name + ' <em style="font-size:8px;color:#8ef0c8">' + r.tag + '</em></b><small>' + r.desc + '</small></span>' +
                '<span class="rright"><span class="rbet">' + fmt(r.stake) + '<i>P</i></span>' +
                '<span class="rppl">AI 대전 · 즉시 입장</span></span>' +
              '</button>';
            }).join('') +
          '</div>' +
          '<div class="room-foot">' +
            '<span class="have">보유 <b>' + fmt(state.points) + ' P</b></span>' +
            '<button class="gbtn gold" data-enter type="button"><span class="bi"><b>' + fmt(ROOMS[chosen].stake) + ' P로 입장</b><i>' + ROOMS[chosen].name + ' · ' + (g.short || g.name) + '</i></span></button>' +
          '</div>' +
        '</div>';
      bind();
    }

    function bind() {
      $$('[data-room]', root).forEach(function (b) {
        b.addEventListener('click', function () {
          chosen = Number(b.dataset.room);
          sfx.tick();
          paint();
        });
      });
      var close = $('[data-close]', root);
      if (close) close.addEventListener('click', hide);
      var enter = $('[data-enter]', root);
      if (enter) enter.addEventListener('click', function () {
        sfx.click();
        var r = ROOMS[chosen];
        hide();
        openGame(gameId, r);
      });
      root.onclick = function (ev) { if (ev.target === root) hide(); };
    }

    function hide() {
      root.classList.remove('open');
      setTimeout(function () { root.hidden = true; }, 220);
    }

    paint();
    root.hidden = false;
    root.classList.remove('open');
    void root.offsetWidth;
    root.classList.add('open');
  }

  /* ---------------------------------------------------------- 게임 레지스트리 */
  var games = {};
  var favorites = {};
  var active = null;

  function registerGame(def) {
    games[def.id] = def;
    favorites[def.id] = def.short || def.name;
    renderGameGrid();
  }

  function openGame(id, room) {
    var def = games[id];
    if (!def) return;
    if (active && active.def.unmount) {
      try { active.def.unmount(); } catch (e) { /* 무시 */ }
    }
    room = room || ROOMS[1];
    var host = document.getElementById('table-body');
    host.innerHTML = '';
    document.getElementById('tbar-name').textContent = def.name;
    document.getElementById('tbar-sub').textContent = room.name + ' · ' + (def.sub || '');
    showScreen('table');
    active = { def: def, busy: false };
    try {
      def.mount(host, {
        room: room,
        stake: room.stake,
        setBusy: function (v) { if (active) active.busy = !!v; },
        leave: closeGame
      });
    } catch (e) {
      window.__ttErrors.push('mount ' + id + ': ' + e.message);
      closeGame(true);
    }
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

  /* 판돈 선택 (테이블 안에서 재선택용) */
  function stakePicker(opt) {
    var min = opt.min || 1000;
    var step = opt.step || 1000;
    var max = Math.min(opt.max || 100000, Math.max(min, state.points));
    var value = clamp(opt.value || opt.default || 5000, min, max);
    var wrap = el('div', 'betpick');
    var chipsStep = opt.chips || [1, 5, 10];
    wrap.innerHTML =
      '<div class="lbl"><b>' + (opt.label || '판돈') + '</b><small>' + (opt.hint || '한 판에 걸리는 포인트') + '</small></div>' +
      '<button class="stp" data-d="-1" type="button">−</button>' +
      '<div class="val"><b>0</b><i>P</i></div>' +
      '<button class="stp" data-d="1" type="button">+</button>';
    var valEl = $('.val b', wrap);

    function paint() {
      valEl.textContent = fmt(value);
      if (opt.onChange) opt.onChange(value);
    }
    wrap.addEventListener('click', function (ev) {
      var st = ev.target.closest('[data-d]');
      if (st) {
        value = clamp(value + Number(st.dataset.d) * step, min, max);
        sfx.tick(); paint();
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
    if (opt.w) e.style.setProperty('--w', opt.w + 'px');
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
    if (opt.w) e.style.setProperty('--w', opt.w + 'px');
    if (!card || opt.down) {
      e.classList.add('back');
      e.innerHTML = '<span class="hw-back-mark">花</span>';
      return e;
    }
    if (window.HWATU) e.innerHTML = window.HWATU.svg(card);
    return e;
  }

  function mkBtn(label, cls, onClick, opt) {
    opt = opt || {};
    var b = el('button', 'gbtn ' + (cls || ''));
    b.type = 'button';
    if (opt.disabled) b.disabled = true;
    b.innerHTML = '<span class="bi"><b>' + label + '</b>' + (opt.sub ? '<i>' + opt.sub + '</i>' : '') + '</span>';
    b.addEventListener('click', function () {
      if (b.disabled) return;
      sfx.click();
      if (onClick) onClick(b);
    });
    return b;
  }

  /* ---------------------------------------------------------- 로비 */
  var BANNERS = [
    {
      id: 'matgo', tone: '', tag: 'HANGAME STYLE',
      title: '한게임 신맞고', sub: '10장의 계산, 고·스톱의 승부',
      art: function () {
        return '<div class="hw-fan">' +
          '<span class="hw-mini">' + HWATU.svg({ m: 1, type: 'gwang' }) + '</span>' +
          '<span class="hw-mini">' + HWATU.svg({ m: 3, type: 'gwang' }) + '</span>' +
          '<span class="hw-mini">' + HWATU.svg({ m: 8, type: 'gwang' }) + '</span>' +
          '</div>';
      }
    },
    {
      id: 'seotda', tone: 'tone-seotda', tag: '2 CARDS',
      title: '한게임 섯다', sub: '38광땡부터 망통까지, 단숨의 승부',
      art: function () {
        return '<div class="hw-fan">' +
          '<span class="hw-mini">' + HWATU.svg({ m: 4, type: 'yeol' }) + '</span>' +
          '<span class="hw-mini">' + HWATU.svg({ m: 10, type: 'yeol' }) + '</span>' +
          '<span class="hw-mini">' + HWATU.svg({ m: 8, type: 'gwang' }) + '</span>' +
          '</div>';
      }
    },
    {
      id: 'sevenpoker', tone: 'tone-poker', tag: '7 CARD',
      title: '한게임 세븐포커', sub: '7장을 완성하는 최고의 한 수',
      art: function () {
        return '<div class="pips" style="position:absolute;right:14px;top:44px;display:flex;gap:2px">' +
          '<i style="font-size:40px;color:#fff">♠</i><i style="font-size:40px;color:#ff8fa0">♥</i>' +
          '</div><div style="position:absolute;right:18px;bottom:10px;font-size:64px;font-weight:900;color:rgba(255,255,255,.9);letter-spacing:-.08em;text-shadow:0 6px 18px rgba(0,0,0,.5)">7</div>';
      }
    }
  ];
  var bannerIdx = 0;
  var bannerTimer = null;

  function renderHero() {
    var box = document.getElementById('hero');
    if (!box) return;
    var b = BANNERS[bannerIdx % BANNERS.length];
    box.className = 'hero ' + b.tone;
    box.innerHTML =
      '<div class="hero-in">' +
        '<span class="hero-tag">' + b.tag + '</span>' +
        '<div class="hero-title">' + b.title + '<small>' + b.sub + '</small></div>' +
      '</div>' +
      '<div class="hero-art">' + b.art() + '</div>' +
      '<div class="hero-cta"><button class="gbtn gold" data-banner="' + b.id + '" type="button"><span class="bi"><b>지금 입장</b></span></button></div>' +
      '<div class="hero-stamp">무료 포인트</div>' +
      '<div class="hero-dots">' + BANNERS.map(function (_, i) {
        return '<i class="' + (i === bannerIdx % BANNERS.length ? 'on' : '') + '"></i>';
      }).join('') + '</div>';
    var cta = $('[data-banner]', box);
    if (cta) cta.addEventListener('click', function () { sfx.click(); openRooms(cta.dataset.banner); });
  }

  function startBanner() {
    clearInterval(bannerTimer);
    bannerTimer = setInterval(function () {
      bannerIdx++;
      renderHero();
    }, 5200);
  }

  var GRID = ['matgo', 'seotda', 'sevenpoker', 'lowbadugi', 'blackjack', 'onecard'];

  function renderGameGrid() {
    var box = document.getElementById('game-grid');
    if (!box) return;
    box.innerHTML = GRID.map(function (id) {
      var g = games[id];
      if (!g) return '';
      return '<button class="gcard" type="button" data-id="' + id + '" style="--tint-soft:' + (g.tint || 'rgba(120,220,180,.5)') + '">' +
        '<span class="gart">' +
          (g.badge ? '<span class="newbadge">' + g.badge + '</span>' : '') +
          '<span class="live"><i></i>' + (g.live || 'AI 대전') + '</span>' +
          (typeof g.art === 'function' ? g.art() : (g.art || '')) +
        '</span>' +
        '<span class="gname"><b>' + g.name + '</b><small>' + (g.sub || '') + '</small></span>' +
        '<span class="gfoot"><span class="gstake"><i>판돈</i>' + fmt((ROOMS[1] || {}).stake || 1000) + 'P~</span>' +
        '<span class="gplay">입장</span></span>' +
      '</button>';
    }).join('');
    $$('.gcard', box).forEach(function (b) {
      b.addEventListener('click', function () { sfx.click(); openRooms(b.dataset.id); });
    });
  }

  /* ---------------------------------------------------------- 출석 · 미션 */
  function todayPlays() {
    var k = dateKey();
    return state.history.filter(function (h) { return dateKey(new Date(h.t)) === k; }).length;
  }

  function yesterKey() {
    var d = new Date(); d.setDate(d.getDate() - 1);
    return dateKey(d);
  }

  function openAttend() {
    var today = dateKey();
    var doneToday = state.lastAttend === today;
    var streak = state.attendStreak || 0;
    var days = [];
    for (var i = 0; i < 7; i++) {
      var claimed = i < streak;
      days.push('<div class="attend-day' + (claimed ? ' done' : '') + (i === Math.min(streak, 6) && !doneToday ? ' today' : '') + '">' +
        '<span>' + (i + 1) + '일차</span><b>' + (i === 6 ? '+3,000' : '+1,000') + '</b></div>');
    }
    sheet({
      icon: '📅',
      kicker: 'DAILY CHECK-IN',
      title: '출석 체크',
      desc: '연속 출석 ' + streak + '일 · 매일 무료 포인트를 드립니다.',
      body: '<div class="attend-grid">' + days.join('') + '</div>' +
        '<p class="tiny-note">7일 연속 출석 시 3,000P · 하루 한 번 무료</p>',
      actions: [
        doneToday
          ? { label: '오늘 출석 완료', cls: 'dark' }
          : { label: '출석하고 +1,000 P', cls: 'gold', onClick: function () {
              state.attendStreak = state.lastAttend === yesterKey() ? Math.min(7, streak + 1) : 1;
              state.lastAttend = today;
              var bonus = state.attendStreak === 7 ? 3000 : 1000;
              credit(bonus); save();
              sfx.coin();
              toast('출석 완료 +' + fmt(bonus) + ' P', 'gold');
              var dot = $('#btn-attend .dot'); if (dot) dot.remove();
            } },
        { label: '닫기', cls: 'ghost' }
      ]
    });
  }

  function openMission() {
    var plays = todayPlays();
    var claimed = state.missionClaimed === dateKey();
    var goal = 3;
    var pct = Math.min(100, Math.round(plays / goal * 100));
    sheet({
      icon: '🎁',
      kicker: 'DAILY MISSION',
      title: '오늘의 미션',
      desc: '오늘 ' + plays + '판 플레이했습니다.',
      body:
        '<div class="mission">' +
          '<span class="mi">🎴</span>' +
          '<span class="mt"><b>오늘 3판 플레이</b><small>' + Math.min(plays, 3) + ' / 3 판</small></span>' +
          '<span class="mbar"><i style="width:' + pct + '%"></i></span>' +
          '<span class="mrw">+2,000P</span>' +
        '</div>' +
        '<div class="mission">' +
          '<span class="mi">🪙</span>' +
          '<span class="mt"><b>무료 충전 1회</b><small>언제든 가능</small></span>' +
          '<span class="mbar"><i style="width:100%"></i></span>' +
          '<span class="mrw">+1,000P</span>' +
        '</div>' +
        '<p class="tiny-note">보상은 하루 한 번, 무료 가상 포인트로만 지급됩니다.</p>',
      actions: [
        claimed
          ? { label: '오늘 보상 수령 완료', cls: 'dark' }
          : { label: plays >= goal ? '보상 받기 +2,000 P' : (goal - plays) + '판 더 필요', cls: plays >= goal ? 'gold' : 'dark', onClick: function () {
              if (plays < goal) return;
              state.missionClaimed = dateKey();
              credit(2000); save();
              sfx.coin(); toast('미션 보상 +2,000 P', 'gold');
            } },
        { label: '닫기', cls: 'ghost' }
      ]
    });
  }

  /* ---------------------------------------------------------- 초기화 */
  function init() {
    try {
      if (/[?&]reset=1/.test(location.search)) localStorage.removeItem(KEY);
    } catch (e) { /* 무시 */ }
    load();
    initTelegram();
    fitViewport();
    window.addEventListener('resize', fitViewport);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', fitViewport);

    var av = document.getElementById('lobby-avatar');
    if (av) av.innerHTML = avatarSvg(0);

    renderPoints();
    renderHistory();
    renderLobbyStats();
    renderLevel();
    renderHero();
    startBanner();
    renderGameGrid();

    var refillBtn = document.getElementById('refill-btn');
    if (refillBtn) refillBtn.addEventListener('click', function () { refill(); });
    var qCharge = document.getElementById('q-charge');
    if (qCharge) qCharge.addEventListener('click', function () { sfx.click(); refill(); });
    var qAttend = document.getElementById('q-attend');
    if (qAttend) qAttend.addEventListener('click', function () { sfx.click(); openAttend(); });
    var qMission = document.getElementById('q-mission');
    if (qMission) qMission.addEventListener('click', function () { sfx.click(); openMission(); });
    var qRank = document.getElementById('q-rank');
    if (qRank) qRank.addEventListener('click', function () { sfx.click(); showScreen('records'); });
    var btnAttend = document.getElementById('btn-attend');
    if (btnAttend) btnAttend.addEventListener('click', function () { sfx.click(); openAttend(); });
    var btnMission = document.getElementById('btn-mission');
    if (btnMission) btnMission.addEventListener('click', function () { sfx.click(); openMission(); });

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
        if (active) { closeGame(false); return; }
        showScreen(t.dataset.tab);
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
            { label: '기록 지우기', cls: 'red', onClick: function () { state.history = []; save(); renderHistory(); renderLobbyStats(); toast('기록을 지웠습니다'); } },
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
  }

  /* ---------------------------------------------------------- 공개 */
  window.TT = {
    state: state,
    REFILL: REFILL,
    ROOMS: ROOMS,
    $: $, $$: $$,
    fmt: fmt, won: won, rand: rand, clamp: clamp, sleep: sleep,
    shuffle: shuffle, pick: pick, el: el,
    save: save, spend: spend, credit: credit, renderPoints: renderPoints,
    refill: refill, ensureFunds: ensureFunds,
    record: record, renderHistory: renderHistory, renderLobbyStats: renderLobbyStats,
    toast: toast, sheet: sheet, result: result,
    sfx: sfx, haptic: haptic, fx: fx,
    registerGame: registerGame, games: games, openGame: openGame, closeGame: closeGame,
    openRooms: openRooms,
    stakePicker: stakePicker, updateStake: updateStake,
    playingCard: playingCard, hwatuCard: hwatuCard, SUIT_GLYPH: SUIT_GLYPH,
    mkBtn: mkBtn, timeAgo: timeAgo, avatar: avatarSvg, dateKey: dateKey,
    showScreen: showScreen
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}());
