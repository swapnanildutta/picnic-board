import { supabase, isSupabaseConfigured } from './supabase';
import type {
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
} from '../types/picnic';
import { resolveFoodPreference } from '../utils/calculations';
import { createSeedEditions } from '../utils/seedData';

function isMissingColumnError(err: unknown, columnName: string): boolean {
  const msg =
    err instanceof Error
      ? err.message
      : typeof err === 'object' && err !== null && 'message' in err
        ? String((err as { message?: unknown }).message ?? '')
        : '';
  return msg.includes(columnName);
}

const LOCAL_STORAGE_KEY = 'picnic_board_editions_v1';

// --- LocalStorage Helpers ---
export function loadLocalEditions(): PicnicEdition[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      const seed = createSeedEditions();
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as PicnicEdition[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : createSeedEditions();
  } catch {
    return createSeedEditions();
  }
}

export function saveLocalEditions(editions: PicnicEdition[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(editions));
  } catch {
    // Ignore quota errors
  }
}

// --- Supabase Mapping & Queries ---
interface DbEditionRow {
  id: string;
  year: number;
  title: string;
  key_prefix: string;
  venue: string | null;
  event_date: string | null;
  per_head_fee: number | string;
  carry_forward_amount: number | string;
  carry_forward_note: string | null;
  headcount_basis: HeadcountBasis;
  archived: boolean;
  is_public_readonly: boolean;
  created_at: string;
}

interface DbParticipantRow {
  id: string;
  edition_id: string;
  issue_number: number;
  name: string;
  phone: string | null;
  headcount: number;
  is_veg?: boolean;
  food_preference?: FoodPreference;
  status: CollectionStatus;
  paid_amount: number | string;
  payment_method: PaymentMethod | null;
  paid_at: string | null;
  notes: string | null;
  sort_order: number;
}

interface DbExpenseRow {
  id: string;
  edition_id: string;
  issue_number: number;
  title: string;
  category: ExpenseCategory;
  mode: ExpenseMode;
  total_amount: number | string;
  unit_cost: number | string;
  quantity_mode: 'auto_active' | 'custom';
  custom_quantity: number | null;
  advance_paid?: number | string;
  meal_breakdown?: MealPlateBreakdown | null;
  paid_by: string;
  expense_date: string | null;
  notes: string | null;
}

interface DbLogRow {
  id: string;
  participant_id: string;
  message: string;
  created_at: string;
}

export async function fetchEditionsFromSupabase(): Promise<PicnicEdition[]> {
  if (!isSupabaseConfigured || !supabase) return [];

  const { data: edRows, error: edErr } = await supabase
    .from('editions')
    .select('*')
    .order('year', { ascending: false });

  if (edErr) throw edErr;
  if (!edRows || edRows.length === 0) return [];

  const editionIds = (edRows as DbEditionRow[]).map((e) => e.id);

  const [partRes, expRes] = await Promise.all([
    supabase
      .from('participants')
      .select('*')
      .in('edition_id', editionIds)
      .order('sort_order', { ascending: true }),
    supabase
      .from('expenses')
      .select('*')
      .in('edition_id', editionIds)
      .order('issue_number', { ascending: true }),
  ]);

  if (partRes.error) throw partRes.error;
  if (expRes.error) throw expRes.error;

  const participantRows = (partRes.data || []) as DbParticipantRow[];
  const participantIds = participantRows.map((p) => p.id);

  let logRows: DbLogRow[] = [];
  if (participantIds.length > 0) {
    const logRes = await supabase
      .from('participant_logs')
      .select('*')
      .in('participant_id', participantIds)
      .order('created_at', { ascending: false });
    if (logRes.error) throw logRes.error;
    logRows = (logRes.data || []) as DbLogRow[];
  }

  const logsByPid = new Map<string, DbLogRow[]>();
  for (const log of logRows) {
    const arr = logsByPid.get(log.participant_id) || [];
    arr.push(log);
    logsByPid.set(log.participant_id, arr);
  }

  return (edRows as DbEditionRow[]).map((ed) => {
    const participants: Participant[] = participantRows
      .filter((p) => p.edition_id === ed.id)
      .map((p) => {
        const foodPreference = resolveFoodPreference({
          foodPreference: p.food_preference,
          isVeg: Boolean(p.is_veg),
        });
        return {
          id: p.id,
          editionId: p.edition_id,
          issueNumber: p.issue_number,
          key: `${ed.key_prefix}-${p.issue_number}`,
          name: p.name,
          phone: p.phone || '',
          headcount: p.headcount,
          isVeg: foodPreference === 'veg',
          foodPreference,
          status: p.status,
          paidAmount: Number(p.paid_amount) || 0,
          paymentMethod: p.payment_method || '',
          paidAt: p.paid_at || undefined,
          notes: p.notes || '',
          sortOrder: p.sort_order,
          logs: (logsByPid.get(p.id) || []).map((l) => ({
            id: l.id,
            message: l.message,
            createdAt: l.created_at,
          })),
        };
      });

    const expenses: ExpenseItem[] = ((expRes.data || []) as DbExpenseRow[])
      .filter((x) => x.edition_id === ed.id)
      .map((x) => ({
        id: x.id,
        editionId: x.edition_id,
        issueNumber: x.issue_number,
        key: `EXP-${x.issue_number}`,
        title: x.title,
        category: x.category,
        mode: x.mode,
        totalAmount: Number(x.total_amount) || 0,
        unitCost: Number(x.unit_cost) || 0,
        quantityMode: x.quantity_mode,
        customQuantity: Number(x.custom_quantity) || 0,
        advancePaid: Number(x.advance_paid) || 0,
        mealBreakdown: x.meal_breakdown ?? undefined,
        paidBy: x.paid_by,
        expenseDate: x.expense_date || undefined,
        notes: x.notes || '',
      }));

    return {
      id: ed.id,
      year: ed.year,
      title: ed.title,
      keyPrefix: ed.key_prefix,
      venue: ed.venue || '',
      eventDate: ed.event_date || '',
      perHeadFee: Number(ed.per_head_fee) || 0,
      carryForwardAmount: Number(ed.carry_forward_amount) || 0,
      carryForwardNote: ed.carry_forward_note || '',
      headcountBasis: ed.headcount_basis,
      archived: ed.archived,
      isPublicReadonly: ed.is_public_readonly,
      createdAt: ed.created_at,
      participants,
      expenses,
    };
  });
}

