import { useState } from 'react';
import {
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  ExpenseMode,
} from '../../types/picnic';
import { ModalShell } from './ModalShell';

interface AddExpenseModalProps {
  editionTitle: string;
  activeHeadcount: number;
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
    paidBy: string;
    notes: string;
  }) => void;
}

export function AddExpenseModal({
  editionTitle,
  activeHeadcount,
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
  const [advancePaid, setAdvancePaid] = useState(0);
  const [paidBy, setPaidBy] = useState('Common Pool');
  const [notes, setNotes] = useState('');

  const estimatedTotal =
    mode === 'aggregated'
      ? totalAmount
      : unitCost * (quantityMode === 'custom' ? customQuantity : activeHeadcount);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSubmit({
      title,
      category,
      mode,
      totalAmount,
      unitCost,
      quantityMode,
      customQuantity,
      advancePaid,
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
                  onChange={(e) => setUnitCost(Math.max(0, Number(e.target.value) || 0))}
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
