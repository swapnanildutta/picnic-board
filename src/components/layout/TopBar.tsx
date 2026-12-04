import { useState } from 'react';
import {
  Cloud,
  CloudOff,
  Download,
  LogIn,
  LogOut,
  Plus,
  Search,
  Upload,
} from 'lucide-react';
import type { ActiveTab, PicnicEdition } from '../../types/picnic';
import {
  exportEditionJSON,
  exportExpensesCSV,
  exportParticipantsCSV,
} from '../../utils/export';

interface TopBarProps {
  editions: PicnicEdition[];
  activeEdition: PicnicEdition | null;
  onSelectEdition: (id: string) => void;
  onOpenNewYear: () => void;
  search: string;
  onSearchChange: (value: string) => void;
  activeTab: ActiveTab;
  onPrimaryAdd: () => void;
  canEdit: boolean;
  mode: 'supabase' | 'local';
  authEnabled: boolean;
  userEmail?: string;
  onOpenAuth: () => void;
  onSignOut: () => void;
  onImportJson: (editions: PicnicEdition[]) => void;
}

export function TopBar({
  editions,
  activeEdition,
  onSelectEdition,
  onOpenNewYear,
  search,
  onSearchChange,
  activeTab,
  onPrimaryAdd,
  canEdit,
  mode,
  authEnabled,
  userEmail,
  onOpenAuth,
  onSignOut,
  onImportJson,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed?.editions)) {
          onImportJson(parsed.editions);
        } else if (Array.isArray(parsed)) {
          onImportJson(parsed);
        }
      } catch {
        // Ignore malformed JSON
      }
    };
    reader.readAsText(file);
    e.target.value = '';
    setMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-20 bg-white border-b border-[#DFE1E6] px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
      <div className="flex items-center gap-2.5 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded bg-[#0052CC] text-white flex items-center justify-center font-bold text-xs tracking-tight shrink-0">
            PB
          </div>
          <div>
            <div className="font-semibold text-sm text-[#172B4D] leading-tight">
              Picnic Board
            </div>
            <div className="text-xs text-[#5E6C84] hidden sm:flex items-center gap-1.5">
              {mode === 'supabase' ? (
                <>
                  <Cloud className="w-3 h-3 text-emerald-600" />
                  <span>Supabase Sync • INR (₹)</span>
                </>
              ) : (
                <>
                  <CloudOff className="w-3 h-3 text-amber-600" />
                  <span>Local Mode • INR (₹)</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="h-5 w-px bg-[#DFE1E6] hidden sm:block" />

        <div className="flex items-center gap-1.5">
          <select
            aria-label="Select Annual Edition"
            value={activeEdition?.id || ''}
            onChange={(e) => onSelectEdition(e.target.value)}
            className="text-xs font-medium bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2 py-1.5 text-[#172B4D] focus:outline-none focus:border-[#0052CC] max-w-[165px] sm:max-w-none"
          >
            {editions.map((ed) => (
              <option key={ed.id} value={ed.id}>
                {ed.year} — {ed.title}
                {ed.archived ? ' (Archived)' : ''}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onOpenNewYear}
            disabled={authEnabled && mode === 'supabase' && !userEmail}
            className="text-xs font-medium px-2.5 py-1.5 rounded border border-[#DFE1E6] bg-white hover:bg-[#EBECF0] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            + New Year
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto justify-between sm:justify-end">
        <div className="relative flex-1 sm:flex-initial">
          <Search className="w-3.5 h-3.5 text-[#5E6C84] absolute left-2.5 top-2" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search name or expense..."
            className="text-xs bg-[#FAFBFC] border border-[#DFE1E6] rounded pl-7 pr-2.5 py-1.5 w-full sm:w-48 text-[#172B4D] placeholder:text-[#7A869A] focus:outline-none focus:border-[#0052CC]"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {activeEdition && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="text-xs px-2.5 py-1.5 rounded border border-[#DFE1E6] bg-white hover:bg-[#EBECF0] flex items-center gap-1 cursor-pointer"
                title="Export / Backup"
              >
                <Download className="w-3.5 h-3.5 text-[#5E6C84]" />
                <span className="hidden md:inline">Export</span>
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-1 w-52 bg-white border border-[#DFE1E6] rounded-md shadow-lg py-1 z-30 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      exportParticipantsCSV(activeEdition);
                      setMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-[#F4F5F7] cursor-pointer"
                  >
                    Export Collection CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportExpensesCSV(activeEdition);
                      setMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-[#F4F5F7] cursor-pointer"
                  >
                    Export Expenditure CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportEditionJSON(editions);
                      setMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-[#F4F5F7] cursor-pointer"
                  >
                    Download JSON Backup
                  </button>
                  {mode === 'local' && (
                    <label className="w-full text-left px-3 py-2 hover:bg-[#F4F5F7] cursor-pointer flex items-center gap-1.5 border-t border-[#DFE1E6]">
                      <Upload className="w-3.5 h-3.5 text-[#5E6C84]" />
                      <span>Import JSON Backup</span>
                      <input
                        type="file"
                        accept="application/json"
                        onChange={handleImportFile}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              )}
            </div>
          )}

          {authEnabled && mode === 'supabase' && (
            userEmail ? (
              <button
                type="button"
                onClick={onSignOut}
                title={`Signed in as ${userEmail} — Click to sign out`}
                className="text-xs px-2.5 py-1.5 rounded border border-[#DFE1E6] bg-white hover:bg-[#EBECF0] flex items-center gap-1 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 text-[#5E6C84]" />
                <span className="hidden lg:inline max-w-[110px] truncate">{userEmail}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="text-xs font-medium px-2.5 py-1.5 rounded border border-[#0052CC] text-[#0052CC] bg-blue-50 hover:bg-blue-100 flex items-center gap-1 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            )
          )}

          <button
            type="button"
            onClick={onPrimaryAdd}
            disabled={!canEdit}
            className="text-xs font-semibold px-3 py-1.5 rounded bg-[#0052CC] text-white hover:bg-[#0747A6] disabled:opacity-50 transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{activeTab === 'expenditure' ? 'Add Expense' : 'Add Person'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
