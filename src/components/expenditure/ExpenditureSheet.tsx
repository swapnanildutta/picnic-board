import { useState } from 'react';
import { ExpenseMode, HeadcountBasis, PicnicEdition } from '../../types/picnic';
import {
  EditionMetrics,
  ResolvedExpense,
  compareAlphabetical,
  formatINR,
  formatSignedINR,
} from '../../utils/calculations';
import { VegSymbol } from '../common/VegSymbol';

interface ExpenditureSheetProps {
  edition: PicnicEdition;
  metrics: EditionMetrics;
  search: string;
  canEdit: boolean;
  onEditCarryForward: () => void;
  onChangeHeadcountBasis: (basis: HeadcountBasis) => void;
  onEditExpenseAdvance: (expense: ResolvedExpense) => void;
  onDeleteExpense: (expenseId: string) => void;
}

function PaymentStatusBadge({ status }: { status: ResolvedExpense['paymentStatus'] }) {
  if (status === 'paid') {
    return (
      <span className="px-2 py-0.5 rounded border font-medium bg-emerald-50 text-emerald-700 border-emerald-200">
        Paid
      </span>
    );
  }
  if (status === 'advance') {
    return (
      <span className="px-2 py-0.5 rounded border font-medium bg-amber-50 text-amber-800 border-amber-300">
        Advance
      </span>
    );
  }
  return (
    <span className="px-2 py-0.5 rounded border font-medium bg-rose-50 text-rose-700 border-rose-200">
      Unpaid
    </span>
  );
}

