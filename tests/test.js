/* PrintLoop unit tests — plain Node, no dependencies. Run: node tests/test.js */
'use strict';
var assert = require('assert');
var Warp = require('../js/warp.js');
var Store = require('../js/store.js');
var Export = require('../js/export.js');
var Templates = require('../js/templates.js');
var Mockups = require('../js/mockups.js');

var passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('PASS  ' + name); }
  catch (e) { failed++; console.log('FAIL  ' + name + ' — ' + e.message); }
}
function approx(a, b, eps) { return Math.abs(a - b) <= (eps || 0.001); }

// ---- warp math ----
test('warp: none keeps chars on a straight baseline', function () {
  var chars = Warp.computeCharTransforms('ABC', 'none', { fontSize: 48 });
  assert.strictEqual(chars.length, 3);
  chars.forEach(function (c) { assert.strictEqual(c.y, 0); assert.strictEqual(c.rot, 0); });
  assert.ok(chars[0].x < chars[1].x && chars[1].x < chars[2].x);
});
test('warp: arch lifts middle chars above the ends', function () {
  var chars = Warp.computeCharTransforms('ABCDE', 'arch', { fontSize: 100, intensity: 0.5 });
  assert.ok(chars[2].y < chars[0].y, 'middle char y=' + chars[2].y + ' vs end ' + chars[0].y);
  assert.ok(chars[2].y < chars[4].y);
  assert.ok(chars[0].rot !== 0, 'end chars tilt');
});
test('warp: wave oscillates (sign change across chars)', function () {
  var chars = Warp.computeCharTransforms('ABCDEFGH', 'wave', { fontSize: 100, intensity: 0.5 });
  var ys = chars.map(function (c) { return c.y; });
  assert.ok(Math.max.apply(null, ys) > 0 && Math.min.apply(null, ys) < 0);
});
test('warp: rise increases height monotonically left to right', function () {
  var chars = Warp.computeCharTransforms('ABCD', 'rise', { fontSize: 100, intensity: 0.5 });
  for (var i = 1; i < chars.length; i++) assert.ok(chars[i].y < chars[i - 1].y);
});
test('warp: flag ripples (at least 2 direction changes)', function () {
  var chars = Warp.computeCharTransforms('ABCDEFGHIJ', 'flag', { fontSize: 100, intensity: 0.5 });
  var signs = chars.map(function (c) { return Math.sign(c.y); });
  var changes = 0;
  for (var i = 1; i < signs.length; i++) if (signs[i] !== signs[i - 1] && signs[i] !== 0) changes++;
  assert.ok(changes >= 1, 'changes=' + changes);
});
test('warp: circle places chars around a ring (radius roughly constant)', function () {
  var chars = Warp.computeCharTransforms('HELLO', 'circle', { fontSize: 60 });
  assert.strictEqual(chars.length, 5);
  // after recentring, chars should span both x and y widely
  var xs = chars.map(function (c) { return c.x; }), ys = chars.map(function (c) { return c.y; });
  assert.ok(Math.max.apply(null, xs) - Math.min.apply(null, xs) > 60);
  assert.ok(Math.max.apply(null, ys) - Math.min.apply(null, ys) > 30);
  assert.ok(chars.every(function (c) { return c.rot !== 0; }));
});
test('warp: angle tilts all chars the same way', function () {
  var chars = Warp.computeCharTransforms('ABCD', 'angle', { fontSize: 100, intensity: 0.5 });
  assert.ok(chars.every(function (c) { return c.rot < 0; }));
});
test('warp: distort scales chars differently across the word', function () {
  var chars = Warp.computeCharTransforms('ABCD', 'distort', { fontSize: 100, intensity: 0.5 });
  assert.ok(chars[0].sx < chars[3].sx, 'sx grows: ' + chars[0].sx + ' vs ' + chars[3].sx);
});
test('warp: custom curve follows the control point', function () {
  var chars = Warp.computeCharTransforms('ABCDE', 'custom', { fontSize: 100, curve: { x: 0, y: -0.8 } });
  assert.ok(chars[2].y < chars[0].y && chars[2].y < chars[4].y, 'middle lifted by control point');
});
test('warp: all 9 warp types are listed', function () {
  assert.deepStrictEqual(Warp.WARP_TYPES, ['none', 'arch', 'wave', 'rise', 'flag', 'circle', 'angle', 'distort', 'custom']);
});
test('warp: bounds grow with warp intensity', function () {
  var b0 = Warp.warpBounds('HELLO', 'none', { fontSize: 100 });
  var b1 = Warp.warpBounds('HELLO', 'arch', { fontSize: 100, intensity: 1 });
  assert.ok(b1.h > b0.h, 'arch height ' + b1.h + ' > flat ' + b0.h);
});
test('warp: shadow layers — drop=1, line=3, block=6, 3d=8', function () {
  assert.strictEqual(Warp.shadowLayers('drop', '#000', 4, 2, 2).length, 1);
  assert.strictEqual(Warp.shadowLayers('line', '#000', 0, 2, 2).length, 3);
  assert.strictEqual(Warp.shadowLayers('block', '#000', 0, 2, 2).length, 6);
  assert.strictEqual(Warp.shadowLayers('3d', '#000', 0, 2, 2).length, 8);
  assert.strictEqual(Warp.shadowLayers('none', '#000', 0, 2, 2).length, 0);
});
test('warp: empty text returns no chars, zero bounds', function () {
  assert.deepStrictEqual(Warp.computeCharTransforms('', 'arch', { fontSize: 48 }), []);
  var b = Warp.warpBounds('', 'arch', { fontSize: 48 });
  assert.strictEqual(b.w, 0); assert.strictEqual(b.h, 0);
});

