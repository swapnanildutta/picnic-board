import { describe, expect, it } from 'vitest';
import {
  buildMigratedParticipants,
  compareAlphabetical,
  computeEditionMetrics,
  formatFinalPaidListText,
  formatINR,
  formatSignedINR,
  nextFoodPreference,
  resolveFoodPreference,
} from '../utils/calculations';
import { createSeedEditions } from '../utils/seedData';

describe('Picnic Board calculations', () => {
  it('formats INR amounts with Indian digit grouping', () => {
    expect(formatINR(1500)).toBe('₹1,500');
    expect(formatINR(125000)).toBe('₹1,25,000');
    expect(formatSignedINR(1100)).toBe('+₹1,100');
    expect(formatSignedINR(-500)).toBe('-₹500');
  });

  it('computes dual-mode expenses, carry-forward pool, and active headcount', () => {
    const editions = createSeedEditions();
    const ed2026 = editions[0];
    const metrics = computeEditionMetrics(ed2026);

    // Paid: Aarav(1) + Priya(1) + Rohan(2) + Sneha(1) + Vikram(1) = 6
    // Confirmed (Due to Pay): Ananya(1) + Karthik(1) + Meera(1) = 3 => Active = 9
    expect(metrics.paidHeadcount).toBe(6);
    expect(metrics.confirmedDueHeadcount).toBe(3);
    expect(metrics.confirmedAndPaidHeadcount).toBe(9);
    expect(metrics.activeHeadcount).toBe(9);

    // Collected: 1500+1500+3000+1500+1500+500 = 9500
    expect(metrics.collected).toBe(9500);
    expect(metrics.carryForward).toBe(1100);
    expect(metrics.totalPool).toBe(10600);

    // Aggregated: 6500 + 3000 + 1400 = 10900
    expect(metrics.aggregatedTotal).toBe(10900);
    // Per-person: (180 * 9) + (450 * 9) + (200 * 6) = 1620 + 4050 + 1200 = 6870
    expect(metrics.perPersonTotal).toBe(6870);
    expect(metrics.totalSpent).toBe(17770);

    // Advance paid: 2000 + 1000 + 1400 + 600 = 5000
    expect(metrics.totalAdvancePaid).toBe(5000);
    expect(metrics.totalBalanceDue).toBe(12770);
    expect(metrics.cashInHandNow).toBe(5600);
  });

  it('avoids NaN when active headcount is zero', () => {
    const ed = createSeedEditions()[0];
    ed.participants = ed.participants.map((p) => ({ ...p, status: 'informed', paidAmount: 0 }));
    const metrics = computeEditionMetrics(ed);
    expect(metrics.activeHeadcount).toBe(0);
    expect(metrics.costPerHead).toBe(0);
    expect(Number.isNaN(metrics.costPerHead)).toBe(false);
  });

  it('migrates all selected members to next year sheet reset to Informed and ₹0 paid', () => {
    const ed2026 = createSeedEditions()[0];
    const migrated = buildMigratedParticipants(ed2026.participants, 'ed-2027', 'PIC27', 2026);

    expect(migrated).toHaveLength(ed2026.participants.length);
    expect(migrated[0].key).toBe('PIC27-1');
    expect(migrated.every((p) => p.status === 'informed')).toBe(true);
    expect(migrated.every((p) => p.paidAmount === 0)).toBe(true);
  });

  it('formats final paid list with only Paid members and Veg / Chicken Only tags', () => {
    const ed2026 = createSeedEditions()[0];
    ed2026.participants[0].foodPreference = 'chicken_only';
    const txt = formatFinalPaidListText(ed2026, { showSeats: true, showPhone: false });
    expect(txt).toContain('Annual Picnic 2026 — Final Paid List (6 seats)');
    expect(txt).toContain('1. Aarav Sharma [Chicken Only]');
    expect(txt).toContain('2. Priya Nair [Veg]');
    expect(txt).toContain('3. Rohan & Family (2 seats)');
    expect(txt).not.toContain('Ananya Verma');
    expect(txt).not.toContain('Ishita Bose');
  });

  it('cycles food preference through non_veg -> chicken_only -> veg -> non_veg', () => {
    expect(resolveFoodPreference({ isVeg: true })).toBe('veg');
    expect(resolveFoodPreference({ isVeg: false })).toBe('non_veg');
    expect(resolveFoodPreference({ foodPreference: 'chicken_only', isVeg: false })).toBe(
      'chicken_only'
    );
    expect(nextFoodPreference('non_veg')).toBe('chicken_only');
    expect(nextFoodPreference('chicken_only')).toBe('veg');
    expect(nextFoodPreference('veg')).toBe('non_veg');
  });

  it('sorts names alphabetically ignoring case', () => {
    const sorted = ['vikram', 'Aarav', 'priya'].sort(compareAlphabetical);
    expect(sorted).toEqual(['Aarav', 'priya', 'vikram']);

    const ed2026 = createSeedEditions()[0];
    ed2026.participants = [...ed2026.participants].reverse();
    const txt = formatFinalPaidListText(ed2026, { showSeats: true, showPhone: false });
    expect(txt.indexOf('Aarav Sharma')).toBeLessThan(txt.indexOf('Priya Nair'));
    expect(txt.indexOf('Priya Nair')).toBeLessThan(txt.indexOf('Rohan & Family'));
  });

  it('computes catering meal denominations for Non-Veg (590), Chicken Only (490), and Veg (390)', () => {
    const ed2026 = createSeedEditions()[0];
    // Mark Aarav (1 seat, paid) as chicken_only; Priya (1 seat, paid) is already veg;
    // remaining active seats = 9 - 2 = 7 non_veg.
    ed2026.participants[0].foodPreference = 'chicken_only';
    // Replace Buffet Lunch Plate with legacy ₹590 Catering expense
    ed2026.expenses = [
      {
        id: 'catering-1',
        editionId: ed2026.id,
        issueNumber: 1,
        key: 'EXP-1',
        title: 'Catering Lunch & Dinner',
        category: 'Food & Drinks',
        mode: 'per_person',
        totalAmount: 0,
        unitCost: 590,
        quantityMode: 'auto_active',
        customQuantity: 0,
        advancePaid: 2000,
        paidBy: 'Common Pool',
      },
    ];

    const metrics = computeEditionMetrics(ed2026);
    expect(metrics.activeMealBreakdown).toEqual({
      non_veg: 7,
      chicken_only: 1,
      veg: 1,
      total: 9,
    });
    // Expected total: 7*590 + 1*490 + 1*390 = 4130 + 490 + 390 = 5010
    const catering = metrics.resolvedExpenses[0];
    expect(catering.computedTotal).toBe(5010);
    expect(catering.balanceDue).toBe(3010);
    expect(catering.resolvedMealBreakdown?.lines).toEqual([
      { preference: 'non_veg', label: 'Non-Veg', count: 7, rate: 590, subtotal: 4130 },
      {
        preference: 'chicken_only',
        label: 'Chicken Only',
        count: 1,
        rate: 490,
        subtotal: 490,
      },
      { preference: 'veg', label: 'Veg', count: 1, rate: 390, subtotal: 390 },
    ]);
  });
});
