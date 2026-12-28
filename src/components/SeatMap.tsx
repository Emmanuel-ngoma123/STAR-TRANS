interface SeatMapProps {
  capacity: number;
  occupiedSeats: number[];
  selectedSeats: number[];
  maxSelectable: number;
  onToggleSeat: (seatNumber: number) => void;
  title?: string;
}

export function SeatMap({
  capacity,
  occupiedSeats,
  selectedSeats,
  maxSelectable,
  onToggleSeat,
  title,
}: SeatMapProps) {
  const occupiedSet = new Set(occupiedSeats);
  const selectedSet = new Set(selectedSeats);
  const rowsCount = Math.ceil(capacity / 4);

  const renderSeat = (seatNum: number) => {
    if (seatNum > capacity) return <div key={`empty-${seatNum}`} className="w-10 h-10" />;
    const isOccupied = occupiedSet.has(seatNum);
    const isSelected = selectedSet.has(seatNum);
    const isVipRow = seatNum <= 8;
    const isDisabled = isOccupied || (!isSelected && selectedSeats.length >= maxSelectable);

    let stateClasses =
      'bg-white border-slate-300 text-[#0B1F3A] hover:border-[#0B1F3A] hover:bg-slate-50';
    let stateLabel = isVipRow ? 'avant disponible' : 'disponible';

    if (isOccupied) {
      stateClasses = 'bg-slate-200 border-slate-300 text-slate-400 cursor-not-allowed';
      stateLabel = 'occupé';
    } else if (isSelected) {
      stateClasses = 'bg-[#D97706] border-[#B45309] text-white font-semibold';
      stateLabel = 'sélectionné';
    } else if (isVipRow) {
      stateClasses =
        'bg-amber-50/70 border-amber-300 text-[#0B1F3A] hover:border-[#D97706] hover:bg-amber-50';
    }

    return (
      <button
        key={seatNum}
        type="button"
        disabled={isDisabled}
        aria-pressed={isSelected}
        aria-label={`Siège ${seatNum}, ${stateLabel}`}
        onClick={() => onToggleSeat(seatNum)}
        className={`w-10 h-10 sm:w-11 sm:h-11 rounded-md border text-xs font-mono tabular-nums transition-colors flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3A] ${
          isDisabled && !isOccupied ? 'opacity-55 cursor-not-allowed' : !isOccupied ? 'cursor-pointer' : ''
        } ${stateClasses}`}
      >
        {seatNum}
      </button>
    );
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-slate-100">
        <div>
          <h3 className="font-display text-base font-bold text-[#0B1F3A]">
            {title || 'Plan interactif du bus'}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {selectedSeats.length} place{selectedSeats.length > 1 ? 's' : ''} sélectionnée{selectedSeats.length > 1 ? 's' : ''} sur {maxSelectable}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-sm bg-white border border-slate-300" />
            Libre
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-sm bg-amber-50 border border-amber-300" />
            Avant
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-sm bg-[#D97706] border border-[#B45309]" />
            Sélectionné
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-sm bg-slate-200 border border-slate-300" />
            Occupé
          </span>
        </div>
      </div>

      {/* Coach shell */}
      <div className="max-w-[320px] mx-auto bg-slate-50 border border-slate-300 rounded-2xl p-4">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-dashed border-slate-300 text-xs font-medium text-slate-500">
          <span>Avant · Porte</span>
          <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-semibold">
            Chauffeur
          </span>
        </div>

        <div className="space-y-2.5">
          {Array.from({ length: rowsCount }).map((_, rowIdx) => {
            const base = rowIdx * 4 + 1;
            return (
              <div key={rowIdx} className="grid grid-cols-5 gap-2 items-center justify-items-center">
                {renderSeat(base)}
                {renderSeat(base + 1)}
                <div className="text-[11px] font-mono text-slate-400 select-none">
                  {rowIdx + 1}
                </div>
                {renderSeat(base + 2)}
                {renderSeat(base + 3)}
              </div>
            );
          })}
        </div>

        <div className="mt-4 pt-3 border-t border-dashed border-slate-300 flex items-center justify-between text-xs text-slate-500">
          <span>Arrière · Soute</span>
          <span>Issue secours</span>
        </div>
      </div>
    </div>
  );
}
