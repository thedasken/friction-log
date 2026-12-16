export const SIGN_IN_PATH = "/auth/sign-in"
/** Route Handler that signs out a non-owner identity, then shows the refusal. */
export const REFUSE_PATH = "/auth/refuse"
/** Sign-in URL shown after a non-owner identity was refused and signed out. */
export const REFUSED_SIGN_IN_URL = `${SIGN_IN_PATH}?erreur=refuse`
