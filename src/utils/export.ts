import type { PicnicEdition } from '../types/picnic';
import { compareAlphabetical, computeEditionMetrics, resolveFoodPreference } from './calculations';

function escapeCSV(val: string | number | undefined | null): string {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportParticipantsCSV(edition: PicnicEdition) {
  const header = [
    'Key',
    'Name',
    'Phone',
    'Seats',
    'Food Preference',
    'Status',
    'Expected (INR)',
    'Paid (INR)',
    'Payment Method',
    'Notes',
  ];
  const rows = [...edition.participants]
    .sort((a, b) => compareAlphabetical(a.name, b.name))
    .map((p) => {
    const expected = p.status === 'cancelled' ? 0 : p.headcount * edition.perHeadFee;
    const pref = resolveFoodPreference(p);
    const prefLabel =
      pref === 'veg'
        ? 'Veg'
        : pref === 'chicken_only'
          ? 'Non-Veg (Chicken Only)'
          : 'Non-Veg';
    return [
      p.key,
      p.name,
      p.phone || '',
      p.headcount,
      prefLabel,
      p.status,
      expected,
      p.paidAmount,
      p.paymentMethod || '',
      p.notes || '',
    ]
      .map(escapeCSV)
      .join(',');
  });
  const csv = [header.join(','), ...rows].join('\n');
  triggerDownload(csv, `${edition.keyPrefix.toLowerCase()}-collection.csv`, 'text/csv;charset=utf-8;');
}

export function exportExpensesCSV(edition: PicnicEdition) {
  const metrics = computeEditionMetrics(edition);
  const header = [
    'Key',
    'Title',
    'Mode',
    'Category',
    'Unit Cost (INR)',
    'Quantity',
    'Per-Head Share (INR)',
    'Line Total (INR)',
    'Advance Paid (INR)',
    'Balance Due (INR)',
    'Paid By',
    'Notes',
  ];
  const rows = [...metrics.resolvedExpenses]
    .sort((a, b) => compareAlphabetical(a.title, b.title))
    .map((e) => {
      const mealSummary = e.resolvedMealBreakdown
        ? e.resolvedMealBreakdown.lines
            .map((l) => `${l.label}: ${l.count}×₹${l.rate}=₹${Math.round(l.subtotal)}`)
            .join(' | ')
        : '';
      const combinedNotes = [mealSummary, e.notes || ''].filter(Boolean).join(' — ');
      return [
        e.key,
        e.title,
        e.resolvedMealBreakdown ? 'meal_plates' : e.mode,
        e.category,
        e.resolvedMealBreakdown
          ? Math.round(e.perHeadShare)
          : e.mode === 'per_person'
            ? e.unitCost
            : '',
        e.resolvedMealBreakdown || e.mode === 'per_person' ? e.computedQuantity : '',
        Math.round(e.perHeadShare),
        Math.round(e.computedTotal),
        Math.round(e.advancePaid),
        Math.round(e.balanceDue),
        e.paidBy,
        combinedNotes,
      ]
        .map(escapeCSV)
        .join(',');
    });
  const summaryRows = [
    '',
    `Carry Forward,${edition.carryForwardAmount}`,
    `Collected,${metrics.collected}`,
    `Total Available Pool,${metrics.totalPool}`,
    `Total Planned Expenditure,${metrics.totalSpent}`,
    `Advance Paid So Far,${metrics.totalAdvancePaid}`,
    `Balance Due to Vendors,${metrics.totalBalanceDue}`,
    `Cash in Hand Now,${metrics.cashInHandNow}`,
    `Projected Net Balance,${metrics.netBalance}`,
  ];
  const csv = [header.join(','), ...rows, ...summaryRows].join('\n');
  triggerDownload(csv, `${edition.keyPrefix.toLowerCase()}-expenditure.csv`, 'text/csv;charset=utf-8;');
}

export function exportEditionJSON(editions: PicnicEdition[]) {
  const payload = JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), editions }, null, 2);
  triggerDownload(payload, `picnic-board-backup-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
}
