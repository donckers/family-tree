export interface ViewportSize {
  width: number;
  height: number;
}

export interface PanView {
  x: number;
  y: number;
  k: number;
}

export interface ContentBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export function finiteNumber(value: number, fallback = 0): number {
  return Number.isFinite(value) ? value : fallback;
}

export function clampScale(k: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, finiteNumber(k, min)));
}

export function boundsFromSize(width: number, height: number): ContentBounds {
  return { minX: 0, minY: 0, maxX: Math.max(1, width), maxY: Math.max(1, height) };
}

export function keepCenterVisible(view: PanView, viewport: ViewportSize, content: ViewportSize): PanView {
  const k = finiteNumber(view.k, 1);
  const width = Math.max(1, finiteNumber(viewport.width, 1));
  const height = Math.max(1, finiteNumber(viewport.height, 1));
  const contentW = Math.max(1, finiteNumber(content.width, 1));
  const contentH = Math.max(1, finiteNumber(content.height, 1));
  const keepX = Math.min(width * 0.42, 320);
  const keepY = Math.min(height * 0.42, 220);
  const centerX = finiteNumber(view.x) + (contentW * k) / 2;
  const centerY = finiteNumber(view.y) + (contentH * k) / 2;
  return {
    k,
    x: Math.min(width - keepX, Math.max(keepX, centerX)) - (contentW * k) / 2,
    y: Math.min(height - keepY, Math.max(keepY, centerY)) - (contentH * k) / 2,
  };
}

export function keepItemsVisible(
  view: PanView,
  viewport: ViewportSize,
  items: { x: number; y: number }[],
  itemWidth: number,
  itemHeight: number,
): PanView {
  if (!items.length) return view;
  const k = finiteNumber(view.k, 1);
  const visible = items.some((item) => {
    const left = view.x + item.x * k;
    const top = view.y + item.y * k;
    const right = left + itemWidth * k;
    const bottom = top + itemHeight * k;
    return right > 12 && left < viewport.width - 12 && bottom > 12 && top < viewport.height - 12;
  });
  if (visible) return view;
  const targetX = (viewport.width / 2 - view.x) / (k || 1);
  const targetY = (viewport.height / 2 - view.y) / (k || 1);
  let nearest = items[0];
  let best = Number.POSITIVE_INFINITY;
  for (const item of items) {
    const dx = item.x + itemWidth / 2 - targetX;
    const dy = item.y + itemHeight / 2 - targetY;
    const dist = dx * dx + dy * dy;
    if (dist < best) {
      best = dist;
      nearest = item;
    }
  }
  return {
    k,
    x: viewport.width / 2 - (nearest.x + itemWidth / 2) * k,
    y: viewport.height / 2 - (nearest.y + itemHeight / 2) * k,
  };
}

export function clampPan(view: PanView, viewport: ViewportSize, bounds: ContentBounds, keep?: number): PanView {
  const k = finiteNumber(view.k, 1);
  const width = Math.max(1, finiteNumber(viewport.width, 1));
  const height = Math.max(1, finiteNumber(viewport.height, 1));
  const keepX = Math.min(width, Math.max(keep ?? 0, Math.min(280, width * 0.38), 140));
  const keepY = Math.min(height, Math.max(keep ?? 0, Math.min(220, height * 0.38), 120));
  const minX = finiteNumber(bounds.minX);
  const minY = finiteNumber(bounds.minY);
  const maxX = Math.max(minX + 1, finiteNumber(bounds.maxX, minX + 1));
  const maxY = Math.max(minY + 1, finiteNumber(bounds.maxY, minY + 1));

  let minViewX = keepX - maxX * k;
  let maxViewX = width - keepX - minX * k;
  let minViewY = keepY - maxY * k;
  let maxViewY = height - keepY - minY * k;

  if (minViewX > maxViewX) {
    const mid = (minViewX + maxViewX) / 2;
    minViewX = mid;
    maxViewX = mid;
  }
  if (minViewY > maxViewY) {
    const mid = (minViewY + maxViewY) / 2;
    minViewY = mid;
    maxViewY = mid;
  }

  return {
    k,
    x: Math.min(maxViewX, Math.max(minViewX, finiteNumber(view.x))),
    y: Math.min(maxViewY, Math.max(minViewY, finiteNumber(view.y))),
  };
}
