export const LAST_PROJECT_KEY = "friction-log:last-project"
const LAST_PROJECT_EVENT = "friction-log:last-project"

export function subscribeLastProject(callback: () => void) {
  window.addEventListener(LAST_PROJECT_EVENT, callback)
  return () => window.removeEventListener(LAST_PROJECT_EVENT, callback)
}

/** Remembers the Project capture preselects; `null` clears it. */
export function rememberProject(projectId: string | null) {
  if (projectId) localStorage.setItem(LAST_PROJECT_KEY, projectId)
  else localStorage.removeItem(LAST_PROJECT_KEY)
  window.dispatchEvent(new Event(LAST_PROJECT_EVENT))
}

/** Clears the remembered Project if it is the given one (it was deleted). */
export function forgetProject(projectId: string) {
  if (localStorage.getItem(LAST_PROJECT_KEY) === projectId) {
    rememberProject(null)
  }
}
