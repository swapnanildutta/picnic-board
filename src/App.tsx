import { useMemo, useState } from 'react';
import { CollectionBoard } from './components/collection/CollectionBoard';
import { CollectionList } from './components/collection/CollectionList';
import { ParticipantDrawer } from './components/collection/ParticipantDrawer';
import { EditionSettings } from './components/editions/EditionSettings';
import { ExpenditureSheet } from './components/expenditure/ExpenditureSheet';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { AddExpenseModal } from './components/modals/AddExpenseModal';
import { AddPersonModal } from './components/modals/AddPersonModal';
import { AuthModal } from './components/modals/AuthModal';
import { BulkAddModal } from './components/modals/BulkAddModal';
import { DeletePersonModal } from './components/modals/DeletePersonModal';
import { EditCarryForwardModal } from './components/modals/EditCarryForwardModal';
import { EditExpenseAdvanceModal } from './components/modals/EditExpenseAdvanceModal';
import { EditFeeModal } from './components/modals/EditFeeModal';
import { FinalPaidListModal } from './components/modals/FinalPaidListModal';
import { NewEditionModal } from './components/modals/NewEditionModal';
import { SummaryDashboard } from './components/summary/SummaryDashboard';
import { usePicnicStore } from './hooks/usePicnicStore';
import { ActiveTab, Participant } from './types/picnic';
import { ResolvedExpense, formatINR } from './utils/calculations';

type ModalState =
  | null
  | { type: 'add_person' }
  | { type: 'bulk_add' }
  | { type: 'add_expense' }
  | { type: 'edit_expense_advance'; expense: ResolvedExpense }
  | { type: 'new_edition' }
  | { type: 'edit_fee' }
  | { type: 'edit_carry_forward' }
  | { type: 'final_paid_list' }
  | { type: 'delete_person'; participant: Participant }
  | { type: 'auth' };

const VIEW_HEADERS: Record<ActiveTab, [string, string]> = {
  board: [
    'Collection Board',
    'Drag cards across columns or switch status directly: Informed → Tentative → Confirmed → Paid → Cancelled.',
  ],
  list: [
    'Collection List',
    'Compact Jira-style backlog for inline status updates, bulk additions, and quick removal.',
  ],
  expenditure: [
    'Expenditure Sheet',
    'Track both Per-Person unit costs (auto-synced to headcount) and Aggregated lump-sum expenses.',
  ],
  summary: [
    'Summary & Settlement',
    'Carry-forward pool reconciliation, collection funnel, settlement buffer, and Final Paid List.',
  ],
  settings: [
    'Edition Settings',
    'Configure uniform fee, carry-forward balance, archiving, and Supabase sharing options.',
  ],
};

