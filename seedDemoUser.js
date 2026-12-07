// scripts/seedDemoUser.js — Creates a ready-to-demo account so a viva
// examiner (or you, half-asleep before a presentation) can log in instantly.
// Run with: npm run seed
const bcrypt = require("bcrypt");
const db = require("../db");

const DEMO_EMAIL = "demo@projectprecheck.com";
const DEMO_PASSWORD = "demo1234";
const DEMO_NAME = "Demo Student";

async function seed() {
  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(DEMO_EMAIL);
  if (existing) {
    console.log(`Demo user already exists → login with ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
    return;
  }

  const hashed = await bcrypt.hash(DEMO_PASSWORD, 10);
  db.prepare("INSERT INTO users (name, email, password) VALUES (?, ?, ?)")
    .run(DEMO_NAME, DEMO_EMAIL, hashed);

  console.log("✅ Demo user created!");
  console.log(`   Email:    ${DEMO_EMAIL}`);
  console.log(`   Password: ${DEMO_PASSWORD}`);
}

seed();
