/* PrintLoop — browser design studio (vanilla JS, no build step). */
(function () {
  'use strict';
  var W = PrintLoopWarp, S = PrintLoopStore, E = PrintLoopExport;
  var T = PrintLoopTemplates, M = PrintLoopMockups;
  var Tools = PrintLoopTools, Fonts = PrintLoopFonts, P = PrintLoopPlatform;

  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('editor'), ctx = canvas.getContext('2d');

  var projects = S.loadAll();
  var folders = S.loadFolders();
  var project = null;
  var selectedId = null;
  var selectedIds = []; // multi-select: array of object ids (selectedId = first)
  var tool = 'select';
  var zoom = 0.6;
  var undoStack = [], redoStack = [];
  var drag = null; // {mode, startX, startY, orig, handle}
  var drawPath = null;
  var penPath = null; // in-progress pen shape
  var eraseCanvas = null, eraseCtx = null, eraseObj = null;
  var imageCache = {};
  var assetCache = {}; // asset object id -> Image (with _svg to spot recolouring)
  var mockupCanvas = null;
  var versions = []; // version history for the current project
  var guideDrag = null; // {axis, index} while dragging a guide

  function setSelection(ids) {
    selectedIds = (ids || []).filter(function (id) { return !!getObj(id); });
    selectedId = selectedIds.length ? selectedIds[0] : null;
  }
  function selectedObjs() { return selectedIds.map(getObj).filter(Boolean); }

  // ---------- project handling ----------
  function setProject(p, pushHistory) {
    project = p;
    setSelection([]);
    undoStack = []; redoStack = [];
    loadVersions();
    syncProjectUI();
    render();
  }
  function ensureProject() {
    if (!projects.length) {
      var p = S.newProject('My first design', 'tee');
      projects.push(p); S.saveProject(p);
    }
    return projects[0];
  }
  function saveNow() {
    if (!project) return;
    S.saveProject(project);
    $('saveState').textContent = 'Saved ✓ ' + new Date().toLocaleTimeString();
    snapshotVersion('Autosave');
  }
  // ---- version history (auto-snapshot on save, deduped, capped at 20) ----
  function versionKey() { return 'printloop.versions.' + (project ? project.id : 'none'); }
  function loadVersions() {
    try { versions = JSON.parse(localStorage.getItem(versionKey()) || '[]'); } catch (e) { versions = []; }
    renderVersionList();
  }
  function snapshotVersion(label) {
    if (!project) return;
    var data = JSON.stringify(project);
    var next = Tools.addVersion(versions, data, label || 'Snapshot');
    if (next.length !== versions.length) {
      versions = next;
      try { localStorage.setItem(versionKey(), JSON.stringify(versions)); } catch (e) { /* storage full */ }
      renderVersionList();
    }
  }
  function renderVersionList() {
    var list = $('versionList'); if (!list) return;
    list.innerHTML = '';
    if (!versions.length) { list.innerHTML = '<p class="note">No versions yet — one is saved automatically each time the project saves.</p>'; return; }
    versions.slice().reverse().forEach(function (v) {
      var row = document.createElement('div');
      row.className = 'layer-row';
      var d = new Date(v.at);
      row.innerHTML = '<span class="lname">' + v.label + ' · ' + d.toLocaleString() + '</span>';
      var b = document.createElement('button'); b.textContent = 'Restore';
      b.addEventListener('click', function () {
        if (!confirm('Restore this version? Current state will be kept as a new version first.')) return;
        snapshotVersion('Before restore');
        var data = Tools.restoreVersion(versions, v.id);
        if (!data) return;
        snapshot();
        project = JSON.parse(data);
        setSelection([]);
        syncProjectUI(); render(); saveSoon();
        $('statusText').textContent = 'Version restored: ' + v.label;
      });
      row.appendChild(b);
      list.appendChild(row);
    });
  }
  var saveTimer = null;
  function saveSoon() { $('saveState').textContent = 'Saving…'; clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 400); }
  function snapshot() { undoStack.push(JSON.stringify(project)); if (undoStack.length > 60) undoStack.shift(); redoStack = []; }
  function undo() {
    if (!undoStack.length) return;
    redoStack.push(JSON.stringify(project));
    project = JSON.parse(undoStack.pop());
    selectedId = null; syncProjectUI(); render(); saveSoon();
  }
  function redo() {
    if (!redoStack.length) return;
    undoStack.push(JSON.stringify(project));
    project = JSON.parse(redoStack.pop());
    selectedId = null; syncProjectUI(); render(); saveSoon();
  }

  function syncProjectUI() {
    var sel = $('projectSelect');
    sel.innerHTML = '';
    var folderFilter = $('folderSelect') ? $('folderSelect').value : '';
    projects.filter(function (p) { return !folderFilter || p.folderId === folderFilter; }).forEach(function (p) {
      var o = document.createElement('option'); o.value = p.id; o.textContent = p.name; sel.appendChild(o);
    });
    sel.value = project.id;
    var ab = $('artboardSelect');
    ab.innerHTML = '';
    S.ARTBOARDS.forEach(function (a) {
      var o = document.createElement('option'); o.value = a.id; o.textContent = a.label + ' (' + a.w + '×' + a.h + ')'; ab.appendChild(o);
    });
    if (!S.ARTBOARDS.some(function (a) { return a.id === project.artboard; })) {
      var oc = document.createElement('option'); oc.value = project.artboard;
      oc.textContent = 'Custom (' + project.width + '×' + project.height + ')'; ab.appendChild(oc);
    }
    ab.value = project.artboard;
    $('bgColor').value = project.background || '#ffffff';
    renderLayers(); renderTemplateGrid(); renderMockupSelect(); renderFolderSelect(); renderDocColours(); renderGlyphPanel();
    updateStatus();
  }
  function renderFolderSelect() {
    var sel = $('folderSelect'); if (!sel) return;
    var cur = sel.value;
    sel.innerHTML = '';
    var all = document.createElement('option'); all.value = ''; all.textContent = 'All projects'; sel.appendChild(all);
    folders.forEach(function (f) {
      var o = document.createElement('option'); o.value = f.id; o.textContent = '📁 ' + f.name; sel.appendChild(o);
    });
    sel.value = cur || '';
    var mf = $('moveToFolder');
    if (mf) {
      mf.innerHTML = '';
      var none = document.createElement('option'); none.value = ''; none.textContent = 'Move to folder…'; mf.appendChild(none);
      folders.forEach(function (f) {
        var o2 = document.createElement('option'); o2.value = f.id; o2.textContent = '📁 ' + f.name; mf.appendChild(o2);
      });
      mf.value = project.folderId || '';
    }
  }

  // ---------- geometry ----------
  function measureWidths(text, font) {
    ctx.save(); ctx.font = font; var ws = [];
    for (var i = 0; i < text.length; i++) ws.push(ctx.measureText(text[i]).width);
    ctx.restore(); return ws;
  }
  function objFont(o) { return (o.fontWeight || 400) + ' ' + o.fontSize + 'px ' + o.fontFamily; }
  function textBounds(o) {
    var lines = String(o.text).split('\n');
    var lh = o.fontSize * (o.lineHeight || 1.1);
    var minX = Infinity, maxX = -Infinity;
    var totalH = lh * lines.length;
    lines.forEach(function (line) {
      var widths = measureWidths(line, objFont(o));
      var b = W.warpBounds(line, o.warp || 'none', { fontSize: o.fontSize, intensity: o.warpIntensity, widths: widths, curve: o.warpCurve });
      minX = Math.min(minX, b.x); maxX = Math.max(maxX, b.x + b.w);
    });
    var ls = (o.letterSpacing || 0);
    return { x: o.x + minX - ls, y: o.y - totalH / 2, w: (maxX - minX) + Math.abs(ls) * (String(o.text).length - 1), h: totalH };
  }
  function objBounds(o) {
    if (o.type === 'text') return textBounds(o);
    if (o.type === 'shape' && (o.kind === 'path' || o.kind === 'pen') && o.points) {
      var xs = o.points.map(function (p) { return p.x; }), ys = o.points.map(function (p) { return p.y; });
      var minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs);
      var minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
      return { x: o.x + minX, y: o.y + minY, w: maxX - minX, h: maxY - minY };
    }
    return { x: o.x - o.w / 2, y: o.y - o.h / 2, w: o.w, h: o.h };
  }
  function getObj(id) { return (project.objects || []).find(function (o) { return o.id === id; }) || null; }
  function selectedObj() { return selectedId ? getObj(selectedId) : null; }

  // ---------- rendering ----------
  function drawObject(c, o, forExport) {
    if (o.hidden) return;
    c.save();
    c.globalAlpha = typeof o.opacity === 'number' ? o.opacity : 1;
    if (o.type === 'text') drawText(c, o);
    else if (o.type === 'shape') drawShape(c, o);
    else if (o.type === 'image') drawImageObj(c, o);
    c.restore();
  }
  function drawText(c, o) {
    var lines = String(o.text).split('\n');
    var lh = o.fontSize * (o.lineHeight || 1.1);
    c.font = objFont(o);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    var shadowLayers = W.shadowLayers(o.shadow, o.shadowColor, o.shadowBlur, o.shadowDx, o.shadowDy);
    lines.forEach(function (line, li) {
      var lineY = o.y + (li - (lines.length - 1) / 2) * lh;
      var widths = measureWidths(line, objFont(o));
      var chars = W.computeCharTransforms(line, o.warp || 'none', {
        fontSize: o.fontSize, intensity: o.warpIntensity, widths: widths, curve: o.warpCurve
      });
      var ls = o.letterSpacing || 0;
      function paintChar(ch, idx, fill, strokeW, strokeC) {
        c.save();
        c.translate(o.x + ch.x + (ls * (idx - (chars.length - 1) / 2)), lineY + ch.y);
        c.rotate(ch.rot); c.scale(ch.sx, ch.sy);
        if (strokeW) { c.strokeStyle = strokeC; c.lineWidth = strokeW; c.lineJoin = 'round'; c.strokeText(ch.ch, 0, 0); }
        if (fill) { c.fillStyle = fill; c.fillText(ch.ch, 0, 0); }
        c.restore();
      }
      shadowLayers.forEach(function (sl) {
        chars.forEach(function (ch) {
          c.save();
          c.translate(o.x + ch.x + sl.dx, lineY + ch.y + sl.dy);
          c.rotate(ch.rot); c.scale(ch.sx, ch.sy);
          c.fillStyle = sl.color;
          if (sl.blur) { c.shadowColor = sl.color; c.shadowBlur = sl.blur; }
          c.fillText(ch.ch, 0, 0);
          c.restore();
        });
      });
      chars.forEach(function (ch, idx) { paintChar(ch, idx, null, o.outline || 0, o.outlineColor); });
      chars.forEach(function (ch, idx) { paintChar(ch, idx, o.color, 0, null); });
    });
    // decoration: underline / strikethrough / colour cut
    if (o.decoration && o.decoration !== 'none') {
      var b = textBounds(o);
      c.strokeStyle = o.decorationColor || '#ffcf3f'; c.lineWidth = Math.max(3, o.fontSize * 0.08);
      c.beginPath();
      if (o.decoration === 'underline') { c.moveTo(b.x, b.y + b.h); c.lineTo(b.x + b.w, b.y + b.h); }
      else if (o.decoration === 'strikethrough') { c.moveTo(b.x, b.y + b.h / 2); c.lineTo(b.x + b.w, b.y + b.h / 2); }
      else if (o.decoration === 'cut') {
        c.fillStyle = o.decorationColor || '#ffcf3f';
        c.fillRect(b.x, b.y, b.w, b.h / 2);
      }
      c.stroke();
    }
  }
  function drawShape(c, o) {
    c.save();
    c.translate(o.x, o.y); c.rotate((o.rotation || 0) * Math.PI / 180);
    c.fillStyle = o.fill || '#000';
    if (o.stroke && o.stroke !== 'none') { c.strokeStyle = o.stroke; c.lineWidth = o.strokeWidth || 2; }
    if (o.kind === 'rect') { c.beginPath(); c.rect(-o.w / 2, -o.h / 2, o.w, o.h); c.fill(); if (o.stroke !== 'none') c.stroke(); }
    else if (o.kind === 'ellipse') { c.beginPath(); c.ellipse(0, 0, o.w / 2, o.h / 2, 0, 0, Math.PI * 2); c.fill(); if (o.stroke !== 'none') c.stroke(); }
    else if (o.kind === 'triangle') { c.beginPath(); c.moveTo(0, -o.h / 2); c.lineTo(o.w / 2, o.h / 2); c.lineTo(-o.w / 2, o.h / 2); c.closePath(); c.fill(); if (o.stroke !== 'none') c.stroke(); }
    else if (o.kind === 'star' || o.kind === 'badge') {
      var pts = E.starPoints(o.w / 2, o.kind === 'badge' ? 12 : 5).split(' ').map(function (s) { var p = s.split(','); return [+p[0], +p[1]]; });
      c.beginPath(); pts.forEach(function (p, i) { i === 0 ? c.moveTo(p[0], p[1]) : c.lineTo(p[0], p[1]); }); c.closePath(); c.fill(); if (o.stroke !== 'none') c.stroke();
    } else if (o.kind === 'path' && o.points) {
      c.beginPath(); o.points.forEach(function (p, i) { i === 0 ? c.moveTo(p.x, p.y) : c.lineTo(p.x, p.y); });
      c.strokeStyle = o.fill; c.lineWidth = o.strokeWidth || 4; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
    } else if (o.kind === 'pen' && o.points) {
      var cmds = Tools.penPathCommands(o.points, !!o.closed);
      c.beginPath();
      cmds.forEach(function (cmd) {
        if (cmd.cmd === 'M') c.moveTo(cmd.x, cmd.y);
        else if (cmd.cmd === 'L') c.lineTo(cmd.x, cmd.y);
        else if (cmd.cmd === 'Q') c.quadraticCurveTo(cmd.cx, cmd.cy, cmd.x, cmd.y);
        else if (cmd.cmd === 'Z') c.closePath();
      });
      if (o.closed) { c.fillStyle = o.fill; c.fill(); }
      c.strokeStyle = o.stroke && o.stroke !== 'none' ? o.stroke : o.fill;
      c.lineWidth = o.strokeWidth || 3; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
    } else if (o.kind === 'asset' && o.svg) {
      // stock asset: its SVG rendered through an Image (recreated on recolour)
      var aimg = assetCache[o.id];
      if (!aimg || aimg._svg !== o.svg) {
        aimg = new Image(); aimg._svg = o.svg;
        aimg.onload = function () { render(); };
        aimg.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(o.svg);
        assetCache[o.id] = aimg;
      }
      if (aimg.complete && aimg.naturalWidth) c.drawImage(aimg, -o.w / 2, -o.h / 2, o.w, o.h);
    }
    c.restore();
  }
  function drawImageObj(c, o) {
    var img = imageCache[o.id];
    if (!img) {
      img = new Image(); img.onload = function () { render(); };
      img.src = o.src; imageCache[o.id] = img;
    }
    if (img.complete && img.naturalWidth) {
      c.save(); c.translate(o.x, o.y); c.rotate((o.rotation || 0) * Math.PI / 180);
      c.drawImage(img, -o.w / 2, -o.h / 2, o.w, o.h); c.restore();
    }
  }
  function renderDesignToCanvas(c, w, h, bgOverride) {
    c.save();
    c.fillStyle = bgOverride !== undefined ? bgOverride : (project.background || '#ffffff');
    c.fillRect(0, 0, w, h);
    (project.objects || []).forEach(function (o) { drawObject(c, o, true); });
    c.restore();
  }
  function render() {
    if (!project) return;
    var cw = Math.round(project.width * zoom), ch = Math.round(project.height * zoom);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    ctx.setTransform(zoom, 0, 0, zoom, 0, 0);
    ctx.clearRect(0, 0, project.width, project.height);
    renderDesignToCanvas(ctx, project.width, project.height);
    // guides (rulers)
    var guides = project.guides || { v: [], h: [] };
    if (guides.v.length || guides.h.length) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,90,90,0.8)'; ctx.lineWidth = 1 / zoom; ctx.setLineDash([8 / zoom, 4 / zoom]);
      guides.v.forEach(function (x) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, project.height); ctx.stroke(); });
      guides.h.forEach(function (y) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(project.width, y); ctx.stroke(); });
      ctx.restore();
    }
    // selection handles — single object, or the group box for multi-select
    var sels = selectedObjs();
    if (sels.length === 1) {
      var sel = sels[0];
      var b = objBounds(sel);
      ctx.save();
      ctx.strokeStyle = '#6c4cf1'; ctx.lineWidth = 2 / zoom; ctx.setLineDash([6 / zoom, 4 / zoom]);
      ctx.strokeRect(b.x - 6, b.y - 6, b.w + 12, b.h + 12);
      ctx.setLineDash([]);
      ctx.fillStyle = '#6c4cf1';
      [[b.x - 6, b.y - 6], [b.x + b.w + 6, b.y - 6], [b.x - 6, b.y + b.h + 6], [b.x + b.w + 6, b.y + b.h + 6]].forEach(function (p) {
        ctx.fillRect(p[0] - 5 / zoom, p[1] - 5 / zoom, 10 / zoom, 10 / zoom);
      });
      // pen nodes
      if (sel.type === 'shape' && sel.kind === 'pen' && sel.points) {
        sel.points.forEach(function (p) {
          ctx.beginPath(); ctx.arc(p.x, p.y, 7 / zoom, 0, Math.PI * 2);
          ctx.fillStyle = p.smooth ? '#ff8c42' : '#ffffff'; ctx.fill();
          ctx.strokeStyle = '#6c4cf1'; ctx.lineWidth = 2 / zoom; ctx.stroke();
        });
      }
      ctx.restore();
    } else if (sels.length > 1) {
      var gb = Tools.selectionBBox(project.objects, selectedIds, objBounds);
      ctx.save();
      ctx.strokeStyle = '#6c4cf1'; ctx.lineWidth = 2 / zoom; ctx.setLineDash([6 / zoom, 4 / zoom]);
      ctx.strokeRect(gb.x - 6, gb.y - 6, gb.w + 12, gb.h + 12);
      ctx.setLineDash([]);
      ctx.fillStyle = '#6c4cf1';
      [[gb.x - 6, gb.y - 6], [gb.x + gb.w + 6, gb.y - 6], [gb.x - 6, gb.y + gb.h + 6], [gb.x + gb.w + 6, gb.y + gb.h + 6]].forEach(function (p) {
        ctx.fillRect(p[0] - 5 / zoom, p[1] - 5 / zoom, 10 / zoom, 10 / zoom);
      });
      sels.forEach(function (o) {
        var ob = objBounds(o);
        ctx.strokeStyle = 'rgba(108,76,241,0.5)'; ctx.lineWidth = 1 / zoom;
        ctx.strokeRect(ob.x - 3, ob.y - 3, ob.w + 6, ob.h + 6);
      });
      ctx.restore();
    }
    // in-progress pen path preview
    if (penPath && penPath.points.length) {
      ctx.save();
      ctx.strokeStyle = '#6c4cf1'; ctx.lineWidth = 2 / zoom; ctx.setLineDash([4 / zoom, 4 / zoom]);
      ctx.beginPath();
      penPath.points.forEach(function (p, i) { i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y); });
      ctx.stroke(); ctx.setLineDash([]);
      penPath.points.forEach(function (p) {
        ctx.beginPath(); ctx.arc(p.x, p.y, 6 / zoom, 0, Math.PI * 2); ctx.fillStyle = '#6c4cf1'; ctx.fill();
      });
      ctx.restore();
    }
    drawRulers();
    // guides: centre lines when an object is near centre
    var sel1 = selectedObj();
    if (sel1) {
      var bc = { x: sel1.x, y: sel1.y };
      ctx.save(); ctx.strokeStyle = 'rgba(108,76,241,.5)'; ctx.lineWidth = 1 / zoom; ctx.setLineDash([4 / zoom, 4 / zoom]);
      if (Math.abs(bc.x - project.width / 2) < 12) { ctx.beginPath(); ctx.moveTo(project.width / 2, 0); ctx.lineTo(project.width / 2, project.height); ctx.stroke(); }
      if (Math.abs(bc.y - project.height / 2) < 12) { ctx.beginPath(); ctx.moveTo(0, project.height / 2); ctx.lineTo(project.width, project.height / 2); ctx.stroke(); }
      ctx.restore();
    }
    syncProps(); renderLayers(); updateStatus();
  }
  function updateStatus() {
    if (!project) return;
    $('statusText').textContent = project.name + ' — ' + project.width + '×' + project.height + 'px';
    $('objectCount').textContent = (project.objects || []).length + ' objects' + (selectedIds.length > 1 ? ' · ' + selectedIds.length + ' selected' : '');
  }

  // ---------- rulers ----------
  function drawRulers() {
    var rt = $('rulerTop'), rl = $('rulerLeft');
    if (!rt || !rl || !project) return;
    var cw = Math.round(project.width * zoom), ch = Math.round(project.height * zoom);
    if (rt.width !== cw) { rt.width = cw; rt.height = 20; }
    if (rl.height !== ch) { rl.height = ch; rl.width = 20; }
    var c1 = rt.getContext('2d'), c2 = rl.getContext('2d');
    c1.clearRect(0, 0, cw, 20); c2.clearRect(0, 0, 20, ch);
    c1.fillStyle = c2.fillStyle = '#f0f0f0'; c1.fillRect(0, 0, cw, 20); c2.fillRect(0, 0, 20, ch);
    c1.strokeStyle = c2.strokeStyle = '#999'; c1.fillStyle = c2.fillStyle = '#666';
    c1.font = c2.font = '10px sans-serif';
    var step = zoom >= 1 ? 50 : zoom >= 0.5 ? 100 : 200;
    for (var x = 0; x <= project.width; x += step) {
      var px = Math.round(x * zoom);
      c1.beginPath(); c1.moveTo(px, 20); c1.lineTo(px, 12); c1.stroke();
      c1.fillText(String(x), px + 2, 10);
    }
    for (var y = 0; y <= project.height; y += step) {
      var py = Math.round(y * zoom);
      c2.beginPath(); c2.moveTo(20, py); c2.lineTo(12, py); c2.stroke();
      c2.save(); c2.translate(10, py + 2); c2.rotate(-Math.PI / 2); c2.fillText(String(y), 0, 0); c2.restore();
    }
  }

  // ---------- mouse interaction ----------
  function canvasPos(e) {
    var r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / zoom, y: (e.clientY - r.top) / zoom };
  }
  function hitTest(p) {
    for (var i = project.objects.length - 1; i >= 0; i--) {
      var o = project.objects[i];
      if (o.hidden || o.locked) continue;
      var b = objBounds(o);
      if (p.x >= b.x - 6 && p.x <= b.x + b.w + 6 && p.y >= b.y - 6 && p.y <= b.y + b.h + 6) return o;
    }
    return null;
  }
  function handleAt(p, o) {
    var b = objBounds(o);
    var corners = [
      { h: 'nw', x: b.x - 6, y: b.y - 6 }, { h: 'ne', x: b.x + b.w + 6, y: b.y - 6 },
      { h: 'sw', x: b.x - 6, y: b.y + b.h + 6 }, { h: 'se', x: b.x + b.w + 6, y: b.y + b.h + 6 }
    ];
    for (var i = 0; i < corners.length; i++) {
      if (Math.abs(p.x - corners[i].x) < 14 / zoom + 6 && Math.abs(p.y - corners[i].y) < 14 / zoom + 6) return corners[i].h;
    }
    return null;
  }
  canvas.addEventListener('mousedown', function (e) {
    var p = canvasPos(e);
    if (tool === 'hand') {
      var wrap = $('canvasWrap');
      drag = { mode: 'pan', startX: e.clientX, startY: e.clientY, scrollLeft: wrap.scrollLeft, scrollTop: wrap.scrollTop };
      return;
    }
    // drag an existing guide?
    var guides = project.guides || { v: [], h: [] };
    var gv = Tools.guideNear(p.x, guides.v, 8 / zoom), gh = Tools.guideNear(p.y, guides.h, 8 / zoom);
    if (gv >= 0 || gh >= 0) {
      guideDrag = gv >= 0 ? { axis: 'v', index: gv } : { axis: 'h', index: gh };
      return;
    }
    if (tool === 'pen') { penClick(p, e); return; }
    if (tool === 'erase') { eraseStart(p); return; }
    if (tool === 'draw') {
      snapshot();
      drawPath = S.newShapeObject('path', { x: 0, y: 0, fill: '#111111', strokeWidth: 5 });
      drawPath.points = [{ x: p.x, y: p.y }];
      project.objects.push(drawPath); setSelection([drawPath.id]);
      drag = { mode: 'draw' }; render(); return;
    }
    if (tool === 'text' || tool === 'rect' || tool === 'ellipse' || tool === 'star' || tool === 'triangle' || tool === 'badge') {
      snapshot();
      var o;
      if (tool === 'text') o = S.newTextObject('Your text', { x: p.x, y: p.y });
      else o = S.newShapeObject(tool, { x: p.x, y: p.y, w: 220, h: 220 });
      project.objects.push(o); setSelection([o.id]); tool = 'select'; syncTools();
      render(); saveSoon(); return;
    }
    var sels = selectedObjs();
    if (sels.length === 1) {
      var h = handleAt(p, sels[0]);
      if (h) { snapshot(); drag = { mode: 'resize', handle: h, startX: p.x, startY: p.y, orig: JSON.parse(JSON.stringify(sels[0])) }; return; }
    }
    if (sels.length > 1) {
      var gb = Tools.selectionBBox(project.objects, selectedIds, objBounds);
      if (gb && p.x >= gb.x - 6 && p.x <= gb.x + gb.w + 6 && p.y >= gb.y - 6 && p.y <= gb.y + gb.h + 6) {
        var corner = handleAt(p, { x: gb.x + gb.w / 2, y: gb.y + gb.h / 2, w: gb.w, h: gb.h, type: 'shape' });
        if (corner) { snapshot(); drag = { mode: 'resizeGroup', handle: corner, startX: p.x, startY: p.y, origBox: gb, orig: sels.map(function (x) { return JSON.parse(JSON.stringify(x)); }) }; return; }
        snapshot();
        drag = { mode: 'moveGroup', startX: p.x, startY: p.y, orig: sels.map(function (x) { return { id: x.id, x: x.x, y: x.y }; }) };
        return;
      }
    }
    var hit = hitTest(p);
    if (hit) {
      if (e.shiftKey) {
        setSelection(Tools.toggleInSelection(selectedIds.slice(), hit.id));
      } else if (selectedIds.indexOf(hit.id) < 0) {
        setSelection([hit.id]);
      }
      snapshot();
      var target = getObj(hit.id);
      drag = { mode: 'move', startX: p.x, startY: p.y, origX: target.x, origY: target.y, multi: selectedIds.length > 1, origAll: selectedIds.map(function (id) { var o2 = getObj(id); return { id: id, x: o2.x, y: o2.y }; }) };
    } else {
      if (!e.shiftKey) setSelection([]);
    }
    render();
  });
  // ---- pen tool ----
  function penClick(p, e) {
    if (!penPath) {
      snapshot();
      penPath = Tools.newPenPath();
      penPath.fill = $('propFill') ? $('propFill').value : '#ffcf3f';
      penPath.strokeWidth = 3;
      penPath.x = 0; penPath.y = 0;
      penPath.points = [{ x: p.x, y: p.y, smooth: false }];
      render(); return;
    }
    var first = penPath.points[0];
    if (penPath.points.length > 2 && Math.hypot(p.x - first.x, p.y - first.y) < 14 / zoom) {
      finishPen(true); return;
    }
    // click near an existing node while editing a selected pen shape: drag it
    penPath.points.push({ x: p.x, y: p.y, smooth: false });
    render();
  }
  function finishPen(closed) {
    if (!penPath || penPath.points.length < 2) { penPath = null; render(); return; }
    penPath.closed = !!closed;
    penPath.id = S.uid('pen');
    project.objects.push(penPath);
    setSelection([penPath.id]);
    penPath = null;
    tool = 'select'; syncTools();
    render(); saveSoon();
  }
  // ---- erase brush (local, destination-out on the selected image) ----
  function eraseStart(p) {
    var sel = selectedObj();
    if (!sel || sel.type !== 'image') { $('statusText').textContent = 'Select an image object first, then use the erase brush on it.'; return; }
    var img = imageCache[sel.id];
    if (!img || !img.naturalWidth) { $('statusText').textContent = 'Image is still loading — try again in a second.'; return; }
    snapshot();
    eraseObj = sel;
    eraseCanvas = document.createElement('canvas');
    eraseCanvas.width = img.naturalWidth; eraseCanvas.height = img.naturalHeight;
    eraseCtx = eraseCanvas.getContext('2d');
    eraseCtx.drawImage(img, 0, 0);
    drag = { mode: 'erase' };
    eraseAt(p);
  }
  function eraseAt(p) {
    if (!eraseCanvas || !eraseObj) return;
    var b = objBounds(eraseObj);
    var ix = (p.x - (b.x)) / b.w * eraseCanvas.width;
    var iy = (p.y - (b.y)) / b.h * eraseCanvas.height;
    var r = Math.max(4, (+($('eraseSize') ? $('eraseSize').value : 40) || 40) / 2);
    eraseCtx.save();
    eraseCtx.globalCompositeOperation = 'destination-out';
    eraseCtx.beginPath(); eraseCtx.arc(ix, iy, r, 0, Math.PI * 2); eraseCtx.fill();
    eraseCtx.restore();
    eraseObj.src = eraseCanvas.toDataURL('image/png');
    imageCache[eraseObj.id] = null;
    render();
  }
  canvas.addEventListener('mousemove', function (e) {
    var p = canvasPos(e);
    if (drag && drag.mode === 'pan') {
      var wrap = $('canvasWrap');
      wrap.scrollLeft = drag.scrollLeft - (e.clientX - drag.startX);
      wrap.scrollTop = drag.scrollTop - (e.clientY - drag.startY);
      return;
    }
    if (guideDrag) {
      var g = project.guides || { v: [], h: [] };
      if (guideDrag.axis === 'v') g.v[guideDrag.index] = Math.round(p.x);
      else g.h[guideDrag.index] = Math.round(p.y);
      project.guides = g;
      render(); return;
    }
    if (!drag) return;
    if (drag.mode === 'draw' && drawPath) {
      drawPath.points.push({ x: p.x, y: p.y }); render(); return;
    }
    if (drag.mode === 'erase') { eraseAt(p); return; }
    var sel = selectedObj(); if (!sel && drag.mode !== 'moveGroup' && drag.mode !== 'resizeGroup') return;
    if (drag.mode === 'move') {
      var dx = p.x - drag.startX, dy = p.y - drag.startY;
      var guides = project.guides || { v: [], h: [] };
      if (drag.multi) {
        drag.origAll.forEach(function (o) { var t = getObj(o.id); if (t) { t.x = o.x + dx; t.y = o.y + dy; } });
      } else {
        sel.x = Tools.snapToGuides(drag.origX + dx, guides.v.concat([project.width / 2]), 10);
        sel.y = Tools.snapToGuides(drag.origY + dy, guides.h.concat([project.height / 2]), 10);
      }
      render();
    } else if (drag.mode === 'moveGroup') {
      var dx2 = p.x - drag.startX, dy2 = p.y - drag.startY;
      drag.orig.forEach(function (o) { var t = getObj(o.id); if (t) { t.x = o.x + dx2; t.y = o.y + dy2; } });
      render();
    } else if (drag.mode === 'resizeGroup') {
      var b = drag.origBox;
      var scale = 1;
      if (drag.handle === 'se') scale = Math.max(0.1, (p.x - b.x) / b.w);
      else if (drag.handle === 'sw') scale = Math.max(0.1, (b.x + b.w - p.x) / b.w);
      else if (drag.handle === 'ne') scale = Math.max(0.1, (p.x - b.x) / b.w);
      else if (drag.handle === 'nw') scale = Math.max(0.1, (b.x + b.w - p.x) / b.w);
      drag.orig.forEach(function (origObj) {
        var t = getObj(origObj.id); if (!t) return;
        var cx = b.x + b.w / 2, cy = b.y + b.h / 2;
        t.x = cx + (origObj.x - cx) * scale;
        t.y = cy + (origObj.y - cy) * scale;
        if (t.type === 'text') t.fontSize = Math.max(8, Math.round(origObj.fontSize * scale));
        else { t.w = Math.max(10, origObj.w * scale); t.h = Math.max(10, origObj.h * scale); }
      });
      render();
    } else if (drag.mode === 'resize') {
      var b2 = objBounds(drag.orig);
      var scale2 = 1;
      if (drag.handle === 'se') scale2 = Math.max(0.1, (p.x - b2.x) / b2.w);
      else if (drag.handle === 'sw') scale2 = Math.max(0.1, (b2.x + b2.w - p.x) / b2.w);
      else if (drag.handle === 'ne') scale2 = Math.max(0.1, (p.x - b2.x) / b2.w);
      else if (drag.handle === 'nw') scale2 = Math.max(0.1, (b2.x + b2.w - p.x) / b2.w);
      if (sel.type === 'text') sel.fontSize = Math.max(8, Math.round(drag.orig.fontSize * scale2));
      else { sel.w = Math.max(10, drag.orig.w * scale2); sel.h = Math.max(10, drag.orig.h * scale2); }
      render();
    }
  });
  window.addEventListener('mouseup', function () {
    if (guideDrag) { saveSoon(); guideDrag = null; return; }
    if (drag && (drag.mode === 'move' || drag.mode === 'resize' || drag.mode === 'draw' || drag.mode === 'moveGroup' || drag.mode === 'resizeGroup')) saveSoon();
    if (drag && drag.mode === 'erase') { eraseCanvas = null; eraseCtx = null; eraseObj = null; saveSoon(); }
    drag = null; drawPath = null;
  });
  canvas.addEventListener('dblclick', function (e) {
    var p = canvasPos(e); var hit = hitTest(p);
    if (hit && hit.type === 'text') {
      var v = prompt('Edit text:', hit.text);
      if (v !== null && v !== '') { snapshot(); hit.text = v; render(); saveSoon(); }
    } else if (hit && hit.type === 'shape' && hit.kind === 'pen' && hit.points) {
      // double-click a pen node toggles smooth / sharp
      var best = -1, bd = Infinity;
      hit.points.forEach(function (pt, i) { var d = Math.hypot(pt.x - p.x, pt.y - p.y); if (d < bd) { bd = d; best = i; } });
      if (best >= 0 && bd < 16 / zoom) {
        snapshot();
        var smooth = Tools.toggleNodeSmooth(hit.points, best);
        render(); saveSoon();
        $('statusText').textContent = 'Node ' + (best + 1) + ' is now ' + (smooth ? 'smooth' : 'sharp') + '.';
      }
    }
  });

  // ---------- tools & keyboard ----------
  function syncTools() {
    document.querySelectorAll('#toolbar .tool[data-tool]').forEach(function (b) {
      b.classList.toggle('active', b.dataset.tool === tool);
    });
  }
  document.querySelectorAll('#toolbar .tool[data-tool]').forEach(function (b) {
    b.addEventListener('click', function () { tool = b.dataset.tool; syncTools(); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
    else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) { e.preventDefault(); redo(); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
      e.preventDefault();
      setSelection((project.objects || []).filter(function (o) { return !o.hidden && !o.locked; }).map(function (o) { return o.id; }));
      render();
    }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') { e.preventDefault(); duplicateSelected(); }
    else if (e.key === 'Escape' && penPath) { finishPen(false); }
    else if (e.key === 'Enter' && penPath) { finishPen(false); }
    else if (e.key === 'Delete' || e.key === 'Backspace') { deleteSelected(); }
    else if (e.key.toLowerCase() === 'v') { tool = 'select'; syncTools(); }
    else if (e.key.toLowerCase() === 'h') { tool = 'hand'; syncTools(); }
    else if (e.key.toLowerCase() === 't') { tool = 'text'; syncTools(); }
    else if (e.key.toLowerCase() === 'd') { tool = 'draw'; syncTools(); }
    else if (e.key.toLowerCase() === 'p') { tool = 'pen'; syncTools(); }
  });
  function deleteSelected() {
    var sels = selectedObjs(); if (!sels.length) return;
    snapshot();
    project.objects = Tools.deleteSelection(project.objects, selectedIds);
    setSelection([]);
    render(); saveSoon();
  }
  function duplicateSelected() {
    var sels = selectedObjs(); if (!sels.length) return;
    snapshot();
    var copies = [];
    sels.forEach(function (sel) {
      var c = JSON.parse(JSON.stringify(sel)); c.id = S.uid(sel.type === 'text' ? 'txt' : 'obj');
      c.x += 30; c.y += 30; project.objects.push(c); copies.push(c.id);
    });
    setSelection(copies);
    render(); saveSoon();
  }
  $('btnUndo').addEventListener('click', undo);
  $('btnRedo').addEventListener('click', redo);
  $('btnDeleteObject').addEventListener('click', deleteSelected);
  $('zoomRange').addEventListener('input', function () {
    zoom = +$('zoomRange').value / 100; $('zoomLabel').textContent = $('zoomRange').value + '%'; render();
  });
  $('bgColor').addEventListener('input', function () { snapshot(); project.background = $('bgColor').value; render(); saveSoon(); });
  $('btnAddBg').addEventListener('click', function () { $('bgColor').click(); });

  // alignment
  $('btnAlignLeft').addEventListener('click', function () { var s = selectedObj(); if (!s) return; snapshot(); var b = objBounds(s); s.x -= (b.x - 20); render(); saveSoon(); });
  $('btnAlignRight').addEventListener('click', function () { var s = selectedObj(); if (!s) return; snapshot(); var b = objBounds(s); s.x += (project.width - 20 - (b.x + b.w)); render(); saveSoon(); });
  $('btnAlignCenter').addEventListener('click', function () { var s = selectedObj(); if (!s) return; snapshot(); var b = objBounds(s); s.x += (project.width / 2 - (b.x + b.w / 2)); render(); saveSoon(); });
  $('btnCenterCanvas').addEventListener('click', function () { var s = selectedObj(); if (!s) return; snapshot(); s.x = project.width / 2; s.y = project.height / 2; render(); saveSoon(); });

  // image upload
  $('btnUploadImage').addEventListener('click', function () { $('imageInput').click(); });
  $('imageInput').addEventListener('change', function (e) {
    var f = e.target.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      var img = new Image();
      img.onload = function () {
        snapshot();
        var scale = Math.min(1, 500 / Math.max(img.naturalWidth, img.naturalHeight));
        var o = S.newImageObject(r.result, { x: project.width / 2, y: project.height / 2, w: img.naturalWidth * scale, h: img.naturalHeight * scale });
        project.objects.push(o); selectedId = o.id; render(); saveSoon();
      };
      img.src = r.result;
    };
    r.readAsDataURL(f); e.target.value = '';
  });

  // ---------- properties panel ----------
  function syncProps() {
    var o = selectedObj();
    $('noSelectionNote').style.display = o ? 'none' : 'block';
    if (!o) return;
    if (o.type === 'text') {
      $('propText').value = o.text; $('propFont').value = o.fontFamily;
      $('propSize').value = o.fontSize; $('propWeight').value = String(o.fontWeight || 400);
      $('propColor').value = o.color; $('propSpacing').value = o.letterSpacing || 0;
      $('propWarp').value = o.warp || 'none';
      $('propWarpIntensity').value = Math.round((o.warpIntensity || 0) * 100);
      $('warpIntensityLabel').textContent = Math.round((o.warpIntensity || 0) * 100) + '%';
      $('customCurveRow').hidden = (o.warp !== 'custom');
      if (o.warpCurve) { $('propCurveY').value = Math.round(o.warpCurve.y * 100); $('propCurveX').value = Math.round(o.warpCurve.x * 100); }
      $('propShadow').value = o.shadow || 'none'; $('propShadowColor').value = o.shadowColor || '#000000';
      $('propShadowBlur').value = o.shadowBlur || 0; $('propShadowDx').value = o.shadowDx || 0; $('propShadowDy').value = o.shadowDy || 0;
      $('propOutline').value = o.outline || 0; $('propOutlineColor').value = o.outlineColor || '#ffffff';
      $('propDecoration').value = o.decoration || 'none'; $('propDecorationColor').value = o.decorationColor || '#ffcf3f';
    }
    if (o.type === 'shape') $('propFill').value = o.fill || '#ffcf3f';
    $('propOpacity').value = Math.round((typeof o.opacity === 'number' ? o.opacity : 1) * 100);
  }
  function bindProp(id, fn) { $(id).addEventListener('input', function () { var o = selectedObj(); if (!o) return; fn(o, $(id)); render(); saveSoon(); }); }
  function bindPropChange(id, fn) { $(id).addEventListener('change', function () { var o = selectedObj(); if (!o) return; snapshot(); fn(o, $(id)); render(); saveSoon(); }); }
  bindProp('propText', function (o, el) { o.text = el.value; });
  bindPropChange('propFont', function (o, el) { o.fontFamily = el.value; });
  bindProp('propSize', function (o, el) { o.fontSize = Math.max(8, +el.value || 48); });
  bindPropChange('propWeight', function (o, el) { o.fontWeight = +el.value; });
  bindProp('propColor', function (o, el) { o.color = el.value; });
  bindProp('propSpacing', function (o, el) { o.letterSpacing = +el.value || 0; });
  bindPropChange('propWarp', function (o, el) { o.warp = el.value; $('customCurveRow').hidden = el.value !== 'custom'; });
  bindProp('propWarpIntensity', function (o, el) { o.warpIntensity = (+el.value) / 100; $('warpIntensityLabel').textContent = el.value + '%'; });
  bindProp('propCurveY', function (o, el) { o.warpCurve = o.warpCurve || { x: 0, y: -0.5 }; o.warpCurve.y = (+el.value) / 100; });
  bindProp('propCurveX', function (o, el) { o.warpCurve = o.warpCurve || { x: 0, y: -0.5 }; o.warpCurve.x = (+el.value) / 100; });
  bindPropChange('propShadow', function (o, el) { o.shadow = el.value; });
  bindProp('propShadowColor', function (o, el) { o.shadowColor = el.value; });
  bindProp('propShadowBlur', function (o, el) { o.shadowBlur = +el.value || 0; });
  bindProp('propShadowDx', function (o, el) { o.shadowDx = +el.value || 0; });
  bindProp('propShadowDy', function (o, el) { o.shadowDy = +el.value || 0; });
  bindProp('propOutline', function (o, el) { o.outline = +el.value || 0; });
  bindProp('propOutlineColor', function (o, el) { o.outlineColor = el.value; });
  bindPropChange('propDecoration', function (o, el) { o.decoration = el.value; });
  bindProp('propDecorationColor', function (o, el) { o.decorationColor = el.value; });
  bindProp('propFill', function (o, el) { o.fill = el.value; });
  bindProp('propOpacity', function (o, el) { o.opacity = (+el.value) / 100; });

  // ---------- layers panel ----------
  function renderLayers() {
    var list = $('layerList'); list.innerHTML = '';
    var objs = (project.objects || []).slice().reverse();
    objs.forEach(function (o) {
      var row = document.createElement('div');
      row.className = 'layer-row' + (selectedIds.indexOf(o.id) >= 0 ? ' selected' : '');
      var label = o.name || (o.type === 'text' ? ('T · ' + (o.text || '').slice(0, 18)) : (o.type === 'shape' ? ('⬢ ' + o.kind) : (o.type === 'image' ? '🖼 image' : o.type)));
      row.innerHTML = '<span class="lname">' + label.replace(/</g, '&lt;') + '</span>';
      var mkBtn = function (t, title, fn) { var b = document.createElement('button'); b.textContent = t; b.title = title; b.addEventListener('click', function (ev) { ev.stopPropagation(); fn(); }); return b; };
      row.appendChild(mkBtn(o.hidden ? '🙈' : '👁', 'Show/hide', function () { snapshot(); o.hidden = !o.hidden; render(); saveSoon(); }));
      row.appendChild(mkBtn(o.locked ? '🔒' : '🔓', 'Lock/unlock', function () { snapshot(); o.locked = !o.locked; render(); saveSoon(); }));
      row.appendChild(mkBtn('↑', 'Bring forward', function () { snapshot(); S.moveLayer(project.objects, o.id, 1); render(); saveSoon(); }));
      row.appendChild(mkBtn('↓', 'Send backward', function () { snapshot(); S.moveLayer(project.objects, o.id, -1); render(); saveSoon(); }));
      row.addEventListener('click', function (ev) {
        if (ev.shiftKey) setSelection(Tools.toggleInSelection(selectedIds.slice(), o.id));
        else setSelection([o.id]);
        render();
      });
      row.addEventListener('dblclick', function () {
        var name = prompt('Rename layer:', o.name || label);
        if (name) { snapshot(); o.name = name; render(); saveSoon(); }
      });
      list.appendChild(row);
    });
    if (!objs.length) list.innerHTML = '<p class="note">No objects yet — add text or a shape.</p>';
  }

  // ---------- Document Colours ----------
  function renderDocColours() {
    var box = $('docColours'); if (!box || !project) return;
    box.innerHTML = '';
    var colours = Tools.extractDocumentColours(project);
    if (!colours.length) { box.innerHTML = '<p class="note">No colours on the canvas yet.</p>'; return; }
    colours.forEach(function (c) {
      var sw = document.createElement('button');
      sw.className = 'swatch';
      sw.style.background = c.color;
      sw.title = c.color + ' — used ' + c.count + '×. Click to apply to the selected object(s).';
      sw.textContent = c.count > 1 ? '×' + c.count : '';
      sw.addEventListener('click', function () {
        var sels = selectedObjs();
        if (!sels.length) { $('statusText').textContent = 'Select an object first, then click a colour to apply it.'; return; }
        snapshot();
        sels.forEach(function (o) {
          if (o.type === 'text') o.color = c.color;
          else if (o.type === 'shape') o.fill = c.color;
        });
        render(); saveSoon();
      });
      box.appendChild(sw);
    });
  }

  // ---------- Glyphs panel ----------
  function renderGlyphPanel() {
    var box = $('glyphPanel'); if (!box) return;
    box.innerHTML = '';
    var sel = selectedObj();
    if (!sel || sel.type !== 'text') { box.innerHTML = '<p class="note">Select a text object to insert special glyphs into it.</p>'; return; }
    Tools.GLYPH_GROUPS.forEach(function (g) {
      var h = document.createElement('div');
      h.className = 'glyph-group';
      h.textContent = g.name;
      box.appendChild(h);
      g.glyphs.split(' ').forEach(function (ch) {
        var b = document.createElement('button');
        b.className = 'glyph';
        b.textContent = ch;
        var supported = true;
        try { supported = document.fonts.check('16px "' + sel.fontFamily.split(',')[0].replace(/"/g, '') + '"', ch); } catch (e) { /* assume supported */ }
        if (!supported) { b.classList.add('unsupported'); b.title = ch + ' — not in this font'; }
        else b.title = 'Insert ' + ch;
        b.addEventListener('click', function () {
          if (!supported) { $('statusText').textContent = 'That glyph is not in the selected font — pick another font or glyph.'; return; }
          snapshot();
          sel.text = Tools.insertGlyph(sel.text, ch);
          render(); saveSoon();
        });
        box.appendChild(b);
      });
    });
  }

  // ---------- Shape Builder (booleans) ----------
  function shapeBuilder(op) {
    var sels = selectedObjs().filter(function (o) { return o.type === 'shape' && ['rect', 'ellipse', 'triangle', 'star', 'badge'].indexOf(o.kind) >= 0; });
    if (sels.length !== 2) { $('statusText').textContent = 'Select exactly two shapes to combine.'; return; }
    var a = sels[0], b = sels[1];
    var ba = objBounds(a), bb = objBounds(b);
    var x0 = Math.min(ba.x, bb.x), y0 = Math.min(ba.y, bb.y);
    var x1 = Math.max(ba.x + ba.w, bb.x + bb.w), y1 = Math.max(ba.y + ba.h, bb.y + bb.h);
    var W2 = Math.max(2, Math.round(x1 - x0)), H2 = Math.max(2, Math.round(y1 - y0));
    var RES = 400; // raster resolution for the boolean
    var gw = RES, gh = Math.max(2, Math.round(RES * H2 / W2));
    function maskOf(o, ob) {
      // rasterise the shape in the union bbox's grid
      var shape = { kind: o.kind, w: ob.w, h: ob.h };
      var m = Tools.rasterizeShape(shape, gw, gh);
      // shift: rasterizeShape samples the shape bbox; map grid cells to union bbox
      var out = new Uint8Array(gw * gh);
      var sx = ob.w / W2, sy = ob.h / H2;
      for (var y = 0; y < gh; y++) {
        for (var x = 0; x < gw; x++) {
          var lx = (x + 0.5) / gw * W2 - (ob.x - x0);
          var ly = (y + 0.5) / gh * H2 - (ob.y - y0);
          var inside = false;
          var hw = ob.w / 2, hh = ob.h / 2;
          var cx = lx - hw, cy = ly - hh;
          if (o.kind === 'rect') inside = Math.abs(cx) <= hw && Math.abs(cy) <= hh;
          else if (o.kind === 'ellipse') inside = (cx * cx) / (hw * hw) + (cy * cy) / (hh * hh) <= 1;
          else {
            // reuse the rasterised mask by sampling it (only inside the shape bbox)
            if (lx < 0 || lx > ob.w || ly < 0 || ly > ob.h) { inside = false; }
            else {
              var mx = Math.floor((lx / ob.w) * gw), my = Math.floor((ly / ob.h) * gh);
              mx = Math.max(0, Math.min(gw - 1, mx)); my = Math.max(0, Math.min(gh - 1, my));
              inside = !!m[my * gw + mx];
            }
          }
          out[y * gw + x] = inside ? 1 : 0;
        }
      }
      return out;
    }
    var ma = maskOf(a, ba), mb = maskOf(b, bb);
    var combined = Tools.combineMasks(ma, mb, op);
    if (Tools.countFilled(combined) === 0) { $('statusText').textContent = 'That combination is empty — nothing left to keep.'; return; }
    // paint the mask into an image object
    var cv = document.createElement('canvas'); cv.width = gw; cv.height = gh;
    var c2 = cv.getContext('2d');
    var img = c2.createImageData(gw, gh);
    var fill = a.fill || '#111111';
    var fr = parseInt(fill.slice(1, 3), 16), fg = parseInt(fill.slice(3, 5), 16), fb = parseInt(fill.slice(5, 7), 16);
    for (var i = 0; i < combined.length; i++) {
      img.data[i * 4] = fr; img.data[i * 4 + 1] = fg; img.data[i * 4 + 2] = fb;
      img.data[i * 4 + 3] = combined[i] ? 255 : 0;
    }
    c2.putImageData(img, 0, 0);
    snapshot();
    var o = S.newImageObject(cv.toDataURL('image/png'), { x: x0 + W2 / 2, y: y0 + H2 / 2, w: W2, h: H2 });
    o.name = op + ' of ' + (a.name || a.kind) + ' + ' + (b.name || b.kind);
    project.objects = project.objects.filter(function (x) { return x.id !== a.id && x.id !== b.id; });
    project.objects.push(o);
    setSelection([o.id]);
    render(); saveSoon();
    $('statusText').textContent = 'Shape Builder: ' + op + ' done — the two shapes became one object.';
  }
  ['union', 'subtract', 'intersect', 'exclude'].forEach(function (op) {
    var btn = $('btnBool' + op.charAt(0).toUpperCase() + op.slice(1));
    if (btn) btn.addEventListener('click', function () { shapeBuilder(op); });
  });

  // ---------- Clipping masks ----------
  function clipImageToShape() {
    var sels = selectedObjs();
    var img = sels.find(function (o) { return o.type === 'image'; });
    var shp = sels.find(function (o) { return o.type === 'shape' && ['rect', 'ellipse', 'triangle', 'star', 'badge'].indexOf(o.kind) >= 0; });
    if (sels.length !== 2 || !img || !shp) { $('statusText').textContent = 'Select exactly one image and one shape to clip.'; return; }
    var src = imageCache[img.id];
    if (!src || !src.naturalWidth) { $('statusText').textContent = 'Image is still loading — try again in a second.'; return; }
    var b = objBounds(shp);
    var scale = Math.min(2, 2000 / Math.max(b.w, b.h));
    var cv = document.createElement('canvas');
    cv.width = Math.max(2, Math.round(b.w * scale)); cv.height = Math.max(2, Math.round(b.h * scale));
    var c = cv.getContext('2d');
    c.scale(scale, scale);
    c.translate(-b.x, -b.y);
    // draw the shape as a clip path (rotation is not carried into the clip)
    c.translate(shp.x, shp.y);
    c.beginPath();
    if (shp.kind === 'rect') c.rect(-shp.w / 2, -shp.h / 2, shp.w, shp.h);
    else if (shp.kind === 'ellipse') c.ellipse(0, 0, shp.w / 2, shp.h / 2, 0, 0, Math.PI * 2);
    else if (shp.kind === 'triangle') { c.moveTo(0, -shp.h / 2); c.lineTo(shp.w / 2, shp.h / 2); c.lineTo(-shp.w / 2, shp.h / 2); c.closePath(); }
    else {
      var pts = E.starPoints(shp.w / 2, shp.kind === 'badge' ? 12 : 5).split(' ').map(function (s) { var q = s.split(','); return [+q[0], +q[1]]; });
      pts.forEach(function (q, i) { i === 0 ? c.moveTo(q[0], q[1]) : c.lineTo(q[0], q[1]); });
      c.closePath();
    }
    c.clip();
    // The clip region is fixed in device space now, so reset the transform
    // and draw the image in plain design coords, cover-fitting the shape bbox.
    c.setTransform(scale, 0, 0, scale, -b.x * scale, -b.y * scale);
    var ib = objBounds(img);
    var s = Math.max(b.w / ib.w, b.h / ib.h);
    var dw = ib.w * s, dh = ib.h * s;
    c.drawImage(src, b.x + (b.w - dw) / 2, b.y + (b.h - dh) / 2, dw, dh);
    c.setTransform(1, 0, 0, 1, 0, 0);
    snapshot();
    var o = S.newImageObject(cv.toDataURL('image/png'), { x: b.x + b.w / 2, y: b.y + b.h / 2, w: b.w, h: b.h });
    o.name = 'clipped image';
    project.objects = project.objects.filter(function (x) { return x.id !== img.id && x.id !== shp.id; });
    project.objects.push(o);
    setSelection([o.id]);
    render(); saveSoon();
    $('statusText').textContent = 'Image clipped to the shape (rotation on the shape is not carried into the clip).';
  }
  var btnClip = $('btnClipMask');
  if (btnClip) btnClip.addEventListener('click', clipImageToShape);

  // ---------- Font Finder (best-match guess) ----------
  function runFontFinder() {
    var q = $('fontFinderQuery').value.trim();
    var out = $('fontFinderResults');
    if (!q) { out.textContent = 'Type a font name (or part of one) to find the closest match in PrintLoop’s library.'; return; }
    var list = Fonts.SYSTEM_FONTS.concat(Fonts.families());
    var matches = Tools.findClosestFont(q, list);
    if (!matches.length) { out.innerHTML = 'No close match in the bundled library. Try uploading the font instead.'; return; }
    out.innerHTML = '';
    matches.forEach(function (m) {
      var row = document.createElement('div');
      row.className = 'layer-row';
      row.innerHTML = '<span class="lname">' + m.family + ' (' + (m.category || 'font') + ') — ' + m.score + '% match</span>';
      var b = document.createElement('button'); b.textContent = 'Use';
      b.addEventListener('click', function () {
        var sel = selectedObj();
        if (sel && sel.type === 'text') {
          snapshot();
          sel.fontFamily = m.family + (m.category === 'serif' ? ', serif' : m.category === 'mono' ? ', monospace' : ', sans-serif');
          render(); saveSoon();
        } else { $('statusText').textContent = 'Select a text object first to apply "' + m.family + '".'; }
      });
      row.appendChild(b);
      out.appendChild(row);
    });
    var note = document.createElement('p');
    note.className = 'note';
    note.textContent = 'Best-match guess from the font name only — PrintLoop cannot identify a font from a photo the way Kittl’s Font Finder does.';
    out.appendChild(note);
  }
  var ffBtn = $('btnFontFinder');
  if (ffBtn) ffBtn.addEventListener('click', runFontFinder);

  // ---------- templates ----------
  function renderTemplateGrid() {
    var grid = $('templateGrid'); grid.innerHTML = '';
    var filter = $('templateFilter').value;
    T.TEMPLATES.filter(function (t) { return !filter || t.category === filter; }).forEach(function (t) {
      var card = document.createElement('div'); card.className = 'tpl-card';
      var cv = document.createElement('canvas'); cv.width = 200; cv.height = 200;
      var c2 = cv.getContext('2d');
      c2.fillStyle = t.bg; c2.fillRect(0, 0, 200, 200);
      var s = 200 / 1200; // templates are authored around a ~1200px artboard centre
      c2.save(); c2.translate(100, 100); c2.scale(s, s);
      var keep = project;
      t.objects.forEach(function (o) { drawObject(c2, JSON.parse(JSON.stringify(o)), true); });
      c2.restore();
      card.appendChild(cv);
      var lbl = document.createElement('div'); lbl.textContent = t.name + ' · ' + t.category; card.appendChild(lbl);
      card.addEventListener('click', function () { loadTemplate(t); });
      grid.appendChild(card);
    });
  }
  $('templateFilter').addEventListener('change', renderTemplateGrid);
  function loadTemplate(t) {
    if (!confirm('Load "' + t.name + '"? This replaces the current canvas objects.')) return;
    snapshot();
    var ab = S.ARTBOARDS.find(function (a) { return a.id === t.artboard; });
    if (ab) { project.artboard = ab.id; project.width = ab.w; project.height = ab.h; }
    project.background = t.bg;
    project.objects = t.objects.map(function (o) {
      var c = JSON.parse(JSON.stringify(o));
      c.id = S.uid(c.type === 'text' ? 'txt' : 'obj');
      return c;
    });
    selectedId = null; syncProjectUI(); render(); saveSoon();
    $('statusText').textContent = 'Template loaded: ' + t.name;
  }

  // ---------- mockups ----------
  function renderMockupSelect() {
    var sel = $('mockupSelect'); sel.innerHTML = '';
    M.MOCKUPS.forEach(function (m) { var o = document.createElement('option'); o.value = m.id; o.textContent = m.name; sel.appendChild(o); });
    renderMockupColors();
  }
  function renderMockupColors() {
    var m = M.byId($('mockupSelect').value) || M.MOCKUPS[0];
    var sel = $('mockupColor'); sel.innerHTML = '';
    m.colors.forEach(function (c) { var o = document.createElement('option'); o.value = c; o.textContent = c; sel.appendChild(o); });
    renderMockupPreview();
  }
  $('mockupSelect').addEventListener('change', renderMockupColors);
  $('mockupColor').addEventListener('change', renderMockupPreview);
  function renderMockupPreview() {
    var m = M.byId($('mockupSelect').value) || M.MOCKUPS[0];
    var design = document.createElement('canvas');
    design.width = project.width; design.height = project.height;
    renderDesignToCanvas(design.getContext('2d'), project.width, project.height);
    mockupCanvas = M.renderMockup(m, design, { width: 900, height: 900, color: $('mockupColor').value });
    var pv = $('mockupPreview'); pv.innerHTML = '';
    if (mockupCanvas) pv.appendChild(mockupCanvas);
  }
  document.querySelector('.tab[data-tab="mockups"]').addEventListener('click', renderMockupPreview);
  $('btnDownloadMockup').addEventListener('click', function () {
    renderMockupPreview();
    if (!mockupCanvas) return;
    var a = document.createElement('a');
    a.download = (project.name || 'design').replace(/\W+/g, '-').toLowerCase() + '-mockup.png';
    a.href = mockupCanvas.toDataURL('image/png'); a.click();
  });

  // ---------- export ----------
  function currentPreset() {
    var id = $('exportPreset').value;
    return E.EXPORT_PRESETS.find(function (p) { return p.id === id; }) || E.EXPORT_PRESETS[0];
  }
  function renderOffscreen(scaleW) {
    var scale = scaleW / project.width;
    var cv = document.createElement('canvas');
    cv.width = scaleW; cv.height = Math.round(project.height * scale);
    var c = cv.getContext('2d');
    c.scale(scale, scale);
    renderDesignToCanvas(c, project.width, project.height, $('exportTransparent').checked ? 'rgba(0,0,0,0)' : undefined);
    return cv;
  }
  // Render into a preset's exact w×h (Etsy/Shopify/POD), design fitted on the bg.
  function renderPresetCanvas(preset) {
    if (!preset.h) return renderOffscreen(preset.w);
    var cv = document.createElement('canvas');
    cv.width = preset.w; cv.height = preset.h;
    var c = cv.getContext('2d');
    c.fillStyle = $('exportTransparent').checked ? 'rgba(0,0,0,0)' : (project.background || '#ffffff');
    c.fillRect(0, 0, preset.w, preset.h);
    var design = renderOffscreen(Math.min(preset.w, preset.h));
    var s = Math.min(preset.w / design.width, preset.h / design.height);
    var rw = design.width * s, rh = design.height * s;
    c.drawImage(design, (preset.w - rw) / 2, (preset.h - rh) / 2, rw, rh);
    return cv;
  }
  function download(href, name) { var a = document.createElement('a'); a.href = href; a.download = name; a.click(); }
  function baseName() { return (project.name || 'design').replace(/\W+/g, '-').toLowerCase(); }
  $('btnExportPNG').addEventListener('click', function () {
    var preset = currentPreset();
    var cv = renderPresetCanvas(preset);
    download(cv.toDataURL('image/png'), baseName() + '-' + preset.id + '-' + cv.width + 'x' + cv.height + '.png');
    $('statusText').textContent = 'PNG exported at ' + cv.width + '×' + cv.height + ' (' + preset.label + ').';
  });
  $('btnExportJPG').addEventListener('click', function () {
    var preset = currentPreset();
    var cv = renderPresetCanvas(preset);
    download(cv.toDataURL('image/jpeg', 0.92), baseName() + '-' + preset.id + '-' + cv.width + 'x' + cv.height + '.jpg');
    $('statusText').textContent = 'JPG exported at ' + cv.width + '×' + cv.height + ' (' + preset.label + ').';
  });
  $('btnExportSVG').addEventListener('click', function () {
    var svg = E.projectToSVG(project, W.computeCharTransforms);
    download('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg), baseName() + '.svg');
    $('statusText').textContent = 'SVG exported (vector, text stays editable).';
  });
  $('btnExportPDF').addEventListener('click', function () {
    var preset = currentPreset();
    var cv = renderPresetCanvas(preset);
    var pdf = E.imageToPDF(cv.toDataURL('image/jpeg', 0.95), cv.width, cv.height, 300);
    var blob = new Blob([pdf], { type: 'application/pdf' });
    var url = URL.createObjectURL(blob);
    download(url, baseName() + '-print.pdf');
    setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
    $('statusText').textContent = 'PDF exported (300 dpi print size).';
  });
  $('btnExportCMYK').addEventListener('click', function () {    var preset = currentPreset();
    // CMYK raster PDF is uncompressed — cap the width so the file stays sane.
    var cv = renderPresetCanvas(preset);
    var maxW = 2000;
    if (cv.width > maxW) {
      var small = document.createElement('canvas');
      small.width = maxW; small.height = Math.round(cv.height * maxW / cv.width);
      small.getContext('2d').drawImage(cv, 0, 0, small.width, small.height);
      cv = small;
    }
    var c2 = cv.getContext('2d');
    var data = c2.getImageData(0, 0, cv.width, cv.height).data;
    var pdf = Tools.cmykPDF(data, cv.width, cv.height, 300);
    var blob = new Blob([pdf], { type: 'application/pdf' });
    var url = URL.createObjectURL(blob);
    download(url, baseName() + '-cmyk-approx.pdf');
    setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
    $('statusText').textContent = 'CMYK PDF exported (approximate conversion, no ICC profile — check a proof print before a big run).';
  });
  var btnSaveVersion = $('btnSaveVersion');
  if (btnSaveVersion) btnSaveVersion.addEventListener('click', function () {
    snapshotVersion('Manual snapshot');
    $('statusText').textContent = 'Version saved (' + versions.length + ' kept, max 20).';
  });
  $('btnExportJSON').addEventListener('click', function () {
    download('data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(project, null, 2)), baseName() + '.printloop.json');
  });
  $('btnImportJSON').addEventListener('click', function () { $('jsonInput').click(); });
  $('jsonInput').addEventListener('change', function (e) {
    var f = e.target.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        var p = JSON.parse(r.result);
        var errs = S.validateProject(p);
        if (errs.length) { alert('Invalid project file: ' + errs.join('; ')); return; }
        snapshot(); projects.push(p); S.saveProject(p); setProject(p);
        $('statusText').textContent = 'Project imported: ' + p.name;
      } catch (err) { alert('Could not read that file: ' + err.message); }
    };
    r.readAsText(f); e.target.value = '';
  });

  // ---------- AI (BYOK) ----------
  function getKey() { return localStorage.getItem('printloop.ai.key') || ''; }
  $('btnSaveKey').addEventListener('click', function () {
    var k = $('aiKey').value.trim();
    if (k) localStorage.setItem('printloop.ai.key', k);
    $('keyStatus').textContent = k ? 'Key saved in this browser only.' : 'Key cleared.';
    $('aiKey').value = '';
  });
  $('aiKey').value = '';
  $('btnGenerateImage').addEventListener('click', async function () {
    var key = getKey();
    var prompt = $('aiPrompt').value.trim();
    var status = $('aiStatus');
    if (!key) { status.textContent = 'No API key saved — paste your key above first. PrintLoop has no AI server of its own.'; return; }
    if (!prompt) { status.textContent = 'Type a prompt first.'; return; }
    status.textContent = 'Generating… (calling your provider)';
    try {
      var url = null;
      var provider = $('aiProvider').value;
      if (provider === 'openai') {
        var res = await fetch('https://api.openai.com/v1/images/generations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
          body: JSON.stringify({ model: 'gpt-image-1', prompt: prompt, size: '1024x1024' })
        });
        if (!res.ok) throw new Error('OpenAI returned ' + res.status + ': ' + (await res.text()).slice(0, 200));
        var data = await res.json();
        url = data.data && data.data[0] && (data.data[0].b64_json ? 'data:image/png;base64,' + data.data[0].b64_json : data.data[0].url);
      } else {
        var res2 = await fetch('https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell', {
          method: 'POST', headers: { 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json' },
          body: JSON.stringify({ inputs: prompt })
        });
        if (!res2.ok) throw new Error('Hugging Face returned ' + res2.status);
        var blob = await res2.blob();
        url = await new Promise(function (resolve) { var r = new FileReader(); r.onload = function () { resolve(r.result); }; r.readAsDataURL(blob); });
      }
      if (!url) throw new Error('No image returned by the provider.');
      var img = new Image();
      img.onload = function () {
        snapshot();
        var scale = Math.min(1, 600 / Math.max(img.naturalWidth, img.naturalHeight));
        var o = S.newImageObject(url, { x: project.width / 2, y: project.height / 2, w: img.naturalWidth * scale, h: img.naturalHeight * scale });
        project.objects.push(o); selectedId = o.id; render(); saveSoon();
        status.textContent = 'Image added to canvas.';
      };
      img.onerror = function () { status.textContent = 'The provider returned an image this browser could not load.'; };
      img.src = url;
    } catch (err) {
      status.textContent = 'Generation failed: ' + err.message;
    }
  });
  $('btnRemoveBg').addEventListener('click', async function () {
    var key = $('bgKey').value.trim();
    var sel = selectedObj();
    var status = $('aiStatus');
    if (!sel || sel.type !== 'image') { status.textContent = 'Select an image object on the canvas first.'; return; }
    if (!key) { status.textContent = 'Paste your remove.bg API key first (free tier at remove.bg).'; return; }
    status.textContent = 'Removing background…';
    try {
      var blob = await (await fetch(sel.src)).blob();
      var fd = new FormData(); fd.append('image_file', blob); fd.append('size', 'auto');
      var res = await fetch('https://api.remove.bg/v1.0/removebg', { method: 'POST', headers: { 'X-Api-Key': key }, body: fd });
      if (!res.ok) throw new Error('remove.bg returned ' + res.status);
      var out = await res.blob();
      var url = await new Promise(function (resolve) { var r = new FileReader(); r.onload = function () { resolve(r.result); }; r.readAsDataURL(out); });
      snapshot(); sel.src = url; imageCache[sel.id] = null; render(); saveSoon();
      status.textContent = 'Background removed.';
    } catch (err) { status.textContent = 'Background removal failed: ' + err.message; }
  });
  $('btnVectorize').addEventListener('click', function () {
    var sel = selectedObj();
    var status = $('aiStatus');
    if (!sel || sel.type !== 'image') { status.textContent = 'Select an image object on the canvas first.'; return; }
    var img = imageCache[sel.id];
    if (!img || !img.naturalWidth) { status.textContent = 'Image is still loading — try again in a second.'; return; }
    var colors = Math.max(2, Math.min(16, +$('vectorColors').value || 8));
    var cv = document.createElement('canvas');
    var step = Math.max(1, Math.round(img.naturalWidth / 120));
    cv.width = Math.ceil(img.naturalWidth / step); cv.height = Math.ceil(img.naturalHeight / step);
    var c = cv.getContext('2d'); c.drawImage(img, 0, 0, cv.width, cv.height);
    var data = c.getImageData(0, 0, cv.width, cv.height).data;
    var svgParts = ['<svg xmlns="http://www.w3.org/2000/svg" width="' + sel.w + '" height="' + sel.h + '" viewBox="0 0 ' + cv.width + ' ' + cv.height + '">'];
    var q = 256 / colors;
    for (var y = 0; y < cv.height; y++) {
      for (var x = 0; x < cv.width; x++) {
        var i = (y * cv.width + x) * 4;
        if (data[i + 3] < 30) continue;
        var r = Math.floor(data[i] / q) * q, g = Math.floor(data[i + 1] / q) * q, b = Math.floor(data[i + 2] / q) * q;
        svgParts.push('<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="rgb(' + r + ',' + g + ',' + b + ')"/>');
      }
    }
    svgParts.push('</svg>');
    var svgUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgParts.join(''));
    snapshot();
    var o = S.newImageObject(svgUrl, { x: sel.x, y: sel.y, w: sel.w, h: sel.h });
    project.objects.push(o); selectedId = o.id; render(); saveSoon();
    status.textContent = 'Vectorized locally (' + colors + ' colours, posterised SVG). Original image kept underneath.';
  });

  // ---------- local AI-tool partials (no key, labelled local) ----------
  $('btnUpscale').addEventListener('click', function () {
    var sel = selectedObj();
    var status = $('aiStatus');
    if (!sel || sel.type !== 'image') { status.textContent = 'Select an image object on the canvas first.'; return; }
    var img = imageCache[sel.id];
    if (!img || !img.naturalWidth) { status.textContent = 'Image is still loading — try again in a second.'; return; }
    var factor = Math.max(2, Math.min(3, +$('upscaleFactor').value || 2));
    var cv = document.createElement('canvas');
    cv.width = img.naturalWidth; cv.height = img.naturalHeight;
    var c = cv.getContext('2d'); c.drawImage(img, 0, 0);
    var data = c.getImageData(0, 0, cv.width, cv.height).data;
    var up = Tools.upscalePixels(data, cv.width, cv.height, factor);
    var out = document.createElement('canvas'); out.width = up.w; out.height = up.h;
    out.getContext('2d').putImageData(new ImageData(up.data, up.w, up.h), 0, 0);
    snapshot();
    sel.src = out.toDataURL('image/png');
    sel.w *= factor; sel.h *= factor;
    imageCache[sel.id] = null;
    render(); saveSoon();
    status.textContent = 'Upscaled locally ' + factor + '× (bilinear interpolation — a local enlarger, not an AI upscaler).';
  });
  $('btnReframe').addEventListener('click', function () {
    var target = $('reframeTarget').value.split('x');
    var tw = +target[0], th = +target[1];
    var fill = $('reframeFill').value;
    var status = $('aiStatus');
    var r = Tools.reframeTarget(project.width, project.height, tw, th, fill);
    var design = document.createElement('canvas');
    design.width = project.width; design.height = project.height;
    renderDesignToCanvas(design.getContext('2d'), project.width, project.height);
    var cv = document.createElement('canvas'); cv.width = r.w; cv.height = r.h;
    var c = cv.getContext('2d');
    if (fill === 'blur') {
      c.save();
      c.filter = 'blur(40px)';
      var s = Math.max(r.w / design.width, r.h / design.height);
      c.drawImage(design, (r.w - design.width * s) / 2, (r.h - design.height * s) / 2, design.width * s, design.height * s);
      c.restore();
    } else {
      c.fillStyle = project.background || '#ffffff';
      c.fillRect(0, 0, r.w, r.h);
    }
    var s2 = Math.min(r.w / design.width, r.h / design.height);
    c.drawImage(design, (r.w - design.width * s2) / 2, (r.h - design.height * s2) / 2, design.width * s2, design.height * s2);
    snapshot();
    project.objects = [S.newImageObject(cv.toDataURL('image/png'), { x: r.w / 2, y: r.h / 2, w: r.w, h: r.h })];
    project.width = r.w; project.height = r.h;
    project.artboard = 'custom';
    setSelection([]);
    syncProjectUI(); render(); saveSoon();
    status.textContent = 'Reframed locally to ' + r.w + '×' + r.h + ' (' + fill + ' fill — a local canvas extension, not AI outpainting).';
  });

  // ---------- project controls ----------
  $('projectSelect').addEventListener('change', function () {
    var p = projects.find(function (x) { return x.id === $('projectSelect').value; });
    if (p) setProject(p);
  });
  $('artboardSelect').addEventListener('change', function () {
    var ab = S.ARTBOARDS.find(function (a) { return a.id === $('artboardSelect').value; });
    if (!ab) return;
    snapshot(); project.artboard = ab.id; project.width = ab.w; project.height = ab.h; render(); saveSoon();
  });
  $('btnNewProject').addEventListener('click', function () {
    var name = prompt('New project name:', 'Untitled design');
    if (name === null) return;
    var p = S.newProject(name || 'Untitled design', $('artboardSelect').value || 'tee');
    projects.push(p); S.saveProject(p); setProject(p);
  });
  $('btnDuplicateProject').addEventListener('click', function () {
    var c = S.cloneProject(project); c.id = S.uid('prj'); c.name = project.name + ' (copy)';
    projects.push(c); S.saveProject(c); setProject(c);
  });
  $('btnRenameProject').addEventListener('click', function () {
    var name = prompt('Rename project:', project.name);
    if (name) { project.name = name; saveSoon(); syncProjectUI(); render(); }
  });
  $('btnDeleteProject').addEventListener('click', function () {
    if (projects.length <= 1) { alert('Keep at least one project.'); return; }
    if (!confirm('Delete "' + project.name + '"?')) return;
    S.deleteProject(project.id);
    projects = S.loadAll();
    setProject(projects[0]);
  });

  // ---------- folders ----------
  $('folderSelect').addEventListener('change', function () { syncProjectUI(); });
  $('btnNewFolder').addEventListener('click', function () {
    var name = prompt('New folder name:', 'Untitled folder');
    if (name === null) return;
    var res = Tools.createFolder(folders, name || 'Untitled folder');
    folders = res.folders;
    S.saveFolders(folders);
    renderFolderSelect();
    $('statusText').textContent = 'Folder "' + res.folder.name + '" created.';
  });
  $('btnRenameFolder').addEventListener('click', function () {
    var id = $('folderSelect').value;
    if (!id) { alert('Pick a folder first.'); return; }
    var f = folders.find(function (x) { return x.id === id; });
    var name = prompt('Rename folder:', f ? f.name : '');
    if (name && Tools.renameFolder(folders, id, name)) { S.saveFolders(folders); renderFolderSelect(); }
  });
  $('btnDeleteFolder').addEventListener('click', function () {
    var id = $('folderSelect').value;
    if (!id) { alert('Pick a folder first.'); return; }
    if (!confirm('Delete this folder? Its projects stay in All projects.')) return;
    folders = Tools.deleteFolder(folders, id);
    S.saveFolders(folders);
    renderFolderSelect(); syncProjectUI();
  });
  $('moveToFolder').addEventListener('change', function () {
    var fid = $('moveToFolder').value || null;
    folders = Tools.assignProjectToFolder(folders, fid, project.id);
    S.saveFolders(folders);
    project.folderId = fid;
    saveSoon(); syncProjectUI();
  });

  // ---------- rulers: drag from a ruler to create a guide ----------
  function rulerPos(e, horizontal) {
    var r = e.target.getBoundingClientRect();
    return horizontal ? (e.clientX - r.left) / zoom : (e.clientY - r.top) / zoom;
  }
  var rulerTop = $('rulerTop'), rulerLeft = $('rulerLeft');
  if (rulerTop) rulerTop.addEventListener('mousedown', function (e) {
    project.guides = project.guides || { v: [], h: [] };
    project.guides.v.push(Math.round(rulerPos(e, true)));
    guideDrag = { axis: 'v', index: project.guides.v.length - 1 };
    render();
  });
  if (rulerLeft) rulerLeft.addEventListener('mousedown', function (e) {
    project.guides = project.guides || { v: [], h: [] };
    project.guides.h.push(Math.round(rulerPos(e, false)));
    guideDrag = { axis: 'h', index: project.guides.h.length - 1 };
    render();
  });
  var btnClearGuides = $('btnClearGuides');
  if (btnClearGuides) btnClearGuides.addEventListener('click', function () {
    snapshot();
    project.guides = { v: [], h: [] };
    render(); saveSoon();
  });

  // tabs
  document.querySelectorAll('.tab').forEach(function (t) {
    t.addEventListener('click', function () {
      document.querySelectorAll('.tab').forEach(function (x) { x.classList.remove('active'); });
      document.querySelectorAll('.panel').forEach(function (x) { x.classList.remove('active'); });
      t.classList.add('active');
      $('panel-' + t.dataset.tab).classList.add('active');
      if (t.dataset.tab === 'mockups') renderMockupPreview();
      if (t.dataset.tab === 'layers') renderLayers();
      if (t.dataset.tab === 'assets') renderAssetGrid();
      if (t.dataset.tab === 'publish') { renderComments(); renderProviders(); }
    });
  });

  // ---------- brand kit ----------
  function loadBrandKit() {
    try {
      var b = JSON.parse(localStorage.getItem('printloop.brandkit') || 'null');
      if (b) {
        $('brandName').value = b.name || '';
        $('brandColor1').value = b.c1 || '#111111';
        $('brandColor2').value = b.c2 || '#ffcf3f';
        $('brandColor3').value = b.c3 || '#6c4cf1';
        $('brandFont').value = b.font || 'Arial Black, sans-serif';
      }
    } catch (e) { /* no brand kit yet */ }
  }
  $('btnSaveBrand').addEventListener('click', function () {
    var b = { name: $('brandName').value, c1: $('brandColor1').value, c2: $('brandColor2').value, c3: $('brandColor3').value, font: $('brandFont').value };
    localStorage.setItem('printloop.brandkit', JSON.stringify(b));
    $('statusText').textContent = 'Brand Kit saved in this browser.';
  });
  $('btnApplyBrand').addEventListener('click', function () {
    var o = selectedObj(); if (!o) { alert('Select a text object first.'); return; }
    snapshot();
    if (o.type === 'text') { o.fontFamily = $('brandFont').value; o.color = $('brandColor1').value; }
    else if (o.type === 'shape') { o.fill = $('brandColor2').value; }
    render(); saveSoon();
  });

  // ---------- custom fonts ----------
  function loadCustomFonts() {
    try {
      var fonts = JSON.parse(localStorage.getItem('printloop.fonts') || '[]');
      fonts.forEach(function (f) { addFontOption(f.name); });
      return fonts;
    } catch (e) { return []; }
  }
  function addFontOption(name) {
    [['propFont'], ['brandFont']].forEach(function (ids) {
      var sel = $(ids[0]);
      if (!Array.prototype.some.call(sel.options, function (o) { return o.value === name; })) {
        var opt = document.createElement('option'); opt.value = name; opt.textContent = name + ' (uploaded)';
        sel.appendChild(opt);
      }
    });
  }
  $('btnUploadFont').addEventListener('click', function () { $('fontInput').click(); });
  $('fontInput').addEventListener('change', function (e) {
    var f = e.target.files[0]; if (!f) return;
    var name = f.name.replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9 ]/g, ' ').trim() || 'Uploaded Font';
    var r = new FileReader();
    r.onload = function () {
      try {
        var face = new FontFace(name, 'url(' + r.result + ')');
        face.load().then(function (loaded) {
          document.fonts.add(loaded);
          var fonts = loadCustomFonts();
          fonts.push({ name: name, data: r.result });
          try { localStorage.setItem('printloop.fonts', JSON.stringify(fonts)); } catch (err) { /* storage full — font still works this session */ }
          addFontOption(name);
          $('statusText').textContent = 'Font "' + name + '" added.';
          render();
        }).catch(function () { alert('That font file could not be loaded.'); });
      } catch (err) { alert('Font upload failed: ' + err.message); }
    };
    r.readAsDataURL(f); e.target.value = '';
  });
  // restore uploaded fonts on load
  loadCustomFonts().forEach(function (f) {
    try { var face = new FontFace(f.name, 'url(' + f.data + ')'); face.load().then(function (l) { document.fonts.add(l); }); } catch (e) { /* skip */ }
  });

  // ---------- bulk mockups + video export ----------
  $('btnDownloadAllMockups').addEventListener('click', function () {
    var design = document.createElement('canvas');
    design.width = project.width; design.height = project.height;
    renderDesignToCanvas(design.getContext('2d'), project.width, project.height);
    M.MOCKUPS.forEach(function (m, i) {
      setTimeout(function () {
        var cv = M.renderMockup(m, design, { width: 900, height: 900, color: m.colors[0] });
        if (cv) download(cv.toDataURL('image/png'), baseName() + '-mockup-' + m.id + '.png');
      }, i * 400);
    });
    $('statusText').textContent = 'Downloading all ' + M.MOCKUPS.length + ' mockups…';
  });
  $('btnExportVideo').addEventListener('click', function () {
    var cv = renderOffscreen(1280);
    if (!cv.captureStream || typeof MediaRecorder === 'undefined') {
      alert('Video export needs a browser with canvas capture (Chrome/Edge/Firefox). This browser cannot record.');
      return;
    }
    $('statusText').textContent = 'Recording 3s clip…';
    var stream = cv.captureStream(30);
    var rec = new MediaRecorder(stream, { mimeType: 'video/webm' });
    var chunks = [];
    rec.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data); };
    rec.onstop = function () {
      var blob = new Blob(chunks, { type: 'video/webm' });
      var url = URL.createObjectURL(blob);
      download(url, baseName() + '-clip.webm');
      setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
      $('statusText').textContent = 'Video clip exported (WebM — browsers cannot encode MP4 directly; use any free converter for MP4).';
    };
    rec.start();
    // gentle zoom animation while recording
    var start = performance.now();
    var baseScale = 1280 / project.width;
    (function frame(now) {
      var t = Math.min(1, (now - start) / 3000);
      var s = baseScale * (1 + 0.12 * t);
      var c2 = cv.getContext('2d');
      c2.setTransform(1, 0, 0, 1, 0, 0);
      c2.clearRect(0, 0, cv.width, cv.height);
      // zoom about the canvas centre
      c2.setTransform(s, 0, 0, s, cv.width / 2 - s * project.width / 2, cv.height / 2 - s * project.height / 2);
      renderDesignToCanvas(c2, project.width, project.height);
      if (t < 1) requestAnimationFrame(frame);
      else rec.stop();
    })(start);
  });

  // ---------- bundled OFL fonts ----------
  function loadBundledFonts() {
    var style = document.createElement('style');
    style.textContent = Fonts.fontFaceCSS();
    document.head.appendChild(style);
    ['propFont', 'brandFont'].forEach(function (id) {
      var sel = $(id);
      var group = document.createElement('optgroup');
      group.label = 'Bundled fonts (OFL, works offline)';
      Fonts.families().forEach(function (f) {
        var opt = document.createElement('option');
        opt.value = f.family; opt.textContent = f.family + ' (' + f.category + ')';
        group.appendChild(opt);
      });
      sel.appendChild(group);
    });
    // export preset select: build from the module so labels stay in sync
    var ep = $('exportPreset');
    ep.innerHTML = '';
    E.EXPORT_PRESETS.forEach(function (p) {
      var o = document.createElement('option'); o.value = p.id; o.textContent = p.label; ep.appendChild(o);
    });
    ep.value = 'print';
  }

  // ---------- platform features: assets, comments, agent, flows, integrations, social, share ----------
  // --- stock asset library ---
  function renderAssetGrid() {
    var grid = $('assetGrid'); if (!grid) return;
    var cat = $('assetCategory').value, q = ($('assetSearch').value || '').trim();
    var list = q ? P.searchAssets(q) : (cat ? P.assetsByCategory(cat) : P.ASSETS);
    grid.innerHTML = '';
    list.forEach(function (a) {
      var d = document.createElement('div');
      d.className = 'asset-cell'; d.title = a.name + ' — click to add to the canvas';
      d.innerHTML = P.assetSVG(a, '#111111');
      d.addEventListener('click', function () {
        snapshot();
        var shape = P.assetToShape(a, { x: project.width / 2, y: project.height / 2, fill: $('assetColor').value });
        project.objects.push(shape);
        setSelection([shape.id]); render(); saveSoon();
        $('statusText').textContent = a.name + ' added to the canvas.';
      });
      grid.appendChild(d);
    });
    $('assetCount').textContent = list.length + ' of ' + P.ASSETS.length + ' original assets';
  }
  $('assetCategory').addEventListener('change', renderAssetGrid);
  $('assetSearch').addEventListener('input', renderAssetGrid);

  // --- comments on designs ---
  function renderComments() {
    var list = $('commentList'); if (!list) return;
    var comments = P.listComments(project);
    list.innerHTML = '';
    if (!comments.length) { list.innerHTML = '<p class="note">No comments yet. Click "Add comment" to pin a note to this design — it is stored with the project, in this browser.</p>'; }
    comments.forEach(function (c) {
      var row = document.createElement('div');
      row.className = 'layer-row' + (c.resolved ? ' resolved' : '');
      var span = document.createElement('span'); span.className = 'lname';
      span.textContent = (c.resolved ? '✓ ' : '● ') + c.author + ' · ' + new Date(c.createdAt).toLocaleString() + ' — ' + c.text;
      row.appendChild(span);
      var b = document.createElement('button'); b.textContent = c.resolved ? 'Reopen' : 'Resolve';
      b.addEventListener('click', function () {
        snapshot();
        if (c.resolved) P.reopenComment(project, c.id); else P.resolveComment(project, c.id);
        renderComments(); saveSoon();
      });
      row.appendChild(b);
      var del = document.createElement('button'); del.textContent = 'Delete';
      del.addEventListener('click', function () {
        if (!confirm('Delete this comment?')) return;
        snapshot(); P.deleteComment(project, c.id); renderComments(); saveSoon();
      });
      row.appendChild(del);
      list.appendChild(row);
    });
    var open = P.listComments(project, { resolved: false }).length;
    $('commentCount').textContent = open ? open + ' open' : 'all resolved';
  }
  $('btnAddComment').addEventListener('click', function () {
    var text = prompt('Comment on this design:');
    if (!text || !text.trim()) return;
    var anchor = selectedObj() || null;
    snapshot();
    P.addComment(project, {
      x: anchor ? anchor.x : project.width / 2,
      y: anchor ? anchor.y : project.height / 2,
      text: text.trim(), author: 'You'
    });
    renderComments(); saveSoon();
    $('statusText').textContent = 'Comment added to this design.';
  });

  // --- Creative Agent (offline commands + honest BYOK note) ---
  function agentLog(who, text) {
    var log = $('agentLog'); if (!log) return;
    var d = document.createElement('div');
    d.className = 'agent-' + who;
    d.textContent = (who === 'you' ? 'You: ' : 'PrintLoop: ') + text;
    log.appendChild(d); log.scrollTop = log.scrollHeight;
  }
  function runAgent() {
    var input = $('agentInput');
    var text = (input.value || '').trim(); if (!text) return;
    agentLog('you', text); input.value = '';
    var cmd = P.parseAgentCommand(text);
    if (!cmd.understood) { agentLog('agent', cmd.reply); return; }
    if (cmd.action === 'applyTemplate') {
      var needle = cmd.params.name.toLowerCase();
      var t = T.TEMPLATES.find(function (x) {
        return x.name.toLowerCase().indexOf(needle) >= 0 ||
          x.id.indexOf(needle.replace(/\s+/g, '-')) >= 0;
      });
      if (t) { snapshot(); loadTemplate(t); agentLog('agent', 'Applied the "' + t.name + '" template.'); }
      else agentLog('agent', 'No template matches "' + cmd.params.name + '". Try: ' + T.TEMPLATES.map(function (x) { return x.name; }).join(', ') + '.');
      return;
    }
    snapshot();
    var res = P.applyAgentCommand(project, cmd, selectedIds);
    if (res.applied) {
      if (res.objectId) setSelection([res.objectId]);
      render(); saveSoon(); agentLog('agent', res.detail);
    } else agentLog('agent', res.detail || 'Could not run that here.');
  }
  $('btnAgentSend').addEventListener('click', runAgent);
  $('agentInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') runAgent(); });

  // --- AI Flows: run the steps for real and report what was produced ---
  function runFlowUI(flowId) {
    var result = P.runFlow(project, flowId);
    var out = $('flowOutput'); if (!out) return;
    var html = '<p><strong>' + result.name + '</strong></p>';
    result.warnings.forEach(function (w) { html += '<p class="note">⚠ ' + w + '</p>'; });
    result.steps.forEach(function (s) {
      html += '<p>' + (s.status === 'done' ? '✓' : '–') + ' ' + s.label + ' — ' + s.detail + '</p>';
    });
    result.outputs.forEach(function (o) { html += '<p>→ ' + o + '</p>'; });
    out.innerHTML = html;
    if (!project.objects.length) return;
    if (flowId === 'merch-launch') {
      download('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(E.projectToSVG(project, W.computeCharTransforms)), baseName() + '.svg');
      var cv = renderPresetCanvas(E.EXPORT_PRESETS.find(function (p) { return p.id === 'print'; }));
      download(cv.toDataURL('image/png'), baseName() + '-print-3600.png');
      var pdf = E.imageToPDF(cv.toDataURL('image/jpeg', 0.95), cv.width, cv.height, 300);
      var blob = new Blob([pdf], { type: 'application/pdf' });
      var url = URL.createObjectURL(blob);
      download(url, baseName() + '-print.pdf');
      setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
      $('btnDownloadAllMockups').click(); // all 10 mockups, same as the button
    } else if (flowId === 'etsy-listing') {
      var cv2 = renderPresetCanvas(E.EXPORT_PRESETS.find(function (p) { return p.id === 'etsy'; }));
      download(cv2.toDataURL('image/png'), baseName() + '-etsy-2000x2000.png');
    } else if (flowId === 'logo-pack') {
      download('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(E.projectToSVG(project, W.computeCharTransforms)), baseName() + '.svg');
      download(renderOffscreen(1000).toDataURL('image/png'), baseName() + '-logo-1000.png');
      download(renderOffscreen(1080).toDataURL('image/png'), baseName() + '-social-1080.png');
    }
    $('statusText').textContent = result.name + ' finished: ' + result.outputs.length + ' output(s).';
  }
  document.querySelectorAll('[data-flow]').forEach(function (b) {
    b.addEventListener('click', function () { runFlowUI(b.dataset.flow); });
  });

  // --- POD / marketplace integrations (BYOK key slots) ---
  function renderProviders() {
    var wrap = $('providerList'); if (!wrap) return;
    wrap.innerHTML = '';
    P.PROVIDERS.forEach(function (pv) {
      var card = document.createElement('div'); card.className = 'provider-card';
      var key = '';
      try { key = localStorage.getItem('printloop.key.' + pv.id) || ''; } catch (e) {}
      var head = document.createElement('div');
      head.innerHTML = '<strong>' + pv.name + '</strong> — ' + pv.tagline +
        '<br><span class="note">Export size: ' + pv.exportSize.label + '. API publish needs your own ' + pv.keyLabel + ' and a ' + pv.name + ' account — PrintLoop never publishes for you.</span>';
      card.appendChild(head);
      var label = document.createElement('label');
      label.textContent = pv.keyLabel + ' (stored only in this browser)';
      var inp = document.createElement('input');
      inp.type = 'password'; inp.value = key; inp.placeholder = 'Paste your key (optional)'; inp.autocomplete = 'off';
      inp.addEventListener('change', function () {
        try { localStorage.setItem('printloop.key.' + pv.id, inp.value); } catch (e) {}
        $('statusText').textContent = pv.name + ' key saved locally.';
      });
      label.appendChild(inp); card.appendChild(label);
      var payloadBtn = document.createElement('button'); payloadBtn.textContent = 'Build listing payload';
      payloadBtn.addEventListener('click', function () {
        var payload = P.buildListingPayload(project, pv.id);
        $('payloadPreview').textContent = 'Title: ' + payload.title + '\n\nTags: ' + payload.tags.join(', ') +
          '\n\nDescription:\n' + payload.description + '\n\nExport: ' + payload.exportSize.label + '\n\n' + payload.note;
      });
      card.appendChild(payloadBtn);
      var link = document.createElement('a');
      link.href = pv.uploadUrl; link.target = '_blank'; link.rel = 'noopener';
      link.textContent = 'Open ' + pv.name + ' upload page ↗';
      card.appendChild(link);
      wrap.appendChild(card);
    });
  }

  // --- social / ad export presets + captions ---
  function renderSocial() {
    var sel = $('socialSelect'); if (!sel) return;
    sel.innerHTML = '';
    P.SOCIAL_PRESETS.forEach(function (p) {
      var o = document.createElement('option'); o.value = p.id;
      o.textContent = p.platform + ' — ' + p.w + '×' + p.h; sel.appendChild(o);
    });
    updateSocialCaption();
  }
  function updateSocialCaption() {
    var cap = P.socialCaption(project, $('socialSelect').value);
    if (!cap) return;
    $('socialCaption').textContent = cap.caption + '\n\n' + cap.hashtags.join(' ');
  }
  $('socialSelect').addEventListener('change', updateSocialCaption);
  $('btnExportSocial').addEventListener('click', function () {
    var preset = P.socialPreset($('socialSelect').value); if (!preset) return;
    var cv = document.createElement('canvas'); cv.width = preset.w; cv.height = preset.h;
    var c = cv.getContext('2d');
    c.fillStyle = project.background || '#ffffff'; c.fillRect(0, 0, preset.w, preset.h);
    var design = renderOffscreen(Math.min(preset.w, preset.h));
    var s = Math.min(preset.w / design.width, preset.h / design.height);
    c.drawImage(design, (preset.w - design.width * s) / 2, (preset.h - design.height * s) / 2, design.width * s, design.height * s);
    download(cv.toDataURL('image/png'), baseName() + '-' + preset.id + '-' + preset.w + 'x' + preset.h + '.png');
    $('statusText').textContent = preset.platform + ' export at ' + preset.w + '×' + preset.h + '.';
  });

  // --- share-via-link (async share, NOT live cursors) ---
  $('btnCopyShareLink').addEventListener('click', function () {
    var enc = P.encodeShareLink(project);
    if (enc.tooLong) {
      alert('This design is too big to fit in a share link (' + enc.chars + ' characters). Export the project JSON instead.');
      return;
    }
    var url = window.location.href.split('#')[0] + enc.hash;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () {
        $('statusText').textContent = 'Share link copied — anyone opening it gets this design. Async share only: no live cursors.';
      });
    } else { $('shareLinkOut').value = url; }
  });
  $('btnImportShareLink').addEventListener('click', function () {
    var p = P.decodeShareLink($('shareLinkIn').value);
    if (!p) { alert('That link does not contain a valid PrintLoop design.'); return; }
    var errs = S.validateProject(p);
    if (errs.length) { alert('Invalid shared project: ' + errs.join('; ')); return; }
    snapshot(); projects.push(p); S.saveProject(p); setProject(p);
    $('statusText').textContent = 'Shared design imported: ' + p.name;
  });

  // --- AI text-to-vector (keyword path + BYOK path) ---
  $('btnTextToVector').addEventListener('click', function () {
    var kw = ($('vectorKeyword').value || '').trim();
    if (!kw) { $('aiStatus').textContent = 'Type a keyword first — star, heart, lightning, sun, moon…'; return; }
    var res = P.keywordToVector(kw);
    if (res.asset) {
      snapshot();
      var shape = P.assetToShape(res.asset, { x: project.width / 2, y: project.height / 2 });
      project.objects.push(shape); setSelection([shape.id]); render(); saveSoon();
      $('aiStatus').textContent = 'Offline keyword path: "' + kw + '" → original vector "' + res.asset.name + '" from the built-in library (already a vector — no generation involved).';
    } else {
      $('aiStatus').textContent = res.note;
    }
  });
  $('btnByokTextToVector').addEventListener('click', function () {
    var steps = P.byokTextToVectorSteps($('vectorKeyword').value || '');
    $('aiStatus').textContent = 'BYOK image path (needs your own key):\n' + steps.steps.join('\n');
  });

  // ---------- init ----------
  loadBrandKit();
  loadBundledFonts();
  renderAssetGrid();
  renderProviders();
  renderSocial();
  project = ensureProject();
  setProject(project);
  renderComments();
  // incoming share link: #p=<project> — import it as a new project
  try {
    if (typeof window !== 'undefined' && window.location && window.location.hash) {
      var shared = P.decodeShareLink(window.location.hash);
      if (shared && !projects.some(function (p) { return p.id === shared.id; })) {
        projects.push(shared); S.saveProject(shared); setProject(shared);
        $('statusText').textContent = 'Shared design opened: ' + shared.name + ' (async share — no live cursors).';
      }
    }
  } catch (e) { /* a bad share hash must never break startup */ }
  window.PrintLoop = { getProject: function () { return project; }, render: render, version: '1.0.0' };
})();
