/**
 * Kindling's link to its collective on Open Collective. Kindling never holds money: the fiscal
 * host does. This module reads the collective's balance, its active subscriptions and members'
 * public profiles, and, when the operator presses "Send prize", asks Open Collective to send a
 * Prize (see `src/lib/prizes.ts`). Sending needs OC_PERSONAL_TOKEN from a collective admin.
 *
 * The public API allows 10 requests a minute without a token (100 with OC_PERSONAL_TOKEN), so
 * results are cached for a few minutes.
 */
import type { FundingSnapshot } from "./money";
import { CURRENCY } from "./money";
import { voteClosesAt, type Month } from "./month";

const ENDPOINT = "https://api.opencollective.com/graphql/v2";
const TIMEOUT_MS = 8000;
const CACHE_MS = 5 * 60 * 1000;

type FetchLike = typeof fetch;

export function collectiveSlug(): string | null {
  const slug = process.env.KINDLING_OC_SLUG?.trim().toLowerCase();
  return slug && SLUG_RE.test(slug) ? slug : null;
}

export function isFundingConfigured() {
  return collectiveSlug() !== null;
}

export function contributeUrl(slug = collectiveSlug()) {
  return slug ? `https://opencollective.com/${slug}/contribute` : null;
}

export function collectiveUrl(slug = collectiveSlug()) {
  return slug ? `https://opencollective.com/${slug}` : null;
}

export class OpenCollectiveError extends Error {}

const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,98}[a-z0-9])?$/;

