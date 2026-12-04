import { useState } from 'react';
import { PicnicEdition } from '../../types/picnic';
import { ModalShell } from './ModalShell';

interface EditFeeModalProps {
  edition: PicnicEdition;
  onClose: () => void;
  onSave: (params: {
    editionId: string;
    perHeadFee: number;
    venue: string;
    eventDate: string;
    syncExistingPaid: boolean;
  }) => void;
}

export function EditFeeModal({ edition, onClose, onSave }: EditFeeModalProps) {
  const [perHeadFee, setPerHeadFee] = useState(edition.perHeadFee);
  const [venue, setVenue] = useState(edition.venue || '');
  const [eventDate, setEventDate] = useState(edition.eventDate || '');
  const [syncExistingPaid, setSyncExistingPaid] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      editionId: edition.id,
      perHeadFee: Math.max(0, perHeadFee),
      venue: venue.trim(),
      eventDate,
      syncExistingPaid,
    });
    onClose();
  };

  return (
    <ModalShell title={`Edit Fee & Details (${edition.title})`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        <div>
          <label className="block text-[#5E6C84] mb-1">
            Uniform Fee per Person (₹) *
          </label>
          <input
            type="number"
            min={0}
            step="any"
            autoFocus
            value={perHeadFee}
            onChange={(e) => setPerHeadFee(Math.max(0, Number(e.target.value) || 0))}
            className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 sm:py-1.5 tabular-nums font-semibold"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[#5E6C84] mb-1">Venue</label>
            <input
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="e.g., Eco Resort, Lonavala"
              className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 sm:py-1.5"
            />
          </div>
          <div>
            <label className="block text-[#5E6C84] mb-1">Picnic Date</label>
            <input
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 sm:py-1.5"
            />
          </div>
        </div>

        <label className="flex items-start gap-2 p-2.5 rounded bg-[#FAFBFC] border border-[#DFE1E6] cursor-pointer">
          <input
            type="checkbox"
            checked={syncExistingPaid}
            onChange={(e) => setSyncExistingPaid(e.target.checked)}
            className="mt-0.5 accent-[#0052CC]"
          />
          <span>
            <strong>Also update paid amounts for existing Paid members</strong>
            <br />
            <span className="text-[#5E6C84]">
              Leave unchecked to preserve payments already recorded at the previous rate.
            </span>
          </span>
        </label>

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
            Save Fee
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
