interface VegSymbolProps {
  size?: 'sm' | 'md';
  showLabel?: boolean;
}

/** Classic green square-and-dot vegetarian indicator. */
export function VegSymbol({ size = 'sm', showLabel = false }: VegSymbolProps) {
  const boxSize = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';
  const dotSize = size === 'sm' ? 'w-1.5 h-1.5' : 'w-2 h-2';

  return (
    <span
      className="inline-flex items-center gap-1 shrink-0"
      title="Vegetarian"
      aria-label="Vegetarian"
    >
      <span
        className={`${boxSize} rounded-[2px] border-[1.5px] border-emerald-700 bg-white inline-flex items-center justify-center`}
      >
        <span className={`${dotSize} rounded-full bg-emerald-600`} />
      </span>
      {showLabel && (
        <span className="text-xs font-medium text-emerald-700">Veg</span>
      )}
    </span>
  );
}

interface VegToggleButtonProps {
  isVeg: boolean;
  disabled?: boolean;
  compact?: boolean;
  onToggle: () => void;
}

/** Interactive Veg toggle button for person cards, rows, drawers, and modals. */
export function VegToggleButton({
  isVeg,
  disabled = false,
  compact = false,
  onToggle,
}: VegToggleButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onToggle}
      aria-pressed={isVeg}
      title={isVeg ? 'Marked Veg (click to unset)' : 'Mark as Veg'}
      className={`inline-flex items-center justify-center gap-1.5 rounded border text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-default ${
        compact ? 'px-2 py-1' : 'px-3 py-2 sm:py-1.5'
      } ${
        isVeg
          ? 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
          : 'bg-[#FAFBFC] border-[#DFE1E6] text-[#5E6C84] hover:bg-[#EBECF0]'
      }`}
    >
      <VegSymbol size="sm" />
      <span>{isVeg ? 'Veg' : compact ? 'Veg' : 'Mark as Veg'}</span>
    </button>
  );
}
