/* ============================================================
   TT GAMES · hwatu.js
   화투 48장 덱 · 한게임 신맞고/섯다 스타일 자체 SVG 패 그림
   · 진홍 테두리 + 검은 안쪽 라인 + 아이보리 바닥면
   · 12달 전통 도안(굵고 선명한 원색) + 광/띠/쌍피 표시
   · 섯다 족보 · 맞고 점수
   ============================================================ */
(function () {
  'use strict';

  /* ---------------------------------------------------------- 팔레트 */
  var C = {
    ink: '#1b1512',
    line: '#21170f',
    frame: '#c00f18',
    frameDeep: '#7a070d',
    paper: '#fdf8ea',
    red: '#d0201f',
    red2: '#e8434c',
    deepRed: '#a3121a',
    gold: '#f0b429',
    goldLt: '#ffd75e',
    pine: '#1d5236',
    pine2: '#2c6b47',
    bark: '#4a3322',
    purple: '#7c4bb0',
    purple2: '#a97bd0',
    blue: '#2d5fa8',
    green: '#2f7a3a',
    cream: '#fffdf2'
  };

  /* ---------------------------------------------------------- SVG 도우미 */
  function r1(v) { return Math.round(v * 10) / 10; }

  function sh(tag, a) {
    var s = '<' + tag;
    for (var k in a) {
      if (Object.prototype.hasOwnProperty.call(a, k) && a[k] !== null && a[k] !== undefined) {
        s += ' ' + k + '="' + a[k] + '"';
      }
    }
    return s + '/>';
  }

  function circ(cx, cy, r, fill, op) {
    return sh('circle', { cx: r1(cx), cy: r1(cy), r: r1(r), fill: fill, opacity: op });
  }
  function ring(cx, cy, r, stroke, w, op) {
    return sh('circle', { cx: r1(cx), cy: r1(cy), r: r1(r), fill: 'none', stroke: stroke, 'stroke-width': w, opacity: op });
  }
  function ell(cx, cy, rx, ry, fill, rot, op) {
    return sh('ellipse', {
      cx: r1(cx), cy: r1(cy), rx: r1(rx), ry: r1(ry), fill: fill,
      transform: rot ? 'rotate(' + r1(rot) + ' ' + r1(cx) + ' ' + r1(cy) + ')' : null,
      opacity: op
    });
  }
  function line(x1, y1, x2, y2, color, w, op) {
    return sh('line', {
      x1: r1(x1), y1: r1(y1), x2: r1(x2), y2: r1(y2),
      stroke: color, 'stroke-width': w || null, 'stroke-linecap': 'round', opacity: op
    });
  }
  function rect(x, y, w, h, fill, rx, op) {
    return sh('rect', { x: r1(x), y: r1(y), width: r1(w), height: r1(h), fill: fill, rx: rx == null ? null : r1(rx), opacity: op });
  }
  function path(d, fill, extra) {
    return '<path d="' + d + '" fill="' + (fill || 'none') + '"' + (extra || '') + '/>';
  }
  function stroke(d, color, w, extra) {
    return '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (extra || '') + '/>';
  }
  function txt(x, y, size, fill, text, extra) {
    return '<text x="' + r1(x) + '" y="' + r1(y) + '" font-size="' + size + '" fill="' + fill +
      '" font-weight="800" text-anchor="middle" font-family="&quot;Apple SD Gothic Neo&quot;,&quot;Malgun Gothic&quot;,system-ui,sans-serif"' +
      (extra || '') + '>' + text + '</text>';
  }
  function hanja(x, y, size, fill, text, extra) {
    return '<text x="' + r1(x) + '" y="' + r1(y) + '" font-size="' + size + '" fill="' + fill +
      '" font-weight="700" text-anchor="middle" font-family="&quot;Noto Serif KR&quot;,&quot;Nanum Myeongjo&quot;,serif"' +
      (extra || '') + '>' + text + '</text>';
  }

  /* ---------------------------------------------------------- 도안 부품 */
  function blossom(cx, cy, r, petal, heart, rot) {
    var s = '';
    for (var i = 0; i < 5; i++) {
      var a = (rot || 0) + i * 72;
      s += sh('ellipse', {
        cx: r1(cx), cy: r1(cy - r * 0.52), rx: r1(r * 0.4), ry: r1(r * 0.5),
        fill: petal, transform: 'rotate(' + a + ' ' + r1(cx) + ' ' + r1(cy) + ')'
      });
    }
    s += circ(cx, cy, r * 0.2, heart);
    return s;
  }

  function pineFan(cx, cy, len, ang, color, n, w) {
    n = n || 9; w = w || 1.6;
    var s = '';
    for (var i = 0; i < n; i++) {
      var a = ang + (i - (n - 1) / 2) * 0.15;
      s += line(cx, cy, cx + Math.cos(a) * len, cy + Math.sin(a) * len, color, w);
    }
    return s;
  }

  /* 단풍잎 · 5갈래 잎 (곡선 갈래 · 깊은 홈) */
  var MAPLE_D = 'M0 -1 C0.08 -0.8 0.13 -0.62 0.1 -0.5 C0.22 -0.72 0.4 -0.8 0.5 -0.72 ' +
    'C0.44 -0.58 0.34 -0.48 0.28 -0.4 C0.52 -0.46 0.72 -0.44 0.86 -0.3 ' +
    'C0.7 -0.22 0.52 -0.18 0.42 -0.16 C0.62 -0.02 0.72 0.16 0.74 0.36 ' +
    'C0.56 0.3 0.4 0.2 0.3 0.12 C0.34 0.3 0.3 0.44 0.2 0.52 ' +
    'L0.06 0.4 L0 0.3 L-0.06 0.4 L-0.2 0.52 ' +
    'C-0.3 0.44 -0.34 0.3 -0.3 0.12 C-0.4 0.2 -0.56 0.3 -0.74 0.36 ' +
    'C-0.72 0.16 -0.62 -0.02 -0.42 -0.16 C-0.52 -0.18 -0.7 -0.22 -0.86 -0.3 ' +
    'C-0.72 -0.44 -0.52 -0.46 -0.28 -0.4 C-0.34 -0.48 -0.44 -0.58 -0.5 -0.72 ' +
    'C-0.4 -0.8 -0.22 -0.72 -0.1 -0.5 C-0.13 -0.62 -0.08 -0.8 0 -1 Z';

  function maple(cx, cy, s, color, rot) {
    var veins = stroke('M0 0 L0 -0.68 M0 0 L0.56 -0.26 M0 0 L-0.56 -0.26 M0 0 L0.46 0.26 M0 0 L-0.46 0.26',
      'rgba(255,255,255,.26)', 0.032);
    return '<g transform="translate(' + r1(cx) + ' ' + r1(cy) + ') rotate(' + (rot || 0) + ') scale(' + s + ')">' +
      path(MAPLE_D, color) + veins +
      stroke('M0 0.28 L0 1.12', color, 0.05) +
      '</g>';
  }

  function cloverSprig(x0, y0, cx, cy, x1, y1, stemColor, leafColor, n) {
    var d = 'M' + r1(x0) + ' ' + r1(y0) + ' Q ' + r1(cx) + ' ' + r1(cy) + ' ' + r1(x1) + ' ' + r1(y1);
    var s = stroke(d, stemColor, 2);
    n = n || 5;
    for (var i = 1; i <= n; i++) {
      var t = i / (n + 1);
      var px = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
      var py = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
      var rot = -40 + t * 90;
      s += ell(px - 4.4, py - 1.2, 5.2, 3.3, leafColor, rot);
      s += ell(px + 4.2, py + 1, 5, 3.2, leafColor, rot + 12);
      s += ell(px, py - 5.2, 4.4, 3, leafColor, rot - 30);
    }
    return s;
  }

  function kiku(cx, cy, s, c1, c2, c3) {
    var out = '';
    for (var i = 0; i < 14; i++) out += ell(cx, cy - s * 0.54, s * 0.135, s * 0.54, c1, i * (360 / 14));
    for (var j = 0; j < 10; j++) out += ell(cx, cy - s * 0.32, s * 0.115, s * 0.36, c2, j * 36 + 18);
    out += circ(cx, cy, s * 0.17, c3);
    out += circ(cx, cy, s * 0.08, '#8a5a08');
    return out;
  }

  function peony(cx, cy, s, c1, c2, c3, heart) {
    var out = '';
    for (var i = 0; i < 6; i++) {
      out += '<ellipse cx="' + r1(cx) + '" cy="' + r1(cy - s * 0.6) + '" rx="' + r1(s * 0.44) + '" ry="' + r1(s * 0.6) +
        '" fill="' + c1 + '" stroke="rgba(140,16,26,.28)" stroke-width="' + r1(s * 0.04) + '" transform="rotate(' + (i * 60) + ' ' + r1(cx) + ' ' + r1(cy) + ')"/>';
    }
    for (var j = 0; j < 5; j++) out += ell(cx, cy - s * 0.34, s * 0.3, s * 0.44, c2, j * 72 + 30);
    for (var n = 0; n < 4; n++) out += ell(cx, cy - s * 0.16, s * 0.2, s * 0.28, c3, n * 90 + 45);
    out += circ(cx, cy, s * 0.13, heart);
    out += circ(cx, cy, s * 0.05, 'rgba(255,240,200,.75)');
    return out;
  }

  /* 붓꽃 · 위로 선 꽃잎 3장 + 옆으로 처진 꽃잎 3장 + 노란 수술 */
  function iris(cx, cy, s, c1, c2, c3) {
    var k = s / 10;
    return '<g transform="translate(' + r1(cx) + ' ' + r1(cy) + ') scale(' + k + ')">' +
      path('M0 0 C -11 2 -14 10 -9 15 C -4 15 -1 7 0 2Z', c2) +
      path('M0 0 C 11 2 14 10 9 15 C 4 15 1 7 0 2Z', c2) +
      path('M0 1 C -4 6 -3 14 -1 18 C 2 14 3 8 0 1Z', c2) +
      path('M0 -2 C -6 -7 -7 -16 -1 -18 C 6 -16 6 -7 0 -2Z', c1) +
      path('M0 -1 C -4 -5 -9 -6 -10 -11 C -4 -11 -1 -7 0 -2Z', c1) +
      path('M0 -1 C 4 -5 9 -6 10 -11 C 4 -11 1 -7 0 -2Z', c1) +
      ell(0, 3, 2.4, 5, c3) +
      '</g>';
  }

  function butterfly(cx, cy, s, c1, c2) {
    var k = s / 20;
    return '<g transform="translate(' + r1(cx) + ' ' + r1(cy) + ') scale(' + k + ') rotate(-12)">' +
      path('M0 0 C -15 -15 -21 -2 -8 4 Z', c1) +
      path('M0 0 C 15 -15 21 -2 8 4 Z', c1) +
      path('M0 2 C -11 13 -17 6 -6 -1 Z', c2) +
      path('M0 2 C 11 13 17 6 6 -1 Z', c2) +
      ell(0, 2, 1.5, 7.5, C.ink) +
      '</g>';
  }

  function goose(cx, cy, s, color, w) {
    return stroke('M' + r1(cx - s) + ' ' + r1(cy) +
      ' Q ' + r1(cx - s * 0.4) + ' ' + r1(cy - s * 0.85) + ' ' + r1(cx) + ' ' + r1(cy - s * 0.1) +
      ' Q ' + r1(cx + s * 0.4) + ' ' + r1(cy - s * 0.85) + ' ' + r1(cx + s) + ' ' + r1(cy),
      color, w || 2, ' stroke-linecap="round"');
  }

  /* 제비 · 좌우로 뻗은 날개 + 제비꼬리 */
  function swallow(cx, cy, s, color) {
    var k = s / 30;
    return '<g transform="translate(' + r1(cx) + ' ' + r1(cy) + ') scale(' + k + ')">' +
      path('M-30 0 C -16 -12 -4 -10 0 -2 C 4 -10 16 -12 30 0 C 16 -3 6 1 0 7 C -6 1 -16 -3 -30 0 Z', color) +
      path('M0 6 L-6 17 L0 13 L6 17 Z', color) +
      circ(0, -1, 2.6, '#b1402c') +
      '</g>';
  }

  function frog(cx, cy, s) {
    var k = s / 10;
    return '<g transform="translate(' + r1(cx) + ' ' + r1(cy) + ') scale(' + k + ')">' +
      ell(0, 2, 8, 5.6, '#4f9138') +
      circ(-3.8, -3.4, 2.6, '#4f9138') + circ(3.8, -3.4, 2.6, '#4f9138') +
      circ(-3.8, -3.4, 1.1, C.ink) + circ(3.8, -3.4, 1.1, C.ink) +
      stroke('M-6 6 L-11 11 M6 6 L11 11', '#4f9138', 2) +
      '</g>';
  }

  function seal(cx, cy, r) {
    r = r || 4.6;
    return circ(cx, cy, r, 'rgba(200,26,32,.9)') + ring(cx, cy, r * 0.62, '#ffe9d8', 0.8, '.85');
  }

  function rainSet(list, color, w) {
    var s = '';
    for (var i = 0; i < list.length; i++) {
      s += line(list[i][0], list[i][1], list[i][0] - 9, list[i][1] + 15, color, w || 1.5, list[i][2] == null ? '.6' : list[i][2]);
    }
    return s;
  }

  /* ---------------------------------------------------------- 12달 도안 */
  var MONTH_ART = {

    /* 1월 · 송학 (붉은 해 · 검은 소나무 · 흰 학) */
    1: function (t) {
      if (t === 'gwang') {
        return circ(27, 33, 24, C.red) + circ(27, 33, 18, '#ee4a3e', '.5') +
          stroke('M6 147 C 14 122 20 100 32 76 C 40 60 46 50 50 40', '#2a2118', 7.5) +
          stroke('M31 78 C 40 72 46 68 54 60', '#2a2118', 4) +
          pineFan(31, 78, 15, -2.4, C.pine, 9, 1.7) +
          pineFan(50, 40, 15, -1.4, C.pine, 9, 1.7) +
          pineFan(54, 60, 13, -0.5, C.pine2, 8, 1.5) +
          pineFan(14, 118, 13, -2.9, C.pine, 8, 1.5) +
          /* 학 */
          ell(62, 106, 16, 9, '#ffffff', -14) +
          path('M48 98 L34 88 L38 102 Z', '#ffffff') +
          path('M38 96 L29 89 L33 100 Z', C.ink) +
          stroke('M71 100 C 76 90 78 80 80 70', '#ffffff', 4) +
          circ(81, 66, 4.4, '#ffffff') +
          path('M77 62 Q 81 58 85 61 Q 81 65 77 62Z', C.red) +
          path('M85 66 L95 69 L85 72 Z', '#e0a41f') +
          circ(83, 65, 1.2, C.ink) +
          path('M54 102 C 60 96 70 96 74 102 C 66 108 58 108 54 102Z', '#f0ece0', ' stroke="#cfc7b4" stroke-width=".7"') +
          line(62, 113, 61, 130, '#3a2a18', 1.7) + line(67, 113, 69, 130, '#3a2a18', 1.7) +
          line(61, 130, 57, 132, '#3a2a18', 1.5) + line(69, 130, 73, 132, '#3a2a18', 1.5);
      }
      if (t === 'tti') {
        return stroke('M4 142 C 26 124 42 102 58 76 C 68 58 78 44 93 30', '#3a2a1a', 5) +
          pineFan(36, 106, 14, -2.1, C.pine, 9, 1.6) +
          pineFan(60, 74, 14, -1.4, C.pine2, 9, 1.6) +
          pineFan(80, 46, 13, -0.7, C.pine, 8, 1.5) +
          pineFan(14, 132, 12, -2.6, C.pine2, 8, 1.4);
      }
      if (t === 'pi') {
        return circ(72, 34, 10, C.red) + circ(72, 34, 7.4, '#ee4a3e', '.5') +
          stroke('M6 146 C 18 124 24 112 34 96', '#2a2118', 5) +
          pineFan(34, 96, 17, -2.2, C.pine, 9, 1.7) +
          pineFan(22, 118, 14, -2.5, C.pine2, 8, 1.6) +
          seal(72, 120);
      }
      return circ(74, 32, 9, C.red) + circ(74, 32, 6.6, '#ee4a3e', '.45') +
        stroke('M8 148 C 22 128 30 116 44 100 C 52 90 58 84 66 78', '#2a2118', 4.6) +
        pineFan(46, 96, 16, -1.9, C.pine, 9, 1.6) +
        pineFan(64, 78, 13, -1.2, C.pine2, 8, 1.5) +
        pineFan(24, 122, 13, -2.4, C.pine, 8, 1.5) +
        seal(72, 118);
    },

    /* 2월 · 매조 (홍매 · 꾀꼬리 · 매조 표찰) */
    2: function (t) {
      var branch = stroke('M5 145 C 22 122 38 106 52 86 C 64 68 78 50 93 33', '#5b3a22', 4.4) +
        stroke('M49 91 C 40 84 30 80 19 78', '#5b3a22', 3) +
        stroke('M76 44 C 82 44 87 47 91 53', '#5b3a22', 2.6);
      var blooms = blossom(54, 86, 9.5, '#e84360', C.goldLt, 12) +
        blossom(25, 76, 8, '#e84360', C.goldLt, -20) +
        blossom(87, 51, 7, '#d0304a', C.goldLt, 30) +
        blossom(42, 111, 6.5, '#e84360', C.goldLt, 0) +
        blossom(67, 66, 6, '#d0304a', C.goldLt, 40);
      if (t === 'yeol') {
        /* 꾀꼬리 */
        var bird = ell(30, 50, 11, 7.4, '#f6c62f', -18) +
          circ(40, 45, 5.2, '#f6c62f') +
          path('M38 42 C 42 40 45 41 46 43 C 43 47 39 47 37 45Z', C.ink) +
          path('M45 45 L53 47 L45 49 Z', '#d0342c') +
          circ(41, 44, 1, C.ink) +
          ell(26, 52, 6.5, 4, C.ink, -22) +
          stroke('M21 54 L10 60 L18 50', C.ink, 2.6) +
          stroke('M33 57 L31 64 M37 57 L36 64', '#b8860b', 1.4);
        /* 매조 표찰 */
        var plate = rect(71, 96, 19, 41, '#c8202c', 2) +
          '<rect x="73.4" y="98.4" width="14.2" height="36.2" rx="1" fill="none" stroke="#fff6df" stroke-width=".8" opacity=".9"/>' +
          hanja(80.5, 114, 10, '#fff6df', '매') +
          hanja(80.5, 128.5, 10, '#fff6df', '조');
        return branch + blooms + bird + plate;
      }
      if (t === 'tti') return branch + blooms;
      if (t === 'pi') {
        return blossom(46, 78, 14, '#e84360', C.goldLt, 10) +
          blossom(70, 52, 9, '#d0304a', C.goldLt, -25) +
          stroke('M10 140 C 24 116 32 98 44 84', '#5b3a22', 3.6) +
          stroke('M52 66 C 60 58 66 54 74 52', '#5b3a22', 2.4) +
          rect(64, 104, 16, 28, '#c8202c', 1.6) +
          '<rect x="66" y="106" width="12" height="24" rx=".8" fill="none" stroke="#fff6df" stroke-width=".8" opacity=".9"/>' +
          hanja(72, 124, 9, '#fff6df', '梅') + seal(28, 116);
      }
      return blossom(44, 62, 12, '#e84360', C.goldLt, -8) +
        blossom(68, 90, 8, '#d0304a', C.goldLt, 24) +
        blossom(80, 56, 6.5, '#e84360', C.goldLt, 44) +
        stroke('M8 142 C 26 120 40 100 56 78 C 66 64 76 54 88 46', '#5b3a22', 3.8) +
        circ(30, 108, 2.6, '#c8202c') + circ(36, 116, 2.2, '#c8202c') +
        seal(74, 122);
    },

    /* 3월 · 벚꽃 (분홍 벚꽃 · 홍백 휘장) */
    3: function (t) {
      var curtain = rect(6, 8.6, 38, 2.8, '#8a5a32', 1) +
        circ(6, 10, 2.4, '#c9a24a') + circ(44, 10, 2.4, '#c9a24a');
      for (var i = 0; i < 5; i++) {
        var cxp = 9 + i * 6.8, cc = (i % 2) ? '#fbf4e0' : '#c8202c';
        curtain += rect(cxp, 12, 6.8, 25, cc);
        curtain += circ(cxp + 3.4, 37, 3.4, cc);
      }
      curtain += sh('rect', { x: 9, y: 12, width: 34, height: 25.4, fill: 'none', stroke: '#a3121a', 'stroke-width': '.7' }) +
        line(9, 12.8, 43, 12.8, '#e8c06a', 0.9, '.95');
      var petals = blossom(60, 74, 12, '#f7a8c2', '#fff3b0', 8) +
        blossom(46, 112, 10, '#f28fb2', '#fff3b0', -16) +
        blossom(82, 96, 9, '#f7a8c2', '#fff3b0', 26) +
        blossom(72, 52, 7, '#f28fb2', '#fff3b0', 40) +
        circ(56, 96, 1.8, '#f7a8c2') + circ(88, 66, 1.6, '#f7a8c2') + circ(40, 88, 1.5, '#f28fb2');
      if (t === 'gwang') {
        return curtain + stroke('M44 146 C 52 128 56 108 64 92 C 70 80 76 70 84 62', '#6b4526', 3.6) +
          petals;
      }
      if (t === 'tti') {
        return stroke('M4 142 C 20 124 34 104 50 88 C 60 78 70 66 82 56', '#6b4526', 3.6) + petals;
      }
      if (t === 'pi') {
        return stroke('M8 144 C 22 124 32 104 44 88', '#6b4526', 3.4) +
          blossom(48, 82, 15, '#f7a8c2', '#fff3b0', 6) +
          blossom(72, 56, 8, '#f28fb2', '#fff3b0', 30) +
          circ(26, 106, 2, '#f7a8c2') + circ(34, 118, 1.7, '#f28fb2') +
          seal(76, 122);
      }
      return stroke('M6 144 C 24 126 38 108 52 92', '#6b4526', 3.2) +
        blossom(34, 116, 9, '#f7a8c2', '#fff3b0', 20) +
        blossom(56, 90, 11, '#f28fb2', '#fff3b0', -14) +
        blossom(78, 62, 7.5, '#f7a8c2', '#fff3b0', 34) +
        seal(72, 122);
    },

    /* 4월 · 흑싸리 (검은 싸리 · 보라 꽃 · 두견새) */
    4: function (t) {
      var stems = stroke('M12 146 C 18 122 24 102 32 84 C 38 70 46 58 56 48', '#2b2620', 2.6) +
        stroke('M34 146 C 38 120 46 100 56 84 C 64 72 72 62 82 54', '#2b2620', 2.4) +
        stroke('M58 146 C 62 124 70 106 82 92', '#2b2620', 2.2) +
        stroke('M24 122 C 16 116 12 110 10 102', '#2b2620', 2) +
        stroke('M48 112 C 58 108 64 104 70 96', '#2b2620', 2);
      var leaves = ell(30, 96, 5.4, 3.4, '#3a5c44', -30) + ell(26, 108, 5, 3.2, '#2f4c39', -20) +
        ell(52, 92, 5.4, 3.4, '#3a5c44', 24) + ell(64, 78, 5, 3.2, '#2f4c39', 14) +
        ell(76, 64, 5, 3.2, '#3a5c44', 30) + ell(20, 130, 5.2, 3.3, '#2f4c39', -24) +
        ell(44, 124, 5, 3.2, '#3a5c44', 18) + ell(70, 104, 5, 3.2, '#2f4c39', 30);
      var flowers = circ(56, 44, 4.2, C.purple) + circ(62, 40, 3.2, C.purple2) + circ(50, 40, 3, C.purple2) +
        circ(84, 50, 3.8, C.purple) + circ(90, 46, 2.8, C.purple2) +
        circ(10, 98, 3.4, C.purple2) + circ(6, 94, 2.6, C.purple);
      if (t === 'yeol') {
        /* 두견새 */
        var cuckoo = ell(60, 52, 12, 7, '#7d7a66', -14) +
          circ(71, 45, 4.8, '#8b8874') +
          path('M74 43 L82 45 L74 48 Z', '#c8a24a') +
          circ(72, 44, 1, C.ink) +
          ell(52, 55, 6, 3.6, '#5f5c4c', -30) +
          stroke('M46 58 L28 70 L44 52', '#5f5c4c', 3) +
          ell(62, 54, 5, 4, '#c8c0a4', 10, '.8') +
          circ(61, 52, 0.9, '#6b6450') + circ(65, 55, 0.9, '#6b6450');
        return stems + leaves + flowers + cuckoo;
      }
      if (t === 'tti') return stems + leaves + flowers;
      if (t === 'pi') {
        return stroke('M14 144 C 22 120 30 100 42 84 C 50 72 60 62 70 54', '#2b2620', 2.4) +
          stroke('M56 146 C 60 126 68 110 80 98', '#2b2620', 2.2) +
          leaves + flowers + seal(74, 122);
      }
      return stems +
        circ(46, 62, 5, C.purple) + circ(53, 56, 3.8, C.purple2) + circ(40, 56, 3.4, C.purple2) +
        circ(62, 76, 3.6, C.purple) + circ(70, 88, 3.2, C.purple2) +
        ell(34, 100, 5.4, 3.4, '#3a5c44', -24) + ell(52, 112, 5, 3.2, '#2f4c39', 20) +
        seal(74, 124);
    },

    /* 5월 · 난초 (보라 붓꽃 · 나무 다리) */
    5: function (t) {
      var blades = stroke('M24 146 C 20 118 24 92 34 64', '#2f6b47', 4.4) +
        stroke('M38 146 C 40 118 46 94 56 70', '#3d8455', 3.6) +
        stroke('M54 146 C 58 120 62 100 70 78', '#2f6b47', 3.2) +
        stroke('M68 146 C 70 124 74 108 82 92', '#3d8455', 2.8) +
        stroke('M14 146 C 12 128 14 112 20 98', '#2f6b47', 2.6);
      var flowers = iris(44, 56, 18, '#7c4bb0', '#a97bd0', '#f0d24a') +
        iris(78, 88, 12, '#8d5cc0', '#b98ee0', '#f0d24a');
      var bridge = rect(4, 116, 92, 6, '#8a5a32', 1) +
        rect(4, 122, 92, 2.4, '#6b4222', 1) +
        rect(12, 106, 3.4, 20, '#7a4c28', 1) + rect(46, 106, 3.4, 20, '#7a4c28', 1) + rect(80, 106, 3.4, 20, '#7a4c28', 1) +
        rect(8, 104, 84, 3, '#9a6b3c', 1.4);
      if (t === 'yeol') return blades + flowers + bridge;
      if (t === 'tti') return blades + iris(44, 58, 17, '#7c4bb0', '#a97bd0', '#f0d24a');
      if (t === 'pi') return blades + iris(62, 74, 13, '#8d5cc0', '#b98ee0', '#f0d24a') + seal(74, 122);
      return blades + iris(38, 70, 15, '#7c4bb0', '#a97bd0', '#f0d24a') + circ(66, 92, 3, '#a97bd0') + seal(76, 124);
    },

    /* 6월 · 모란 (큰 붉은 모란 · 파란 나비) */
    6: function (t) {
      var leaves = ell(24, 112, 16, 8, '#2f6b47', -34) + ell(38, 124, 14, 7, '#3d8455', -14) +
        ell(78, 108, 14, 7.4, '#2f6b47', 28) + ell(86, 122, 12, 6, '#3d8455', 12) +
        stroke('M52 100 C 46 116 40 128 34 138', '#2f6b47', 2.4) +
        stroke('M62 100 C 70 114 78 124 86 134', '#2f6b47', 2.2);
      var bloom = peony(50, 70, 34, '#c82030', '#e8465e', '#f79ab0', '#8a1020');
      if (t === 'yeol') return leaves + bloom + butterfly(84, 32, 15, '#3f6fd6', '#7fa3ef');
      if (t === 'tti') return leaves + peony(46, 58, 27, '#c82030', '#e8465e', '#f79ab0', '#8a1020') +
        circ(16, 40, 5, '#e8465e') + circ(86, 42, 4, '#f79ab0');
      if (t === 'pi') return leaves + peony(58, 84, 18, '#c82030', '#e8465e', '#f79ab0', '#8a1020') +
        circ(28, 60, 5.4, '#e8465e') + seal(74, 122);
      return leaves + peony(40, 92, 15, '#d02b3c', '#f79ab0', '#fbd0dc', '#8a1020') +
        circ(66, 56, 6, '#e8465e') + circ(58, 46, 3.6, '#c82030') + seal(76, 124);
    },

    /* 7월 · 홍싸리 (붉은 싸리 · 검은 멧돼지) */
    7: function (t) {
      var sprigs = cloverSprig(10, 146, 22, 104, 46, 62, '#8a3a1c', '#cf2027', 5) +
        cloverSprig(34, 146, 48, 108, 70, 66, '#8a3a1c', '#e04a3a', 5) +
        cloverSprig(58, 146, 78, 116, 92, 82, '#8a3a1c', '#cf2027', 4);
      if (t === 'yeol') {
        /* 멧돼지 */
        var boar = ell(56, 114, 21, 12.5, '#2b2119') +
          ell(74, 108, 10, 8, '#2b2119') +
          ell(83, 111, 4.4, 3.2, '#2b2119') +
          path('M85 112 L91 114 L84 116 Z', '#f0e6cc') +
          path('M72 100 L70 94 L77 99 Z', '#2b2119') +
          circ(76, 106, 1.3, '#f6efd8') +
          stroke('M38 104 L46 100 M42 106 L50 102 M46 108 L54 104', '#4a3a2a', 1.6) +
          line(44, 126, 42, 138, '#2b2119', 3.4) + line(54, 127, 53, 138, '#2b2119', 3.4) +
          line(64, 126, 66, 138, '#2b2119', 3.4) + line(70, 124, 73, 136, '#2b2119', 3.4) +
          stroke('M34 114 C 30 110 28 106 30 102', '#2b2119', 2.2);
        return sprigs + boar;
      }
      if (t === 'tti') return sprigs + circ(34, 52, 4.4, '#cf2027') + circ(42, 46, 3.4, '#e04a3a');
      if (t === 'pi') return cloverSprig(8, 146, 26, 100, 56, 54, '#8a3a1c', '#cf2027', 6) +
        cloverSprig(52, 146, 72, 112, 88, 76, '#8a3a1c', '#e04a3a', 4) + seal(76, 122);
      return cloverSprig(12, 146, 30, 102, 58, 60, '#8a3a1c', '#e04a3a', 5) +
        cloverSprig(56, 146, 74, 110, 90, 80, '#8a3a1c', '#cf2027', 4) +
        circ(30, 96, 4, '#cf2027') + seal(78, 124);
    },

    /* 8월 · 공산 (검은 산 · 흰 보름달 · 기러기) */
    8: function (t) {
      var mountain = path('M4 146 L4 120 L22 102 L36 114 L54 90 L70 110 L84 100 L96 112 L96 146 Z', '#1c2b3a') +
        path('M22 102 L36 114 L28 146 L4 146 L4 120 Z', '#15222f', ' opacity=".7"');
      var reeds = stroke('M78 146 C 80 128 82 114 84 100 M84 116 C 88 110 90 106 92 102 M84 126 C 78 120 76 116 74 112', '#5b6b52', 1.4, ' opacity=".85"') +
        ell(84, 98, 2.4, 4, '#8a7a52') + ell(74, 110, 2, 3.4, '#8a7a52') + ell(92, 100, 2, 3.4, '#8a7a52');
      if (t === 'gwang') {
        return circ(50, 48, 30, '#f8efcb') + ring(50, 48, 30, '#c9a961', 1.4, '.95') +
          circ(39, 38, 6, '#e7d9ae', '.8') + circ(58, 60, 4.4, '#e7d9ae', '.7') + circ(54, 32, 3, '#e7d9ae', '.7') +
          mountain + reeds +
          goose(27, 34, 9, '#2b2620', 2.2) + goose(44, 20, 7.4, '#2b2620', 2) + goose(12, 24, 6.4, '#2b2620', 1.8);
      }
      if (t === 'yeol') {
        return circ(74, 32, 16, '#f8efcb') + ring(74, 32, 16, '#c9a961', 1.2, '.95') +
          mountain +
          goose(26, 46, 11, C.ink, 2.6) + goose(50, 72, 9, C.ink, 2.3) + goose(16, 70, 7.6, C.ink, 2) +
          reeds;
      }
      if (t === 'pi') {
        return mountain + reeds + circ(26, 34, 12, '#f8efcb') + ring(26, 34, 12, '#c9a961', 1.1, '.95') +
          goose(52, 44, 7.4, '#2b2620', 1.9) + seal(74, 122);
      }
      return circ(64, 30, 15, '#f8efcb') + ring(64, 30, 15, '#c9a961', 1.1, '.95') +
        mountain + reeds + seal(76, 122);
    },

    /* 9월 · 국진 (노란 국화 · 壽 술잔) */
    9: function (t) {
      var leaves = ell(24, 96, 14, 7, '#2f6b47', -30) + ell(80, 92, 13, 6.6, '#3d8455', 26) +
        stroke('M50 92 C 44 108 40 120 38 132', '#2f6b47', 2.2);
      var cup = path('M52 114 L84 114 L78 137 L58 137 Z', '#c8202c') +
        ell(68, 114, 16, 4.6, '#e8434c') +
        path('M53 115 L83 115 L82 119 L54 119 Z', '#f6efd8', ' opacity=".92"') +
        path('M59 137 L77 137 L79 142 L57 142 Z', '#a3121a') +
        hanja(68, 133, 12, '#fff3d8', '壽');
      if (t === 'yeol') return leaves + kiku(38, 54, 28, '#e9a41a', '#f8d24c', '#b8740c') + cup;
      if (t === 'tti') return leaves + kiku(34, 46, 24, '#e9a41a', '#f8d24c', '#b8740c') +
        kiku(78, 50, 15, '#e9a41a', '#f8d24c', '#b8740c');
      if (t === 'pi') return leaves + kiku(50, 74, 21, '#e9a41a', '#f8d24c', '#b8740c') + seal(76, 122);
      return leaves + kiku(40, 76, 17, '#e9a41a', '#f8d24c', '#b8740c') +
        ell(64, 92, 5.4, 3.4, '#3d8455', 20) + ell(30, 118, 6, 3.6, '#2f6b47', -22) + seal(76, 124);
    },

    /* 10월 · 단풍 (붉은 단풍잎 · 사슴) */
    10: function (t) {
      var leaves = maple(30, 44, 18, '#d0261f', -14) + maple(72, 34, 14, '#e8781f', 22) +
        maple(84, 76, 12, '#c8201a', -30) + maple(20, 82, 13, '#e8781f', 16);
      var deer = ell(52, 116, 18, 9.6, '#b07a44', -6) +
        stroke('M64 112 C 70 106 74 100 76 96', '#a9713f', 7) +
        ell(78, 92, 6.6, 5, '#c08a52', -10) +
        circ(80, 91, 1.2, C.ink) +
        ell(86, 94, 2.6, 2, '#8a5a32') +
        stroke('M76 88 L72 78 M79 87 L79 76 M82 88 L86 79', '#6b4526', 1.8) +
        stroke('M72 78 L68 74 M79 76 L76 70 M86 79 L90 75', '#6b4526', 1.5) +
        line(42, 124, 40, 136, '#a9713f', 2.6) + line(50, 125, 49, 137, '#a9713f', 2.6) +
        line(58, 125, 57, 137, '#a9713f', 2.6) + line(64, 123, 66, 135, '#a9713f', 2.6) +
        circ(46, 112, 1.8, '#f6e6cc') + circ(56, 114, 1.8, '#f6e6cc') + circ(52, 120, 1.6, '#f6e6cc') +
        stroke('M34 116 C 30 112 28 108 28 104', '#a9713f', 2.2);
      if (t === 'yeol') return leaves + deer;
      if (t === 'tti') return maple(36, 52, 20, '#d0261f', -10) + maple(76, 96, 15, '#e8781f', 24) +
        maple(18, 104, 12, '#c8201a', 8);
      if (t === 'pi') return maple(50, 76, 26, '#d0261f', -12) +
        stroke('M50 106 C 48 118 46 128 46 138', '#8a3a1c', 2.2) + seal(78, 122);
      return maple(36, 52, 20, '#d0261f', -16) + maple(72, 92, 17, '#e8781f', 20) + seal(76, 124);
    },

    /* 11월 · 오동 (검은 오동잎 · 봉황) */
    11: function (t) {
      function odongLeaf(cx, cy, s, rot, color) {
        var k = s / 10;
        return '<g transform="translate(' + cx + ' ' + cy + ') rotate(' + rot + ') scale(' + k + ')">' +
          path('M0 6 C -16 2 -20 -10 -10 -15 C -4 -18 0 -11 0 -7 C 0 -13 6 -19 12 -15 C 21 -9 15 3 0 6 Z', color) +
          stroke('M0 4 L0 -12 M0 -2 L-9 -9 M0 -2 L9 -9', 'rgba(255,255,255,.28)', 0.9) +
          '</g>';
      }
      var foliage = odongLeaf(22, 50, 20, -12, '#241f1b') + odongLeaf(84, 40, 16, 16, '#2b2620') +
        odongLeaf(84, 122, 17, 8, '#241f1b') + odongLeaf(18, 128, 15, -20, '#2b2620') +
        circ(46, 26, 3.4, '#7c4bb0') + circ(54, 22, 2.8, '#a97bd0') + circ(62, 28, 2.6, '#7c4bb0');
      var phoenix = ell(54, 86, 19, 12.5, '#cf2027', -16) +
        circ(70, 70, 8.2, '#e0512c') +
        path('M77 66 L88 67 L77 74 Z', '#f0b429') +
        circ(72.5, 68, 1.6, C.ink) +
        stroke('M66 61 L61 49 M69 60 L69 47 M74 61 L80 50', '#f0b429', 2.4) +
        path('M37 92 C 15 94 6 114 12 131 C 25 119 26 103 41 99 Z', '#2f8f8a') +
        path('M39 86 C 15 82 4 102 8 117 C 21 105 23 94 41 92 Z', '#2d5fa8') +
        path('M41 96 C 24 105 24 125 32 138 C 38 121 36 108 47 102 Z', '#d9a21a') +
        path('M42 78 C 51 68 64 70 70 82 C 59 91 46 90 42 78Z', '#f2a03a') +
        circ(60, 82, 2.6, '#7a1c14');
      if (t === 'gwang') return foliage + phoenix;
      if (t === 'pi') {
        return odongLeaf(46, 68, 26, -10, '#241f1b') + odongLeaf(80, 104, 17, 20, '#2b2620') +
          circ(26, 42, 3.6, '#7c4bb0') + circ(33, 36, 3, '#a97bd0') + circ(40, 42, 2.6, '#7c4bb0') +
          circ(62, 116, 3, '#a97bd0') + seal(74, 124);
      }
      return odongLeaf(38, 54, 23, -14, '#241f1b') + odongLeaf(74, 82, 18, 18, '#2b2620') +
        circ(58, 34, 3, '#7c4bb0') + circ(64, 30, 2.4, '#a97bd0') + circ(52, 30, 2.4, '#a97bd0') +
        seal(74, 124);
    },

    /* 12월 · 비 (빗줄기 · 우산 쓴 사람 · 제비 · 개구리) */
    12: function (t) {
      var rain = rainSet([
        [24, 18, '.5'], [44, 12, '.45'], [64, 22, '.5'], [84, 14, '.45'], [94, 40, '.4'],
        [12, 46, '.5'], [34, 40, '.45'], [54, 48, '.55'], [74, 52, '.5'], [92, 66, '.45'],
        [16, 74, '.45'], [40, 70, '.5'], [60, 78, '.45'], [82, 88, '.5'], [28, 96, '.4'],
        [8, 104, '.45'], [52, 104, '.4'], [90, 112, '.45'], [36, 124, '.4'], [70, 130, '.35']
      ], '#5a7d96', 1.6);
      var pond = path('M4 146 L4 132 C 24 124 52 140 68 130 C 80 124 90 128 96 132 L96 146 Z', '#33495c', ' opacity=".9"') +
        stroke('M14 138 C 26 132 38 140 50 134', 'rgba(180,220,240,.5)', 1);
      if (t === 'gwang') {
        var umbrella = circ(54, 28, 2.8, '#8a5a32') +
          path('M26 60 A 28 28 0 0 1 82 60 Z', '#cf2027') +
          path('M26 60 Q 31 53 36 60 Q 41 53 46 60 Q 51 53 56 60 Q 61 53 66 60 Q 71 53 76 60 Q 79 56 82 60 Z', '#8a1119') +
          stroke('M54 32 L54 60 M54 33 L30 57 M54 33 L42 59 M54 33 L66 59 M54 33 L78 57', 'rgba(255,240,220,.45)', 0.9) +
          stroke('M54 60 L54 97 C 54 103 49 105 44 102', '#2b2620', 2.8);
        var person = circ(56, 72, 5.4, '#1b1512') +
          path('M48 78 L64 78 L67 100 L45 100 Z', '#2b2620') +
          line(51, 100, 49, 118, '#1b1512', 3.4) + line(60, 100, 63, 118, '#1b1512', 3.4) +
          stroke('M64 84 L60 94', '#2b2620', 2.6) +
          line(49, 118, 45, 120, '#1b1512', 2.6) + line(63, 118, 67, 120, '#1b1512', 2.6);
        return circ(78, 26, 12, 'rgba(224,60,50,.8)') +
          rain + umbrella + person +
          swallow(24, 30, 14, '#1b1512') + pond;
      }
      if (t === 'pi') {
        return rain + swallow(50, 66, 18, '#1b1512') + pond + frog(66, 130, 12) + seal(76, 38);
      }
      return rain + pond + frog(42, 128, 15) + frog(68, 92, 10) + seal(76, 36);
    }
  };

  /* ---------------------------------------------------------- 카드 틀 · 표시 */
  var TTI_COLOR = { hong: '#d21c25', cheong: '#1f4fa0', cho: '#2f7a3a' };
  var TTI_NAME = { hong: '홍단', cheong: '청단', cho: '초단' };
  var RIBBON_ANG = { 1: -17, 2: -11, 3: -21, 4: -7, 5: -18, 6: -13, 7: -9, 9: -15, 10: -19 };

  function ribbon(color, text, m) {
    var ang = RIBBON_ANG[m] == null ? -14 : RIBBON_ANG[m];
    var y = 72;
    return '<g transform="rotate(' + ang + ' 50 ' + y + ')">' +
      rect(-18, y - 11.5, 136, 23, color) +
      rect(-18, y - 11.5, 136, 2.4, '#ffffff', null, '.38') +
      rect(-18, y + 7.6, 136, 1.8, '#000000', null, '.2') +
      '<text x="50" y="' + (y + 4.4) + '" font-size="10.6" font-weight="800" fill="#ffffff" text-anchor="middle" letter-spacing="2.6" font-family="&quot;Apple SD Gothic Neo&quot;,&quot;Malgun Gothic&quot;,system-ui,sans-serif">' + text + '</text>' +
      '</g>';
  }

  function gwangBadge() {
    return '<g>' +
      circ(82, 19, 11.6, C.frameDeep) +
      '<circle cx="82" cy="19" r="11.6" fill="none" stroke="#f7d06a" stroke-width="1.8"/>' +
      circ(82, 19, 9.2, '#e02128') +
      '<circle cx="82" cy="19" r="9.2" fill="none" stroke="rgba(255,240,200,.5)" stroke-width=".8"/>' +
      hanja(82, 23.4, 11.6, '#ffe9a8', '光') +
      '</g>';
  }

  function ssangpiBadge() {
    return '<g>' +
      rect(57, 123, 33, 16, '#6b3a92', 4) +
      '<rect x="57" y="123" width="33" height="16" rx="4" fill="none" stroke="rgba(255,255,255,.35)" stroke-width=".8"/>' +
      circ(64, 131, 3.4, '#ffe9a8') + circ(69.5, 131, 3.4, '#ffe9a8') +
      txt(79.5, 134.8, 8.6, '#ffffff', '쌍피') +
      '</g>';
  }

  function monthBadge(m) {
    var w = m > 9 ? 19 : 15;
    return '<g>' +
      rect(7, 128, w, 14, '#241a12', 3, '.88') +
      txt(7 + w / 2, 138.4, m > 9 ? 8.6 : 9.4, '#ffeec6', String(m)) +
      '</g>';
  }

  /* ---------------------------------------------------------- 덱 */
  var MONTH_NAME = { 1: '송학', 2: '매조', 3: '벚꽃', 4: '흑싸리', 5: '난초', 6: '모란', 7: '홍싸리', 8: '공산명월', 9: '국화', 10: '단풍', 11: '오동', 12: '비' };
  var TYPE_LABEL = { gwang: '광', yeol: '열끗', tti: '띠', pi: '피', ssangpi: '쌍피' };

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
      var m = row[0], seen = {};
      row[1].forEach(function (t) {
        seen[t] = seen[t] || 0;
        var c = { id: 'h' + (id++), m: m, type: t, gwang: t === 'gwang', v: seen[t] };
        seen[t] += 1;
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

  /* ---------------------------------------------------------- SVG 패 */
  var uid = 0;

  function svg(c) {
    if (!c) return '';
    var t = c.type || 'pi';
    var art = (MONTH_ART[c.m] || MONTH_ART[1])(t, c.v || 0);
    var over = '';
    if (t === 'gwang') over += gwangBadge();
    if (t === 'tti') over += ribbon(TTI_COLOR[c.tti] || '#c8202c', TTI_NAME[c.tti] || '띠', c.m);
    if (t === 'ssangpi') over += ssangpiBadge();
    over += monthBadge(c.m);

    var clip = 'hwclip' + (uid++);
    return '<svg class="hw-svg" viewBox="0 0 100 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<defs><clipPath id="' + clip + '"><rect x="5.4" y="5.4" width="89.2" height="139.2" rx="4.6"/></clipPath></defs>' +
      '<rect x="0.9" y="0.9" width="98.2" height="148.2" rx="8.4" fill="' + C.paper + '" stroke="' + C.frame + '" stroke-width="4.2"/>' +
      '<rect x="3" y="3" width="94" height="144" rx="6.2" fill="none" stroke="' + C.frameDeep + '" stroke-width=".7" opacity=".55"/>' +
      '<rect x="5.4" y="5.4" width="89.2" height="139.2" rx="4.6" fill="' + C.paper + '"/>' +
      '<g clip-path="url(#' + clip + ')">' + art + '</g>' +
      '<rect x="5.4" y="5.4" width="89.2" height="139.2" rx="4.6" fill="none" stroke="' + C.line + '" stroke-width="1" opacity=".8"/>' +
      over +
      '</svg>';
  }

  /* ---------------------------------------------------------- 섯다 */
  function seotda(cards) {
    var a = cards[0], b = cards[1];
    var m1 = Math.min(a.m, b.m), m2 = Math.max(a.m, b.m);
    var bothGwang = a.gwang && b.gwang;
    var rank = 0, nm = '', kind = 'normal', note = '';

    if (bothGwang && ((m1 === 3 && m2 === 8))) { rank = 1003; nm = '38광땡'; kind = 'gwang'; }
    else if (bothGwang && m1 === 1 && m2 === 8) { rank = 1002; nm = '18광땡'; kind = 'gwang'; }
    else if (bothGwang && m1 === 1 && m2 === 3) { rank = 1001; nm = '13광땡'; kind = 'gwang'; }
    else if (a.m === b.m) { rank = 900 + a.m; nm = a.m + '땡'; kind = 'ttaeng'; }
    else if (m1 === 1 && m2 === 2) { rank = 890; nm = '알리'; }
    else if (m1 === 1 && m2 === 4) { rank = 880; nm = '독사'; note = '암행어사 · 땡을 이김'; }
    else if (m1 === 1 && m2 === 9) { rank = 870; nm = '구삥'; }
    else if (m1 === 1 && m2 === 10) { rank = 860; nm = '장삥'; }
    else if (m1 === 4 && m2 === 10) { rank = 850; nm = '장사'; note = '49 · 사구'; }
    else if (m1 === 4 && m2 === 6) { rank = 840; nm = '세륙'; }
    else if (m1 === 3 && m2 === 7) { rank = 700; nm = '땡잡이'; kind = 'japgi'; note = '땡을 이김'; }
    else {
      var k = (a.m + b.m) % 10;
      if (k === 0) { rank = 790; nm = '망통'; }
      else { rank = 800 + k; nm = k + '끗'; }
    }
    return { rank: rank, name: nm, kind: kind, note: note, detail: a.m + '월 · ' + b.m + '월' };
  }

  function seotdaCompare(x, y) {
    var gx = x.kind === 'gwang', gy = y.kind === 'gwang';
    if (gx && gy) return x.rank > y.rank ? 1 : (x.rank < y.rank ? -1 : 0);
    if (gx) return 1;
    if (gy) return -1;
    var ax = x.rank === 880, ay = y.rank === 880;   /* 암행어사(독사) */
    var bx = x.kind === 'japgi', by = y.kind === 'japgi'; /* 땡잡이 */
    if (ax && y.kind === 'ttaeng') return 1;
    if (ay && x.kind === 'ttaeng') return -1;
    if (bx && y.kind === 'ttaeng') return 1;
    if (by && x.kind === 'ttaeng') return -1;
    return x.rank > y.rank ? 1 : (x.rank < y.rank ? -1 : 0);
  }

  /* ---------------------------------------------------------- 맞고 점수 */
  function matgoScore(cards) {
    var gwang = 0, yeol = 0, tti = 0, pi = 0;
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
    seotdaCompare: seotdaCompare,
    matgoScore: matgoScore
  };
}());
