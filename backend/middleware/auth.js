const jwt = require("jsonwebtoken");
require("dotenv").config();

const SECRET = process.env.JWT_SECRET || "devsecret";

function auth(req, res, next) {
  const header = req.headers["authorization"] || "";
  const parts = header.split(" ");
  const token = parts.length === 2 ? parts[1] : null;

  if (!token) {
    return res.status(401).json({ error: "No token provided" });
  }

  try {
    const payload = jwt.verify(token, SECRET); // { id, username, role }
    req.user = payload;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid token" });
  }
}

// role-based middleware: admin only, etc.
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Forbidden - insufficient role" });
    }
    next();
  };
}

module.exports = {
  auth,
  requireRole,
};
