import { useState } from 'react';
import { ModalShell } from './ModalShell';

interface BulkAddModalProps {
  onClose: () => void;
  onSubmit: (names: string[]) => void;
}

export function BulkAddModal({ onClose, onSubmit }: BulkAddModalProps) {
  const [text, setText] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const names = text
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (names.length === 0) return;
    onSubmit(names);
    onClose();
  };

  return (
    <ModalShell title="Bulk Paste Names" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        <p className="text-[#5E6C84]">
          Paste names separated by new lines or commas. Everyone will be added with{' '}
          <strong>Informed</strong> status.
        </p>
        <textarea
          rows={5}
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={'Rahul Deshmukh\nTanvi Kulkarni\nKaran Malhotra'}
          className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded p-2.5"
        />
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
            Add All
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
