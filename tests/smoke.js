/* PrintLoop headless smoke test — stubs DOM/canvas, loads js/app.js in Node.
   Verifies the app initialises without errors, a project exists, and render()
   runs clean. Run: node tests/smoke.js */
'use strict';
var fs = require('fs');
var assert = require('assert');

// ---- stubs ----
function makeCtx() {
  return new Proxy({}, {
    get: function (t, k) {
      if (k === 'measureText') return function (s) { return { width: (s || '').length * 10 }; };
      if (k === 'getImageData') return function () { return { data: new Uint8ClampedArray(4) }; };
      if (typeof k === 'string') return function () { return undefined; };
      return undefined;
    },
    set: function () { return true; }
  });
}
function makeEl(tag) {
  var el = {
    tagName: (tag || 'div').toUpperCase(),
    children: [], style: {}, dataset: {},
    value: '', textContent: '', innerHTML: '', hidden: false,
    width: 900, height: 900,
    addEventListener: function () {},
    appendChild: function (c) { this.children.push(c); return c; },
    setAttribute: function () {},
    getContext: function () { return makeCtx(); },
    getBoundingClientRect: function () { return { left: 0, top: 0, width: 900, height: 900 }; },
    click: function () {},
    querySelectorAll: function () { return []; },
    querySelector: function () { return makeEl('div'); },
    classList: { add: function () {}, remove: function () {}, toggle: function () {} },
    toDataURL: function () { return 'data:image/png;base64,AAAA'; }
  };
  return el;
}
var elements = {};
global.document = {
  head: makeEl('head'),
  getElementById: function (id) {
    if (!elements[id]) elements[id] = makeEl(id === 'editor' ? 'canvas' : 'div');
    return elements[id];
  },
  createElement: function (tag) { return makeEl(tag); },
  querySelectorAll: function () { return []; },
  querySelector: function () { return makeEl('div'); },
  addEventListener: function () {}
};
global.window = { addEventListener: function () {}, PrintLoop: null };
var lsData = {};
global.localStorage = {
  getItem: function (k) { return lsData[k] === undefined ? null : lsData[k]; },
  setItem: function (k, v) { lsData[k] = String(v); },
  removeItem: function (k) { delete lsData[k]; }
};
global.Image = function () { this.complete = false; this.naturalWidth = 0; };
global.prompt = function () { return null; };
global.confirm = function () { return true; };
global.alert = function () {};
global.FileReader = function () {};
global.Blob = function () {};
global.URL = { createObjectURL: function () { return 'blob:x'; }, revokeObjectURL: function () {} };
global.fetch = function () { return Promise.reject(new Error('offline')); };
global.FormData = function () { this.append = function () {}; };
try { Object.defineProperty(global, 'navigator', { value: {}, configurable: true }); } catch (e) {}

// ---- load dependency modules into globals (as <script> tags do in the browser) ----
global.PrintLoopWarp = require('../js/warp.js');
global.PrintLoopStore = require('../js/store.js');
global.PrintLoopExport = require('../js/export.js');
global.PrintLoopTemplates = require('../js/templates.js');
global.PrintLoopMockups = require('../js/mockups.js');
global.PrintLoopTools = require('../js/tools.js');
global.PrintLoopFonts = require('../js/fonts.js');
global.PrintLoopPlatform = require('../js/platform.js');

// ---- load the real app source (strip nothing; it is an IIFE) ----
var src = fs.readFileSync(__dirname + '/../js/app.js', 'utf8');
var errors = [];
try {
  eval(src);
} catch (e) {
  errors.push('app.js threw on load: ' + e.stack);
}

// ---- checks ----
var PL = global.window.PrintLoop;
try {
  assert.ok(PL, 'window.PrintLoop should be exposed');
  assert.strictEqual(PL.version, '1.0.0');
  var p = PL.getProject();
  assert.ok(p && p.id, 'a project exists after init');
  assert.strictEqual(p.artboard, 'tee');
  assert.ok(Array.isArray(p.objects));
  PL.render(); // must not throw
  console.log('SMOKE OK — app initialised, project "' + p.name + '" (' + p.width + 'x' + p.height + '), render() clean');
} catch (e) {
  errors.push('smoke assertion failed: ' + e.message);
}

// every module loads without error
['warp.js', 'store.js', 'export.js', 'templates.js', 'mockups.js', 'tools.js', 'fonts.js', 'platform.js'].forEach(function (f) {
  try { require('../js/' + f); console.log('MODULE OK  ' + f); }
  catch (e) { errors.push('module ' + f + ' failed to load: ' + e.message); }
});

if (errors.length) { console.error('\nSMOKE FAILED:\n' + errors.join('\n')); process.exit(1); }
console.log('SMOKE PASSED');
