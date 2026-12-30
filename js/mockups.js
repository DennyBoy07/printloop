/* PrintLoop — product mockups (own drawn artwork, no photos). UMD. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.PrintLoopMockups = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Each mockup: draw(ctx, W, H, garmentColor) draws the product, then
  // printArea() returns the rect (in mockup canvas coords) where the design goes.
  // All coordinates are fractions of the mockup canvas (W x H).
  var MOCKUPS = [
    {
      id: 'tee', name: 'T-Shirt', colors: ['#ffffff', '#111111', '#e74c3c', '#2e6fb7', '#f2e3c6'],
      printArea: function (W, H) { return { x: W * 0.32, y: H * 0.30, w: W * 0.36, h: H * 0.42 }; },
      draw: function (ctx, W, H, c) {
        ctx.fillStyle = c; ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(W * 0.30, H * 0.16); ctx.lineTo(W * 0.16, H * 0.22); ctx.lineTo(W * 0.08, H * 0.42);
        ctx.lineTo(W * 0.20, H * 0.48); ctx.lineTo(W * 0.24, H * 0.40); ctx.lineTo(W * 0.24, H * 0.86);
        ctx.lineTo(W * 0.76, H * 0.86); ctx.lineTo(W * 0.76, H * 0.40); ctx.lineTo(W * 0.80, H * 0.48);
        ctx.lineTo(W * 0.92, H * 0.42); ctx.lineTo(W * 0.84, H * 0.22); ctx.lineTo(W * 0.70, H * 0.16);
        ctx.quadraticCurveTo(W * 0.50, H * 0.26, W * 0.30, H * 0.16);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // collar + hem shading
        ctx.strokeStyle = 'rgba(0,0,0,0.18)';
        ctx.beginPath(); ctx.moveTo(W * 0.30, H * 0.16); ctx.quadraticCurveTo(W * 0.50, H * 0.26, W * 0.70, H * 0.16); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(W * 0.24, H * 0.82); ctx.lineTo(W * 0.76, H * 0.82); ctx.stroke();
      }
    },
    {
      id: 'hoodie', name: 'Hoodie', colors: ['#2b2b2b', '#e8e8e8', '#3d5a80', '#7a3b12'],
      printArea: function (W, H) { return { x: W * 0.33, y: H * 0.36, w: W * 0.34, h: H * 0.34 }; },
      draw: function (ctx, W, H, c) {
        ctx.fillStyle = c; ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
        // hood
        ctx.beginPath(); ctx.ellipse(W * 0.5, H * 0.20, W * 0.17, H * 0.11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(W * 0.5, H * 0.20, W * 0.11, H * 0.07, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fill();
        // body
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(W * 0.28, H * 0.26); ctx.lineTo(W * 0.14, H * 0.32); ctx.lineTo(W * 0.10, H * 0.62);
        ctx.lineTo(W * 0.22, H * 0.66); ctx.lineTo(W * 0.24, H * 0.60); ctx.lineTo(W * 0.24, H * 0.88);
        ctx.lineTo(W * 0.76, H * 0.88); ctx.lineTo(W * 0.76, H * 0.60); ctx.lineTo(W * 0.78, H * 0.66);
        ctx.lineTo(W * 0.90, H * 0.62); ctx.lineTo(W * 0.86, H * 0.32); ctx.lineTo(W * 0.72, H * 0.26);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // pocket + strings
        ctx.strokeStyle = 'rgba(0,0,0,0.2)';
        ctx.beginPath(); ctx.moveTo(W * 0.36, H * 0.72); ctx.lineTo(W * 0.64, H * 0.72); ctx.lineTo(W * 0.60, H * 0.86); ctx.lineTo(W * 0.40, H * 0.86); ctx.closePath(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(W * 0.46, H * 0.28); ctx.lineTo(W * 0.46, H * 0.36); ctx.moveTo(W * 0.54, H * 0.28); ctx.lineTo(W * 0.54, H * 0.36); ctx.stroke();
      }
    },
    {
      id: 'mug', name: 'Mug', colors: ['#ffffff', '#111111', '#e74c3c', '#2e6fb7'],
      printArea: function (W, H) { return { x: W * 0.30, y: H * 0.34, w: W * 0.36, h: H * 0.34 }; },
      draw: function (ctx, W, H, c) {
        ctx.fillStyle = c; ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(W * 0.28, H * 0.24, W * 0.40, H * 0.52, 14); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(W * 0.48, H * 0.24, W * 0.20, H * 0.03, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fill();
        // handle
        ctx.beginPath(); ctx.ellipse(W * 0.76, H * 0.50, W * 0.09, H * 0.14, 0, -Math.PI / 2, Math.PI / 2);
        ctx.lineWidth = 12; ctx.strokeStyle = c; ctx.stroke();
        ctx.beginPath(); ctx.ellipse(W * 0.76, H * 0.50, W * 0.09, H * 0.14, 0, -Math.PI / 2, Math.PI / 2);
        ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.stroke();
      }
    },
    {
      id: 'tote', name: 'Tote Bag', colors: ['#f2e3c6', '#ffffff', '#2b2b2b', '#7a9b6d'],
      printArea: function (W, H) { return { x: W * 0.32, y: H * 0.34, w: W * 0.36, h: H * 0.36 }; },
      draw: function (ctx, W, H, c) {
        ctx.fillStyle = c; ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(W * 0.24, H * 0.30); ctx.lineTo(W * 0.76, H * 0.30);
        ctx.lineTo(W * 0.80, H * 0.88); ctx.lineTo(W * 0.20, H * 0.88); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(W * 0.36, H * 0.30); ctx.quadraticCurveTo(W * 0.36, H * 0.10, W * 0.50, H * 0.10);
        ctx.quadraticCurveTo(W * 0.64, H * 0.10, W * 0.64, H * 0.30); ctx.lineWidth = 10; ctx.strokeStyle = c; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(W * 0.36, H * 0.30); ctx.quadraticCurveTo(W * 0.36, H * 0.10, W * 0.50, H * 0.10);
        ctx.quadraticCurveTo(W * 0.64, H * 0.10, W * 0.64, H * 0.30); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.stroke();
      }
    },
    {
      id: 'poster', name: 'Framed Poster', colors: ['#222222', '#8a6d3b', '#ffffff'],
      printArea: function (W, H) { return { x: W * 0.30, y: H * 0.16, w: W * 0.40, h: H * 0.62 }; },
      draw: function (ctx, W, H, c) {
        ctx.fillStyle = c; ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2;
        ctx.fillRect(W * 0.27, H * 0.12, W * 0.46, H * 0.70);
        ctx.strokeRect(W * 0.27, H * 0.12, W * 0.46, H * 0.70);
        ctx.fillStyle = '#f5f0e6';
        ctx.fillRect(W * 0.30, H * 0.16, W * 0.40, H * 0.62);
      }
    },
    {
      id: 'cap', name: 'Cap', colors: ['#111111', '#e74c3c', '#2e6fb7', '#f2e3c6'],
      printArea: function (W, H) { return { x: W * 0.38, y: H * 0.34, w: W * 0.24, h: H * 0.20 }; },
      draw: function (ctx, W, H, c) {
        ctx.fillStyle = c; ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(W * 0.20, H * 0.52); ctx.quadraticCurveTo(W * 0.22, H * 0.22, W * 0.50, H * 0.20);
        ctx.quadraticCurveTo(W * 0.78, H * 0.22, W * 0.80, H * 0.52); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(W * 0.50, H * 0.20); ctx.lineTo(W * 0.50, H * 0.52); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(W * 0.50, H * 0.55, W * 0.34, H * 0.07, 0, 0, Math.PI);
        ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(W * 0.50, H * 0.20, W * 0.03, H * 0.03, 0, 0, Math.PI * 2); ctx.fill();
      }
    },
    {
      id: 'phonecase', name: 'Phone Case', colors: ['#111111', '#ffffff', '#e74c3c', '#2e6fb7', '#f2e3c6'],
      printArea: function (W, H) { return { x: W * 0.37, y: H * 0.18, w: W * 0.26, h: H * 0.52 }; },
      draw: function (ctx, W, H, c) {
        ctx.fillStyle = c; ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(W * 0.35, H * 0.12, W * 0.30, H * 0.76, 36); ctx.fill(); ctx.stroke();
        // camera island
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath(); ctx.roundRect(W * 0.38, H * 0.15, W * 0.12, H * 0.20, 14); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath(); ctx.ellipse(W * 0.44, H * 0.20, W * 0.025, H * 0.025, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(W * 0.44, H * 0.29, W * 0.025, H * 0.025, 0, 0, Math.PI * 2); ctx.fill();
      }
    },
    {
      id: 'tumbler', name: 'Tumbler', colors: ['#ffffff', '#111111', '#2e6fb7', '#7a9b6d', '#e74c3c'],
      printArea: function (W, H) { return { x: W * 0.36, y: H * 0.30, w: W * 0.28, h: H * 0.44 }; },
      draw: function (ctx, W, H, c) {
        ctx.fillStyle = c; ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
        // lid + straw
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(W * 0.37, H * 0.12, W * 0.26, H * 0.05);
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.moveTo(W * 0.36, H * 0.17); ctx.lineTo(W * 0.64, H * 0.17);
        ctx.lineTo(W * 0.61, H * 0.86); ctx.lineTo(W * 0.39, H * 0.86); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#e74c3c'; ctx.lineWidth = 8; ctx.beginPath();
        ctx.moveTo(W * 0.55, H * 0.17); ctx.lineTo(W * 0.62, H * 0.04); ctx.stroke();
        ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2; ctx.beginPath();
        ctx.moveTo(W * 0.37, H * 0.80); ctx.lineTo(W * 0.63, H * 0.80); ctx.stroke();
      }
    },
    {
      id: 'notebook', name: 'Notebook', colors: ['#2b2b2b', '#e74c3c', '#2e6fb7', '#f2e3c6', '#7a9b6d'],
      printArea: function (W, H) { return { x: W * 0.28, y: H * 0.18, w: W * 0.40, h: H * 0.60 }; },
      draw: function (ctx, W, H, c) {
        ctx.fillStyle = c; ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(W * 0.24, H * 0.12, W * 0.48, H * 0.76, 10); ctx.fill(); ctx.stroke();
        // pages edge + spine rings
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(W * 0.70, H * 0.14, W * 0.02, H * 0.72);
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        for (var i = 0; i < 6; i++) {
          ctx.beginPath(); ctx.ellipse(W * 0.26, H * (0.20 + i * 0.11), W * 0.015, H * 0.02, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.25)';
        ctx.beginPath(); ctx.moveTo(W * 0.28, H * 0.80); ctx.lineTo(W * 0.68, H * 0.80); ctx.stroke();
      }
    },
    {
      id: 'apron', name: 'Apron', colors: ['#111111', '#ffffff', '#2e6fb7', '#7a3b12', '#7a9b6d'],
      printArea: function (W, H) { return { x: W * 0.34, y: H * 0.40, w: W * 0.32, h: H * 0.36 }; },
      draw: function (ctx, W, H, c) {
        ctx.fillStyle = c; ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
        // neck strap
        ctx.beginPath(); ctx.moveTo(W * 0.38, H * 0.12); ctx.quadraticCurveTo(W * 0.50, H * 0.04, W * 0.62, H * 0.12);
        ctx.lineWidth = 10; ctx.strokeStyle = c; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(W * 0.38, H * 0.12); ctx.quadraticCurveTo(W * 0.50, H * 0.04, W * 0.62, H * 0.12);
        ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.stroke();
        // body
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(W * 0.36, H * 0.12); ctx.lineTo(W * 0.64, H * 0.12);
        ctx.lineTo(W * 0.70, H * 0.30); ctx.lineTo(W * 0.76, H * 0.86);
        ctx.lineTo(W * 0.24, H * 0.86); ctx.lineTo(W * 0.30, H * 0.30); ctx.closePath(); ctx.fill(); ctx.stroke();
        // waist ties + pocket
        ctx.strokeStyle = 'rgba(0,0,0,0.2)';
        ctx.beginPath(); ctx.moveTo(W * 0.30, H * 0.52); ctx.lineTo(W * 0.18, H * 0.56); ctx.moveTo(W * 0.70, H * 0.52); ctx.lineTo(W * 0.82, H * 0.56); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(W * 0.38, H * 0.66); ctx.lineTo(W * 0.62, H * 0.66); ctx.lineTo(W * 0.60, H * 0.82); ctx.lineTo(W * 0.40, H * 0.82); ctx.closePath(); ctx.stroke();
      }
    }
  ];

  function byId(id) { return MOCKUPS.find(function (m) { return m.id === id; }) || null; }

  // Render a design (an offscreen canvas of the artboard) into a mockup canvas.
  // drawDesign: function(ctx, x, y, w, h) — draws the design scaled into the rect.
  function renderMockup(mockup, designCanvas, opts) {
    opts = opts || {};
    var W = opts.width || 900, H = opts.height || 900;
    if (typeof document === 'undefined') return null;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = opts.background || '#ececec'; ctx.fillRect(0, 0, W, H);
    var color = opts.color || mockup.colors[0];
    mockup.draw(ctx, W, H, color);
    var pa = mockup.printArea(W, H);
    // fit design into print area preserving aspect
    var dw = designCanvas.width, dh = designCanvas.height;
    var s = Math.min(pa.w / dw, pa.h / dh);
    var rw = dw * s, rh = dh * s;
    ctx.save();
    ctx.beginPath(); ctx.rect(pa.x, pa.y, pa.w, pa.h); ctx.clip();
    ctx.drawImage(designCanvas, pa.x + (pa.w - rw) / 2, pa.y + (pa.h - rh) / 2, rw, rh);
    ctx.restore();
    return cv;
  }

  return { MOCKUPS: MOCKUPS, byId: byId, renderMockup: renderMockup };
});
