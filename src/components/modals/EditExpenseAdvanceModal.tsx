import { useState } from 'react';
import { formatINR, ResolvedExpense } from '../../utils/calculations';
import { ModalShell } from './ModalShell';

interface EditExpenseAdvanceModalProps {
  expense: ResolvedExpense;
  onClose: () => void;
  onSave: (
    expenseId: string,
    patch: { advancePaid: number; paidBy: string; notes: string }
  ) => void;
}

export function EditExpenseAdvanceModal({
  expense,
  onClose,
  onSave,
}: EditExpenseAdvanceModalProps) {
  const [advancePaid, setAdvancePaid] = useState(expense.advancePaid);
  const [paidBy, setPaidBy] = useState(expense.paidBy || 'Common Pool');
  const [notes, setNotes] = useState(expense.notes || '');

  const currentDue = Math.max(0, expense.computedTotal - advancePaid);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(expense.id, {
      advancePaid: Math.max(0, advancePaid),
      paidBy: paidBy.trim() || 'Common Pool',
      notes: notes.trim(),
    });
    onClose();
  };

  return (
    <ModalShell
      title="Update Advance / Payment"
      subtitle={`${expense.key} • ${expense.title}`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        <div className="grid grid-cols-2 gap-3 p-2.5 rounded bg-[#FAFBFC] border border-[#DFE1E6]">
          <div>
            <div className="text-[#5E6C84]">Total Expense Cost</div>
            <div className="text-sm font-bold tabular-nums text-[#172B4D]">
              {formatINR(expense.computedTotal)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[#5E6C84]">Remaining Due</div>
            <div className="text-sm font-bold tabular-nums text-amber-700">
              {formatINR(currentDue)}
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-[#5E6C84]">Advance / Amount Paid (₹)</label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAdvancePaid(Math.round(expense.computedTotal / 2))}
                className="text-xs text-[#0052CC] hover:underline cursor-pointer"
              >
                50%
              </button>
              <button
                type="button"
                onClick={() => setAdvancePaid(Math.round(expense.computedTotal))}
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
            autoFocus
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
