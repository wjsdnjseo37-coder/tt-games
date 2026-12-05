/* ============================================================
   TT GAMES · core.js
   지갑(localStorage) · 공용 UI(토스트/바텀시트) · 라우터 · 효과음 · 텔레그램
   ============================================================ */
(function () {
  'use strict';

  var KEY = 'tt-games-demo-v2';
  var START_POINTS = 100000;
  var REFILL = 10000;
  var MIN_BET = 1000;
  var MAX_BET = 1000000;

  var state = {
    points: START_POINTS,
    bet: 5000,
    history: [],
    sound: true
  };

  /* ---------------------------------------------------------- 저장 */
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return;
      var d = JSON.parse(raw);
      if (!d || typeof d !== 'object') return;
      if (typeof d.points === 'number' && isFinite(d.points)) state.points = Math.max(0, Math.floor(d.points));
      if (typeof d.bet === 'number' && isFinite(d.bet)) state.bet = clampBet(d.bet);
      if (Array.isArray(d.history)) state.history = d.history.slice(0, 60);
      if (typeof d.sound === 'boolean') state.sound = d.sound;
    } catch (e) { /* localStorage를 쓸 수 없는 환경 */ }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        v: 2,
        points: state.points,
        bet: state.bet,
        history: state.history,
        sound: state.sound
      }));
    } catch (e) { /* 저장 실패는 무시 */ }
  }

  /* ---------------------------------------------------------- 유틸 */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function fmt(n) { return Math.round(n).toLocaleString('ko-KR'); }
  function clampBet(n) {
    n = Math.round((Number(n) || 0) / 1000) * 1000;
    return Math.max(MIN_BET, Math.min(MAX_BET, n));
  }
  function rand(n) { return Math.floor(Math.random() * n); }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* ---------------------------------------------------------- 효과음 */
  var ac = null;
  function audio() {
    if (!state.sound) return null;
    try {
      if (!ac) {
        var Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return null;
        ac = new Ctx();
      }
      if (ac.state === 'suspended') ac.resume();
      return ac;
    } catch (e) { return null; }
  }
  function beep(freq, dur, type, vol, delay) {
    var c = audio(); if (!c) return;
    try {
      var t0 = c.currentTime + (delay || 0);
      var o = c.createOscillator();
      var g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol == null ? 0.05 : vol, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(c.destination);
      o.start(t0); o.stop(t0 + dur + 0.03);
    } catch (e) { /* 무음 */ }
  }
  var sfx = {
    tick: function () { beep(880, 0.05, 'triangle', 0.02); },
    click: function () { beep(520, 0.05, 'triangle', 0.022); },
    roll: function () { for (var i = 0; i < 6; i++) beep(300 + Math.random() * 240, 0.045, 'square', 0.012, i * 0.07); },
    coin: function () { beep(660, 0.09, 'sine', 0.05); beep(990, 0.13, 'sine', 0.04, 0.08); },
    win: function () { [523, 659, 784, 1046].forEach(function (f, i) { beep(f, 0.17, 'sine', 0.05, i * 0.09); }); },
    lose: function () { [392, 330, 262].forEach(function (f, i) { beep(f, 0.2, 'sine', 0.038, i * 0.1); }); }
  };

  /* ---------------------------------------------------------- 지갑 */
  function renderPoints() {
    $$('[data-points]').forEach(function (el) { el.textContent = fmt(state.points); });
    var p = document.getElementById('points');
    if (p) {
      p.classList.remove('bump');
      void p.offsetWidth;
      p.classList.add('bump');
    }
  }

  function spend(n) {
    if (state.points < n) return false;
    state.points -= n;
    save(); renderPoints();
    return true;
  }

  function credit(n) {
    if (!n) { renderPoints(); return; }
    state.points += n;
    save(); renderPoints();
  }

  function refill() {
    state.points += REFILL;
    save(); renderPoints(); paintBets();
    toast('무료 포인트 +' + fmt(REFILL) + ' P 충전!');
    sfx.coin();
    haptic('light');
  }

  function ensureFunds(n) {
    if (state.points >= n) return true;
    showSheet({
      tone: 'even',
      icon: '🪙',
      title: '포인트가 부족해요',
      html: '<p class="sheet-desc">보유 <b>' + fmt(state.points) + ' P</b> · 필요 <b>' + fmt(n) + ' P</b></p>' +
            '<p class="sheet-desc">무료 포인트를 충전하고 계속 즐겨보세요.</p>',
      action: { label: '+' + fmt(REFILL) + ' P 무료 리필', onClick: refill }
    });
    return false;
  }

  /* ---------------------------------------------------------- 기록 */
  function timeAgo(t) {
    var s = Math.max(1, Math.floor((Date.now() - t) / 1000));
    if (s < 60) return '방금';
    if (s < 3600) return Math.floor(s / 60) + '분 전';
    if (s < 86400) return Math.floor(s / 3600) + '시간 전';
    return Math.floor(s / 86400) + '일 전';
  }

  function record(entry) {
    entry.t = Date.now();
    state.history.unshift(entry);
    if (state.history.length > 60) state.history.length = 60;
    save();
    renderHistory();
  }

  function rowHtml(h) {
    var net = (h.payout || 0) - (h.bet || 0);
    var cls = net > 0 ? 'up' : (net < 0 ? 'down' : 'zero');
    var sign = net > 0 ? '+' : '';
    return '<div class="hrow">' +
      '<span class="hgame">' + h.game + '</span>' +
      '<span class="hdetail">' + (h.detail || '') + '</span>' +
      '<span class="hnet ' + cls + '">' + sign + fmt(net) + '</span>' +
      '<span class="htime">' + timeAgo(h.t) + '</span>' +
      '</div>';
  }

  function renderHistory() {
    var recent = document.getElementById('home-recent');
    if (recent) {
      recent.innerHTML = state.history.length
        ? state.history.slice(0, 3).map(rowHtml).join('')
        : '<div class="empty">아직 플레이 기록이 없어요.<br>위에서 게임을 골라 한 판 즐겨보세요!</div>';
    }

    var list = document.getElementById('history-list');
    if (list) {
      list.innerHTML = state.history.length
        ? state.history.slice(0, 40).map(rowHtml).join('')
        : '<div class="empty">아직 플레이 기록이 없어요.<br>게임을 한 판 즐겨보세요!</div>';
    }

    var sum = document.getElementById('history-summary');
    if (sum) {
      var plays = state.history.length;
      var bet = 0, payout = 0;
      state.history.forEach(function (h) { bet += h.bet || 0; payout += h.payout || 0; });
      var net = payout - bet;
      sum.innerHTML =
        '<div class="sum-item"><span>플레이</span><b>' + plays + '판</b></div>' +
        '<div class="sum-item"><span>총 배팅</span><b>' + fmt(bet) + '</b></div>' +
        '<div class="sum-item"><span>순손익</span><b class="' + (net > 0 ? 'up' : net < 0 ? 'down' : '') + '">' +
          (net > 0 ? '+' : '') + fmt(net) + '</b></div>';
    }
  }

  /* ---------------------------------------------------------- 배팅 컨트롤 */
  function bindBets() {
    $$('[data-bet]').forEach(function (root) {
      var out = $('.bet-value', root);
      var paint = function () {
        if (out) out.textContent = fmt(state.bet) + ' P';
        $$('[data-bet-view]').forEach(function (el) { el.textContent = fmt(state.bet) + ' P'; });
        $$('[data-amt]', root).forEach(function (b) {
          var v = b.dataset.amt === 'max' ? null : Number(b.dataset.amt);
          b.classList.toggle('active', v === state.bet);
        });
      };
      root.addEventListener('click', function (ev) {
        var step = ev.target.closest('[data-step]');
        var amt = ev.target.closest('[data-amt]');
        if (step) {
          state.bet = clampBet(state.bet + Number(step.dataset.step));
          save(); paint(); sfx.tick();
        } else if (amt) {
          var v = amt.dataset.amt === 'max'
            ? Math.max(MIN_BET, Math.floor(state.points / 1000) * 1000)
            : Number(amt.dataset.amt);
          state.bet = clampBet(v);
          save(); paint(); sfx.tick();
        }
      });
      root._paint = paint;
      paint();
    });
  }

  function paintBets() {
    $$('[data-bet]').forEach(function (r) { if (r._paint) r._paint(); });
  }

  /* ---------------------------------------------------------- 토스트 */
  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2000);
  }

  /* ---------------------------------------------------------- 바텀시트 */
  function showSheet(opt) {
    var el = document.getElementById('sheet');
    if (!el) return;
    var tone = opt.tone || '';
    el.innerHTML =
      '<div class="sheet-card ' + tone + '">' +
        '<button class="sheet-x" type="button" aria-label="닫기">✕</button>' +
        (opt.icon ? '<div class="sheet-icon">' + opt.icon + '</div>' : '') +
        '<h3 class="sheet-title">' + opt.title + '</h3>' +
        '<div class="sheet-body">' + (opt.html || '') + '</div>' +
        '<button class="btn primary sheet-action" type="button">' +
          (opt.action ? opt.action.label : '확인') + '</button>' +
        (opt.replay ? '<button class="btn ghost sheet-replay" type="button">한 번 더</button>' : '') +
      '</div>';
    el.hidden = false;
    // 강제 리플로우 후 열기 → 슬라이드 애니메이션
    void el.offsetWidth;
    el.classList.add('open');

    var closed = false;
    function close() {
      if (closed) return;
      closed = true;
      el.classList.remove('open');
      setTimeout(function () { el.hidden = true; }, 230);
      if (opt.onClose) opt.onClose();
    }
    $('.sheet-x', el).addEventListener('click', close);
    $('.sheet-action', el).addEventListener('click', function () {
      if (opt.action && opt.action.onClick) opt.action.onClick();
      close();
    });
    el.addEventListener('click', function (ev) { if (ev.target === el) close(); });
    var rp = $('.sheet-replay', el);
    if (rp) rp.addEventListener('click', function () { close(); if (opt.replay) opt.replay(); });
  }

  function showResult(opt) {
    var win = !!opt.win;
    var amount = Math.round(opt.amount || 0);
    var tone = opt.tone || (win ? 'win' : 'lose');
    var title = opt.title || (win ? '승리했어요!' : '아쉬워요');
    var sign = amount > 0 ? '+' : '';
    showSheet({
      tone: tone,
      icon: opt.icon || (win ? '🎉' : (amount === 0 && opt.even ? '⚖️' : '💧')),
      title: title,
      html: '<div class="res-amount ' + tone + '">' + sign + fmt(amount) + ' P</div>' +
            (opt.detail ? '<p class="sheet-desc">' + opt.detail + '</p>' : ''),
      action: { label: '확인' },
      replay: opt.replay || null
    });
    if (win) sfx.win(); else if (tone === 'even') sfx.coin(); else sfx.lose();
  }

  /* ---------------------------------------------------------- 텔레그램 */
  function initTelegram() {
    var tg = window.Telegram && window.Telegram.WebApp;
    var nameEl = document.getElementById('who-name');
    var badgeEl = document.getElementById('who-badge');
    if (!tg) {
      if (nameEl) nameEl.textContent = '게스트';
      if (badgeEl) badgeEl.textContent = '웹 데모';
      return null;
    }
    try {
      if (tg.ready) tg.ready();
      if (tg.expand) tg.expand();
      if (tg.setHeaderColor) tg.setHeaderColor('#070d18');
      if (tg.setBackgroundColor) tg.setBackgroundColor('#070d18');
      if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
    } catch (e) { /* 구버전 SDK */ }

    var u = tg.initDataUnsafe && tg.initDataUnsafe.user;
    if (u && (u.first_name || u.username)) {
      if (nameEl) nameEl.textContent = u.first_name || u.username;
      if (badgeEl) badgeEl.textContent = u.username ? '@' + u.username : '텔레그램';
    } else {
      if (nameEl) nameEl.textContent = '게스트';
      if (badgeEl) badgeEl.textContent = '텔레그램';
    }
    return tg;
  }

  function haptic(type) {
    try {
      var tg = window.Telegram && window.Telegram.WebApp;
      if (tg && tg.HapticFeedback) {
        if (type === 'success') tg.HapticFeedback.notificationOccurred('success');
        else if (type === 'error') tg.HapticFeedback.notificationOccurred('error');
        else tg.HapticFeedback.impactOccurred(type || 'light');
      }
    } catch (e) { /* 무시 */ }
  }

  /* ---------------------------------------------------------- 라우터 */
  var views = {};
  var prevView = null;
  var ROUTES = {
    '': 'home', home: 'home',
    oddeven: 'oddeven', ladder: 'ladder', yut: 'yut', roulette: 'roulette',
    history: 'history', info: 'info'
  };

  function currentName() {
    var h = (location.hash || '').replace(/^#\/?/, '').split('?')[0];
    return ROUTES[h] || 'home';
  }

  function go(name) {
    if (location.hash === '#/' + name) render();
    else location.hash = '#/' + name;
  }

  function render() {
    var name = currentName();
    if (prevView && views[prevView] && views[prevView].leave) {
      try { views[prevView].leave(prevView, name); } catch (e) { /* 무시 */ }
    }
    $$('.view').forEach(function (v) {
      v.classList.toggle('is-active', v.dataset.view === name);
    });
    $$('.tab').forEach(function (t) {
      t.classList.toggle('active', t.dataset.tab === name);
    });
    try { window.scrollTo(0, 0); } catch (e) { /* 무시 */ }
    if (views[name] && views[name].enter) {
      try { views[name].enter(name); } catch (e) { /* 무시 */ }
    }
    paintBets();
    prevView = name;
  }

  function registerView(name, hooks) {
    views[name] = hooks || {};
  }

  /* ---------------------------------------------------------- 시작 */
  function init() {
    load();
    bindBets();
    initTelegram();
    renderPoints();
    renderHistory();

    var refillBtn = document.getElementById('refill-btn');
    if (refillBtn) refillBtn.addEventListener('click', refill);

    var soundBtn = document.getElementById('sound-btn');
    function paintSound() {
      if (!soundBtn) return;
      soundBtn.textContent = state.sound ? '🔊' : '🔇';
      soundBtn.setAttribute('aria-pressed', state.sound ? 'true' : 'false');
    }
    if (soundBtn) {
      soundBtn.addEventListener('click', function () {
        state.sound = !state.sound;
        save(); paintSound();
        toast(state.sound ? '효과음을 켰어요' : '효과음을 껐어요');
        if (state.sound) sfx.click();
      });
    }
    paintSound();

    var clearBtn = document.getElementById('history-clear');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        if (!state.history.length) { toast('지울 기록이 없어요'); return; }
        showSheet({
          tone: 'even',
          icon: '🧹',
          title: '기록을 지울까요?',
          html: '<p class="sheet-desc">이 기기에 저장된 플레이 기록 ' + state.history.length + '건이 삭제됩니다. 포인트는 그대로 남습니다.</p>',
          action: {
            label: '기록 지우기',
            onClick: function () {
              state.history = [];
              save(); renderHistory();
              toast('기록을 지웠어요');
            }
          }
        });
      });
    }

    window.addEventListener('hashchange', render);
    if (!location.hash) {
      try { history.replaceState(null, '', '#/home'); } catch (e) { location.hash = '#/home'; }
    }
    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  /* ---------------------------------------------------------- 공개 API */
  window.TT = {
    state: state,
    MIN_BET: MIN_BET,
    REFILL: REFILL,
    fmt: fmt,
    clampBet: clampBet,
    rand: rand,
    shuffle: shuffle,
    sleep: sleep,
    save: save,
    spend: spend,
    credit: credit,
    refill: refill,
    ensureFunds: ensureFunds,
    record: record,
    renderHistory: renderHistory,
    toast: toast,
    showSheet: showSheet,
    showResult: showResult,
    sfx: sfx,
    haptic: haptic,
    paintBets: paintBets,
    go: go,
    registerView: registerView
  };
}());
