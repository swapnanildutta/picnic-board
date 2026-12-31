import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  createEditionInSupabase,
  deleteExpenseInSupabase,
  deleteParticipantInSupabase,
  fetchEditionsFromSupabase,
  insertExpenseInSupabase,
  insertParticipantsInSupabase,
  loadLocalEditions,
  saveLocalEditions,
  updateEditionInSupabase,
  updateExpenseInSupabase,
  updateParticipantInSupabase,
} from '../lib/storage';
import {
  CollectionStatus,
  ExpenseCategory,
  ExpenseItem,
  ExpenseMode,
  FoodPreference,
  HeadcountBasis,
  MealPlateBreakdown,
  Participant,
  PaymentMethod,
  PicnicEdition,
  STATUS_FLOW,
} from '../types/picnic';
import {
  FOOD_PREFERENCE_LABELS,
  buildMigratedParticipants,
  computeEditionMetrics,
  formatINR,
  getActiveHeadcount,
  nextFoodPreference,
  resolveFoodPreference,
} from '../utils/calculations';
import { createSeedEditions } from '../utils/seedData';

function extractErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'object' && err !== null && 'message' in err) {
    const obj = err as { message?: unknown; code?: unknown; hint?: unknown };
    const msg = typeof obj.message === 'string' && obj.message ? obj.message : fallback;
    const code = typeof obj.code === 'string' && obj.code ? ` (${obj.code})` : '';
    const hint = typeof obj.hint === 'string' && obj.hint ? ` — ${obj.hint}` : '';
    return `${msg}${code}${hint}`;
  }
  return fallback;
}