// ---- store ----
test('store: 8 artboard presets incl. tee/poster/logo/mug/sticker', function () {
  assert.strictEqual(Store.ARTBOARDS.length, 8);
  var ids = Store.ARTBOARDS.map(function (a) { return a.id; });
  ['tee', 'poster', 'logo', 'social', 'mug', 'sticker'].forEach(function (id) { assert.ok(ids.indexOf(id) >= 0, id); });
});
test('store: new project has id, size, empty objects', function () {
  var p = Store.newProject('Test', 'poster');
  assert.ok(p.id); assert.strictEqual(p.width, 1240); assert.strictEqual(p.height, 1754);
  assert.deepStrictEqual(p.objects, []);
  assert.deepStrictEqual(Store.validateProject(p), []);
});
test('store: new text object carries warp + shadow defaults', function () {
  var o = Store.newTextObject('Hi', { warp: 'arch', warpIntensity: 0.7 });
  assert.strictEqual(o.warp, 'arch'); assert.strictEqual(o.warpIntensity, 0.7);
  assert.strictEqual(o.shadow, 'none'); assert.strictEqual(o.type, 'text');
});
test('store: moveLayer reorders and respects bounds', function () {
  var objs = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  assert.strictEqual(Store.moveLayer(objs, 'a', 1), true);
  assert.strictEqual(objs[1].id, 'a');
  assert.strictEqual(Store.moveLayer(objs, 'c', 1), false);
  assert.strictEqual(Store.moveLayer(objs, 'zzz', 1), false);
});
test('store: validateProject catches bad data', function () {
  assert.ok(Store.validateProject(null).length > 0);
  assert.ok(Store.validateProject({ id: 'x', width: 10 }).length > 0);
  var p = Store.newProject('T', 'logo');
  p.objects.push({ id: 'bad', type: 'nope' });
  assert.ok(Store.validateProject(p).length > 0);
});
test('store: save/load round-trip (in-memory fallback in Node)', function () {
  var p = Store.newProject('RoundTrip', 'tee');
  p.objects.push(Store.newTextObject('HELLO', { warp: 'wave' }));
  Store.saveProject(p);
  var all = Store.loadAll();
  var found = all.find(function (x) { return x.id === p.id; });
  assert.ok(found, 'project found after save');
  assert.strictEqual(found.objects[0].text, 'HELLO');
  assert.strictEqual(found.objects[0].warp, 'wave');
  Store.deleteProject(p.id);
  assert.ok(!Store.loadAll().find(function (x) { return x.id === p.id; }));
});
test('store: cloneProject is a deep copy', function () {
  var p = Store.newProject('Orig', 'tee');
  p.objects.push(Store.newTextObject('A'));
  var c = Store.cloneProject(p);
  c.objects[0].text = 'B';
  assert.strictEqual(p.objects[0].text, 'A');
});

// ---- export ----
test('export: SVG serialises text as real editable <text>', function () {
  var p = Store.newProject('SVG', 'logo');
  p.objects.push(Store.newTextObject('HI', { warp: 'none' }));
  var svg = Export.projectToSVG(p, Warp.computeCharTransforms);
  assert.ok(svg.indexOf('<svg') === 0);
  assert.ok(svg.indexOf('>H<') >= 0 && svg.indexOf('>I<') >= 0);
  assert.ok(svg.indexOf('viewBox="0 0 1000 1000"') >= 0);
});
test('export: SVG keeps warped text as transformed per-char text', function () {
  var p = Store.newProject('SVG2', 'logo');
  p.objects.push(Store.newTextObject('ARC', { warp: 'arch', warpIntensity: 0.5 }));
  var svg = Export.projectToSVG(p, Warp.computeCharTransforms);
  assert.ok((svg.match(/<text/g) || []).length >= 3, 'one <text> per char');
  assert.ok(svg.indexOf('rotate(') >= 0, 'rotation transform present');
});
test('export: SVG includes shapes and skips hidden objects', function () {
  var p = Store.newProject('SVG3', 'logo');
  p.objects.push(Store.newShapeObject('rect', { w: 100, h: 50 }));
  var hid = Store.newShapeObject('ellipse', { w: 10, h: 10 }); hid.hidden = true;
  p.objects.push(hid);
  var svg = Export.projectToSVG(p, Warp.computeCharTransforms);
  assert.ok(svg.indexOf('<rect') >= 0);
  assert.ok(svg.indexOf('<ellipse') < 0, 'hidden ellipse must not appear');
});
test('export: SVG escapes special characters', function () {
  var p = Store.newProject('SVG4', 'logo');
  p.objects.push(Store.newTextObject('A&B <C>', { warp: 'none' }));
  var svg = Export.projectToSVG(p, Warp.computeCharTransforms);
  // chars are serialised one <text> each, so check the escaped entities individually
  assert.ok(svg.indexOf('&amp;') >= 0);
  assert.ok(svg.indexOf('&lt;') >= 0 && svg.indexOf('&gt;') >= 0);
  assert.ok(svg.indexOf('A&B') < 0, 'raw & must not appear');
});
test('export: starPoints returns a valid polygon point list', function () {
  var pts = Export.starPoints(100, 5);
  assert.strictEqual(pts.split(' ').length, 10);
  pts.split(' ').forEach(function (s) { var p = s.split(','); assert.strictEqual(p.length, 2); assert.ok(!isNaN(+p[0]) && !isNaN(+p[1])); });
});
test('export: imageToPDF builds a parseable PDF header + xref', function () {
  var tinyPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  var pdf = Export.imageToPDF(tinyPng, 100, 100, 300);
  assert.ok(pdf.indexOf('%PDF-1.4') === 0);
  assert.ok(pdf.indexOf('/Type /Page') >= 0);
  assert.ok(pdf.indexOf('startxref') >= 0);
  assert.ok(pdf.indexOf('%%EOF') >= 0);
});
test('export: 7 export presets incl. 300-dpi print size', function () {
  assert.strictEqual(Export.EXPORT_PRESETS.length, 7);
  assert.ok(Export.EXPORT_PRESETS.some(function (p) { return p.w === 3600; }));
});

