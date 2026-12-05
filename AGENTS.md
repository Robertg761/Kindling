# Agent instructions

Read `SPEC.md` first. It's the whole plan.

- Kindling never holds or processes money. Open Collective holds it and pays winners. Kindling reads the collective's balance and subscriptions (`src/lib/opencollective.ts`), and sends a Prize only when the operator presses "Send prize" (`src/lib/prizes.ts`), as an Open Collective contribution or invited expense. Don't add checkout, card handling or any other money movement.
- Build only what `SPEC.md` lists. If something seems missing, add it to "Open questions" at the bottom of this file instead of building it.
- Don't create new planning docs, ADRs or phase plans. `GLOSSARY.md` is the exception: it defines Kindling's terms (member, subscriber, Pick, pot), so use those words in code and copy and add new terms there when they're settled. Update `SPEC.md` only when Robert asks.
- Keep it small: plain server components and server actions, Drizzle for the DB, no state libraries.
- `reference/` holds code from the old ProjectFuel repo. Copy what helps into `src/`; don't import from `reference/`.
- Every DB rule in the spec (one vote per user per month, unique picks per month) is enforced with a constraint, not just in app code.

## Agent skills

### Issue tracker

Issues live in this repo's GitHub Issues, and every open to-do (code or not) gets one. Assign an issue when you start it; close it when done. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `SPEC.md` and `GLOSSARY.md` at the root, no ADRs. See `docs/agents/domain.md`.

## Open questions

Decisions made during the first build that the spec didn't cover. Robert should confirm or change these.

- **Past winners sit out 12 months** after a paid win, then return to the ballot. Practice-round Picks (no prize) don't count. (Robert, Nov 25)
- **Funding source:** the spec mentions the owner's GitHub Sponsors profile. Checking that needs the GraphQL API with auth, so v1 reads `FUNDING.yml` from the repo and falls back to the owner's `.github` repo, which is where GitHub itself looks.
- **Closing a month early** (admin button) is for practice rounds only and locks voting until the 1st. Prize months always run to the 1st. (Robert, Nov 25)
- **Pending project pages** are visible only to the nominator and operators, so spam never gets a public page.
- **Months with no winners** keep the previous Picks featured on the home page.
- **Proving an Open Collective profile:** members add their GitHub link to their OC profile, and Kindling checks it before linking.
- **Paying winners** (Robert, Nov 29): no claim form. Each prize Pick gets a "you won" email (owner's public GitHub email, or one the operator types in /admin). The operator presses "Send prize": a Pick whose FUNDING.yml collective is on Kindling's host gets a contribution from Kindling's balance (paid at once); everyone else gets an invited expense with the amount locked. The daily cron approves submitted prize expenses and marks them paid when the host pays. "Mark paid" stays as the manual fallback.
- **Practice votes** never count toward a paid pick; only subscribers vote in money mode. (Robert, Dec 5)
