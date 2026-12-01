export type Person = { id: string; name: string };
export type Item = { id: string; name: string; price: string; sharedBy: string[] };
export type Mode = "equal" | "items";

export type BillState = {
  mode: Mode;
  people: Person[];
  subtotal: string; // used in equal mode
  items: Item[]; // used in items mode
  tax: string; // dollar amount
  tipPercent: string;
};

export type PersonShare = {
  id: string;
  name: string;
  subtotal: number; // cents
  tax: number;
  tip: number;
  total: number;
};

export type SplitResult = {
  subtotal: number; // cents
  tax: number;
  tip: number;
  total: number;
  shares: PersonShare[];
  unassignedCents: number;
};

/** Parse a user-typed dollar string into whole cents. Invalid / negative → 0. */
export function toCents(value: string): number {
  const n = parseFloat(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(n * 100);
}

export function formatMoney(cents: number): string {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

/**
 * Split `total` cents across slots in proportion to `weights`, so the parts
 * always add back up to exactly `total` (largest-remainder rounding).
 */
export function allocate(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (weights.length === 0) return [];
  if (sum <= 0) return weights.map(() => 0);
  const raw = weights.map((w) => (total * w) / sum);
  const parts = raw.map(Math.floor);
  let left = total - parts.reduce((a, b) => a + b, 0);
  const order = raw
    .map((r, i) => ({ i, frac: r - Math.floor(r) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (let k = 0; left > 0; k = (k + 1) % order.length, left--) parts[order[k].i]++;
  return parts;
}

export function computeSplit(state: BillState): SplitResult {
  const people = state.people;
  const ids = people.map((p) => p.id);

  // Per-person food subtotal, in cents.
  let personSubtotals: number[];
  let unassignedCents = 0;

  if (state.mode === "equal") {
    personSubtotals = allocate(toCents(state.subtotal), people.map(() => 1));
  } else {
    personSubtotals = people.map(() => 0);
    for (const item of state.items) {
      const price = toCents(item.price);
      const sharers = item.sharedBy.filter((id) => ids.includes(id));
      if (sharers.length === 0) {
        unassignedCents += price;
        continue;
      }
      const parts = allocate(price, sharers.map(() => 1));
      sharers.forEach((id, k) => {
        personSubtotals[ids.indexOf(id)] += parts[k];
      });
    }
  }

  const subtotal = personSubtotals.reduce((a, b) => a + b, 0);
  const tax = people.length ? toCents(state.tax) : 0;
  const tipPct = parseFloat(state.tipPercent);
  const tip = Number.isFinite(tipPct) && tipPct > 0 ? Math.round((subtotal * tipPct) / 100) : 0;

  // Tax and tip are shared in proportion to what each person ordered.
  // If nobody has a subtotal yet, fall back to an even split.
  const weights = subtotal > 0 ? personSubtotals : people.map(() => 1);
  const taxParts = allocate(tax, weights);
  const tipParts = allocate(tip, weights);

  const shares = people.map((p, i) => ({
    id: p.id,
    name: p.name.trim() || `Person ${i + 1}`,
    subtotal: personSubtotals[i],
    tax: taxParts[i] ?? 0,
    tip: tipParts[i] ?? 0,
    total: personSubtotals[i] + (taxParts[i] ?? 0) + (tipParts[i] ?? 0),
  }));

  return { subtotal, tax, tip, total: subtotal + tax + tip, shares, unassignedCents };
}

/** Where the bill currently being edited is kept in this browser. */
export const BILL_STORAGE_KEY = "bill-splitter-next:v1";

/** A split as stored in the Supabase `splits` table. */
export type SavedSplit = {
  id: string;
  created_at: string;
  title: string;
  mode: Mode;
  total_cents: number;
  bill: BillState;
  shares: PersonShare[];
};
