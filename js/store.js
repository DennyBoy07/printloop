/* PrintLoop — project model + local persistence (UMD, no DOM). */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.PrintLoopStore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var ARTBOARDS = [
    { id: 'tee', label: 'T-Shirt Print', w: 1200, h: 1400 },
    { id: 'poster', label: 'Poster A3', w: 1240, h: 1754 },
    { id: 'logo', label: 'Logo (square)', w: 1000, h: 1000 },
    { id: 'social', label: 'Social Post', w: 1080, h: 1080 },
    { id: 'story', label: 'Story / Reel', w: 1080, h: 1920 },
    { id: 'mug', label: 'Mug Wrap', w: 1200, h: 400 },
    { id: 'sticker', label: 'Sticker', w: 800, h: 800 },
    { id: 'label', label: 'Label / Packaging', w: 1400, h: 900 }
  ];

  var uidCounter = 0;
  function uid(prefix) {
    uidCounter += 1;
    return (prefix || 'obj') + '-' + Date.now().toString(36) + '-' + uidCounter;
  }

  function newTextObject(text, opts) {
    opts = opts || {};
    return {
      id: uid('txt'), type: 'text', text: text || 'Your text',
      x: opts.x || 0, y: opts.y || 0, rotation: 0,
      fontFamily: opts.fontFamily || 'Arial Black, sans-serif',
      fontSize: opts.fontSize || 96, fontWeight: opts.fontWeight || 900,
      color: opts.color || '#111111', align: 'center',
      letterSpacing: opts.letterSpacing || 0, lineHeight: opts.lineHeight || 1.1,
      warp: opts.warp || 'none', warpIntensity: typeof opts.warpIntensity === 'number' ? opts.warpIntensity : 0.5,
      warpCurve: opts.warpCurve || { x: 0, y: -0.5 },
      outline: opts.outline || 0, outlineColor: opts.outlineColor || '#ffffff',
      shadow: opts.shadow || 'none', shadowColor: opts.shadowColor || '#000000',
      shadowBlur: opts.shadowBlur || 8, shadowDx: opts.shadowDx || 6, shadowDy: opts.shadowDy || 6,
      decoration: opts.decoration || 'none', decorationColor: opts.decorationColor || '#ffcf3f',
      opacity: 1, locked: false, hidden: false
    };
  }

  function newShapeObject(kind, opts) {
    opts = opts || {};
    return {
      id: uid('shp'), type: 'shape', kind: kind || 'rect',
      x: opts.x || 0, y: opts.y || 0, w: opts.w || 200, h: opts.h || 200,
      rotation: 0, fill: opts.fill || '#ffcf3f', stroke: opts.stroke || 'none',
      strokeWidth: opts.strokeWidth || 0, opacity: 1, locked: false, hidden: false,
      points: opts.points || null
    };
  }

  function newImageObject(src, opts) {
    opts = opts || {};
    return {
      id: uid('img'), type: 'image', src: src,
      x: opts.x || 0, y: opts.y || 0, w: opts.w || 400, h: opts.h || 400,
      rotation: 0, opacity: 1, locked: false, hidden: false
    };
  }

  function newProject(name, artboardId) {
    var ab = ARTBOARDS.find(function (a) { return a.id === artboardId; }) || ARTBOARDS[0];
    return {
      id: uid('prj'), name: name || 'Untitled design',
      artboard: ab.id, width: ab.w, height: ab.h,
      background: '#ffffff', objects: [], folderId: null, comments: [],
      guides: { v: [], h: [] },
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
    };
  }

  function cloneProject(p) { return JSON.parse(JSON.stringify(p)); }

  function moveLayer(objects, id, dir) {
    // dir: +1 up (towards front), -1 down. Objects render in array order.
    var idx = objects.findIndex(function (o) { return o.id === id; });
    if (idx < 0) return false;
    var ni = idx + dir;
    if (ni < 0 || ni >= objects.length) return false;
    var tmp = objects[idx]; objects[idx] = objects[ni]; objects[ni] = tmp;
    return true;
  }

  function validateProject(p) {
    var errors = [];
    if (!p || typeof p !== 'object') return ['project is not an object'];
    if (!p.id) errors.push('missing id');
    if (!p.width || !p.height) errors.push('missing artboard size');
    if (!Array.isArray(p.objects)) errors.push('objects is not an array');
    else p.objects.forEach(function (o, i) {
      if (!o.id) errors.push('object ' + i + ' missing id');
      if (['text', 'shape', 'image', 'path'].indexOf(o.type) < 0) errors.push('object ' + i + ' bad type ' + o.type);
      if (o.type === 'text' && typeof o.text !== 'string') errors.push('object ' + i + ' text not a string');
      if (o.type === 'shape' && o.kind === 'pen' && !Array.isArray(o.points)) errors.push('object ' + i + ' pen shape has no points');
      if (o.type === 'shape' && o.kind === 'asset' && typeof o.svg !== 'string') errors.push('object ' + i + ' asset shape has no svg');
    });
    if (p.comments !== undefined) {
      if (!Array.isArray(p.comments)) errors.push('comments is not an array');
      else p.comments.forEach(function (c, i) {
        if (!c.id || typeof c.text !== 'string' || !c.text.trim()) errors.push('comment ' + i + ' is invalid');
      });
    }
    return errors;
  }

  // ---- folders (projects & folders workspace) ----
  var FOLDERS_KEY = 'printloop.folders.v1';
  function loadFolders() {
    try {
      var raw = storageAvailable() ? localStorage.getItem(FOLDERS_KEY) : memStore[FOLDERS_KEY];
      return raw ? JSON.parse(raw) : [];
    } catch (e) { return []; }
  }
  function saveFolders(list) {
    var raw = JSON.stringify(list);
    if (storageAvailable()) localStorage.setItem(FOLDERS_KEY, raw); else memStore[FOLDERS_KEY] = raw;
    return true;
  }

  // ---- persistence (localStorage when available, in-memory fallback) ----
  var memStore = {};
  function storageAvailable() {
    try {
      if (typeof localStorage === 'undefined') return false;
      localStorage.setItem('__pl_test__', '1');
      localStorage.removeItem('__pl_test__');
      return true;
    } catch (e) { return false; }
  }
  var KEY = 'printloop.projects.v1';
  function loadAll() {
    try {
      var raw = storageAvailable() ? localStorage.getItem(KEY) : memStore[KEY];
      return raw ? JSON.parse(raw) : [];
    } catch (e) { return []; }
  }
  function saveAll(list) {
    var raw = JSON.stringify(list);
    if (storageAvailable()) localStorage.setItem(KEY, raw); else memStore[KEY] = raw;
    return true;
  }
  function saveProject(p) {
    p.updatedAt = new Date().toISOString();
    var list = loadAll();
    var idx = list.findIndex(function (x) { return x.id === p.id; });
    if (idx >= 0) list[idx] = p; else list.push(p);
    saveAll(list);
    return list.length;
  }
  function deleteProject(id) {
    var list = loadAll().filter(function (x) { return x.id !== id; });
    saveAll(list);
    return list.length;
  }

  return {
    ARTBOARDS: ARTBOARDS, uid: uid,
    newTextObject: newTextObject, newShapeObject: newShapeObject,
    newImageObject: newImageObject, newProject: newProject,
    cloneProject: cloneProject, moveLayer: moveLayer,
    validateProject: validateProject,
    loadAll: loadAll, saveAll: saveAll, saveProject: saveProject,
    deleteProject: deleteProject, storageAvailable: storageAvailable,
    loadFolders: loadFolders, saveFolders: saveFolders
  };
});
