/* PrintLoop MCP server test — scripted JSON-RPC session over stdio.
   Spawns mcp-server.js, sends initialize + tools/list + tools/call for every
   tool, and asserts the replies. Run: node tests/mcp-test.js */
'use strict';
var assert = require('assert');
var fs = require('fs');
var os = require('os');
var path = require('path');
var spawn = require('child_process').spawn;

var tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'printloop-mcp-'));
var env = Object.assign({}, process.env, { PRINTLOOP_PROJECTS_DIR: tmpDir });
var child = spawn('node', [path.join(__dirname, '..', 'mcp-server.js')], { env: env });

var out = '';
var passed = 0;
function check(name, fn) {
  try { fn(); passed++; console.log('PASS  ' + name); }
  catch (e) { console.log('FAIL  ' + name + ' — ' + e.message); process.exitCode = 1; }
}

var requests = [
  { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'mcp-test', version: '1.0' } } },
  { jsonrpc: '2.0', method: 'notifications/initialized' },
  { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
  { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'list_templates', arguments: {} } },
  { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'create_design', arguments: { name: 'MCP Test Tee', artboard: 'tee' } } },
  { jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'list_projects', arguments: {} } },
  { jsonrpc: '2.0', id: 6, method: 'tools/call', params: { name: 'export_svg', arguments: { id: '__CREATED__' } } },
  { jsonrpc: '2.0', id: 7, method: 'tools/call', params: { name: 'export_png', arguments: { id: '__CREATED__' } } },
  { jsonrpc: '2.0', id: 8, method: 'tools/call', params: { name: 'get_project', arguments: { id: '__CREATED__' } } },
  { jsonrpc: '2.0', id: 9, method: 'tools/call', params: { name: 'get_project', arguments: { id: 'does-not-exist' } } },
  { jsonrpc: '2.0', id: 10, method: 'tools/call', params: { name: 'no_such_tool', arguments: {} } },
  { jsonrpc: '2.0', id: 11, method: 'ping' }
];

var timer = setTimeout(function () {
  console.log('FAIL  MCP session timed out after 10s');
  child.kill();
  process.exit(1);
}, 10000);

child.stdout.setEncoding('utf8');
child.stdout.on('data', function (chunk) {
  out += chunk;
  var lines = out.split('\n').filter(function (l) { return l.trim(); });
  if (lines.length < 11) return; // wait for all 11 replies (notification gets none)
  clearTimeout(timer);
  child.kill();
  var replies = {};
  lines.forEach(function (l) {
    var r = JSON.parse(l);
    if (r.id !== null && r.id !== undefined) replies[r.id] = r;
  });
  function toolText(id) {
    var r = replies[id];
    assert.ok(r && !r.error, 'reply ' + id + ' error: ' + JSON.stringify(r && r.error));
    return JSON.parse(r.result.content[0].text);
  }

  check('initialize returns protocol version + server info', function () {
    assert.strictEqual(replies[1].result.protocolVersion, '2024-11-05');
    assert.strictEqual(replies[1].result.serverInfo.name, 'printloop-mcp');
  });
  check('tools/list exposes all 6 tools', function () {
    var names = replies[2].result.tools.map(function (t) { return t.name; });
    ['list_projects', 'get_project', 'create_design', 'export_png', 'export_svg', 'list_templates'].forEach(function (n) {
      assert.ok(names.indexOf(n) >= 0, 'missing tool ' + n);
    });
  });
  check('list_templates returns the real template list', function () {
    var t = toolText(3);
    assert.ok(t.count >= 30, 'templates=' + t.count);
    assert.ok(t.templates.some(function (x) { return x.category === 't-shirt'; }));
  });
  var createdId = null;
  check('create_design writes a real project JSON file', function () {
    var t = toolText(4);
    createdId = t.id;
    assert.ok(createdId && t.name === 'MCP Test Tee' && t.artboard === 'tee');
    assert.ok(fs.existsSync(path.join(tmpDir, createdId + '.json')), 'project file exists');
  });
  check('list_projects finds the created project', function () {
    var t = toolText(5);
    assert.strictEqual(t.count, 1);
    assert.strictEqual(t.projects[0].id, createdId);
  });
  check('export_svg returns real standalone SVG', function () {
    var t = toolText(6);
    assert.strictEqual(t.format, 'svg');
    assert.ok(t.svg.indexOf('<svg') === 0);
    assert.ok(t.svg.indexOf('viewBox="0 0 1200 1400"') >= 0, 'tee artboard size in SVG');
  });
  check('export_png is honest: returns SVG + note, never a fake raster PNG', function () {
    var t = toolText(7);
    assert.strictEqual(t.format, 'svg');
    assert.ok(t.note.indexOf('browser canvas') >= 0);
    assert.ok(Array.isArray(t.pngSizes) && t.pngSizes.length >= 7);
  });
  check('get_project round-trips the created design', function () {
    var t = toolText(8);
    assert.strictEqual(t.project.id, createdId);
    assert.strictEqual(t.project.name, 'MCP Test Tee');
    assert.deepStrictEqual(t.project.objects, []);
  });
  check('get_project on a missing id returns isError', function () {
    assert.strictEqual(replies[9].result.isError, true);
  });
  check('unknown tool returns isError', function () {
    assert.strictEqual(replies[10].result.isError, true);
  });
  check('ping replies', function () {
    assert.deepStrictEqual(replies[11].result, {});
  });

  // clean up the temp projects dir
  try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (e) {}
  console.log('\nMCP TEST ' + (process.exitCode ? 'FAILED' : 'PASSED') + ' — ' + passed + ' checks passed');
  process.exit(process.exitCode || 0);
});

// The create/get/export calls need the id from create_design (id 4), which
// only arrives after the session starts — so send the first 5 requests, then
// rewrite the rest once we know the id.
var sent = 0;
function send(line) { child.stdin.write(line + '\n'); sent++; }
requests.slice(0, 5).forEach(function (r) { send(JSON.stringify(r)); });
var poll = setInterval(function () {
  var lines = out.split('\n').filter(function (l) { return l.trim(); });
  var created = null;
  lines.forEach(function (l) {
    try {
      var r = JSON.parse(l);
      if (r.id === 4 && r.result) created = JSON.parse(r.result.content[0].text).id;
    } catch (e) {}
  });
  if (created && sent < requests.length) {
    clearInterval(poll);
    requests.slice(5).forEach(function (r) {
      var s = JSON.stringify(r).split('__CREATED__').join(created);
      send(s);
    });
  }
}, 100);
child.stderr.on('data', function (d) { console.error('MCP stderr: ' + d); });
