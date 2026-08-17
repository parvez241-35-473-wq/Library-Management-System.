// Admin panel: guarded by requireAdminOrRedirect(), lists all books and
// lets the admin add / edit / delete them (talks to the same REST API
// the public catalog uses, just with an admin JWT attached).

requireAdminOrRedirect();

async function loadAdminBooks() {
  const tbody = document.getElementById('admin-book-rows');
  try {
    const books = await apiRequest('/books');
    renderStats(books);
    renderRows(books);
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6">Could not load books.</td></tr>`;
  }
}

function renderStats(books) {
  document.getElementById('stat-total').textContent = books.length;
  document.getElementById('stat-copies').textContent = books.reduce((sum, b) => sum + b.total_copies, 0);
  document.getElementById('stat-available').textContent = books.reduce((sum, b) => sum + b.available_copies, 0);
}

function renderRows(books) {
  const tbody = document.getElementById('admin-book-rows');
  if (books.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6">No books yet — add your first one.</td></tr>`;
    return;
  }

  tbody.innerHTML = books
    .map(
      (b) => `
    <tr>
      <td>${escapeHtml(b.title)}</td>
      <td>${escapeHtml(b.author)}</td>
      <td>${escapeHtml(b.genre || '—')}</td>
      <td>${b.total_copies}</td>
      <td>${b.available_copies}</td>
      <td>
        <div class="row-actions">
          <button class="btn btn-ghost btn-sm" data-edit='${JSON.stringify(b)}'>Edit</button>
          <button class="btn btn-danger btn-sm" data-delete="${b.id}">Delete</button>
        </div>
      </td>
    </tr>`
    )
    .join('');

  tbody.querySelectorAll('[data-edit]').forEach((btn) => {
    btn.addEventListener('click', () => openEditModal(JSON.parse(btn.getAttribute('data-edit'))));
  });
  tbody.querySelectorAll('[data-delete]').forEach((btn) => {
    btn.addEventListener('click', () => deleteBook(btn.getAttribute('data-delete')));
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}

// --- Add book ---
document.getElementById('add-book-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const msg = document.getElementById('add-msg');
  const body = {
    title: document.getElementById('add-title').value.trim(),
    author: document.getElementById('add-author').value.trim(),
    isbn: document.getElementById('add-isbn').value.trim(),
    genre: document.getElementById('add-genre').value.trim(),
    total_copies: Number(document.getElementById('add-copies').value),
  };

  try {
    await apiRequest('/books', { method: 'POST', body });
    msg.textContent = 'Book added.';
    msg.className = 'form-msg show success';
    document.getElementById('add-book-form').reset();
    document.getElementById('add-copies').value = 1;
    loadAdminBooks();
  } catch (err) {
    msg.textContent = err.message;
    msg.className = 'form-msg show error';
  }
});

// --- Edit book ---
function openEditModal(book) {
  document.getElementById('edit-id').value = book.id;
  document.getElementById('edit-title').value = book.title;
  document.getElementById('edit-author').value = book.author;
  document.getElementById('edit-genre').value = book.genre || '';
  document.getElementById('edit-total').value = book.total_copies;
  document.getElementById('edit-available').value = book.available_copies;
  document.getElementById('edit-msg').className = 'form-msg';
  document.getElementById('edit-modal').classList.add('show');
}

document.getElementById('edit-cancel').addEventListener('click', () => {
  document.getElementById('edit-modal').classList.remove('show');
});

document.getElementById('edit-book-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('edit-id').value;
  const msg = document.getElementById('edit-msg');

  const body = {
    title: document.getElementById('edit-title').value.trim(),
    author: document.getElementById('edit-author').value.trim(),
    genre: document.getElementById('edit-genre').value.trim(),
    total_copies: Number(document.getElementById('edit-total').value),
    available_copies: Number(document.getElementById('edit-available').value),
  };

  try {
    await apiRequest(`/books/${id}`, { method: 'PUT', body });
    document.getElementById('edit-modal').classList.remove('show');
    showToast('Book updated.', 'success');
    loadAdminBooks();
  } catch (err) {
    msg.textContent = err.message;
    msg.className = 'form-msg show error';
  }
});

// --- Delete book ---
async function deleteBook(id) {
  if (!confirm('Remove this book from the catalog?')) return;
  try {
    await apiRequest(`/books/${id}`, { method: 'DELETE' });
    showToast('Book removed.', 'success');
    loadAdminBooks();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

loadAdminBooks();
