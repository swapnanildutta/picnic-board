import { PicnicEdition } from '../../types/picnic';
import { formatINR, formatSignedINR } from '../../utils/calculations';

interface EditionSettingsProps {
  edition: PicnicEdition;
  mode: 'supabase' | 'local';
  authEnabled: boolean;
  hasAuthSession: boolean;
  onEditFee: () => void;
  onEditCarryForward: () => void;
  onToggleArchive: (archived: boolean) => void;
  onTogglePublicReadonly: (isPublic: boolean) => void;
  onResetDemoData: () => void;
  onSeedSupabase: () => void;
}

export function EditionSettings({
  edition,
  mode,
  authEnabled,
  hasAuthSession,
  onEditFee,
  onEditCarryForward,
  onToggleArchive,
  onTogglePublicReadonly,
  onResetDemoData,
  onSeedSupabase,
}: EditionSettingsProps) {
  const canToggleFlags = mode === 'local' || !authEnabled || hasAuthSession;

  return (
    <div className="max-w-2xl space-y-4">
      <div className="bg-white border border-[#DFE1E6] rounded-lg p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-sm text-[#172B4D]">
              Edition Details & Uniform Fee
            </h2>
            <p className="text-xs text-[#5E6C84]">
              Single uniform fee per person in INR (₹) with no pricing tiers.
            </p>
          </div>
          {!edition.archived && canToggleFlags && (
            <button
              type="button"
              onClick={onEditFee}
              className="text-xs font-medium px-3 py-1.5 rounded border border-[#DFE1E6] bg-[#FAFBFC] hover:bg-[#EBECF0] cursor-pointer"
            >
              Edit Fee & Venue
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-[#EBECF0]">
          <div>
            <div className="text-[#5E6C84]">Edition Title</div>
            <div className="font-semibold text-[#172B4D] mt-0.5">{edition.title}</div>
          </div>
          <div>
            <div className="text-[#5E6C84]">Uniform Fee</div>
            <div className="font-semibold text-[#172B4D] mt-0.5 tabular-nums">
              {formatINR(edition.perHeadFee)} / person
            </div>
          </div>
          <div>
            <div className="text-[#5E6C84]">Venue</div>
            <div className="font-semibold text-[#172B4D] mt-0.5">
              {edition.venue || 'Not set'}
            </div>
          </div>
          <div>
            <div className="text-[#5E6C84]">Event Date</div>
            <div className="font-semibold text-[#172B4D] mt-0.5">
              {edition.eventDate || 'Not set'}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#DFE1E6] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs">
          <div className="font-semibold text-[#172B4D]">
            Carry Forward Balance ({formatSignedINR(edition.carryForwardAmount)})
          </div>
          <div className="text-[#5E6C84] mt-0.5">
            {edition.carryForwardNote || 'No note set'}
          </div>
        </div>
        {!edition.archived && canToggleFlags && (
          <button
            type="button"
            onClick={onEditCarryForward}
            className="text-xs font-medium px-3 py-1.5 rounded border border-[#DFE1E6] bg-[#FAFBFC] hover:bg-[#EBECF0] cursor-pointer"
          >
            Edit Carry Forward
          </button>
        )}
      </div>

      <div className="bg-white border border-[#DFE1E6] rounded-lg p-4 space-y-3 text-xs">
        <div className="font-semibold text-sm text-[#172B4D]">
          Access & Lifecycle Controls
        </div>

        <label className="flex items-center justify-between gap-3 py-2 border-b border-[#EBECF0] cursor-pointer">
          <div>
            <div className="font-medium text-[#172B4D]">Archive Edition (Read-Only)</div>
            <div className="text-[#5E6C84]">
              Lock past picnic years against accidental edits while keeping history browsable.
            </div>
          </div>
          <input
            type="checkbox"
            disabled={!canToggleFlags}
            checked={edition.archived}
            onChange={(e) => onToggleArchive(e.target.checked)}
            className="accent-[#0052CC] w-4 h-4"
          />
        </label>

        {mode === 'supabase' && authEnabled && (
          <label className="flex items-center justify-between gap-3 py-2 cursor-pointer">
            <div>
              <div className="font-medium text-[#172B4D]">
                Allow Public Read-Only Viewing
              </div>
              <div className="text-[#5E6C84]">
                Lets participants view status & Final Paid List without signing in (only signed-in organizers can edit).
              </div>
            </div>
            <input
              type="checkbox"
              disabled={!canToggleFlags}
              checked={Boolean(edition.isPublicReadonly)}
              onChange={(e) => onTogglePublicReadonly(e.target.checked)}
              className="accent-[#0052CC] w-4 h-4"
            />
          </label>
        )}

        {mode === 'supabase' && !authEnabled && (
          <div className="py-2 text-[#5E6C84]">
            Sign-in is currently disabled — anyone with the site URL can view and edit sheets.
          </div>
        )}
      </div>

      <div className="bg-white border border-[#DFE1E6] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div>
          <div className="font-semibold text-[#172B4D]">
            {mode === 'supabase' ? 'Supabase Sample Data' : 'Local Demo Storage'}
          </div>
          <div className="text-[#5E6C84]">
            {mode === 'supabase'
              ? 'Populate sample 2025 & 2026 picnic editions into your Supabase project.'
              : 'Reset local browser data back to the initial 2025 & 2026 sample sheets.'}
          </div>
        </div>
        {mode === 'supabase' ? (
          <button
            type="button"
            disabled={authEnabled && !hasAuthSession}
            onClick={onSeedSupabase}
            className="px-3 py-1.5 rounded border border-[#DFE1E6] bg-[#FAFBFC] hover:bg-[#EBECF0] disabled:opacity-50 cursor-pointer"
          >
            Load Sample Sheets to Supabase
          </button>
        ) : (
          <button
            type="button"
            onClick={onResetDemoData}
            className="px-3 py-1.5 rounded border border-[#DFE1E6] bg-[#FAFBFC] hover:bg-[#EBECF0] cursor-pointer"
          >
            Reset Demo Data
          </button>
        )}
      </div>
    </div>
  );
}
