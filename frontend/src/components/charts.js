// Dependency-free SVG bar chart for the admin dashboard.
import { esc } from '../utils/dom.js';
import { taka } from '../utils/format.js';
export function revenueChart(data) {
  if (!data?.length) return '<p class="muted">No revenue data yet.</p>';
  const max = Math.max(...data.map((d) => d.revenue), 1);
  const width = 640; const height = 220; const pad = 34;
  const barW = (width - pad * 2) / data.length;
  const bars = data.map((d, i) => {
    const h = Math.max(3, ((height - pad * 2) * d.revenue) / max);
    const x = pad + i * barW + 6;
    const y = height - pad - h;
    const label = new Date(`${d.date}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short' });
    return `<g><rect class="chart-bar" x="${x}" y="${y}" width="${barW - 12}" height="${h}" rx="5">
      <title>${esc(d.date)}: ${taka(d.revenue)}</title></rect>
      <text class="chart-label" x="${x + (barW - 12) / 2}" y="${height - 12}" text-anchor="middle">${label}</text>
      <text class="chart-value" x="${x + (barW - 12) / 2}" y="${y - 6}" text-anchor="middle">${d.revenue ? taka(d.revenue) : ''}</text></g>`;
  }).join('');
  return `<svg class="chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Revenue last 7 days">
    <line class="chart-axis" x1="${pad}" y1="${height - pad}" x2="${width - pad}" y2="${height - pad}"/>${bars}</svg>`;
}