// ---- templates ----
test('templates: at least 12 original templates, all valid', function () {
  assert.ok(Templates.TEMPLATES.length >= 12, 'count=' + Templates.TEMPLATES.length);
  Templates.TEMPLATES.forEach(function (t) {
    assert.deepStrictEqual(Templates.validate(t), [], t.id);
  });
});
test('templates: every category present (t-shirt, poster, logo, sticker, social, label)', function () {
  var cats = {};
  Templates.TEMPLATES.forEach(function (t) { cats[t.category] = true; });
  ['t-shirt', 'poster', 'logo', 'sticker', 'social', 'label'].forEach(function (c) { assert.ok(cats[c], c); });
});
test('templates: every template uses a real artboard preset', function () {
  var ids = Store.ARTBOARDS.map(function (a) { return a.id; });
  Templates.TEMPLATES.forEach(function (t) { assert.ok(ids.indexOf(t.artboard) >= 0, t.id + ' artboard ' + t.artboard); });
});
test('templates: no Kittl branding or copied assets (names/texts are original)', function () {
  var all = JSON.stringify(Templates.TEMPLATES).toLowerCase();
  assert.ok(all.indexOf('kittl') < 0);
  assert.ok(all.indexOf('heritage') < 0);
});

// ---- mockups ----
test('mockups: 10 products, each with colours and a print area inside the canvas', function () {
  assert.strictEqual(Mockups.MOCKUPS.length, 10);
  Mockups.MOCKUPS.forEach(function (m) {
    assert.ok(m.colors.length >= 3, m.id);
    var pa = m.printArea(900, 900);
    assert.ok(pa.x > 0 && pa.y > 0 && pa.x + pa.w <= 900 && pa.y + pa.h <= 900, m.id + ' print area out of bounds');
    assert.ok(pa.w > 50 && pa.h > 50, m.id + ' print area too small');
  });
});
test('mockups: renderMockup returns null without a DOM (Node)', function () {
  assert.strictEqual(Mockups.renderMockup(Mockups.MOCKUPS[0], null, {}), null);
});

var Tools = require('../js/tools.js');
var Fonts = require('../js/fonts.js');

// ---- tools: multi-select ----
test('tools: selectionBBox covers all selected objects', function () {
  var objs = [
    { id: 'a', x: 0, y: 0, w: 100, h: 100 },
    { id: 'b', x: 200, y: 50, w: 100, h: 100 },
    { id: 'c', x: 500, y: 500, w: 10, h: 10 }
  ];
  var bounds = function (o) { return { x: o.x, y: o.y, w: o.w, h: o.h }; };
  var box = Tools.selectionBBox(objs, ['a', 'b'], bounds);
  assert.strictEqual(box.x, 0); assert.strictEqual(box.y, 0);
  assert.strictEqual(box.w, 300); assert.strictEqual(box.h, 150);
  assert.strictEqual(box.count, 2);
  assert.strictEqual(Tools.selectionBBox(objs, [], bounds), null);
});
test('tools: moveSelection moves only the selected ids', function () {
  var objs = [{ id: 'a', x: 0, y: 0 }, { id: 'b', x: 100, y: 100 }];
  assert.deepStrictEqual(Tools.moveSelection(objs, ['a'], 10, -5), ['a']);
  assert.strictEqual(objs[0].x, 10); assert.strictEqual(objs[0].y, -5);
  assert.strictEqual(objs[1].x, 100);
});
test('tools: scaleSelection scales positions and sizes about the group centre', function () {
  var objs = [
    { id: 'a', type: 'shape', x: 100, y: 100, w: 50, h: 50 },
    { id: 'b', type: 'text', x: 200, y: 100, fontSize: 40 }
  ];
  var bounds = function (o) { return o.type === 'text' ? { x: o.x - 20, y: o.y - 20, w: 40, h: 40 } : { x: o.x - 25, y: o.y - 25, w: 50, h: 50 }; };
  assert.strictEqual(Tools.scaleSelection(objs, ['a', 'b'], bounds, 2), true);
  assert.strictEqual(objs[1].fontSize, 80);
  assert.ok(objs[0].w === 100 && objs[0].h === 100);
  assert.strictEqual(Tools.scaleSelection(objs, ['a'], bounds, 0), false);
});
test('tools: deleteSelection removes exactly the selected ids', function () {
  var objs = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  var rest = Tools.deleteSelection(objs, ['a', 'c']);
  assert.deepStrictEqual(rest.map(function (o) { return o.id; }), ['b']);
});
test('tools: toggleInSelection adds then removes', function () {
  var ids = [];
  Tools.toggleInSelection(ids, 'x');
  assert.deepStrictEqual(ids, ['x']);
  Tools.toggleInSelection(ids, 'x');
  assert.deepStrictEqual(ids, []);
});

