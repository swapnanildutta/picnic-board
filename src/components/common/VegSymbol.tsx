import { FoodPreference } from '../../types/picnic';
import { FOOD_PREFERENCE_LABELS, nextFoodPreference } from '../../utils/calculations';

interface VegSymbolProps {
  preference?: FoodPreference;
  isVeg?: boolean;
  size?: 'sm' | 'md';
  showLabel?: boolean;
}

/** Meal-type icon: emerald dot (Veg), amber triangle (Chicken Only), rose triangle (Non-Veg). */
export function VegSymbol({
  preference,
  isVeg,
  size = 'sm',
  showLabel = false,
}: VegSymbolProps) {
  const pref: FoodPreference = preference ?? (isVeg ? 'veg' : 'non_veg');
  const boxSize = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';
  const dotSize = size === 'sm' ? 'w-1.5 h-1.5' : 'w-2 h-2';
  const triSize = size === 'sm' ? 'w-2 h-2' : 'w-2.5 h-2.5';

  if (pref === 'veg') {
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

  if (pref === 'chicken_only') {
    return (
      <span
        className="inline-flex items-center gap-1 shrink-0"
        title="Non-Veg (Chicken Only)"
        aria-label="Non-Veg (Chicken Only)"
      >
        <span
          className={`${boxSize} rounded-[2px] border-[1.5px] border-amber-600 bg-white inline-flex items-center justify-center`}
        >
          <svg
            viewBox="0 0 10 10"
            className={`${triSize} fill-amber-600`}
            aria-hidden="true"
          >
            <polygon points="5,1.5 9,8.5 1,8.5" />
          </svg>
        </span>
        {showLabel && (
          <span className="text-xs font-medium text-amber-700">Chicken Only</span>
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
  preference: FoodPreference;
  disabled?: boolean;
  onToggle: () => void;
}

/** Clickable inline meal logo next to a person's name (cycles Non-Veg → Chicken Only → Veg). */
export function MealLogoButton({
  preference,
  disabled = false,
  onToggle,
}: MealLogoButtonProps) {
  const nextLabel = FOOD_PREFERENCE_LABELS[nextFoodPreference(preference)];
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      title={`${FOOD_PREFERENCE_LABELS[preference]} (click to switch to ${nextLabel})`}
      className="inline-flex items-center justify-center p-0.5 rounded hover:bg-[#EBECF0] transition-colors cursor-pointer disabled:cursor-default disabled:hover:bg-transparent shrink-0"
    >
      <VegSymbol preference={preference} size="sm" />
    </button>
  );
}

interface VegToggleButtonProps {
  preference: FoodPreference;
  disabled?: boolean;
  compact?: boolean;
  onToggle: () => void;
}

const PREF_BUTTON_STYLE: Record<FoodPreference, string> = {
  non_veg:
    'bg-rose-50/70 border-rose-200 text-rose-800 hover:bg-rose-100/80',
  chicken_only:
    'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100',
  veg: 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100',
};

/** Interactive meal preference button for person cards and table rows. */
export function VegToggleButton({
  preference,
  disabled = false,
  compact = false,
  onToggle,
}: VegToggleButtonProps) {
  const nextLabel = FOOD_PREFERENCE_LABELS[nextFoodPreference(preference)];
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onToggle}
      title={`${FOOD_PREFERENCE_LABELS[preference]} (click to switch to ${nextLabel})`}
      className={`inline-flex items-center justify-center gap-1.5 rounded border text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-default whitespace-nowrap ${
        compact ? 'px-2 py-1' : 'px-3 py-2 sm:py-1.5'
      } ${PREF_BUTTON_STYLE[preference]}`}
    >
      <VegSymbol preference={preference} size="sm" />
      <span>{FOOD_PREFERENCE_LABELS[preference]}</span>
    </button>
  );
}

interface FoodPreferenceSelectorProps {
  value: FoodPreference;
  disabled?: boolean;
  onChange: (value: FoodPreference) => void;
}

const SELECTOR_OPTIONS: { id: FoodPreference; label: string }[] = [
  { id: 'non_veg', label: 'Non-Veg' },
  { id: 'chicken_only', label: 'Chicken Only' },
  { id: 'veg', label: 'Veg' },
];

/** Direct 3-choice selector for forms and drawers. */
export function FoodPreferenceSelector({
  value,
  disabled = false,
  onChange,
}: FoodPreferenceSelectorProps) {
  return (
    <div className="grid grid-cols-3 gap-1.5">
      {SELECTOR_OPTIONS.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            disabled={disabled}
            onClick={() => onChange(opt.id)}
            aria-pressed={active}
            className={`inline-flex items-center justify-center gap-1.5 rounded border px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-default ${
              active
                ? `${PREF_BUTTON_STYLE[opt.id]} ring-1 ring-inset ring-current/20 font-semibold`
                : 'bg-white border-[#DFE1E6] text-[#5E6C84] hover:bg-[#EBECF0]'
            }`}
          >
            <VegSymbol preference={opt.id} size="sm" />
            <span className="truncate">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
