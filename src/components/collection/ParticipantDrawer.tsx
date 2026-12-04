import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  CollectionStatus,
  Participant,
  PAYMENT_METHODS,
  PaymentMethod,
  STATUS_FLOW,
} from '../../types/picnic';
import { formatINR } from '../../utils/calculations';
import { VegSymbol, VegToggleButton } from '../common/VegSymbol';

interface ParticipantDrawerProps {
  participant: Participant | null;
  perHeadFee: number;
  canEdit: boolean;
  onClose: () => void;
  onSave: (
    participantId: string,
    patch: {
      name: string;
      phone: string;
      headcount: number;
      isVeg: boolean;
      status: CollectionStatus;
      paidAmount: number;
      paymentMethod: PaymentMethod | '';
      notes: string;
    }
  ) => void;
  onDelete: (participant: Participant) => void;
}

export function ParticipantDrawer({
  participant,
  perHeadFee,
  canEdit,
  onClose,
  onSave,
  onDelete,
}: ParticipantDrawerProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [headcount, setHeadcount] = useState(1);
  const [isVeg, setIsVeg] = useState(false);
  const [status, setStatus] = useState<CollectionStatus>('informed');
  const [paidAmount, setPaidAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | ''>('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!participant) return;
    setName(participant.name);
    setPhone(participant.phone || '');
    setHeadcount(participant.headcount);
    setIsVeg(Boolean(participant.isVeg));
    setStatus(participant.status);
    setPaidAmount(participant.paidAmount);
    setPaymentMethod(participant.paymentMethod || '');
    setNotes(participant.notes || '');
  }, [participant]);

  if (!participant) return null;

  const statusMeta = STATUS_FLOW.find((s) => s.id === status)!;
  const expected = status === 'cancelled' ? 0 : headcount * perHeadFee;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave(participant.id, {
      name: name.trim(),
      phone: phone.trim(),
      headcount: Math.max(1, headcount),
      isVeg,
      status,
      paidAmount: Math.max(0, paidAmount),
      paymentMethod,
      notes: notes.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-black/40 flex justify-end"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white border-l border-[#DFE1E6] h-full overflow-y-auto p-5 flex flex-col justify-between gap-5 shadow-xl"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#DFE1E6] pb-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F4F5F7] border border-[#DFE1E6] text-[#5E6C84]">
                {participant.key}
              </span>
              <span
                className={`text-xs font-semibold px-2 py-0.5 rounded border ${statusMeta.badgeClass}`}
              >
                {statusMeta.label}
              </span>
              <VegSymbol isVeg={isVeg} size="md" showLabel />
            </div>
            <button
              type="button"
              onClick={onClose}
              className="text-xs p-1.5 rounded hover:bg-[#EBECF0] text-[#5E6C84] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="col-span-2">
              <label className="block text-[#5E6C84] mb-1">Full Name</label>
              <input
                type="text"
                disabled={!canEdit}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 text-[#172B4D] font-medium"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-[#5E6C84] mb-1">Phone / Contact</label>
              <input
                type="text"
                disabled={!canEdit}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g., 98201-44110"
                className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 text-[#172B4D]"
              />
            </div>

            <div>
              <label className="block text-[#5E6C84] mb-1">Collection Status</label>
              <select
                disabled={!canEdit}
                value={status}
                onChange={(e) => {
                  const next = e.target.value as CollectionStatus;
                  setStatus(next);
                  if (next === 'paid' && paidAmount === 0) {
                    setPaidAmount(headcount * perHeadFee);
                    if (!paymentMethod) setPaymentMethod('UPI');
                  } else if (next === 'cancelled') {
                    setPaidAmount(0);
                  }
                }}
                className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 text-[#172B4D]"
              >
                {STATUS_FLOW.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[#5E6C84] mb-1">Headcount (Seats)</label>
              <input
                type="number"
                min={1}
                max={20}
                disabled={!canEdit}
                value={headcount}
                onChange={(e) => setHeadcount(Math.max(1, Number(e.target.value) || 1))}
                className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 text-[#172B4D] tabular-nums"
              />
            </div>

            <div>
              <label className="block text-[#5E6C84] mb-1">Expected (₹)</label>
              <input
                type="text"
                disabled
                value={formatINR(expected)}
                className="w-full bg-[#F4F5F7] border border-[#DFE1E6] rounded px-2.5 py-2 text-[#5E6C84] tabular-nums"
              />
            </div>

            <div>
              <label className="block text-[#5E6C84] mb-1">Paid Amount (₹)</label>
              <input
                type="number"
                min={0}
                step="any"
                disabled={!canEdit}
                value={paidAmount}
                onChange={(e) => setPaidAmount(Math.max(0, Number(e.target.value) || 0))}
                className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 text-[#172B4D] tabular-nums"
              />
            </div>

            <div className="col-span-2 flex items-center justify-between gap-2 p-2.5 rounded bg-[#FAFBFC] border border-[#DFE1E6]">
              <div>
                <div className="font-medium text-[#172B4D]">Meal Preference</div>
                <div className="text-[#5E6C84]">
                  {isVeg
                    ? 'Veg selected (click button to switch to Non-Veg)'
                    : 'Non-Veg by default (click button to switch to Veg)'}
                </div>
              </div>
              <VegToggleButton
                isVeg={isVeg}
                disabled={!canEdit}
                onToggle={() => setIsVeg((v) => !v)}
              />
            </div>

            <div className="col-span-2">
              <label className="block text-[#5E6C84] mb-1">Payment Mode</label>
              <select
                disabled={!canEdit}
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod | '')}
                className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 text-[#172B4D]"
              >
                <option value="">Not specified</option>
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-2">
              <label className="block text-[#5E6C84] mb-1">Notes</label>
              <textarea
                rows={2}
                disabled={!canEdit}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Joining by car, veg lunch..."
                className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 text-[#172B4D]"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-[#DFE1E6] space-y-2">
            <div className="text-xs font-semibold text-[#5E6C84] uppercase tracking-wider">
              Activity Log
            </div>
            <ul className="space-y-1.5 text-xs text-[#5E6C84] max-h-40 overflow-y-auto">
              {participant.logs.map((l) => (
                <li key={l.id} className="border-l-2 border-[#DFE1E6] pl-2">
                  {l.message}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {canEdit && (
          <div className="flex items-center justify-between pt-3 border-t border-[#DFE1E6]">
            <button
              type="button"
              onClick={() => onDelete(participant)}
              className="text-xs px-3 py-2 rounded border border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
            >
              Delete Person
            </button>
            <button
              type="submit"
              className="text-xs font-semibold px-4 py-2 rounded bg-[#0052CC] text-white hover:bg-[#0747A6] cursor-pointer"
            >
              Save Changes
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
