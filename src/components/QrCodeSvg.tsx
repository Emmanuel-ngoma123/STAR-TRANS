import { QR_GRID_SIZE, generateQrCells } from '../utils/qrMatrix';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  className?: string;
}

/** Deterministic crisp SVG QR-like matrix for e-ticket visual verification */
export function QrCodeSvg({ value, size = 120, className = '' }: QrCodeSvgProps) {
  const cells = generateQrCells(value);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${QR_GRID_SIZE} ${QR_GRID_SIZE}`}
      role="img"
      aria-label={`Code QR du billet ${value}`}
      className={`bg-white p-1.5 rounded border border-slate-200 ${className}`}
    >
      <rect width={QR_GRID_SIZE} height={QR_GRID_SIZE} fill="#FFFFFF" />
      {cells.map((cell) => (
        <rect
          key={`${cell.x}-${cell.y}`}
          x={cell.x}
          y={cell.y}
          width={1}
          height={1}
          fill="#0B1F3A"
        />
      ))}
    </svg>
  );
}
