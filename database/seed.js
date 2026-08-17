// Run once with:  npm run seed
// Creates a default admin account and a few sample books so the app isn't empty on first run.
require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('../config/db');

const ADMIN_EMAIL = 'admin@library.com';
const ADMIN_PASSWORD = 'Admin@123';

const existingAdmin = db.prepare('SELECT id FROM users WHERE email = ?').get(ADMIN_EMAIL);
if (!existingAdmin) {
  const hash = bcrypt.hashSync(ADMIN_PASSWORD, 10);
  db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)').run(
    'Admin',
    ADMIN_EMAIL,
    hash,
    'admin'
  );
  console.log(`Default admin created -> email: ${ADMIN_EMAIL} | password: ${ADMIN_PASSWORD}`);
} else {
  console.log('Admin account already exists, skipping.');
}

const bookCount = db.prepare('SELECT COUNT(*) AS count FROM books').get().count;
if (bookCount === 0) {
  const sampleBooks = [
    ['Clean Code', 'Robert C. Martin', '9780132350884', 'Software Engineering', 3],
    ['The Pragmatic Programmer', 'Andrew Hunt', '9780201616224', 'Software Engineering', 2],
    ['Introduction to Algorithms', 'Thomas H. Cormen', '9780262033848', 'Computer Science', 4],
    ['1984', 'George Orwell', '9780451524935', 'Fiction', 5],
    ['A Brief History of Time', 'Stephen Hawking', '9780553380163', 'Science', 2],
    ['Design Patterns', 'Erich Gamma', '9780201633610', 'Software Engineering', 3],
  ];

  const insert = db.prepare(
    `INSERT INTO books (title, author, isbn, genre, total_copies, available_copies)
     VALUES (?, ?, ?, ?, ?, ?)`
  );

  for (const [title, author, isbn, genre, copies] of sampleBooks) {
    insert.run(title, author, isbn, genre, copies, copies);
  }
  console.log(`${sampleBooks.length} sample books added.`);
} else {
  console.log('Books already exist, skipping sample data.');
}

console.log('Seeding complete.');
