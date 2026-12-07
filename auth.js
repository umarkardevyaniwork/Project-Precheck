const express = require("express");
const bcrypt = require("bcrypt");
const path = require("path");
const db = require("../db");

const router = express.Router();

// Show Login Page (redirect straight to dashboard if already signed in)
router.get("/", (req, res) => {
  if (req.session.user) return res.redirect("/dashboard");
  res.sendFile(path.join(__dirname, "../views/login.html"));
});

// Show Register Page
router.get("/register", (req, res) => {
  if (req.session.user) return res.redirect("/dashboard");
  res.sendFile(path.join(__dirname, "../views/register.html"));
});

// Register User
router.post("/register", async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).send("All fields are required!");
  }
  if (password.length < 6) {
    return res.status(400).send("Password must be at least 6 characters.");
  }

  const normalizedEmail = email.trim().toLowerCase();

  try {
    const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(normalizedEmail);
    if (existing) {
      return res.status(409).send("An account with this email already exists.");
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    db.prepare("INSERT INTO users (name, email, password) VALUES (?, ?, ?)")
      .run(name.trim(), normalizedEmail, hashedPassword);

    res.redirect("/");
  } catch (error) {
    console.error("Register error:", error);
    res.status(500).send("Something went wrong. Please try again.");
  }
});

// Login User
router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = String(email || "").trim().toLowerCase();

  try {
    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(normalizedEmail);
    if (!user) return res.status(401).send("User not found. Create an account first.");

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).send("Invalid password.");

    req.session.user = { id: user.id, name: user.name, email: user.email };
    res.redirect("/dashboard");
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).send("Something went wrong. Please try again.");
  }
});

router.post("/logout", (req, res) => {
  req.session.destroy(() => res.redirect("/"));
});

module.exports = router;
