import { Participant } from '../../types/picnic';
import { ModalShell } from './ModalShell';

interface DeletePersonModalProps {
  participant: Participant;
  editionTitle: string;
  onClose: () => void;
  onConfirm: (participantId: string) => void;
}

export function DeletePersonModal({
  participant,
  editionTitle,
  onClose,
  onConfirm,
}: DeletePersonModalProps) {
  return (
    <ModalShell title="Delete Person" onClose={onClose}>
      <div className="space-y-3 text-xs">
        <p className="text-[#172B4D]">
          Remove <strong>{participant.name}</strong> (
          <span className="font-mono">{participant.key}</span>) from{' '}
          <strong>{editionTitle}</strong>?
        </p>
        <p className="text-[#5E6C84]">
          This removes them from the current year sheet without affecting previous years.
        </p>
        <div className="flex justify-end gap-2 pt-2 border-t border-[#DFE1E6]">
          <button
            type="button"
            onClick={onClose}
            className="text-xs px-3 py-2 sm:py-1.5 rounded border border-[#DFE1E6] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm(participant.id);
              onClose();
            }}
            className="text-xs font-semibold px-4 py-2 sm:py-1.5 rounded border border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
          >
            Delete Person
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
