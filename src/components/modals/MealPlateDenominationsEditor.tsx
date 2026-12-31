import { FoodPreference } from '../../types/picnic';
import {
  FOOD_PREFERENCE_LABELS,
  FOOD_PREFERENCE_ORDER,
  MealHeadcountBreakdown,
  formatINR,
} from '../../utils/calculations';
import { VegSymbol } from '../common/VegSymbol';

interface MealPlateDenominationsEditorProps {
  rates: Record<FoodPreference, number>;
  customCounts: Record<FoodPreference, number>;
  quantityMode: 'auto_active' | 'custom';
  activeMealBreakdown: MealHeadcountBreakdown;
  onChangeRate: (pref: FoodPreference, rate: number) => void;
  onChangeCount: (pref: FoodPreference, count: number) => void;
  onChangeQuantityMode: (mode: 'auto_active' | 'custom') => void;
}

/** Editable Non-Veg / Chicken Only / Veg plate rates and headcount breakdown. */
export function MealPlateDenominationsEditor({
  rates,
  customCounts,
  quantityMode,
  activeMealBreakdown,
  onChangeRate,
  onChangeCount,
  onChangeQuantityMode,
}: MealPlateDenominationsEditorProps) {
  const effectiveCounts =
    quantityMode === 'custom' ? customCounts : activeMealBreakdown;

  const totalPlates = FOOD_PREFERENCE_ORDER.reduce(
    (sum, pref) => sum + Math.max(0, Number(effectiveCounts[pref]) || 0),
    0
  );
  const totalCost = FOOD_PREFERENCE_ORDER.reduce(
    (sum, pref) =>
      sum +
      Math.max(0, Number(effectiveCounts[pref]) || 0) *
        Math.max(0, Number(rates[pref]) || 0),
    0
  );

  return (
    <div className="p-2.5 rounded bg-[#FAFBFC] border border-[#DFE1E6] space-y-2 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-[#172B4D]">
          Meal Plate Denominations
        </span>
        <select
          aria-label="Plate Quantity Basis"
          value={quantityMode}
          onChange={(e) =>
            onChangeQuantityMode(e.target.value as 'auto_active' | 'custom')
          }
          className="bg-white border border-[#DFE1E6] rounded px-2 py-1 text-xs"
        >
          <option value="auto_active">
            Auto-sync Active Seats ({activeMealBreakdown.total})
          </option>
          <option value="custom">Custom Plate Counts</option>
        </select>
      </div>

      <div className="space-y-1.5">
        {FOOD_PREFERENCE_ORDER.map((pref) => {
          const rate = Math.max(0, Number(rates[pref]) || 0);
          const count = Math.max(0, Number(effectiveCounts[pref]) || 0);
          const subtotal = rate * count;
          return (
            <div
              key={pref}
              className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-2 bg-white border border-[#EBECF0] rounded px-2 py-1.5"
            >
              <span className="inline-flex items-center gap-1.5 font-medium text-[#172B4D]">
                <VegSymbol preference={pref} size="sm" />
                <span>{FOOD_PREFERENCE_LABELS[pref]}</span>
              </span>
              <div className="flex items-center gap-1">
                <span className="text-[#5E6C84]">₹</span>
                <input
                  type="number"
                  min={0}
                  step="any"
                  aria-label={`${FOOD_PREFERENCE_LABELS[pref]} rate`}
                  value={rate}
                  onChange={(e) =>
                    onChangeRate(pref, Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-16 bg-[#FAFBFC] border border-[#DFE1E6] rounded px-1.5 py-1 text-right tabular-nums"
                />
              </div>
              <div className="flex items-center gap-1">
                <span className="text-[#5E6C84]">×</span>
                {quantityMode === 'custom' ? (
                  <input
                    type="number"
                    min={0}
                    aria-label={`${FOOD_PREFERENCE_LABELS[pref]} count`}
                    value={count}
                    onChange={(e) =>
                      onChangeCount(
                        pref,
                        Math.max(0, Math.round(Number(e.target.value) || 0))
                      )
                    }
                    className="w-14 bg-[#FAFBFC] border border-[#DFE1E6] rounded px-1.5 py-1 text-right tabular-nums"
                  />
                ) : (
                  <span className="w-10 text-right tabular-nums font-medium text-[#5E6C84]">
                    {count}
                  </span>
                )}
              </div>
              <span className="w-20 text-right font-semibold tabular-nums text-[#172B4D]">
                {formatINR(subtotal)}
              </span>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between pt-1.5 border-t border-[#DFE1E6] font-semibold">
        <span className="text-[#5E6C84]">
          Total ({totalPlates} plates)
        </span>
        <span className="text-[#0052CC] tabular-nums">
          {formatINR(totalCost)}
        </span>
      </div>
    </div>
  );
}
