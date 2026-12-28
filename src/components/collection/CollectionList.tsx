import { useState } from 'react';
import { ClipboardList } from 'lucide-react';
import {
  CollectionStatus,
  FoodPreference,
  Participant,
  PicnicEdition,
  STATUS_FLOW,
} from '../../types/picnic';
import { formatINR, resolveFoodPreference } from '../../utils/calculations';
import { MealLogoButton, VegSymbol, VegToggleButton } from '../common/VegSymbol';

interface CollectionListProps {
  edition: PicnicEdition;
  participants: Participant[];
  canEdit: boolean;
  onStatusChange: (participantId: string, status: CollectionStatus) => void;
  onToggleVeg: (participantId: string) => void;
  onOpenParticipant: (participantId: string) => void;
  onRequestDeleteParticipant: (participant: Participant) => void;
  onOpenBulkAdd: () => void;
}

export function CollectionList({
  edition,
  participants,
  canEdit,
  onStatusChange,
  onToggleVeg,
  onOpenParticipant,
  onRequestDeleteParticipant,
  onOpenBulkAdd,
}: CollectionListProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | FoodPreference | CollectionStatus>('all');

  const vegCount = participants.filter((p) => resolveFoodPreference(p) === 'veg').length;
  const chickenOnlyCount = participants.filter(
    (p) => resolveFoodPreference(p) === 'chicken_only'
  ).length;
  const nonVegCount = participants.filter(
    (p) => resolveFoodPreference(p) === 'non_veg'
  ).length;
  const filtered = participants.filter((p) => {
    if (statusFilter === 'all') return true;
    if (
      statusFilter === 'veg' ||
      statusFilter === 'chicken_only' ||
      statusFilter === 'non_veg'
    ) {
      return resolveFoodPreference(p) === statusFilter;
    }
    return p.status === statusFilter;
  });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`shrink-0 text-xs px-2.5 py-1.5 sm:py-1 rounded border cursor-pointer ${
              statusFilter === 'all'
                ? 'bg-blue-50 text-[#0052CC] border-blue-200 font-semibold'
                : 'bg-white border-[#DFE1E6] text-[#5E6C84]'
            }`}
          >
            All ({participants.length})
          </button>
          {STATUS_FLOW.map((s) => {
            const count = participants.filter((p) => p.status === s.id).length;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStatusFilter(s.id)}
                className={`shrink-0 text-xs px-2.5 py-1.5 sm:py-1 rounded border cursor-pointer ${
                  statusFilter === s.id
                    ? `${s.badgeClass} font-semibold`
                    : 'bg-white border-[#DFE1E6] text-[#5E6C84]'
                }`}
              >
                {s.label} ({count})
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setStatusFilter('veg')}
            className={`shrink-0 text-xs px-2.5 py-1.5 sm:py-1 rounded border cursor-pointer inline-flex items-center gap-1.5 ${
              statusFilter === 'veg'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300 font-semibold'
                : 'bg-white border-[#DFE1E6] text-[#5E6C84]'
            }`}
          >
            <VegSymbol preference="veg" size="sm" />
            <span>Veg ({vegCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('chicken_only')}
            className={`shrink-0 text-xs px-2.5 py-1.5 sm:py-1 rounded border cursor-pointer inline-flex items-center gap-1.5 ${
              statusFilter === 'chicken_only'
                ? 'bg-amber-50 text-amber-800 border-amber-300 font-semibold'
                : 'bg-white border-[#DFE1E6] text-[#5E6C84]'
            }`}
          >
            <VegSymbol preference="chicken_only" size="sm" />
            <span>Chicken Only ({chickenOnlyCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('non_veg')}
            className={`shrink-0 text-xs px-2.5 py-1.5 sm:py-1 rounded border cursor-pointer inline-flex items-center gap-1.5 ${
              statusFilter === 'non_veg'
                ? 'bg-rose-50 text-rose-800 border-rose-300 font-semibold'
                : 'bg-white border-[#DFE1E6] text-[#5E6C84]'
            }`}
          >
            <VegSymbol preference="non_veg" size="sm" />
            <span>Non-Veg ({nonVegCount})</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenBulkAdd}
          disabled={!canEdit}
          className="text-xs px-2.5 py-1.5 sm:py-1 rounded border border-[#DFE1E6] bg-white hover:bg-[#EBECF0] disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
        >
          <ClipboardList className="w-3.5 h-3.5 text-[#5E6C84]" />
          <span>Bulk Paste Names</span>
        </button>
      </div>

      {/* Mobile Card List */}
      <div className="space-y-2 md:hidden">
        {filtered.length === 0 && (
          <div className="bg-white border border-[#DFE1E6] rounded-lg p-6 text-center text-xs text-[#5E6C84]">
            No matching people.
          </div>
        )}
        {filtered.map((p) => {
          const expected = p.status === 'cancelled' ? 0 : p.headcount * edition.perHeadFee;
          const meta = STATUS_FLOW.find((s) => s.id === p.status)!;
          return (
            <div
              key={p.id}
              onClick={() => onOpenParticipant(p.id)}
              className="bg-white border border-[#DFE1E6] rounded-lg p-3 space-y-2 cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold text-xs text-[#172B4D] flex items-center gap-1.5">
                    <MealLogoButton
                      preference={resolveFoodPreference(p)}
                      disabled={!canEdit}
                      onToggle={() => onToggleVeg(p.id)}
                    />
                    <span>{p.name}</span>
                  </div>
                  <div className="text-xs text-[#5E6C84]">
                    {p.headcount} seat{p.headcount > 1 ? 's' : ''}
                    {p.paymentMethod ? ` • ${p.paymentMethod}` : ''}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div
                    className={`text-xs font-bold tabular-nums ${
                      p.paidAmount >= expected && expected > 0
                        ? 'text-emerald-700'
                        : 'text-[#172B4D]'
                    }`}
                  >
                    {formatINR(p.paidAmount)}
                  </div>
                  <div className="text-xs text-[#5E6C84] tabular-nums">
                    of {formatINR(expected)}
                  </div>
                </div>
              </div>
              {p.notes && <div className="text-xs text-[#5E6C84]">{p.notes}</div>}
              <div
                className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#EBECF0]"
                onClick={(e) => e.stopPropagation()}
              >
                <span className={`text-xs px-2 py-0.5 rounded border ${meta.badgeClass}`}>
                  {meta.label}
                </span>
                <div className="flex items-center gap-1.5">
                  <VegToggleButton
                    compact
                    preference={resolveFoodPreference(p)}
                    disabled={!canEdit}
                    onToggle={() => onToggleVeg(p.id)}
                  />
                  <select
                    disabled={!canEdit}
                    value={p.status}
                    onChange={(e) =>
                      onStatusChange(p.id, e.target.value as CollectionStatus)
                    }
                    className="text-xs bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2 py-1.5"
                  >
                    {STATUS_FLOW.map((s) => (
                      <option key={s.id} value={s.id}>
                        Move → {s.label}
                      </option>
                    ))}
                  </select>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => onRequestDeleteParticipant(p)}
                      className="text-xs px-2 py-1.5 rounded border border-[#DFE1E6] text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Jira Table */}
      <div className="hidden md:block bg-white border border-[#DFE1E6] rounded-lg overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#DFE1E6] bg-[#FAFBFC] text-[#5E6C84]">
              <th className="py-2.5 px-3 font-semibold">Name</th>
              <th className="py-2.5 px-3 font-semibold">Meal</th>
              <th className="py-2.5 px-3 font-semibold">Seats</th>
              <th className="py-2.5 px-3 font-semibold">Status</th>
              <th className="py-2.5 px-3 font-semibold text-right">Expected (₹)</th>
              <th className="py-2.5 px-3 font-semibold text-right">Paid (₹)</th>
              <th className="py-2.5 px-3 font-semibold">Mode</th>
              <th className="py-2.5 px-3 font-semibold">Notes</th>
              <th className="py-2.5 px-3 font-semibold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EBECF0]">
            {filtered.length === 0 && (
              <tr>
                <td colSpan={9} className="py-8 text-center text-[#5E6C84]">
                  No matching people found.
                </td>
              </tr>
            )}
            {filtered.map((p) => {
              const expected =
                p.status === 'cancelled' ? 0 : p.headcount * edition.perHeadFee;
              return (
                <tr
                  key={p.id}
                  onClick={() => onOpenParticipant(p.id)}
                  className="hover:bg-[#F4F5F7] transition-colors cursor-pointer"
                >
                  <td className="py-2 px-3 font-medium text-[#172B4D]">
                    <span className="inline-flex items-center gap-1.5">
                      <MealLogoButton
                        preference={resolveFoodPreference(p)}
                        disabled={!canEdit}
                        onToggle={() => onToggleVeg(p.id)}
                      />
                      <span>{p.name}</span>
                    </span>
                  </td>
                  <td className="py-2 px-3" onClick={(e) => e.stopPropagation()}>
                    <VegToggleButton
                      compact
                      preference={resolveFoodPreference(p)}
                      disabled={!canEdit}
                      onToggle={() => onToggleVeg(p.id)}
                    />
                  </td>
                  <td className="py-2 px-3 tabular-nums">{p.headcount}</td>
                  <td className="py-2 px-3" onClick={(e) => e.stopPropagation()}>
                    <select
                      disabled={!canEdit}
                      value={p.status}
                      onChange={(e) =>
                        onStatusChange(p.id, e.target.value as CollectionStatus)
                      }
                      className="text-xs bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2 py-1"
                    >
                      {STATUS_FLOW.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2 px-3 text-right tabular-nums text-[#5E6C84]">
                    {formatINR(expected)}
                  </td>
                  <td
                    className={`py-2 px-3 text-right tabular-nums font-semibold ${
                      p.paidAmount >= expected && expected > 0
                        ? 'text-emerald-700'
                        : 'text-[#172B4D]'
                    }`}
                  >
                    {formatINR(p.paidAmount)}
                  </td>
                  <td className="py-2 px-3 text-[#5E6C84]">
                    {p.paymentMethod || '—'}
                  </td>
                  <td className="py-2 px-3 text-[#5E6C84] max-w-[200px] truncate">
                    {p.notes || '—'}
                  </td>
                  <td
                    className="py-2 px-3 text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {canEdit ? (
                      <button
                        type="button"
                        onClick={() => onRequestDeleteParticipant(p)}
                        className="text-xs text-rose-600 hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                    ) : (
                      <span className="text-[#5E6C84]">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
