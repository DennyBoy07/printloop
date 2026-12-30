/* PrintLoop — built-in original templates (own designs, no Kittl assets). UMD. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.PrintLoopTemplates = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Template object format mirrors store.js objects, with positions relative to
  // artboard centre (0,0). The editor recentres them on load.
  var TEMPLATES = [
    {
      id: 'vintage-sun', name: 'Golden Hour Tee', category: 't-shirt', artboard: 'tee',
      bg: '#f7ead7',
      objects: [
        { type: 'shape', kind: 'ellipse', x: 0, y: -140, w: 420, h: 420, fill: '#e8a13c' },
        { type: 'shape', kind: 'rect', x: 0, y: 40, w: 520, h: 10, fill: '#c96f2e' },
        { type: 'text', text: 'GOLDEN HOUR', x: 0, y: 130, fontSize: 110, fontFamily: 'Georgia, serif', fontWeight: 700, color: '#7a3b12', warp: 'arch', warpIntensity: 0.45 },
        { type: 'text', text: 'CHASE THE LIGHT', x: 0, y: 260, fontSize: 44, fontFamily: 'Arial, sans-serif', fontWeight: 700, color: '#c96f2e', letterSpacing: 8 }
      ]
    },
    {
      id: 'wave-ride', name: 'Wave Rider', category: 't-shirt', artboard: 'tee',
      bg: '#0e2a3f',
      objects: [
        { type: 'text', text: 'RIDE THE', x: 0, y: -120, fontSize: 72, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#7fd4ff', warp: 'wave', warpIntensity: 0.6 },
        { type: 'text', text: 'WAVE', x: 0, y: 0, fontSize: 190, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#ffffff', warp: 'wave', warpIntensity: 0.35, shadow: 'drop', shadowColor: '#ff7a3d', shadowDx: 8, shadowDy: 8 },
        { type: 'text', text: 'EST. 2026 • OCEAN CLUB', x: 0, y: 170, fontSize: 36, fontFamily: 'Arial, sans-serif', fontWeight: 400, color: '#7fd4ff', letterSpacing: 6 }
      ]
    },
    {
      id: 'coffee-club', name: 'Coffee Club', category: 't-shirt', artboard: 'tee',
      bg: '#fff8ec',
      objects: [
        { type: 'text', text: 'FUELED BY', x: 0, y: -150, fontSize: 56, fontFamily: 'Georgia, serif', fontWeight: 400, color: '#6b4226', letterSpacing: 4 },
        { type: 'text', text: 'COFFEE', x: 0, y: -20, fontSize: 180, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#3b2314', warp: 'arch', warpIntensity: 0.3 },
        { type: 'shape', kind: 'ellipse', x: 0, y: 150, w: 300, h: 60, fill: '#c98a4b' },
        { type: 'text', text: 'AND GOOD VIBES', x: 0, y: 240, fontSize: 40, fontFamily: 'Arial, sans-serif', fontWeight: 700, color: '#6b4226', letterSpacing: 5 }
      ]
    },
    {
      id: 'mountain-badge', name: 'Summit Badge', category: 't-shirt', artboard: 'tee',
      bg: '#123524',
      objects: [
        { type: 'text', text: 'SUMMIT CLUB', x: 0, y: -190, fontSize: 64, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#f2e3c6', warp: 'circle', warpIntensity: 0.5 },
        { type: 'shape', kind: 'triangle', x: 0, y: 40, w: 380, h: 300, fill: '#e8b84b' },
        { type: 'text', text: 'EST. 1987', x: 0, y: 230, fontSize: 40, fontFamily: 'Georgia, serif', fontWeight: 700, color: '#f2e3c6', letterSpacing: 6 }
      ]
    },
    {
      id: 'retro-sunset', name: 'Retro Sunset Poster', category: 'poster', artboard: 'poster',
      bg: '#1b1035',
      objects: [
        { type: 'shape', kind: 'ellipse', x: 0, y: -300, w: 700, h: 700, fill: '#ff6b35' },
        { type: 'shape', kind: 'rect', x: 0, y: -120, w: 900, h: 14, fill: '#ffd23f' },
        { type: 'text', text: 'DRIVE', x: 0, y: 120, fontSize: 220, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#ffffff', warp: 'distort', warpIntensity: 0.5 },
        { type: 'text', text: 'INTO THE SUNSET', x: 0, y: 300, fontSize: 64, fontFamily: 'Georgia, serif', fontWeight: 400, color: '#ffd23f', letterSpacing: 10 },
        { type: 'text', text: 'A SUMMER ROAD TRIP • 2027', x: 0, y: 420, fontSize: 36, fontFamily: 'Arial, sans-serif', fontWeight: 400, color: '#b8a7e6', letterSpacing: 4 }
      ]
    },
    {
      id: 'gig-poster', name: 'Gig Night Poster', category: 'poster', artboard: 'poster',
      bg: '#0a0a0a',
      objects: [
        { type: 'text', text: 'LIVE', x: 0, y: -420, fontSize: 120, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#ff2e63', warp: 'flag', warpIntensity: 0.5 },
        { type: 'text', text: 'THE MIDNIGHT', x: 0, y: -220, fontSize: 110, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#ffffff' },
        { type: 'text', text: 'HOWLERS', x: 0, y: -80, fontSize: 190, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#08d9d6', warp: 'angle', warpIntensity: 0.4, shadow: 'block', shadowColor: '#ff2e63', shadowDx: 5, shadowDy: 5 },
        { type: 'shape', kind: 'rect', x: 0, y: 120, w: 700, h: 6, fill: '#ff2e63' },
        { type: 'text', text: 'FRI 14 AUG • THE BASEMENT • 8 PM', x: 0, y: 220, fontSize: 44, fontFamily: 'Arial, sans-serif', fontWeight: 700, color: '#eaeaea', letterSpacing: 3 },
        { type: 'text', text: 'TICKETS AT THE DOOR', x: 0, y: 320, fontSize: 40, fontFamily: 'Arial, sans-serif', fontWeight: 400, color: '#08d9d6', letterSpacing: 6 }
      ]
    },
    {
      id: 'botanical', name: 'Botanical Print', category: 'poster', artboard: 'poster',
      bg: '#f3efe4',
      objects: [
        { type: 'shape', kind: 'ellipse', x: -220, y: -260, w: 260, h: 260, fill: '#7a9b6d' },
        { type: 'shape', kind: 'ellipse', x: 220, y: -260, w: 260, h: 260, fill: '#a8b98a' },
        { type: 'shape', kind: 'ellipse', x: 0, y: -420, w: 200, h: 200, fill: '#5c7a52' },
        { type: 'text', text: 'GROW', x: 0, y: 60, fontSize: 200, fontFamily: 'Georgia, serif', fontWeight: 700, color: '#2e4a2a' },
        { type: 'text', text: 'WILD & FREE', x: 0, y: 220, fontSize: 56, fontFamily: 'Georgia, serif', fontWeight: 400, color: '#7a9b6d', letterSpacing: 12 },
        { type: 'text', text: 'BOTANICAL SOCIETY • No. 04', x: 0, y: 330, fontSize: 34, fontFamily: 'Arial, sans-serif', fontWeight: 400, color: '#8a8a7a', letterSpacing: 3 }
      ]
    },
    {
      id: 'peak-logo', name: 'Peak Outdoor Logo', category: 'logo', artboard: 'logo',
      bg: '#ffffff',
      objects: [
        { type: 'shape', kind: 'triangle', x: 0, y: -80, w: 420, h: 340, fill: '#1f4d3a' },
        { type: 'shape', kind: 'ellipse', x: 90, y: -180, w: 120, h: 120, fill: '#f2b705' },
        { type: 'text', text: 'PEAK', x: 0, y: 190, fontSize: 150, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#1f4d3a', letterSpacing: 6 },
        { type: 'text', text: 'OUTDOOR SUPPLY CO.', x: 0, y: 300, fontSize: 40, fontFamily: 'Arial, sans-serif', fontWeight: 700, color: '#6b7c72', letterSpacing: 8 }
      ]
    },
    {
      id: 'ember-logo', name: 'Ember Roast Logo', category: 'logo', artboard: 'logo',
      bg: '#2b1a12',
      objects: [
        { type: 'shape', kind: 'star', x: 0, y: -140, w: 220, h: 220, fill: '#ff8c42' },
        { type: 'text', text: 'EMBER', x: 0, y: 80, fontSize: 150, fontFamily: 'Georgia, serif', fontWeight: 700, color: '#f7ead7', warp: 'arch', warpIntensity: 0.25 },
        { type: 'text', text: 'ROASTERY', x: 0, y: 220, fontSize: 52, fontFamily: 'Arial, sans-serif', fontWeight: 400, color: '#ff8c42', letterSpacing: 14 }
      ]
    },
    {
      id: 'vinyl-sticker', name: 'Vinyl Vibes Sticker', category: 'sticker', artboard: 'sticker',
      bg: '#ffffff',
      objects: [
        { type: 'shape', kind: 'ellipse', x: 0, y: 0, w: 560, h: 560, fill: '#111111' },
        { type: 'shape', kind: 'ellipse', x: 0, y: 0, w: 380, h: 380, fill: '#ffcf3f' },
        { type: 'shape', kind: 'ellipse', x: 0, y: 0, w: 120, h: 120, fill: '#ffffff' },
        { type: 'text', text: 'GOOD', x: 0, y: -230, fontSize: 72, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#111111', warp: 'arch', warpIntensity: 0.6 },
        { type: 'text', text: 'VIBES', x: 0, y: 230, fontSize: 72, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#111111', warp: 'arch', warpIntensity: -0.6 }
      ]
    },
    {
      id: 'paws-sticker', name: 'Paws & Play Sticker', category: 'sticker', artboard: 'sticker',
      bg: '#fff3f3',
      objects: [
        { type: 'shape', kind: 'ellipse', x: 0, y: -40, w: 480, h: 480, fill: '#ff8fa3' },
        { type: 'text', text: 'PAWS', x: 0, y: -60, fontSize: 150, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#ffffff', warp: 'wave', warpIntensity: 0.4 },
        { type: 'text', text: '& PLAY', x: 0, y: 90, fontSize: 90, fontFamily: 'Georgia, serif', fontWeight: 700, color: '#ffffff' }
      ]
    },
    {
      id: 'launch-social', name: 'Launch Day Social', category: 'social', artboard: 'social',
      bg: '#6c4cf1',
      objects: [
        { type: 'text', text: 'IT’S HERE', x: 0, y: -200, fontSize: 90, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#ffffff', warp: 'rise', warpIntensity: 0.4 },
        { type: 'text', text: 'LAUNCH DAY', x: 0, y: -40, fontSize: 130, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#ffd23f', shadow: 'drop', shadowColor: '#3b1d8f', shadowDx: 8, shadowDy: 8 },
        { type: 'shape', kind: 'rect', x: 0, y: 130, w: 560, h: 90, fill: '#ffffff' },
        { type: 'text', text: 'SHOP THE DROP →', x: 0, y: 132, fontSize: 44, fontFamily: 'Arial, sans-serif', fontWeight: 700, color: '#6c4cf1' },
        { type: 'text', text: 'LINK IN BIO', x: 0, y: 250, fontSize: 36, fontFamily: 'Arial, sans-serif', fontWeight: 400, color: '#d9d2ff', letterSpacing: 6 }
      ]
    },
    {
      id: 'sale-story', name: 'Flash Sale Story', category: 'social', artboard: 'story',
      bg: '#ff2e63',
      objects: [
        { type: 'text', text: 'FLASH', x: 0, y: -480, fontSize: 200, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#ffffff', warp: 'flag', warpIntensity: 0.45 },
        { type: 'text', text: 'SALE', x: 0, y: -260, fontSize: 240, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#ffd23f', warp: 'flag', warpIntensity: 0.45 },
        { type: 'shape', kind: 'ellipse', x: 0, y: 60, w: 420, h: 420, fill: '#ffffff' },
        { type: 'text', text: '50% OFF', x: 0, y: 60, fontSize: 110, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#ff2e63' },
        { type: 'text', text: 'TODAY ONLY', x: 0, y: 330, fontSize: 56, fontFamily: 'Arial, sans-serif', fontWeight: 700, color: '#ffffff', letterSpacing: 8 },
        { type: 'text', text: 'TAP TO SHOP', x: 0, y: 440, fontSize: 40, fontFamily: 'Arial, sans-serif', fontWeight: 400, color: '#ffd9e2', letterSpacing: 4 }
      ]
    },
    {
      id: 'honey-label', name: 'Honey Jar Label', category: 'label', artboard: 'label',
      bg: '#fff7e0',
      objects: [
        { type: 'shape', kind: 'ellipse', x: 0, y: -140, w: 300, h: 300, fill: '#f2b705' },
        { type: 'text', text: 'WILD', x: 0, y: -150, fontSize: 72, fontFamily: 'Georgia, serif', fontWeight: 700, color: '#5a3a00' },
        { type: 'text', text: 'HONEY', x: 0, y: 40, fontSize: 130, fontFamily: 'Georgia, serif', fontWeight: 700, color: '#7a4d00', warp: 'arch', warpIntensity: 0.3 },
        { type: 'shape', kind: 'rect', x: 0, y: 160, w: 500, h: 4, fill: '#c98a2e' },
        { type: 'text', text: 'RAW • UNFILTERED • 250g', x: 0, y: 230, fontSize: 36, fontFamily: 'Arial, sans-serif', fontWeight: 400, color: '#8a6d3b', letterSpacing: 4 }
      ]
    },
    {
      id: 'desert-drive', name: 'Desert Drive Tee', category: 't-shirt', artboard: 'tee',
      bg: '#f4e3c8',
      objects: [
        { type: 'shape', kind: 'ellipse', x: 0, y: -160, w: 380, h: 380, fill: '#e07840' },
        { type: 'shape', kind: 'rect', x: 0, y: -40, w: 560, h: 8, fill: '#8a5a2e' },
        { type: 'text', text: 'DESERT', x: 0, y: 110, fontSize: 150, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#5a2d12', warp: 'arch', warpIntensity: 0.35 },
        { type: 'text', text: 'DRIVE • ROUTE 66', x: 0, y: 240, fontSize: 42, fontFamily: 'Arial, sans-serif', fontWeight: 700, color: '#8a5a2e', letterSpacing: 6 }
      ]
    },
    {
      id: 'retro-arcade', name: 'Arcade Nights Tee', category: 't-shirt', artboard: 'tee',
      bg: '#12082b',
      objects: [
        { type: 'text', text: 'ARCADE', x: 0, y: -120, fontSize: 150, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#ff2e88', warp: 'wave', warpIntensity: 0.4, shadow: 'block', shadowColor: '#22d3ee', shadowDx: 4, shadowDy: 4 },
        { type: 'text', text: 'NIGHTS', x: 0, y: 20, fontSize: 150, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#22d3ee', warp: 'wave', warpIntensity: 0.4, shadow: 'block', shadowColor: '#ff2e88', shadowDx: 4, shadowDy: 4 },
        { type: 'shape', kind: 'star', x: 0, y: 200, w: 110, h: 110, fill: '#ffd23f' },
        { type: 'text', text: 'INSERT COIN • 1987', x: 0, y: 300, fontSize: 36, fontFamily: 'Courier New, monospace', fontWeight: 400, color: '#b8a7e6', letterSpacing: 4 }
      ]
    },
    {
      id: 'ocean-deep', name: 'Deep Blue Tee', category: 't-shirt', artboard: 'tee',
      bg: '#062a44',
      objects: [
        { type: 'text', text: 'DEEP', x: 0, y: -140, fontSize: 170, fontFamily: 'Georgia, serif', fontWeight: 700, color: '#a8e0ff', warp: 'wave', warpIntensity: 0.5 },
        { type: 'text', text: 'BLUE', x: 0, y: 10, fontSize: 170, fontFamily: 'Georgia, serif', fontWeight: 700, color: '#ffffff', warp: 'wave', warpIntensity: 0.5 },
        { type: 'shape', kind: 'rect', x: 0, y: 160, w: 420, h: 6, fill: '#2e86ab' },
        { type: 'text', text: 'BELOW THE SURFACE', x: 0, y: 250, fontSize: 38, fontFamily: 'Arial, sans-serif', fontWeight: 400, color: '#7fb8d9', letterSpacing: 8 }
      ]
    },
    {
      id: 'forest-trail', name: 'Forest Trail Tee', category: 't-shirt', artboard: 'tee',
      bg: '#eef3e6',
      objects: [
        { type: 'shape', kind: 'triangle', x: -140, y: -60, w: 260, h: 320, fill: '#2d5a3d' },
        { type: 'shape', kind: 'triangle', x: 140, y: -60, w: 260, h: 320, fill: '#4a7c59' },
        { type: 'shape', kind: 'triangle', x: 0, y: -160, w: 300, h: 360, fill: '#1f4d3a' },
        { type: 'text', text: 'FOREST', x: 0, y: 180, fontSize: 130, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#1f4d3a' },
        { type: 'text', text: 'TRAIL CLUB', x: 0, y: 300, fontSize: 44, fontFamily: 'Georgia, serif', fontWeight: 700, color: '#4a7c59', letterSpacing: 10 }
      ]
    },
    {
      id: 'jazz-night', name: 'Jazz Night Poster', category: 'poster', artboard: 'poster',
      bg: '#17120e',
      objects: [
        { type: 'text', text: 'JAZZ', x: 0, y: -360, fontSize: 260, fontFamily: 'Georgia, serif', fontWeight: 700, color: '#e8b84b', warp: 'arch', warpIntensity: 0.3 },
        { type: 'text', text: 'NIGHT', x: 0, y: -120, fontSize: 200, fontFamily: 'Georgia, serif', fontWeight: 400, color: '#f7ead7', warp: 'arch', warpIntensity: 0.3 },
        { type: 'shape', kind: 'ellipse', x: 0, y: 140, w: 500, h: 8, fill: '#e8b84b' },
        { type: 'text', text: 'THE BLUE NOTE QUARTET', x: 0, y: 260, fontSize: 52, fontFamily: 'Arial, sans-serif', fontWeight: 700, color: '#f7ead7', letterSpacing: 4 },
        { type: 'text', text: 'SAT 21 JUNE • 8 PM • THE CELLAR', x: 0, y: 360, fontSize: 38, fontFamily: 'Arial, sans-serif', fontWeight: 400, color: '#b8a88f', letterSpacing: 3 }
      ]
    },
    {
      id: 'surf-fest', name: 'Surf Fest Poster', category: 'poster', artboard: 'poster',
      bg: '#eaf6ff',
      objects: [
        { type: 'text', text: 'SURF', x: 0, y: -380, fontSize: 240, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#0e7c9e', warp: 'flag', warpIntensity: 0.5 },
        { type: 'text', text: 'FEST', x: 0, y: -160, fontSize: 240, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#ff7a3d', warp: 'flag', warpIntensity: 0.5 },
        { type: 'shape', kind: 'ellipse', x: 0, y: 120, w: 700, h: 16, fill: '#0e7c9e' },
        { type: 'text', text: 'THREE DAYS OF WAVES & MUSIC', x: 0, y: 250, fontSize: 46, fontFamily: 'Arial, sans-serif', fontWeight: 700, color: '#123a4d', letterSpacing: 3 },
        { type: 'text', text: 'BONDI BEACH • 12–14 JULY', x: 0, y: 350, fontSize: 40, fontFamily: 'Arial, sans-serif', fontWeight: 400, color: '#5a8ba0', letterSpacing: 4 }
      ]
    },
    {
      id: 'minimal-grid', name: 'Less But Better Poster', category: 'poster', artboard: 'poster',
      bg: '#ffffff',
      objects: [
        { type: 'shape', kind: 'rect', x: -260, y: -420, w: 180, h: 180, fill: '#111111' },
        { type: 'shape', kind: 'ellipse', x: 260, y: -420, w: 180, h: 180, fill: '#ffcf3f' },
        { type: 'text', text: 'LESS', x: 0, y: -40, fontSize: 230, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#111111' },
        { type: 'text', text: 'BUT BETTER', x: 0, y: 170, fontSize: 130, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#111111' },
        { type: 'shape', kind: 'rect', x: 0, y: 320, w: 500, h: 6, fill: '#111111' },
        { type: 'text', text: 'A DESIGN MANIFESTO • 2027', x: 0, y: 420, fontSize: 36, fontFamily: 'Arial, sans-serif', fontWeight: 400, color: '#666666', letterSpacing: 6 }
      ]
    },
    {
      id: 'north-star-logo', name: 'North Star Logo', category: 'logo', artboard: 'logo',
      bg: '#0b1e33',
      objects: [
        { type: 'shape', kind: 'star', x: 0, y: -120, w: 300, h: 300, fill: '#ffd23f' },
        { type: 'text', text: 'NORTH STAR', x: 0, y: 130, fontSize: 120, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#ffffff', letterSpacing: 4 },
        { type: 'text', text: 'GUIDING YOU HOME', x: 0, y: 260, fontSize: 38, fontFamily: 'Arial, sans-serif', fontWeight: 400, color: '#8fb3d9', letterSpacing: 10 }
      ]
    },
    {
      id: 'bloom-logo', name: 'Bloom Studio Logo', category: 'logo', artboard: 'logo',
      bg: '#fdf6f0',
      objects: [
        { type: 'shape', kind: 'ellipse', x: -90, y: -160, w: 180, h: 180, fill: '#f4a7b9' },
        { type: 'shape', kind: 'ellipse', x: 90, y: -160, w: 180, h: 180, fill: '#f7c6d3' },
        { type: 'shape', kind: 'ellipse', x: 0, y: -260, w: 180, h: 180, fill: '#e87a9a' },
        { type: 'text', text: 'bloom', x: 0, y: 90, fontSize: 170, fontFamily: 'Georgia, serif', fontWeight: 400, color: '#8a3b52' },
        { type: 'text', text: 'STUDIO', x: 0, y: 240, fontSize: 52, fontFamily: 'Arial, sans-serif', fontWeight: 700, color: '#b87a8a', letterSpacing: 16 }
      ]
    },
    {
      id: 'forge-logo', name: 'Forge & Co Logo', category: 'logo', artboard: 'logo',
      bg: '#ffffff',
      objects: [
        { type: 'shape', kind: 'badge', x: 0, y: -140, w: 320, h: 320, fill: '#1a1a1a' },
        { type: 'text', text: 'F', x: 0, y: -140, fontSize: 190, fontFamily: 'Georgia, serif', fontWeight: 700, color: '#ffffff' },
        { type: 'text', text: 'FORGE & CO', x: 0, y: 130, fontSize: 110, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#1a1a1a' },
        { type: 'text', text: 'EST. 2019 • CRAFTED GOODS', x: 0, y: 250, fontSize: 36, fontFamily: 'Arial, sans-serif', fontWeight: 400, color: '#777777', letterSpacing: 5 }
      ]
    },
    {
      id: 'citrus-label', name: 'Citrus Co Label', category: 'label', artboard: 'label',
      bg: '#fff3d6',
      objects: [
        { type: 'shape', kind: 'ellipse', x: 0, y: -120, w: 260, h: 260, fill: '#ff9f1c' },
        { type: 'text', text: 'CITRUS', x: 0, y: -120, fontSize: 64, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#ffffff' },
        { type: 'text', text: 'COLD-PRESSED JUICE', x: 0, y: 60, fontSize: 64, fontFamily: 'Georgia, serif', fontWeight: 700, color: '#7a4d00' },
        { type: 'shape', kind: 'rect', x: 0, y: 150, w: 480, h: 4, fill: '#ff9f1c' },
        { type: 'text', text: 'ORANGE • 500ml • NO ADDED SUGAR', x: 0, y: 220, fontSize: 34, fontFamily: 'Arial, sans-serif', fontWeight: 400, color: '#8a6d3b', letterSpacing: 3 }
      ]
    },
    {
      id: 'roast-label', name: 'Roast Label', category: 'label', artboard: 'label',
      bg: '#2b1a12',
      objects: [
        { type: 'text', text: 'DARK', x: 0, y: -160, fontSize: 130, fontFamily: 'Georgia, serif', fontWeight: 700, color: '#f7ead7', warp: 'arch', warpIntensity: 0.3 },
        { type: 'text', text: 'ROAST', x: 0, y: -20, fontSize: 130, fontFamily: 'Georgia, serif', fontWeight: 700, color: '#ff8c42', warp: 'arch', warpIntensity: 0.3 },
        { type: 'shape', kind: 'rect', x: 0, y: 110, w: 440, h: 4, fill: '#ff8c42' },
        { type: 'text', text: 'SINGLE ORIGIN • ETHIOPIA • 250g', x: 0, y: 190, fontSize: 34, fontFamily: 'Arial, sans-serif', fontWeight: 400, color: '#c9a88f', letterSpacing: 3 }
      ]
    },
    {
      id: 'new-drop-social', name: 'New Drop Social', category: 'social', artboard: 'social',
      bg: '#111111',
      objects: [
        { type: 'text', text: 'NEW', x: 0, y: -180, fontSize: 160, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#ffffff', warp: 'rise', warpIntensity: 0.4 },
        { type: 'text', text: 'DROP', x: 0, y: -20, fontSize: 200, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#ffcf3f', warp: 'rise', warpIntensity: 0.4 },
        { type: 'shape', kind: 'rect', x: 0, y: 150, w: 520, h: 80, fill: '#ffcf3f' },
        { type: 'text', text: 'FRIDAY 6 PM', x: 0, y: 152, fontSize: 44, fontFamily: 'Arial, sans-serif', fontWeight: 700, color: '#111111' },
        { type: 'text', text: 'SET YOUR ALARMS', x: 0, y: 260, fontSize: 36, fontFamily: 'Arial, sans-serif', fontWeight: 400, color: '#999999', letterSpacing: 6 }
      ]
    },
    {
      id: 'weekend-story', name: 'Weekend Story', category: 'social', artboard: 'story',
      bg: '#fff1e6',
      objects: [
        { type: 'shape', kind: 'ellipse', x: 0, y: -420, w: 560, h: 560, fill: '#ff8c42' },
        { type: 'text', text: 'WEEK', x: 0, y: -440, fontSize: 170, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#ffffff' },
        { type: 'text', text: 'END', x: 0, y: -280, fontSize: 170, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#ffffff' },
        { type: 'text', text: 'MARKET', x: 0, y: -60, fontSize: 120, fontFamily: 'Georgia, serif', fontWeight: 700, color: '#5a2d12' },
        { type: 'text', text: 'SAT & SUN • 9–5', x: 0, y: 120, fontSize: 48, fontFamily: 'Arial, sans-serif', fontWeight: 700, color: '#8a5a2e', letterSpacing: 4 },
        { type: 'text', text: 'RIVERSIDE SQUARE', x: 0, y: 220, fontSize: 40, fontFamily: 'Arial, sans-serif', fontWeight: 400, color: '#a88a6d', letterSpacing: 4 }
      ]
    },
    {
      id: 'sun-sticker', name: 'Sunny Side Sticker', category: 'sticker', artboard: 'sticker',
      bg: '#ffffff',
      objects: [
        { type: 'shape', kind: 'ellipse', x: 0, y: 0, w: 540, h: 540, fill: '#ffd23f' },
        { type: 'shape', kind: 'ellipse', x: 0, y: 0, w: 420, h: 420, fill: '#ff9f1c' },
        { type: 'text', text: 'SUNNY', x: 0, y: -60, fontSize: 96, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#ffffff', warp: 'arch', warpIntensity: 0.5 },
        { type: 'text', text: 'SIDE UP', x: 0, y: 70, fontSize: 72, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#ffffff', warp: 'arch', warpIntensity: -0.5 }
      ]
    },
    {
      id: 'rocket-sticker', name: 'To The Moon Sticker', category: 'sticker', artboard: 'sticker',
      bg: '#0b1e33',
      objects: [
        { type: 'shape', kind: 'triangle', x: 0, y: -80, w: 300, h: 380, fill: '#e8e8e8' },
        { type: 'shape', kind: 'ellipse', x: 0, y: 170, w: 200, h: 90, fill: '#ff7a3d' },
        { type: 'text', text: 'TO THE', x: 0, y: -240, fontSize: 64, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#ffd23f', warp: 'arch', warpIntensity: 0.5 },
        { type: 'text', text: 'MOON', x: 0, y: 250, fontSize: 110, fontFamily: 'Arial Black, sans-serif', fontWeight: 900, color: '#ffffff' }
      ]
    }
  ];

  function byId(id) { return TEMPLATES.find(function (t) { return t.id === id; }) || null; }
  function byCategory(cat) { return TEMPLATES.filter(function (t) { return t.category === cat; }); }
  function validate(t) {
    var errs = [];
    if (!t.id || !t.name || !t.artboard) errs.push('missing id/name/artboard');
    if (!Array.isArray(t.objects) || !t.objects.length) errs.push('no objects');
    (t.objects || []).forEach(function (o, i) {
      if (o.type === 'text' && !o.text) errs.push('text object ' + i + ' empty');
      if (o.type === 'shape' && !o.kind) errs.push('shape object ' + i + ' no kind');
    });
    return errs;
  }

  return { TEMPLATES: TEMPLATES, byId: byId, byCategory: byCategory, validate: validate };
});
