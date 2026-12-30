// Display formatting for money, time and dates.
export const taka = (n) => `৳${Number(n || 0).toLocaleString('en-IN')}`;
export function time12(time) {
  if (!time) return '';
  const [h, m] = time.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, '0')} ${suffix}`;
}
export function prettyDate(dateString) {
  if (!dateString) return '';
  const d = new Date(`${dateString}T00:00:00`);
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}
export function todayInput() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function stars(rating) {
  const full = Math.round(rating || 0);
  return '★'.repeat(full) + '☆'.repeat(Math.max(0, 5 - full));
}
export const statusLabel = (s) => ({ confirmed: 'Confirmed', pending: 'Pending payment', cancelled: 'Cancelled', completed: 'Completed', active: 'Active', inactive: 'Inactive' }[s] || s);
