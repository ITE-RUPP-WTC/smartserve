// lib/smartMatch.ts
// SmartMatch — rule-based service recommendation engine.
// Transparent scoring: service relevance 40%, location 20%,
// budget 15%, rating 15%, availability 10%.

export type SmartMatchInput = {
  description: string;
  location: string;
  budgetMin: number;
  budgetMax: number;
  date: string;
  time: string;
  locationPreference: "any" | "provider" | "customer" | "online";
};

export type SmartMatchService = {
  id: string;
  providerId: string;
  name: string;
  description: string;
  category: string;
  priceMin: number;
  priceMax: number;
  locationType: string;
  keywords: string[];
  isActive: boolean;
};

export type SmartMatchProvider = {
  id: string;
  businessName: string;
  description: string;
  category: string;
  location: string;
  verificationStatus: string;
  rating: number;
  totalReviews: number;
  completedJobs: number;
};

export type ServiceMatch = {
  service: SmartMatchService;
  provider: SmartMatchProvider;
  score: number; // 0-100 relevance
  matchedKeywords: string[];
};

export type ProviderMatch = {
  provider: SmartMatchProvider;
  topService: ServiceMatch;
  services: ServiceMatch[];
  score: number; // 0-100 overall match
  explanation: string;
  breakdown: {
    serviceRelevance: number;
    location: number;
    budget: number;
    rating: number;
    availability: number;
  };
};

export type SmartMatchResult = {
  input: SmartMatchInput;
  services: ServiceMatch[];
  providers: ProviderMatch[];
  fallback: boolean;
};

// ---------- Text normalization ----------

const STOP_WORDS = new Set([
  "a", "an", "the", "my", "is", "very", "and", "sometimes", "it", "its",
  "i", "me", "need", "help", "with", "please", "there", "has", "have",
  "am", "are", "to", "of", "in", "on", "for", "at", "or", "but", "by",
  "be", "was", "were", "this", "that", "want", "would", "can", "do", "does",
]);

// Tiny naive stemmer — makes "shuts" match "shut", "cleaning" match "cleaned"
function normalizeWord(word: string): string {
  const w = word.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (w.length > 4 && w.endsWith("ing")) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith("ies")) return w.slice(0, -3) + "y";
  if (w.length > 4 && w.endsWith("ed")) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("es")) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s")) return w.slice(0, -1);
  return w;
}

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .split(/\s+/)
      .map(normalizeWord)
      .filter((w) => w.length > 1 && !STOP_WORDS.has(w))
  );
}

// ---------- Scoring helpers ----------

function scoreService(
  service: SmartMatchService,
  descTokens: Set<string>
): { score: number; matchedKeywords: string[] } {
  const matched: string[] = [];
  let points = 0;

  for (const keyword of service.keywords ?? []) {
    const words = keyword
      .toLowerCase()
      .split(/\s+/)
      .map(normalizeWord)
      .filter(Boolean);
    if (words.length === 0) continue;

    // A keyword matches when ALL its words appear in the description
    if (words.every((w) => descTokens.has(w))) {
      matched.push(keyword);
      points += words.length >= 3 ? 60 : words.length === 2 ? 40 : 20;
    }
  }

  return { score: Math.min(100, points), matchedKeywords: matched };
}

function scoreBudget(
  service: SmartMatchService,
  input: SmartMatchInput
): number {
  const { budgetMin, budgetMax } = input;
  const { priceMin, priceMax } = service;

  if (priceMax <= budgetMax) return 100; // most they'd charge fits your budget
  const overlapStart = Math.max(priceMin, budgetMin);
  const overlapEnd = Math.min(priceMax, budgetMax);
  if (overlapEnd > overlapStart) return 70; // partially fits
  return 25; // entirely above your budget
}

function scoreLocation(
  provider: SmartMatchProvider,
  service: SmartMatchService,
  input: SmartMatchInput
): number {
  if (provider.location === input.location) return 100;
  if (service.locationType === "online") return 85;
  return 40;
}

function scoreRating(provider: SmartMatchProvider): number {
  if (!provider.totalReviews || provider.rating <= 0) return 50;
  return Math.round((provider.rating / 5) * 100);
}

function scoreAvailability(provider: SmartMatchProvider): number {
  if (provider.verificationStatus === "verified") return 100;
  if (provider.verificationStatus === "pending") return 65;
  return 40;
}

