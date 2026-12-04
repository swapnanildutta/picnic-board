import { ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalShellProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
}

export function ModalShell({ title, subtitle, onClose, children }: ModalShellProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white border border-[#DFE1E6] rounded-lg shadow-xl p-5 space-y-4"
      >
        <div className="flex items-start justify-between gap-2 border-b border-[#DFE1E6] pb-2.5">
          <div>
            <h3 className="font-bold text-sm text-[#172B4D]">{title}</h3>
            {subtitle && (
              <p className="text-xs text-[#5E6C84] mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-xs p-1 rounded hover:bg-[#EBECF0] text-[#5E6C84] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
