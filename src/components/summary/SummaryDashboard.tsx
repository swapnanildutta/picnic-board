import { PicnicEdition, STATUS_FLOW } from '../../types/picnic';
import {
  EditionMetrics,
  compareAlphabetical,
  formatINR,
  formatSignedINR,
  resolveFoodPreference,
} from '../../utils/calculations';
import { VegSymbol } from '../common/VegSymbol';

interface SummaryDashboardProps {
  edition: PicnicEdition;
  metrics: EditionMetrics;
  canEdit: boolean;
  onEditCarryForward: () => void;
  onEditFee: () => void;
  onOpenFinalPaidList: () => void;
}

export function SummaryDashboard({
  edition,
  metrics,
  canEdit,
  onEditCarryForward,
  onEditFee,
  onOpenFinalPaidList,
}: SummaryDashboardProps) {
  const paidByMap = new Map<string, { total: number; paid: number }>();
  metrics.resolvedExpenses.forEach((exp) => {
    const who = exp.paidBy || 'Common Pool';
    const cur = paidByMap.get(who) || { total: 0, paid: 0 };
    cur.total += exp.computedTotal;
    cur.paid += exp.advancePaid;
    paidByMap.set(who, cur);
  });

  const feeDiff = edition.perHeadFee - metrics.costPerHead;
  const paidParticipants = edition.participants
    .filter((p) => p.status === 'paid')
    .sort((a, b) => compareAlphabetical(a.name, b.name));
  const sortedPaidByEntries = Array.from(paidByMap.entries()).sort((a, b) =>
    compareAlphabetical(a[0], b[0])
  );
  const paidVegSeats = paidParticipants
    .filter((p) => resolveFoodPreference(p) === 'veg')
    .reduce((sum, p) => sum + p.headcount, 0);
  const paidChickenOnlySeats = paidParticipants
    .filter((p) => resolveFoodPreference(p) === 'chicken_only')
    .reduce((sum, p) => sum + p.headcount, 0);
  const paidNonVegSeats = metrics.paidHeadcount - paidVegSeats - paidChickenOnlySeats;

  return (
    <div className="space-y-4">
      {/* Pool Reconciliation & Carry Forward */}
      <div className="bg-white border border-[#DFE1E6] rounded-lg p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="font-semibold text-sm text-[#172B4D]">
            Pool Reconciliation & Carry Forward (INR)
          </div>
          {canEdit && (
            <button
              type="button"
              onClick={onEditCarryForward}
              className="text-xs font-medium px-2.5 py-1 rounded border border-[#DFE1E6] bg-[#FAFBFC] hover:bg-[#EBECF0] cursor-pointer"
            >
              Edit Carry Forward
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded bg-[#FAFBFC] border border-[#DFE1E6]">
            <div className="text-[#5E6C84]">Opening Carry Forward</div>
            <div
              className={`text-base font-bold tabular-nums mt-0.5 ${
                metrics.carryForward >= 0 ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {formatSignedINR(metrics.carryForward)}
            </div>
            <div className="text-xs text-[#5E6C84] truncate">
              {edition.carryForwardNote || 'From prior years'}
            </div>
          </div>

          <div className="p-3 rounded bg-[#FAFBFC] border border-[#DFE1E6]">
            <div className="text-[#5E6C84]">+ Current Year Collected</div>
            <div className="text-base font-bold tabular-nums mt-0.5 text-[#172B4D]">
              {formatINR(metrics.collected)}
            </div>
            <div className="text-xs text-[#5E6C84]">
              Total Pool: {formatINR(metrics.totalPool)}
            </div>
          </div>

          <div className="p-3 rounded bg-[#FAFBFC] border border-[#DFE1E6]">
            <div className="text-[#5E6C84]">− Advance Paid So Far</div>
            <div className="text-base font-bold tabular-nums mt-0.5 text-amber-700">
              {formatINR(metrics.totalAdvancePaid)}
            </div>
            <div className="text-xs text-[#5E6C84]">
              Due: {formatINR(metrics.totalBalanceDue)} • Cash now:{' '}
              {formatINR(metrics.cashInHandNow)}
            </div>
          </div>

          <div className="p-3 rounded bg-[#FAFBFC] border border-[#DFE1E6]">
            <div className="text-[#5E6C84]">= Projected Closing Balance</div>
            <div
              className={`text-base font-bold tabular-nums mt-0.5 ${
                metrics.netBalance >= 0 ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {formatSignedINR(metrics.netBalance)}
            </div>
            <div className="text-xs text-[#5E6C84]">
              Planned {formatINR(metrics.totalSpent)} • Carry to {edition.year + 1}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Collection Pipeline Funnel */}
        <div className="bg-white border border-[#DFE1E6] rounded-lg p-4 space-y-3">
          <div className="font-semibold text-sm text-[#172B4D]">
            Collection Pipeline Funnel
          </div>
          <div className="space-y-2.5">
            {STATUS_FLOW.map((s) => {
              const people = edition.participants.filter((p) => p.status === s.id);
              const seats = people.reduce((sum, p) => sum + p.headcount, 0);
              const pct =
                edition.participants.length > 0
                  ? Math.round((people.length / edition.participants.length) * 100)
                  : 0;
              const amt = people.reduce(
                (sum, p) =>
                  sum +
                  (s.id === 'paid' ? p.paidAmount : p.headcount * edition.perHeadFee),
                0
              );
              return (
                <div key={s.id} className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="font-medium text-[#172B4D]">
                      {s.label} ({seats} seats)
                    </span>
                    <span className="tabular-nums text-[#5E6C84]">
                      {s.id === 'cancelled' ? '—' : formatINR(amt)} • {pct}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#F4F5F7] overflow-hidden border border-[#DFE1E6]">
                    <div
                      className="h-full bg-[#0052CC]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Per-Head Settlement Helper */}
        <div className="bg-white border border-[#DFE1E6] rounded-lg p-4 space-y-3">
          <div className="font-semibold text-sm text-[#172B4D]">
            Per-Head Settlement Check (INR)
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded bg-[#FAFBFC] border border-[#DFE1E6]">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[#5E6C84]">Uniform Fee</span>
                {canEdit && (
                  <button
                    type="button"
                    onClick={onEditFee}
                    className="text-xs text-[#0052CC] hover:underline cursor-pointer"
                  >
                    Edit
                  </button>
                )}
              </div>
              <div className="text-base font-bold tabular-nums mt-0.5 text-[#172B4D]">
                {formatINR(edition.perHeadFee)} / person
              </div>
            </div>
            <div className="p-3 rounded bg-[#FAFBFC] border border-[#DFE1E6]">
              <div className="text-[#5E6C84]">Actual Cost / Person</div>
              <div className="text-base font-bold tabular-nums mt-0.5 text-[#172B4D]">
                {formatINR(metrics.costPerHead)} / person
              </div>
            </div>
          </div>

          <div
            className={`p-3 rounded border text-xs ${
              feeDiff >= 0
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}
          >
            {feeDiff >= 0 ? (
              <>
                At current active headcount ({metrics.activeHeadcount}), you have a
                buffer of <strong>{formatINR(feeDiff)} per person</strong> (Projected
                closing balance incl. carry-forward:{' '}
                <strong>{formatSignedINR(metrics.projectedBalance)}</strong>).
              </>
            ) : (
              <>
                Expenses exceed the uniform fee by{' '}
                <strong>{formatINR(Math.abs(feeDiff))} per person</strong>.
                Carry-forward balance ({formatSignedINR(metrics.carryForward)}) helps
                cushion this.
              </>
            )}
          </div>

          <div className="pt-2 border-t border-[#DFE1E6] space-y-1.5 text-xs">
            <div className="font-semibold text-[#5E6C84] uppercase tracking-wider">
              Out-of-Pocket Expense Breakdown (Paid / Total)
            </div>
            {sortedPaidByEntries.length === 0 ? (
              <div className="text-[#5E6C84]">No expenses recorded yet.</div>
            ) : (
              sortedPaidByEntries.map(([who, amt]) => (
                <div
                  key={who}
                  className="flex justify-between py-1 border-b border-[#EBECF0] last:border-0"
                >
                  <span>{who}</span>
                  <span className="font-semibold tabular-nums">
                    <span className="text-amber-700">{formatINR(amt.paid)}</span>
                    <span className="text-[#5E6C84]"> / {formatINR(amt.total)}</span>
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Final Paid List (Quick Name Access) */}
      <div className="bg-white border border-[#DFE1E6] rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-semibold text-sm text-[#172B4D]">
              Final Paid List (Confirmed Paid Only)
            </div>
            <div className="text-xs text-[#5E6C84]">
              {paidParticipants.length} paid entries • {metrics.paidHeadcount} total seats •{' '}
              {paidVegSeats} Veg • {paidChickenOnlySeats} Chicken Only • {paidNonVegSeats} Non-Veg
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenFinalPaidList}
            className="text-xs font-semibold px-3 py-1.5 rounded border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
          >
            Open / Copy Names
          </button>
        </div>

        {paidParticipants.length === 0 ? (
          <div className="text-xs text-[#5E6C84]">No paid participants yet.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
            {paidParticipants.map((p, i) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 px-2.5 py-2 rounded bg-[#FAFBFC] border border-[#DFE1E6]"
              >
                <span className="truncate flex items-center gap-1.5">
                  <span className="font-mono text-[#5E6C84]">{i + 1}.</span>
                  <VegSymbol preference={resolveFoodPreference(p)} size="sm" />
                  <span className="font-medium text-[#172B4D] truncate">{p.name}</span>
                </span>
                {p.headcount > 1 ? (
                  <span className="text-xs px-1.5 py-0.5 rounded bg-blue-50 text-[#0052CC] border border-blue-200 shrink-0">
                    {p.headcount} seats
                  </span>
                ) : (
                  <span className="text-xs text-emerald-700 shrink-0">✓ Paid</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
