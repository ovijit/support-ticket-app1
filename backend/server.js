require("dotenv").config();

const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("./database");

const app = express();

const PORT = process.env.PORT || 5001;
const JWT_SECRET = process.env.JWT_SECRET;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("Support Ticket Backend Running");
});

function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];

  if (!authHeader) {
    return res.status(401).json({ message: "No token provided" });
  }

  const token = authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Invalid token format" });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ message: "Token is invalid or expired" });
    }

    req.user = user;
    next();
  });
}

function requireAdmin(req, res, next) {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Admin access required" });
  }

  next();
}

// Register
app.post("/register", async (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({
      message: "Name, email, and password are required",
    });
  }

  const safeRole = role === "admin" ? "admin" : "user";
  const hashedPassword = await bcrypt.hash(password, 10);

  db.run(
    "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)",
    [name, email, hashedPassword, safeRole],
    function (err) {
      if (err) {
        return res.status(400).json({ message: "Email already exists" });
      }

      res.json({
        message: "User registered successfully",
        userId: this.lastID,
        role: safeRole,
      });
    }
  );
});

// Login
app.post("/login", (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      message: "Email and password are required",
    });
  }

  db.get("SELECT * FROM users WHERE email = ?", [email], async (err, user) => {
    if (err) {
      return res.status(500).json({ message: "Database error" });
    }

    if (!user) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.password);

    if (!isPasswordCorrect) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      JWT_SECRET,
      {
        expiresIn: "2h",
      }
    );

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  });
});

// Create ticket
app.post("/tickets", authenticateToken, (req, res) => {
  const { title, description, category } = req.body;

  if (!title || !description || !category) {
    return res.status(400).json({
      message: "Title, description, and category are required",
    });
  }

  const sql = `
    INSERT INTO tickets (user_id, title, description, category)
    VALUES (?, ?, ?, ?)
  `;

  db.run(sql, [req.user.id, title, description, category], function (err) {
    if (err) {
      return res.status(500).json({ message: "Failed to create ticket" });
    }

    res.json({
      message: "Ticket created successfully",
      ticketId: this.lastID,
    });
  });
});

// User gets own tickets
app.get("/tickets/my", authenticateToken, (req, res) => {
  const sql = `
    SELECT * FROM tickets
    WHERE user_id = ?
    ORDER BY created_at DESC
  `;

  db.all(sql, [req.user.id], (err, rows) => {
    if (err) {
      return res.status(500).json({ message: "Failed to fetch tickets" });
    }

    res.json(rows);
  });
});

// Admin gets all tickets
app.get("/tickets", authenticateToken, requireAdmin, (req, res) => {
  const sql = `
    SELECT tickets.*, users.name AS user_name, users.email AS user_email
    FROM tickets
    JOIN users ON tickets.user_id = users.id
    ORDER BY tickets.created_at DESC
  `;

  db.all(sql, [], (err, rows) => {
    if (err) {
      return res.status(500).json({ message: "Failed to fetch tickets" });
    }

    res.json(rows);
  });
});

// Admin updates ticket status/priority
app.patch("/tickets/:id", authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  const { status, priority } = req.body;

  if (!status && !priority) {
    return res.status(400).json({
      message: "Status or priority is required",
    });
  }

  const sql = `
    UPDATE tickets
    SET status = COALESCE(?, status),
        priority = COALESCE(?, priority)
    WHERE id = ?
  `;

  db.run(sql, [status, priority, id], function (err) {
    if (err) {
      return res.status(500).json({ message: "Failed to update ticket" });
    }

    res.json({ message: "Ticket updated successfully" });
  });
});

// Delete own ticket or admin delete any ticket
app.delete("/tickets/:id", authenticateToken, (req, res) => {
  const { id } = req.params;

  let sql;
  let params;

  if (req.user.role === "admin") {
    sql = "DELETE FROM tickets WHERE id = ?";
    params = [id];
  } else {
    sql = "DELETE FROM tickets WHERE id = ? AND user_id = ?";
    params = [id, req.user.id];
  }

  db.run(sql, params, function (err) {
    if (err) {
      return res.status(500).json({ message: "Failed to delete ticket" });
    }

    res.json({ message: "Ticket deleted successfully" });
  });
});

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});