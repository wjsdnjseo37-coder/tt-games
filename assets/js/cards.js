/* ============================================================
   TT GAMES · cards.js
   트럼프 카드 덱과 포커 족보 판정 엔진
   ============================================================ */
(function () {
  'use strict';

  var SUITS = ['S', 'H', 'D', 'C'];
  var RANK_LABEL = { 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10', 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
  var POKER_NAMES = ['탑', '원페어', '투페어', '트리플', '스트레이트', '플러시', '풀하우스', '포카드', '스트레이트 플러시'];
  var POKER_NAMES_EN = ['High Card', 'One Pair', 'Two Pair', 'Three of a Kind', 'Straight', 'Flush', 'Full House', 'Four of a Kind', 'Straight Flush'];

  function makeCard(s, r) {
    return { s: s, r: r, rank: RANK_LABEL[r], suit: s };
  }

  function deck52() {
    var d = [];
    for (var i = 0; i < SUITS.length; i++) {
      for (var r = 2; r <= 14; r++) d.push(makeCard(SUITS[i], r));
    }
    return d;
  }

  /* ---------------------------------------------------------- 5장 판정 */
  function evaluate5(cards) {
    var r = cards.map(function (c) { return c.r; }).sort(function (a, b) { return b - a; });
    var suits = cards.map(function (c) { return c.s; });
    var flush = suits.every(function (s) { return s === suits[0]; });

    var counts = {};
    r.forEach(function (v) { counts[v] = (counts[v] || 0) + 1; });
    var groups = Object.keys(counts).map(function (k) { return { r: Number(k), n: counts[k] }; });
    groups.sort(function (a, b) { return b.n - a.n || b.r - a.r; });

    var uniq = groups.map(function (g) { return g.r; }).sort(function (a, b) { return b - a; });
    var straightHigh = 0;
    if (uniq.length === 5) {
      if (uniq[0] - uniq[4] === 4) straightHigh = uniq[0];
      else if (uniq[0] === 14 && uniq[1] === 5) straightHigh = 5; // A-2-3-4-5
    }

    var cat = 0, tb = [];

    if (flush && straightHigh) { cat = 8; tb = [straightHigh]; }
    else if (groups[0].n === 4) { cat = 7; tb = [groups[0].r, groups[1].r]; }
    else if (groups[0].n === 3 && groups[1].n === 2) { cat = 6; tb = [groups[0].r, groups[1].r]; }
    else if (flush) { cat = 5; tb = r.slice(); }
    else if (straightHigh) { cat = 4; tb = [straightHigh]; }
    else if (groups[0].n === 3) {
      cat = 3;
      tb = [groups[0].r].concat(groups.slice(1).map(function (g) { return g.r; }).sort(function (a, b) { return b - a; }));
    } else if (groups[0].n === 2 && groups[1].n === 2) {
      cat = 2;
      var hi = Math.max(groups[0].r, groups[1].r), lo = Math.min(groups[0].r, groups[1].r);
      tb = [hi, lo, groups[2].r];
    } else if (groups[0].n === 2) {
      cat = 1;
      tb = [groups[0].r].concat(groups.slice(1).map(function (g) { return g.r; }).sort(function (a, b) { return b - a; }));
    } else {
      cat = 0; tb = r.slice();
    }

    var score = cat * 1e10;
    for (var i = 0; i < 5; i++) score += (tb[i] || 0) * Math.pow(15, 4 - i);
    return { cat: cat, tb: tb, score: score, name: POKER_NAMES[cat], nameEn: POKER_NAMES_EN[cat] };
  }

  /* ---------------------------------------------------------- 7장 → 최고 5장 */
  var COMBOS7 = (function () {
    var out = [];
    for (var a = 0; a < 7; a++) for (var b = a + 1; b < 7; b++) for (var c = b + 1; c < 7; c++)
      for (var d = c + 1; d < 7; d++) for (var e = d + 1; e < 7; e++) out.push([a, b, c, d, e]);
    return out;
  }());

  function evaluate(cards) {
    if (!cards || !cards.length) return { cat: 0, tb: [], score: 0, name: '탑', nameEn: 'High Card', best: [] };
    if (cards.length < 5) return partial(cards);
    if (cards.length === 5) {
      var ev = evaluate5(cards);
      ev.best = cards.slice();
      return ev;
    }
    var combos = (cards.length === 7) ? COMBOS7 : kCombo(cards.length, 5);
    var best = null, bestCards = null;
    for (var i = 0; i < combos.length; i++) {
      var idx = combos[i];
      var hand = [cards[idx[0]], cards[idx[1]], cards[idx[2]], cards[idx[3]], cards[idx[4]]];
      var e = evaluate5(hand);
      if (!best || e.score > best.score) { best = e; bestCards = hand; }
    }
    best.best = bestCards;
    return best;
  }

  function kCombo(n, k) {
    var out = [], cur = [];
    (function go(start) {
      if (cur.length === k) { out.push(cur.slice()); return; }
      for (var i = start; i < n; i++) { cur.push(i); go(i + 1); cur.pop(); }
    }(0));
    return out;
  }

  /* 5장 미만일 때의 간이 강도 (AI 판단용) */
  function partial(cards) {
    if (!cards.length) return { cat: 0, tb: [], score: 0, name: '탑', nameEn: 'High Card', best: [] };
    var counts = {};
    cards.forEach(function (c) { counts[c.r] = (counts[c.r] || 0) + 1; });
    var groups = Object.keys(counts).map(function (k) { return { r: Number(k), n: counts[k] }; });
    groups.sort(function (a, b) { return b.n - a.n || b.r - a.r; });
    var maxR = Math.max.apply(null, cards.map(function (c) { return c.r; }));
    var cat = 0, tb = [];
    if (groups[0].n >= 3) { cat = 3; tb = [groups[0].r]; }
    else if (groups[0].n === 2) { cat = 1; tb = [groups[0].r]; }
    else { cat = 0; tb = [maxR]; }
    return { cat: cat, tb: tb, score: cat * 1e10 + (tb[0] || 0) * 1e8, name: POKER_NAMES[cat], nameEn: POKER_NAMES_EN[cat], best: cards.slice() };
  }

  /* ---------------------------------------------------------- 블랙잭 */
  function bjValue(cards) {
    var total = 0, aces = 0;
    cards.forEach(function (c) {
      if (c.r === 14) { total += 11; aces++; }
      else if (c.r >= 10) total += 10;
      else total += c.r;
    });
    while (total > 21 && aces > 0) { total -= 10; aces--; }
    return total;
  }

  function bjSoft(cards) {
    var total = 0, aces = 0;
    cards.forEach(function (c) {
      if (c.r === 14) { total += 11; aces++; }
      else if (c.r >= 10) total += 10;
      else total += c.r;
    });
    while (total > 21 && aces > 0) { total -= 10; aces--; }
    return aces > 0; // 소프트 여부 (A를 11로 계산 중)
  }

  /* ---------------------------------------------------------- 로우바둑이 */
  /* 4장 중 무늬·숫자가 모두 다른 카드만 사용. 장수가 많을수록, 탑이 낮을수록 강함 */
  function badugi(cards) {
    var n = cards.length;
    var best = null;
    for (var size = Math.min(4, n); size >= 1; size--) {
      var combos = kCombo(n, size);
      for (var ci = 0; ci < combos.length; ci++) {
        var hand = combos[ci].map(function (i) { return cards[i]; });
        var suits = {}, ranks = {}, ok = true;
        for (var h = 0; h < hand.length; h++) {
          var s = hand[h].s, r = hand[h].r === 14 ? 1 : hand[h].r;
          if (suits[s] || ranks[r]) { ok = false; break; }
          suits[s] = 1; ranks[r] = 1;
        }
        if (!ok) continue;
        var sorted = hand.slice().sort(function (a, b) {
          return (b.r === 14 ? 1 : b.r) - (a.r === 14 ? 1 : a.r);
        });
        var key = [size].concat(sorted.map(function (c) { return c.r === 14 ? 1 : c.r; }));
        if (!best || betterBadugi(key, best.key)) best = { hand: sorted, key: key, size: size };
      }
      if (best) break;
    }
    if (!best) best = { hand: [], key: [0], size: 0 };
    var ranks2 = best.hand.map(function (c) { return c.rank; });
    var nm;
    if (best.size === 4) nm = (ranks2.join('-') === 'A-2-3-4') ? '골프' : '메이드';
    else if (best.size === 3) nm = '베이스';
    else if (best.size === 2) nm = '투베이스';
    else nm = '쓰리베이스';
    var top = best.size ? ranks2[0] : '-';
    return {
      size: best.size, hand: best.hand, key: best.key, name: nm, top: top,
      text: best.size ? nm + ' (' + ranks2.join('-') + ')' : '노메이드'
    };
  }

  function betterBadugi(a, b) {
    if (a[0] !== b[0]) return a[0] > b[0];
    for (var i = 1; i < Math.max(a.length, b.length); i++) {
      var x = a[i] == null ? 0 : a[i], y = b[i] == null ? 0 : b[i];
      if (x !== y) return x < y;
    }
    return false;
  }

  /* ---------------------------------------------------------- 원카드 덱 */
  function deckOneCard() {
    var d = deck52();
    // 원카드용 표기: 숫자/그림 그대로 사용, 조커 2장 추가
    d.push({ s: 'JK', r: 0, rank: 'JOKER', suit: 'JK', joker: true });
    d.push({ s: 'JK', r: 0, rank: 'JOKER', suit: 'JK', joker: true });
    return d;
  }

  window.TT_CARDS = {
    SUITS: SUITS,
    RANK_LABEL: RANK_LABEL,
    POKER_NAMES: POKER_NAMES,
    POKER_NAMES_EN: POKER_NAMES_EN,
    deck52: deck52,
    deckOneCard: deckOneCard,
    evaluate: evaluate,
    evaluate5: evaluate5,
    badugi: badugi,
    betterBadugi: betterBadugi,
    bjValue: bjValue,
    bjSoft: bjSoft
  };
}());