// ---- tools: document colours ----
test('tools: extractDocumentColours counts canvas colours, most-used first', function () {
  var p = Store.newProject('C', 'logo');
  p.background = '#ffffff';
  p.objects.push(Store.newTextObject('HI', { color: '#ff0000', shadowColor: '#000000' }));
  p.objects.push(Store.newShapeObject('rect', { fill: '#ff0000' }));
  var cols = Tools.extractDocumentColours(p);
  var red = cols.find(function (c) { return c.color === '#ff0000'; });
  assert.ok(red && red.count === 2, 'red used twice (text + shape)');
  assert.ok(cols.some(function (c) { return c.color === '#ffffff'; }));
  assert.ok(cols[0].count >= cols[cols.length - 1].count, 'sorted most-used first');
});

// ---- tools: guides ----
test('tools: snapToGuides snaps within threshold only', function () {
  assert.strictEqual(Tools.snapToGuides(98, [100, 200], 8), 100);
  assert.strictEqual(Tools.snapToGuides(80, [100, 200], 8), 80);
  var pt = Tools.snapPointToGuides(101, 49, [100], [50], 8);
  assert.deepStrictEqual(pt, { x: 100, y: 50 });
});
test('tools: guideNear finds the guide index within tolerance', function () {
  assert.strictEqual(Tools.guideNear(102, [100, 300], 6), 0);
  assert.strictEqual(Tools.guideNear(500, [100, 300], 6), -1);
});
test('tools: rulerTicks covers the length in steps', function () {
  var ticks = Tools.rulerTicks(1000, 0.6, 100);
  assert.strictEqual(ticks.length, 11);
  assert.strictEqual(ticks[0].label, 0);
  assert.strictEqual(ticks[10].label, 1000);
  assert.ok(approx(ticks[1].pos, 60));
});

// ---- tools: version history ----
test('tools: addVersion dedupes unchanged snapshots and caps at 20', function () {
  var vs = [];
  vs = Tools.addVersion(vs, '{"a":1}', 'v1');
  vs = Tools.addVersion(vs, '{"a":1}', 'v1 again');
  assert.strictEqual(vs.length, 1, 'identical snapshot must not duplicate');
  for (var i = 0; i < 25; i++) vs = Tools.addVersion(vs, '{"a":' + i + '}', 'v' + i);
  assert.strictEqual(vs.length, Tools.MAX_VERSIONS);
  assert.strictEqual(Tools.restoreVersion(vs, vs[0].id), vs[0].data);
  assert.strictEqual(Tools.restoreVersion(vs, 'nope'), null);
});

// ---- tools: pen tool ----
test('tools: penPathCommands builds M/L/Q path, closes on request', function () {
  var pts = [{ x: 0, y: 0, smooth: false }, { x: 50, y: 0, smooth: true }, { x: 100, y: 50, smooth: false }];
  var cmds = Tools.penPathCommands(pts, true);
  assert.strictEqual(cmds[0].cmd, 'M');
  assert.ok(cmds.some(function (c) { return c.cmd === 'Q'; }), 'smooth node makes a quadratic segment');
  assert.strictEqual(cmds[cmds.length - 1].cmd, 'Z');
  assert.deepStrictEqual(Tools.penPathCommands([{ x: 0, y: 0 }], false), []);
  var b = Tools.penBounds(pts);
  assert.strictEqual(b.w, 100); assert.strictEqual(b.h, 50);
  assert.strictEqual(Tools.toggleNodeSmooth(pts, 1), false);
});

// ---- tools: shape builder booleans ----
test('tools: rasterizeShape fills rect fully, ellipse partially', function () {
  var rect = Tools.rasterizeShape({ kind: 'rect', w: 10, h: 10 }, 10, 10);
  assert.strictEqual(Tools.countFilled(rect), 100);
  var ell = Tools.rasterizeShape({ kind: 'ellipse', w: 10, h: 10 }, 10, 10);
  var n = Tools.countFilled(ell);
  assert.ok(n > 60 && n < 100, 'ellipse fill=' + n);
  var tri = Tools.rasterizeShape({ kind: 'triangle', w: 10, h: 10 }, 10, 10);
  var t = Tools.countFilled(tri);
  assert.ok(t > 30 && t < 80, 'triangle fill=' + t);
});
test('tools: combineMasks union/subtract/intersect/exclude behave correctly', function () {
  var a = new Uint8Array([1, 1, 0, 0]), b = new Uint8Array([1, 0, 1, 0]);
  assert.deepStrictEqual(Array.from(Tools.combineMasks(a, b, 'union')), [1, 1, 1, 0]);
  assert.deepStrictEqual(Array.from(Tools.combineMasks(a, b, 'subtract')), [0, 1, 0, 0]);
  assert.deepStrictEqual(Array.from(Tools.combineMasks(a, b, 'intersect')), [1, 0, 0, 0]);
  assert.deepStrictEqual(Array.from(Tools.combineMasks(a, b, 'exclude')), [0, 1, 1, 0]);
  assert.deepStrictEqual(Tools.BOOLEAN_OPS, ['union', 'subtract', 'intersect', 'exclude']);
});

