import type { ExpenseItem, FoodPreference, Participant, PicnicEdition } from '../types/picnic';

export const FOOD_PREFERENCE_LABELS: Record<FoodPreference, string> = {
  non_veg: 'Non-Veg',
  chicken_only: 'Chicken Only',
  veg: 'Veg',
};

export const FOOD_PREFERENCE_ORDER: FoodPreference[] = [
  'non_veg',
  'chicken_only',
  'veg',
];

export function resolveFoodPreference(
  p: Pick<Participant, 'foodPreference' | 'isVeg'>
): FoodPreference {
  if (
    p.foodPreference === 'non_veg' ||
    p.foodPreference === 'chicken_only' ||
    p.foodPreference === 'veg'
  ) {
    return p.foodPreference;
  }
  return p.isVeg ? 'veg' : 'non_veg';
}

export function nextFoodPreference(current: FoodPreference): FoodPreference {
  const idx = FOOD_PREFERENCE_ORDER.indexOf(current);
  return FOOD_PREFERENCE_ORDER[(idx + 1) % FOOD_PREFERENCE_ORDER.length];
}

/** Case-insensitive alphabetical comparator (with numeric awareness). */
export function compareAlphabetical(a: string, b: string): number {
  return a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true });
}

export type ExpensePaymentStatus = 'paid' | 'advance' | 'unpaid';

export interface ResolvedExpense extends ExpenseItem {
  computedTotal: number;
  computedQuantity: number;
  perHeadShare: number;
  advancePaid: number;
  balanceDue: number;
  paymentStatus: ExpensePaymentStatus;
}

export interface EditionMetrics {
  activeHeadcount: number;
  confirmedDueHeadcount: number;
  confirmedAndPaidHeadcount: number;
  paidHeadcount: number;
  paidEntriesCount: number;
  carryForward: number;
  collected: number;
  totalPool: number;
  projectedCollection: number;
  projectedPool: number;
  aggregatedTotal: number;
  perPersonTotal: number;
  totalSpent: number;
  totalAdvancePaid: number;
  totalBalanceDue: number;
  cashInHandNow: number;
  costPerHead: number;
  netBalance: number;
  projectedBalance: number;
  resolvedExpenses: ResolvedExpense[];
}

/** Formats an integer or decimal rupee value in Indian Numbering System (en-IN). */
export function formatINR(amount: number): string {
  const val = Math.round(Number(amount) || 0);
  const sign = val < 0 ? '-' : '';
  return `${sign}₹${Math.abs(val).toLocaleString('en-IN')}`;
}

/** Formats a signed rupee delta (+₹1,100 / -₹500 / ₹0). */
export function formatSignedINR(amount: number): string {
  const val = Math.round(Number(amount) || 0);
  const sign = val > 0 ? '+' : val < 0 ? '-' : '';
  return `${sign}₹${Math.abs(val).toLocaleString('en-IN')}`;
}

/** Computes active headcount based on the edition's configured headcount basis. */
export function getActiveHeadcount(edition: PicnicEdition): number {
  return edition.participants
    .filter((p) =>
      edition.headcountBasis === 'paid_only'
        ? p.status === 'paid'
        : p.status === 'confirmed' || p.status === 'paid'
    )
    .reduce((sum, p) => sum + Math.max(1, p.headcount || 1), 0);
}

