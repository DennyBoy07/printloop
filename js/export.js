/* PrintLoop — export: SVG serialisation + minimal PDF wrapper (UMD, no DOM). */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.PrintLoopExport = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  }

  // Serialise a project to standalone SVG. Text stays real editable <text>;
  // warped text is serialised per-character with transforms so the warp survives.
  // warpFn: function(text, warp, opts) -> [{ch,x,y,rot,sx,sy,w}] (from warp.js)
  function projectToSVG(project, warpFn, opts) {
    opts = opts || {};
    var W = project.width, H = project.height;
    var parts = [];
    parts.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H +
      '" viewBox="0 0 ' + W + ' ' + H + '" version="1.1">');
    parts.push('<rect width="100%" height="100%" fill="' + esc(project.background || '#ffffff') + '"/>');
    (project.objects || []).forEach(function (o) {
      if (o.hidden) return;
      var op = (typeof o.opacity === 'number' ? o.opacity : 1);
      if (o.type === 'text') {
        var chars = warpFn ? warpFn(o.text, o.warp || 'none', {
          fontSize: o.fontSize, intensity: o.warpIntensity,
          curve: o.warpCurve
        }) : null;
        var base = 'font-family="' + esc(o.fontFamily) + '" font-size="' + o.fontSize +
          '" font-weight="' + (o.fontWeight || 400) + '" fill="' + esc(o.color) +
          '" opacity="' + op + '"';
        if (!chars) {
          parts.push('<text x="' + o.x + '" y="' + o.y + '" text-anchor="middle" ' + base + '>' + esc(o.text) + '</text>');
        } else {
          chars.forEach(function (c) {
            var t = 'translate(' + (o.x + c.x).toFixed(2) + ' ' + (o.y + c.y).toFixed(2) +
              ') rotate(' + (c.rot * 180 / Math.PI).toFixed(2) + ') scale(' + c.sx.toFixed(3) + ' ' + c.sy.toFixed(3) + ')';
            var extra = '';
            if (o.outline) extra += ' stroke="' + esc(o.outlineColor || '#fff') + '" stroke-width="' + o.outline + '" paint-order="stroke"';
            parts.push('<text transform="' + t + '" text-anchor="middle" dominant-baseline="central" ' + base + extra + '>' + esc(c.ch) + '</text>');
          });
        }
      } else if (o.type === 'shape') {
        var tr = 'translate(' + o.x + ' ' + o.y + ') rotate(' + (o.rotation || 0) + ')';
        var fill = esc(o.fill || '#000'), stroke = o.stroke && o.stroke !== 'none' ? ' stroke="' + esc(o.stroke) + '" stroke-width="' + (o.strokeWidth || 2) + '"' : '';
        if (o.kind === 'rect') parts.push('<rect transform="' + tr + '" x="' + (-o.w / 2) + '" y="' + (-o.h / 2) + '" width="' + o.w + '" height="' + o.h + '" fill="' + fill + '"' + stroke + ' opacity="' + op + '"/>');
        else if (o.kind === 'ellipse') parts.push('<ellipse transform="' + tr + '" cx="0" cy="0" rx="' + (o.w / 2) + '" ry="' + (o.h / 2) + '" fill="' + fill + '"' + stroke + ' opacity="' + op + '"/>');
        else if (o.kind === 'star' || o.kind === 'badge') {
          var pts = starPoints(o.w / 2, o.kind === 'badge' ? 12 : 5);
          parts.push('<polygon transform="' + tr + '" points="' + pts + '" fill="' + fill + '"' + stroke + ' opacity="' + op + '"/>');
        } else if (o.kind === 'triangle') {
          parts.push('<polygon transform="' + tr + '" points="0,' + (-o.h / 2) + ' ' + (o.w / 2) + ',' + (o.h / 2) + ' ' + (-o.w / 2) + ',' + (o.h / 2) + '" fill="' + fill + '"' + stroke + ' opacity="' + op + '"/>');
        } else if (o.kind === 'path' && o.points) {
          var d = o.points.map(function (p, i) { return (i === 0 ? 'M' : 'L') + p.x + ' ' + p.y; }).join(' ');
          parts.push('<path transform="' + tr + '" d="' + d + '" fill="none" stroke="' + fill + '" stroke-width="' + (o.strokeWidth || 4) + '" stroke-linecap="round" stroke-linejoin="round" opacity="' + op + '"/>');
        } else if (o.kind === 'pen' && o.points) {
          // keep smooth nodes as quadratic segments, like the canvas renderer
          var dParts = [];
          o.points.forEach(function (pt, i) {
            if (i === 0) { dParts.push('M' + pt.x + ' ' + pt.y); return; }
            var prev = o.points[i - 1];
            if (pt.smooth || prev.smooth) {
              var mx = (prev.x + pt.x) / 2, my = (prev.y + pt.y) / 2;
              dParts.push('Q' + prev.x + ' ' + prev.y + ' ' + mx + ' ' + my);
              dParts.push('L' + pt.x + ' ' + pt.y);
            } else dParts.push('L' + pt.x + ' ' + pt.y);
          });
          if (o.closed) dParts.push('Z');
          var penFill = o.closed ? ' fill="' + fill + '"' : ' fill="none"';
          parts.push('<path transform="' + tr + '" d="' + dParts.join(' ') + '"' + penFill + ' stroke="' + fill + '" stroke-width="' + (o.strokeWidth || 3) + '" stroke-linecap="round" stroke-linejoin="round" opacity="' + op + '"/>');
        } else if (o.kind === 'asset' && o.svg) {
          // stock asset: embed its SVG (viewBox 0 0 100 100) at the object box
          var inner = o.svg.replace(/<\?xml[^>]*>/, '')
            .replace(/<svg[^>]*>/i, '').replace(/<\/svg>/i, '');
          parts.push('<svg transform="' + tr + '" x="' + (-o.w / 2) + '" y="' + (-o.h / 2) + '" width="' + o.w + '" height="' + o.h + '" viewBox="0 0 100 100" opacity="' + op + '">' + inner + '</svg>');
        }
      } else if (o.type === 'image' && o.src) {
        parts.push('<image transform="translate(' + o.x + ' ' + o.y + ') rotate(' + (o.rotation || 0) + ')" x="' + (-o.w / 2) + '" y="' + (-o.h / 2) + '" width="' + o.w + '" height="' + o.h + '" href="' + esc(o.src) + '" opacity="' + op + '"/>');
      }
    });
    parts.push('</svg>');
    return parts.join('\n');
  }

  function starPoints(R, spikes) {
    var pts = [];
    for (var i = 0; i < spikes * 2; i++) {
      var r = i % 2 === 0 ? R : R * 0.45;
      var a = (Math.PI * i) / spikes - Math.PI / 2;
      pts.push((r * Math.cos(a)).toFixed(1) + ',' + (r * Math.sin(a)).toFixed(1));
    }
    return pts.join(' ');
  }

  // Minimal PDF 1.4 wrapping a JPEG/PNG image (print-ready raster PDF).
  // dataUrl: 'data:image/png;base64,...' or 'data:image/jpeg;base64,...'
  function imageToPDF(dataUrl, widthPx, heightPx, dpi) {
    dpi = dpi || 300;
    var isJpeg = dataUrl.indexOf('image/jpeg') >= 0;
    var b64 = dataUrl.split(',')[1] || '';
    // Decode base64 to binary string (works in browser + Node via Buffer shim)
    var bin;
    if (typeof Buffer !== 'undefined') bin = Buffer.from(b64, 'base64').toString('latin1');
    else bin = atob(b64);
    var wPt = (widthPx / dpi) * 72, hPt = (heightPx / dpi) * 72;
    var imgObj = '4 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + widthPx +
      ' /Height ' + heightPx + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /' +
      (isJpeg ? 'DCTDecode' : 'FlateDecode') + ' /Length ' + bin.length + ' >>\nstream\n' + bin + '\nendstream\nendobj\n';
    var content = 'BT /F1 1 Tf 1 0 0 1 0 0 Tm ET\nq ' + wPt.toFixed(2) + ' 0 0 ' + hPt.toFixed(2) +
      ' 0 0 cm /Im0 Do Q\n';
    var objs = [
      '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
      '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
      '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + wPt.toFixed(2) + ' ' + hPt.toFixed(2) +
      '] /Resources << /XObject << /Im0 4 0 R >> /Font << /F1 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
      imgObj,
      '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
      '6 0 obj\n<< /Length ' + content.length + ' >>\nstream\n' + content + 'endstream\nendobj\n'
    ];
    var pdf = '%PDF-1.4\n';
    var offsets = [0];
    objs.forEach(function (o) { offsets.push(pdf.length); pdf += o; });
    var xrefPos = pdf.length;
    pdf += 'xref\n0 7\n0000000000 65535 f \n';
    for (var i = 1; i <= 6; i++) pdf += ('0000000000' + offsets[i]).slice(-10) + ' 00000 n \n';
    pdf += 'trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF';
    return pdf;
  }

  // Export size presets (Kittl-style, but free here): width in px.
  // POD presets carry the target height too (print-on-demand / marketplace sizes).
  var EXPORT_PRESETS = [
    { id: 'web', label: 'Web preview — 800px', w: 800 },
    { id: 'hd', label: 'HD — 2000px', w: 2000 },
    { id: 'etsy', label: 'Etsy listing — 2000×2000', w: 2000, h: 2000 },
    { id: 'shopify', label: 'Shopify product — 2048×2048', w: 2048, h: 2048 },
    { id: 'pod', label: 'Print-on-demand — 4500×5400 @300dpi', w: 4500, h: 5400 },
    { id: 'print', label: 'Print 300 dpi — 3600px', w: 3600 },
    { id: 'max', label: 'Max — 5400px', w: 5400 }
  ];

  return {
    esc: esc, projectToSVG: projectToSVG, starPoints: starPoints,
    imageToPDF: imageToPDF, EXPORT_PRESETS: EXPORT_PRESETS
  };
});
