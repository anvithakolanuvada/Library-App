require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { initDb } = require("./db");

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "Library API running" });
});

app.use("/auth", require("./routes/auth"));
app.use("/books", require("./routes/books"));

initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`✅ Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Failed to init DB, exiting.");
    process.exit(1);
  });
