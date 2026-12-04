import { useState } from 'react';
import { PicnicEdition } from '../../types/picnic';
import { computeEditionMetrics, formatSignedINR } from '../../utils/calculations';
import { ModalShell } from './ModalShell';

interface EditCarryForwardModalProps {
  edition: PicnicEdition;
  allEditions: PicnicEdition[];
  onClose: () => void;
  onSave: (editionId: string, amount: number, note: string) => void;
}

export function EditCarryForwardModal({
  edition,
  allEditions,
  onClose,
  onSave,
}: EditCarryForwardModalProps) {
  const [amount, setAmount] = useState(Math.round(edition.carryForwardAmount || 0));
  const [note, setNote] = useState(edition.carryForwardNote || '');

  const priorEditions = allEditions.filter((e) => e.id !== edition.id);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(edition.id, amount, note.trim());
    onClose();
  };

  return (
    <ModalShell title={`Edit Carry Forward (${edition.title})`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        {priorEditions.length > 0 && (
          <div className="p-2.5 rounded bg-[#FAFBFC] border border-[#DFE1E6] space-y-1.5">
            <div className="text-[#5E6C84]">
              Quick-fill closing balance from another year:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {priorEditions.map((pe) => {
                const pm = computeEditionMetrics(pe);
                return (
                  <button
                    key={pe.id}
                    type="button"
                    onClick={() => {
                      setAmount(Math.round(pm.netBalance));
                      setNote(`Closing balance from ${pe.title}`);
                    }}
                    className="px-2 py-1 rounded border border-[#DFE1E6] bg-white hover:bg-[#EBECF0] cursor-pointer tabular-nums"
                  >
                    {pe.year}: {formatSignedINR(pm.netBalance)}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <label className="block text-[#5E6C84] mb-1">
            Carry Forward Amount (₹) — positive for surplus, negative for deficit
          </label>
          <input
            type="number"
            step="any"
            autoFocus
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value) || 0)}
            className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 sm:py-1.5 tabular-nums"
          />
        </div>

        <div>
          <label className="block text-[#5E6C84] mb-1">Source / Note</label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g., Surplus from Annual Picnic 2025"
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
            Save Carry Forward
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
