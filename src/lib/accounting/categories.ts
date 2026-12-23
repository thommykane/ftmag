export type AccountingCategory = {
  slug: string;
  label: string;
  group: "income" | "spend" | "transfer" | "other";
};

export const ACCOUNTING_CATEGORIES: AccountingCategory[] = [
  { slug: "income", label: "Income", group: "income" },
  { slug: "subscriptions", label: "Subscriptions", group: "spend" },
  { slug: "zelle", label: "Zelle", group: "spend" },
  { slug: "cash-app", label: "Cash App", group: "spend" },
  { slug: "paypal", label: "PayPal", group: "spend" },
  { slug: "revolve", label: "Revolve", group: "spend" },
  { slug: "rent", label: "Rent", group: "spend" },
  { slug: "utilities", label: "Utilities", group: "spend" },
  { slug: "company", label: "Company expenses", group: "spend" },
  { slug: "restaurants", label: "Restaurants", group: "spend" },
  { slug: "groceries", label: "Groceries", group: "spend" },
  { slug: "food-delivery", label: "Food delivery", group: "spend" },
  { slug: "transport", label: "Transport", group: "spend" },
  { slug: "shopping", label: "Shopping", group: "spend" },
  { slug: "travel", label: "Travel", group: "spend" },
  { slug: "health", label: "Health", group: "spend" },
  { slug: "transfers", label: "Transfers", group: "transfer" },
  { slug: "fees", label: "Fees", group: "spend" },
  { slug: "other", label: "Other", group: "other" },
  { slug: "uncategorized", label: "Uncategorized", group: "other" },
];

export const CATEGORY_BY_SLUG = Object.fromEntries(ACCOUNTING_CATEGORIES.map((c) => [c.slug, c]));

export function categoryLabel(slug: string): string {
  return CATEGORY_BY_SLUG[slug]?.label ?? slug;
}

export const NAV_LINKS = [
  { href: "/admin/accounting", label: "Overview" },
  { href: "/admin/accounting/upload", label: "Bulk upload" },
  { href: "/admin/accounting/transactions", label: "Transactions" },
  { href: "/admin/accounting/categories", label: "Categories" },
  { href: "/admin/accounting/subscriptions", label: "Subscriptions" },
  { href: "/admin/accounting/zelle", label: "Zelle" },
  { href: "/admin/accounting/cash-app", label: "Cash App" },
  { href: "/admin/accounting/paypal", label: "PayPal" },
  { href: "/admin/accounting/revolve", label: "Revolve" },
  { href: "/admin/accounting/monthly", label: "Month to month" },
  { href: "/admin/accounting/rules", label: "Rules" },
] as const;
