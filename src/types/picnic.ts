export type CollectionStatus =
  | 'informed'
  | 'tentative'
  | 'confirmed'
  | 'paid'
  | 'cancelled';

export type PaymentMethod = 'UPI' | 'Cash' | 'Bank Transfer' | 'Card' | 'Other';

export type ExpenseMode = 'aggregated' | 'per_person';

export type ExpenseCategory =
  | 'Transport'
  | 'Venue'
  | 'Food & Drinks'
  | 'Activities'
  | 'Supplies'
  | 'Misc';

export type HeadcountBasis = 'confirmed_and_paid' | 'paid_only';

export type FoodPreference = 'non_veg' | 'chicken_only' | 'veg';

export type ActiveTab = 'board' | 'list' | 'expenditure' | 'summary' | 'settings';

export interface StatusLogEntry {
  id: string;
  message: string;
  createdAt: string;
}

export interface Participant {
  id: string;
  editionId: string;
  issueNumber: number;
  key: string; // e.g. PIC26-1
  name: string;
  phone?: string;
  headcount: number;
  isVeg?: boolean;
  foodPreference?: FoodPreference;
  status: CollectionStatus;
  paidAmount: number;
  paymentMethod?: PaymentMethod | '';
  paidAt?: string;
  notes?: string;
  sortOrder: number;
  logs: StatusLogEntry[];
}

export interface MealPlateBreakdown {
  enabled: boolean;
  rates: Record<FoodPreference, number>;
  customCounts?: Record<FoodPreference, number>;
}

export interface ExpenseItem {
  id: string;
  editionId: string;
  issueNumber: number;
  key: string; // e.g. EXP-1
  title: string;
  category: ExpenseCategory;
  mode: ExpenseMode;
  totalAmount: number; // Used when mode === 'aggregated'
  unitCost: number; // Used when mode === 'per_person'
  quantityMode: 'auto_active' | 'custom';
  customQuantity: number;
  advancePaid?: number;
  mealBreakdown?: MealPlateBreakdown;
  paidBy: string;
  expenseDate?: string;
  notes?: string;
}

export interface PicnicEdition {
  id: string;
  year: number;
  title: string;
  keyPrefix: string; // e.g. PIC26
  venue?: string;
  eventDate?: string;
  perHeadFee: number; // Uniform fee in INR (no pricing tiers)
  carryForwardAmount: number; // Opening balance carried forward from previous years
  carryForwardNote?: string;
  headcountBasis: HeadcountBasis;
  archived: boolean;
  isPublicReadonly?: boolean;
  createdAt: string;
  participants: Participant[];
  expenses: ExpenseItem[];
}

export interface StatusMeta {
  id: CollectionStatus;
  label: string;
  badgeClass: string;
  dotClass: string;
}

export const STATUS_FLOW: StatusMeta[] = [
  {
    id: 'informed',
    label: 'Informed',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    dotClass: 'bg-slate-500',
  },
  {
    id: 'tentative',
    label: 'Tentative',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
    dotClass: 'bg-amber-500',
  },
  {
    id: 'confirmed',
    label: 'Confirmed',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-300',
    dotClass: 'bg-blue-600',
  },
  {
    id: 'paid',
    label: 'Paid',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-300',
    dotClass: 'bg-emerald-600',
  },
  {
    id: 'cancelled',
    label: 'Cancelled',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-300',
    dotClass: 'bg-rose-600',
  },
];

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Food & Drinks',
  'Transport',
  'Venue',
  'Activities',
  'Supplies',
  'Misc',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'UPI',
  'Cash',
  'Bank Transfer',
  'Card',
  'Other',
];
