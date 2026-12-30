/* PrintLoop — tools: pure helpers for the editor features added in v1.1.
   Multi-select, Document Colours, rulers/guides, version history, pen tool,
   Shape Builder booleans, glyphs, local upscaler/reframe/erase, CMYK export,
   folders, Font Finder. UMD: works in browser and Node. No DOM here. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.PrintLoopTools = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------- multi-select ----------
  // boundsFn(obj) -> {x, y, w, h}. All selection helpers are pure.
  function selectionBBox(objects, ids, boundsFn) {
    var sel = objects.filter(function (o) { return ids.indexOf(o.id) >= 0; });
    if (!sel.length) return null;
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    sel.forEach(function (o) {
      var b = boundsFn(o);
      minX = Math.min(minX, b.x); minY = Math.min(minY, b.y);
      maxX = Math.max(maxX, b.x + b.w); maxY = Math.max(maxY, b.y + b.h);
    });
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY, count: sel.length };
  }
  // Move every selected object by (dx, dy). Returns the moved ids.
  function moveSelection(objects, ids, dx, dy) {
    var moved = [];
    objects.forEach(function (o) {
      if (ids.indexOf(o.id) >= 0) { o.x += dx; o.y += dy; moved.push(o.id); }
    });
    return moved;
  }
  // Scale a selection about its bounding-box centre. factor > 0.
  // Text scales via fontSize; shapes/images via w/h. Positions scale too.
  function scaleSelection(objects, ids, boundsFn, factor) {
    if (!(factor > 0)) return false;
    var box = selectionBBox(objects, ids, boundsFn);
    if (!box) return false;
    var cx = box.x + box.w / 2, cy = box.y + box.h / 2;
    objects.forEach(function (o) {
      if (ids.indexOf(o.id) < 0) return;
      o.x = cx + (o.x - cx) * factor;
      o.y = cy + (o.y - cy) * factor;
      if (o.type === 'text') o.fontSize = Math.max(8, Math.round(o.fontSize * factor));
      else { o.w = Math.max(10, o.w * factor); o.h = Math.max(10, o.h * factor); }
    });
    return true;
  }
  function deleteSelection(objects, ids) {
    return objects.filter(function (o) { return ids.indexOf(o.id) < 0; });
  }
  function toggleInSelection(ids, id) {
    var i = ids.indexOf(id);
    if (i >= 0) ids.splice(i, 1); else ids.push(id);
    return ids;
  }

  // ---------- Document Colours ----------
  // Palette auto-built from colours actually used on the canvas.
  function extractDocumentColours(project) {
    var counts = {};
    function add(c) {
      if (!c || typeof c !== 'string') return;
      var key = c.trim().toLowerCase();
      if (!/^#[0-9a-f]{6}$/.test(key) && !/^#[0-9a-f]{3}$/.test(key)) return;
      counts[key] = (counts[key] || 0) + 1;
    }
    add(project.background);
    (project.objects || []).forEach(function (o) {
      if (o.type === 'text') {
        add(o.color); add(o.shadowColor); add(o.outlineColor); add(o.decorationColor);
      } else if (o.type === 'shape') {
        add(o.fill); if (o.stroke && o.stroke !== 'none') add(o.stroke);
      }
    });
    return Object.keys(counts).map(function (c) { return { color: c, count: counts[c] }; })
      .sort(function (a, b) { return b.count - a.count; });
  }

  // ---------- rulers & guides ----------
  function snapToGuides(value, guides, threshold) {
    threshold = threshold || 8;
    var best = null;
    guides.forEach(function (g) {
      var d = Math.abs(value - g);
      if (d <= threshold && (best === null || d < Math.abs(value - best))) best = g;
    });
    return best === null ? value : best;
  }
  function snapPointToGuides(x, y, vGuides, hGuides, threshold) {
    return { x: snapToGuides(x, vGuides, threshold), y: snapToGuides(y, hGuides, threshold) };
  }
  function guideNear(pos, guides, tolerance) {
    tolerance = tolerance || 6;
    for (var i = 0; i < guides.length; i++) {
      if (Math.abs(pos - guides[i]) <= tolerance) return i;
    }
    return -1;
  }
  function rulerTicks(length, zoom, step) {
    // Returns tick positions (in canvas px) and labels for a ruler of `length` px.
    step = step || 50;
    var ticks = [];
    for (var v = 0; v <= length; v += step) ticks.push({ pos: v * zoom, label: v });
    return ticks;
  }

  // ---------- version history ----------
  var MAX_VERSIONS = 20;
  function addVersion(versions, data, label) {
    versions = (versions || []).slice();
    var last = versions[versions.length - 1];
    if (last && last.data === data) return versions; // unchanged — no duplicate snapshot
    versions.push({ id: 'v' + Date.now().toString(36) + '-' + versions.length, at: new Date().toISOString(), label: label || 'Snapshot', data: data });
    while (versions.length > MAX_VERSIONS) versions.shift();
    return versions;
  }
  function restoreVersion(versions, id) {
    var v = (versions || []).find(function (x) { return x.id === id; });
    return v ? v.data : null;
  }

  // ---------- pen tool ----------
  function newPenPath() { return { type: 'shape', kind: 'pen', points: [], closed: false }; }
  // A point: {x, y, smooth: bool}. Smooth nodes curve through quadratics.
  function penPathCommands(points, closed) {
    if (!points || points.length < 2) return [];
    var cmds = [{ cmd: 'M', x: points[0].x, y: points[0].y }];
    for (var i = 1; i < points.length; i++) {
      var p = points[i], prev = points[i - 1];
      if (p.smooth || prev.smooth) {
        var mx = (prev.x + p.x) / 2, my = (prev.y + p.y) / 2;
        cmds.push({ cmd: 'Q', cx: prev.x, cy: prev.y, x: mx, y: my });
        cmds.push({ cmd: 'L', x: p.x, y: p.y });
      } else {
        cmds.push({ cmd: 'L', x: p.x, y: p.y });
      }
    }
    if (closed) cmds.push({ cmd: 'Z' });
    return cmds;
  }
  function penBounds(points) {
    if (!points || !points.length) return { x: 0, y: 0, w: 0, h: 0 };
    var xs = points.map(function (p) { return p.x; }), ys = points.map(function (p) { return p.y; });
    var minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs);
    var minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
  }
  function toggleNodeSmooth(points, index) {
    if (!points[index]) return false;
    points[index].smooth = !points[index].smooth;
    return points[index].smooth;
  }

  // ---------- Shape Builder booleans (raster masks, pure) ----------
  // Rasterise a shape into a 0/1 mask over a w x h grid (local coords, origin
  // at shape centre, shape spans -w/2..w/2). Supported kinds: rect, ellipse,
  // triangle, star, badge. The browser then turns the mask into an image.
  function pointInPolygon(x, y, poly) {
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }
  function starPolygon(R, spikes) {
    var pts = [];
    for (var i = 0; i < spikes * 2; i++) {
      var r = i % 2 === 0 ? R : R * 0.45;
      var a = (Math.PI * i) / spikes - Math.PI / 2;
      pts.push([r * Math.cos(a), r * Math.sin(a)]);
    }
    return pts;
  }
  function rasterizeShape(shape, w, h) {
    // shape: {kind, w, h} in local units; grid w x h samples the shape's bbox.
    var mask = new Uint8Array(w * h);
    var hw = shape.w / 2, hh = shape.h / 2;
    var poly = null;
    if (shape.kind === 'triangle') poly = [[0, -hh], [hw, hh], [-hw, hh]];
    else if (shape.kind === 'star' || shape.kind === 'badge') poly = starPolygon(hw, shape.kind === 'badge' ? 12 : 5);
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var lx = (x + 0.5) / w * shape.w - hw;
        var ly = (y + 0.5) / h * shape.h - hh;
        var inside = false;
        if (shape.kind === 'rect') inside = Math.abs(lx) <= hw && Math.abs(ly) <= hh;
        else if (shape.kind === 'ellipse') inside = (lx * lx) / (hw * hw) + (ly * ly) / (hh * hh) <= 1;
        else if (poly) inside = pointInPolygon(lx, ly, poly);
        mask[y * w + x] = inside ? 1 : 0;
      }
    }
    return mask;
  }
  // op: 'union' | 'subtract' | 'intersect' | 'exclude' (XOR)
  function combineMasks(a, b, op) {
    if (a.length !== b.length) throw new Error('masks must be the same size');
    var out = new Uint8Array(a.length);
    for (var i = 0; i < a.length; i++) {
      var x = a[i], y = b[i];
      if (op === 'union') out[i] = (x || y) ? 1 : 0;
      else if (op === 'subtract') out[i] = (x && !y) ? 1 : 0;
      else if (op === 'intersect') out[i] = (x && y) ? 1 : 0;
      else if (op === 'exclude') out[i] = (x !== y) ? 1 : 0;
      else throw new Error('unknown boolean op: ' + op);
    }
    return out;
  }
  function countFilled(mask) {
    var n = 0;
    for (var i = 0; i < mask.length; i++) n += mask[i];
    return n;
  }
  var BOOLEAN_OPS = ['union', 'subtract', 'intersect', 'exclude'];

  // ---------- glyphs ----------
  var GLYPH_GROUPS = [
    { name: 'Accents & Latin', glyphs: 'À Á Â Ã Ä Å Æ Ç È É Ê Ë Ì Í Î Ï Ñ Ò Ó Ô Õ Ö Ø Ù Ú Û Ü Ý à á â ã ä å æ ç è é ê ë ì í î ï ñ ò ó ô õ ö ø ù ú û ü ý ÿ ß Œ œ Š š Ž ž Ð ð Þ þ' },
    { name: 'Punctuation', glyphs: '¡ ¿ « » ‹ › “ ” ‘ ’ ‚ „ • … — – ‰ ′ ″ § ¶ † ‡ © ® ™ °' },
    { name: 'Currency', glyphs: '$ € £ ¥ ₹ ¢ ₽ ₩ ₿' },
    { name: 'Arrows', glyphs: '← ↑ → ↓ ↔ ↕ ↖ ↗ ↘ ↙ ➔ ➜ ➤ ➢ ⇒ ⇐ ⇑ ⇓' },
    { name: 'Stars & shapes', glyphs: '★ ☆ ✦ ✧ ✪ ✱ ❋ ✿ ❀ ♥ ♦ ♣ ♠ ● ○ ■ □ ▲ ▼ ◆ ◇' },
    { name: 'Math & misc', glyphs: '× ÷ ± ≠ ≤ ≥ ∞ √ π Σ Δ Ω λ µ α β © ™ ® ☀ ☁ ☂ ★' }
  ];
  function insertGlyph(text, glyph, at) {
    if (typeof at !== 'number' || at < 0) at = String(text).length;
    at = Math.min(at, String(text).length);
    return String(text).slice(0, at) + glyph + String(text).slice(at);
  }
  function allGlyphs() {
    var out = [];
    GLYPH_GROUPS.forEach(function (g) { out = out.concat(g.glyphs.split(' ')); });
    return out;
  }

  // ---------- local AI-tool partials (labelled local, no fake "AI") ----------
  // Bilinear upscale of RGBA pixels. src: Uint8ClampedArray, w x h.
  function upscalePixels(src, w, h, factor) {
    factor = factor || 2;
    var nw = w * factor, nh = h * factor;
    var out = new Uint8ClampedArray(nw * nh * 4);
    function px(x, y, c) {
      x = Math.max(0, Math.min(w - 1, x)); y = Math.max(0, Math.min(h - 1, y));
      return src[(y * w + x) * 4 + c];
    }
    for (var y = 0; y < nh; y++) {
      for (var x = 0; x < nw; x++) {
        var sx = (x + 0.5) / factor - 0.5, sy = (y + 0.5) / factor - 0.5;
        var x0 = Math.floor(sx), y0 = Math.floor(sy);
        var fx = sx - x0, fy = sy - y0;
        for (var c = 0; c < 4; c++) {
          var v = px(x0, y0, c) * (1 - fx) * (1 - fy) + px(x0 + 1, y0, c) * fx * (1 - fy) +
            px(x0, y0 + 1, c) * (1 - fx) * fy + px(x0 + 1, y0 + 1, c) * fx * fy;
          out[(y * nw + x) * 4 + c] = Math.round(v);
        }
      }
    }
    return { data: out, w: nw, h: nh };
  }
  // Reframe: extend a design to a target aspect ratio. Returns new size and
  // the fill mode the editor should use (solid colour or blurred-edge fill).
  function reframeTarget(w, h, targetW, targetH, fill) {
    var nw = targetW, nh = targetH;
    // keep at least the original content: never shrink below it
    if (nw < w) nw = w;
    if (nh < h) nh = h;
    return { w: nw, h: nh, fill: fill || 'blur', scale: Math.min(nw / w, nh / h) };
  }
  // Erase brush: zero the alpha of pixels inside a circle (destination-out).
  function applyErase(pixels, w, h, cx, cy, r) {
    var r2 = r * r;
    for (var y = Math.max(0, Math.floor(cy - r)); y <= Math.min(h - 1, Math.ceil(cy + r)); y++) {
      for (var x = Math.max(0, Math.floor(cx - r)); x <= Math.min(w - 1, Math.ceil(cx + r)); x++) {
        var dx = x - cx, dy = y - cy;
        if (dx * dx + dy * dy <= r2) pixels[(y * w + x) * 4 + 3] = 0;
      }
    }
    return pixels;
  }

  // ---------- CMYK ----------
  // Naive RGB -> CMYK (no ICC profile — labelled approximate in the UI).
  function rgbToCmyk(r, g, b) {
    var rn = r / 255, gn = g / 255, bn = b / 255;
    var k = 1 - Math.max(rn, gn, bn);
    if (k >= 1) return [0, 0, 0, 1];
    var c = (1 - rn - k) / (1 - k), m = (1 - gn - k) / (1 - k), y = (1 - bn - k) / (1 - k);
    return [c, m, y, k];
  }
  // Minimal PDF 1.4 with a raw (uncompressed) DeviceCMYK image. pixels: RGBA.
  // Returns a latin1 string (same convention as export.js imageToPDF).
  function cmykPDF(pixels, w, h, dpi) {
    dpi = dpi || 300;
    var n = w * h;
    var cmyk = new Uint8Array(n * 4);
    for (var i = 0; i < n; i++) {
      var c = rgbToCmyk(pixels[i * 4], pixels[i * 4 + 1], pixels[i * 4 + 2]);
      cmyk[i * 4] = Math.round(c[0] * 255); cmyk[i * 4 + 1] = Math.round(c[1] * 255);
      cmyk[i * 4 + 2] = Math.round(c[2] * 255); cmyk[i * 4 + 3] = Math.round(c[3] * 255);
    }
    var bin = '';
    for (var j = 0; j < cmyk.length; j++) bin += String.fromCharCode(cmyk[j]);
    var wPt = (w / dpi) * 72, hPt = (h / dpi) * 72;
    var imgObj = '4 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + w +
      ' /Height ' + h + ' /ColorSpace /DeviceCMYK /BitsPerComponent 8 /Length ' + bin.length + ' >>\nstream\n' + bin + '\nendstream\nendobj\n';
    var content = 'q ' + wPt.toFixed(2) + ' 0 0 ' + hPt.toFixed(2) + ' 0 0 cm /Im0 Do Q\n';
    var objs = [
      '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
      '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
      '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + wPt.toFixed(2) + ' ' + hPt.toFixed(2) +
      '] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n',
      imgObj,
      '5 0 obj\n<< /Length ' + content.length + ' >>\nstream\n' + content + 'endstream\nendobj\n'
    ];
    var pdf = '%PDF-1.4\n%PrintLoop CMYK (approximate, no ICC profile)\n';
    var offsets = [0];
    objs.forEach(function (o) { offsets.push(pdf.length); pdf += o; });
    var xrefPos = pdf.length;
    pdf += 'xref\n0 6\n0000000000 65535 f \n';
    for (var k = 1; k <= 5; k++) pdf += ('0000000000' + offsets[k]).slice(-10) + ' 00000 n \n';
    pdf += 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF';
    return pdf;
  }

  // ---------- projects & folders ----------
  function createFolder(folders, name) {
    folders = (folders || []).slice();
    var f = { id: 'fld-' + Date.now().toString(36) + '-' + folders.length, name: name || 'New folder', projectIds: [] };
    folders.push(f);
    return { folders: folders, folder: f };
  }
  function renameFolder(folders, id, name) {
    var f = (folders || []).find(function (x) { return x.id === id; });
    if (!f || !name) return false;
    f.name = name;
    return true;
  }
  function deleteFolder(folders, id) {
    return (folders || []).filter(function (x) { return x.id !== id; });
  }
  function assignProjectToFolder(folders, folderId, projectId) {
    (folders || []).forEach(function (f) {
      var i = f.projectIds.indexOf(projectId);
      if (f.id === folderId) { if (i < 0) f.projectIds.push(projectId); }
      else if (i >= 0) f.projectIds.splice(i, 1);
    });
    return folders;
  }
  function folderOf(folders, projectId) {
    var f = (folders || []).find(function (x) { return x.projectIds.indexOf(projectId) >= 0; });
    return f || null;
  }

  // ---------- Font Finder (best-match guess, NOT pixel identification) ----------
  function levenshtein(a, b) {
    a = String(a).toLowerCase(); b = String(b).toLowerCase();
    var m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    var d = [];
    for (var i = 0; i <= m; i++) d[i] = [i];
    for (var j = 0; j <= n; j++) d[0][j] = j;
    for (var x = 1; x <= m; x++) {
      for (var y = 1; y <= n; y++) {
        d[x][y] = Math.min(d[x - 1][y] + 1, d[x][y - 1] + 1,
          d[x - 1][y - 1] + (a[x - 1] === b[y - 1] ? 0 : 1));
      }
    }
    return d[m][n];
  }
  // fontList: [{family, category}] — category: 'sans'|'serif'|'display'|'script'|'mono'
  function findClosestFont(query, fontList) {
    var q = String(query || '').trim().toLowerCase().replace(/[^a-z0-9 ]/g, '');
    if (!q) return [];
    var scored = fontList.map(function (f) {
      var name = f.family.toLowerCase();
      var score = 0;
      if (name === q) score = 100;
      else if (name.indexOf(q) === 0) score = 85;
      else if (name.indexOf(q) >= 0) score = 70;
      else {
        var dist = levenshtein(q, name);
        var sim = 1 - dist / Math.max(q.length, name.length);
        score = Math.round(sim * 60);
      }
      return { family: f.family, category: f.category || '', score: score };
    });
    scored.sort(function (a, b) { return b.score - a.score; });
    return scored.filter(function (s) { return s.score >= 30; }).slice(0, 3);
  }

  return {
    selectionBBox: selectionBBox, moveSelection: moveSelection,
    scaleSelection: scaleSelection, deleteSelection: deleteSelection,
    toggleInSelection: toggleInSelection,
    extractDocumentColours: extractDocumentColours,
    snapToGuides: snapToGuides, snapPointToGuides: snapPointToGuides,
    guideNear: guideNear, rulerTicks: rulerTicks,
    addVersion: addVersion, restoreVersion: restoreVersion, MAX_VERSIONS: MAX_VERSIONS,
    newPenPath: newPenPath, penPathCommands: penPathCommands, penBounds: penBounds,
    toggleNodeSmooth: toggleNodeSmooth,
    rasterizeShape: rasterizeShape, combineMasks: combineMasks,
    countFilled: countFilled, BOOLEAN_OPS: BOOLEAN_OPS,
    GLYPH_GROUPS: GLYPH_GROUPS, insertGlyph: insertGlyph, allGlyphs: allGlyphs,
    upscalePixels: upscalePixels, reframeTarget: reframeTarget, applyErase: applyErase,
    rgbToCmyk: rgbToCmyk, cmykPDF: cmykPDF,
    createFolder: createFolder, renameFolder: renameFolder,
    deleteFolder: deleteFolder, assignProjectToFolder: assignProjectToFolder,
    folderOf: folderOf,
    levenshtein: levenshtein, findClosestFont: findClosestFont
  };
});