export async function createEditionInSupabase(edition: PicnicEdition, userId?: string): Promise<void> {
  if (!supabase) return;
  const { error: edErr } = await supabase.from('editions').insert({
    id: edition.id,
    year: edition.year,
    title: edition.title,
    key_prefix: edition.keyPrefix,
    venue: edition.venue || null,
    event_date: edition.eventDate || null,
    per_head_fee: edition.perHeadFee,
    carry_forward_amount: edition.carryForwardAmount,
    carry_forward_note: edition.carryForwardNote || null,
    headcount_basis: edition.headcountBasis,
    archived: edition.archived,
    is_public_readonly: Boolean(edition.isPublicReadonly),
    created_by: userId || null,
  });
  if (edErr) throw edErr;

  if (edition.participants.length > 0) {
    const buildRows = (includeFoodPref: boolean) =>
      edition.participants.map((p) => {
        const pref = resolveFoodPreference(p);
        return {
          id: p.id,
          edition_id: edition.id,
          issue_number: p.issueNumber,
          name: p.name,
          phone: p.phone || null,
          headcount: p.headcount,
          is_veg: pref === 'veg',
          ...(includeFoodPref ? { food_preference: pref } : {}),
          status: p.status,
          paid_amount: p.paidAmount,
          payment_method: p.paymentMethod || null,
          notes: p.notes || null,
          sort_order: p.sortOrder,
        };
      });

    const { error: pErr } = await supabase.from('participants').insert(buildRows(true));
    if (pErr) {
      const hasChickenOnly = edition.participants.some(
        (p) => resolveFoodPreference(p) === 'chicken_only'
      );
      if (isMissingColumnError(pErr, 'food_preference') && !hasChickenOnly) {
        const { error: retryErr } = await supabase
          .from('participants')
          .insert(buildRows(false));
        if (retryErr) throw retryErr;
      } else {
        throw pErr;
      }
    }

    const allLogs = edition.participants.flatMap((p) =>
      p.logs.map((l) => ({
        id: l.id,
        participant_id: p.id,
        message: l.message,
      }))
    );
    if (allLogs.length > 0) {
      const { error: lErr } = await supabase.from('participant_logs').insert(allLogs);
      if (lErr) throw lErr;
    }
  }
}

export async function updateEditionInSupabase(
  editionId: string,
  patch: Partial<{
    title: string;
    venue: string;
    event_date: string | null;
    per_head_fee: number;
    carry_forward_amount: number;
    carry_forward_note: string | null;
    headcount_basis: HeadcountBasis;
    archived: boolean;
    is_public_readonly: boolean;
  }>
): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('editions').update(patch).eq('id', editionId);
  if (error) throw error;
}

