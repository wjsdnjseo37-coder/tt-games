/* ============================================================
   TT GAMES · lobby.js — 한게임 스타일 로비 확장
   무료 캡슐 · 저금통 · 출석/미션 화면 · 상점(아바타/테마) · 내 정보
   ============================================================ */
(function () {
  'use strict';
  var T = window.TT;
  if (!T) return;
  var S = T.state;
  var CAPS = 3;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function today() { return T.dateKey(); }
  function fmt(n) { return T.fmt(n); }

  var AVATARS = [
    { name: '기본 남성', price: 0 },
    { name: '핑크 보브', price: 8000 },
    { name: '캡 모자', price: 12000 },
    { name: '롱 헤어', price: 15000 },
    { name: '사이드 컷', price: 20000 },
    { name: '골드 스타', price: 30000 }
  ];

  var THEMES = [
    { id: 'emerald', name: '에메랄드', price: 0, felt: 'linear-gradient(160deg,#0d7a55,#07442f)' },
    { id: 'burgundy', name: '버건디', price: 30000, felt: 'linear-gradient(160deg,#7a1c2e,#3d0a15)' },
    { id: 'royal', name: '로열 블루', price: 50000, felt: 'linear-gradient(160deg,#1b3f8f,#0a1a45)' }
  ];

  function ensureDay() {
    var k = today();
    if (S.capsDay !== k) {
      S.capsDay = k;
      S.capsLeft = CAPS;
      T.save();
    }
    if (!Array.isArray(S.ownedAvatars)) S.ownedAvatars = [0];
    if (!Array.isArray(S.ownedThemes)) S.ownedThemes = ['emerald'];
  }

  /* ══════════════════════ 로비 ══════════════════════ */
  function paintLobby() {
    ensureDay();
    var av = document.getElementById('lobby-avatar');
    if (av) av.innerHTML = T.avatar('me') + '<span class="hg-av-ring"></span>';
    var pig = document.getElementById('piggy-amt');
    if (pig) pig.textContent = fmt(S.piggy || 0);
    var capB = document.getElementById('caps-badge');
    if (capB) {
      capB.textContent = String(S.capsLeft || 0);
      capB.classList.toggle('empty', (S.capsLeft || 0) <= 0);
    }
    var at = $('#q-attend .hqdot');
    if (at) at.style.display = (S.lastAttend === today()) ? 'none' : '';
    var ms = $('#q-mission .hqdot');
    if (ms) ms.style.display = (S.missionPlaysClaimed === today()) ? 'none' : '';
    document.body.dataset.theme = S.theme || 'emerald';
    paintSound();
  }

  function paintSound() {
    var on = !!S.sound;
    $$('.sound-btn').forEach(function (b) { b.classList.toggle('off', !on); });
  }

  /* ══════════════════════ 무료 캡슐 ══════════════════════ */
  function openCapsule() {
    ensureDay();
    if ((S.capsLeft || 0) <= 0) {
      T.sheet({
        icon: '🎰', kicker: 'FREE CAPSULE', title: '오늘 캡슐을 다 뽑았어요',
        desc: '무료 캡슐은 하루 ' + CAPS + '회입니다.<br>내일 다시 채워집니다.',
        actions: [{ label: '확인', cls: 'ghost' }]
      });
      return;
    }
    var root = document.getElementById('modal-root');
    if (!root) return;
    root.innerHTML =
      '<div class="cap-modal" id="cap-modal">' +
        '<div class="cap-box">' +
          '<div class="cap-head"><b>무료 캡슐 뽑기</b><span>' + (CAPS - S.capsLeft + 1) + ' / ' + CAPS + '회</span></div>' +
          '<div class="cap-machine">' +
            '<div class="cap-dome"><span class="cap-ball b1"></span><span class="cap-ball b2"></span><span class="cap-ball b3"></span><span class="cap-ball b4"></span><span class="cap-ball b5"></span></div>' +
            '<div class="cap-body"><div class="cap-slot"></div></div>' +
            '<div class="cap-handle"></div>' +
          '</div>' +
          '<div class="cap-result" id="cap-result"><b>?</b><i>무료 포인트가 들어 있어요</i></div>' +
          '<button class="gbtn gold block" id="cap-go" type="button"><span class="bi"><b>캡슐 뽑기</b><i>무료 · 하루 ' + CAPS + '회</i></span></button>' +
          '<button class="cap-close" id="cap-close" type="button">나중에</button>' +
        '</div>' +
      '</div>';
    var modal = $('#cap-modal', root);
    requestAnimationFrame(function () { modal.classList.add('open'); });
    function close() {
      modal.classList.remove('open');
      setTimeout(function () { root.innerHTML = ''; }, 220);
    }
    $('#cap-close', root).addEventListener('click', function () { T.sfx.click(); close(); });
    modal.addEventListener('click', function (ev) { if (ev.target === modal) close(); });

    var busy = false;
    $('#cap-go', root).addEventListener('click', function () {
      if (busy) return;
      busy = true;
      T.sfx.shuffle();
      var machine = $('.cap-machine', root);
      machine.classList.add('spin');
      var res = $('#cap-result', root);
      res.className = 'cap-result rolling';
      var btn = this;
      btn.disabled = true;
      var roll = setInterval(function () {
        res.querySelector('b').textContent = fmt((1 + T.rand(5)) * 1000);
      }, 90);
      setTimeout(function () {
        clearInterval(roll);
        var table = [1000, 1000, 1000, 2000, 2000, 3000, 3000, 5000];
        var win = table[T.rand(table.length)];
        S.capsLeft = Math.max(0, (S.capsLeft || 0) - 1);
        T.credit(win);
        T.save();
        machine.classList.remove('spin');
        machine.classList.add('open-pop');
        res.className = 'cap-result won';
        res.innerHTML = '<b>+' + fmt(win) + '</b><i>P 획득!</i>';
        T.sfx.jackpot();
        T.haptic && T.haptic('success');
        T.toast('무료 캡슐 +' + fmt(win) + ' P', 'gold');
        btn.innerHTML = '<span class="bi"><b>한 번 더 뽑기</b><i>남은 ' + S.capsLeft + '회</i></span>';
        btn.disabled = S.capsLeft <= 0;
        if (S.capsLeft <= 0) btn.innerHTML = '<span class="bi"><b>오늘 캡슐 완료</b><i>내일 다시 채워집니다</i></span>';
        paintLobby();
        setTimeout(function () { machine.classList.remove('open-pop'); busy = false; }, 400);
        T.fx && T.fx.coinBurst(window.innerWidth / 2, window.innerHeight / 2);
      }, 1150);
    });
  }

  /* ══════════════════════ 저금통 ══════════════════════ */
  function openPiggy() {
    var amt = S.piggy || 0;
    T.sheet({
      icon: '🐷', kicker: 'PIGGY BANK', title: '승리 저금통',
      desc: '게임에서 이길 때마다 순이익의 10%가 저금통에 쌓입니다.<br>한 번에 깨서 꺼낼 수 있어요.',
      amount: '+' + fmt(amt) + ' P',
      body:
        '<div class="pig-bar"><i style="width:' + Math.min(100, Math.round(amt / 200000 * 100)) + '%"></i></div>' +
        '<div class="pig-legend"><span>0 P</span><span>최대 200,000 P</span></div>' +
        '<p class="tiny-note">저금통은 하루에 몇 번이든 깰 수 있습니다.</p>',
      actions: [
        amt > 0
          ? { label: fmt(amt) + ' P 깨기', cls: 'gold', onClick: function () {
              T.credit(amt);
              S.piggy = 0;
              T.save();
              T.sfx.coin();
              T.toast('저금통 +' + fmt(amt) + ' P', 'gold');
              paintLobby();
            } }
          : { label: '아직 비어 있어요', cls: 'dark' },
        { label: '닫기', cls: 'ghost' }
      ]
    });
  }

  /* ══════════════════════ 출석 · 미션 화면 ══════════════════════ */
  function todayPlays() {
    var k = today();
    return (S.history || []).filter(function (h) { return T.dateKey(new Date(h.t)) === k; }).length;
  }

  function paintAttend() {
    ensureDay();
    var streak = S.attendStreak || 0;
    var done = S.lastAttend === today();
    var grid = document.getElementById('at-grid');
    if (grid) {
      var cells = [];
      for (var i = 0; i < 7; i++) {
        var claimed = i < streak;
        var isToday = (i === Math.min(streak, 6)) && !done;
        cells.push('<div class="attend-day' + (claimed ? ' done' : '') + (isToday ? ' today' : '') + '">' +
          '<span>' + (i + 1) + '일</span><b>' + (i === 6 ? '+3,000' : '+1,000') + '</b>' +
          (claimed ? '<i>✓</i>' : '') + '</div>');
      }
      grid.innerHTML = cells.join('');
    }
    var st = document.getElementById('at-streak');
    if (st) st.textContent = streak + '일 연속';
    var cb = document.getElementById('at-claim');
    if (cb) {
      cb.disabled = done;
      cb.querySelector('b').textContent = done ? '오늘 출석 완료' : '출석하고 +1,000 P';
      cb.querySelector('i').textContent = done ? '내일 또 만나요' : '하루 한 번 무료';
    }
    var plays = todayPlays();
    var pl = document.getElementById('at-plays');
    if (pl) pl.textContent = plays + '판';
    var box = document.getElementById('at-missions');
    if (box) {
      var pct = Math.min(100, Math.round(plays / 3 * 100));
      var claimed = S.missionPlaysClaimed === today();
      var capsUsed = CAPS - (S.capsLeft || 0);
      var capsClaimed = S.missionCapsClaimed === today();
      box.innerHTML =
        '<div class="mission hgm">' +
          '<span class="mi">🎴</span>' +
          '<span class="mt"><b>오늘 3판 플레이</b><small>' + Math.min(plays, 3) + ' / 3 판</small></span>' +
          '<span class="mbar"><i style="width:' + pct + '%"></i></span>' +
          (claimed ? '<span class="mrw done">완료</span>' : '<span class="mrw">+2,000P</span>') +
        '</div>' +
        '<div class="mission hgm">' +
          '<span class="mi">🎰</span>' +
          '<span class="mt"><b>무료 캡슐 뽑기</b><small>' + Math.min(capsUsed, 1) + ' / 1 회</small></span>' +
          '<span class="mbar"><i style="width:' + (capsUsed ? 100 : 0) + '%"></i></span>' +
          (capsClaimed ? '<span class="mrw done">완료</span>' : '<span class="mrw">+1,000P</span>') +
        '</div>';
    }
    var mc = document.getElementById('at-mission-claim');
    if (mc) {
      var capsUsed2 = CAPS - (S.capsLeft || 0);
      var canPlays = plays >= 3 && S.missionPlaysClaimed !== today();
      var canCaps = capsUsed2 > 0 && S.missionCapsClaimed !== today();
      var total = (canPlays ? 2000 : 0) + (canCaps ? 1000 : 0);
      mc.disabled = total === 0;
      mc.querySelector('b').textContent = total > 0 ? '미션 보상 받기 +' + fmt(total) + 'P'
        : (S.missionPlaysClaimed === today() && S.missionCapsClaimed === today()) ? '오늘 보상 수령 완료' : (3 - plays) + '판 더 필요';
      mc.querySelector('i').textContent = total > 0 ? '받을 수 있는 보상 모두 받기' : '3판 플레이 · 캡슐 뽑기';
    }
    paintLobby();
  }

  function bindAttend() {
    var cb = document.getElementById('at-claim');
    if (cb && !cb.dataset.bound) {
      cb.dataset.bound = '1';
      cb.addEventListener('click', function () {
        var k = today();
        if (S.lastAttend === k) return;
        var y = new Date(); y.setDate(y.getDate() - 1);
        var yk = T.dateKey(y);
        S.attendStreak = (S.lastAttend === yk) ? Math.min(7, (S.attendStreak || 0) + 1) : 1;
        S.lastAttend = k;
        var bonus = S.attendStreak === 7 ? 3000 : 1000;
        T.credit(bonus);
        T.save();
        T.sfx.coin();
        T.toast('출석 완료 +' + fmt(bonus) + ' P', 'gold');
        paintAttend();
      });
    }
    var mc = document.getElementById('at-mission-claim');
    if (mc && !mc.dataset.bound) {
      mc.dataset.bound = '1';
      mc.addEventListener('click', function () {
        var plays2 = todayPlays();
        var capsUsed = CAPS - (S.capsLeft || 0);
        var gain = 0;
        if (plays2 >= 3 && S.missionPlaysClaimed !== today()) { S.missionPlaysClaimed = today(); gain += 2000; }
        if (capsUsed > 0 && S.missionCapsClaimed !== today()) { S.missionCapsClaimed = today(); gain += 1000; }
        if (!gain) { T.toast('받을 수 있는 보상이 없습니다'); return; }
        T.credit(gain);
        T.save();
        T.sfx.coin();
        T.toast('미션 보상 +' + fmt(gain) + ' P', 'gold');
        paintAttend();
      });
    }
  }

  /* ══════════════════════ 상점 ══════════════════════ */
  var shopTab = 'avatar';

  function paintShop() {
    ensureDay();
    var grid = document.getElementById('shop-grid');
    if (!grid) return;
    $$('.shop-tab').forEach(function (b) { b.classList.toggle('on', b.dataset.shop === shopTab); });
    if (shopTab === 'avatar') {
      grid.innerHTML = AVATARS.map(function (a, i) {
        var owned = (S.ownedAvatars || []).indexOf(i) >= 0;
        var using = S.avatarIdx === i;
        return '<div class="shop-item' + (using ? ' using' : '') + '">' +
          '<span class="si-art av">' + T.avatar(i) + '</span>' +
          '<b>' + a.name + '</b>' +
          (using ? '<span class="si-state on">착용중</span>'
                 : owned ? '<button class="si-btn" data-wear-av="' + i + '" type="button">착용하기</button>'
                 : '<button class="si-btn buy" data-buy-av="' + i + '" type="button">' + fmt(a.price) + ' P</button>') +
        '</div>';
      }).join('');
    } else {
      grid.innerHTML = THEMES.map(function (t) {
        var owned = (S.ownedThemes || []).indexOf(t.id) >= 0;
        var using = S.theme === t.id;
        return '<div class="shop-item' + (using ? ' using' : '') + '">' +
          '<span class="si-art theme" style="background:' + t.felt + '"><i>花</i></span>' +
          '<b>' + t.name + '</b>' +
          (using ? '<span class="si-state on">사용중</span>'
                 : owned ? '<button class="si-btn" data-wear-th="' + t.id + '" type="button">적용하기</button>'
                 : '<button class="si-btn buy" data-buy-th="' + t.id + '" type="button">' + fmt(t.price) + ' P</button>') +
        '</div>';
      }).join('');
    }
    grid.onclick = function (ev) {
      var b = ev.target.closest('button');
      if (!b) return;
      if (b.dataset.buyAv != null) {
        var i = Number(b.dataset.buyAv);
        var price = AVATARS[i].price;
        if (S.points < price) { T.toast('포인트가 부족합니다'); return; }
        T.spend(price);
        (S.ownedAvatars = S.ownedAvatars || [0]).push(i);
        S.avatarIdx = i;
        T.save();
        T.sfx.coin();
        T.toast('아바타를 구매하고 착용했습니다');
        paintShop(); paintLobby();
      } else if (b.dataset.wearAv != null) {
        S.avatarIdx = Number(b.dataset.wearAv);
        T.save(); T.sfx.click();
        paintShop(); paintLobby();
      } else if (b.dataset.buyTh) {
        var th = THEMES.filter(function (x) { return x.id === b.dataset.buyTh; })[0];
        if (!th) return;
        if (S.points < th.price) { T.toast('포인트가 부족합니다'); return; }
        T.spend(th.price);
        (S.ownedThemes = S.ownedThemes || ['emerald']).push(th.id);
        S.theme = th.id;
        T.save();
        T.sfx.coin();
        T.toast(th.name + ' 테마를 적용했습니다');
        paintShop(); paintLobby();
      } else if (b.dataset.wearTh) {
        S.theme = b.dataset.wearTh;
        T.save(); T.sfx.click();
        paintShop(); paintLobby();
      }
    };
  }

  function bindShopTabs() {
    $$('.shop-tab').forEach(function (b) {
      if (b.dataset.bound) return;
      b.dataset.bound = '1';
      b.addEventListener('click', function () {
        shopTab = b.dataset.shop;
        T.sfx.click();
        paintShop();
      });
    });
  }

  /* ══════════════════════ 내 정보 ══════════════════════ */
  function paintMyPage() {
    var av = document.getElementById('mp-avatar');
    if (av) av.innerHTML = T.avatar('me');
    var n = document.getElementById('mp-name');
    var src = document.getElementById('who-name');
    if (n && src) n.textContent = src.textContent;
    var lv = document.getElementById('mp-level');
    var srcLv = document.getElementById('user-lv');
    if (lv && srcLv) lv.textContent = srcLv.textContent + ' · 웹';
    var hc = document.getElementById('hist-count');
    if (hc) hc.textContent = (S.history || []).length + '건';
  }

  /* ══════════════════════ 초기화 ══════════════════════ */
  function init() {
    ensureDay();
    document.body.dataset.theme = S.theme || 'emerald';
    var cap = document.getElementById('btn-capsule');
    if (cap) cap.addEventListener('click', function () { T.sfx.click(); openCapsule(); });
    var pig = document.getElementById('btn-piggy');
    if (pig) pig.addEventListener('click', function () { T.sfx.click(); openPiggy(); });
    bindAttend();
    bindShopTabs();
    paintLobby();
    paintAttend();
    paintShop();
  }

  window.LOBBY = {
    paintLobby: paintLobby,
    paintAttend: paintAttend,
    paintShop: paintShop,
    paintMyPage: paintMyPage,
    paintSound: paintSound,
    openCapsule: openCapsule,
    openPiggy: openPiggy
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else setTimeout(init, 0);
}());
