export const QR_GRID_SIZE = 21;

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Shared deterministic QR-like module matrix used by both inline SVG and PDF export */
export function generateQrCells(value: string): Array<{ x: number; y: number }> {
  const grid = QR_GRID_SIZE;
  const seed = hashString(value || 'STAR-TRANS');

  const isFinder = (r: number, c: number) => {
    const inTopLeft = r < 7 && c < 7;
    const inTopRight = r < 7 && c >= grid - 7;
    const inBottomLeft = r >= grid - 7 && c < 7;
    return inTopLeft || inTopRight || inBottomLeft;
  };

  const finderCell = (r: number, c: number) => {
    const lr = r < 7 ? r : r - (grid - 7);
    const lc = c < 7 ? c : c - (grid - 7);
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
  };

  const cells: Array<{ x: number; y: number }> = [];
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      let filled = false;
      if (isFinder(r, c)) {
        filled = finderCell(r, c);
      } else if (
        (r === 7 && (c < 8 || c >= grid - 8)) ||
        (c === 7 && (r < 8 || r >= grid - 8))
      ) {
        filled = false;
      } else if (r === 6 || c === 6) {
        filled = (r + c) % 2 === 0;
      } else {
        const bit = ((seed ^ ((r + 1) * 73856093) ^ ((c + 1) * 19349663)) >>> 0) % 11;
        filled = bit < 5;
      }
      if (filled) {
        cells.push({ x: c, y: r });
      }
    }
  }

  return cells;
}
