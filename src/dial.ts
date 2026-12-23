const SVG = 'http://www.w3.org/2000/svg';
const CENTER = { x: 200, y: 198 };
const WEDGE_RADIUS = 140;
const LABEL_RADIUS = 171;
const MOST_LABELS = 12;

/** A point at `turn` (0 to 1, clockwise from the top) on a circle around the center. */
function point(turn: number, radius: number): { x: string; y: string } {
  const angle = turn * 2 * Math.PI;
  return {
    x: (CENTER.x + radius * Math.sin(angle)).toFixed(1),
    y: (CENTER.y - radius * Math.cos(angle)).toFixed(1),
  };
}

/** The path of a wedge that covers `fraction` of the dial, clockwise from the top. */
export function wedgePath(fraction: number): string {
  // An arc that ends where it starts draws nothing, so a full dial stops just short of it.
  const turn = Math.min(0.9999, Math.max(0, fraction));
  const start = point(0, WEDGE_RADIUS);
  const end = point(turn, WEDGE_RADIUS);
  const large = turn > 0.5 ? 1 : 0;
  return `M${CENTER.x} ${CENTER.y}L${start.x} ${start.y}A${WEDGE_RADIUS} ${WEDGE_RADIUS} 0 ${large} 1 ${end.x} ${end.y}Z`;
}

/** The numbers around the dial: every minute up to 12, then twelve even steps. */
export function dialLabels(minutes: number): string[] {
  const count = Math.min(minutes, MOST_LABELS);
  return Array.from({ length: count }, (_, index) => {
    const value = (minutes * index) / count;
    return Number.isInteger(value) ? String(value) : value.toFixed(1);
  });
}

export function drawScale(group: SVGGElement, minutes: number): void {
  const ticks = Array.from({ length: 60 }, (_, index) => {
    const major = index % 5 === 0;
    const inner = point(index / 60, 146);
    const outer = point(index / 60, major ? 157 : 152);
    const tick = document.createElementNS(SVG, 'path');
    tick.setAttribute('d', `M${inner.x} ${inner.y}L${outer.x} ${outer.y}`);
    tick.setAttribute('class', major ? 'tick tick-major' : 'tick');
    return tick;
  });
  const labels = dialLabels(minutes).map((label, index, all) => {
    const { x, y } = point(index / all.length, LABEL_RADIUS);
    const text = document.createElementNS(SVG, 'text');
    text.setAttribute('x', x);
    text.setAttribute('y', y);
    text.setAttribute('class', 'tick-label');
    text.textContent = label;
    return text;
  });
  group.replaceChildren(...ticks, ...labels);
}