export function App() {
  const store = usePicnicStore();
  const [activeTab, setActiveTab] = useState<ActiveTab>('board');
  const [search, setSearch] = useState('');
  const [drawerParticipantId, setDrawerParticipantId] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState>(null);

  const edition = store.activeEdition;
  const metrics = store.activeMetrics;

  const filteredParticipants = useMemo(() => {
    if (!edition) return [];
    const q = search.trim().toLowerCase();
    if (!q) return edition.participants;
    return edition.participants.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.key.toLowerCase().includes(q) ||
        (p.notes || '').toLowerCase().includes(q)
    );
  }, [edition, search]);

  const drawerParticipant = useMemo(
    () =>
      edition?.participants.find((p) => p.id === drawerParticipantId) || null,
    [edition, drawerParticipantId]
  );

  const handlePrimaryAdd = () => {
    if (activeTab === 'expenditure') setModal({ type: 'add_expense' });
    else setModal({ type: 'add_person' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F5F7] text-[#172B4D]">
      <TopBar
        editions={store.editions}
        activeEdition={edition}
        onSelectEdition={store.setActiveEditionId}
        onOpenNewYear={() => setModal({ type: 'new_edition' })}
        search={search}
        onSearchChange={setSearch}
        activeTab={activeTab}
        onPrimaryAdd={handlePrimaryAdd}
        canEdit={store.canEdit}
        mode={store.mode}
        authEnabled={store.authEnabled}
        userEmail={store.session?.user?.email}
        onOpenAuth={() => setModal({ type: 'auth' })}
        onSignOut={store.signOut}
        onImportJson={store.importEditionsJson}
      />

      {edition?.archived && (
        <div className="bg-amber-50 border-b border-amber-200 px-3 sm:px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-2 text-amber-900">
          <span className="font-semibold">Archived Edition (Read-Only)</span>
          <span>
            Switch to an active year or generate a New Year Sheet to edit.
          </span>
        </div>
      )}

      {store.authEnabled && store.mode === 'supabase' && !store.session && (
        <div className="bg-blue-50 border-b border-blue-200 px-3 sm:px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-2 text-[#0747A6]">
          <span>
            Viewing in read-only mode. Sign in as an organizer to edit or create sheets.
          </span>
          <button
            type="button"
            onClick={() => setModal({ type: 'auth' })}
            className="font-semibold underline cursor-pointer"
          >
            Organizer Sign In
          </button>
        </div>
      )}

      {store.syncError && (
        <div className="bg-rose-50 border-b border-rose-200 px-3 sm:px-4 py-2 text-xs text-rose-700">
          Sync error: {store.syncError}
        </div>
      )}

      <div className="flex flex-1 flex-col md:flex-row">
        <Sidebar
          edition={edition}
          metrics={metrics}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
        />

        <main className="flex-1 p-3 sm:p-4 pb-20 md:pb-6 overflow-x-hidden space-y-3 sm:space-y-4">
          {store.loading ? (
            <div className="bg-white border border-[#DFE1E6] rounded-lg p-8 text-center text-xs text-[#5E6C84]">
              Loading picnic editions...
            </div>
          ) : !edition || !metrics ? (
            <div className="bg-white border border-[#DFE1E6] rounded-lg p-8 text-center space-y-3">
              <div className="text-sm font-semibold text-[#172B4D]">
                No picnic sheets found yet
              </div>
              <p className="text-xs text-[#5E6C84]">
                Create your first annual picnic sheet or load sample data in Supabase.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  disabled={store.authEnabled && store.mode === 'supabase' && !store.session}
                  onClick={() => setModal({ type: 'new_edition' })}
                  className="text-xs font-semibold px-4 py-2 rounded bg-[#0052CC] text-white hover:bg-[#0747A6] disabled:opacity-50 cursor-pointer"
                >
                  + Create First Year Sheet
                </button>
                {store.mode === 'supabase' && (!store.authEnabled || store.session) && (
                  <button
                    type="button"
                    onClick={store.seedInitialSupabaseData}
                    className="text-xs font-medium px-4 py-2 rounded border border-[#DFE1E6] bg-white hover:bg-[#EBECF0] cursor-pointer"
                  >
                    Load Sample Sheets
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div>
                  <h1 className="text-base font-bold text-[#172B4D]">
                    {VIEW_HEADERS[activeTab][0]}
                  </h1>
                  <p className="text-xs text-[#5E6C84] hidden sm:block">
                    {VIEW_HEADERS[activeTab][1]}
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    disabled={!store.canEdit}
                    onClick={() => setModal({ type: 'edit_fee' })}
                    title="Edit uniform per-head fee"
                    className="flex items-center gap-1.5 text-xs bg-white border border-[#DFE1E6] hover:border-[#0052CC] disabled:hover:border-[#DFE1E6] rounded px-2.5 py-1 cursor-pointer disabled:cursor-default transition-colors"
                  >
                    <span className="text-[#5E6C84]">Fee:</span>
                    <span className="font-semibold tabular-nums">
                      {formatINR(edition.perHeadFee)}
                    </span>
                    {store.canEdit && (
                      <span className="text-[#0052CC] font-medium">✎ Edit</span>
                    )}
                  </button>

                  <div className="flex items-center gap-1.5 text-xs bg-white border border-[#DFE1E6] rounded px-2.5 py-1">
                    <span className="text-[#5E6C84]">Active:</span>
                    <span className="font-semibold tabular-nums">
                      {metrics.confirmedAndPaidHeadcount} Confirmed -{' '}
                      {metrics.confirmedDueHeadcount} Due to Pay -{' '}
                      {metrics.paidHeadcount} Paid
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setModal({ type: 'final_paid_list' })}
                    className="text-xs font-semibold px-2.5 py-1 rounded border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer flex items-center gap-1"
                  >
                    <span>✓ Final Paid List</span>
                    <span className="tabular-nums">
                      ({metrics.paidEntriesCount} • {metrics.paidHeadcount} seats)
                    </span>
                  </button>
                </div>
              </div>

              {activeTab === 'board' && (
                <CollectionBoard
                  edition={edition}
                  participants={filteredParticipants}
                  canEdit={store.canEdit}
                  onStatusChange={store.updateParticipantStatus}
                  onToggleVeg={store.toggleParticipantVeg}
                  onOpenParticipant={setDrawerParticipantId}
                  onRequestDeleteParticipant={(p) =>
                    setModal({ type: 'delete_person', participant: p })
                  }
                />
              )}

              {activeTab === 'list' && (
                <CollectionList
                  edition={edition}
                  participants={filteredParticipants}
                  canEdit={store.canEdit}
                  onStatusChange={store.updateParticipantStatus}
                  onToggleVeg={store.toggleParticipantVeg}
                  onOpenParticipant={setDrawerParticipantId}
                  onRequestDeleteParticipant={(p) =>
                    setModal({ type: 'delete_person', participant: p })
                  }
                  onOpenBulkAdd={() => setModal({ type: 'bulk_add' })}
                />
              )}

              {activeTab === 'expenditure' && (
                <ExpenditureSheet
                  edition={edition}
                  metrics={metrics}
                  search={search}
                  canEdit={store.canEdit}
                  onEditCarryForward={() => setModal({ type: 'edit_carry_forward' })}
                  onChangeHeadcountBasis={(basis) =>
                    store.updateHeadcountBasis(edition.id, basis)
                  }
                  onEditExpenseAdvance={(expense) =>
                    setModal({ type: 'edit_expense_advance', expense })
                  }
                  onDeleteExpense={store.deleteExpense}
                />
              )}

              {activeTab === 'summary' && (
                <SummaryDashboard
                  edition={edition}
                  metrics={metrics}
                  canEdit={store.canEdit}
                  onEditCarryForward={() => setModal({ type: 'edit_carry_forward' })}
                  onEditFee={() => setModal({ type: 'edit_fee' })}
                  onOpenFinalPaidList={() => setModal({ type: 'final_paid_list' })}
                />
              )}

              {activeTab === 'settings' && (
                <EditionSettings
                  edition={edition}
                  mode={store.mode}
                  authEnabled={store.authEnabled}
                  hasAuthSession={Boolean(store.session)}
                  onEditFee={() => setModal({ type: 'edit_fee' })}
                  onEditCarryForward={() => setModal({ type: 'edit_carry_forward' })}
                  onToggleArchive={(archived) =>
                    store.updateEditionFlags(edition.id, { archived })
                  }
                  onTogglePublicReadonly={(isPublicReadonly) =>
                    store.updateEditionFlags(edition.id, { isPublicReadonly })
                  }
                  onResetDemoData={store.resetLocalDemoData}
                  onSeedSupabase={store.seedInitialSupabaseData}
                />
              )}
            </>
          )}
        </main>
      </div>

      <MobileBottomNav activeTab={activeTab} onSelectTab={setActiveTab} />

      <ParticipantDrawer
        participant={drawerParticipant}
        perHeadFee={edition?.perHeadFee || 0}
        canEdit={store.canEdit}
        onClose={() => setDrawerParticipantId(null)}
        onSave={store.updateParticipantDetails}
        onDelete={(p) => {
          setDrawerParticipantId(null);
          setModal({ type: 'delete_person', participant: p });
        }}
      />

      {modal?.type === 'add_person' && edition && (
        <AddPersonModal
          editionTitle={edition.title}
          onClose={() => setModal(null)}
          onSubmit={(data) =>
            store.addParticipant({ editionId: edition.id, ...data })
          }
        />
      )}

      {modal?.type === 'bulk_add' && edition && (
        <BulkAddModal
          onClose={() => setModal(null)}
          onSubmit={(names) => store.bulkAddParticipants(edition.id, names)}
        />
      )}

      {modal?.type === 'add_expense' && edition && (
        <AddExpenseModal
          editionTitle={edition.title}
          activeHeadcount={metrics?.activeHeadcount ?? 0}
          onClose={() => setModal(null)}
          onSubmit={(data) =>
            store.addExpense({ editionId: edition.id, ...data })
          }
        />
      )}

      {modal?.type === 'edit_expense_advance' && edition && (
        <EditExpenseAdvanceModal
          expense={modal.expense}
          onClose={() => setModal(null)}
          onSave={store.updateExpenseAdvance}
        />
      )}

      {modal?.type === 'new_edition' && (
        <NewEditionModal
          editions={store.editions}
          onClose={() => setModal(null)}
          onCreate={async (params) => {
            await store.createNewYearEdition(params);
            setActiveTab('board');
          }}
        />
      )}

      {modal?.type === 'edit_fee' && edition && (
        <EditFeeModal
          edition={edition}
          onClose={() => setModal(null)}
          onSave={store.updateEditionFeeAndMeta}
        />
      )}

      {modal?.type === 'edit_carry_forward' && edition && (
        <EditCarryForwardModal
          edition={edition}
          allEditions={store.editions}
          onClose={() => setModal(null)}
          onSave={store.updateCarryForward}
        />
      )}

      {modal?.type === 'final_paid_list' && edition && (
        <FinalPaidListModal
          edition={edition}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.type === 'delete_person' && edition && (
        <DeletePersonModal
          participant={modal.participant}
          editionTitle={edition.title}
          onClose={() => setModal(null)}
          onConfirm={store.deleteParticipant}
        />
      )}

      {store.authEnabled && modal?.type === 'auth' && (
        <AuthModal
          onClose={() => setModal(null)}
          onSignInPassword={store.signInWithPassword}
          onSignUpPassword={store.signUpWithPassword}
          onMagicLink={store.signInWithMagicLink}
        />
      )}
    </div>
  );
}

export default App;