function buildExplanation(
  top: ServiceMatch,
  provider: SmartMatchProvider,
  input: SmartMatchInput
): string {
  const parts: string[] = [];
  parts.push(`they offer ${top.service.name}`);
  if (top.matchedKeywords.length > 0) {
    parts.push(
      `matching "${top.matchedKeywords.slice(0, 3).join('", "')}"`
    );
  }
  if (provider.location === input.location) {
    parts.push(`they're located in ${provider.location}`);
  } else if (top.service.locationType === "online") {
    parts.push("their service is available online");
  }
  parts.push(
    `their $${top.service.priceMin}–$${top.service.priceMax} price range fits your $${input.budgetMin}–$${input.budgetMax} budget`
  );
  if (provider.rating > 0) {
    parts.push(
      `they have a ${provider.rating.toFixed(1)}★ rating (${provider.totalReviews} reviews)`
    );
  }
  return `Matched because ${parts.join(", ")}.`;
}

// ---------- Main engine ----------

export function runSmartMatch(
  input: SmartMatchInput,
  services: SmartMatchService[],
  providers: SmartMatchProvider[]
): SmartMatchResult {
  const descTokens = tokenize(input.description);
  const providerMap = new Map(providers.map((p) => [p.id, p]));

  // 1. Score every active service (respecting location preference)
  const serviceMatches: ServiceMatch[] = [];
  for (const service of services) {
    if (service.isActive === false) continue;
    if (
      input.locationPreference !== "any" &&
      service.locationType !== input.locationPreference
    )
      continue;

    const provider = providerMap.get(service.providerId);
    if (!provider) continue;

    const { score, matchedKeywords } = scoreService(service, descTokens);
    if (score <= 0) continue;

    serviceMatches.push({ service, provider, score, matchedKeywords });
  }

  // Top 6 services, tie-break by cheapest first
  serviceMatches.sort(
    (a, b) => b.score - a.score || a.service.priceMin - b.service.priceMin
  );
  const topServices = serviceMatches.slice(0, 6);

  // 2. Group matches by provider, compute weighted overall score
  const byProvider = new Map<string, ServiceMatch[]>();
  for (const m of serviceMatches) {
    const list = byProvider.get(m.service.providerId) ?? [];
    list.push(m);
    byProvider.set(m.service.providerId, list);
  }

  const providerMatches: ProviderMatch[] = [];
  byProvider.forEach((list) => {
    list.sort((a, b) => b.score - a.score);
    const top = list[0];
    const provider = top.provider;

    const serviceRelevance = top.score;
    const location = scoreLocation(provider, top.service, input);
    const budget = scoreBudget(top.service, input);
    const rating = scoreRating(provider);
    const availability = scoreAvailability(provider);

    // Cap at 95 — it's a recommendation score, not a promise
    const overall = Math.min(
      95,
      Math.round(
        serviceRelevance * 0.4 +
          location * 0.2 +
          budget * 0.15 +
          rating * 0.15 +
          availability * 0.1
      )
    );

    providerMatches.push({
      provider,
      topService: top,
      services: list.slice(0, 3),
      score: overall,
      explanation: buildExplanation(top, provider, input),
      breakdown: { serviceRelevance, location, budget, rating, availability },
    });
  });

  providerMatches.sort((a, b) => b.score - a.score);

  return {
    input,
    services: topServices,
    providers: providerMatches.slice(0, 5),
    fallback: false,
  };
}

// ---------- Fallback (no keyword match) ----------

export function buildFallbackSuggestions(
  input: SmartMatchInput,
  services: SmartMatchService[],
  providers: SmartMatchProvider[]
): SmartMatchResult {
  const active = services.filter((s) => s.isActive !== false);

  const ranked = [...providers]
    .filter(
      (p) =>
        p.verificationStatus !== "rejected" &&
        p.verificationStatus !== "suspended"
    )
    .sort((a, b) => {
      const aLoc = a.location === input.location ? 1 : 0;
      const bLoc = b.location === input.location ? 1 : 0;
      if (aLoc !== bLoc) return bLoc - aLoc;
      return (b.rating ?? 0) - (a.rating ?? 0);
    })
    .slice(0, 4);

  const providerMatches: ProviderMatch[] = [];
  for (const provider of ranked) {
    const own = active.filter((s) => s.providerId === provider.id);
    if (own.length === 0) continue;
    own.sort((a, b) => (a.priceMin ?? 0) - (b.priceMin ?? 0));
    const svc = own[0];

    providerMatches.push({
      provider,
      topService: { service: svc, provider, score: 0, matchedKeywords: [] },
      services: own.slice(0, 3).map((s) => ({
        service: s,
        provider,
        score: 0,
        matchedKeywords: [],
      })),
      score: 0,
      explanation: `A top-rated provider${
        provider.location === input.location ? ` in ${provider.location}` : ""
      } — we couldn't match your exact description, so we're suggesting them based on rating and location.`,
      breakdown: {
        serviceRelevance: 0,
        location: 0,
        budget: 0,
        rating: 0,
        availability: 0,
      },
    });
  }

  return { input, services: [], providers: providerMatches, fallback: true };
}