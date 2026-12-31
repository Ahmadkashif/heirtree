/** Everything a product changes first. Safe to import anywhere: no secrets here. */
export type Limits = { members: number; storageMb: number } & Record<string, number>;
export type Plan = {
  id: string;
  name: string;
  /** Shown to buyers. The amount charged is set in Stripe under the price id. */
  monthly: number;
  currency: string;
  /** Name of the environment variable that holds the Stripe price id. */
  stripePriceEnv?: string;
  limits: Limits;
};

export const product = {
  name: "Heirtree",
  /** Short, lower case. Used for cookies and file names. */
  slug: "heirtree",
  port: 5207,
  trialDays: 14,
  /** What a new workspace gets during its trial, and what a sample workspace gets. */
  trial: { id: "trial", name: "Free trial", monthly: 0, currency: "USD", limits: { members: 3, storageMb: 500, "open files": 10 } } as Plan,
  plans: [
    { id: "desk", name: "Desk", monthly: 149, currency: "USD", stripePriceEnv: "STRIPE_PRICE_DESK", limits: { members: 3, storageMb: 5000, "open files": 10 } },
    { id: "office", name: "Office", monthly: 399, currency: "USD", stripePriceEnv: "STRIPE_PRICE_OFFICE", limits: { members: 25, storageMb: 50000, "open files": 60 } },
  ] as Plan[],
  uploads: {
    maxMb: 20,
    /** Checked against the bytes of the file, not its name. */
    types: ["application/pdf", "image/png", "image/jpeg", "image/webp", "text/plain"],
  },
};
