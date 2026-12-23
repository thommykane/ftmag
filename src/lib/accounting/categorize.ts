export type RuleLike = {
  pattern: string;
  category: string;
  payee: string;
  channel: string;
};

export type Classified = {
  category: string;
  channel: string;
  payee: string;
  isSubscription: boolean;
};

const KNOWN_SUBSCRIPTIONS = [
  "netflix",
  "spotify",
  "hulu",
  "disney+",
  "disney plus",
  "hbo",
  "max.com",
  "apple.com/bill",
  "apple.com bill",
  "itunes",
  "google *youtube",
  "youtube premium",
  "amazon prime",
  "prime video",
  "adobe",
  "microsoft",
  "openai",
  "chatgpt",
  "dropbox",
  "icloud",
  "google storage",
  "google one",
  "paramount",
  "peacock",
  "sling",
  "sirius",
  "audible",
  "kindle",
  "nytimes",
  "new york times",
  "wsj",
  "patreon",
  "onlyfans",
  "planet fitness",
  "equinox",
  "classpass",
  "github",
  "notion",
  "canva",
  "zoom.us",
  "slack",
  "godaddy",
  "squarespace",
  "shopify",
  "quickbooks",
  "intuit",
];

function cleanPayee(raw: string): string {
  return raw
    .replace(/\b(pos|debit|credit|purchase|payment|ach|web|id|ref|trace|card|visa|mc)\b/gi, " ")
    .replace(/[#*]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

export function detectChannel(description: string): string {
  const d = description.toLowerCase();
  if (/\bzelle\b/.test(d)) return "zelle";
  if (/\bcash\s*app\b|\bcashapp\b|\bsquare cash\b/.test(d)) return "cash-app";
  if (/\bpaypal\b|\bpp\*\b/.test(d)) return "paypal";
  if (/\bvenmo\b/.test(d)) return "venmo";
  return "other";
}

export function extractPayee(description: string, channel: string): string {
  const d = description.replace(/\s+/g, " ").trim();
  if (channel === "zelle") {
    const m =
      d.match(/zelle(?:\s+payment)?(?:\s+to|\s+from)?\s+(.+)/i) ||
      d.match(/zelle\s+(.+)/i);
    if (m) return cleanPayee(m[1].replace(/\b(conf|confirmation|id)\b.*$/i, ""));
  }
  if (channel === "cash-app") {
    const m = d.match(/cash\s*app\*?\s*(.+)/i) || d.match(/cashapp\*?\s*(.+)/i);
    if (m) return cleanPayee(m[1]);
  }
  if (channel === "paypal") {
    const m = d.match(/paypal\s*\*?\s*(.+)/i) || d.match(/pp\*\s*(.+)/i);
    if (m) return cleanPayee(m[1]);
  }
  return cleanPayee(d.replace(/^(pos|debit|ach|checkcard|purchase)\s+/i, ""));
}

function matchBuiltin(description: string, amountCents: number, channel: string): Classified | null {
  const d = description.toLowerCase();

  if (amountCents > 0 && /(payroll|direct dep|deposit|stripe|square inc|interest paid|refund)/.test(d)) {
    return { category: "income", channel, payee: extractPayee(description, channel), isSubscription: false };
  }

  if (/\brevolve\b/.test(d)) {
    return { category: "revolve", channel, payee: "Revolve", isSubscription: false };
  }

  if (/(rent|landlord|property mgmt|apartments?\.com|greystar)/.test(d)) {
    return { category: "rent", channel, payee: extractPayee(description, channel), isSubscription: false };
  }

  if (/(electric|gas co|water dept|utility|utilities|pg&e|con ed|duke energy|comcast|xfinity|spectrum|verizon|at&t|t-mobile|tmobile|internet)/.test(d)) {
    return { category: "utilities", channel, payee: extractPayee(description, channel), isSubscription: true };
  }

  if (/(uber\s*eats|ubereats|doordash|grubhub|postmates|seamless|caviar)/.test(d)) {
    return { category: "food-delivery", channel, payee: extractPayee(description, channel), isSubscription: false };
  }

  if (/(kroger|safeway|whole foods|trader joe|aldi|publix|wegmans|h-e-b|heb |costco|walmart grocery|instacart|grocery|supermarket|food lion|giant eagle)/.test(d)) {
    return { category: "groceries", channel, payee: extractPayee(description, channel), isSubscription: false };
  }

  if (/(restaurant|cafe|coffee|starbucks|mcdonald|chipotle|doordash)?/.test(d) && /(tst\*|restaurant|cafe|grill|bistro|kitchen|pizza|sushi|taco|burger|starbucks|dunkin)/.test(d)) {
    return { category: "restaurants", channel, payee: extractPayee(description, channel), isSubscription: false };
  }

  if (KNOWN_SUBSCRIPTIONS.some((k) => d.includes(k))) {
    return { category: "subscriptions", channel, payee: extractPayee(description, channel), isSubscription: true };
  }

  if (/(uber(?!\s*eats)|lyft|shell|chevron|exxon|bp |parking|metro|transit)/.test(d)) {
    return { category: "transport", channel, payee: extractPayee(description, channel), isSubscription: false };
  }

  if (/(delta|united|american air|southwest|marriott|hilton|airbnb|expedia|booking\.com)/.test(d)) {
    return { category: "travel", channel, payee: extractPayee(description, channel), isSubscription: false };
  }

  if (/(cvs|walgreens|pharmacy|hospital|dental|clinic)/.test(d)) {
    return { category: "health", channel, payee: extractPayee(description, channel), isSubscription: false };
  }

  if (/(irs|franchise tax|office depot|staples|usps|fedex|ups store|quickbooks|gusto|adp)/.test(d)) {
    return { category: "company", channel, payee: extractPayee(description, channel), isSubscription: false };
  }

  if (/(overdraft|service fee|atm fee|monthly fee|wire fee)/.test(d)) {
    return { category: "fees", channel, payee: extractPayee(description, channel), isSubscription: false };
  }

  if (/(transfer|xfer|online banking transfer)/.test(d)) {
    return { category: "transfers", channel, payee: extractPayee(description, channel), isSubscription: false };
  }

  if (channel === "zelle") {
    return { category: amountCents > 0 ? "income" : "zelle", channel, payee: extractPayee(description, channel), isSubscription: false };
  }
  if (channel === "cash-app") {
    return { category: amountCents > 0 ? "income" : "cash-app", channel, payee: extractPayee(description, channel), isSubscription: false };
  }
  if (channel === "paypal") {
    return { category: amountCents > 0 ? "income" : "paypal", channel, payee: extractPayee(description, channel), isSubscription: false };
  }

  if (amountCents > 0) {
    return { category: "income", channel, payee: extractPayee(description, channel), isSubscription: false };
  }

  return null;
}

export function classifyTransaction(
  description: string,
  amountCents: number,
  rules: RuleLike[],
): Classified {
  const channel = detectChannel(description);
  const hay = description.toLowerCase();

  for (const rule of rules) {
    const p = rule.pattern.trim().toLowerCase();
    if (!p) continue;
    if (hay.includes(p)) {
      return {
        category: rule.category,
        channel: rule.channel || channel,
        payee: rule.payee || extractPayee(description, rule.channel || channel),
        isSubscription: rule.category === "subscriptions",
      };
    }
  }

  const builtin = matchBuiltin(description, amountCents, channel);
  if (builtin) return builtin;

  return {
    category: "uncategorized",
    channel,
    payee: extractPayee(description, channel),
    isSubscription: false,
  };
}

export function fingerprintOf(postedAt: Date, amountCents: number, description: string): string {
  const day = postedAt.toISOString().slice(0, 10);
  const desc = description.toLowerCase().replace(/\s+/g, " ").trim();
  return `${day}|${amountCents}|${desc}`;
}
