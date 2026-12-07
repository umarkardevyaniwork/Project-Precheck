require("dotenv").config();

const path = require("path");
const express = require("express");
const session = require("express-session");

// Ensures the SQLite tables exist before any route touches the DB.
require("./db");

const authRoutes = require("./routes/auth");
const projectRoutes = require("./routes/project");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(session({
  secret: process.env.SESSION_SECRET || "projectprecheck-dev-secret",
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 8 } // 8 hours
}));

// Static assets (CSS/JS) and uploaded avatars
app.use(express.static(path.join(__dirname, "public")));
app.use("/uploads/avatars", express.static(path.join(__dirname, "uploads/avatars")));

app.use("/", authRoutes);
app.use("/", projectRoutes);

// 404 fallback
app.use((req, res) => res.status(404).send("Page not found. <a href='/'>Go home</a>"));

app.listen(PORT, () => {
  console.log(`🚀 ProjectPrecheck running at http://localhost:${PORT}`);
});