/** Accepts "https://opencollective.com/some-slug", "opencollective.com/some-slug" or "some-slug". */
export function parseProfileInput(input: string): string | null {
  let value = input.trim().toLowerCase();
  if (!value || value.length > 200) return null;
  value = value.replace(/^https?:\/\//, "").replace(/^(www\.)?opencollective\.com\//, "");
  value = value.split(/[/?#]/)[0].replace(/^@/, "");
  return SLUG_RE.test(value) ? value : null;
}

async function gql<T>(query: string, variables: Record<string, unknown>, fetchImpl: FetchLike): Promise<T> {
  const token = process.env.OC_PERSONAL_TOKEN?.trim();
  let response: Response;
  try {
    // OC_API_URL exists only so local smoke tests can point at a mock server.
    response = await fetchImpl(process.env.OC_API_URL || ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "User-Agent": "kindling",
        ...(token ? { "Personal-Token": token } : {}),
      },
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
  } catch {
    throw new OpenCollectiveError("Couldn't reach Open Collective.");
  }
  if (response.status === 429) throw new OpenCollectiveError("Open Collective is rate-limiting requests.");
  let body: { data?: T; errors?: { message: string }[] };
  try {
    body = (await response.json()) as typeof body;
  } catch {
    throw new OpenCollectiveError(`Open Collective returned an unreadable response (${response.status}).`);
  }
  if (body.errors?.length) throw new OpenCollectiveError(body.errors.map((e) => e.message).join("; "));
  if (!response.ok || !body.data) throw new OpenCollectiveError(`Open Collective returned ${response.status}.`);
  return body.data;
}

// ---------- Tiny TTL cache ----------

const cache = new Map<string, { at: number; value: unknown }>();

async function cached<T>(key: string, load: () => Promise<T>, now = Date.now()): Promise<T> {
  const hit = cache.get(key);
  if (hit && now - hit.at < CACHE_MS) return hit.value as T;
  const value = await load();
  cache.set(key, { at: now, value });
  return value;
}

export function clearOpenCollectiveCache() {
  cache.clear();
}

// ---------- Queries ----------

const FUNDING_QUERY = /* GraphQL */ `
  query KindlingFunding($slug: String!, $from: DateTime!, $to: DateTime!) {
    account(slug: $slug) {
      slug
      stats {
        balance {
          valueInCents
          currency
        }
        totalNetAmountReceived(dateFrom: $from, dateTo: $to) {
          valueInCents
          currency
        }
      }
    }
  }
`;

type Amount = { valueInCents: number | null; currency: string | null } | null;

/** The collective's balance now, and its income after fees during `month`. */
export async function getFunding(
  slug: string,
  month: Month,
  options: { fetchImpl?: FetchLike; fresh?: boolean } = {},
): Promise<FundingSnapshot> {
  const load = async () => {
    const from = new Date(`${month}-01T00:00:00Z`).toISOString();
    const to = voteClosesAt(month).toISOString();
    const data = await gql<{ account: { stats: { balance: Amount; totalNetAmountReceived: Amount } } | null }>(
      FUNDING_QUERY,
      { slug, from, to },
      options.fetchImpl ?? fetch,
    );
    if (!data.account) throw new OpenCollectiveError(`No Open Collective account called "${slug}".`);
    const { balance, totalNetAmountReceived } = data.account.stats;
    for (const amount of [balance, totalNetAmountReceived]) {
      if (amount?.currency && amount.currency !== CURRENCY) {
        throw new OpenCollectiveError(`The collective uses ${amount.currency}; Kindling expects ${CURRENCY}.`);
      }
    }
    return {
      balanceCents: Math.max(0, Math.round(balance?.valueInCents ?? 0)),
      netReceivedCents: Math.max(0, Math.round(totalNetAmountReceived?.valueInCents ?? 0)),
    };
  };
  return options.fresh ? load() : cached(`funding:${slug}:${month}`, load);
}

const SUBSCRIBERS_QUERY = /* GraphQL */ `
  query KindlingSubscribers($slug: String!, $offset: Int!) {
    orders(account: { slug: $slug }, filter: INCOMING, status: [ACTIVE], limit: 1000, offset: $offset) {
      totalCount
      nodes {
        frequency
        amount {
          valueInCents
          currency
        }
        fromAccount {
          slug
        }
      }
    }
  }
`;

type OrderNode = { frequency: string | null; amount: Amount; fromAccount: { slug: string } | null };

/** Active recurring contributions to the collective, as monthly US cents per contributor profile slug. */
export async function getSubscribers(slug: string, options: { fetchImpl?: FetchLike } = {}): Promise<Map<string, number>> {
  return cached(`subscribers:${slug}`, async () => {
    const monthly = new Map<string, number>();
    for (let offset = 0; offset < 10_000; offset += 1000) {
      const data = await gql<{ orders: { totalCount: number; nodes: OrderNode[] } }>(
        SUBSCRIBERS_QUERY,
        { slug, offset },
        options.fetchImpl ?? fetch,
      );
      for (const order of data.orders.nodes) {
        const from = order.fromAccount?.slug?.toLowerCase();
        const cents = order.amount?.valueInCents ?? 0;
        if (!from || (order.amount?.currency && order.amount.currency !== CURRENCY)) continue;
        const perMonth = order.frequency === "MONTHLY" ? cents : order.frequency === "YEARLY" ? Math.floor(cents / 12) : 0;
        if (perMonth > 0) monthly.set(from, (monthly.get(from) ?? 0) + perMonth);
      }
      if (offset + 1000 >= data.orders.totalCount || data.orders.nodes.length === 0) break;
    }
    return monthly;
  });
}

const PROFILE_QUERY = /* GraphQL */ `
  query KindlingProfile($slug: String!) {
    account(slug: $slug) {
      slug
      name
      socialLinks {
        type
        url
      }
    }
  }
`;

export type OcProfile = { slug: string; name: string | null; githubLogins: string[] };

export function githubLoginFromUrl(url: string): string | null {
  const match = /^(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?)\/?(?:[?#].*)?$/i.exec(url.trim());
  return match ? match[1].toLowerCase() : null;
}

export async function getProfile(slug: string, options: { fetchImpl?: FetchLike } = {}): Promise<OcProfile | null> {
  const data = await gql<{ account: { slug: string; name: string | null; socialLinks: { type: string; url: string }[] | null } | null }>(
    PROFILE_QUERY,
    { slug },
    options.fetchImpl ?? fetch,
  );
  if (!data.account) return null;
  const githubLogins = (data.account.socialLinks ?? [])
    .map((link) => githubLoginFromUrl(link.url))
    .filter((login): login is string => Boolean(login));
  return { slug: data.account.slug, name: data.account.name, githubLogins: [...new Set(githubLogins)] };
}

// ---------- Sending prizes (needs OC_PERSONAL_TOKEN with the "orders" and "expenses" scopes) ----------

export function canSendPrizes() {
  return isFundingConfigured() && Boolean(process.env.OC_PERSONAL_TOKEN?.trim());
}

const HOST_QUERY = /* GraphQL */ `
  query KindlingHost($slug: String!) {
    account(slug: $slug, throwIfMissing: false) {
      slug
      isActive
      ... on AccountWithHost {
        host {
          slug
        }
      }
    }
  }
`;

/** An Open Collective account and its fiscal host, or null if there's no account by that slug. */
export async function getAccountHost(
  slug: string,
  options: { fetchImpl?: FetchLike } = {},
): Promise<{ slug: string; hostSlug: string | null; isActive: boolean } | null> {
  const data = await gql<{ account: { slug: string; isActive: boolean | null; host?: { slug: string } | null } | null }>(
    HOST_QUERY,
    { slug },
    options.fetchImpl ?? fetch,
  );
  if (!data.account) return null;
  return { slug: data.account.slug, hostSlug: data.account.host?.slug ?? null, isActive: data.account.isActive !== false };
}

const BALANCE_METHOD_QUERY = /* GraphQL */ `
  query KindlingBalanceMethod($slug: String!) {
    account(slug: $slug) {
      paymentMethods(type: [COLLECTIVE]) {
        id
      }
    }
  }
`;

const CREATE_ORDER = /* GraphQL */ `
  mutation KindlingSendPrize($order: OrderCreateInput!) {
    createOrder(order: $order) {
      order {
        id
        status
      }
    }
  }
`;

/**
 * Contributes `cents` from Kindling's collective balance to another collective. Open Collective
 * only allows this between collectives on the same fiscal host; the money lands right away.
 */
export async function contributeFromBalance(
  input: { from: string; to: string; cents: number; description: string },
  options: { fetchImpl?: FetchLike } = {},
): Promise<{ orderId: string; status: string }> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const methods = await gql<{ account: { paymentMethods: { id: string }[] | null } | null }>(BALANCE_METHOD_QUERY, { slug: input.from }, fetchImpl);
  const methodId = methods.account?.paymentMethods?.[0]?.id;
  if (!methodId) throw new OpenCollectiveError(`Couldn't use ${input.from}'s balance. Is OC_PERSONAL_TOKEN from one of its admins?`);
  const data = await gql<{ createOrder: { order: { id: string; status: string } } }>(
    CREATE_ORDER,
    {
      order: {
        fromAccount: { slug: input.from },
        toAccount: { slug: input.to },
        amount: { valueInCents: input.cents, currency: CURRENCY },
        frequency: "ONETIME",
        paymentMethod: { id: methodId },
        data: { kindling: input.description },
      },
    },
    fetchImpl,
  );
  return { orderId: data.createOrder.order.id, status: data.createOrder.order.status };
}

const INVITE_EXPENSE = /* GraphQL */ `
  mutation KindlingInvitePrize($account: AccountReferenceInput!, $expense: ExpenseInviteDraftInput!) {
    draftExpenseAndInviteUser(account: $account, expense: $expense, skipInvite: false, lockedFields: [AMOUNT, TYPE, DESCRIPTION]) {
      id
      status
    }
  }
`;

export type ExpensePayee = { slug: string } | { name: string; email: string };

/**
 * Drafts a prize expense on Kindling's collective and has Open Collective email the payee an
 * invitation. The amount, type and title are locked: the payee only confirms who they are and
 * where the money goes. Open Collective needs those payout details and can't skip them.
 */
export async function invitePrizeExpense(
  input: { from: string; payee: ExpensePayee; cents: number; description: string; note: string },
  options: { fetchImpl?: FetchLike } = {},
): Promise<{ expenseId: string; status: string }> {
  const payee = "slug" in input.payee ? { slug: input.payee.slug } : { name: input.payee.name, email: input.payee.email, isInvite: true };
  const data = await gql<{ draftExpenseAndInviteUser: { id: string; status: string } }>(
    INVITE_EXPENSE,
    {
      account: { slug: input.from },
      expense: {
        type: "INVOICE",
        description: input.description,
        currency: CURRENCY,
        payee,
        items: [{ description: input.description, amountV2: { valueInCents: input.cents, currency: CURRENCY } }],
        recipientNote: input.note,
      },
    },
    options.fetchImpl ?? fetch,
  );
  return { expenseId: data.draftExpenseAndInviteUser.id, status: data.draftExpenseAndInviteUser.status };
}

const EXPENSE_QUERY = /* GraphQL */ `
  query KindlingExpense($id: String!) {
    expense(expense: { id: $id }) {
      id
      status
    }
  }
`;

export async function getExpenseStatus(id: string, options: { fetchImpl?: FetchLike } = {}): Promise<string | null> {
  const data = await gql<{ expense: { status: string } | null }>(EXPENSE_QUERY, { id }, options.fetchImpl ?? fetch);
  return data.expense?.status ?? null;
}

const APPROVE_EXPENSE = /* GraphQL */ `
  mutation KindlingApprovePrize($id: String!) {
    processExpense(expense: { id: $id }, action: APPROVE) {
      id
      status
    }
  }
`;

/** Approves a submitted prize expense for the collective, so the host can pay it. */
export async function approveExpense(id: string, options: { fetchImpl?: FetchLike } = {}): Promise<string> {
  const data = await gql<{ processExpense: { status: string } }>(APPROVE_EXPENSE, { id }, options.fetchImpl ?? fetch);
  return data.processExpense.status;
}