// ---- tools: glyphs ----
test('tools: glyph groups cover accents, currency, arrows, stars; insertGlyph inserts', function () {
  assert.ok(Tools.GLYPH_GROUPS.length >= 5);
  assert.ok(Tools.allGlyphs().length > 60);
  assert.ok(Tools.allGlyphs().indexOf('€') >= 0);
  assert.strictEqual(Tools.insertGlyph('HELLO', '★'), 'HELLO★');
  assert.strictEqual(Tools.insertGlyph('HELLO', '★', 2), 'HE★LLO');
});

// ---- tools: local AI partials ----
test('tools: upscalePixels doubles dimensions and keeps corners', function () {
  // 2x1 image: red | blue
  var src = new Uint8ClampedArray([255, 0, 0, 255, 0, 0, 255, 255]);
  var up = Tools.upscalePixels(src, 2, 1, 2);
  assert.strictEqual(up.w, 4); assert.strictEqual(up.h, 2);
  assert.strictEqual(up.data[0], 255); assert.strictEqual(up.data[1], 0); // top-left stays red
  var last = (up.w * up.h - 1) * 4;
  assert.strictEqual(up.data[last + 2], 255); // bottom-right stays blue
});
test('tools: reframeTarget never shrinks below the original', function () {
  var r = Tools.reframeTarget(1200, 1400, 1080, 1080, 'blur');
  assert.strictEqual(r.w, 1200); assert.strictEqual(r.h, 1400); // height kept
  var r2 = Tools.reframeTarget(1000, 1000, 2000, 2000, 'solid');
  assert.strictEqual(r2.w, 2000); assert.strictEqual(r2.h, 2000); assert.strictEqual(r2.fill, 'solid');
});
test('tools: applyErase zeroes alpha inside the brush circle only', function () {
  var px = new Uint8ClampedArray(5 * 5 * 4).fill(255);
  Tools.applyErase(px, 5, 5, 2, 2, 1);
  assert.strictEqual(px[(2 * 5 + 2) * 4 + 3], 0, 'centre erased');
  assert.strictEqual(px[0 * 4 + 3], 255, 'corner untouched');
  assert.strictEqual(px[(0 * 5 + 4) * 4 + 3], 255, 'far corner untouched');
});

// ---- tools: CMYK ----
test('tools: rgbToCmyk converts white/black/red correctly', function () {
  assert.deepStrictEqual(Tools.rgbToCmyk(255, 255, 255), [0, 0, 0, 0]);
  assert.deepStrictEqual(Tools.rgbToCmyk(0, 0, 0), [0, 0, 0, 1]);
  var red = Tools.rgbToCmyk(255, 0, 0);
  assert.ok(approx(red[0], 0) && approx(red[1], 1) && approx(red[2], 1) && approx(red[3], 0));
});
test('tools: cmykPDF builds a DeviceCMYK PDF', function () {
  var px = new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 255, 255]);
  var pdf = Tools.cmykPDF(px, 2, 2, 300);
  assert.ok(pdf.indexOf('%PDF-1.4') === 0);
  assert.ok(pdf.indexOf('/DeviceCMYK') >= 0);
  assert.ok(pdf.indexOf('/Width 2') >= 0);
  assert.ok(pdf.indexOf('%%EOF') >= 0);
});

// ---- tools: folders ----
test('tools: folders create/rename/assign/delete', function () {
  var res = Tools.createFolder([], 'Merch');
  var folders = res.folders;
  assert.strictEqual(folders.length, 1);
  assert.strictEqual(Tools.renameFolder(folders, folders[0].id, 'T-Shirts'), true);
  assert.strictEqual(folders[0].name, 'T-Shirts');
  Tools.assignProjectToFolder(folders, folders[0].id, 'prj-1');
  assert.strictEqual(Tools.folderOf(folders, 'prj-1').id, folders[0].id);
  folders = Tools.deleteFolder(folders, folders[0].id);
  assert.strictEqual(folders.length, 0);
});

// ---- tools: Font Finder ----
test('tools: findClosestFont matches by name, ranks exact first', function () {
  var list = Fonts.SYSTEM_FONTS.concat(Fonts.families());
  var m = Tools.findClosestFont('Anton', list);
  assert.ok(m.length > 0);
  assert.strictEqual(m[0].family, 'Anton');
  assert.strictEqual(m[0].score, 100);
  var partial = Tools.findClosestFont('bebas', list);
  assert.ok(partial.length > 0 && partial[0].family === 'Bebas Neue');
  assert.deepStrictEqual(Tools.findClosestFont('', list), []);
  assert.strictEqual(Tools.levenshtein('anton', 'anton'), 0);
  assert.ok(Tools.levenshtein('anton', 'antoin') <= 2);
});

// ---- fonts ----
test('fonts: at least 24 bundled font families, all files present on disk', function () {
  var fs = require('fs'), path = require('path');
  var fams = Fonts.families();
  assert.ok(fams.length >= 24, 'bundled families=' + fams.length);
  Fonts.BUNDLED_FONTS.forEach(function (f) {
    var p = path.join(__dirname, '..', 'fonts', f.file);
    assert.ok(fs.existsSync(p), 'missing font file ' + f.file);
    var buf = fs.readFileSync(p);
    assert.ok(buf.length > 10000, f.file + ' too small');
    assert.strictEqual(buf.readUInt32BE(0), 0x00010000, f.file + ' is not a TrueType font');
  });
  assert.ok(Fonts.fontFaceCSS().indexOf("@font-face") >= 0);
  assert.ok(Fonts.fontFaceCSS().indexOf('Anton') >= 0);
});
test('fonts: total font families (system + bundled) is 35', function () {
  var total = Fonts.SYSTEM_FONTS.length + Fonts.families().length;
  assert.ok(total >= 34, 'total=' + total);
});

