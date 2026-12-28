import { useState } from 'react';
import { CollectionStatus, FoodPreference, STATUS_FLOW } from '../../types/picnic';
import { FoodPreferenceSelector } from '../common/VegSymbol';
import { ModalShell } from './ModalShell';

interface AddPersonModalProps {
  editionTitle: string;
  onClose: () => void;
  onSubmit: (data: {
    name: string;
    phone: string;
    headcount: number;
    foodPreference: FoodPreference;
    status: CollectionStatus;
    notes: string;
  }) => void;
}

export function AddPersonModal({
  editionTitle,
  onClose,
  onSubmit,
}: AddPersonModalProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState<CollectionStatus>('informed');
  const [headcount, setHeadcount] = useState(1);
  const [foodPreference, setFoodPreference] = useState<FoodPreference>('non_veg');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSubmit({ name, phone, headcount, foodPreference, status, notes });
    onClose();
  };

  return (
    <ModalShell title={`Add Person to ${editionTitle}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        <div>
          <label className="block text-[#5E6C84] mb-1">Full Name *</label>
          <input
            type="text"
            required
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Arjun Nair"
            className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 sm:py-1.5"
          />
        </div>
        <div>
          <label className="block text-[#5E6C84] mb-1">Phone (Optional)</label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g., 98201-44110"
            className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 sm:py-1.5"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[#5E6C84] mb-1">Initial Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as CollectionStatus)}
              className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 sm:py-1.5"
            >
              {STATUS_FLOW.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[#5E6C84] mb-1">Seats (Headcount)</label>
            <input
              type="number"
              min={1}
              max={20}
              value={headcount}
              onChange={(e) => setHeadcount(Math.max(1, Number(e.target.value) || 1))}
              className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 sm:py-1.5 tabular-nums"
            />
          </div>
        </div>
        <div className="space-y-1.5 p-2.5 rounded bg-[#FAFBFC] border border-[#DFE1E6]">
          <span className="block text-[#5E6C84]">Meal Preference</span>
          <FoodPreferenceSelector
            value={foodPreference}
            onChange={setFoodPreference}
          />
        </div>
        <div>
          <label className="block text-[#5E6C84] mb-1">Notes (Optional)</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., Veg preference, joining from Pune"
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
            Add Person
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