export function usePicnicStore() {
  const authEnabled = false;
  const [editions, setEditions] = useState<PicnicEdition[]>(() =>
    isSupabaseConfigured ? [] : loadLocalEditions()
  );
  const [activeEditionId, setActiveEditionId] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [session, setSession] = useState<Session | null>(null);

  const mode: 'supabase' | 'local' = isSupabaseConfigured ? 'supabase' : 'local';

  const refreshSupabase = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;
    setLoading(true);
    setSyncError(null);
    try {
      const data = await fetchEditionsFromSupabase();
      setEditions(data);
      setActiveEditionId((prev) => (data.some((e) => e.id === prev) ? prev : data[0]?.id || ''));
    } catch (err) {
      setSyncError(extractErrorMessage(err, 'Failed to load data from Supabase'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      const local = loadLocalEditions();
      setEditions(local);
      setActiveEditionId((prev) => prev || local[0]?.id || '');
      return;
    }

    if (!authEnabled) {
      refreshSupabase();
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      refreshSupabase();
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      refreshSupabase();
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [authEnabled, refreshSupabase]);

  const updateLocal = useCallback((updater: (prev: PicnicEdition[]) => PicnicEdition[]) => {
    setEditions((prev) => {
      const next = updater(prev);
      if (!isSupabaseConfigured) {
        saveLocalEditions(next);
      }
      return next;
    });
  }, []);

  const activeEdition = useMemo(
    () => editions.find((e) => e.id === activeEditionId) || editions[0] || null,
    [editions, activeEditionId]
  );

  const activeMetrics = useMemo(
    () => (activeEdition ? computeEditionMetrics(activeEdition) : null),
    [activeEdition]
  );

  const canEdit = Boolean(
    activeEdition &&
      !activeEdition.archived &&
      (!authEnabled || mode === 'local' || session)
  );

  // --- Auth Actions ---
  const signInWithPassword = async (email: string, password: string) => {
    if (!supabase) return;
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };

  const signUpWithPassword = async (email: string, password: string) => {
    if (!supabase) return;
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
  };

  const signInWithMagicLink = async (email: string) => {
    if (!supabase) return;
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.href },
    });
    if (error) throw error;
  };

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  };

  // --- Edition Actions ---
  const createNewYearEdition = async (params: {
    year: number;
    title: string;
    perHeadFee: number;
    venue?: string;
    eventDate?: string;
    carryForwardAmount: number;
    carryForwardNote?: string;
    sourceEditionId?: string;
    migrateMembers: boolean;
    selectedMemberIds?: Set<string>;
  }) => {
    const newId = crypto.randomUUID();
    const keyPrefix = `PIC${String(params.year).slice(-2)}`;
    const sourceEdition = editions.find((e) => e.id === params.sourceEditionId);

    const migratedParticipants =
      params.migrateMembers && sourceEdition
        ? buildMigratedParticipants(
            sourceEdition.participants,
            newId,
            keyPrefix,
            sourceEdition.year,
            params.selectedMemberIds
          )
        : [];

    const newEdition: PicnicEdition = {
      id: newId,
      year: params.year,
      title: params.title.trim() || `Annual Picnic ${params.year}`,
      keyPrefix,
      venue: params.venue?.trim() || '',
      eventDate: params.eventDate || '',
      perHeadFee: Math.max(0, params.perHeadFee),
      carryForwardAmount: params.carryForwardAmount,
      carryForwardNote: params.carryForwardNote?.trim() || '',
      headcountBasis: 'confirmed_and_paid',
      archived: false,
      isPublicReadonly: false,
      createdAt: new Date().toISOString(),
      participants: migratedParticipants,
      expenses: [],
    };

    updateLocal((prev) => [newEdition, ...prev]);
    setActiveEditionId(newEdition.id);

    if (isSupabaseConfigured) {
      await createEditionInSupabase(newEdition, session?.user?.id);
    }
    return newEdition;
  };

  const updateEditionFeeAndMeta = async (params: {
    editionId: string;
    perHeadFee: number;
    venue: string;
    eventDate: string;
    syncExistingPaid: boolean;
  }) => {
    const target = editions.find((e) => e.id === params.editionId);
    if (!target || target.archived) return;

    updateLocal((prev) =>
      prev.map((ed) => {
        if (ed.id !== params.editionId) return ed;
        return {
          ...ed,
          perHeadFee: params.perHeadFee,
          venue: params.venue,
          eventDate: params.eventDate,
          participants: params.syncExistingPaid
            ? ed.participants.map((p) =>
                p.status === 'paid' ? { ...p, paidAmount: p.headcount * params.perHeadFee } : p
              )
            : ed.participants,
        };
      })
    );

    if (isSupabaseConfigured) {
      await updateEditionInSupabase(params.editionId, {
        per_head_fee: params.perHeadFee,
        venue: params.venue,
        event_date: params.eventDate || null,
      });
      if (params.syncExistingPaid) {
        const paidOnes = target.participants.filter((p) => p.status === 'paid');
        await Promise.all(
          paidOnes.map((p) =>
            updateParticipantInSupabase(
              p.id,
              { paid_amount: p.headcount * params.perHeadFee },
              `Paid amount synced to updated fee (${formatINR(params.perHeadFee)}/head)`
            )
          )
        );
      }
    }
  };

  const updateCarryForward = async (editionId: string, amount: number, note: string) => {
    updateLocal((prev) =>
      prev.map((ed) =>
        ed.id === editionId
          ? { ...ed, carryForwardAmount: amount, carryForwardNote: note }
          : ed
      )
    );
    if (isSupabaseConfigured) {
      await updateEditionInSupabase(editionId, {
        carry_forward_amount: amount,
        carry_forward_note: note || null,
      });
    }
  };

  const updateHeadcountBasis = async (editionId: string, basis: HeadcountBasis) => {
    updateLocal((prev) =>
      prev.map((ed) => (ed.id === editionId ? { ...ed, headcountBasis: basis } : ed))
    );
    if (isSupabaseConfigured) {
      await updateEditionInSupabase(editionId, { headcount_basis: basis });
    }
  };

  const updateEditionFlags = async (
    editionId: string,
    flags: Partial<{ archived: boolean; isPublicReadonly: boolean }>
  ) => {
    updateLocal((prev) =>
      prev.map((ed) => (ed.id === editionId ? { ...ed, ...flags } : ed))
    );
    if (isSupabaseConfigured) {
      await updateEditionInSupabase(editionId, {
        ...(flags.archived !== undefined ? { archived: flags.archived } : {}),
        ...(flags.isPublicReadonly !== undefined
          ? { is_public_readonly: flags.isPublicReadonly }
          : {}),
      });
    }
  };

  // --- Participant Actions ---
  const addParticipant = async (params: {
    editionId: string;
    name: string;
    phone?: string;
    headcount: number;
    isVeg?: boolean;
    foodPreference?: FoodPreference;
    status: CollectionStatus;
    notes?: string;
  }) => {
    const ed = editions.find((e) => e.id === params.editionId);
    if (!ed || ed.archived) return;
    const nextNum =
      ed.participants.reduce((max, p) => Math.max(max, p.issueNumber), 0) + 1;
    const statusLabel = STATUS_FLOW.find((s) => s.id === params.status)?.label || params.status;
    const paidAmount = params.status === 'paid' ? params.headcount * ed.perHeadFee : 0;
    const foodPreference = resolveFoodPreference({
      foodPreference: params.foodPreference,
      isVeg: params.isVeg,
    });

    const newP: Participant = {
      id: crypto.randomUUID(),
      editionId: ed.id,
      issueNumber: nextNum,
      key: `${ed.keyPrefix}-${nextNum}`,
      name: params.name.trim(),
      phone: params.phone?.trim() || '',
      headcount: Math.max(1, params.headcount),
      isVeg: foodPreference === 'veg',
      foodPreference,
      status: params.status,
      paidAmount,
      paymentMethod: params.status === 'paid' ? 'UPI' : '',
      paidAt: params.status === 'paid' ? new Date().toISOString() : undefined,
      notes: params.notes?.trim() || '',
      sortOrder: nextNum,
      logs: [
        {
          id: crypto.randomUUID(),
          message: `Added as ${statusLabel} (${FOOD_PREFERENCE_LABELS[foodPreference]})`,
          createdAt: new Date().toISOString(),
        },
      ],
    };

    updateLocal((prev) =>
      prev.map((e) =>
        e.id === ed.id ? { ...e, participants: [...e.participants, newP] } : e
      )
    );
    if (isSupabaseConfigured) {
      try {
        await insertParticipantsInSupabase([newP]);
      } catch (err) {
        setSyncError(extractErrorMessage(err, 'Failed to save participant to Supabase'));
      }
    }
  };

  const bulkAddParticipants = async (editionId: string, names: string[]) => {
    const ed = editions.find((e) => e.id === editionId);
    if (!ed || ed.archived || names.length === 0) return;

    let nextNum = ed.participants.reduce((max, p) => Math.max(max, p.issueNumber), 0);
    const now = new Date().toISOString();
    const created: Participant[] = names.map((name) => {
      nextNum += 1;
      return {
        id: crypto.randomUUID(),
        editionId: ed.id,
        issueNumber: nextNum,
        key: `${ed.keyPrefix}-${nextNum}`,
        name: name.trim(),
        phone: '',
        headcount: 1,
        isVeg: false,
        foodPreference: 'non_veg',
        status: 'informed',
        paidAmount: 0,
        paymentMethod: '',
        notes: '',
        sortOrder: nextNum,
        logs: [{ id: crypto.randomUUID(), message: 'Bulk added as Informed', createdAt: now }],
      };
    });

    updateLocal((prev) =>
      prev.map((e) =>
        e.id === ed.id ? { ...e, participants: [...e.participants, ...created] } : e
      )
    );
    if (isSupabaseConfigured) {
      try {
        await insertParticipantsInSupabase(created);
      } catch (err) {
        setSyncError(extractErrorMessage(err, 'Failed to save participants to Supabase'));
      }
    }
  };

  const updateParticipantStatus = async (participantId: string, newStatus: CollectionStatus) => {
    if (!activeEdition || activeEdition.archived) return;
    const target = activeEdition.participants.find((p) => p.id === participantId);
    if (!target || target.status === newStatus) return;

    const oldLabel = STATUS_FLOW.find((s) => s.id === target.status)?.label || target.status;
    const newLabel = STATUS_FLOW.find((s) => s.id === newStatus)?.label || newStatus;

    let nextPaidAmount = target.paidAmount;
    let nextMethod: PaymentMethod | '' = target.paymentMethod || '';
    let nextPaidAt = target.paidAt;

    if (newStatus === 'paid' && target.paidAmount === 0) {
      nextPaidAmount = target.headcount * activeEdition.perHeadFee;
      if (!nextMethod) nextMethod = 'UPI';
      nextPaidAt = new Date().toISOString();
    } else if (newStatus === 'cancelled') {
      nextPaidAmount = 0;
      nextPaidAt = undefined;
    }

    const logMsg = `Status: ${oldLabel} → ${newLabel}`;
    const newLog = {
      id: crypto.randomUUID(),
      message: logMsg,
      createdAt: new Date().toISOString(),
    };

    updateLocal((prev) =>
      prev.map((ed) =>
        ed.id !== activeEdition.id
          ? ed
          : {
              ...ed,
              participants: ed.participants.map((p) =>
                p.id === participantId
                  ? {
                      ...p,
                      status: newStatus,
                      paidAmount: nextPaidAmount,
                      paymentMethod: nextMethod,
                      paidAt: nextPaidAt,
                      logs: [newLog, ...p.logs],
                    }
                  : p
              ),
            }
      )
    );

    if (isSupabaseConfigured) {
      await updateParticipantInSupabase(
        participantId,
        {
          status: newStatus,
          paid_amount: nextPaidAmount,
          payment_method: (nextMethod || null) as PaymentMethod | null,
          paid_at: nextPaidAt || null,
        },
        logMsg
      );
    }
  };

  const updateParticipantDetails = async (
    participantId: string,
    patch: {
      name: string;
      phone: string;
      headcount: number;
      foodPreference: FoodPreference;
      status: CollectionStatus;
      paidAmount: number;
      paymentMethod: PaymentMethod | '';
      notes: string;
    }
  ) => {
    if (!activeEdition || activeEdition.archived) return;
    const target = activeEdition.participants.find((p) => p.id === participantId);
    if (!target) return;

    const isVeg = patch.foodPreference === 'veg';
    const statusChanged = target.status !== patch.status;
    const logMsg = statusChanged
      ? `Updated details & status → ${STATUS_FLOW.find((s) => s.id === patch.status)?.label || patch.status} (Paid: ${formatINR(patch.paidAmount)})`
      : `Updated details (Paid: ${formatINR(patch.paidAmount)})`;

    const newLog = {
      id: crypto.randomUUID(),
      message: logMsg,
      createdAt: new Date().toISOString(),
    };

    updateLocal((prev) =>
      prev.map((ed) =>
        ed.id !== activeEdition.id
          ? ed
          : {
              ...ed,
              participants: ed.participants.map((p) =>
                p.id === participantId
                  ? {
                      ...p,
                      ...patch,
                      isVeg,
                      logs: [newLog, ...p.logs],
                    }
                  : p
              ),
            }
      )
    );

    if (isSupabaseConfigured) {
      try {
        await updateParticipantInSupabase(
          participantId,
          {
            name: patch.name,
            phone: patch.phone || null,
            headcount: patch.headcount,
            is_veg: isVeg,
            food_preference: patch.foodPreference,
            status: patch.status,
            paid_amount: patch.paidAmount,
            payment_method: (patch.paymentMethod || null) as PaymentMethod | null,
            notes: patch.notes || null,
          },
          logMsg
        );
      } catch (err) {
        setSyncError(extractErrorMessage(err, 'Failed to update participant in Supabase'));
      }
    }
  };

  const cycleParticipantFoodPreference = async (participantId: string) => {
    if (!activeEdition || activeEdition.archived) return;
    const target = activeEdition.participants.find((p) => p.id === participantId);
    if (!target) return;

    const currentPref = resolveFoodPreference(target);
    const nextPref = nextFoodPreference(currentPref);
    const nextIsVeg = nextPref === 'veg';
    const logMsg = `Meal preference set to ${FOOD_PREFERENCE_LABELS[nextPref]}`;
    const newLog = {
      id: crypto.randomUUID(),
      message: logMsg,
      createdAt: new Date().toISOString(),
    };

    updateLocal((prev) =>
      prev.map((ed) =>
        ed.id !== activeEdition.id
          ? ed
          : {
              ...ed,
              participants: ed.participants.map((p) =>
                p.id === participantId
                  ? {
                      ...p,
                      isVeg: nextIsVeg,
                      foodPreference: nextPref,
                      logs: [newLog, ...p.logs],
                    }
                  : p
              ),
            }
      )
    );

    if (isSupabaseConfigured) {
      try {
        await updateParticipantInSupabase(
          participantId,
          { is_veg: nextIsVeg, food_preference: nextPref },
          logMsg
        );
      } catch (err) {
        setSyncError(extractErrorMessage(err, 'Failed to update food preference in Supabase'));
      }
    }
  };

  const deleteParticipant = async (participantId: string) => {
    if (!activeEdition || activeEdition.archived) return;
    updateLocal((prev) =>
      prev.map((ed) =>
        ed.id !== activeEdition.id
          ? ed
          : {
              ...ed,
              participants: ed.participants.filter((p) => p.id !== participantId),
            }
      )
    );
    if (isSupabaseConfigured) {
      await deleteParticipantInSupabase(participantId);
    }
  };

  // --- Expense Actions ---
  const addExpense = async (params: {
    editionId: string;
    title: string;
    category: ExpenseCategory;
    mode: ExpenseMode;
    totalAmount: number;
    unitCost: number;
    quantityMode: 'auto_active' | 'custom';
    customQuantity: number;
    advancePaid: number;
    mealBreakdown?: MealPlateBreakdown;
    paidBy: string;
    notes?: string;
  }) => {
    const ed = editions.find((e) => e.id === params.editionId);
    if (!ed || ed.archived) return;
    const nextNum = ed.expenses.reduce((max, x) => Math.max(max, x.issueNumber), 0) + 1;

    const item: ExpenseItem = {
      id: crypto.randomUUID(),
      editionId: ed.id,
      issueNumber: nextNum,
      key: `EXP-${nextNum}`,
      title: params.title.trim(),
      category: params.category,
      mode: params.mode,
      totalAmount: params.mode === 'aggregated' ? Math.max(0, params.totalAmount) : 0,
      unitCost: params.mode === 'per_person' ? Math.max(0, params.unitCost) : 0,
      quantityMode: params.quantityMode,
      customQuantity: Math.max(0, params.customQuantity),
      advancePaid: Math.max(0, params.advancePaid),
      ...(params.mealBreakdown ? { mealBreakdown: params.mealBreakdown } : {}),
      paidBy: params.paidBy.trim() || 'Common Pool',
      notes: params.notes?.trim() || '',
    };

    updateLocal((prev) =>
      prev.map((e) => (e.id === ed.id ? { ...e, expenses: [...e.expenses, item] } : e))
    );
    if (isSupabaseConfigured) {
      try {
        await insertExpenseInSupabase(item);
      } catch (err) {
        setSyncError(extractErrorMessage(err, 'Failed to add expense to Supabase'));
      }
    }
  };

  const updateExpenseAdvance = async (
    expenseId: string,
    patch: {
      advancePaid: number;
      paidBy: string;
      notes: string;
      totalCost?: number;
      quantityMode?: 'auto_active' | 'custom';
      mealBreakdown?: MealPlateBreakdown;
    }
  ) => {
    if (!activeEdition || activeEdition.archived) return;
    const target = activeEdition.expenses.find((x) => x.id === expenseId);
    if (!target) return;

    const nextAdvance = Math.max(0, patch.advancePaid);
    const nextPaidBy = patch.paidBy.trim() || 'Common Pool';
    const nextNotes = patch.notes.trim();

    let nextMode: ExpenseMode = target.mode;
    let nextTotalAmount = target.totalAmount;
    let nextUnitCost = target.unitCost;
    let nextQuantityMode = patch.quantityMode ?? target.quantityMode;
    let nextCustomQuantity = target.customQuantity;
    let costChanged = false;
    const nextMealBreakdown =
      patch.mealBreakdown !== undefined ? patch.mealBreakdown : target.mealBreakdown;

    if (patch.mealBreakdown?.enabled) {
      nextMode = 'per_person';
      nextUnitCost = Math.max(0, Number(patch.mealBreakdown.rates.non_veg) || 0);
      if (
        nextQuantityMode === 'custom' &&
        patch.mealBreakdown.customCounts
      ) {
        nextCustomQuantity =
          (patch.mealBreakdown.customCounts.non_veg || 0) +
          (patch.mealBreakdown.customCounts.chicken_only || 0) +
          (patch.mealBreakdown.customCounts.veg || 0);
      }
      costChanged = true;
    } else if (patch.totalCost !== undefined) {
      const targetTotal = Math.max(0, patch.totalCost);
      costChanged = true;
      if (target.mode === 'aggregated') {
        nextTotalAmount = targetTotal;
      } else {
        const qty =
          nextQuantityMode === 'custom'
            ? Math.max(0, nextCustomQuantity)
            : getActiveHeadcount(activeEdition);
        if (qty > 0) {
          nextUnitCost = Number((targetTotal / qty).toFixed(2));
        } else {
          nextMode = 'aggregated';
          nextTotalAmount = targetTotal;
          nextUnitCost = 0;
        }
      }
    }

    updateLocal((prev) =>
      prev.map((ed) =>
        ed.id !== activeEdition.id
          ? ed
          : {
              ...ed,
              expenses: ed.expenses.map((x) =>
                x.id === expenseId
                  ? {
                      ...x,
                      mode: nextMode,
                      totalAmount: nextTotalAmount,
                      unitCost: nextUnitCost,
                      quantityMode: nextQuantityMode,
                      customQuantity: nextCustomQuantity,
                      mealBreakdown: nextMealBreakdown,
                      advancePaid: nextAdvance,
                      paidBy: nextPaidBy,
                      notes: nextNotes,
                    }
                  : x
              ),
            }
      )
    );

    if (isSupabaseConfigured) {
      try {
        await updateExpenseInSupabase(expenseId, {
          ...(costChanged
            ? {
                mode: nextMode,
                total_amount: nextTotalAmount,
                unit_cost: nextUnitCost,
                quantity_mode: nextQuantityMode,
                custom_quantity: nextCustomQuantity,
              }
            : {}),
          ...(patch.mealBreakdown !== undefined
            ? { meal_breakdown: patch.mealBreakdown }
            : {}),
          advance_paid: nextAdvance,
          paid_by: nextPaidBy,
          notes: nextNotes || null,
        });
      } catch (err) {
        setSyncError(extractErrorMessage(err, 'Failed to update expense in Supabase'));
      }
    }
  };

  const deleteExpense = async (expenseId: string) => {
    if (!activeEdition || activeEdition.archived) return;
    updateLocal((prev) =>
      prev.map((ed) =>
        ed.id !== activeEdition.id
          ? ed
          : { ...ed, expenses: ed.expenses.filter((x) => x.id !== expenseId) }
      )
    );
    if (isSupabaseConfigured) {
      await deleteExpenseInSupabase(expenseId);
    }
  };

  // --- Backup / Demo Helpers ---
  const importEditionsJson = (imported: PicnicEdition[]) => {
    if (isSupabaseConfigured) return;
    updateLocal(() => imported);
    setActiveEditionId(imported[0]?.id || '');
  };

  const resetLocalDemoData = () => {
    if (isSupabaseConfigured) return;
    const seed = createSeedEditions();
    updateLocal(() => seed);
    setActiveEditionId(seed[0].id);
  };

  return {
    mode,
    authEnabled,
    loading,
    syncError,
    session,
    editions,
    activeEdition,
    activeEditionId,
    setActiveEditionId,
    activeMetrics,
    canEdit,
    refreshSupabase,
    signInWithPassword,
    signUpWithPassword,
    signInWithMagicLink,
    signOut,
    createNewYearEdition,
    updateEditionFeeAndMeta,
    updateCarryForward,
    updateHeadcountBasis,
    updateEditionFlags,
    addParticipant,
    bulkAddParticipants,
    updateParticipantStatus,
    updateParticipantDetails,
    cycleParticipantFoodPreference,
    deleteParticipant,
    addExpense,
    updateExpenseAdvance,
    deleteExpense,
    importEditionsJson,
    resetLocalDemoData,
  };
}
