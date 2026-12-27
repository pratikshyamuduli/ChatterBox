// The session is { token, user }. It stays in localStorage so a refresh keeps you logged in.
const KEY = "session";

export function loadSession() {
  try {
    const session = JSON.parse(localStorage.getItem(KEY));
    return session?.token && session?.user ? session : null;
  } catch {
    return null; // damaged or blocked storage simply means "logged out"
  }
}

export function saveSession(session) {
  try {
    if (session) localStorage.setItem(KEY, JSON.stringify(session));
    else localStorage.removeItem(KEY);
  } catch {
    // Storage is blocked: the app still works until the page is refreshed.
  }
}
