const { Pool } = require("pg");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

const connectionString = process.env.DATABASE_URL;

const pool = new Pool({
  connectionString,
});

async function initDb() {
  try {
    const initSql = fs.readFileSync(
      path.join(__dirname, "migrations", "init.sql"),
      "utf8"
    );
    await pool.query(initSql);
    console.log("✅ Database initialized / migrated");
  } catch (err) {
    console.error("❌ Error initializing DB:", err);
    throw err;
  }
}

function query(text, params) {
  return pool.query(text, params);
}

module.exports = {
  pool,
  query,
  initDb,
};
