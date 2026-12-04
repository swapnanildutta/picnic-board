interface VegSymbolProps {
  isVeg?: boolean;
  size?: 'sm' | 'md';
  showLabel?: boolean;
}

/** Standard Indian meal-type icon: green dot-in-square for Veg, red/brown triangle-in-square for Non-Veg. */
export function VegSymbol({
  isVeg = true,
  size = 'sm',
  showLabel = false,
}: VegSymbolProps) {
  const boxSize = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';
  const dotSize = size === 'sm' ? 'w-1.5 h-1.5' : 'w-2 h-2';
  const triSize = size === 'sm' ? 'w-2 h-2' : 'w-2.5 h-2.5';

  if (isVeg) {
    return (
      <span
        className="inline-flex items-center gap-1 shrink-0"
        title="Veg"
        aria-label="Veg"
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

  return (
    <span
      className="inline-flex items-center gap-1 shrink-0"
      title="Non-Veg"
      aria-label="Non-Veg"
    >
      <span
        className={`${boxSize} rounded-[2px] border-[1.5px] border-rose-700 bg-white inline-flex items-center justify-center`}
      >
        <svg
          viewBox="0 0 10 10"
          className={`${triSize} fill-rose-700`}
          aria-hidden="true"
        >
          <polygon points="5,1.5 9,8.5 1,8.5" />
        </svg>
      </span>
      {showLabel && (
        <span className="text-xs font-medium text-rose-700">Non-Veg</span>
      )}
    </span>
  );
}

interface MealLogoButtonProps {
  isVeg: boolean;
  disabled?: boolean;
  onToggle: () => void;
}

/** Clickable inline meal logo next to a person's name (Non-Veg by default, click to toggle Veg). */
export function MealLogoButton({
  isVeg,
  disabled = false,
  onToggle,
}: MealLogoButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      aria-pressed={isVeg}
      title={
        isVeg
          ? 'Veg (click to switch to Non-Veg)'
          : 'Non-Veg (click to switch to Veg)'
      }
      className="inline-flex items-center justify-center p-0.5 rounded hover:bg-[#EBECF0] transition-colors cursor-pointer disabled:cursor-default disabled:hover:bg-transparent shrink-0"
    >
      <VegSymbol isVeg={isVeg} size="sm" />
    </button>
  );
}

interface VegToggleButtonProps {
  isVeg: boolean;
  disabled?: boolean;
  compact?: boolean;
  onToggle: () => void;
}

/** Interactive Veg / Non-Veg toggle button for person cards, rows, drawers, and modals. */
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
      title={
        isVeg
          ? 'Veg (click to switch to Non-Veg)'
          : 'Non-Veg (click to switch to Veg)'
      }
      className={`inline-flex items-center justify-center gap-1.5 rounded border text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-default whitespace-nowrap ${
        compact ? 'px-2 py-1' : 'px-3 py-2 sm:py-1.5'
      } ${
        isVeg
          ? 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
          : 'bg-rose-50/70 border-rose-200 text-rose-800 hover:bg-rose-100/80'
      }`}
    >
      <VegSymbol isVeg={isVeg} size="sm" />
      <span>{isVeg ? 'Veg' : 'Non-Veg'}</span>
    </button>
  );
}
