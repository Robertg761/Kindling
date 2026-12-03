// Where sign-in buttons on the home-page ballot send the visitor back to.
export const BALLOT_PATH = "/#vote";

// Options for next-auth's signIn("github", ...). No callback URL keeps the default behaviour.
export function githubSignInOptions(callbackUrl?: string): { callbackUrl: string } | undefined {
  return callbackUrl ? { callbackUrl } : undefined;
}

// The ballot's "Sign in to vote" controls (row buttons and the bar above the list) show only
// to a signed-out visitor, when sign-in is configured and the month wasn't closed early.
export function showBallotSignIn(state: { signedIn: boolean; authConfigured: boolean; closedEarly: boolean }): boolean {
  return !state.signedIn && state.authConfigured && !state.closedEarly;
}
