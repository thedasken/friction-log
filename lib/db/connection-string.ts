/**
 * Spells out `sslmode=verify-full` for the modes `pg` already treats as its
 * alias (`prefer`, `require`, `verify-ca`). Behaviour is unchanged, but the
 * "SSL modes are aliases" security warning goes away and `pg` v9's switch to
 * libpq semantics won't weaken the connection.
 */
export function withExplicitSsl(connectionString: string): string {
  const url = new URL(connectionString)
  const mode = url.searchParams.get("sslmode")
  if (mode === "prefer" || mode === "require" || mode === "verify-ca") {
    url.searchParams.set("sslmode", "verify-full")
  }
  return url.toString()
}
