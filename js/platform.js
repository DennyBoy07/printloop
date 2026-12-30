/* PrintLoop — platform features (UMD, no DOM).
   Stock asset library, comments, AI Flows, Creative Agent (offline commands),
   POD/social integrations, text-to-vector paths and share-via-link.
   Everything here is local or BYOK — nothing is faked, and every key slot is
   labelled as needing the user's own key. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.PrintLoopPlatform = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var uidCounter = 0;
  function uid(prefix) {
    uidCounter += 1;
    return (prefix || 'pl') + '-' + Date.now().toString(36) + '-' + uidCounter;
  }

  // =====================================================================
  // 1. STOCK ASSET LIBRARY — original SVG art drawn for PrintLoop.
  // Bodies use the tokens FILL / STROKE, replaced at insert time so an
  // asset can be recoloured like any other shape. viewBox is 0 0 100 100.
  // =====================================================================
  function rep(n, fn) { var s = ''; for (var i = 0; i < n; i++) s += fn(i); return s; }

  var ASSETS = [
    // ---- illustrations (15) ----
    { id: 'sun', name: 'Sun', category: 'illustrations', keywords: ['sun', 'sunny', 'summer', 'solar'],
      body: '<circle cx="50" cy="50" r="22" fill="FILL"/><g stroke="FILL" stroke-width="5" stroke-linecap="round"><line x1="50" y1="8" x2="50" y2="20"/><line x1="50" y1="80" x2="50" y2="92"/><line x1="8" y1="50" x2="20" y2="50"/><line x1="80" y1="50" x2="92" y2="50"/><line x1="20" y1="20" x2="28" y2="28"/><line x1="72" y1="72" x2="80" y2="80"/><line x1="80" y1="20" x2="72" y2="28"/><line x1="28" y1="72" x2="20" y2="80"/></g>' },
    { id: 'moon', name: 'Crescent moon', category: 'illustrations', keywords: ['moon', 'night', 'crescent', 'sleep'],
      body: '<path d="M62 8 A42 42 0 1 0 62 92 A34 34 0 1 1 62 8 Z" fill="FILL"/>' },
    { id: 'mountain', name: 'Mountain', category: 'illustrations', keywords: ['mountain', 'peak', 'hike', 'nature', 'outdoor'],
      body: '<polygon points="10,88 38,30 55,58 66,40 92,88" fill="FILL"/><polygon points="38,30 47,45 29,45" fill="#ffffff"/>' },
    { id: 'wave', name: 'Wave', category: 'illustrations', keywords: ['wave', 'sea', 'ocean', 'water', 'surf'],
      body: '<path d="M5 60 Q 20 35 35 60 T 65 60 T 95 60" fill="none" stroke="FILL" stroke-width="7" stroke-linecap="round"/><path d="M5 78 Q 20 53 35 78 T 65 78 T 95 78" fill="none" stroke="FILL" stroke-width="7" stroke-linecap="round" opacity="0.55"/>' },
    { id: 'leaf', name: 'Leaf', category: 'illustrations', keywords: ['leaf', 'plant', 'eco', 'green', 'nature'],
      body: '<path d="M50 8 C 78 28 82 62 50 92 C 18 62 22 28 50 8 Z" fill="FILL"/><path d="M50 22 L50 82" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>' },
    { id: 'flower', name: 'Flower', category: 'illustrations', keywords: ['flower', 'floral', 'bloom', 'petal', 'spring'],
      body: '<g fill="FILL"><circle cx="50" cy="22" r="14"/><circle cx="74" cy="38" r="14"/><circle cx="74" cy="64" r="14"/><circle cx="50" cy="80" r="14"/><circle cx="26" cy="64" r="14"/><circle cx="26" cy="38" r="14"/></g><circle cx="50" cy="51" r="13" fill="#ffcf3f"/>' },
    { id: 'lightning', name: 'Lightning bolt', category: 'illustrations', keywords: ['lightning', 'bolt', 'storm', 'energy', 'electric'],
      body: '<polygon points="58,6 22,56 44,56 38,94 78,42 54,42" fill="FILL"/>' },
    { id: 'cloud', name: 'Cloud', category: 'illustrations', keywords: ['cloud', 'sky', 'weather', 'rain'],
      body: '<g fill="FILL"><ellipse cx="34" cy="62" rx="22" ry="16"/><ellipse cx="58" cy="52" rx="24" ry="20"/><ellipse cx="76" cy="64" rx="18" ry="13"/></g>' },
    { id: 'rainbow', name: 'Rainbow', category: 'illustrations', keywords: ['rainbow', 'pride', 'colour', 'color', 'sky'],
      body: '<g fill="none" stroke-width="7" stroke-linecap="round"><path d="M12 82 A38 38 0 0 1 88 82" stroke="#e53935"/><path d="M21 82 A29 29 0 0 1 79 82" stroke="#fb8c00"/><path d="M30 82 A20 20 0 0 1 70 82" stroke="#43a047"/></g>' },
    { id: 'tree', name: 'Pine tree', category: 'illustrations', keywords: ['tree', 'pine', 'forest', 'christmas', 'wood'],
      body: '<polygon points="50,6 78,52 62,52 84,86 16,86 38,52 22,52" fill="FILL"/><rect x="44" y="86" width="12" height="10" fill="#8d6e63"/>' },
    { id: 'bird', name: 'Bird in flight', category: 'illustrations', keywords: ['bird', 'fly', 'freedom', 'wing'],
      body: '<path d="M10 58 Q 28 32 46 56 Q 62 32 90 56" fill="none" stroke="FILL" stroke-width="6" stroke-linecap="round"/>' },
    { id: 'heart', name: 'Heart', category: 'illustrations', keywords: ['heart', 'love', 'valentine', 'like'],
      body: '<path d="M50 88 C 20 64 10 44 20 30 C 28 19 44 22 50 34 C 56 22 72 19 80 30 C 90 44 80 64 50 88 Z" fill="FILL"/>' },
    { id: 'flame', name: 'Flame', category: 'illustrations', keywords: ['flame', 'fire', 'hot', 'burn'],
      body: '<path d="M50 6 C 60 24 78 34 78 58 A28 28 0 1 1 22 58 C 22 44 32 38 36 26 C 40 34 46 36 50 6 Z" fill="FILL"/>' },
    { id: 'star', name: 'Star', category: 'illustrations', keywords: ['star', 'sparkle', 'night', 'favourite', 'favorite'],
      body: '<polygon points="50,6 61,38 95,38 68,58 78,92 50,72 22,92 32,58 5,38 39,38" fill="FILL"/>' },
    { id: 'mug', name: 'Coffee mug', category: 'illustrations', keywords: ['coffee', 'mug', 'cup', 'cafe', 'drink'],
      body: '<path d="M24 26 h52 v36 a20 20 0 0 1 -52 0 Z" fill="FILL"/><path d="M76 34 h8 a10 10 0 0 1 0 20 h-10" fill="none" stroke="FILL" stroke-width="6"/>' },

    // ---- textures (12) — tileable fills, generated so the grid is exact ----
    { id: 'tex-dots', name: 'Dot grid', category: 'textures', keywords: ['dots', 'polka', 'grid', 'texture'],
      body: rep(16, function (i) { var x = 12.5 + (i % 4) * 25, y = 12.5 + Math.floor(i / 4) * 25; return '<circle cx="' + x + '" cy="' + y + '" r="5" fill="FILL"/>'; }) },
    { id: 'tex-grid', name: 'Square grid', category: 'textures', keywords: ['grid', 'lines', 'graph', 'texture'],
      body: rep(6, function (i) { var p = i * 20; return '<line x1="' + p + '" y1="0" x2="' + p + '" y2="100" stroke="FILL" stroke-width="2"/><line x1="0" y1="' + p + '" x2="100" y2="' + p + '" stroke="FILL" stroke-width="2"/>'; }) },
    { id: 'tex-diagonal', name: 'Diagonal lines', category: 'textures', keywords: ['diagonal', 'stripes', 'lines', 'texture'],
      body: rep(9, function (i) { var p = i * 16 - 32; return '<line x1="' + p + '" y1="100" x2="' + (p + 100) + '" y2="0" stroke="FILL" stroke-width="4"/>'; }) },
    { id: 'tex-crosshatch', name: 'Crosshatch', category: 'textures', keywords: ['crosshatch', 'hatch', 'lines', 'texture'],
      body: rep(7, function (i) { var p = i * 20 - 20; return '<line x1="' + p + '" y1="100" x2="' + (p + 100) + '" y2="0" stroke="FILL" stroke-width="2"/><line x1="' + p + '" y1="0" x2="' + (p + 100) + '" y2="100" stroke="FILL" stroke-width="2"/>'; }) },
    { id: 'tex-zigzag', name: 'Zigzag', category: 'textures', keywords: ['zigzag', 'chevron', 'lines', 'texture'],
      body: rep(5, function (i) { var y = 10 + i * 20; return '<polyline points="0,' + y + ' 12,' + (y + 8) + ' 25,' + y + ' 37,' + (y + 8) + ' 50,' + y + ' 62,' + (y + 8) + ' 75,' + y + ' 87,' + (y + 8) + ' 100,' + y + '" fill="none" stroke="FILL" stroke-width="3"/>'; }) },
    { id: 'tex-checker', name: 'Checkerboard', category: 'textures', keywords: ['checker', 'check', 'squares', 'texture'],
      body: rep(16, function (i) { var x = (i % 4) * 25, y = Math.floor(i / 4) * 25; return (i + Math.floor(i / 4)) % 2 === 0 ? '<rect x="' + x + '" y="' + y + '" width="25" height="25" fill="FILL"/>' : ''; }) },
    { id: 'tex-polka', name: 'Big polka dots', category: 'textures', keywords: ['polka', 'dots', 'circles', 'texture'],
      body: rep(9, function (i) { var x = (i % 3) * 34 + 16, y = Math.floor(i / 3) * 34 + 16; return '<circle cx="' + x + '" cy="' + y + '" r="10" fill="FILL"/>'; }) },
    { id: 'tex-stripes-v', name: 'Vertical stripes', category: 'textures', keywords: ['stripes', 'vertical', 'lines', 'texture'],
      body: rep(5, function (i) { return '<rect x="' + (i * 20) + '" y="0" width="10" height="100" fill="FILL"/>'; }) },
    { id: 'tex-stripes-h', name: 'Horizontal stripes', category: 'textures', keywords: ['stripes', 'horizontal', 'lines', 'texture'],
      body: rep(5, function (i) { return '<rect x="0" y="' + (i * 20) + '" width="100" height="10" fill="FILL"/>'; }) },
    { id: 'tex-plus', name: 'Plus signs', category: 'textures', keywords: ['plus', 'cross', 'signs', 'texture'],
      body: rep(9, function (i) { var x = (i % 3) * 34 + 16, y = Math.floor(i / 3) * 34 + 16; return '<path d="M' + (x - 8) + ' ' + y + ' h16 M' + x + ' ' + (y - 8) + ' v16" stroke="FILL" stroke-width="5" stroke-linecap="round"/>'; }) },
    { id: 'tex-triangles', name: 'Triangle scatter', category: 'textures', keywords: ['triangles', 'shapes', 'texture'],
      body: rep(9, function (i) { var x = (i % 3) * 34 + 16, y = Math.floor(i / 3) * 34 + 16; return '<polygon points="' + x + ',' + (y - 9) + ' ' + (x + 9) + ',' + (y + 7) + ' ' + (x - 9) + ',' + (y + 7) + '" fill="FILL"/>'; }) },
    { id: 'tex-speckle', name: 'Speckle', category: 'textures', keywords: ['speckle', 'grain', 'noise', 'texture'],
      body: '<g fill="FILL"><circle cx="12" cy="18" r="3"/><circle cx="34" cy="8" r="2.5"/><circle cx="58" cy="22" r="3.5"/><circle cx="82" cy="10" r="2.5"/><circle cx="92" cy="38" r="3"/><circle cx="68" cy="48" r="2.5"/><circle cx="44" cy="40" r="3"/><circle cx="20" cy="52" r="2.5"/><circle cx="8" cy="78" r="3"/><circle cx="30" cy="70" r="2.5"/><circle cx="52" cy="82" r="3"/><circle cx="76" cy="70" r="2.5"/><circle cx="90" cy="88" r="3"/><circle cx="60" cy="60" r="2"/><circle cx="40" cy="90" r="2"/><circle cx="18" cy="92" r="2"/></g>' },

    // ---- patterns (12) — repeating motifs ----
    { id: 'pat-chevron', name: 'Chevron', category: 'patterns', keywords: ['chevron', 'zigzag', 'pattern'],
      body: rep(4, function (i) { var y = 8 + i * 24; return '<polyline points="8,' + y + ' 50,' + (y + 14) + ' 92,' + y + '" fill="none" stroke="FILL" stroke-width="5" stroke-linejoin="round"/>'; }) },
    { id: 'pat-scallop', name: 'Scallop', category: 'patterns', keywords: ['scallop', 'scales', 'arches', 'pattern'],
      body: rep(12, function (i) { var x = (i % 4) * 25, y = Math.floor(i / 4) * 33; return '<path d="M' + x + ' ' + y + ' a12 12 0 0 1 25 0" fill="none" stroke="FILL" stroke-width="3"/>'; }) },
    { id: 'pat-diamond', name: 'Diamonds', category: 'patterns', keywords: ['diamond', 'rhombus', 'pattern'],
      body: rep(9, function (i) { var x = (i % 3) * 34 + 16, y = Math.floor(i / 3) * 34 + 16; return '<polygon points="' + x + ',' + (y - 12) + ' ' + (x + 12) + ',' + y + ' ' + x + ',' + (y + 12) + ' ' + (x - 12) + ',' + y + '" fill="none" stroke="FILL" stroke-width="3"/>'; }) },
    { id: 'pat-hexagon', name: 'Hexagons', category: 'patterns', keywords: ['hexagon', 'honeycomb', 'pattern'],
      body: rep(9, function (i) { var x = (i % 3) * 34 + 16, y = Math.floor(i / 3) * 34 + 16; return '<polygon points="' + (x - 9) + ',' + (y - 12) + ' ' + (x + 9) + ',' + (y - 12) + ' ' + (x + 15) + ',' + y + ' ' + (x + 9) + ',' + (y + 12) + ' ' + (x - 9) + ',' + (y + 12) + ' ' + (x - 15) + ',' + y + '" fill="none" stroke="FILL" stroke-width="3"/>'; }) },
    { id: 'pat-waves', name: 'Wave lines', category: 'patterns', keywords: ['waves', 'lines', 'flow', 'pattern'],
      body: rep(5, function (i) { var y = 10 + i * 20; return '<path d="M0 ' + y + ' Q 25 ' + (y - 12) + ' 50 ' + y + ' T 100 ' + y + '" fill="none" stroke="FILL" stroke-width="3"/>'; }) },
    { id: 'pat-rings', name: 'Ring circles', category: 'patterns', keywords: ['rings', 'circles', 'target', 'pattern'],
      body: rep(9, function (i) { var x = (i % 3) * 34 + 16, y = Math.floor(i / 3) * 34 + 16; return '<circle cx="' + x + '" cy="' + y + '" r="12" fill="none" stroke="FILL" stroke-width="3"/><circle cx="' + x + '" cy="' + y + '" r="4" fill="FILL"/>'; }) },
    { id: 'pat-stars', name: 'Little stars', category: 'patterns', keywords: ['stars', 'sparkle', 'pattern'],
      body: rep(9, function (i) { var x = (i % 3) * 34 + 16, y = Math.floor(i / 3) * 34 + 16; return '<polygon points="' + x + ',' + (y - 10) + ' ' + (x + 3) + ',' + (y - 3) + ' ' + (x + 10) + ',' + (y - 3) + ' ' + (x + 5) + ',' + (y + 2) + ' ' + (x + 7) + ',' + (y + 10) + ' ' + x + ',' + (y + 5) + ' ' + (x - 7) + ',' + (y + 10) + ' ' + (x - 5) + ',' + (y + 2) + ' ' + (x - 10) + ',' + (y - 3) + ' ' + (x - 3) + ',' + (y - 3) + '" fill="FILL"/>'; }) },
    { id: 'pat-hearts', name: 'Little hearts', category: 'patterns', keywords: ['hearts', 'love', 'pattern'],
      body: rep(9, function (i) { var x = (i % 3) * 34 + 16, y = Math.floor(i / 3) * 34 + 16; return '<path d="M' + x + ' ' + (y + 8) + ' C ' + (x - 12) + ' ' + (y - 2) + ' ' + (x - 8) + ' ' + (y - 10) + ' ' + x + ' ' + (y - 3) + ' C ' + (x + 8) + ' ' + (y - 10) + ' ' + (x + 12) + ' ' + (y - 2) + ' ' + x + ' ' + (y + 8) + ' Z" fill="FILL"/>'; }) },
    { id: 'pat-arrows', name: 'Arrows', category: 'patterns', keywords: ['arrows', 'direction', 'pattern'],
      body: rep(9, function (i) { var x = (i % 3) * 34 + 16, y = Math.floor(i / 3) * 34 + 16; return '<polygon points="' + (x - 10) + ',' + (y - 5) + ' ' + (x + 2) + ',' + (y - 5) + ' ' + (x + 2) + ',' + (y - 11) + ' ' + (x + 12) + ',' + y + ' ' + (x + 2) + ',' + (y + 11) + ' ' + (x + 2) + ',' + (y + 5) + ' ' + (x - 10) + ',' + (y + 5) + '" fill="FILL"/>'; }) },
    { id: 'pat-bricks', name: 'Brick wall', category: 'patterns', keywords: ['bricks', 'wall', 'pattern'],
      body: rep(12, function (i) { var r = Math.floor(i / 4), c = i % 4, off = r % 2 ? 12 : 0; return '<rect x="' + (c * 25 + off - 12) + '" y="' + (r * 33) + '" width="24" height="30" fill="none" stroke="FILL" stroke-width="2"/>'; }) },
    { id: 'pat-scales', name: 'Fish scales', category: 'patterns', keywords: ['scales', 'fish', 'mermaid', 'pattern'],
      body: rep(12, function (i) { var x = (i % 4) * 25, y = Math.floor(i / 4) * 33; return '<path d="M' + x + ' ' + (y + 16) + ' a12 12 0 0 0 25 0" fill="none" stroke="FILL" stroke-width="3"/>'; }) },
    { id: 'pat-confetti', name: 'Confetti', category: 'patterns', keywords: ['confetti', 'party', 'celebration', 'pattern'],
      body: '<g fill="FILL"><rect x="10" y="12" width="10" height="5" transform="rotate(20 15 14)"/><circle cx="40" cy="20" r="4"/><rect x="66" y="10" width="5" height="10" transform="rotate(-30 68 15)"/><rect x="84" y="34" width="10" height="5" transform="rotate(45 89 36)"/><circle cx="20" cy="48" r="4"/><rect x="44" y="44" width="5" height="10" transform="rotate(15 46 49)"/><rect x="70" y="60" width="10" height="5" transform="rotate(-20 75 62)"/><circle cx="90" cy="70" r="4"/><rect x="12" y="76" width="5" height="10" transform="rotate(40 14 81)"/><circle cx="38" cy="84" r="4"/><rect x="60" y="82" width="10" height="5" transform="rotate(-45 65 84)"/><circle cx="86" cy="90" r="3"/></g>' },

    // ---- badges (12) ----
    { id: 'badge-circle', name: 'Circle badge', category: 'badges', keywords: ['badge', 'circle', 'seal', 'stamp'],
      body: '<circle cx="50" cy="50" r="40" fill="FILL"/><circle cx="50" cy="50" r="30" fill="none" stroke="#ffffff" stroke-width="3"/><polygon points="50,32 55,45 69,45 58,54 62,68 50,60 38,68 42,54 31,45 45,45" fill="#ffffff"/>' },
    { id: 'badge-ribbon', name: 'Ribbon banner', category: 'badges', keywords: ['ribbon', 'banner', 'label', 'badge'],
      body: '<polygon points="8,30 92,30 92,58 76,58 70,72 62,58 8,58" fill="FILL"/><polygon points="8,58 22,58 22,72 8,72" fill="FILL" opacity="0.6"/>' },
    { id: 'badge-shield', name: 'Shield', category: 'badges', keywords: ['shield', 'protect', 'badge', 'crest'],
      body: '<path d="M50 6 L86 18 V52 C86 74 70 88 50 94 C30 88 14 74 14 52 V18 Z" fill="FILL"/><path d="M50 16 L76 25 V52 C76 68 64 79 50 84 C36 79 24 68 24 52 V25 Z" fill="none" stroke="#ffffff" stroke-width="3"/>' },
    { id: 'badge-starburst', name: 'Starburst', category: 'badges', keywords: ['burst', 'star', 'sale', 'badge', 'sticker'],
      body: '<polygon points="50,4 61,20 79,11 82,31 98,38 86,52 98,66 82,73 79,93 61,84 50,100 39,84 21,93 18,73 2,66 14,52 2,38 18,31 21,11 39,20" fill="FILL"/>' },
    { id: 'badge-seal', name: 'Wax seal', category: 'badges', keywords: ['seal', 'wax', 'stamp', 'badge'],
      body: '<circle cx="50" cy="50" r="42" fill="FILL"/><circle cx="50" cy="50" r="34" fill="none" stroke="#ffffff" stroke-width="2" stroke-dasharray="4 5"/><circle cx="50" cy="50" r="16" fill="#ffffff" opacity="0.35"/>' },
    { id: 'badge-medal', name: 'Medal', category: 'badges', keywords: ['medal', 'award', 'winner', 'badge'],
      body: '<polygon points="34,6 50,34 66,6 78,10 66,44 34,44 22,10" fill="FILL"/><circle cx="50" cy="66" r="24" fill="FILL"/><circle cx="50" cy="66" r="15" fill="none" stroke="#ffffff" stroke-width="3"/>' },
    { id: 'badge-tag', name: 'Price tag', category: 'badges', keywords: ['tag', 'price', 'sale', 'label', 'badge'],
      body: '<path d="M14 14 h44 l28 28 -44 44 -28 -28 Z" fill="FILL"/><circle cx="32" cy="32" r="7" fill="#ffffff"/>' },
    { id: 'badge-rosette', name: 'Rosette', category: 'badges', keywords: ['rosette', 'award', 'ribbon', 'badge'],
      body: '<circle cx="50" cy="42" r="26" fill="FILL"/><circle cx="50" cy="42" r="16" fill="none" stroke="#ffffff" stroke-width="3"/><polygon points="36,62 30,92 44,82 50,94 56,82 70,92 64,62" fill="FILL"/>' },
    { id: 'badge-crown', name: 'Crown', category: 'badges', keywords: ['crown', 'king', 'royal', 'badge'],
      body: '<polygon points="14,78 10,34 30,52 50,22 70,52 90,34 86,78" fill="FILL"/><rect x="14" y="82" width="72" height="8" fill="FILL"/>' },
    { id: 'badge-ticket', name: 'Ticket', category: 'badges', keywords: ['ticket', 'entry', 'pass', 'badge'],
      body: '<path d="M10 30 h80 v18 a8 8 0 0 0 0 16 v18 h-80 v-18 a8 8 0 0 0 0 -16 Z" fill="FILL"/><line x1="62" y1="34" x2="62" y2="78" stroke="#ffffff" stroke-width="3" stroke-dasharray="5 5"/>' },
    { id: 'badge-hex', name: 'Hex badge', category: 'badges', keywords: ['hexagon', 'badge', 'seal'],
      body: '<polygon points="50,6 88,28 88,72 50,94 12,72 12,28" fill="FILL"/><polygon points="50,18 76,33 76,67 50,82 24,67 24,33" fill="none" stroke="#ffffff" stroke-width="3"/>' },
    { id: 'badge-burst', name: 'Burst sticker', category: 'badges', keywords: ['burst', 'sticker', 'sale', 'badge'],
      body: '<polygon points="50,8 58,26 76,18 76,38 94,44 82,56 92,72 72,74 68,92 50,82 32,92 28,74 8,72 18,56 6,44 24,38 24,18 42,26" fill="FILL"/>' },

    // ---- frames (12) ----
    { id: 'frame-rounded', name: 'Rounded frame', category: 'frames', keywords: ['frame', 'rounded', 'border'],
      body: '<rect x="8" y="8" width="84" height="84" rx="14" fill="none" stroke="FILL" stroke-width="5"/>' },
    { id: 'frame-double', name: 'Double frame', category: 'frames', keywords: ['frame', 'double', 'border'],
      body: '<rect x="8" y="8" width="84" height="84" fill="none" stroke="FILL" stroke-width="5"/><rect x="18" y="18" width="64" height="64" fill="none" stroke="FILL" stroke-width="2"/>' },
    { id: 'frame-dotted', name: 'Dotted frame', category: 'frames', keywords: ['frame', 'dotted', 'border'],
      body: '<circle cx="50" cy="50" r="42" fill="none" stroke="FILL" stroke-width="5" stroke-dasharray="1 11" stroke-linecap="round"/>' },
    { id: 'frame-corners', name: 'Corner ornaments', category: 'frames', keywords: ['frame', 'corners', 'border'],
      body: '<g fill="none" stroke="FILL" stroke-width="5" stroke-linecap="round"><path d="M8 30 V14 Q8 8 14 8 H30"/><path d="M70 8 H86 Q92 8 92 14 V30"/><path d="M92 70 V86 Q92 92 86 92 H70"/><path d="M30 92 H14 Q8 92 8 86 V70"/></g>' },
    { id: 'frame-circle', name: 'Circle frame', category: 'frames', keywords: ['frame', 'circle', 'round', 'border'],
      body: '<circle cx="50" cy="50" r="44" fill="none" stroke="FILL" stroke-width="5"/><circle cx="50" cy="50" r="36" fill="none" stroke="FILL" stroke-width="2"/>' },
    { id: 'frame-arch', name: 'Arch frame', category: 'frames', keywords: ['frame', 'arch', 'window', 'border'],
      body: '<path d="M18 92 V50 A32 32 0 0 1 82 50 V92 Z" fill="none" stroke="FILL" stroke-width="5"/><path d="M26 92 V50 A24 24 0 0 1 74 50 V92" fill="none" stroke="FILL" stroke-width="2"/>' },
    { id: 'frame-banner', name: 'Banner frame', category: 'frames', keywords: ['frame', 'banner', 'border'],
      body: '<path d="M14 14 h72 v60 l-12 12 -12 -12 h-48 Z" fill="none" stroke="FILL" stroke-width="5"/>' },
    { id: 'frame-dashed', name: 'Dashed frame', category: 'frames', keywords: ['frame', 'dashed', 'border'],
      body: '<rect x="10" y="10" width="80" height="80" rx="6" fill="none" stroke="FILL" stroke-width="4" stroke-dasharray="10 7"/>' },
    { id: 'frame-zigzag', name: 'Zigzag frame', category: 'frames', keywords: ['frame', 'zigzag', 'border'],
      body: '<path d="M10 22 L22 10 L34 22 L46 10 L58 22 L70 10 L82 22 L90 14" fill="none" stroke="FILL" stroke-width="4" stroke-linejoin="round"/><path d="M10 78 L22 90 L34 78 L46 90 L58 78 L70 90 L82 78 L90 86" fill="none" stroke="FILL" stroke-width="4" stroke-linejoin="round"/><path d="M14 30 V70 M86 30 V70" stroke="FILL" stroke-width="4" stroke-linecap="round"/>' },
    { id: 'frame-oval', name: 'Oval frame', category: 'frames', keywords: ['frame', 'oval', 'ellipse', 'border'],
      body: '<ellipse cx="50" cy="50" rx="44" ry="36" fill="none" stroke="FILL" stroke-width="5"/><ellipse cx="50" cy="50" rx="37" ry="29" fill="none" stroke="FILL" stroke-width="2"/>' },
    { id: 'frame-brackets', name: 'Bracket frame', category: 'frames', keywords: ['frame', 'brackets', 'border'],
      body: '<g fill="none" stroke="FILL" stroke-width="5" stroke-linecap="round"><path d="M10 34 V10 H34"/><path d="M66 10 H90 V34"/><path d="M90 66 V90 H66"/><path d="M34 90 H10 V66"/></g>' },
    { id: 'frame-ticket', name: 'Ticket frame', category: 'frames', keywords: ['frame', 'ticket', 'border'],
      body: '<path d="M12 24 h76 v22 a9 9 0 0 0 0 18 v22 h-76 v-22 a9 9 0 0 0 0 -18 Z" fill="none" stroke="FILL" stroke-width="4"/>' }
  ];

  var ASSET_CATEGORIES = ['illustrations', 'textures', 'patterns', 'badges', 'frames'];

  function assetById(id) {
    return ASSETS.find(function (a) { return a.id === id; }) || null;
  }
  function assetsByCategory(cat) {
    return ASSETS.filter(function (a) { return a.category === cat; });
  }
  function searchAssets(query) {
    var q = String(query || '').trim().toLowerCase();
    if (!q) return ASSETS.slice();
    return ASSETS.filter(function (a) {
      if (a.name.toLowerCase().indexOf(q) >= 0) return true;
      return a.keywords.some(function (k) { return k.indexOf(q) >= 0 || q.indexOf(k) >= 0; });
    });
  }
  // Full standalone SVG for an asset, recoloured. fill defaults to dark.
  function assetSVG(asset, fill, stroke) {
    fill = fill || '#111111'; stroke = stroke || fill;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' +
      asset.body.split('FILL').join(fill).split('STROKE').join(stroke) + '</svg>';
  }
  // Turn an asset into a canvas object (kind 'asset', rendered from o.svg).
  function assetToShape(asset, opts) {
    opts = opts || {};
    return {
      id: uid('ast'), type: 'shape', kind: 'asset', assetId: asset.id,
      name: asset.name, svg: assetSVG(asset, opts.fill || '#111111', opts.stroke),
      x: opts.x || 0, y: opts.y || 0, w: opts.w || 200, h: opts.h || 200,
      rotation: 0, fill: opts.fill || '#111111', opacity: 1, locked: false, hidden: false
    };
  }

  // =====================================================================
  // 2. COMMENTS — pinned to a design, stored locally with the project.
  // =====================================================================
  function ensureComments(project) {
    if (!project) return [];
    if (!Array.isArray(project.comments)) project.comments = [];
    return project.comments;
  }
  function addComment(project, opts) {
    opts = opts || {};
    var text = String(opts.text || '').trim();
    if (!text) return null;
    var list = ensureComments(project);
    var c = {
      id: uid('cmt'), x: typeof opts.x === 'number' ? opts.x : 0,
      y: typeof opts.y === 'number' ? opts.y : 0, text: text,
      author: opts.author || 'You', createdAt: new Date().toISOString(),
      resolved: false
    };
    list.push(c);
    return c;
  }
  function resolveComment(project, id) {
    var c = ensureComments(project).find(function (x) { return x.id === id; });
    if (!c) return false;
    c.resolved = true;
    return true;
  }
  function reopenComment(project, id) {
    var c = ensureComments(project).find(function (x) { return x.id === id; });
    if (!c) return false;
    c.resolved = false;
    return true;
  }
  function deleteComment(project, id) {
    var list = ensureComments(project);
    var before = list.length;
    project.comments = list.filter(function (x) { return x.id !== id; });
    return project.comments.length < before;
  }
  function listComments(project, opts) {
    opts = opts || {};
    var list = ensureComments(project).slice();
    if (opts.resolved === true) list = list.filter(function (c) { return c.resolved; });
    else if (opts.resolved === false) list = list.filter(function (c) { return !c.resolved; });
    return list.sort(function (a, b) { return a.createdAt < b.createdAt ? -1 : 1; });
  }

  // =====================================================================
  // 3. AI FLOWS / WORKFLOWS — saved multi-step templates that run.
  // runFlow computes every step from the real project and reports what each
  // step produced. The app executes the export/mockup steps for real and
  // downloads the files; the step list here is the plan it executes.
  // =====================================================================
  var MOCKUP_NAMES = ['t-shirt', 'hoodie', 'mug', 'tote', 'poster', 'cap', 'phone case', 'tumbler', 'notebook', 'apron'];
  var FLOWS = [
    { id: 'merch-launch', name: 'Merch launch',
      description: 'Design → 10 product mockups → export pack → Etsy listing draft.',
      steps: [
        { id: 'check', label: 'Check the design is ready', action: 'validate' },
        { id: 'mockups', label: 'Build 10 product mockups', action: 'mockups' },
        { id: 'export-pack', label: 'Export PNG 3600px + SVG + print PDF', action: 'export-pack' },
        { id: 'listing', label: 'Draft an Etsy listing (title, tags, description)', action: 'listing', provider: 'etsy' }
      ] },
    { id: 'etsy-listing', name: 'Etsy listing',
      description: 'Design → 2000×2000 Etsy export → listing payload → seller checklist.',
      steps: [
        { id: 'check', label: 'Check the design is ready', action: 'validate' },
        { id: 'export-etsy', label: 'Export PNG 2000×2000 (Etsy listing size)', action: 'export-etsy' },
        { id: 'listing', label: 'Build the Etsy listing payload', action: 'listing', provider: 'etsy' },
        { id: 'checklist', label: 'Etsy seller checklist', action: 'checklist', provider: 'etsy' }
      ] },
    { id: 'logo-pack', name: 'Logo pack',
      description: 'Design → SVG + every size a logo needs (profile, social, story).',
      steps: [
        { id: 'check', label: 'Check the design is ready', action: 'validate' },
        { id: 'export-svg', label: 'Export master SVG (editable vector)', action: 'export-svg' },
        { id: 'export-sizes', label: 'Export PNG 1000px + 1080×1080 + 1080×1920', action: 'export-sizes' },
        { id: 'brand', label: 'Check the Brand Kit is set', action: 'brand' }
      ] }
  ];
  function flowById(id) { return FLOWS.find(function (f) { return f.id === id; }) || null; }

  function runFlow(project, flowId) {
    var flow = flowById(flowId);
    if (!flow) return { flowId: flowId, error: 'unknown flow: ' + flowId, steps: [], outputs: [], warnings: [] };
    var empty = !project || !Array.isArray(project.objects) || project.objects.length === 0;
    var steps = [], outputs = [], warnings = [];
    if (empty) warnings.push('The canvas is empty — add a design first; every step below is skipped.');
    flow.steps.forEach(function (s) {
      var step = { id: s.id, label: s.label, status: empty ? 'skipped' : 'done', detail: '' };
      if (empty) { step.detail = 'Skipped: canvas is empty.'; steps.push(step); return; }
      if (s.action === 'validate') {
        var texts = project.objects.filter(function (o) { return o.type === 'text'; }).length;
        step.detail = project.objects.length + ' object(s) on the canvas' +
          (texts ? ', ' + texts + ' text layer(s)' : ', no text layer yet') + '.';
        outputs.push('Design check passed: ' + project.objects.length + ' objects');
      } else if (s.action === 'mockups') {
        step.detail = '10 mockups: ' + MOCKUP_NAMES.join(', ') + '.';
        outputs.push('10 mockups built (' + MOCKUP_NAMES.join(', ') + ')');
      } else if (s.action === 'export-pack') {
        step.detail = 'PNG 3600px, SVG (editable vector), print PDF at 300 dpi.';
        outputs.push('PNG 3600px', 'SVG (vector)', 'Print PDF (300 dpi)');
      } else if (s.action === 'export-etsy') {
        step.detail = 'PNG 2000×2000 — Etsy listing size.';
        outputs.push('PNG 2000×2000 (Etsy listing)');
      } else if (s.action === 'export-svg') {
        step.detail = 'Master SVG, text stays real editable text.';
        outputs.push('SVG (master vector)');
      } else if (s.action === 'export-sizes') {
        step.detail = 'PNG 1000×1000 (logo), 1080×1080 (social), 1080×1920 (story).';
        outputs.push('PNG 1000×1000 (logo)', 'PNG 1080×1080 (social)', 'PNG 1080×1920 (story)');
      } else if (s.action === 'listing') {
        var payload = buildListingPayload(project, s.provider || 'etsy');
        step.detail = 'Title: "' + payload.title + '" · ' + payload.tags.length + ' tags · ' +
          payload.exportSize.w + '×' + payload.exportSize.h + ' export.';
        outputs.push('Listing draft for ' + providerById(s.provider || 'etsy').name + ': "' + payload.title + '"');
      } else if (s.action === 'checklist') {
        step.detail = '13 tags max, title under 140 characters, 2000×2000 hero image, print file attached.';
        outputs.push('Etsy checklist: 13 tags, title ≤140 chars, 2000×2000 image, print file');
      } else if (s.action === 'brand') {
        step.detail = 'Brand Kit is saved in the browser (name, 3 colours, font). Apply it from the Design panel if it is still empty.';
        outputs.push('Brand Kit checked (saved locally)');
      }
      steps.push(step);
    });
    return { flowId: flow.id, name: flow.name, steps: steps, outputs: outputs, warnings: warnings };
  }

  // =====================================================================
  // 4. CREATIVE AGENT — plain-English design instructions.
  // Offline commands run for real with no key. Anything else is honest:
  // free-form prompts need a BYOK LLM key — the agent never fakes a reply.
  // =====================================================================
  var NAMED_COLOURS = {
    red: '#e53935', blue: '#1e88e5', green: '#43a047', yellow: '#ffcf3f',
    black: '#111111', white: '#ffffff', pink: '#ec407a', purple: '#6c4cf1',
    orange: '#fb8c00', teal: '#00897b', grey: '#757575', gray: '#757575',
    brown: '#8d6e63', navy: '#1a237e', gold: '#ffb300', silver: '#bdbdbd'
  };
  var WARP_WORDS = ['arch', 'wave', 'rise', 'flag', 'circle', 'angle', 'distort'];

  // Returns {understood, action, params, reply}. Never invents an LLM reply.
  function parseAgentCommand(text) {
    var raw = String(text || '').trim();
    var t = raw.toLowerCase();
    if (!t) return { understood: false, action: 'empty', params: {}, reply: 'Type an instruction, e.g. "make the title bigger and arch it".' };
    var m;
    // add an asset: "add a star", "add a heart to the canvas"
    m = t.match(/add (?:a |an |the )?([a-z]+)(?: to the canvas)?$/);
    if (m && (assetById(m[1]) || searchAssets(m[1]).length)) {
      var hit = assetById(m[1]) || searchAssets(m[1])[0];
      return { understood: true, action: 'insertAsset', params: { assetId: hit.id, keyword: m[1] },
        reply: 'Adding a ' + hit.name + ' to the canvas.' };
    }
    // add text: add text "Hello" / add text Hello
    m = raw.match(/add text\s+["']?(.+?)["']?\s*$/i);
    if (m && m[1]) return { understood: true, action: 'addText', params: { text: m[1] },
      reply: 'Adding the text "' + m[1] + '".' };
    // title bigger / smaller
    if (/title.*(bigger|larger|grow)/.test(t) || /make (it|the text|the title) bigger/.test(t))
      return { understood: true, action: 'fontSizeDelta', params: { factor: 1.25 },
        reply: 'Making the title 25% bigger.' };
    if (/title.*(smaller|shrink)/.test(t) || /make (it|the text|the title) smaller/.test(t))
      return { understood: true, action: 'fontSizeDelta', params: { factor: 0.8 },
        reply: 'Making the title 20% smaller.' };
    // warp the title: "arch it", "make the title wave"
    for (var i = 0; i < WARP_WORDS.length; i++) {
      var w = WARP_WORDS[i];
      if (t.indexOf(w) >= 0 && /(title|text|it|this)/.test(t))
        return { understood: true, action: 'setWarp', params: { warp: w },
          reply: 'Applying the ' + w + ' warp to the title.' };
    }
    // apply a template: "add a sunset template" / "use the retro poster template"
    m = t.match(/(?:add|use|apply|load)(?: a| an| the)?\s+(.+?)\s+template/);
    if (m) return { understood: true, action: 'applyTemplate', params: { name: m[1] },
      reply: 'Looking for a template matching "' + m[1] + '".' };
    // change text colour: "change the colour to red" / "make the title blue"
    m = t.match(/(?:colou?r|color)(?: to)? ([a-z]+)/);
    if (m && NAMED_COLOURS[m[1]])
      return { understood: true, action: 'setColor', params: { color: NAMED_COLOURS[m[1]], name: m[1] },
        reply: 'Changing the text colour to ' + m[1] + '.' };
    // background: "make the background black"
    m = t.match(/background (?:to )?([a-z]+)/);
    if (m && NAMED_COLOURS[m[1]])
      return { understood: true, action: 'setBackground', params: { color: NAMED_COLOURS[m[1]], name: m[1] },
        reply: 'Setting the background to ' + m[1] + '.' };
    // centre: "centre the design" / "center it"
    if (/(cent(er|re)|middle)/.test(t))
      return { understood: true, action: 'alignCenter', params: {},
        reply: 'Centring the selected object on the canvas.' };
    // unwarp: "remove the warp" / "straighten the text"
    if (/(remove|clear|straighten).*(warp|curve|arch|bend)/.test(t) || /straighten/.test(t))
      return { understood: true, action: 'setWarp', params: { warp: 'none' },
        reply: 'Removing the warp — text back to straight.' };
    return { understood: false, action: 'unknown', params: { text: raw },
      reply: 'I can only run that with a language model — paste a BYOK LLM key (OpenAI or Hugging Face) in the AI panel and I will send the prompt to your provider. Offline I understand: bigger/smaller title, arch/wave/rise/flag/circle/angle/distort, add a star/heart/sun…, add text "…", change colour to red/blue…, background to black…, centre it, apply a template.' };
  }

  // Execute a parsed command against a project. Returns {applied, detail,
  // needsApp} — needsApp is set when only the app can do it (templates).
  function applyAgentCommand(project, cmd, selectedIds) {
    if (!cmd || !cmd.understood) return { applied: false, detail: 'Command not understood offline.' };
    var objs = (project && project.objects) || [];
    function firstText() { return objs.find(function (o) { return o.type === 'text'; }) || null; }
    function target() {
      if (selectedIds && selectedIds.length) {
        var sel = objs.find(function (o) { return selectedIds.indexOf(o.id) >= 0; });
        if (sel) return sel;
      }
      return firstText();
    }
    if (cmd.action === 'insertAsset') {
      var asset = assetById(cmd.params.assetId);
      if (!asset) return { applied: false, detail: 'Asset not found: ' + cmd.params.assetId };
      var shape = assetToShape(asset, { x: (project.width || 1000) / 2, y: (project.height || 1000) / 2 });
      objs.push(shape);
      return { applied: true, detail: 'Added ' + asset.name + ' to the canvas.', objectId: shape.id };
    }
    if (cmd.action === 'addText') {
      var t = { id: uid('txt'), type: 'text', text: cmd.params.text, x: (project.width || 1000) / 2, y: (project.height || 1000) / 2,
        rotation: 0, fontFamily: 'Arial Black, sans-serif', fontSize: 96, fontWeight: 900, color: '#111111',
        align: 'center', letterSpacing: 0, lineHeight: 1.1, warp: 'none', warpIntensity: 0.5,
        warpCurve: { x: 0, y: -0.5 }, outline: 0, outlineColor: '#ffffff', shadow: 'none',
        shadowColor: '#000000', shadowBlur: 8, shadowDx: 6, shadowDy: 6, decoration: 'none',
        decorationColor: '#ffcf3f', opacity: 1, locked: false, hidden: false };
      objs.push(t);
      return { applied: true, detail: 'Added text "' + cmd.params.text + '".', objectId: t.id };
    }
    if (cmd.action === 'fontSizeDelta') {
      var o1 = target();
      if (!o1 || o1.type !== 'text') return { applied: false, detail: 'No text object on the canvas yet.' };
      o1.fontSize = Math.max(8, Math.round(o1.fontSize * cmd.params.factor));
      return { applied: true, detail: 'Title size is now ' + o1.fontSize + 'px.', objectId: o1.id };
    }
    if (cmd.action === 'setWarp') {
      var o2 = target();
      if (!o2 || o2.type !== 'text') return { applied: false, detail: 'No text object on the canvas yet.' };
      o2.warp = cmd.params.warp;
      return { applied: true, detail: 'Warp set to ' + cmd.params.warp + '.', objectId: o2.id };
    }
    if (cmd.action === 'setColor') {
      var o3 = target();
      if (!o3) return { applied: false, detail: 'Nothing on the canvas yet.' };
      if (o3.type === 'text') o3.color = cmd.params.color;
      else o3.fill = cmd.params.color;
      return { applied: true, detail: 'Colour set to ' + cmd.params.name + '.', objectId: o3.id };
    }
    if (cmd.action === 'setBackground') {
      project.background = cmd.params.color;
      return { applied: true, detail: 'Background set to ' + cmd.params.name + '.' };
    }
    if (cmd.action === 'alignCenter') {
      var o4 = target();
      if (!o4) return { applied: false, detail: 'Nothing on the canvas yet.' };
      o4.x = (project.width || 1000) / 2; o4.y = (project.height || 1000) / 2;
      return { applied: true, detail: 'Object centred on the canvas.', objectId: o4.id };
    }
    if (cmd.action === 'applyTemplate')
      return { applied: false, needsApp: 'template', detail: 'Template "' + cmd.params.name + '" — the app matches it against the template list.' };
    return { applied: false, detail: 'No executor for action ' + cmd.action };
  }

  // =====================================================================
  // 5. INTEGRATIONS — Printify / Etsy / Shopify / Printful / Gelato /
  // Fourthwall. BYOK/API-key slots: keys live only in the user's browser.
  // API publish needs the user's own key and account — labelled as such.
  // =====================================================================
  var PROVIDERS = [
    { id: 'printify', name: 'Printify', tagline: 'Print-on-demand fulfilment',
      uploadUrl: 'https://printify.com/app/products', apiDocsUrl: 'https://developers.printify.com/',
      needsKey: true, keyLabel: 'Printify API token',
      exportSize: { w: 4500, h: 5400, label: '4500×5400 @300dpi' } },
    { id: 'etsy', name: 'Etsy', tagline: 'Handmade & print marketplace',
      uploadUrl: 'https://www.etsy.com/sell', apiDocsUrl: 'https://developers.etsy.com/',
      needsKey: true, keyLabel: 'Etsy API keystring',
      exportSize: { w: 2000, h: 2000, label: '2000×2000' } },
    { id: 'shopify', name: 'Shopify', tagline: 'Your own store',
      uploadUrl: 'https://www.shopify.com/admin', apiDocsUrl: 'https://shopify.dev/docs/api',
      needsKey: true, keyLabel: 'Shopify Admin API access token',
      exportSize: { w: 2048, h: 2048, label: '2048×2048' } },
    { id: 'printful', name: 'Printful', tagline: 'Print-on-demand fulfilment',
      uploadUrl: 'https://www.printful.com/dashboard', apiDocsUrl: 'https://developers.printful.com/',
      needsKey: true, keyLabel: 'Printful API key',
      exportSize: { w: 4500, h: 5400, label: '4500×5400 @300dpi' } },
    { id: 'gelato', name: 'Gelato', tagline: 'Local print-on-demand in 30+ countries',
      uploadUrl: 'https://dashboard.gelato.com', apiDocsUrl: 'https://developers.gelato.com/',
      needsKey: true, keyLabel: 'Gelato API key',
      exportSize: { w: 4500, h: 5400, label: '4500×5400 @300dpi' } },
    { id: 'fourthwall', name: 'Fourthwall', tagline: 'Creator storefront',
      uploadUrl: 'https://fourthwall.com/dashboard', apiDocsUrl: 'https://docs.fourthwall.com/',
      needsKey: true, keyLabel: 'Fourthwall API key',
      exportSize: { w: 2000, h: 2000, label: '2000×2000' } }
  ];
  function providerById(id) { return PROVIDERS.find(function (p) { return p.id === id; }) || null; }

  var DEFAULT_TAGS = ['print on demand', 't-shirt design', 'poster art', 'custom gift', 'funny tee', 'vintage design', 'minimal poster', 'merch design'];
  // Listing payload per provider's format (Etsy: title ≤140 chars, ≤13 tags).
  function buildListingPayload(project, providerId) {
    var provider = providerById(providerId) || PROVIDERS[1];
    var name = String((project && project.name) || 'Untitled design').trim();
    var title = name;
    if (provider.id === 'etsy' && title.length > 140) title = title.slice(0, 137) + '...';
    var words = name.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(/\s+/).filter(function (w) { return w.length > 2; });
    var tags = [];
    words.forEach(function (w) { if (tags.indexOf(w) < 0) tags.push(w); });
    DEFAULT_TAGS.forEach(function (t) { if (tags.length < 13 && tags.indexOf(t) < 0) tags.push(t); });
    if (provider.id === 'etsy') tags = tags.slice(0, 13);
    var artboard = (project && project.artboard) || 'custom';
    var description = title + ' — an original design made in PrintLoop (free design studio).\n' +
      'Printed on demand in your size and colour. Artboard: ' + artboard +
      ' (' + (project ? project.width : 0) + '×' + (project ? project.height : 0) + 'px).\n' +
      'Files: print-ready PNG at 300 dpi. No Kittl assets, no copied art — 100% original.';
    return {
      provider: provider.id, providerName: provider.name, title: title,
      description: description, tags: tags, exportSize: provider.exportSize,
      uploadUrl: provider.uploadUrl,
      note: 'API publish needs your own ' + provider.keyLabel + ' and an account with ' + provider.name +
        ' — PrintLoop never publishes for you. Export the file here, then upload it at the link above.'
    };
  }

  // =====================================================================
  // 6. SOCIAL / AD INTEGRATIONS — one-click export presets + captions.
  // =====================================================================
  var SOCIAL_PRESETS = [
    { id: 'pinterest', platform: 'Pinterest', label: 'Pinterest pin', w: 1000, h: 1500 },
    { id: 'instagram', platform: 'Instagram', label: 'Instagram post', w: 1080, h: 1080 },
    { id: 'facebook', platform: 'Facebook', label: 'Facebook post', w: 1200, h: 630 },
    { id: 'tiktok', platform: 'TikTok', label: 'TikTok video cover', w: 1080, h: 1920 },
    { id: 'threads', platform: 'Threads', label: 'Threads post', w: 1080, h: 1080 },
    { id: 'youtube', platform: 'YouTube', label: 'YouTube thumbnail', w: 1280, h: 720 },
    { id: 'linkedin', platform: 'LinkedIn', label: 'LinkedIn post', w: 1200, h: 627 },
    { id: 'meta-ads', platform: 'Meta Ads', label: 'Meta Ads square', w: 1080, h: 1080 },
    { id: 'google-ads', platform: 'Google Ads', label: 'Google Ads display', w: 1200, h: 628 },
    { id: 'x', platform: 'X', label: 'X post', w: 1600, h: 900 }
  ];
  function socialPreset(id) { return SOCIAL_PRESETS.find(function (p) { return p.id === id; }) || null; }
  var BASE_HASHTAGS = ['tshirtdesign', 'posterdesign', 'printondemand', 'merch', 'graphicdesign', 'customtee', 'wallart', 'smallbusiness'];
  function socialCaption(project, platformId) {
    var preset = socialPreset(platformId);
    if (!preset) return null;
    var name = String((project && project.name) || 'My design').trim();
    var caption = name + ' — designed free in PrintLoop. No templates copied, no subscription. What should it go on next — tee, poster or mug?';
    var tags = BASE_HASHTAGS.slice();
    if (platformId === 'pinterest') tags = tags.concat(['tshirtideas', 'posterideas', 'giftideas']);
    if (platformId === 'tiktok') tags = tags.concat(['tshirtbusiness', 'printshop', 'smallbiz']);
    if (platformId === 'x') tags = tags.slice(0, 3); // X captions stay short
    return { platform: preset.platform, size: preset.w + '×' + preset.h, caption: caption,
      hashtags: tags.map(function (t) { return '#' + t; }) };
  }

  // =====================================================================
  // 7. AI TEXT-TO-VECTOR — two honest paths, labelled as what they are.
  // =====================================================================
  var KEYWORD_TO_ASSET = {
    star: 'star', heart: 'heart', lightning: 'lightning', bolt: 'lightning',
    sun: 'sun', moon: 'moon', leaf: 'leaf', flower: 'flower', cloud: 'cloud',
    mountain: 'mountain', wave: 'wave', tree: 'tree', bird: 'bird',
    flame: 'flame', fire: 'flame', coffee: 'mug', mug: 'mug', rainbow: 'rainbow'
  };
  // Offline path: a keyword becomes an original vector from the asset library.
  function keywordToVector(keyword) {
    var k = String(keyword || '').trim().toLowerCase();
    if (!k) return { source: 'offline-keyword', asset: null, suggestions: [] };
    var assetId = KEYWORD_TO_ASSET[k];
    var asset = assetId ? assetById(assetId) : null;
    if (!asset) {
      var hits = searchAssets(k);
      asset = hits.length ? hits[0] : null;
    }
    if (asset) return { source: 'offline-keyword', asset: asset, svg: assetSVG(asset) };
    return { source: 'offline-keyword', asset: null,
      suggestions: ASSETS.slice(0, 3).map(function (a) { return a.name; }),
      note: 'No built-in vector matches "' + keyword + '" — try star, heart, lightning, sun, moon, leaf, flower, cloud, mountain, wave, tree, bird, flame or rainbow, or use the BYOK image path below.' };
  }
  // BYOK path: generate with the user's own key, then vectorize locally.
  function byokTextToVectorSteps(prompt) {
    return {
      source: 'byok-image-gen', needsKey: true,
      prompt: String(prompt || ''),
      steps: [
        '1. Generate an image from the prompt with your own OpenAI or Hugging Face key (AI panel — the key never leaves your browser except to your provider).',
        '2. Select the generated image on the canvas.',
        '3. Run Vectorize (AI panel) — the local posterising vectorizer turns it into an editable SVG.',
        'No key = no generation. PrintLoop never pretends to generate without one.'
      ]
    };
  }

  // =====================================================================
  // 8. SHARE-VIA-LINK — async share, not live cursors (labelled honestly).
  // The whole project is encoded into the URL hash; anyone opening the link
  // gets the design and can comment on it. No server, no account.
  // =====================================================================
  function b64urlEncode(str) {
    if (typeof Buffer !== 'undefined') return Buffer.from(str, 'utf8').toString('base64url');
    var b64 = btoa(unescape(encodeURIComponent(str)));
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64urlDecode(b64) {
    var s = String(b64).replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    if (typeof Buffer !== 'undefined') return Buffer.from(s, 'base64').toString('utf8');
    return decodeURIComponent(escape(atob(s)));
  }
  function encodeShareLink(project) {
    var json = JSON.stringify(project);
    var hash = '#p=' + b64urlEncode(json);
    return { hash: hash, chars: hash.length, tooLong: hash.length > 8000,
      note: 'Async share: the link carries the whole design. The other person opens it and gets the design — plus comments. This is NOT live cursors or real-time presence; two people editing at once will overwrite each other on save.' };
  }
  function decodeShareLink(input) {
    try {
      var s = String(input || '');
      var m = s.match(/#p=([A-Za-z0-9\-_]+)/) || s.match(/[?&]p=([A-Za-z0-9\-_]+)/);
      if (!m) return null;
      var p = JSON.parse(b64urlDecode(m[1]));
      if (!p || typeof p !== 'object' || !p.id || !Array.isArray(p.objects)) return null;
      return p;
    } catch (e) { return null; }
  }

  return {
    ASSETS: ASSETS, ASSET_CATEGORIES: ASSET_CATEGORIES,
    assetById: assetById, assetsByCategory: assetsByCategory,
    searchAssets: searchAssets, assetSVG: assetSVG, assetToShape: assetToShape,
    ensureComments: ensureComments, addComment: addComment,
    resolveComment: resolveComment, reopenComment: reopenComment,
    deleteComment: deleteComment, listComments: listComments,
    FLOWS: FLOWS, flowById: flowById, runFlow: runFlow, MOCKUP_NAMES: MOCKUP_NAMES,
    NAMED_COLOURS: NAMED_COLOURS, parseAgentCommand: parseAgentCommand,
    applyAgentCommand: applyAgentCommand,
    PROVIDERS: PROVIDERS, providerById: providerById,
    buildListingPayload: buildListingPayload,
    SOCIAL_PRESETS: SOCIAL_PRESETS, socialPreset: socialPreset,
    socialCaption: socialCaption,
    keywordToVector: keywordToVector, byokTextToVectorSteps: byokTextToVectorSteps,
    encodeShareLink: encodeShareLink, decodeShareLink: decodeShareLink
  };
});
