/* ============================================================
   TT GAMES · games/blackjack.js — 한게임 블랙잭 21
   딜러 vs 플레이어 · 히트/스탠드/더블다운 · 블랙잭 1.5배
   ============================================================ */
(function () {
  'use strict';
  var T = window.TT;
  var C = window.TT_CARDS;
  var G = null;

  var game = {
    id: 'blackjack',
    name: '한게임 블랙잭',
    short: '블랙잭',
    sub: 'BLACKJACK 21',
    tagline: '21에 가까운 쪽이 이깁니다',
    badge: 'NEW',
    live: 'AI 딜러',
    tint: 'rgba(255,205,120,.5)',
    chClass: 'po-blackjack',
    minStake: 1000,
    rule: '딜러보다 21에 가깝게 · 블랙잭 1.5배',
    art: function () {
      return '<span class="big gold">21</span><div class="pips" style="left:12px;top:50%;position:absolute;display:flex;flex-direction:column;gap:0"><i style="font-size:20px">♥</i><i style="font-size:20px">♠</i></div>';
    },
    mount: mount,
    unmount: unmount,
    abort: function () { if (G) G.dead = true; }
  };

  function mount(host, ctx) {
    G = {
      host: host, ctx: ctx, dead: false, busy: false,
      room: ctx.room, stake: ctx.stake || 5000,
      deck: [], dealer: [], me: [], dealerHidden: true, done: true, doubled: false
    };
    host.innerHTML =
      '<div class="tbl bj">' +
        '<div class="felt"></div><div class="woodrim"></div>' +
        '<div class="bj-table"></div>' +
        '<div class="bj-arc"><span>BLACKJACK PAYS 3 TO 2</span><b>21</b><span style="margin-top:0">DEALER STANDS ON 17</span></div>' +
        '<div class="bj-dealer">' +
          '<div class="seatchip">' +
            '<div class="avatar sm" data-av="dealer"></div>' +
            '<div class="seat-id"><b>딜러</b><small>DEALER</small></div>' +
            '<span class="bj-total dim" id="bj-dv">-</span>' +
          '</div>' +
          '<div class="bj-cards" id="bj-dealer"></div>' +
        '</div>' +
        '<div class="bj-player">' +
          '<div class="bj-cards" id="bj-me"></div>' +
          '<div class="seatchip">' +
            '<div class="avatar sm" data-av="me"></div>' +
            '<div class="seat-id"><b>나</b><small>PLAYER</small></div>' +
            '<span class="bj-total" id="bj-pv">-</span>' +
          '</div>' +
          '<div class="bj-bet" id="bj-bet" hidden></div>' +
        '</div>' +
        '<div class="actionbar" id="bj-act"></div>' +
      '</div>';
    G.root = host.querySelector('.tbl');
    G.root.querySelectorAll('[data-av]').forEach(function (n) {
      n.innerHTML = T.avatar(n.dataset.av === 'me' ? 0 : 4);
    });
    idle();
  }

  function unmount() { if (G) G.dead = true; G = null; }
  function $(s) { return G && G.root ? G.root.querySelector(s) : null; }

  function idle() {
    G.busy = false; G.ctx.setBusy(false); G.done = true;
    if (G.baseStake) G.stake = G.baseStake;
    G.dealer = []; G.me = []; G.dealerHidden = true;
    $('#bj-dealer').innerHTML = '';
    $('#bj-me').innerHTML = '';
    $('#bj-dv').textContent = '-';
    $('#bj-pv').textContent = '-';
    $('#bj-dv').className = 'bj-total dim';
    $('#bj-pv').className = 'bj-total';
    var bet = $('#bj-bet'); if (bet) bet.hidden = true;

    var bar = $('#bj-act');
    bar.innerHTML = '';
    bar.className = 'actionbar idle';
    var panel = T.el('div', 'intro-panel');
    panel.style.position = 'relative'; panel.style.left = 'auto'; panel.style.top = 'auto';
    panel.style.transform = 'none'; panel.style.width = '100%';
    panel.innerHTML =
      '<h4><span>' + G.room.name + '</span>' + T.fmt(G.stake) + ' P</h4>' +
      '<div class="intro-row"><b>승부</b><span>딜러보다 21에 가깝게 만들면 승리</span></div>' +
      '<div class="intro-row"><b>블랙잭</b><span>첫 두 장 21 = 1.5배 정산 · 딜러는 17에서 멈춤</span></div>';
    bar.appendChild(panel);
    bar.appendChild(T.mkBtn('딜 시작', 'primary big', deal, { sub: '딜러와 1:1 승부' }));
    bar.appendChild(T.el('p', 'tbl-note', 'A는 1 또는 11로 자동 계산됩니다'));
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
    var bet = $('#bj-bet');
    if (bet) { bet.hidden = false; bet.textContent = T.fmt(stake) + ' P'; }
    T.sfx.shuffle();
    var bar = $('#bj-act');
    bar.innerHTML = '<div class="wait-note">딜링 중…</div>';
    bar.className = 'actionbar';
    await T.sleep(300);
    if (!G || G.dead) return;

    for (var i = 0; i < 2; i++) {
      G.me.push(G.deck.pop());
      paint();
      T.sfx.deal(i);
      await T.sleep(200); if (!G || G.dead) return;
      G.dealer.push(G.deck.pop());
      paint();
      T.sfx.deal(i + 2);
      await T.sleep(200); if (!G || G.dead) return;
    }

    var pv = C.bjValue(G.me);
    if (pv === 21) {
      await T.sleep(200); if (!G || G.dead) return;
      G.dealerHidden = false;
      paint(true);
      T.sfx.flip();
      await T.sleep(650); if (!G || G.dead) return;
      if (C.bjValue(G.dealer) === 21) return settle('push', '양쪽 블랙잭 · 무승부');
      return settle('blackjack', '블랙잭!');
    }
    playerTurn();
  }

  function playerTurn() {
    var bar = $('#bj-act');
    bar.innerHTML = '';
    bar.className = 'actionbar';
    var pv = C.bjValue(G.me);
    var canDouble = G.me.length === 2 && T.state.points >= G.stake;
    bar.appendChild(T.mkBtn('히트', 'primary', hit, { sub: '한 장 더' }));
    bar.appendChild(T.mkBtn('스탠드', 'dark', stand, { sub: pv + '에서 멈춤' }));
    if (canDouble) bar.appendChild(T.mkBtn('더블', 'gold', doubleDown, { sub: '+' + T.fmt(G.stake) + 'P' }));
  }

  async function hit() {
    if (G.done) return;
    lock();
    G.me.push(G.deck.pop());
    paint();
    T.sfx.deal();
    await T.sleep(300); if (!G || G.dead) return;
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
    var bet = $('#bj-bet');
    if (bet) bet.textContent = T.fmt(G.stake) + ' P';
    lock();
    G.me.push(G.deck.pop());
    paint();
    T.sfx.deal();
    T.sfx.chip(2);
    await T.sleep(400); if (!G || G.dead) return;
    if (C.bjValue(G.me) > 21) return settle('bust', '21 초과 · 버스트');
    stand();
  }

  function lock() {
    var bar = $('#bj-act');
    bar.innerHTML = '<div class="wait-note">카드 확인 중…</div>';
    bar.className = 'actionbar';
  }

  async function stand() {
    if (G.done) return;
    lock();
    G.dealerHidden = false;
    paint(true);
    T.sfx.flip();
    await T.sleep(450); if (!G || G.dead) return;

    while (C.bjValue(G.dealer) < 17) {
      G.dealer.push(G.deck.pop());
      paint();
      T.sfx.deal();
      await T.sleep(400); if (!G || G.dead) return;
    }
    var pv = C.bjValue(G.me), dv = C.bjValue(G.dealer);
    if (dv > 21) return settle('win', '딜러 버스트 · ' + dv + '점');
    if (pv > dv) return settle('win', pv + ' vs ' + dv + ' · 내 승');
    if (pv === dv) return settle('push', pv + ' vs ' + dv + ' · 무승부');
    return settle('lose', pv + ' vs ' + dv + ' · 딜러 승');
  }

  function paint(force) {
    if (!G || !G.root) return;
    var meBox = $('#bj-me'), dvBox = $('#bj-dealer');
    if (force) { meBox.innerHTML = ''; dvBox.innerHTML = ''; }
    while (meBox.children.length < G.me.length) {
      meBox.appendChild(T.playingCard(G.me[meBox.children.length]));
    }
    if (force || dvBox.children.length < G.dealer.length) {
      if (force) dvBox.innerHTML = '';
      for (var i = dvBox.children.length; i < G.dealer.length; i++) {
        var down = i === 1 && G.dealerHidden;
        dvBox.appendChild(T.playingCard(down ? null : G.dealer[i], { down: down }));
      }
    }
    var pv = C.bjValue(G.me);
    var pvEl = $('#bj-pv'), dvEl = $('#bj-dv');
    pvEl.textContent = G.me.length ? (pv + (pv === 21 && G.me.length === 2 ? ' BJ' : '')) : '-';
    pvEl.className = 'bj-total' + (pv > 21 ? ' bust' : '');
    dvEl.textContent = G.dealer.length ? (G.dealerHidden ? C.bjValue([G.dealer[0]]) + ' + ?' : C.bjValue(G.dealer)) : '-';
    dvEl.className = 'bj-total' + (G.dealerHidden ? ' dim' : '');
  }

  function settle(kind, detail) {
    G.done = true;
    G.busy = false; G.ctx.setBusy(false);
    var stake = G.stake;
    var payout = 0, net = 0, title = '';
    if (kind === 'blackjack') { payout = Math.round(stake * 2.5); net = payout - stake; title = '블랙잭!'; }
    else if (kind === 'win') { payout = stake * 2; net = stake; title = '승리!'; }
    else if (kind === 'push') { payout = stake; net = 0; title = '무승부'; }
    else { payout = 0; net = -stake; title = kind === 'bust' ? '버스트' : '아쉽습니다'; }
    if (payout) T.credit(payout);

    T.record({
      game: game.id, gameName: '블랙잭', ico: '♥',
      bet: stake, payout: payout,
      detail: detail + (G.doubled ? ' (더블)' : '')
    });

    var receipt =
      '<div class="receipt">' +
        '<div class="rhead">정산 내역서 · ' + G.room.name + '</div>' +
        '<div class="rrow"><b>내 합계</b><span>' + C.bjValue(G.me) + '점</span></div>' +
        '<div class="rrow"><b>딜러</b><span>' + C.bjValue(G.dealer) + '점</span></div>' +
        '<div class="rrow"><b>건 금액</b><span>' + T.fmt(stake) + ' P</span></div>' +
      '</div>';

    T.result({
      net: net,
      kicker: kind === 'blackjack' ? 'BLACKJACK' : (kind === 'push' ? 'PUSH' : (net > 0 ? 'WIN' : 'LOSE')),
      title: title,
      desc: detail + (net > 0 ? '<br>정산 <b>+' + T.fmt(net) + 'P</b>' : ''),
      body: receipt,
      tone: kind === 'push' ? 'push' : undefined,
      replay: function () { if (G.baseStake) G.stake = G.baseStake; deal(); },
      leave: idle
    });
  }

  T.registerGame(game);
}());
