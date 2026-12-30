// Wishlist page.
import { api } from '../services/api.js';
import { state } from '../services/state.js';
import { toast } from '../utils/dom.js';
import { loading, emptyState, errorState } from '../components/ui.js';
import { hotelCard } from '../components/hotelCard.js';

export async function wishlistPage(page) {
  if (!state.user) {
    page.innerHTML = `<div class="container page"><h1>Wishlist</h1>
      ${emptyState('Login to see your wishlist', 'Save hotels you love and book them later.',
        '<a class="btn btn-primary" href="#/login">Login</a>')}</div>`;
    return;
  }
  page.innerHTML = `<div class="container page"><h1>My wishlist</h1>${loading('Loading saved hotels…')}</div>`;
  try {
    const { hotels } = await api.get('/api/wishlist');
    page.innerHTML = `<div class="container page"><h1>My wishlist</h1>
      <p class="muted">${hotels.length} saved hotel${hotels.length === 1 ? '' : 's'}</p>
      ${hotels.length
        ? `<div class="hotel-grid">${hotels.map((h) => `
            <div>${hotelCard(h)}
              <button class="btn btn-ghost btn-sm btn-block" data-remove="${h.id}" style="margin-top:.5rem">Remove from wishlist</button>
            </div>`).join('')}</div>`
        : emptyState('Nothing saved yet', 'Tap "Add to wishlist" on any hotel to save it here.',
            '<a class="btn btn-primary" href="#/search">Browse hotels</a>')}
    </div>`;
    page.querySelectorAll('[data-remove]').forEach((btn) => btn.addEventListener('click', async () => {
      try {
        await api.delete(`/api/wishlist/${btn.dataset.remove}`);
        toast('Removed from wishlist');
        wishlistPage(page);
      } catch (err) { toast(err.message, 'error'); }
    }));
  } catch (err) {
    page.innerHTML = `<div class="container page">${errorState(err)}</div>`;
  }
}
