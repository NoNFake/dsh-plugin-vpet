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
    swatches: Object.freeze(['#161121', '#b81d4a', '#cfc6e0']),
    palette: Object.freeze({
      '--dress-1': '#231730',
      '--dress-2': '#110b19',
      '--dress-hi': '#3b244e',
      '--trim': '#c2bcd4',
      '--lace': '#d8d0e8',
      '--apron': '#1c1326',
      '--apron-shade': '#120b1a',
      '--ribbon': '#b81d4a',
      '--ribbon-dark': '#75102d',
      '--sock': '#221a30',
      '--shoe': '#110d17',
      '--shoe-hi': '#4e355e',
      '--prop-1': '#2a1c38',
      '--prop-2': '#b81d4a',
      '--prop-glow': '#e05a84',
      '--badge-bg': '#b81d4a',
      '--ink-line': '#0e0914',
    }),
  }),
});

export function normalizeSkin(value) {
  return typeof value === 'string' && SKIN_IDS.includes(value) ? value : 'maid';
}
