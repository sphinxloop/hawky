const KEY = "hawky-tour-dismissed";
const listeners = new Set<() => void>();
let dismissedInMemory = false;

export function subscribeDismissed(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function getDismissed(): boolean {
  if (dismissedInMemory) return true;
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

/** On the server nothing renders, so treat the tour as dismissed. */
export function getServerDismissed(): boolean {
  return true;
}

export function markDismissed() {
  dismissedInMemory = true;
  try {
    window.localStorage.setItem(KEY, "1");
  } catch {
    // Storage can be blocked; the in-memory flag still holds for this session.
  }
  listeners.forEach((l) => l());
}
