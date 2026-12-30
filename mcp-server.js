#!/usr/bin/env node
/* PrintLoop MCP server — stdio JSON-RPC 2.0 (Model Context Protocol).
   Exposes real tools over the project JSON files in PRINTLOOP_PROJECTS_DIR
   (default ./projects) plus the built-in template list:
     list_projects, get_project, create_design, export_png, export_svg,
     list_templates
   export_png: PNG rasterisation needs a browser canvas, so this tool returns
   the exact SVG the PrintLoop app rasterises into PNG, labelled honestly as
   SVG with a note — it never pretends a raster PNG was produced.
   Usage with Claude / Codex (see README "MCP connector" section):
     add this file as an MCP server with command `node` and
     args ["<path>/mcp-server.js"], env PRINTLOOP_PROJECTS_DIR=<folder>.
   Run: node mcp-server.js
*/
'use strict';
var fs = require('fs');
var path = require('path');

var Store = require('./js/store.js');
var Export = require('./js/export.js');
var Warp = require('./js/warp.js');
var Templates = require('./js/templates.js');
var Platform = require('./js/platform.js');

var PROJECTS_DIR = process.env.PRINTLOOP_PROJECTS_DIR || path.join(__dirname, 'projects');

function projectFile(id) {
  var safe = String(id).replace(/[^A-Za-z0-9._-]/g, '');
  return path.join(PROJECTS_DIR, safe + '.json');
}
function readProject(id) {
  var file = projectFile(id);
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}
function listProjectFiles() {
  if (!fs.existsSync(PROJECTS_DIR)) return [];
  return fs.readdirSync(PROJECTS_DIR).filter(function (f) { return /\.json$/.test(f); });
}

var TOOLS = [
  { name: 'list_projects', description: 'List all PrintLoop projects saved as JSON files in the projects folder.',
    inputSchema: { type: 'object', properties: {} } },
  { name: 'get_project', description: 'Read one PrintLoop project (full JSON) by its id.',
    inputSchema: { type: 'object', properties: { id: { type: 'string', description: 'Project id' } }, required: ['id'] } },
  { name: 'create_design', description: 'Create a new PrintLoop design (project) from a name and an artboard preset, saved as a JSON file.',
    inputSchema: { type: 'object', properties: {
      name: { type: 'string' },
      artboard: { type: 'string', description: 'Artboard id: tee, poster, logo, social, story, mug, sticker, label' }
    }, required: ['name'] } },
  { name: 'export_png', description: 'Export a project for PNG use. PNG rasterisation needs a browser canvas, so this returns the exact SVG the PrintLoop app rasterises into PNG, plus the export sizes — labelled honestly, never a fake raster PNG.',
    inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] } },
  { name: 'export_svg', description: 'Export a project as standalone SVG (text stays real editable text, warped text per-character).',
    inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] } },
  { name: 'list_templates', description: 'List PrintLoop\'s original design templates (id, name, category, artboard).',
    inputSchema: { type: 'object', properties: {} } }
];

function toolResult(obj) {
  return { content: [{ type: 'text', text: JSON.stringify(obj, null, 2) }] };
}
function toolError(msg) {
  return { content: [{ type: 'text', text: msg }], isError: true };
}

function callTool(name, args) {
  args = args || {};
  if (name === 'list_projects') {
    var list = listProjectFiles().map(function (f) {
      try {
        var p = JSON.parse(fs.readFileSync(path.join(PROJECTS_DIR, f), 'utf8'));
        return { id: p.id, name: p.name, artboard: p.artboard, objects: (p.objects || []).length, updatedAt: p.updatedAt || null };
      } catch (e) { return { file: f, error: 'unreadable: ' + e.message }; }
    });
    return toolResult({ projects: list, count: list.length, dir: PROJECTS_DIR });
  }
  if (name === 'get_project') {
    if (!args.id) return toolError('get_project needs an id');
    var p = readProject(args.id);
    if (!p) return toolError('no project with id ' + args.id);
    return toolResult({ project: p });
  }
  if (name === 'create_design') {
    var proj = Store.newProject(args.name || 'Untitled design', args.artboard || 'tee');
    var errs = Store.validateProject(proj);
    if (errs.length) return toolError('created project failed validation: ' + errs.join('; '));
    if (!fs.existsSync(PROJECTS_DIR)) fs.mkdirSync(PROJECTS_DIR, { recursive: true });
    fs.writeFileSync(projectFile(proj.id), JSON.stringify(proj, null, 2));
    return toolResult({ id: proj.id, name: proj.name, artboard: proj.artboard, width: proj.width, height: proj.height, file: projectFile(proj.id) });
  }
  if (name === 'export_png' || name === 'export_svg') {
    if (!args.id) return toolError(name + ' needs an id');
    var pr = readProject(args.id);
    if (!pr) return toolError('no project with id ' + args.id);
    var svg = Export.projectToSVG(pr, Warp.computeCharTransforms);
    if (name === 'export_svg') return toolResult({ id: pr.id, format: 'svg', svg: svg });
    return toolResult({
      id: pr.id, format: 'svg',
      svg: svg,
      note: 'PNG rasterisation needs a browser canvas, so no raster PNG is produced here. This is the exact SVG the PrintLoop app rasterises into PNG (Export → PNG, up to 5400px) — convert it with any SVG→PNG tool, or open the project in PrintLoop.',
      pngSizes: Export.EXPORT_PRESETS.map(function (x) { return { id: x.id, w: x.w, h: x.h || null }; })
    });
  }
  if (name === 'list_templates') {
    return toolResult({ templates: Templates.TEMPLATES.map(function (t) {
      return { id: t.id, name: t.name, category: t.category, artboard: t.artboard };
    }), count: Templates.TEMPLATES.length });
  }
  return toolError('unknown tool: ' + name);
}

function handle(req) {
  if (!req || typeof req !== 'object' || req.jsonrpc !== '2.0') return null;
  var isNotification = !('id' in req);
  function reply(result, error) {
    if (isNotification) return null;
    var out = { jsonrpc: '2.0', id: req.id };
    if (error) out.error = error; else out.result = result;
    return out;
  }
  if (req.method === 'initialize') {
    return reply({
      protocolVersion: '2024-11-05',
      capabilities: { tools: {} },
      serverInfo: { name: 'printloop-mcp', version: '1.0.0' }
    });
  }
  if (req.method === 'notifications/initialized' || req.method === 'notifications/cancelled') return null;
  if (req.method === 'ping') return reply({});
  if (req.method === 'tools/list') return reply({ tools: TOOLS });
  if (req.method === 'tools/call') {
    var params = req.params || {};
    try {
      return reply(callTool(params.name, params.arguments || {}));
    } catch (e) {
      return reply(null, { code: -32603, message: 'tool failed: ' + e.message });
    }
  }
  return reply(null, { code: -32601, message: 'method not found: ' + req.method });
}

// ---- stdio loop: one JSON-RPC message per line ----
var buffer = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', function (chunk) {
  buffer += chunk;
  var idx;
  while ((idx = buffer.indexOf('\n')) >= 0) {
    var line = buffer.slice(0, idx).trim();
    buffer = buffer.slice(idx + 1);
    if (!line) continue;
    var res = null;
    try { res = handle(JSON.parse(line)); }
    catch (e) { res = { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'parse error: ' + e.message } }; }
    if (res) process.stdout.write(JSON.stringify(res) + '\n');
  }
});
process.stdin.on('end', function () { process.exit(0); });
