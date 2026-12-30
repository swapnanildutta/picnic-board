import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { PicnicEdition } from '../../types/picnic';
import {
  compareAlphabetical,
  formatFinalPaidListText,
  formatINR,
  resolveFoodPreference,
} from '../../utils/calculations';
import { VegSymbol } from '../common/VegSymbol';
import { ModalShell } from './ModalShell';

interface FinalPaidListModalProps {
  edition: PicnicEdition;
  onClose: () => void;
}

export function FinalPaidListModal({ edition, onClose }: FinalPaidListModalProps) {
  const [query, setQuery] = useState('');
  const [showSeats, setShowSeats] = useState(true);
  const [showPhone, setShowPhone] = useState(false);
  const [copied, setCopied] = useState(false);

  const allPaid = edition.participants
    .filter((p) => p.status === 'paid')
    .sort((a, b) => compareAlphabetical(a.name, b.name));
  const totalSeats = allPaid.reduce((sum, p) => sum + p.headcount, 0);
  const vegSeats = allPaid
    .filter((p) => resolveFoodPreference(p) === 'veg')
    .reduce((sum, p) => sum + p.headcount, 0);
  const chickenOnlySeats = allPaid
    .filter((p) => resolveFoodPreference(p) === 'chicken_only')
    .reduce((sum, p) => sum + p.headcount, 0);
  const nonVegSeats = totalSeats - vegSeats - chickenOnlySeats;
  const q = query.trim().toLowerCase();
  const filtered = allPaid.filter((p) => !q || p.name.toLowerCase().includes(q));

  const handleCopy = async () => {
    const text = formatFinalPaidListText(edition, { showSeats, showPhone });
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback ignored if clipboard blocked
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <ModalShell
      title={`Final Paid List — ${edition.title}`}
      subtitle={`${allPaid.length} paid entries • ${totalSeats} total seats • ${vegSeats} Veg • ${chickenOnlySeats} Chicken Only • ${nonVegSeats} Non-Veg`}
      onClose={onClose}
    >
      <div className="space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter paid names..."
            className="flex-1 min-w-[140px] bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 sm:py-1.5"
          />
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1 cursor-pointer">
              <input
                type="checkbox"
                checked={showSeats}
                onChange={(e) => setShowSeats(e.target.checked)}
                className="accent-[#0052CC]"
              />
              <span>Seats</span>
            </label>
            <label className="flex items-center gap-1 cursor-pointer">
              <input
                type="checkbox"
                checked={showPhone}
                onChange={(e) => setShowPhone(e.target.checked)}
                className="accent-[#0052CC]"
              />
              <span>Phone</span>
            </label>
          </div>
        </div>

        <div className="max-h-64 overflow-y-auto border border-[#DFE1E6] rounded bg-[#FAFBFC] divide-y divide-[#EBECF0]">
          {filtered.length === 0 ? (
            <div className="p-4 text-center text-[#5E6C84]">
              No paid participants match.
            </div>
          ) : (
            filtered.map((p, idx) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 px-3 py-2"
              >
                <div className="truncate flex items-center gap-1.5">
                  <span className="font-mono text-[#5E6C84]">
                    {idx + 1}.
                  </span>
                  <VegSymbol preference={resolveFoodPreference(p)} size="sm" />
                  <span className="font-semibold text-[#172B4D] truncate">{p.name}</span>
                  {showSeats && p.headcount > 1 && (
                    <span className="text-[#0052CC] shrink-0">
                      ({p.headcount} seats)
                    </span>
                  )}
                  {showPhone && p.phone && (
                    <span className="text-[#5E6C84] shrink-0">• {p.phone}</span>
                  )}
                </div>
                <span className="font-semibold tabular-nums text-emerald-700 shrink-0">
                  {formatINR(p.paidAmount)}
                </span>
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#DFE1E6]">
          <button
            type="button"
            onClick={onClose}
            className="text-xs px-3 py-2 sm:py-1.5 rounded border border-[#DFE1E6] cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="text-xs font-semibold px-4 py-2 sm:py-1.5 rounded bg-[#0052CC] text-white hover:bg-[#0747A6] flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Names List</span>
              </>
            )}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
