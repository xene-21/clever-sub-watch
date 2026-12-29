import { normalizeMerchant, stripGatewayPrefix } from './merchantFallback';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

const CYCLE_DAYS: Record<string, number> = {
  weekly: 7,
  monthly: 30,
  quarterly: 91,
  yearly: 365,
};

/**
 * Umbrella merchants / payment gateways whose bank descriptors often hide the
 * actual underlying service (which appears clearly in emailed receipts).
 */
const UMBRELLA_OR_GATEWAY_NAMES = new Set([
  'apple',
  'apple bill',
  'apple com',
  'apple com bill',
  'itunes',
  'google',
  'google play',
  'google pay',
  'g co helppay',
  'paypal',
  'stripe',
  'paystack',
  'flutterwave',
  'flw',
  'square',
  'sq',
  'razorpay',
  'shopify',
  'paddle',
  'fastspring',
  'lemonsqueezy',
]);

const GENERIC_TOKENS = new Set([
  'com', 'net', 'org', 'bill', 'billing', 'pay', 'payment', 'inc', 'llc', 'ltd',
  'subscription', 'plan', 'app', 'plus', 'pro', 'service', 'services',
]);

export interface ExistingSubscriptionCandidate {
  id: string;
  name: string;
  price: number;
  billingCycle: string;
  category: string | null;
  status: string;
  detectionSource: string;
  lastBillingDate: Date | null;
  startDate: Date;
  connectionId: string | null;
  monoConnectionId: string | null;
}

export interface IncomingSubscriptionSignal {
  name: string;
  rawName?: string;
  price: number;
  billingCycle: string;
  category: string;
  chargeDate: Date;
  source: string;
}

export interface CrossSourceMatchResult {
  existing: ExistingSubscriptionCandidate;
  preferIncomingName: boolean;
  matchReason: 'name' | 'cross_source';
}

export function isUmbrellaOrGatewayMerchant(name: string): boolean {
  const norm = normalizeMerchant(name);
  if (!norm) return false;
  if (UMBRELLA_OR_GATEWAY_NAMES.has(norm)) return true;

  // Catch descriptors like "APPLE.COM/BILL", "PAYSTACK *...", "GOOGLE *..."
  const stripped = stripGatewayPrefix(name).toLowerCase().trim();
  const compact = norm.replace(/\s+/g, ' ').trim();
  if (
    /^apple(\.com)?(\s+bill|\s+com)?$/.test(compact) ||
    /^google(\s+play|\s+pay)?$/.test(compact) ||
    /^(paystack|flutterwave|flw|paypal|stripe|paddle|razorpay)\b/.test(stripped) &&
      normalizeMerchant(stripped.replace(/^(paystack|flutterwave|flw|paypal|stripe|paddle|razorpay)\s*[*:\/-]?\s*/i, '')) === ''
  ) {
    return true;
  }

  return false;
}

function getBrandTokens(name: string): string[] {
  return normalizeMerchant(name)
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !GENERIC_TOKENS.has(t));
}

function shareMeaningfulBrandToken(a: string, b: string): boolean {
  const tokensA = getBrandTokens(a);
  const tokensB = new Set(getBrandTokens(b));
  return tokensA.some((t) => tokensB.has(t));
}

export function pricesMatchWithinTolerance(a: number, b: number): boolean {
  if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) return false;
  const maxVal = Math.max(a, b);
  return Math.abs(a - b) <= maxVal * 0.05 + 0.5;
}

export function datesMatchWithinCycleWindow(
  anchorA: Date | string | null | undefined,
  anchorB: Date | string | null | undefined,
  billingCycle: string,
  toleranceDays = 3
): boolean {
  if (!anchorA || !anchorB) return false;
  const dA = anchorA instanceof Date ? anchorA : new Date(anchorA);
  const dB = anchorB instanceof Date ? anchorB : new Date(anchorB);
  if (Number.isNaN(dA.getTime()) || Number.isNaN(dB.getTime())) return false;

  const diffDays = Math.abs(Math.round((dA.getTime() - dB.getTime()) / MS_PER_DAY));
  if (diffDays <= toleranceDays) return true;

  const cycleDays = CYCLE_DAYS[billingCycle] ?? 30;
  const remainder = diffDays % cycleDays;
  return remainder <= toleranceDays || cycleDays - remainder <= toleranceDays;
}

export function findCrossSourceSubscriptionMatch(
  candidates: ExistingSubscriptionCandidate[],
  incoming: IncomingSubscriptionSignal
): CrossSourceMatchResult | null {
  const incomingLower = incoming.name.trim().toLowerCase();
  const incomingRawLower = incoming.rawName?.trim().toLowerCase() ?? '';
  const incomingNorm = normalizeMerchant(incoming.name);

  // 1. Exact or normalized name match first
  for (const existing of candidates) {
    const existingLower = existing.name.trim().toLowerCase();
    const existingNorm = normalizeMerchant(existing.name);
    const exactMatch =
      existingLower === incomingLower ||
      (incomingRawLower !== '' && existingLower === incomingRawLower) ||
      (incomingNorm !== '' && existingNorm === incomingNorm);

    if (exactMatch) {
      const preferIncomingName =
        isUmbrellaOrGatewayMerchant(existing.name) && !isUmbrellaOrGatewayMerchant(incoming.name);
      return { existing, preferIncomingName, matchReason: 'name' };
    }
  }

  // 2. Cross-source amount + date (±3 days) reconciliation for umbrella/gateway descriptors
  const incomingIsUmbrella = isUmbrellaOrGatewayMerchant(incoming.name);
  for (const existing of candidates) {
    if (existing.detectionSource === incoming.source) continue;
    if (existing.billingCycle !== incoming.billingCycle) continue;
    if (!pricesMatchWithinTolerance(existing.price, incoming.price)) continue;

    const anchorDate = existing.lastBillingDate ?? existing.startDate;
    if (!datesMatchWithinCycleWindow(anchorDate, incoming.chargeDate, incoming.billingCycle, 3)) {
      continue;
    }

    const existingIsUmbrella = isUmbrellaOrGatewayMerchant(existing.name);
    const sharedRoot = shareMeaningfulBrandToken(existing.name, incoming.name);

    // Require either an umbrella/gateway name on one side or a shared root token so two
    // completely unrelated services with identical pricing on the same day never merge.
    if (!existingIsUmbrella && !incomingIsUmbrella && !sharedRoot) {
      continue;
    }

    const preferIncomingName =
      (existingIsUmbrella && !incomingIsUmbrella) ||
      (sharedRoot && incoming.name.trim().length > existing.name.trim().length && !incomingIsUmbrella);

    return { existing, preferIncomingName, matchReason: 'cross_source' };
  }

  return null;
}

export function determineSubscriptionConfidenceStatus(opts: {
  chargeCount: number;
  category: string;
  matchedCurated: boolean;
  hasEmailConfirmation?: boolean;
}): 'active' | 'suggested' {
  if (opts.hasEmailConfirmation) return 'active';
  if (opts.matchedCurated || (opts.category && opts.category !== 'Other')) return 'active';
  if (opts.chargeCount >= 3) return 'active';
  return 'suggested';
}
