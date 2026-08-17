// Loads and renders the public book catalog, handles search/filter and borrowing.

let allBooks = [];

async function loadBooks() {
  const grid = document.getElementById('book-grid');
  const countEl = document.getElementById('result-count');
  grid.innerHTML = `<div class="loading-state">Loading books…</div>`;

  try {
    const search = document.getElementById('search-input').value.trim();
    const genre = document.getElementById('genre-select').value;
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (genre) params.set('genre', genre);

    const books = await apiRequest(`/books?${params.toString()}`);
    allBooks = books;
    renderGenreOptions(books);
    renderBooks(books);
    countEl.textContent = `${books.length} book${books.length === 1 ? '' : 's'} found`;
  } catch (err) {
    grid.innerHTML = `<div class="empty-state">Could not load the catalog. Is the backend server running?</div>`;
    countEl.textContent = '';
  }
}

function renderGenreOptions(books) {
  const select = document.getElementById('genre-select');
  const current = select.value;
  const genres = [...new Set(books.map((b) => b.genre).filter(Boolean))].sort();
  select.innerHTML = `<option value="">All genres</option>` + genres.map((g) => `<option value="${g}">${g}</option>`).join('');
  select.value = current;
}

function renderBooks(books) {
  const grid = document.getElementById('book-grid');
  if (books.length === 0) {
    grid.innerHTML = `<div class="empty-state">No books match your search.</div>`;
    return;
  }

  grid.innerHTML = books
    .map((book) => {
      const available = book.available_copies > 0;
      return `
      <article class="book-card">
        <span class="catalog-no">No. ${String(book.id).padStart(4, '0')}</span>
        <h3>${escapeHtml(book.title)}</h3>
        <div class="author">by ${escapeHtml(book.author)}</div>
        <div class="meta-row">
          <span class="genre-tag">${escapeHtml(book.genre || 'General')}</span>
          <span class="status-stamp ${available ? 'available' : 'out'}">
            ${available ? 'Available' : 'Checked out'}
          </span>
        </div>
        <div class="actions">
          <button class="btn btn-brass btn-sm btn-block" ${available ? '' : 'disabled'} data-borrow="${book.id}">
            ${available ? `Borrow (${book.available_copies} left)` : 'None available'}
          </button>
        </div>
      </article>`;
    })
    .join('');

  grid.querySelectorAll('[data-borrow]').forEach((btn) => {
    btn.addEventListener('click', () => borrowBook(btn.getAttribute('data-borrow')));
  });
}

async function borrowBook(bookId) {
  const user = getUser();
  if (!user) {
    showToast('Please log in to borrow a book.', 'error');
    setTimeout(() => (window.location.href = 'login.html'), 900);
    return;
  }

  try {
    const result = await apiRequest(`/borrow/${bookId}`, { method: 'POST' });
    showToast(result.message, 'success');
    loadBooks();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}

document.getElementById('search-btn').addEventListener('click', loadBooks);
document.getElementById('search-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') loadBooks();
});
document.getElementById('genre-select').addEventListener('change', loadBooks);

loadBooks();