export async function insertParticipantsInSupabase(participants: Participant[]): Promise<void> {
  if (!supabase || participants.length === 0) return;
  const buildRows = (includeFoodPref: boolean) =>
    participants.map((p) => {
      const pref = resolveFoodPreference(p);
      return {
        id: p.id,
        edition_id: p.editionId,
        issue_number: p.issueNumber,
        name: p.name,
        phone: p.phone || null,
        headcount: p.headcount,
        is_veg: pref === 'veg',
        ...(includeFoodPref ? { food_preference: pref } : {}),
        status: p.status,
        paid_amount: p.paidAmount,
        payment_method: p.paymentMethod || null,
        paid_at: p.paidAt || null,
        notes: p.notes || null,
        sort_order: p.sortOrder,
      };
    });

  const { error } = await supabase.from('participants').insert(buildRows(true));
  if (error) {
    const hasChickenOnly = participants.some(
      (p) => resolveFoodPreference(p) === 'chicken_only'
    );
    if (isMissingColumnError(error, 'food_preference') && !hasChickenOnly) {
      const { error: retryErr } = await supabase
        .from('participants')
        .insert(buildRows(false));
      if (retryErr) throw retryErr;
    } else {
      throw error;
    }
  }

  const logs = participants.flatMap((p) =>
    p.logs.map((l) => ({
      id: l.id,
      participant_id: p.id,
      message: l.message,
    }))
  );
  if (logs.length > 0) {
    const { error: lErr } = await supabase.from('participant_logs').insert(logs);
    if (lErr) throw lErr;
  }
}

export async function updateParticipantInSupabase(
  participantId: string,
  patch: Partial<{
    name: string;
    phone: string | null;
    headcount: number;
    is_veg: boolean;
    food_preference: FoodPreference;
    status: CollectionStatus;
    paid_amount: number;
    payment_method: PaymentMethod | null;
    paid_at: string | null;
    notes: string | null;
    sort_order: number;
  }>,
  logMessage?: string
): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('participants').update(patch).eq('id', participantId);
  if (error) {
    if (
      isMissingColumnError(error, 'food_preference') &&
      patch.food_preference !== 'chicken_only'
    ) {
      const fallbackPatch = { ...patch };
      delete fallbackPatch.food_preference;
      const { error: retryErr } = await supabase
        .from('participants')
        .update(fallbackPatch)
        .eq('id', participantId);
      if (retryErr) throw retryErr;
    } else {
      throw error;
    }
  }
  if (logMessage) {
    const { error: lErr } = await supabase.from('participant_logs').insert({
      participant_id: participantId,
      message: logMessage,
    });
    if (lErr) throw lErr;
  }
}

export async function deleteParticipantInSupabase(participantId: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('participants').delete().eq('id', participantId);
  if (error) throw error;
}

export async function insertExpenseInSupabase(expense: ExpenseItem): Promise<void> {
  if (!supabase) return;
  const payload = {
    id: expense.id,
    edition_id: expense.editionId,
    issue_number: expense.issueNumber,
    title: expense.title,
    category: expense.category,
    mode: expense.mode,
    total_amount: expense.totalAmount,
    unit_cost: expense.unitCost,
    quantity_mode: expense.quantityMode,
    custom_quantity: expense.customQuantity,
    advance_paid: Math.max(0, Number(expense.advancePaid) || 0),
    ...(expense.mealBreakdown ? { meal_breakdown: expense.mealBreakdown } : {}),
    paid_by: expense.paidBy,
    expense_date: expense.expenseDate || null,
    notes: expense.notes || null,
  };
  const { error } = await supabase.from('expenses').insert(payload);
  if (error) {
    if (isMissingColumnError(error, 'meal_breakdown') && !expense.mealBreakdown?.enabled) {
      const { meal_breakdown: _ignored, ...fallback } = payload as typeof payload & {
        meal_breakdown?: MealPlateBreakdown;
      };
      const { error: retryErr } = await supabase.from('expenses').insert(fallback);
      if (retryErr) throw retryErr;
    } else {
      throw error;
    }
  }
}

export async function updateExpenseInSupabase(
  expenseId: string,
  patch: Partial<{
    total_amount: number;
    unit_cost: number;
    mode: ExpenseMode;
    quantity_mode: 'auto_active' | 'custom';
    custom_quantity: number | null;
    advance_paid: number;
    meal_breakdown: MealPlateBreakdown | null;
    paid_by: string;
    notes: string | null;
  }>
): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('expenses').update(patch).eq('id', expenseId);
  if (error) {
    if (
      isMissingColumnError(error, 'meal_breakdown') &&
      !patch.meal_breakdown?.enabled
    ) {
      const { meal_breakdown: _ignored, ...fallback } = patch;
      const { error: retryErr } = await supabase
        .from('expenses')
        .update(fallback)
        .eq('id', expenseId);
      if (retryErr) throw retryErr;
    } else {
      throw error;
    }
  }
}

export async function deleteExpenseInSupabase(expenseId: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('expenses').delete().eq('id', expenseId);
  if (error) throw error;
}
