import { useEffect, useState } from 'react';
import { PicnicEdition } from '../../types/picnic';
import { compareAlphabetical, computeEditionMetrics } from '../../utils/calculations';
import { ModalShell } from './ModalShell';

interface NewEditionModalProps {
  editions: PicnicEdition[];
  onClose: () => void;
  onCreate: (params: {
    year: number;
    title: string;
    perHeadFee: number;
    venue: string;
    eventDate: string;
    carryForwardAmount: number;
    carryForwardNote: string;
    sourceEditionId?: string;
    migrateMembers: boolean;
    selectedMemberIds: Set<string>;
  }) => void;
}

export function NewEditionModal({
  editions,
  onClose,
  onCreate,
}: NewEditionModalProps) {
  const defaultNextYear =
    editions.length > 0 ? Math.max(...editions.map((e) => e.year)) + 1 : new Date().getFullYear();

  const [year, setYear] = useState(defaultNextYear);
  const [title, setTitle] = useState(`Annual Picnic ${defaultNextYear}`);
  const [perHeadFee, setPerHeadFee] = useState(editions[0]?.perHeadFee || 1500);
  const [venue, setVenue] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [sourceEditionId, setSourceEditionId] = useState(editions[0]?.id || '');
  const [migrateMembers, setMigrateMembers] = useState(editions.length > 0);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => {
    const src = editions[0];
    return new Set(src ? src.participants.map((p) => p.id) : []);
  });
  const [carryForwardAmount, setCarryForwardAmount] = useState(() => {
    const src = editions[0];
    return src ? Math.round(computeEditionMetrics(src).netBalance) : 0;
  });
  const [carryForwardNote, setCarryForwardNote] = useState(() =>
    editions[0] ? `From ${editions[0].title}` : ''
  );

  const sourceEdition = editions.find((e) => e.id === sourceEditionId);

  useEffect(() => {
    if (!sourceEdition) return;
    setSelectedIds(new Set(sourceEdition.participants.map((p) => p.id)));
    setCarryForwardAmount(Math.round(computeEditionMetrics(sourceEdition).netBalance));
    setCarryForwardNote(`From ${sourceEdition.title}`);
  }, [sourceEditionId]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleMember = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreate({
      year,
      title,
      perHeadFee,
      venue,
      eventDate,
      carryForwardAmount,
      carryForwardNote,
      sourceEditionId,
      migrateMembers,
      selectedMemberIds: selectedIds,
    });
    onClose();
  };

  return (
    <ModalShell title="Generate New Annual Picnic Sheet" onClose={onClose}>
      <form
        onSubmit={handleSubmit}
        className="space-y-3 text-xs max-h-[75vh] overflow-y-auto pr-1"
      >
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[#5E6C84] mb-1">Year</label>
            <input
              type="number"
              value={year}
              onChange={(e) => {
                const nextY = Number(e.target.value) || defaultNextYear;
                setYear(nextY);
                setTitle(`Annual Picnic ${nextY}`);
              }}
              className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 sm:py-1.5 tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[#5E6C84] mb-1">Uniform Fee (₹/head)</label>
            <input
              type="number"
              min={0}
              step="any"
              value={perHeadFee}
              onChange={(e) => setPerHeadFee(Math.max(0, Number(e.target.value) || 0))}
              className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 sm:py-1.5 tabular-nums"
            />
          </div>
        </div>

        <div>
          <label className="block text-[#5E6C84] mb-1">Sheet Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 sm:py-1.5"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[#5E6C84] mb-1">Venue (Optional)</label>
            <input
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="e.g., Resort / Park"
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

        {editions.length > 0 && (
          <>
            <div>
              <label className="block text-[#5E6C84] mb-1">
                Migrate Members & Balance From
              </label>
              <select
                value={sourceEditionId}
                onChange={(e) => setSourceEditionId(e.target.value)}
                className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 sm:py-1.5"
              >
                {editions.map((ed) => (
                  <option key={ed.id} value={ed.id}>
                    {ed.year} — {ed.title} ({ed.participants.length} members)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[#5E6C84] mb-1">
                  Carry Forward (₹)
                </label>
                <input
                  type="number"
                  step="any"
                  value={carryForwardAmount}
                  onChange={(e) => setCarryForwardAmount(Number(e.target.value) || 0)}
                  className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 sm:py-1.5 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[#5E6C84] mb-1">
                  Carry Forward Note
                </label>
                <input
                  type="text"
                  value={carryForwardNote}
                  onChange={(e) => setCarryForwardNote(e.target.value)}
                  className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 sm:py-1.5"
                />
              </div>
            </div>

            {sourceEdition && (
              <div className="p-2.5 rounded bg-[#FAFBFC] border border-[#DFE1E6] space-y-2">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={migrateMembers}
                    onChange={(e) => setMigrateMembers(e.target.checked)}
                    className="mt-0.5 accent-[#0052CC]"
                  />
                  <span>
                    <strong>
                      Automatically migrate all {sourceEdition.participants.length}{' '}
                      members
                    </strong>
                    <br />
                    <span className="text-[#5E6C84]">
                      Resets everyone to <em>Informed</em> and <em>₹0</em> paid.
                      Uncheck anyone below to exclude them (or delete later anytime).
                    </span>
                  </span>
                </label>

                {migrateMembers && sourceEdition.participants.length > 0 && (
                  <div className="max-h-32 overflow-y-auto divide-y divide-[#EBECF0] border border-[#DFE1E6] rounded bg-white px-2">
                    {[...sourceEdition.participants]
                      .sort((a, b) => compareAlphabetical(a.name, b.name))
                      .map((p) => (
                      <label
                        key={p.id}
                        className="flex items-center justify-between py-1.5 cursor-pointer gap-2"
                      >
                        <span className="flex items-center gap-2 truncate">
                          <input
                            type="checkbox"
                            checked={selectedIds.has(p.id)}
                            onChange={() => toggleMember(p.id)}
                            className="accent-[#0052CC]"
                          />
                          <span className="truncate">{p.name}</span>
                        </span>
                        <span className="text-xs text-[#5E6C84] shrink-0">
                          {p.status}
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}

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
            Generate Sheet
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
