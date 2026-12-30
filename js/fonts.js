/* PrintLoop — bundled OFL fonts (Google Fonts, SIL Open Font License 1.1).
   TTF files live in ../fonts/. Loaded via @font-face at runtime so the
   editor works offline. UMD. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.PrintLoopFonts = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // family: CSS font-family name. file: TTF in fonts/. weight: 400/600/700/900.
  // category: sans | serif | display | script | mono — used by Font Finder.
  var BUNDLED_FONTS = [
    { family: 'Anton', file: 'Anton-Regular.ttf', weight: 400, category: 'display' },
    { family: 'Abril Fatface', file: 'AbrilFatface-Regular.ttf', weight: 400, category: 'display' },
    { family: 'Alfa Slab One', file: 'AlfaSlabOne-Regular.ttf', weight: 400, category: 'display' },
    { family: 'Arvo', file: 'Arvo-Regular.ttf', weight: 400, category: 'serif' },
    { family: 'Arvo', file: 'Arvo-Bold.ttf', weight: 700, category: 'serif' },
    { family: 'Audiowide', file: 'Audiowide-Regular.ttf', weight: 400, category: 'display' },
    { family: 'Bebas Neue', file: 'BebasNeue-Regular.ttf', weight: 400, category: 'display' },
    { family: 'Black Ops One', file: 'BlackOpsOne-Regular.ttf', weight: 400, category: 'display' },
    { family: 'Bungee', file: 'Bungee-Regular.ttf', weight: 400, category: 'display' },
    { family: 'Creepster', file: 'Creepster-Regular.ttf', weight: 400, category: 'display' },
    { family: 'DM Serif Display', file: 'DMSerifDisplay-Regular.ttf', weight: 400, category: 'serif' },
    { family: 'Fjalla One', file: 'FjallaOne-Regular.ttf', weight: 400, category: 'sans' },
    { family: 'Lato', file: 'Lato-Regular.ttf', weight: 400, category: 'sans' },
    { family: 'Lato', file: 'Lato-Bold.ttf', weight: 700, category: 'sans' },
    { family: 'Lato Black', file: 'Lato-Black.ttf', weight: 900, category: 'sans' },
    { family: 'Lobster', file: 'Lobster-Regular.ttf', weight: 400, category: 'script' },
    { family: 'Monoton', file: 'Monoton-Regular.ttf', weight: 400, category: 'display' },
    { family: 'Pacifico', file: 'Pacifico-Regular.ttf', weight: 400, category: 'script' },
    { family: 'Patua One', file: 'PatuaOne-Regular.ttf', weight: 400, category: 'serif' },
    { family: 'Poppins', file: 'Poppins-Regular.ttf', weight: 400, category: 'sans' },
    { family: 'Poppins', file: 'Poppins-SemiBold.ttf', weight: 600, category: 'sans' },
    { family: 'Poppins', file: 'Poppins-Bold.ttf', weight: 700, category: 'sans' },
    { family: 'Press Start 2P', file: 'PressStart2P-Regular.ttf', weight: 400, category: 'display' },
    { family: 'PT Sans', file: 'PTSans-Regular.ttf', weight: 400, category: 'sans' },
    { family: 'PT Sans', file: 'PTSans-Bold.ttf', weight: 700, category: 'sans' },
    { family: 'PT Serif', file: 'PTSerif-Regular.ttf', weight: 400, category: 'serif' },
    { family: 'PT Serif', file: 'PTSerif-Bold.ttf', weight: 700, category: 'serif' },
    { family: 'Righteous', file: 'Righteous-Regular.ttf', weight: 400, category: 'display' },
    { family: 'Russo One', file: 'RussoOne-Regular.ttf', weight: 400, category: 'display' },
    { family: 'Shadows Into Light', file: 'ShadowsIntoLight.ttf', weight: 400, category: 'script' },
    { family: 'Space Mono', file: 'SpaceMono-Regular.ttf', weight: 400, category: 'mono' },
    { family: 'Space Mono', file: 'SpaceMono-Bold.ttf', weight: 700, category: 'mono' },
    { family: 'Zilla Slab', file: 'ZillaSlab-Regular.ttf', weight: 400, category: 'serif' }
  ];

  var SYSTEM_FONTS = [
    { family: 'Arial Black', stack: 'Arial Black, sans-serif', category: 'sans' },
    { family: 'Arial', stack: 'Arial, sans-serif', category: 'sans' },
    { family: 'Verdana', stack: 'Verdana, sans-serif', category: 'sans' },
    { family: 'Trebuchet MS', stack: 'Trebuchet MS, sans-serif', category: 'sans' },
    { family: 'Georgia', stack: 'Georgia, serif', category: 'serif' },
    { family: 'Times New Roman', stack: 'Times New Roman, serif', category: 'serif' },
    { family: 'Palatino', stack: 'Palatino, serif', category: 'serif' },
    { family: 'Courier New', stack: 'Courier New, monospace', category: 'mono' },
    { family: 'Impact', stack: 'Impact, sans-serif', category: 'display' },
    { family: 'Comic Sans MS', stack: 'Comic Sans MS, cursive', category: 'script' }
  ];

  function families() {
    var seen = {}, out = [];
    BUNDLED_FONTS.forEach(function (f) {
      if (!seen[f.family]) { seen[f.family] = true; out.push({ family: f.family, category: f.category }); }
    });
    return out;
  }
  function fontFaceCSS() {
    return BUNDLED_FONTS.map(function (f) {
      return "@font-face{font-family:'" + f.family + "';src:url('fonts/" + f.file +
        "') format('truetype');font-weight:" + f.weight + ";font-display:swap;}";
    }).join('\n');
  }

  return {
    BUNDLED_FONTS: BUNDLED_FONTS, SYSTEM_FONTS: SYSTEM_FONTS,
    families: families, fontFaceCSS: fontFaceCSS
  };
});
