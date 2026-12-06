/* ============================================================
   TT GAMES · hwatu.js
   화투 48장 덱 · 자체 SVG 패 그림 · 섯다 족보 · 맞고 점수
   ============================================================ */
(function () {
  'use strict';

  /* ---------------------------------------------------------- 월별 모티프 */
  function blossom(cx, cy, r, color) {
    var s = '';
    for (var i = 0; i < 5; i++) {
      var a = (Math.PI * 2 / 5) * i - Math.PI / 2;
      s += '<circle cx="' + (cx + Math.cos(a) * r * 0.62).toFixed(1) + '" cy="' + (cy + Math.sin(a) * r * 0.62).toFixed(1) +
        '" r="' + (r * 0.55).toFixed(1) + '" fill="' + color + '"/>';
    }
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.3).toFixed(1) + '" fill="#fff2b8"/>';
    return s;
  }

  function sun(cx, cy, r, color) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + color + '"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r + 3) + '" fill="' + color + '" opacity=".16"/>';
  }

  function pineNeedles(x, y, dir) {
    var s = '';
    for (var i = 0; i < 4; i++) {
      var bx = x + i * 2, by = y + i * 7;
      s += '<path d="M' + bx + ' ' + by + ' q ' + ((8 + i * 2) * dir) + ' -10 ' + ((16 + i * 3) * dir) + ' -2" stroke="#1e4d36" stroke-width="2" fill="none" stroke-linecap="round"/>';
    }
    return s;
  }

  var MOTIF = {
    1: function () {
      return '<g>' +
        sun(78, 32, 12, '#cf3a2c') +
        '<path d="M6 124 C 28 108, 46 100, 76 92" stroke="#2a4a33" stroke-width="4" fill="none" stroke-linecap="round"/>' +
        pineNeedles(16, 98, 1) + pineNeedles(40, 92, 1) +
        '<ellipse cx="44" cy="66" rx="14" ry="9" fill="#fffdf6" stroke="#c9d6c9" stroke-width="1"/>' +
        '<path d="M56 62 q 9 -8 6 -20" stroke="#fffdf6" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
        '<circle cx="62.5" cy="41" r="2.6" fill="#cf3a2c"/>' +
        '<path d="M34 70 q -8 6 -12 2" stroke="#fffdf6" stroke-width="3" fill="none"/>' +
        '</g>';
    },
    2: function () {
      var b = '';
      [[30, 62], [54, 44], [68, 70], [44, 88]].forEach(function (p) { b += blossom(p[0], p[1], 8, '#e88ba8'); });
      return '<g>' +
        '<path d="M12 128 C 34 104, 38 66, 74 34" stroke="#6b4526" stroke-width="4" fill="none" stroke-linecap="round"/>' +
        b +
        '<ellipse cx="70" cy="104" rx="9" ry="6" fill="#7a5230"/>' +
        '<circle cx="79" cy="100" r="4.6" fill="#7a5230"/>' +
        '<path d="M83 100 l 6 2 -6 2z" fill="#e0a038"/>' +
        '<path d="M61 106 q -7 -4 -10 0" stroke="#7a5230" stroke-width="2" fill="none"/>' +
        '</g>';
    },
    3: function () {
      var b = '';
      [[26, 52], [44, 76], [62, 46], [72, 88], [34, 104]].forEach(function (p) { b += blossom(p[0], p[1], 7.5, '#f2a6c0'); });
      return '<g>' + sun(74, 30, 12, '#cf3a2c') +
        '<path d="M10 118 C 34 110, 52 104, 82 96" stroke="#8a5b3a" stroke-width="3" fill="none" stroke-linecap="round"/>' +
        b + '</g>';
    },
    4: function () {
      return '<g>' +
        '<path d="M14 120 C 22 92, 34 70, 54 58" stroke="#2f5c34" stroke-width="3" fill="none"/>' +
        '<ellipse cx="26" cy="98" rx="14" ry="11" fill="#3c7040"/>' +
        '<ellipse cx="40" cy="86" rx="13" ry="10" fill="#2f5c34"/>' +
        '<ellipse cx="20" cy="112" rx="12" ry="9" fill="#2f5c34"/>' +
        '<path d="M66 52 q 12 -8 22 2 q -10 4 -12 12 q -2 -8 -10 -6 q 6 6 2 12 q -10 -8 -2 -20z" fill="#22384f"/>' +
        '<circle cx="70" cy="55" r="1.6" fill="#fff"/>' +
        '</g>';
    },
    5: function () {
      var leaves = '';
      [[22, 74], [34, 60], [46, 78], [58, 64], [30, 96], [50, 100]].forEach(function (p, i) {
        leaves += '<path d="M' + p[0] + ' ' + p[1] + ' q ' + (i % 2 ? 10 : -10) + ' -22 ' + (i % 2 ? 6 : -6) + ' -34" stroke="#3d7a4a" stroke-width="3" fill="none" stroke-linecap="round"/>';
      });
      return '<g>' + leaves +
        '<path d="M60 116 q 6 -16 18 -22" stroke="#3d7a4a" stroke-width="2.5" fill="none"/>' +
        '<ellipse cx="64" cy="92" rx="5" ry="7" fill="#8c4bb0"/><ellipse cx="70" cy="84" rx="4.4" ry="6" fill="#a15ec6"/>' +
        '</g>';
    },
    6: function () {
      return '<g>' +
        '<path d="M14 124 C 34 108, 46 84, 52 62" stroke="#3f6b3c" stroke-width="3" fill="none"/>' +
        '<ellipse cx="24" cy="112" rx="13" ry="9" fill="#3f6b3c"/>' +
        '<ellipse cx="54" cy="72" rx="18" ry="16" fill="#e0789e"/>' +
        '<ellipse cx="54" cy="72" rx="11" ry="9" fill="#f6a8c4"/>' +
        '<ellipse cx="54" cy="72" rx="5" ry="4" fill="#fff0a8"/>' +
        '<ellipse cx="72" cy="60" rx="9" ry="8" fill="#e0789e"/>' +
        '</g>';
    },
    7: function () {
      var s = '';
      [[22, 92], [34, 80], [46, 94], [58, 82], [70, 96], [40, 108]].forEach(function (p, i) {
        s += '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="7.5" ry="6" fill="' + (i % 2 ? '#c43b39' : '#a52f2d') + '"/>';
      });
      return '<g>' +
        '<path d="M12 124 C 30 110, 50 100, 78 90" stroke="#7a4a2a" stroke-width="3" fill="none"/>' + s + '</g>';
    },
    8: function () {
      return '<g>' +
        '<rect x="6" y="34" width="88" height="88" fill="#25384f" rx="3"/>' +
        '<circle cx="52" cy="70" r="24" fill="#f6f0d8"/>' +
        '<circle cx="52" cy="70" r="24" fill="#f6f0d8" opacity=".5"/>' +
        '<path d="M6 104 q 16 -12 30 0 q 14 -10 28 0 q 10 -8 30 2 v 16 H6z" fill="#1c2c3e"/>' +
        '<path d="M30 56 q 8 -6 16 0" stroke="#c8c2a4" stroke-width="1.6" fill="none"/>' +
        '<path d="M14 46 q 6 -5 12 -1" stroke="#c8c2a4" stroke-width="1.6" fill="none"/>' +
        '</g>';
    },
    9: function () {
      var p = '';
      for (var i = 0; i < 12; i++) {
        var a = (Math.PI * 2 / 12) * i;
        p += '<ellipse cx="' + (54 + Math.cos(a) * 13).toFixed(1) + '" cy="' + (70 + Math.sin(a) * 13).toFixed(1) +
          '" rx="6" ry="3.6" fill="' + (i % 2 ? '#f0b429' : '#f7d46b') + '" transform="rotate(' + (i * 30) + ' ' + (54 + Math.cos(a) * 13).toFixed(1) + ' ' + (70 + Math.sin(a) * 13).toFixed(1) + ')"/>';
      }
      return '<g>' + p + '<circle cx="54" cy="70" r="6" fill="#9b6b12"/>' +
        '<path d="M20 120 q 16 -18 34 -6" stroke="#3f6b3c" stroke-width="3" fill="none"/>' +
        '<ellipse cx="30" cy="108" rx="10" ry="6" fill="#3f6b3c"/></g>';
    },
    10: function () {
      return '<g>' +
        '<path d="M54 44 l 6 14 14 -4 -8 12 12 8 -14 2 2 14 -12 -8 -12 8 2 -14 -14 -2 12 -8 -8 -12 14 4z" fill="#d2602a"/>' +
        '<path d="M54 56 l 4 9 9 -3 -5 8 8 5 -9 1 1 9 -8 -5 -8 5 1 -9 -9 -1 8 -5 -5 -8 9 3z" fill="#e88b3a"/>' +
        '<path d="M54 100 l 3 8 8 -2 -4 7 7 4 -8 1 1 8 -7 -4 -7 4 1 -8 -8 -1 7 -4 -4 -7 8 2z" fill="#b8442a" opacity=".85"/>' +
        '</g>';
    },
    11: function () {
      return '<g>' +
        '<path d="M12 122 C 34 106, 52 84, 72 62" stroke="#5a4a2a" stroke-width="3" fill="none"/>' +
        '<ellipse cx="34" cy="96" rx="13" ry="10" fill="#8f6fb5"/>' +
        '<ellipse cx="54" cy="78" rx="14" ry="10" fill="#a487c9"/>' +
        '<ellipse cx="72" cy="58" rx="12" ry="9" fill="#7d5da3"/>' +
        '<circle cx="30" cy="70" r="3" fill="#6d4f92"/><circle cx="44" cy="60" r="3" fill="#6d4f92"/>' +
        '</g>';
    },
    12: function () {
      return '<g>' +
        '<rect x="6" y="34" width="88" height="60" fill="#3c4a57" rx="4"/>' +
        '<ellipse cx="34" cy="52" rx="20" ry="12" fill="#586a78"/>' +
        '<ellipse cx="56" cy="48" rx="16" ry="10" fill="#6b7f8d"/>' +
        '<path d="M20 74 l -4 18 M36 72 l -4 20 M52 74 l -4 18 M68 72 l -4 20 M82 74 l -4 18" stroke="#9db6c4" stroke-width="2.4" stroke-linecap="round"/>' +
        '<path d="M22 112 q 12 -10 24 0 q 12 -8 24 2" stroke="#8fa8b8" stroke-width="2.4" fill="none"/>' +
        '</g>';
    }
  };

  var MONTH_NAME = { 1: '송학', 2: '매조', 3: '벚꽃', 4: '흑싸리', 5: '난초', 6: '모란', 7: '홍싸리', 8: '공산명월', 9: '국화', 10: '단풍', 11: '오동', 12: '비' };
  var TYPE_LABEL = { gwang: '광', yeol: '열끗', tti: '띠', pi: '피', ssangpi: '쌍피' };
  var TTI_COLOR = { hong: '#c8342b', cheong: '#2b5fa8', cho: '#3f7a3a' };
  var TTI_NAME = { hong: '홍단', cheong: '청단', cho: '초단' };

  /* ---------------------------------------------------------- 덱 */
  var SEQ = [
    [1, ['gwang', 'tti', 'pi', 'pi']],
    [2, ['yeol', 'tti', 'pi', 'pi']],
    [3, ['gwang', 'tti', 'pi', 'pi']],
    [4, ['yeol', 'tti', 'pi', 'pi']],
    [5, ['yeol', 'tti', 'pi', 'pi']],
    [6, ['yeol', 'tti', 'pi', 'pi']],
    [7, ['yeol', 'tti', 'pi', 'pi']],
    [8, ['gwang', 'yeol', 'pi', 'pi']],
    [9, ['yeol', 'tti', 'pi', 'pi']],
    [10, ['yeol', 'tti', 'pi', 'pi']],
    [11, ['gwang', 'pi', 'pi', 'ssangpi']],
    [12, ['gwang', 'pi', 'pi', 'ssangpi']]
  ];

  function deck() {
    var out = [], id = 0;
    SEQ.forEach(function (row) {
      var m = row[0];
      row[1].forEach(function (t) {
        var c = { id: 'h' + (id++), m: m, type: t, gwang: t === 'gwang' };
        if (t === 'tti') c.tti = (m === 1 || m === 2 || m === 3) ? 'hong' : ((m === 6 || m === 9 || m === 10) ? 'cheong' : 'cho');
        out.push(c);
      });
    });
    return out;
  }

  function peong(c) { return c.m === 11 && c.type === 'pi'; }
  function label(c) {
    if (!c) return '';
    if (c.type === 'tti') return TTI_NAME[c.tti];
    return TYPE_LABEL[c.type];
  }
  function name(c) { return c.m + '월 ' + label(c); }

  /* ---------------------------------------------------------- SVG */
  function svg(c) {
    if (!c) return '';
    var motif = (MOTIF[c.m] || function () { return ''; })();
    var strip = '#4a5568';
    var badge = '';
    if (c.type === 'gwang') strip = '#8f1f18';
    else if (c.type === 'yeol') strip = '#8a5a12';
    else if (c.type === 'tti') strip = TTI_COLOR[c.tti];
    else if (c.type === 'ssangpi') strip = '#6d4f92';

    // 광: 상단 금장 띠
    if (c.type === 'gwang') {
      badge = '<rect x="4" y="4" width="92" height="26" rx="5" fill="#8f1f18"/>' +
        '<rect x="5.5" y="5.5" width="89" height="23" rx="4" fill="none" stroke="#f4c960" stroke-width="1"/>' +
        '<circle cx="78" cy="17" r="9" fill="#f4c960" opacity=".9"/>' +
        '<text x="78" y="21" font-size="11" font-weight="700" text-anchor="middle" fill="#8f1f18">光</text>' +
        '<text x="14" y="21" font-size="10" font-weight="700" fill="#f7dfa0" letter-spacing="1">' + c.m + '월</text>';
    }
    // 띠: 세로 리본
    if (c.type === 'tti') {
      badge += '<path d="M76 36 l 10 0 0 74 -5 8 -5 -8z" fill="' + TTI_COLOR[c.tti] + '" opacity=".92"/>' +
        '<text x="81" y="76" font-size="7.5" font-weight="700" fill="#fff" text-anchor="middle" transform="rotate(90 81 76)" letter-spacing="2">' + TTI_NAME[c.tti].charAt(0) + '단</text>';
    }
    if (c.type === 'yeol') {
      badge += '<circle cx="82" cy="46" r="9" fill="#fdf3d8" stroke="#c9a24a" stroke-width="1.4"/>' +
        '<text x="82" y="49.5" font-size="8" font-weight="700" text-anchor="middle" fill="#8a5a12">그림</text>';
    }
    if (c.type === 'ssangpi' || c.type === 'pi') {
      var n = c.type === 'ssangpi' ? 2 : 1;
      for (var i = 0; i < n; i++) {
        badge += '<path d="M' + (20 + i * 15) + ' 120 q 6 -12 12 -1 q -6 11 -12 1z" fill="#c8342b" opacity=".85"/>';
      }
      if (c.type === 'ssangpi') {
        badge += '<rect x="14" y="126" width="30" height="12" rx="3" fill="#6d4f92"/>' +
          '<text x="29" y="135" font-size="8" font-weight="700" fill="#fff" text-anchor="middle">쌍피</text>';
      }
    }

    return '<svg class="hw-svg" viewBox="0 0 100 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<rect x="1" y="1" width="98" height="148" rx="7" fill="#f8f2e1"/>' +
      '<rect x="1" y="1" width="98" height="148" rx="7" fill="none" stroke="#cdb98c" stroke-width="1.6"/>' +
      '<rect x="4" y="4" width="92" height="142" rx="5" fill="none" stroke="#e6d9b6" stroke-width="1"/>' +
      motivationWrap(motif) +
      badge +
      '<rect x="4" y="136" width="92" height="10" rx="0" fill="' + strip + '" opacity=".94"/>' +
      '<text x="8" y="144" font-size="7.5" font-weight="700" fill="#fff">' + c.m + '월 · ' + label(c) + '</text>' +
      '<circle cx="12" cy="18" r="7.5" fill="#22303f" opacity=".92"/>' +
      '<text x="12" y="21.5" font-size="8" font-weight="700" text-anchor="middle" fill="#fff">' + c.m + '</text>' +
      '</svg>';
  }

  function motivationWrap(inner) {
    return '<g transform="translate(0,14)">' + inner + '</g>';
  }

  /* ---------------------------------------------------------- 섯다 */
  function seotda(cards) {
    var a = cards[0], b = cards[1];
    var m1 = Math.min(a.m, b.m), m2 = Math.max(a.m, b.m);
    var bothGwang = a.gwang && b.gwang;
    var rank = 0, nm = '';

    if (bothGwang && ((m1 === 3 && m2 === 8))) { rank = 1003; nm = '38광땡'; }
    else if (bothGwang && m1 === 1 && m2 === 8) { rank = 1002; nm = '18광땡'; }
    else if (bothGwang && m1 === 1 && m2 === 3) { rank = 1001; nm = '13광땡'; }
    else if (a.m === b.m) { rank = 900 + a.m; nm = a.m + '땡'; }
    else if (m1 === 1 && m2 === 2) { rank = 890; nm = '알리'; }
    else if (m1 === 1 && m2 === 4) { rank = 880; nm = '독사'; }
    else if (m1 === 1 && m2 === 9) { rank = 870; nm = '구삥'; }
    else if (m1 === 1 && m2 === 10) { rank = 860; nm = '장삥'; }
    else if (m1 === 4 && m2 === 10) { rank = 850; nm = '장사'; }
    else if (m1 === 4 && m2 === 6) { rank = 840; nm = '세륙'; }
    else {
      var k = (a.m + b.m) % 10;
      if (k === 0) { rank = 790; nm = '망통'; }
      else { rank = 800 + k; nm = k + '끗'; }
    }
    return { rank: rank, name: nm, detail: a.m + '월 · ' + b.m + '월' };
  }

  /* ---------------------------------------------------------- 맞고 점수 */
  function matgoScore(cards) {
    var gwang = 0, yeol = 0, tti = 0, pi = 0, ssangpi = 0;
    var ttiColors = { hong: 0, cheong: 0, cho: 0 };
    var godori = 0, items = [];

    cards.forEach(function (c) {
      if (c.type === 'gwang') gwang++;
      else if (c.type === 'yeol') { yeol++; if (c.m === 2 || c.m === 4 || c.m === 8) godori++; }
      else if (c.type === 'tti') { tti++; ttiColors[c.tti]++; }
      else if (c.type === 'pi') pi += 1;
      else if (c.type === 'ssangpi') pi += 2;
    });

    var total = 0;
    if (gwang >= 3) {
      var gp = gwang === 3 ? 3 : gwang === 4 ? 4 : 5;
      total += gp;
      items.push({ label: '광 ' + gwang + '장', pts: gp });
    }
    if (yeol >= 5) {
      var yp = 1 + (yeol - 5);
      total += yp;
      items.push({ label: '열끗 ' + yeol + '장', pts: yp });
    }
    if (godori === 3) {
      total += 5;
      items.push({ label: '고도리', pts: 5 });
    }
    if (tti >= 5) {
      var tp = 1 + (tti - 5);
      total += tp;
      items.push({ label: '띠 ' + tti + '장', pts: tp });
    }
    ['hong', 'cheong', 'cho'].forEach(function (k) {
      if (ttiColors[k] === 3) {
        total += 3;
        items.push({ label: TTI_NAME[k] + ' 3장', pts: 3 });
      }
    });
    if (pi >= 10) {
      var pp = 1 + (pi - 10);
      total += pp;
      items.push({ label: '피 ' + pi + '점', pts: pp });
    }

    return {
      total: total,
      items: items,
      gwang: gwang, yeol: yeol, tti: tti, pi: pi,
      text: items.length ? items.map(function (i) { return i.label + ' ' + i.pts + '점'; }).join(' · ') : '족보 없음'
    };
  }

  window.HWATU = {
    deck: deck,
    svg: svg,
    label: label,
    name: name,
    monthName: MONTH_NAME,
    peong: peong,
    seotda: seotda,
    matgoScore: matgoScore
  };
}());
