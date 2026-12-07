// services/reportBuilder.js — Turns raw form input + an optional uploaded file
// into a full readiness report: score, per-dimension breakdown, risks, and
// concrete recommendations. Pure rule-based logic today; swap in a call to
// services/aiService.js later if you want real LLM-generated feedback —
// the input/output shape here is designed to stay the same either way.
const crypto = require("crypto");
const { calculateScore } = require("./scoreService");

function normalizedList(value) {
  return String(value || "")
    .split(/[,;\n]/)
    .map(item => item.trim())
    .filter(Boolean);
}

function buildReport(input, file) {
  const technologies = normalizedList(input.technology);
  const description = String(input.description || "").trim();
  const duration = Number(input.duration) || 0;
  const teamSize = Number(input.teamSize) || 0;

  const baseScore = calculateScore({
    ...input,
    technology: technologies.join(","),
    fileUploaded: Boolean(file)
  });

  const documentation = Math.min(100, Math.round((description.length / 450) * 70 + (file ? 30 : 0)));
  const technical = Math.min(100, technologies.length * 17 + (input.domain ? 15 : 0));
  const delivery = Math.min(100, duration * 12 + teamSize * 8);
  const scope = Math.min(100, (input.projectName || "").trim().length * 5 + (description.length > 150 ? 25 : 0));

  const dimensions = [
    { label: "Scope", value: scope },
    { label: "Technical plan", value: technical },
    { label: "Documentation", value: documentation },
    { label: "Delivery", value: delivery }
  ];

  const risks = [];
  if (description.length < 150) risks.push("Expand the problem statement, users, and expected outcome.");
  if (technologies.length < 3) risks.push("Add the key tools, frameworks, or platforms in your implementation plan.");
  if (duration < 3) risks.push("Your timeline is short; break delivery into smaller weekly milestones.");
  if (teamSize < 2) risks.push("Define ownership and a review routine if you are working solo.");
  if (!file) risks.push("Upload a proposal, report, or presentation to strengthen documentation readiness.");

  const recommendations = [
    description.length < 300
      ? "Write a 300+ word project brief covering problem, solution, and measurable impact."
      : "Your project brief is detailed—keep it aligned with your final report.",
    technologies.length
      ? `Create an architecture diagram showing how ${technologies.slice(0, 3).join(", ")} work together.`
      : "Choose a focused technology stack and justify each choice.",
    "Prepare a demo checklist: core flow, test data, screenshots, and a two-minute walkthrough."
  ];

  const score = Math.round((baseScore + dimensions.reduce((sum, item) => sum + item.value, 0) / dimensions.length) / 2);
  const readiness = score >= 80 ? "Ready to present" : score >= 60 ? "Nearly ready" : "Needs attention";

  return {
    id: crypto.randomUUID(),
    projectName: input.projectName.trim(),
    domain: input.domain.trim(),
    technologies,
    score,
    readiness,
    dimensions,
    risks,
    recommendations,
    createdAt: new Date().toISOString(),
    documentName: file ? file.originalname : null,
    documentPath: file ? file.filename : null
  };
}

module.exports = { buildReport };
