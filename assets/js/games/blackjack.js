/* ============================================================
   TT GAMES · games/blackjack.js — 블랙잭 21
   딜러 vs 플레이어 · 히트/스탠드/더블다운 · A 1/11 · 블랙잭 1.5배
   ============================================================ */
(function () {
  'use strict';
  var T = window.TT;
  var C = window.TT_CARDS;
  var G = null;

  var game = {
    id: 'blackjack',
    name: '블랙잭',
    short: '블랙잭',
    sub: 'BLACKJACK 21',
    tagline: '21에 가까운 쪽이 이깁니다',
    badge: 'NEW',
    tint: '#e0b25c',
    minStake: 1000,
    rule: '딜러보다 21에 가깝게 만들면 승리 · 블랙잭은 1.5배 · 딜러는 16 이하에서 히트, 17 이상에서 스탠드',
    art: '<div class="chan-art-big gold">21</div><div class="chan-suits small"><i>♥</i><i>♠</i></div>',

    mount: mount,
    unmount: unmount
  };

  function mount(host, ctx) {
    G = {
      host: host, ctx: ctx, dead: false, busy: false,
      stake: T.state.stakes[game.id] || 5000,      deck: [], dealer: [], me: [], dealerHidden: true, done: true, doubled: false
    };
    host.innerHTML =
      '<div class="tbl bj" data-emblem="21">' +
        '<div class="bj-side dealer">' +
          '<div class="bj-head"><span class="ava dealer">🎩</span><div class="seat-id"><b>딜러</b><small>DEALER</small></div><span class="bj-total" id="bj-dv">-</span></div>' +
          '<div class="bj-cards" id="bj-dealer"></div>' +
        '</div>' +
        '<div class="bj-center">' +
          '<div class="roundtag" id="bj-msg">테이블에 오신 것을 환영합니다</div>' +
          '<div class="bj-shoe"><i></i><i></i><i></i><i></i></div>' +
          '<div class="bj-betzone"><span>BET</span><b id="bj-bet">0</b><i>P</i></div>' +
          '<div class="bj-rule">BLACKJACK PAYS 3 TO 2 · DEALER STANDS ON 17</div>' +
        '</div>' +
        '<div class="bj-side me">' +
          '<div class="bj-cards" id="bj-me"></div>' +
          '<div class="bj-head"><span class="ava me">나</span><div class="seat-id"><b>나</b><small>PLAYER</small></div><span class="bj-total" id="bj-pv">-</span></div>' +
        '</div>' +
        '<div class="actionbar" id="bj-act"></div>' +
      '</div>';
    G.root = host.querySelector('.tbl');
    idle();
  }

  function unmount() { if (G) G.dead = true; G = null; }
  function $(s) { return G.root.querySelector(s); }

  function idle() {
    G.busy = false; G.ctx.setBusy(false); G.done = true;
    if (G.baseStake) G.stake = G.baseStake;
    G.dealer = []; G.me = []; G.dealerHidden = true;
    $('#bj-dealer').innerHTML = '';
    $('#bj-me').innerHTML = '';
    $('#bj-dv').textContent = '-';
    $('#bj-pv').textContent = '-';
    $('#bj-msg').textContent = '판돈을 정하고 시작하세요';

    var bar = $('#bj-act');
    bar.innerHTML = '';
    bar.className = 'actionbar idle';
    var picker = T.stakePicker({
      label: '판돈',
      hint: '이 포인트를 걸고 시작합니다 (보유 ' + T.fmt(T.state.points) + 'P)',
      value: G.stake, min: 1000, step: 1000,
      max: Math.max(1000, Math.min(100000, T.state.points)),
      chips: [1, 5, 10, 20],
      onChange: function (v) { G.stake = v; T.updateStake(game.id, v); }
    });
    bar.appendChild(picker);
    bar.appendChild(T.mkBtn('딜 시작', 'primary big', deal, { sub: '딜러와 1:1 승부' }));
    bar.appendChild(T.el('p', 'tbl-note', '블랙잭 승리 시 판돈의 1.5배를 받습니다'));
  }

  async function deal() {
    var stake = G.stake;
    if (!T.ensureFunds(stake)) return;
    if (!T.spend(stake)) return;

    G.baseStake = stake;
    G.busy = true; G.ctx.setBusy(true); G.done = false; G.doubled = false;
    G.deck = T.shuffle(C.deck52());
    G.me = []; G.dealer = []; G.dealerHidden = true;
    $('#bj-dealer').innerHTML = '';
    $('#bj-me').innerHTML = '';
    $('#bj-msg').textContent = '카드를 나눕니다';
    var betEl = $('#bj-bet');
    if (betEl) betEl.textContent = T.fmt(stake);
    T.sfx.shuffle();
    var bar = $('#bj-act');
    bar.innerHTML = '<div class="wait-note">딜링 중…</div>';
    bar.className = 'actionbar';
    await T.sleep(300);
    if (G.dead) return;

    for (var i = 0; i < 2; i++) {
      G.me.push(G.deck.pop());
      paint();
      T.sfx.deal(i);
      await T.sleep(220); if (G.dead) return;
      G.dealer.push(G.deck.pop());
      paint();
      T.sfx.deal(i + 2);
      await T.sleep(220); if (G.dead) return;
    }

    var pv = C.bjValue(G.me);
    if (pv === 21) {
      await T.sleep(200);
      if (G.dead) return;
      G.dealerHidden = false;
      paint(true);
      await T.sleep(600);
      if (G.dead) return;
      var dv = C.bjValue(G.dealer);
      if (dv === 21) return settle('push', '양쪽 블랙잭 · 무승부');
      return settle('blackjack', '블랙잭!');
    }

    playerTurn();
  }

  function playerTurn() {
    var bar = $('#bj-act');
    bar.innerHTML = '';
    bar.className = 'actionbar bj-actions';
    $('#bj-msg').textContent = '내 차례 · 선택하세요';
    var pv = C.bjValue(G.me);
    var canDouble = G.me.length === 2 && T.state.points >= G.stake;

    bar.appendChild(T.mkBtn('히트', 'primary', hit, { sub: '한 장 더' }));
    bar.appendChild(T.mkBtn('스탠드', 'dark', stand, { sub: pv + '에서 멈춤' }));
    if (canDouble) {
      bar.appendChild(T.mkBtn('더블', 'gold', doubleDown, { sub: '+' + T.fmt(G.stake) + 'P' }));
    }
  }

  async function hit() {
    if (G.done) return;
    lock();
    G.me.push(G.deck.pop());
    paint();
    T.sfx.deal();
    await T.sleep(320); if (G.dead) return;
    var pv = C.bjValue(G.me);
    if (pv > 21) return settle('bust', '21 초과 · 버스트');
    if (pv === 21) return stand();
    playerTurn();
  }

  async function doubleDown() {
    if (G.done) return;
    if (!T.spend(G.stake)) return;
    G.stake = G.stake * 2;
    G.doubled = true;
    lock();
    $('#bj-msg').textContent = '더블다운 · 카드 한 장';
    G.me.push(G.deck.pop());
    paint();
    T.sfx.deal();
    T.sfx.chip(2);
    await T.sleep(420); if (G.dead) return;
    if (C.bjValue(G.me) > 21) return settle('bust', '21 초과 · 버스트');
    stand();
  }

  function lock() {
    var bar = $('#bj-act');
    bar.innerHTML = '<div class="wait-note">카드 확인 중…</div>';
  }

  async function stand() {
    if (G.done) return;
    lock();
    G.dealerHidden = false;
    paint(true);
    T.sfx.flip();
    $('#bj-msg').textContent = '딜러의 차례';
    await T.sleep(480); if (G.dead) return;

    while (C.bjValue(G.dealer) < 17) {
      G.dealer.push(G.deck.pop());
      paint();
      T.sfx.deal();
      await T.sleep(420); if (G.dead) return;
    }

    var pv = C.bjValue(G.me), dv = C.bjValue(G.dealer);
    if (dv > 21) return settle('win', '딜러 버스트 · ' + dv + '점');
    if (pv > dv) return settle('win', pv + ' vs ' + dv + ' · 내 승');
    if (pv === dv) return settle('push', pv + ' vs ' + dv + ' · 무승부');
    return settle('lose', pv + ' vs ' + dv + ' · 딜러 승');
  }

  function paint(force) {
    var meBox = $('#bj-me'), dvBox = $('#bj-dealer');
    if (force) { meBox.innerHTML = ''; dvBox.innerHTML = ''; }
    while (meBox.children.length < G.me.length) {
      var n = T.playingCard(G.me[meBox.children.length], { cls: 'md deal-in' });
      meBox.appendChild(n);
    }
    var need = G.dealer.length;
    for (var i = dvBox.children.length; i < need; i++) {
      var down = i === 1 && G.dealerHidden;
      dvBox.appendChild(T.playingCard(down ? null : G.dealer[i], { down: down, cls: 'md deal-in' }));
    }
    var pv = C.bjValue(G.me);
    $('#bj-pv').textContent = G.me.length ? (pv + (pv === 21 && G.me.length === 2 ? ' BJ' : '')) : '-';
    $('#bj-dv').textContent = G.dealer.length ? (G.dealerHidden ? C.bjValue([G.dealer[0]]) + ' + ?' : C.bjValue(G.dealer)) : '-';
    $('#bj-pv').classList.toggle('bust', pv > 21);
  }

  function settle(kind, detail) {
    G.done = true;
    G.busy = false; G.ctx.setBusy(false);
    var stake = G.stake;
    var payout = 0, net = 0, title = '', msg = '';
    if (kind === 'blackjack') {
      payout = Math.round(stake * 2.5);
      net = payout - stake;
      title = '블랙잭!';
      msg = '블랙잭은 1.5배로 정산됩니다.';
    } else if (kind === 'win') {
      payout = stake * 2; net = stake;
      title = '승리!';
      msg = detail;
    } else if (kind === 'push') {
      payout = stake; net = 0;
      title = '무승부';
      msg = detail;
    } else {
      payout = 0; net = -stake;
      title = kind === 'bust' ? '버스트' : '아쉽습니다';
      msg = detail;
    }
    if (payout) T.credit(payout);
    var be = $('#bj-bet');
    if (be) be.textContent = T.fmt(stake);

    T.record({
      game: game.id, gameName: game.name, ico: '♥',
      bet: stake, payout: payout,
      detail: detail + (G.doubled ? ' (더블)' : '')
    });

    $('#bj-msg').textContent = title + ' · ' + detail;
    T.result({
      net: net,
      kicker: kind === 'blackjack' ? 'BLACKJACK' : (kind === 'push' ? 'PUSH' : (net > 0 ? 'WIN' : 'LOSE')),
      title: title,
      desc: msg + (net > 0 ? '<br>정산 <b>+' + T.fmt(net) + 'P</b>' : ''),
      tone: kind === 'push' ? 'push' : undefined,
      replay: function () { if (G.baseStake) G.stake = G.baseStake; deal(); },
      leave: idle
    });
  }

  T.registerGame(game);
}());
