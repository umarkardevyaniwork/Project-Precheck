const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const PDFDocument = require("pdfkit");
const db = require("../db");
const { requirePage, requireApi } = require("../middleware/auth");
const { buildReport } = require("../services/reportBuilder");

const router = express.Router();

// --- File upload setup -----------------------------------------------------
const projectStorage = multer.diskStorage({
  destination: path.join(__dirname, "../uploads/projects"),
  filename: (req, file, cb) =>
    cb(null, `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, "-")}`)
});

const uploadProject = multer({
  storage: projectStorage,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB
  fileFilter: (req, file, cb) => {
    const allowed = [".pdf", ".doc", ".docx", ".ppt", ".pptx", ".zip"];
    if (!allowed.includes(path.extname(file.originalname).toLowerCase())) {
      return cb(new Error("Upload a PDF, Word file, PowerPoint, or ZIP file."));
    }
    cb(null, true);
  }
});

const avatarStorage = multer.diskStorage({
  destination: path.join(__dirname, "../uploads/avatars"),
  filename: (req, file, cb) =>
    cb(null, `${req.session.user.id}-${Date.now()}${path.extname(file.originalname)}`)
});

const uploadAvatar = multer({
  storage: avatarStorage,
  limits: { fileSize: 3 * 1024 * 1024 }, // 3MB
  fileFilter: (req, file, cb) => {
    const allowed = [".png", ".jpg", ".jpeg", ".webp", ".gif"];
    if (!allowed.includes(path.extname(file.originalname).toLowerCase())) {
      return cb(new Error("Upload a PNG, JPG, WEBP, or GIF image."));
    }
    cb(null, true);
  }
});

// --- Helpers ----------------------------------------------------------------
function rowToReport(row) {
  return {
    id: row.id,
    projectName: row.project_name,
    domain: row.domain,
    technologies: JSON.parse(row.technologies),
    score: row.score,
    readiness: row.readiness,
    dimensions: JSON.parse(row.dimensions),
    risks: JSON.parse(row.risks),
    recommendations: JSON.parse(row.recommendations),
    documentName: row.document_name,
    createdAt: row.created_at
  };
}

// --- Pages -------------------------------------------------------------------
router.get("/dashboard", requirePage, (req, res) => {
  res.sendFile(path.join(__dirname, "../views/dashboard.html"));
});

router.get("/profile", requirePage, (req, res) => {
  res.sendFile(path.join(__dirname, "../views/profile.html"));
});

// --- Reports API -------------------------------------------------------------
router.post("/api/reports", requireApi, uploadProject.single("projectFile"), (req, res) => {
  const { projectName = "", description = "", domain = "", technology = "" } = req.body;

  if (projectName.trim().length < 3 || description.trim().length < 20 || !domain.trim() || !technology.trim()) {
    return res.status(400).json({ message: "Add a project name, description, domain, and at least one technology." });
  }

  const report = buildReport(req.body, req.file);

  db.prepare(`
    INSERT INTO reports (id, user_id, project_name, domain, technologies, score, readiness, dimensions, risks, recommendations, document_name, document_path)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    report.id,
    req.session.user.id,
    report.projectName,
    report.domain,
    JSON.stringify(report.technologies),
    report.score,
    report.readiness,
    JSON.stringify(report.dimensions),
    JSON.stringify(report.risks),
    JSON.stringify(report.recommendations),
    report.documentName,
    report.documentPath
  );

  res.status(201).json({ report });
});

router.get("/api/reports", requireApi, (req, res) => {
  const rows = db.prepare("SELECT * FROM reports WHERE user_id = ? ORDER BY created_at DESC LIMIT 20")
    .all(req.session.user.id);
  res.json({ reports: rows.map(rowToReport) });
});

router.get("/api/reports/:id/pdf", requireApi, (req, res) => {
  const row = db.prepare("SELECT * FROM reports WHERE id = ? AND user_id = ?")
    .get(req.params.id, req.session.user.id);
  if (!row) return res.status(404).json({ message: "Report not found." });

  const report = rowToReport(row);
  const doc = new PDFDocument({ margin: 50 });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${report.projectName.replace(/[^a-zA-Z0-9]/g, "-")}-report.pdf"`);
  doc.pipe(res);

  doc.fontSize(20).fillColor("#121528").text("ProjectPrecheck Readiness Report", { align: "left" });
  doc.moveDown(0.5);
  doc.fontSize(11).fillColor("#555").text(`Generated ${new Intl.DateTimeFormat("en-US", { dateStyle: "long" }).format(new Date(report.createdAt))}`);
  doc.moveDown();

  doc.fontSize(16).fillColor("#121528").text(report.projectName);
  doc.fontSize(11).fillColor("#333").text(`Domain: ${report.domain}`);
  doc.text(`Technologies: ${report.technologies.join(", ") || "Not specified"}`);
  doc.moveDown(0.5);

  doc.fontSize(14).fillColor("#0a7").text(`Overall Score: ${report.score}/100 — ${report.readiness}`);
  doc.moveDown();

  doc.fontSize(13).fillColor("#121528").text("Readiness Breakdown");
  report.dimensions.forEach(d => doc.fontSize(11).fillColor("#333").text(`• ${d.label}: ${d.value}/100`));
  doc.moveDown();

  doc.fontSize(13).fillColor("#121528").text("Recommendations");
  report.recommendations.forEach(item => doc.fontSize(11).fillColor("#333").text(`• ${item}`));
  doc.moveDown();

  doc.fontSize(13).fillColor("#121528").text("Risks & Watchlist");
  report.risks.forEach(item => doc.fontSize(11).fillColor("#333").text(`• ${item}`));

  doc.end();
});

// --- Profile API --------------------------------------------------------------
router.get("/api/me", requireApi, (req, res) => {
  const user = db.prepare("SELECT id, name, email, phone, dob, avatar FROM users WHERE id = ?")
    .get(req.session.user.id);
  res.json({ user });
});

router.put("/api/profile", requireApi, uploadAvatar.single("avatar"), (req, res) => {
  const { name, phone, dob } = req.body;
  const current = db.prepare("SELECT * FROM users WHERE id = ?").get(req.session.user.id);

  const updated = {
    name: (name || current.name).trim(),
    phone: phone !== undefined ? phone.trim() : current.phone,
    dob: dob !== undefined ? dob.trim() : current.dob,
    avatar: req.file ? `/uploads/avatars/${req.file.filename}` : current.avatar
  };

  // Remove the old avatar file if it's being replaced
  if (req.file && current.avatar) {
    const oldPath = path.join(__dirname, "..", current.avatar);
    fs.unlink(oldPath, () => {});
  }

  db.prepare("UPDATE users SET name = ?, phone = ?, dob = ?, avatar = ? WHERE id = ?")
    .run(updated.name, updated.phone, updated.dob, updated.avatar, req.session.user.id);

  req.session.user.name = updated.name;
  res.json({ user: { id: req.session.user.id, email: current.email, ...updated } });
});

router.post("/logout", (req, res) => req.session.destroy(() => res.redirect("/")));

// --- Upload error handling -----------------------------------------------------
router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) return res.status(400).json({ message: "The file could not be processed (check size/type)." });
  if (err) return res.status(400).json({ message: err.message || "Upload failed." });
  next();
});

module.exports = router;