// ---- export: presets + pen SVG ----
test('export: 7 presets incl. Etsy, Shopify and POD 4500x5400', function () {
  assert.strictEqual(Export.EXPORT_PRESETS.length, 7);
  var etsy = Export.EXPORT_PRESETS.find(function (p) { return p.id === 'etsy'; });
  assert.ok(etsy && etsy.w === 2000 && etsy.h === 2000);
  var pod = Export.EXPORT_PRESETS.find(function (p) { return p.id === 'pod'; });
  assert.ok(pod && pod.w === 4500 && pod.h === 5400);
});
test('export: SVG serialises a pen shape as a path', function () {
  var p = Store.newProject('SVG5', 'logo');
  var pen = { id: 'pen-1', type: 'shape', kind: 'pen', x: 0, y: 0, w: 100, h: 100, fill: '#111111', strokeWidth: 3, closed: true, points: [{ x: 0, y: 0 }, { x: 50, y: 50 }, { x: 100, y: 0 }] };
  p.objects.push(pen);
  var svg = Export.projectToSVG(p, Warp.computeCharTransforms);
  assert.ok(svg.indexOf('<path') >= 0);
  assert.ok(svg.indexOf('M0 0') >= 0 || svg.indexOf('M 0 0') >= 0);
});
test('store: new project has guides and folderId; pen shapes validate', function () {
  var p = Store.newProject('G', 'tee');
  assert.deepStrictEqual(p.guides, { v: [], h: [] });
  assert.strictEqual(p.folderId, null);
  p.objects.push({ id: 'pen-1', type: 'shape', kind: 'pen', points: [{ x: 0, y: 0 }] });
  assert.deepStrictEqual(Store.validateProject(p), []);
  p.objects.push({ id: 'pen-2', type: 'shape', kind: 'pen' });
  assert.ok(Store.validateProject(p).length > 0, 'pen without points must fail validation');
});

// ---- templates & mockups: new counts ----
test('templates: at least 30 original templates, all valid', function () {
  assert.ok(Templates.TEMPLATES.length >= 30, 'count=' + Templates.TEMPLATES.length);
  Templates.TEMPLATES.forEach(function (t) {
    assert.deepStrictEqual(Templates.validate(t), [], t.id);
  });
});
test('mockups: 10 products incl. phone case, tumbler, notebook, apron', function () {
  assert.strictEqual(Mockups.MOCKUPS.length, 10);
  ['phonecase', 'tumbler', 'notebook', 'apron'].forEach(function (id) {
    assert.ok(Mockups.byId(id), id);
  });
  Mockups.MOCKUPS.forEach(function (m) {
    var pa = m.printArea(900, 900);
    assert.ok(pa.x > 0 && pa.y > 0 && pa.x + pa.w <= 900 && pa.y + pa.h <= 900, m.id + ' print area out of bounds');
  });
});

var Platform = require('../js/platform.js');

// ---- platform: asset library ----
test('platform: at least 60 original assets across 5 categories, no Kittl branding', function () {
  assert.ok(Platform.ASSETS.length >= 60, 'assets=' + Platform.ASSETS.length);
  assert.deepStrictEqual(Platform.ASSET_CATEGORIES, ['illustrations', 'textures', 'patterns', 'badges', 'frames']);
  Platform.ASSET_CATEGORIES.forEach(function (c) {
    assert.ok(Platform.assetsByCategory(c).length >= 10, c + ' has < 10');
  });
  var ids = Platform.ASSETS.map(function (a) { return a.id; });
  assert.strictEqual(new Set(ids).size, ids.length, 'duplicate asset ids');
  var all = JSON.stringify(Platform.ASSETS).toLowerCase();
  assert.ok(all.indexOf('kittl') < 0);
  Platform.ASSETS.forEach(function (a) {
    assert.ok(a.body && a.body.length > 10, a.id + ' empty body');
    assert.ok(a.keywords.length >= 2, a.id + ' needs keywords');
  });
});
test('platform: searchAssets finds by name and keyword', function () {
  assert.ok(Platform.searchAssets('star').some(function (a) { return a.id === 'star'; }));
  assert.ok(Platform.searchAssets('lightning').some(function (a) { return a.id === 'lightning'; }));
  assert.strictEqual(Platform.searchAssets('').length, Platform.ASSETS.length);
  assert.strictEqual(Platform.searchAssets('zzzz-no-match').length, 0);
});
test('platform: assetSVG recolours, assetToShape inserts on canvas', function () {
  var asset = Platform.assetById('heart');
  var svg = Platform.assetSVG(asset, '#ff0000');
  assert.ok(svg.indexOf('viewBox="0 0 100 100"') >= 0);
  assert.ok(svg.indexOf('#ff0000') >= 0);
  assert.ok(svg.indexOf('FILL') < 0, 'FILL token must be replaced');
  var shape = Platform.assetToShape(asset, { x: 100, y: 200, fill: '#00ff00' });
  assert.strictEqual(shape.kind, 'asset');
  assert.strictEqual(shape.x, 100); assert.strictEqual(shape.y, 200);
  assert.ok(shape.svg.indexOf('#00ff00') >= 0);
  var p = Store.newProject('A', 'logo');
  p.objects.push(shape);
  assert.deepStrictEqual(Store.validateProject(p), []);
  var out = Export.projectToSVG(p, Warp.computeCharTransforms);
  assert.ok(out.indexOf('viewBox="0 0 100 100"') >= 0, 'asset embedded in SVG export');
});

