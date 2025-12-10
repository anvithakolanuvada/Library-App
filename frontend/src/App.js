import React, { useEffect, useState } from "react";
import "./App.css";

const API_BASE_URL =
  process.env.REACT_APP_API_BASE_URL || "http://localhost:5001";

// Generic API helper
async function api(path, { method = "GET", body, token } = {}) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const contentType = res.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await res.json()
    : await res.text();

  if (!res.ok) {
    const err = new Error("API error");
    err.status = res.status;
    err.body = data;
    throw err;
  }
  return data;
}

function App() {
  // auth state
  const [mode, setMode] = useState("login"); // login | register
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("student");
  const [token, setToken] = useState(localStorage.getItem("lib_token") || "");
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("lib_user");
    return saved ? JSON.parse(saved) : null;
  });

  // books state
  const [books, setBooks] = useState([]);
  const [newTitle, setNewTitle] = useState("");
  const [newAuthor, setNewAuthor] = useState("");
  const [newIsbn, setNewIsbn] = useState("");
  const [newCopies, setNewCopies] = useState(1);

  // misc
  const [status, setStatus] = useState("Ready");
  const [loading, setLoading] = useState(false);

  const isLoggedIn = Boolean(token);
  const canManageBooks =
    user && (user.role === "admin" || user.role === "librarian");

  useEffect(() => {
    loadBooks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadBooks() {
    try {
      setLoading(true);
      setStatus("Loading books...");
      const data = await api("/books");
      setBooks(data);
      setStatus(`Loaded ${data.length} book(s)`);
    } catch (err) {
      console.error(err);
      setStatus("Failed to load books");
    } finally {
      setLoading(false);
    }
  }

  async function handleAuthSubmit(e) {
    e.preventDefault();
    if (!username || !password) {
      setStatus("Username & password required");
      return;
    }
    setLoading(true);
    setStatus("Processing...");
    try {
      const path = mode === "login" ? "/auth/login" : "/auth/register";
      const body =
        mode === "login" ? { username, password } : { username, password, role };
      const data = await api(path, { method: "POST", body });
      const t = data.token;
      setToken(t);
      setUser(data.user);
      localStorage.setItem("lib_token", t);
      localStorage.setItem("lib_user", JSON.stringify(data.user));
      setStatus(
        mode === "login" ? "Logged in successfully" : "Registered & logged in"
      );
      setPassword("");
    } catch (err) {
      console.error(err);
      const msg =
        err.body?.error ||
        (typeof err.body === "string" ? err.body : "Auth failed");
      setStatus(`Error: ${msg}`);
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    setToken("");
    setUser(null);
    localStorage.removeItem("lib_token");
    localStorage.removeItem("lib_user");
    setStatus("Logged out");
  }

  async function handleAddBook(e) {
    e.preventDefault();
    if (!newTitle.trim()) {
      setStatus("Title is required");
      return;
    }
    setLoading(true);
    try {
      await api("/books", {
        method: "POST",
        token,
        body: {
          title: newTitle,
          author: newAuthor || undefined,
          isbn: newIsbn || undefined,
          total_copies: Number(newCopies) || 1,
        },
      });
      setStatus("Book added");
      setNewTitle("");
      setNewAuthor("");
      setNewIsbn("");
      setNewCopies(1);
      await loadBooks();
    } catch (err) {
      console.error(err);
      const msg =
        err.body?.error ||
        (typeof err.body === "string" ? err.body : "Failed to add book");
      setStatus(`Error: ${msg}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="App">
      <div className="app-card">
        <header className="app-header">
          <div>
            <h1>Library Management</h1>
            <p className="subtitle">
              Intermediate project – Node.js + PostgreSQL + React
            </p>
          </div>
          <div className="api-info">
            <span className="api-label">API:</span>
            <span className="api-url">{API_BASE_URL}</span>
          </div>
        </header>

        <div className="status">
          <strong>Status:</strong> {status}
          {loading && <span className="status-dot"> • Loading…</span>}
        </div>

        <div className="layout">
          {/* Left: Auth */}
          <section className="auth-section">
            {!isLoggedIn ? (
              <>
                <div className="tabs">
                  <button
                    className={mode === "login" ? "tab active" : "tab"}
                    onClick={() => setMode("login")}
                  >
                    Login
                  </button>
                  <button
                    className={mode === "register" ? "tab active" : "tab"}
                    onClick={() => setMode("register")}
                  >
                    Register
                  </button>
                </div>

                <form className="auth-form" onSubmit={handleAuthSubmit}>
                  <label>
                    Username
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="admin1"
                    />
                  </label>
                  <label>
                    Password
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••"
                    />
                  </label>
                  {mode === "register" && (
                    <label>
                      Role (for testing)
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                      >
                        <option value="student">Student</option>
                        <option value="librarian">Librarian</option>
                        <option value="admin">Admin</option>
                      </select>
                      <span className="hint">
                        In real apps, only existing admins should create admins.
                      </span>
                    </label>
                  )}
                  <button type="submit" disabled={loading}>
                    {mode === "login" ? "Login" : "Register"}
                  </button>
                </form>
              </>
            ) : (
              <div className="logged-in-card">
                <h2>Account</h2>
                <p>
                  <strong>User:</strong> {user?.username}
                </p>
                <p>
                  <strong>Role:</strong> {user?.role}
                </p>
                <button className="secondary" onClick={logout}>
                  Logout
                </button>
              </div>
            )}

            <div className="info-block">
              <h3>Roles</h3>
              <ul>
                <li>
                  <strong>Admin / Librarian</strong>: can add books.
                </li>
                <li>
                  <strong>Student</strong>: view-only (for now).
                </li>
              </ul>
            </div>
          </section>

          {/* Right: Books */}
          <section className="books-section">
            <div className="books-header">
              <h2>Books</h2>
              <button className="secondary small" onClick={loadBooks}>
                Refresh
              </button>
            </div>

            {canManageBooks && (
              <div className="add-book-card">
                <h3>Add Book</h3>
                <form className="book-form" onSubmit={handleAddBook}>
                  <label>
                    Title
                    <input
                      type="text"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="Clean Code"
                    />
                  </label>
                  <label>
                    Author
                    <input
                      type="text"
                      value={newAuthor}
                      onChange={(e) => setNewAuthor(e.target.value)}
                      placeholder="Robert C. Martin"
                    />
                  </label>
                  <label>
                    ISBN
                    <input
                      type="text"
                      value={newIsbn}
                      onChange={(e) => setNewIsbn(e.target.value)}
                      placeholder="9780132350884"
                    />
                  </label>
                  <label>
                    Total copies
                    <input
                      type="number"
                      min="1"
                      value={newCopies}
                      onChange={(e) => setNewCopies(e.target.value)}
                    />
                  </label>
                  <button type="submit" disabled={loading}>
                    Add Book
                  </button>
                </form>
              </div>
            )}

            {books.length === 0 ? (
              <p className="empty">No books yet. Add one as admin/librarian.</p>
            ) : (
              <ul className="book-list">
                {books.map((b) => (
                  <li key={b.id} className="book-item">
                    <div className="book-main">
                      <div className="book-title">{b.title}</div>
                      {b.author && (
                        <div className="book-author">by {b.author}</div>
                      )}
                      <div className="book-meta">
                        {b.isbn && <span>ISBN: {b.isbn} • </span>}
                        <span>
                          Copies: {b.available_copies}/{b.total_copies}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export default App;
