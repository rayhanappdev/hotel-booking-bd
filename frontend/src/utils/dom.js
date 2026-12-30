// Tiny DOM helpers for the vanilla SPA.
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}
export function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}
export function on(root, selector, event, handler) {
  root.querySelectorAll(selector).forEach((node) => node.addEventListener(event, handler));
}
export function formData(form) {
  return Object.fromEntries(new FormData(form).entries());
}
export function toast(message, kind = 'success') {
  const root = document.getElementById('toast-root');
  const node = el(`<div class="toast toast-${kind}">${esc(message)}</div>`);
  root.appendChild(node);
  setTimeout(() => node.classList.add('show'), 10);
  setTimeout(() => { node.classList.remove('show'); setTimeout(() => node.remove(), 300); }, 3600);
}
export function openModal(html) {
  const root = document.getElementById('modal-root');
  root.innerHTML = `<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true">
    <button class="modal-close" aria-label="Close">&times;</button>${html}</div></div>`;
  const close = () => { root.innerHTML = ''; };
  root.querySelector('.modal-close').addEventListener('click', close);
  root.querySelector('.modal-backdrop').addEventListener('click', (e) => { if (e.target === e.currentTarget) close(); });
  return { root, close };
}
export function confirmDialog(title, message) {
  return new Promise((resolve) => {
    const { root, close } = openModal(`<h3>${esc(title)}</h3><p class="muted">${esc(message)}</p>
      <div class="row gap end"><button class="btn btn-ghost" data-no>Keep</button>
      <button class="btn btn-danger" data-yes>Yes, continue</button></div>`);
    root.querySelector('[data-no]').addEventListener('click', () => { close(); resolve(false); });
    root.querySelector('[data-yes]').addEventListener('click', () => { close(); resolve(true); });
  });
}
