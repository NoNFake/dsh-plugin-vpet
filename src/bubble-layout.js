/** Anchor speech bubble relative to the visible sprite frame. */
export function bubbleLayout({ x, y, size, width, height, viewportWidth, viewportHeight, topClearance = 56 }) {
  const margin = 12, gap = 14;
  const left = Math.max(margin, Math.min(viewportWidth - width - margin, x + size / 2 - width / 2));
  const above = y - gap - height;
  const below = y + size + gap;
  const side = above < topClearance && below + height <= viewportHeight - margin ? 'below' : 'above';
  const maxTop = Math.max(margin, viewportHeight - height - margin);
  const minTop = Math.min(topClearance, maxTop);
  const top = Math.min(maxTop, Math.max(minTop, side === 'below' ? below : above));
  const tailX = Math.min(Math.max(20, width - 26), Math.max(20, x + size * 0.5 - left));
  return { left, top, side, tailX };
}
