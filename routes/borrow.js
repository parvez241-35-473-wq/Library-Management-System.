// Feature 4: Borrow / Return a book (logged-in members)
// Great for the demo video: shows a live update in the database (available_copies changes).
const express = require('express');
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// POST /api/borrow/:bookId -> borrow a copy
router.post('/:bookId', requireAuth, (req, res) => {
  const book = db.prepare('SELECT * FROM books WHERE id = ?').get(req.params.bookId);
  if (!book) return res.status(404).json({ message: 'Book not found.' });
  if (book.available_copies < 1) {
    return res.status(400).json({ message: 'No copies of this book are available right now.' });
  }

  db.prepare('UPDATE books SET available_copies = available_copies - 1 WHERE id = ?').run(book.id);
  const result = db
    .prepare('INSERT INTO borrow_records (book_id, user_id, status) VALUES (?, ?, ?)')
    .run(book.id, req.user.id, 'borrowed');

  res.status(201).json({ message: `You borrowed "${book.title}".`, recordId: result.lastInsertRowid });
});

// POST /api/borrow/return/:recordId -> return a borrowed copy
router.post('/return/:recordId', requireAuth, (req, res) => {
  const record = db.prepare('SELECT * FROM borrow_records WHERE id = ?').get(req.params.recordId);
  if (!record || record.user_id !== req.user.id) {
    return res.status(404).json({ message: 'Borrow record not found.' });
  }
  if (record.status === 'returned') {
    return res.status(400).json({ message: 'This book was already returned.' });
  }

  db.prepare("UPDATE borrow_records SET status = 'returned', return_date = CURRENT_TIMESTAMP WHERE id = ?").run(
    record.id
  );
  db.prepare('UPDATE books SET available_copies = available_copies + 1 WHERE id = ?').run(record.book_id);

  res.json({ message: 'Book returned. Thank you!' });
});

// GET /api/borrow/my-history -> logged-in member: see their own borrow history
router.get('/my-history', requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `SELECT br.id, br.status, br.borrow_date, br.return_date, b.title, b.author
       FROM borrow_records br
       JOIN books b ON br.book_id = b.id
       WHERE br.user_id = ?
       ORDER BY br.borrow_date DESC`
    )
    .all(req.user.id);

  res.json(rows);
});

module.exports = router;
