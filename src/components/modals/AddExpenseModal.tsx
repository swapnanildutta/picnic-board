import { useState } from 'react';
import {
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  ExpenseMode,
  FoodPreference,
  MealPlateBreakdown,
} from '../../types/picnic';
import {
  DEFAULT_MEAL_PLATE_RATES,
  FOOD_PREFERENCE_ORDER,
  MealHeadcountBreakdown,
} from '../../utils/calculations';
import { MealPlateDenominationsEditor } from './MealPlateDenominationsEditor';
import { ModalShell } from './ModalShell';

interface AddExpenseModalProps {
  editionTitle: string;
  activeHeadcount: number;
  activeMealBreakdown?: MealHeadcountBreakdown;
  onClose: () => void;
  onSubmit: (data: {
    title: string;
    category: ExpenseCategory;
    mode: ExpenseMode;
    totalAmount: number;
    unitCost: number;
    quantityMode: 'auto_active' | 'custom';
    customQuantity: number;
    advancePaid: number;
    mealBreakdown?: MealPlateBreakdown;
    paidBy: string;
    notes: string;
  }) => void;
}

export function AddExpenseModal({
  editionTitle,
  activeHeadcount,
  activeMealBreakdown = {
    non_veg: activeHeadcount,
    chicken_only: 0,
    veg: 0,
    total: activeHeadcount,
  },
  onClose,
  onSubmit,
}: AddExpenseModalProps) {
  const [title, setTitle] = useState('');
  const [mode, setMode] = useState<ExpenseMode>('per_person');
  const [category, setCategory] = useState<ExpenseCategory>('Food & Drinks');
  const [unitCost, setUnitCost] = useState(250);
  const [quantityMode, setQuantityMode] = useState<'auto_active' | 'custom'>('auto_active');
  const [customQuantity, setCustomQuantity] = useState(10);
  const [totalAmount, setTotalAmount] = useState(5000);
  const [useMealRates, setUseMealRates] = useState(false);
  const [mealRates, setMealRates] = useState<Record<FoodPreference, number>>({
    ...DEFAULT_MEAL_PLATE_RATES,
  });
  const [mealCounts, setMealCounts] = useState<Record<FoodPreference, number>>({
    non_veg: activeMealBreakdown.non_veg,
    chicken_only: activeMealBreakdown.chicken_only,
    veg: activeMealBreakdown.veg,
  });
  const [advancePaid, setAdvancePaid] = useState(0);
  const [paidBy, setPaidBy] = useState('Common Pool');
  const [notes, setNotes] = useState('');

  const effectiveMealCounts =
    quantityMode === 'custom' ? mealCounts : activeMealBreakdown;
  const mealEstimatedTotal = FOOD_PREFERENCE_ORDER.reduce(
    (sum, pref) =>
      sum +
      Math.max(0, Number(effectiveMealCounts[pref]) || 0) *
        Math.max(0, Number(mealRates[pref]) || 0),
    0
  );

  const estimatedTotal =
    mode === 'aggregated'
      ? totalAmount
      : useMealRates
        ? mealEstimatedTotal
        : unitCost * (quantityMode === 'custom' ? customQuantity : activeHeadcount);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const mealBreakdown: MealPlateBreakdown | undefined =
      mode === 'per_person' && useMealRates
        ? {
            enabled: true,
            rates: { ...mealRates },
            ...(quantityMode === 'custom' ? { customCounts: { ...mealCounts } } : {}),
          }
        : undefined;
    const customPlates =
      mealCounts.non_veg + mealCounts.chicken_only + mealCounts.veg;

    onSubmit({
      title,
      category,
      mode,
      totalAmount,
      unitCost: useMealRates ? mealRates.non_veg : unitCost,
      quantityMode,
      customQuantity: useMealRates && quantityMode === 'custom' ? customPlates : customQuantity,
      advancePaid,
      mealBreakdown,
      paidBy,
      notes,
    });
    onClose();
  };

  return (
    <ModalShell title={`Add Expense (${editionTitle})`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        <div>
          <label className="block text-[#5E6C84] mb-1">Expense Title *</label>
          <input
            type="text"
            required
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Boat Ride / Evening Snacks"
            className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 sm:py-1.5"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[#5E6C84] mb-1">Expense Mode</label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as ExpenseMode)}
              className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 sm:py-1.5"
            >
              <option value="per_person">Per-Person (₹/head)</option>
              <option value="aggregated">Aggregated (Lump sum)</option>
            </select>
          </div>
          <div>
            <label className="block text-[#5E6C84] mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 sm:py-1.5"
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {mode === 'per_person' ? (
          <div className="space-y-3">
            <label className="flex items-center gap-2 cursor-pointer text-xs text-[#172B4D]">
              <input
                type="checkbox"
                checked={useMealRates}
                onChange={(e) => setUseMealRates(e.target.checked)}
                className="accent-[#0052CC]"
              />
              <span>
                Split by food preference (Non-Veg ₹590 / Chicken Only ₹490 / Veg ₹390)
              </span>
            </label>

            {useMealRates ? (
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
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[#5E6C84] mb-1">
                      Unit Cost per Person (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={unitCost}
                      onChange={(e) =>
                        setUnitCost(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 sm:py-1.5 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[#5E6C84] mb-1">Quantity Basis</label>
                    <select
                      value={quantityMode}
                      onChange={(e) =>
                        setQuantityMode(e.target.value as 'auto_active' | 'custom')
                      }
                      className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 sm:py-1.5"
                    >
                      <option value="auto_active">
                        Auto-sync Active ({activeHeadcount})
                      </option>
                      <option value="custom">Custom Count</option>
                    </select>
                  </div>
                </div>
                {quantityMode === 'custom' && (
                  <div>
                    <label className="block text-[#5E6C84] mb-1">Custom Quantity</label>
                    <input
                      type="number"
                      min={0}
                      value={customQuantity}
                      onChange={(e) =>
                        setCustomQuantity(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 sm:py-1.5 tabular-nums"
                    />
                  </div>
                )}
              </>
            )}
          </div>
        ) : (
          <div>
            <label className="block text-[#5E6C84] mb-1">
              Total Aggregated Amount (₹)
            </label>
            <input
              type="number"
              min={0}
              step="any"
              value={totalAmount}
              onChange={(e) =>
                setTotalAmount(Math.max(0, Number(e.target.value) || 0))
              }
              className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 sm:py-1.5 tabular-nums"
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[#5E6C84]">Advance Paid (₹)</label>
              <button
                type="button"
                onClick={() => setAdvancePaid(Math.round(estimatedTotal))}
                className="text-xs text-[#0052CC] hover:underline cursor-pointer"
              >
                Full Paid
              </button>
            </div>
            <input
              type="number"
              min={0}
              step="any"
              value={advancePaid}
              onChange={(e) => setAdvancePaid(Math.max(0, Number(e.target.value) || 0))}
              className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 sm:py-1.5 tabular-nums"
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
        </div>

        <div>
          <label className="block text-[#5E6C84] mb-1">Notes (Optional)</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., Includes toll & driver allowance"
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
            Add Expense
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