/** Computes all financial and headcount metrics for an annual picnic edition. */
export function computeEditionMetrics(edition: PicnicEdition): EditionMetrics {
  const activeHeadcount = getActiveHeadcount(edition);

  const paidParticipants = edition.participants.filter((p) => p.status === 'paid');
  const paidEntriesCount = paidParticipants.length;
  const paidHeadcount = paidParticipants.reduce(
    (sum, p) => sum + Math.max(1, p.headcount || 1),
    0
  );

  const confirmedDueHeadcount = edition.participants
    .filter((p) => p.status === 'confirmed')
    .reduce((sum, p) => sum + Math.max(1, p.headcount || 1), 0);

  const confirmedAndPaidHeadcount = confirmedDueHeadcount + paidHeadcount;

  const carryForward = Number(edition.carryForwardAmount) || 0;

  const collected = edition.participants
    .filter((p) => p.status !== 'cancelled')
    .reduce((sum, p) => sum + Math.max(0, Number(p.paidAmount) || 0), 0);

  const totalPool = collected + carryForward;

  const projectedCollection = edition.participants
    .filter((p) => p.status === 'confirmed' || p.status === 'paid')
    .reduce(
      (sum, p) =>
        sum + Math.max(1, p.headcount || 1) * Math.max(0, Number(edition.perHeadFee) || 0),
      0
    );

  const projectedPool = projectedCollection + carryForward;

  let aggregatedTotal = 0;
  let perPersonTotal = 0;
  let totalAdvancePaid = 0;
  let totalBalanceDue = 0;

  const resolvedExpenses: ResolvedExpense[] = edition.expenses.map((exp) => {
    let computedTotal = 0;
    let computedQuantity = activeHeadcount;
    let perHeadShare = 0;

    if (exp.mode === 'aggregated') {
      computedTotal = Math.max(0, Number(exp.totalAmount) || 0);
      aggregatedTotal += computedTotal;
      perHeadShare = activeHeadcount > 0 ? computedTotal / activeHeadcount : 0;
    } else {
      const unit = Math.max(0, Number(exp.unitCost) || 0);
      computedQuantity =
        exp.quantityMode === 'custom'
          ? Math.max(0, Number(exp.customQuantity) || 0)
          : activeHeadcount;
      computedTotal = unit * computedQuantity;
      perPersonTotal += computedTotal;
      perHeadShare = unit;
    }

    const advancePaid = Math.max(0, Number(exp.advancePaid) || 0);
    const balanceDue = Math.max(0, computedTotal - advancePaid);
    const paymentStatus: ExpensePaymentStatus =
      computedTotal > 0 && advancePaid >= computedTotal
        ? 'paid'
        : advancePaid > 0
          ? 'advance'
          : 'unpaid';

    totalAdvancePaid += advancePaid;
    totalBalanceDue += balanceDue;

    return {
      ...exp,
      computedTotal,
      computedQuantity,
      perHeadShare,
      advancePaid,
      balanceDue,
      paymentStatus,
    };
  });

  const totalSpent = aggregatedTotal + perPersonTotal;
  const cashInHandNow = totalPool - totalAdvancePaid;
  const costPerHead = activeHeadcount > 0 ? totalSpent / activeHeadcount : 0;
  const netBalance = totalPool - totalSpent;
  const projectedBalance = projectedPool - totalSpent;

  return {
    activeHeadcount,
    confirmedDueHeadcount,
    confirmedAndPaidHeadcount,
    paidHeadcount,
    paidEntriesCount,
    carryForward,
    collected,
    totalPool,
    projectedCollection,
    projectedPool,
    aggregatedTotal,
    perPersonTotal,
    totalSpent,
    totalAdvancePaid,
    totalBalanceDue,
    cashInHandNow,
    costPerHead,
    netBalance,
    projectedBalance,
    resolvedExpenses,
  };
}

/** Builds migrated participant records for a new annual edition, resetting status & payment. */
export function buildMigratedParticipants(
  sourceParticipants: Participant[],
  newEditionId: string,
  newKeyPrefix: string,
  sourceYear: number,
  selectedIds?: Set<string>
): Participant[] {
  const filtered = selectedIds
    ? sourceParticipants.filter((p) => selectedIds.has(p.id))
    : sourceParticipants;

  return filtered.map((p, index) => {
    const issueNumber = index + 1;
    const foodPreference = resolveFoodPreference(p);
    return {
      id: crypto.randomUUID(),
      editionId: newEditionId,
      issueNumber,
      key: `${newKeyPrefix}-${issueNumber}`,
      name: p.name,
      phone: p.phone || '',
      headcount: Math.max(1, p.headcount || 1),
      isVeg: foodPreference === 'veg',
      foodPreference,
      status: 'informed',
      paidAmount: 0,
      paymentMethod: '',
      notes: '',
      sortOrder: issueNumber,
      logs: [
        {
          id: crypto.randomUUID(),
          message: `Migrated automatically from ${sourceYear} as Informed`,
          createdAt: new Date().toISOString(),
        },
      ],
    };
  });
}

/** Formats the Final Paid List into plain text for WhatsApp / gate check-in sharing. */
export function formatFinalPaidListText(
  edition: PicnicEdition,
  options: { showSeats: boolean; showPhone: boolean }
): string {
  const paid = edition.participants
    .filter((p) => p.status === 'paid')
    .sort((a, b) => compareAlphabetical(a.name, b.name));
  const totalSeats = paid.reduce((sum, p) => sum + Math.max(1, p.headcount || 1), 0);
  const lines = paid.map((p, idx) => {
    const pref = resolveFoodPreference(p);
    let line = `${idx + 1}. ${p.name}`;
    if (pref === 'veg') {
      line += ' [Veg]';
    } else if (pref === 'chicken_only') {
      line += ' [Chicken Only]';
    }
    if (options.showSeats && p.headcount > 1) {
      line += ` (${p.headcount} seats)`;
    }
    if (options.showPhone && p.phone) {
      line += ` - ${p.phone}`;
    }
    return line;
  });
  return `${edition.title} — Final Paid List (${totalSeats} seats)\n${lines.join('\n')}`;
}