export function ExpenditureSheet({
  edition,
  metrics,
  search,
  canEdit,
  onEditCarryForward,
  onChangeHeadcountBasis,
  onEditExpenseAdvance,
  onDeleteExpense,
}: ExpenditureSheetProps) {
  const [modeFilter, setModeFilter] = useState<'all' | ExpenseMode | 'has_due'>('all');

  const dueExpenseCount = metrics.resolvedExpenses.filter((e) => e.balanceDue > 0).length;
  const q = search.trim().toLowerCase();
  const filtered = metrics.resolvedExpenses
    .filter((exp) => {
      if (modeFilter === 'has_due' && exp.balanceDue <= 0) return false;
      if (
        modeFilter !== 'all' &&
        modeFilter !== 'has_due' &&
        exp.mode !== modeFilter
      ) {
        return false;
      }
      if (
        q &&
        !exp.title.toLowerCase().includes(q) &&
        !exp.category.toLowerCase().includes(q) &&
        !exp.paidBy.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => compareAlphabetical(a.title, b.title));

  return (
    <div className="space-y-4">
      {/* Carry Forward from Previous Years Banner */}
      <div className="bg-white border border-[#DFE1E6] rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`px-2.5 py-1.5 rounded border text-xs font-bold tabular-nums ${
              metrics.carryForward > 0
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : metrics.carryForward < 0
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-slate-100 text-slate-700 border-slate-200'
            }`}
          >
            {formatSignedINR(metrics.carryForward)}
          </div>
          <div>
            <div className="text-xs font-semibold text-[#172B4D]">
              Carry Forward Balance from Previous Years
            </div>
            <div className="text-xs text-[#5E6C84]">
              {edition.carryForwardNote ||
                'No opening carry-forward note set — add surplus or deficit from prior years.'}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right text-xs hidden sm:block">
            <div className="text-[#5E6C84]">Total Available Pool</div>
            <div className="font-bold tabular-nums text-[#172B4D]">
              {formatINR(metrics.collected)} + {formatSignedINR(metrics.carryForward)} ={' '}
              <span className="text-[#0052CC]">{formatINR(metrics.totalPool)}</span>
            </div>
          </div>
          {canEdit && (
            <button
              type="button"
              onClick={onEditCarryForward}
              className="text-xs font-medium px-2.5 py-1.5 rounded border border-[#DFE1E6] bg-[#FAFBFC] hover:bg-[#EBECF0] cursor-pointer"
            >
              Edit Carry Forward
            </button>
          )}
        </div>
      </div>

      {/* Financial Reconciliation Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white border border-[#DFE1E6] rounded-lg p-3">
          <div className="text-xs text-[#5E6C84]">Total Available Pool</div>
          <div className="text-lg font-bold tabular-nums mt-0.5 text-emerald-700">
            {formatINR(metrics.totalPool)}
          </div>
          <div className="text-xs text-[#5E6C84]">
            Collected {formatINR(metrics.collected)} • Carry{' '}
            {formatSignedINR(metrics.carryForward)}
          </div>
        </div>

        <div className="bg-white border border-[#DFE1E6] rounded-lg p-3">
          <div className="text-xs text-[#5E6C84]">Advance / Paid So Far</div>
          <div className="text-lg font-bold tabular-nums mt-0.5 text-amber-700">
            {formatINR(metrics.totalAdvancePaid)}
          </div>
          <div className="text-xs text-[#5E6C84]">
            Cash in hand:{' '}
            <span
              className={`font-semibold tabular-nums ${
                metrics.cashInHandNow >= 0 ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {formatINR(metrics.cashInHandNow)}
            </span>
          </div>
        </div>

        <div className="bg-white border border-[#DFE1E6] rounded-lg p-3">
          <div className="text-xs text-[#5E6C84]">Balance Due to Vendors</div>
          <div
            className={`text-lg font-bold tabular-nums mt-0.5 ${
              metrics.totalBalanceDue > 0 ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            {formatINR(metrics.totalBalanceDue)}
          </div>
          <div className="text-xs text-[#5E6C84]">
            Total planned: {formatINR(metrics.totalSpent)}
          </div>
        </div>

        <div className="bg-white border border-[#DFE1E6] rounded-lg p-3">
          <div className="text-xs text-[#5E6C84]">Effective Cost / Head</div>
          <div className="text-lg font-bold tabular-nums mt-0.5 text-[#0052CC]">
            {formatINR(metrics.costPerHead)}
          </div>
          <div className="text-xs text-[#5E6C84]">
            Across {metrics.activeHeadcount} active seats
          </div>
        </div>

        <div className="bg-white border border-[#DFE1E6] rounded-lg p-3 col-span-2 lg:col-span-1">
          <div className="text-xs text-[#5E6C84]">Projected Net Balance</div>
          <div
            className={`text-lg font-bold tabular-nums mt-0.5 ${
              metrics.netBalance >= 0 ? 'text-emerald-700' : 'text-rose-700'
            }`}
          >
            {formatSignedINR(metrics.netBalance)}
          </div>
          <div className="text-xs text-[#5E6C84]">
            {metrics.netBalance >= 0
              ? 'Surplus (can carry forward)'
              : 'Deficit vs total pool'}
          </div>
        </div>
      </div>

      {/* Filters & Headcount Basis */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setModeFilter('all')}
            className={`shrink-0 text-xs px-2.5 py-1.5 sm:py-1 rounded border cursor-pointer ${
              modeFilter === 'all'
                ? 'bg-blue-50 text-[#0052CC] border-blue-200 font-semibold'
                : 'bg-white border-[#DFE1E6] text-[#5E6C84]'
            }`}
          >
            All ({edition.expenses.length})
          </button>
          <button
            type="button"
            onClick={() => setModeFilter('has_due')}
            className={`shrink-0 text-xs px-2.5 py-1.5 sm:py-1 rounded border cursor-pointer ${
              modeFilter === 'has_due'
                ? 'bg-rose-50 text-rose-700 border-rose-200 font-semibold'
                : 'bg-white border-[#DFE1E6] text-[#5E6C84]'
            }`}
          >
            Due Balance ({dueExpenseCount})
          </button>
          <button
            type="button"
            onClick={() => setModeFilter('per_person')}
            className={`shrink-0 text-xs px-2.5 py-1.5 sm:py-1 rounded border cursor-pointer ${
              modeFilter === 'per_person'
                ? 'bg-blue-50 text-[#0052CC] border-blue-200 font-semibold'
                : 'bg-white border-[#DFE1E6] text-[#5E6C84]'
            }`}
          >
            Per-Person Only
          </button>
          <button
            type="button"
            onClick={() => setModeFilter('aggregated')}
            className={`shrink-0 text-xs px-2.5 py-1.5 sm:py-1 rounded border cursor-pointer ${
              modeFilter === 'aggregated'
                ? 'bg-amber-50 text-amber-800 border-amber-300 font-semibold'
                : 'bg-white border-[#DFE1E6] text-[#5E6C84]'
            }`}
          >
            Aggregated Only
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-[#5E6C84]">Active Headcount Basis:</span>
          <select
            disabled={!canEdit}
            value={edition.headcountBasis}
            onChange={(e) =>
              onChangeHeadcountBasis(e.target.value as HeadcountBasis)
            }
            className="bg-white border border-[#DFE1E6] rounded px-2 py-1.5 sm:py-1 text-xs"
          >
            <option value="confirmed_and_paid">Confirmed + Paid</option>
            <option value="paid_only">Paid Only</option>
          </select>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-2.5 md:hidden">
        {filtered.length === 0 && (
          <div className="bg-white border border-[#DFE1E6] rounded-lg p-6 text-center text-xs text-[#5E6C84]">
            No expenses added yet.
          </div>
        )}
        {filtered.map((exp) => (
          <div
            key={exp.id}
            className="bg-white border border-[#DFE1E6] rounded-lg p-3 space-y-2"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-semibold text-xs text-[#172B4D]">
                  {exp.title}
                </div>
                <div className="text-xs text-[#5E6C84] mt-0.5">
                  {exp.category} • Paid by {exp.paidBy || 'Common Pool'}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-sm font-bold tabular-nums text-[#172B4D]">
                  {formatINR(exp.computedTotal)}
                </div>
                <div className="text-xs text-[#5E6C84] tabular-nums">
                  {formatINR(exp.perHeadShare)} /head
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs bg-[#FAFBFC] border border-[#EBECF0] rounded p-2">
              <div>
                <span className="text-[#5E6C84]">Advance Paid: </span>
                <span className="font-semibold tabular-nums text-amber-700">
                  {formatINR(exp.advancePaid)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[#5E6C84]">Balance Due: </span>
                <span
                  className={`font-semibold tabular-nums ${
                    exp.balanceDue > 0 ? 'text-rose-700' : 'text-emerald-700'
                  }`}
                >
                  {formatINR(exp.balanceDue)}
                </span>
              </div>
            </div>

            {exp.resolvedMealBreakdown && (
              <div className="bg-[#F4F5F7] border border-[#DFE1E6] rounded p-2 space-y-1 text-xs">
                <div className="font-semibold text-[#5E6C84] flex justify-between">
                  <span>Plate Denominations</span>
                  <span className="tabular-nums">
                    {exp.resolvedMealBreakdown.totalCount} plates{' '}
                    {exp.resolvedMealBreakdown.quantityMode === 'auto_active'
                      ? '(Auto)'
                      : '(Custom)'}
                  </span>
                </div>
                {exp.resolvedMealBreakdown.lines.map((line) => (
                  <div
                    key={line.preference}
                    className="flex items-center justify-between gap-2 tabular-nums"
                  >
                    <span className="flex items-center gap-1.5 text-[#172B4D]">
                      <VegSymbol preference={line.preference} size="sm" />
                      <span>{line.label}</span>
                    </span>
                    <span className="text-[#5E6C84]">
                      {line.count} × {formatINR(line.rate)} ={' '}
                      <strong className="text-[#172B4D]">
                        {formatINR(line.subtotal)}
                      </strong>
                    </span>
                  </div>
                ))}
              </div>
            )}

            {exp.notes && <div className="text-xs text-[#5E6C84]">{exp.notes}</div>}

            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#EBECF0] text-xs">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span
                  className={`px-2 py-0.5 rounded border font-medium ${
                    exp.mode === 'per_person'
                      ? 'bg-blue-50 text-[#0052CC] border-blue-200'
                      : 'bg-amber-50 text-amber-800 border-amber-300'
                  }`}
                >
                  {exp.resolvedMealBreakdown
                    ? 'Meal Plates'
                    : exp.mode === 'per_person'
                      ? 'Per-Person'
                      : 'Aggregated'}
                </span>
                <PaymentStatusBadge status={exp.paymentStatus} />
                <span className="text-[#5E6C84] tabular-nums">
                  {exp.resolvedMealBreakdown
                    ? `${exp.computedQuantity} plates`
                    : exp.mode === 'per_person'
                      ? `${formatINR(exp.unitCost)} × ${exp.computedQuantity}`
                      : 'Lump sum'}
                </span>
              </div>
              {canEdit && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onEditExpenseAdvance(exp)}
                    className="text-xs text-[#0052CC] bg-blue-50 hover:bg-blue-100 px-2 py-1 rounded border border-blue-200 font-medium cursor-pointer"
                  >
                    Pay / Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteExpense(exp.id)}
                    className="text-xs text-rose-600 px-2 py-1 rounded border border-[#DFE1E6] cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
        <div className="bg-[#FAFBFC] border border-[#DFE1E6] rounded-lg p-3 space-y-1 text-xs">
          <div className="flex items-center justify-between font-semibold">
            <span>Grand Total ({formatINR(metrics.costPerHead)}/head)</span>
            <span className="text-sm tabular-nums text-[#0052CC]">
              {formatINR(metrics.totalSpent)}
            </span>
          </div>
          <div className="flex items-center justify-between text-[#5E6C84]">
            <span>
              Advance Paid:{' '}
              <strong className="tabular-nums text-amber-700">
                {formatINR(metrics.totalAdvancePaid)}
              </strong>
            </span>
            <span>
              Balance Due:{' '}
              <strong
                className={`tabular-nums ${
                  metrics.totalBalanceDue > 0 ? 'text-rose-700' : 'text-emerald-700'
                }`}
              >
                {formatINR(metrics.totalBalanceDue)}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Desktop Ledger Table */}
      <div className="hidden md:block bg-white border border-[#DFE1E6] rounded-lg overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#DFE1E6] bg-[#FAFBFC] text-[#5E6C84]">
              <th className="py-2.5 px-3 font-semibold">Expense Item</th>
              <th className="py-2.5 px-3 font-semibold">Mode</th>
              <th className="py-2.5 px-3 font-semibold text-right">Unit / Basis</th>
              <th className="py-2.5 px-3 font-semibold text-right">Per-Head</th>
              <th className="py-2.5 px-3 font-semibold text-right">Total (₹)</th>
              <th className="py-2.5 px-3 font-semibold text-right">Advance Paid (₹)</th>
              <th className="py-2.5 px-3 font-semibold text-right">Balance Due (₹)</th>
              <th className="py-2.5 px-3 font-semibold">Status</th>
              <th className="py-2.5 px-3 font-semibold">Paid By</th>
              <th className="py-2.5 px-3 font-semibold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EBECF0]">
            {filtered.length === 0 && (
              <tr>
                <td colSpan={10} className="py-8 text-center text-[#5E6C84]">
                  No expenses recorded for this filter.
                </td>
              </tr>
            )}
            {filtered.map((exp) => (
              <tr key={exp.id} className="hover:bg-[#F4F5F7] transition-colors">
                <td className="py-2.5 px-3">
                  <div className="font-medium text-[#172B4D]">{exp.title}</div>
                  <div className="text-xs text-[#5E6C84]">
                    {exp.category}
                    {exp.notes ? ` • ${exp.notes}` : ''}
                  </div>
                  {exp.resolvedMealBreakdown && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {exp.resolvedMealBreakdown.lines.map((line) => (
                        <span
                          key={line.preference}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#FAFBFC] border border-[#DFE1E6] text-[11px] tabular-nums text-[#172B4D]"
                        >
                          <VegSymbol preference={line.preference} size="sm" />
                          <span>
                            {line.label}: {line.count} × {formatINR(line.rate)} ={' '}
                            <strong>{formatINR(line.subtotal)}</strong>
                          </span>
                        </span>
                      ))}
                    </div>
                  )}
                </td>
                <td className="py-2.5 px-3">
                  <span
                    className={`px-2 py-0.5 rounded border font-medium whitespace-nowrap ${
                      exp.mode === 'per_person'
                        ? 'bg-blue-50 text-[#0052CC] border-blue-200'
                        : 'bg-amber-50 text-amber-800 border-amber-300'
                    }`}
                  >
                    {exp.resolvedMealBreakdown
                      ? 'Meal Plates'
                      : exp.mode === 'per_person'
                        ? 'Per-Person'
                        : 'Aggregated'}
                  </span>
                </td>
                <td className="py-2.5 px-3 text-right tabular-nums text-[#5E6C84]">
                  {exp.resolvedMealBreakdown ? (
                    <div className="space-y-0.5">
                      <div className="font-medium text-[#172B4D]">
                        {exp.resolvedMealBreakdown.totalCount} plates{' '}
                        {exp.resolvedMealBreakdown.quantityMode === 'auto_active'
                          ? '(Auto)'
                          : '(Custom)'}
                      </div>
                      <div className="text-[11px]">
                        {exp.resolvedMealBreakdown.lines
                          .map((l) => `${formatINR(l.rate)}×${l.count}`)
                          .join(' / ')}
                      </div>
                    </div>
                  ) : exp.mode === 'per_person' ? (
                    `${formatINR(exp.unitCost)} × ${exp.computedQuantity} ${
                      exp.quantityMode === 'auto_active' ? '(Auto)' : '(Custom)'
                    }`
                  ) : (
                    'Lump sum'
                  )}
                </td>
                <td className="py-2.5 px-3 text-right tabular-nums text-[#5E6C84]">
                  {formatINR(exp.perHeadShare)}
                </td>
                <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-[#172B4D]">
                  {formatINR(exp.computedTotal)}
                </td>
                <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-amber-700">
                  {formatINR(exp.advancePaid)}
                </td>
                <td
                  className={`py-2.5 px-3 text-right tabular-nums font-semibold ${
                    exp.balanceDue > 0 ? 'text-rose-700' : 'text-emerald-700'
                  }`}
                >
                  {formatINR(exp.balanceDue)}
                </td>
                <td className="py-2.5 px-3">
                  <PaymentStatusBadge status={exp.paymentStatus} />
                </td>
                <td className="py-2.5 px-3 text-[#5E6C84]">
                  {exp.paidBy || 'Common Pool'}
                </td>
                <td className="py-2.5 px-3 text-right whitespace-nowrap space-x-2">
                  {canEdit ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onEditExpenseAdvance(exp)}
                        className="text-xs text-[#0052CC] bg-blue-50 hover:bg-blue-100 px-2 py-1 rounded border border-blue-200 font-medium cursor-pointer"
                      >
                        Pay / Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteExpense(exp.id)}
                        className="text-xs text-rose-600 hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                    </>
                  ) : (
                    <span className="text-[#5E6C84]">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-[#DFE1E6] bg-[#FAFBFC] font-semibold">
              <td colSpan={3} className="py-2.5 px-3 text-right">
                Grand Total Expenditure
              </td>
              <td className="py-2.5 px-3 text-right tabular-nums text-[#0052CC]">
                {formatINR(metrics.costPerHead)} /head
              </td>
              <td className="py-2.5 px-3 text-right tabular-nums">
                {formatINR(metrics.totalSpent)}
              </td>
              <td className="py-2.5 px-3 text-right tabular-nums text-amber-700">
                {formatINR(metrics.totalAdvancePaid)}
              </td>
              <td
                className={`py-2.5 px-3 text-right tabular-nums ${
                  metrics.totalBalanceDue > 0 ? 'text-rose-700' : 'text-emerald-700'
                }`}
              >
                {formatINR(metrics.totalBalanceDue)}
              </td>
              <td colSpan={3} />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
