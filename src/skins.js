/** Clothing skin registry (palette CSS variables + swatch preview). */
export const SKIN_IDS = Object.freeze(['maid', 'gothic']);

export const SKINS = Object.freeze({
  maid: Object.freeze({
    id: 'maid',
    labelKey: 'skin.maid',
    swatches: Object.freeze(['#232c52', '#ffffff', '#6ea8f5']),
    palette: Object.freeze({
      '--dress-1': '#2b3668',
      '--dress-2': '#171d38',
      '--dress-hi': '#3d4d8f',
      '--trim': '#e6c87a',
      '--lace': '#ffffff',
      '--apron': '#f7faff',
      '--apron-shade': '#dbe7ff',
      '--ribbon': '#6ea8f5',
      '--ribbon-dark': '#3b6fc2',
      '--sock': '#f7faff',
      '--shoe': '#1e274a',
      '--shoe-hi': '#4a5a96',
      '--prop-1': '#f4f8ff',
      '--prop-2': '#6ea8f5',
      '--prop-glow': '#a6d4ff',
      '--badge-bg': '#2e6de0',
      '--ink-line': '#181e36',
    }),
  }),
  gothic: Object.freeze({
    id: 'gothic',
    labelKey: 'skin.gothic',
    swatches: Object.freeze(['#0a0a0f', '#262630', '#c8ccd8']),
    palette: Object.freeze({
      '--dress-1': '#1a1a24',
      '--dress-2': '#0a0a0f',
      '--dress-hi': '#2f313e',
      '--trim': '#b8becd',
      '--lace': '#d4d8e2',
      '--apron': '#14141c',
      '--apron-shade': '#0c0c12',
      '--ribbon': '#3a3d4a',
      '--ribbon-dark': '#181922',
      '--sock': '#15151e',
      '--shoe': '#09090d',
      '--shoe-hi': '#4a4e5e',
      '--prop-1': '#181822',
      '--prop-2': '#3a3d4a',
      '--prop-glow': '#c8ccd8',
      '--badge-bg': '#525666',
      '--ink-line': '#07070a',
    }),
  }),
});

export function normalizeSkin(value) {
  return typeof value === 'string' && SKIN_IDS.includes(value) ? value : 'maid';
}
