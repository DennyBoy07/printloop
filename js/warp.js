/* PrintLoop — text warp geometry (pure, no DOM). UMD: works in browser and Node. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.PrintLoopWarp = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var WARP_TYPES = ['none', 'arch', 'wave', 'rise', 'flag', 'circle', 'angle', 'distort', 'custom'];

  // Estimate per-character advance widths (monospace-free approximation).
  // In the browser the editor measures real widths with canvas measureText and
  // passes them in; this fallback keeps the math testable in Node.
  function estimateCharWidths(text, fontSize) {
    var widths = [];
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      var w = 0.6;
      if (ch === ' ') w = 0.32;
      else if ('ilj.,\'|'.indexOf(ch) >= 0) w = 0.32;
      else if ('mwMW'.indexOf(ch) >= 0) w = 0.85;
      else if ('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(ch) >= 0) w = 0.68;
      widths.push(w * fontSize);
    }
    return widths;
  }

  function totalWidth(widths) {
    var t = 0;
    for (var i = 0; i < widths.length; i++) t += widths[i];
    return t;
  }

  /**
   * computeCharTransforms(text, warp, opts) -> [{x, y, rot, sx, sy, ch}]
   * x,y = centre of the character in local coords (origin = centre of text block,
   * y grows downwards). rot in radians. sx/sy per-char scale.
   * opts: { fontSize, intensity (0..1), widths (optional real widths), curve (for custom: {cpx, cpy} control point, 0..1) }
   */
  function computeCharTransforms(text, warp, opts) {
    opts = opts || {};
    var fontSize = opts.fontSize || 48;
    var intensity = typeof opts.intensity === 'number' ? opts.intensity : 0.5;
    var widths = opts.widths || estimateCharWidths(text, fontSize);
    var total = totalWidth(widths);
    var out = [];
    var x = -total / 2;
    var i, cx, y, rot, sx, sy, t, angle, radius, arcLen;

    for (i = 0; i < text.length; i++) {
      cx = x + widths[i] / 2;
      t = total > 0 ? (cx + total / 2) / total : 0.5; // 0..1 across text
      y = 0; rot = 0; sx = 1; sy = 1;
      switch (warp) {
        case 'arch': {
          // smile/frown arc: y = -h * (1 - (2t-1)^2), h scales with intensity
          var h = intensity * fontSize * 1.1;
          y = -h * (1 - Math.pow(2 * t - 1, 2));
          // slope of the arc at this point: dy/dt = -h * (-4(2t-1)) / total
          rot = Math.atan((-4 * h * (2 * t - 1)) / total);
          break;
        }
        case 'wave': {
          var amp = intensity * fontSize * 0.45;
          var cycles = 1;
          y = amp * Math.sin(t * Math.PI * 2 * cycles);
          rot = Math.atan((amp * Math.PI * 2 * cycles / total) * Math.cos(t * Math.PI * 2 * cycles));
          break;
        }
        case 'rise': {
          var riseH = intensity * fontSize * 1.2;
          y = -riseH * t;
          rot = Math.atan(-riseH / total);
          break;
        }
        case 'flag': {
          var fAmp = intensity * fontSize * 0.5;
          y = fAmp * Math.sin(t * Math.PI * 3) * (0.4 + 0.6 * t);
          rot = Math.atan((fAmp * Math.PI * 3 / total) * Math.cos(t * Math.PI * 3) * (0.4 + 0.6 * t));
          break;
        }
        case 'circle': {
          // wrap around a circle; radius from total length
          radius = Math.max(total / (Math.PI * 2), fontSize * 0.9);
          angle = (cx + total / 2) / radius; // radians from top
          // place chars on circle, top centre start
          var a = angle - Math.PI / 2;
          // local coords relative to circle centre; editor recentres
          x = Math.cos(a) * radius;
          y = Math.sin(a) * radius;
          rot = a + Math.PI / 2;
          cx = x; // override
          out.push({ ch: text[i], x: cx, y: y, rot: rot, sx: 1, sy: 1, w: widths[i] });
          x = -total / 2 + totalWidth(widths.slice(0, i + 1)); // keep running x for next loop (unused for circle)
          continue;
        }
        case 'angle': {
          var aH = intensity * fontSize * 1.4;
          y = -aH * t;
          rot = Math.atan(-aH / total);
          break;
        }
        case 'distort': {
          // trapezoid: top edge narrower than bottom (perspective-ish)
          var k = intensity * 0.45; // 0..0.45
          sx = 1 - k + 2 * k * t; // grows left->right
          y = (t - 0.5) * fontSize * intensity * 0.6;
          rot = 0;
          break;
        }
        case 'custom': {
          // quadratic bezier baseline: P0(-w/2,0) P1(control) P2(w/2,0)
          var c = opts.curve || { x: 0, y: -0.5 };
          var p0x = -total / 2, p0y = 0, p1x = c.x * total, p1y = c.y * fontSize * 2, p2x = total / 2, p2y = 0;
          var mt = 1 - t;
          var bx = mt * mt * p0x + 2 * mt * t * p1x + t * t * p2x;
          var by = mt * mt * p0y + 2 * mt * t * p1y + t * t * p2y;
          var dx = 2 * mt * (p1x - p0x) + 2 * t * (p2x - p1x);
          var dy = 2 * mt * (p1y - p0y) + 2 * t * (p2y - p1y);
          cx = bx; y = by; rot = Math.atan2(dy, dx);
          break;
        }
        default: // 'none'
          break;
      }
      out.push({ ch: text[i], x: cx, y: y, rot: rot, sx: sx, sy: sy, w: widths[i] });
      x += widths[i];
    }
    // For circle, recentre so the bounding box is centred on origin.
    if (warp === 'circle' && out.length) {
      var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      out.forEach(function (c) {
        if (c.x < minX) minX = c.x; if (c.x > maxX) maxX = c.x;
        if (c.y < minY) minY = c.y; if (c.y > maxY) maxY = c.y;
      });
      var offX = -(minX + maxX) / 2, offY = -(minY + maxY) / 2;
      out.forEach(function (c) { c.x += offX; c.y += offY; });
    }
    return out;
  }

  // Bounding box of a warped text block (local coords).
  function warpBounds(text, warp, opts) {
    var chars = computeCharTransforms(text, warp, opts);
    var fontSize = (opts && opts.fontSize) || 48;
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    chars.forEach(function (c) {
      var hw = (c.w * c.sx) / 2, hh = fontSize / 2;
      minX = Math.min(minX, c.x - hw); maxX = Math.max(maxX, c.x + hw);
      minY = Math.min(minY, c.y - hh); maxY = Math.max(maxY, c.y + hh);
    });
    if (!chars.length) return { x: 0, y: 0, w: 0, h: 0 };
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
  }

  // Shadow presets (Kittl-style): drop, line, block, 3d.
  function shadowLayers(style, color, blur, dx, dy) {
    if (!style || style === 'none') return [];
    var layers = [];
    if (style === 'drop') layers.push({ dx: dx, dy: dy, blur: blur, color: color });
    else if (style === 'line') {
      for (var i = 1; i <= 3; i++) layers.push({ dx: dx * i, dy: dy * i, blur: 0, color: color });
    } else if (style === 'block') {
      for (var j = 1; j <= 6; j++) layers.push({ dx: dx * j, dy: dy * j, blur: 0, color: color });
    } else if (style === '3d') {
      for (var k = 1; k <= 8; k++) layers.push({ dx: dx * k * 0.7, dy: dy * k * 0.7, blur: 0, color: color });
    }
    return layers;
  }

  return {
    WARP_TYPES: WARP_TYPES,
    estimateCharWidths: estimateCharWidths,
    computeCharTransforms: computeCharTransforms,
    warpBounds: warpBounds,
    shadowLayers: shadowLayers
  };
});
