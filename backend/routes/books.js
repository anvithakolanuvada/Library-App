const express = require("express");
const router = express.Router();
const { query } = require("../db");
const { auth, requireRole } = require("../middleware/auth");

// List all books (public)
router.get("/", async (req, res) => {
  try {
    const result = await query(
      "SELECT id, title, author, isbn, total_copies, available_copies, created_at FROM books ORDER BY created_at DESC"
    );
    return res.json(result.rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
});

// Add a book (admin or librarian)
router.post("/", auth, requireRole("admin", "librarian"), async (req, res) => {
  try {
    const { title, author, isbn, total_copies } = req.body || {};
    if (!title) {
      return res.status(400).json({ error: "title is required" });
    }

    const total = total_copies && Number(total_copies) > 0 ? Number(total_copies) : 1;

    const result = await query(
      `INSERT INTO books (title, author, isbn, total_copies, available_copies)
       VALUES ($1, $2, $3, $4, $4)
       RETURNING id, title, author, isbn, total_copies, available_copies, created_at`,
      [title, author || null, isbn || null, total]
    );

    return res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    if (err.code === "23505") {
      // unique constraint (e.g., isbn)
      return res.status(400).json({ error: "Book with this ISBN already exists" });
    }
    return res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
