// Session + theme state, persisted in localStorage.
const KEY = 'thakunbd-state';
function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}
const saved = load();
export const state = {
  token: saved.token || null,
  user: saved.user || null,
  theme: saved.theme || 'light',
  lastSearch: saved.lastSearch || null,
};
export function saveState() {
  localStorage.setItem(KEY, JSON.stringify(state));
  document.documentElement.dataset.theme = state.theme;
}
export function setSession(token, user) { state.token = token; state.user = user; saveState(); }
export function clearSession() { state.token = null; state.user = null; saveState(); }
export function toggleTheme() { state.theme = state.theme === 'dark' ? 'light' : 'dark'; saveState(); }
export const isAdmin = () => state.user?.role === 'admin';