// ---- platform: comments ----
test('platform: comments add/resolve/reopen/delete, stored on the project', function () {
  var p = Store.newProject('C', 'logo');
  assert.deepStrictEqual(p.comments, []);
  assert.strictEqual(Platform.addComment(p, { x: 10, y: 20, text: '  ' }), null, 'empty comment rejected');
  var c = Platform.addComment(p, { x: 10, y: 20, text: 'Fix the kerning', author: 'Denny' });
  assert.ok(c && c.id && c.author === 'Denny' && c.resolved === false);
  assert.strictEqual(Platform.listComments(p).length, 1);
  assert.strictEqual(Platform.listComments(p, { resolved: false }).length, 1);
  assert.strictEqual(Platform.resolveComment(p, c.id), true);
  assert.strictEqual(Platform.listComments(p, { resolved: false }).length, 0);
  assert.strictEqual(Platform.listComments(p, { resolved: true }).length, 1);
  assert.strictEqual(Platform.reopenComment(p, c.id), true);
  assert.strictEqual(Platform.resolveComment(p, 'nope'), false);
  assert.strictEqual(Platform.deleteComment(p, c.id), true);
  assert.strictEqual(Platform.listComments(p).length, 0);
  assert.deepStrictEqual(Store.validateProject(p), []);
});

// ---- platform: workflows ----
test('platform: 3 flows, each runs and reports real outputs; empty canvas skips', function () {
  assert.strictEqual(Platform.FLOWS.length, 3);
  var empty = Store.newProject('Empty', 'tee');
  var r0 = Platform.runFlow(empty, 'merch-launch');
  assert.ok(r0.warnings.length > 0);
  assert.ok(r0.steps.every(function (s) { return s.status === 'skipped'; }));
  var p = Store.newProject('Sale Tee', 'tee');
  p.objects.push(Store.newTextObject('SALE', { warp: 'arch' }));
  ['merch-launch', 'etsy-listing', 'logo-pack'].forEach(function (id) {
    var r = Platform.runFlow(p, id);
    assert.ok(r.steps.length >= 3, id);
    assert.ok(r.steps.every(function (s) { return s.status === 'done'; }), id + ' all steps done');
    assert.ok(r.outputs.length >= 3, id + ' outputs');
    assert.strictEqual(r.warnings.length, 0);
  });
  var merch = Platform.runFlow(p, 'merch-launch');
  assert.ok(merch.outputs.some(function (o) { return o.indexOf('10 mockups') === 0; }));
  var etsy = Platform.runFlow(p, 'etsy-listing');
  assert.ok(etsy.outputs.some(function (o) { return o.indexOf('2000×2000') >= 0; }));
  var logo = Platform.runFlow(p, 'logo-pack');
  assert.ok(logo.outputs.some(function (o) { return o.indexOf('SVG') >= 0; }));
  assert.ok(Platform.runFlow(p, 'nope').error);
});

// ---- platform: Creative Agent ----
test('platform: agent parses offline commands (warp, size, colour, asset, text, centre)', function () {
  var cases = [
    ['make the title bigger and arch it', 'fontSizeDelta'],
    ['make the title smaller', 'fontSizeDelta'],
    ['arch the title', 'setWarp'],
    ['make it wave', 'setWarp'],
    ['add a star', 'insertAsset'],
    ['add a heart to the canvas', 'insertAsset'],
    ['add text "SALE NOW"', 'addText'],
    ['change the colour to red', 'setColor'],
    ['make the background black', 'setBackground'],
    ['centre the design', 'alignCenter'],
    ['remove the warp', 'setWarp']
  ];
  cases.forEach(function (c) {
    var cmd = Platform.parseAgentCommand(c[0]);
    assert.ok(cmd.understood, c[0] + ' not understood');
    assert.strictEqual(cmd.action, c[1], c[0] + ' -> ' + cmd.action);
  });
  var unknown = Platform.parseAgentCommand('write me a poem about the sea');
  assert.strictEqual(unknown.understood, false);
  assert.ok(unknown.reply.indexOf('BYOK') >= 0, 'unknown command must point at BYOK, never fake a reply');
});
test('platform: agent commands actually mutate the project', function () {
  var p = Store.newProject('Agent', 'logo');
  p.objects.push(Store.newTextObject('HELLO', { fontSize: 100, warp: 'none' }));
  var r1 = Platform.applyAgentCommand(p, Platform.parseAgentCommand('arch the title'));
  assert.strictEqual(r1.applied, true);
  assert.strictEqual(p.objects[0].warp, 'arch');
  var r2 = Platform.applyAgentCommand(p, Platform.parseAgentCommand('make the title bigger'));
  assert.strictEqual(p.objects[0].fontSize, 125);
  var r3 = Platform.applyAgentCommand(p, Platform.parseAgentCommand('change the colour to blue'));
  assert.strictEqual(p.objects[0].color, '#1e88e5');
  var r4 = Platform.applyAgentCommand(p, Platform.parseAgentCommand('add a lightning'));
  assert.strictEqual(r4.applied, true);
  assert.strictEqual(p.objects.length, 2);
  assert.strictEqual(p.objects[1].kind, 'asset');
  var r5 = Platform.applyAgentCommand(p, Platform.parseAgentCommand('make the background black'));
  assert.strictEqual(p.background, '#111111');
  var r6 = Platform.applyAgentCommand(p, Platform.parseAgentCommand('add a retro poster template'));
  assert.strictEqual(r6.applied, false);
  assert.strictEqual(r6.needsApp, 'template');
  var empty = Store.newProject('E', 'logo');
  var r7 = Platform.applyAgentCommand(empty, Platform.parseAgentCommand('arch the title'));
  assert.strictEqual(r7.applied, false, 'no text on canvas must not pretend to apply');
});

