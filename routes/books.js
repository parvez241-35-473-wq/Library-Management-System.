// Feature 2: Book Catalog (public browse/search) + Feature 3: Admin Book Management (CRUD)
const express = require('express');
const db = require('../config/db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/books?search=&genre=  -> public: anyone (guest or logged in) can browse/search
router.get('/', (req, res) => {
  const { search, genre } = req.query;
  let query = 'SELECT * FROM books WHERE 1 = 1';
  const params = [];

  if (search) {
    query += ' AND (title LIKE ? OR author LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  if (genre) {
    query += ' AND genre = ?';
    params.push(genre);
  }
  query += ' ORDER BY created_at DESC';

  const books = db.prepare(query).all(...params);
  res.json(books);
});

// GET /api/books/:id -> public: single book detail
router.get('/:id', (req, res) => {
  const book = db.prepare('SELECT * FROM books WHERE id = ?').get(req.params.id);
  if (!book) return res.status(404).json({ message: 'Book not found.' });
  res.json(book);
});

// POST /api/books -> admin only: add a new book
router.post('/', requireAuth, requireAdmin, (req, res) => {
  const { title, author, isbn, genre, total_copies, cover_image } = req.body;

  if (!title || !author || !total_copies) {
    return res.status(400).json({ message: 'Title, author and total copies are required.' });
  }

  const result = db
    .prepare(
      `INSERT INTO books (title, author, isbn, genre, total_copies, available_copies, cover_image)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(title, author, isbn || null, genre || null, total_copies, total_copies, cover_image || null);

  res.status(201).json({ message: 'Book added successfully.', bookId: result.lastInsertRowid });
});

// PUT /api/books/:id -> admin only: edit a book
router.put('/:id', requireAuth, requireAdmin, (req, res) => {
  const book = db.prepare('SELECT * FROM books WHERE id = ?').get(req.params.id);
  if (!book) return res.status(404).json({ message: 'Book not found.' });

  const {
    title = book.title,
    author = book.author,
    isbn = book.isbn,
    genre = book.genre,
    total_copies = book.total_copies,
    available_copies = book.available_copies,
    cover_image = book.cover_image,
  } = req.body;

  db.prepare(
    `UPDATE books
     SET title = ?, author = ?, isbn = ?, genre = ?, total_copies = ?, available_copies = ?, cover_image = ?
     WHERE id = ?`
  ).run(title, author, isbn, genre, total_copies, available_copies, cover_image, req.params.id);

  res.json({ message: 'Book updated successfully.' });
});

// DELETE /api/books/:id -> admin only: remove a book
router.delete('/:id', requireAuth, requireAdmin, (req, res) => {
  const result = db.prepare('DELETE FROM books WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ message: 'Book not found.' });
  res.json({ message: 'Book removed successfully.' });
});

module.exports = router;
