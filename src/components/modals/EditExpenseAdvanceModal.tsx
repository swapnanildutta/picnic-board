import { useState } from 'react';
import { Check, Pencil } from 'lucide-react';
import { FoodPreference, MealPlateBreakdown } from '../../types/picnic';
import {
  DEFAULT_MEAL_PLATE_RATES,
  FOOD_PREFERENCE_ORDER,
  MealHeadcountBreakdown,
  ResolvedExpense,
  formatINR,
  resolveExpenseMealConfig,
} from '../../utils/calculations';
import { MealPlateDenominationsEditor } from './MealPlateDenominationsEditor';
import { ModalShell } from './ModalShell';

interface EditExpenseAdvanceModalProps {
  expense: ResolvedExpense;
  activeMealBreakdown?: MealHeadcountBreakdown;
  onClose: () => void;
  onSave: (
    expenseId: string,
    patch: {
      advancePaid: number;
      paidBy: string;
      notes: string;
      totalCost?: number;
      quantityMode?: 'auto_active' | 'custom';
      mealBreakdown?: MealPlateBreakdown;
    }
  ) => void;
}

export function EditExpenseAdvanceModal({
  expense,
  activeMealBreakdown = {
    non_veg: expense.computedQuantity,
    chicken_only: 0,
    veg: 0,
    total: expense.computedQuantity,
  },
  onClose,
  onSave,
}: EditExpenseAdvanceModalProps) {
  const initialMealConfig = resolveExpenseMealConfig(expense);
  const [useMealRates, setUseMealRates] = useState(Boolean(initialMealConfig?.enabled));
  const [quantityMode, setQuantityMode] = useState<'auto_active' | 'custom'>(
    expense.quantityMode
  );
  const [mealRates, setMealRates] = useState<Record<FoodPreference, number>>({
    non_veg: initialMealConfig?.rates?.non_veg ?? DEFAULT_MEAL_PLATE_RATES.non_veg,
    chicken_only:
      initialMealConfig?.rates?.chicken_only ?? DEFAULT_MEAL_PLATE_RATES.chicken_only,
    veg: initialMealConfig?.rates?.veg ?? DEFAULT_MEAL_PLATE_RATES.veg,
  });
  const [mealCounts, setMealCounts] = useState<Record<FoodPreference, number>>({
    non_veg: initialMealConfig?.customCounts?.non_veg ?? activeMealBreakdown.non_veg,
    chicken_only:
      initialMealConfig?.customCounts?.chicken_only ?? activeMealBreakdown.chicken_only,
    veg: initialMealConfig?.customCounts?.veg ?? activeMealBreakdown.veg,
  });

  const [isEditingTotal, setIsEditingTotal] = useState(false);
  const [totalAmountInput, setTotalAmountInput] = useState(
    Math.round(expense.computedTotal * 100) / 100
  );
  const [advancePaid, setAdvancePaid] = useState(expense.advancePaid);
  const [paidBy, setPaidBy] = useState(expense.paidBy || 'Common Pool');
  const [notes, setNotes] = useState(expense.notes || '');

  const effectiveMealCounts =
    quantityMode === 'custom' ? mealCounts : activeMealBreakdown;
  const computedMealTotal = FOOD_PREFERENCE_ORDER.reduce(
    (sum, pref) =>
      sum +
      Math.max(0, Number(effectiveMealCounts[pref]) || 0) *
        Math.max(0, Number(mealRates[pref]) || 0),
    0
  );

  const effectiveTotal = useMealRates
    ? computedMealTotal
    : Math.max(0, totalAmountInput);
  const currentDue = Math.max(0, effectiveTotal - advancePaid);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const totalChanged = Math.abs(effectiveTotal - expense.computedTotal) > 0.001;
    const mealBreakdownPayload: MealPlateBreakdown | undefined = useMealRates
      ? {
          enabled: true,
          rates: { ...mealRates },
          ...(quantityMode === 'custom' ? { customCounts: { ...mealCounts } } : {}),
        }
      : initialMealConfig
        ? {
            enabled: false,
            rates: { ...mealRates },
          }
        : undefined;

    onSave(expense.id, {
      advancePaid: Math.max(0, advancePaid),
      paidBy: paidBy.trim() || 'Common Pool',
      notes: notes.trim(),
      ...(totalChanged && !useMealRates ? { totalCost: effectiveTotal } : {}),
      ...(useMealRates ? { quantityMode } : {}),
      ...(mealBreakdownPayload !== undefined
        ? { mealBreakdown: mealBreakdownPayload }
        : {}),
    });
    onClose();
  };

  return (
    <ModalShell
      title="Update Advance / Payment"
      subtitle={expense.title}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        <div className="grid grid-cols-2 gap-3 p-2.5 rounded bg-[#FAFBFC] border border-[#DFE1E6]">
          <div>
            <div className="text-[#5E6C84]">Total Expense Cost</div>
            {isEditingTotal && !useMealRates ? (
              <div className="mt-1 flex items-center gap-1.5">
                <input
                  type="number"
                  min={0}
                  step="any"
                  autoFocus
                  aria-label="Total Expense Cost"
                  value={totalAmountInput}
                  onChange={(e) =>
                    setTotalAmountInput(Math.max(0, Number(e.target.value) || 0))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      setIsEditingTotal(false);
                    }
                  }}
                  className="w-28 bg-white border border-[#0052CC] rounded px-2 py-1 text-xs font-bold tabular-nums text-[#172B4D]"
                />
                <button
                  type="button"
                  onClick={() => setIsEditingTotal(false)}
                  title="Apply total amount"
                  aria-label="Apply total amount"
                  className="p-1 rounded bg-blue-50 text-[#0052CC] hover:bg-blue-100 border border-blue-200 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="mt-0.5 flex items-center gap-1.5">
                <span className="text-sm font-bold tabular-nums text-[#172B4D]">
                  {formatINR(effectiveTotal)}
                </span>
                {!useMealRates && (
                  <button
                    type="button"
                    onClick={() => setIsEditingTotal(true)}
                    title="Edit Total Expense Cost"
                    aria-label="Edit Total Expense Cost"
                    className="p-1 rounded text-[#5E6C84] hover:text-[#0052CC] hover:bg-[#EBECF0] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
            {!useMealRates &&
              expense.mode === 'per_person' &&
              isEditingTotal &&
              expense.computedQuantity > 0 && (
                <div className="text-[11px] text-[#5E6C84] mt-1">
                  Updates unit rate to{' '}
                  {formatINR(effectiveTotal / expense.computedQuantity)} ×{' '}
                  {expense.computedQuantity}
                </div>
              )}
          </div>
          <div className="text-right">
            <div className="text-[#5E6C84]">Remaining Due</div>
            <div className="text-sm font-bold tabular-nums text-amber-700 mt-0.5">
              {formatINR(currentDue)}
            </div>
          </div>
        </div>

        {expense.mode === 'per_person' && (
          <div className="space-y-2">
            <label className="flex items-center gap-2 cursor-pointer text-xs text-[#172B4D]">
              <input
                type="checkbox"
                checked={useMealRates}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setUseMealRates(checked);
                  if (checked) setIsEditingTotal(false);
                  else setTotalAmountInput(computedMealTotal);
                }}
                className="accent-[#0052CC]"
              />
              <span>
                Split by food preference (Non-Veg / Chicken Only / Veg plates)
              </span>
            </label>

            {useMealRates && (
              <MealPlateDenominationsEditor
                rates={mealRates}
                customCounts={mealCounts}
                quantityMode={quantityMode}
                activeMealBreakdown={activeMealBreakdown}
                onChangeRate={(pref, val) =>
                  setMealRates((prev) => ({ ...prev, [pref]: val }))
                }
                onChangeCount={(pref, val) =>
                  setMealCounts((prev) => ({ ...prev, [pref]: val }))
                }
                onChangeQuantityMode={setQuantityMode}
              />
            )}
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-[#5E6C84]">Advance / Amount Paid (₹)</label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAdvancePaid(Math.round(effectiveTotal / 2))}
                className="text-xs text-[#0052CC] hover:underline cursor-pointer"
              >
                50%
              </button>
              <button
                type="button"
                onClick={() => setAdvancePaid(Math.round(effectiveTotal))}
                className="text-xs text-emerald-700 font-medium hover:underline cursor-pointer"
              >
                Full Paid
              </button>
            </div>
          </div>
          <input
            type="number"
            min={0}
            step="any"
            value={advancePaid}
            onChange={(e) => setAdvancePaid(Math.max(0, Number(e.target.value) || 0))}
            className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 sm:py-1.5 tabular-nums font-semibold"
          />
        </div>

        <div>
          <label className="block text-[#5E6C84] mb-1">Paid By</label>
          <input
            type="text"
            value={paidBy}
            onChange={(e) => setPaidBy(e.target.value)}
            className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 sm:py-1.5"
          />
        </div>

        <div>
          <label className="block text-[#5E6C84] mb-1">Notes</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., Paid ₹2,000 booking advance via UPI"
            className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 sm:py-1.5"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[#DFE1E6]">
          <button
            type="button"
            onClick={onClose}
            className="text-xs px-3 py-2 sm:py-1.5 rounded border border-[#DFE1E6] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="text-xs font-semibold px-4 py-2 sm:py-1.5 rounded bg-[#0052CC] text-white hover:bg-[#0747A6] cursor-pointer"
          >
            Save Payment
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