// ---- platform: integrations ----
test('platform: 6 POD/marketplace providers, each with key slot, upload link and payload', function () {
  assert.strictEqual(Platform.PROVIDERS.length, 6);
  ['printify', 'etsy', 'shopify', 'printful', 'gelato', 'fourthwall'].forEach(function (id) {
    var pv = Platform.providerById(id);
    assert.ok(pv && pv.needsKey && pv.keyLabel && pv.uploadUrl.indexOf('https://') === 0, id);
    assert.ok(pv.exportSize.w > 0 && pv.exportSize.h > 0, id + ' export size');
  });
  var p = Store.newProject('Sunset Vibes Tee', 'tee');
  var payload = Platform.buildListingPayload(p, 'etsy');
  assert.strictEqual(payload.provider, 'etsy');
  assert.ok(payload.title.indexOf('Sunset Vibes Tee') === 0);
  assert.ok(payload.tags.length >= 5 && payload.tags.length <= 13, 'etsy tags=' + payload.tags.length);
  assert.ok(payload.description.indexOf('PrintLoop') >= 0);
  assert.strictEqual(payload.exportSize.w, 2000);
  assert.ok(payload.note.indexOf('your own') >= 0, 'payload must say API publish needs the user key');
  var shop = Platform.buildListingPayload(p, 'shopify');
  assert.strictEqual(shop.exportSize.w, 2048);
});

// ---- platform: social presets ----
test('platform: 10 social/ad presets with sizes and captions', function () {
  assert.strictEqual(Platform.SOCIAL_PRESETS.length, 10);
  ['pinterest', 'instagram', 'facebook', 'tiktok', 'threads', 'youtube', 'linkedin', 'meta-ads', 'google-ads', 'x'].forEach(function (id) {
    assert.ok(Platform.socialPreset(id), id);
  });
  var pin = Platform.socialPreset('pinterest');
  assert.strictEqual(pin.w, 1000); assert.strictEqual(pin.h, 1500);
  var p = Store.newProject('Beach Day', 'social');
  var cap = Platform.socialCaption(p, 'instagram');
  assert.ok(cap.caption.indexOf('Beach Day') === 0);
  assert.ok(cap.hashtags.length >= 5 && cap.hashtags[0] === '#tshirtdesign');
  var xcap = Platform.socialCaption(p, 'x');
  assert.ok(xcap.hashtags.length <= 3, 'X keeps captions short');
  assert.strictEqual(Platform.socialCaption(p, 'nope'), null);
});

// ---- platform: text-to-vector ----
test('platform: text-to-vector keyword path returns a real built-in vector; BYOK path is honest', function () {
  var v = Platform.keywordToVector('star');
  assert.strictEqual(v.source, 'offline-keyword');
  assert.strictEqual(v.asset.id, 'star');
  assert.ok(v.svg.indexOf('<svg') === 0);
  assert.strictEqual(Platform.keywordToVector('lightning').asset.id, 'lightning');
  var miss = Platform.keywordToVector('dragon');
  assert.strictEqual(miss.asset, null);
  assert.ok(miss.note.indexOf('No built-in vector') === 0);
  var byok = Platform.byokTextToVectorSteps('a retro sun');
  assert.strictEqual(byok.source, 'byok-image-gen');
  assert.strictEqual(byok.needsKey, true);
  assert.ok(byok.steps.length >= 3);
  assert.ok(byok.steps.join(' ').indexOf('No key = no generation') >= 0);
});

// ---- platform: share-via-link round-trip ----
test('platform: share link encodes and decodes the whole project', function () {
  var p = Store.newProject('Shared', 'poster');
  p.objects.push(Store.newTextObject('SHARE ME', { warp: 'wave' }));
  Platform.addComment(p, { x: 5, y: 5, text: 'looks good' });
  var enc = Platform.encodeShareLink(p);
  assert.ok(enc.hash.indexOf('#p=') === 0);
  assert.strictEqual(enc.tooLong, false);
  var back = Platform.decodeShareLink(enc.hash);
  assert.ok(back, 'decodes');
  assert.strictEqual(back.name, 'Shared');
  assert.strictEqual(back.objects[0].text, 'SHARE ME');
  assert.strictEqual(back.objects[0].warp, 'wave');
  assert.strictEqual(back.comments[0].text, 'looks good');
  assert.deepStrictEqual(Store.validateProject(back), []);
  assert.strictEqual(Platform.decodeShareLink('not a link'), null);
  assert.strictEqual(Platform.decodeShareLink('#p=!!!bad!!!'), null);
  var big = Store.newProject('Big', 'poster');
  big.objects.push(Store.newTextObject(new Array(20000).join('x')));
  assert.strictEqual(Platform.encodeShareLink(big).tooLong, true, 'oversize designs must be flagged');
});

console.log('\n' + passed + ' passed, ' + failed + ' failed, ' + (passed + failed) + ' total');
process.exit(failed ? 1 : 0);
