const $ = selector => document.querySelector(selector);
let dimensionsChart, technologyChart, reports = [];
const palette = ["#9df4d3", "#91a8ff", "#ffbd85", "#f1a7d5", "#bca9ff", "#77d6eb"];

function escapeHtml(value) { return String(value).replace(/[&<>'"]/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", "'":"&#39;", '"':"&quot;" })[char]); }
function setLatest(report) {
  $(".summary").classList.remove("hidden");
  $("#latestTitle").textContent = report.projectName;
  $("#reportDate").textContent = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(report.createdAt));
  $("#scoreValue").textContent = `${report.score}%`;
  $("#readinessLabel").textContent = report.readiness;
  $("#scoreTrack").style.width = `${report.score}%`;
  $("#techCount").textContent = report.technologies.length;
  $("#techSummary").textContent = report.technologies.slice(0, 2).join(", ") || "No tools entered";
  $("#riskCount").textContent = report.risks.length;
  $("#riskSummary").textContent = report.risks.length ? "Review your watchlist" : "No immediate blockers";
  $("#donutNumber").textContent = report.technologies.length;
  $("#recommendations").innerHTML = report.recommendations.map(item => `<li>${escapeHtml(item)}</li>`).join("");
  $("#risks").innerHTML = report.risks.length ? report.risks.map(item => `<li>${escapeHtml(item)}</li>`).join("") : "<li>Strong foundation. Keep validating your plan as you build.</li>";
  drawCharts(report);
}
function drawCharts(report) {
  dimensionsChart?.destroy(); technologyChart?.destroy();
  dimensionsChart = new Chart($("#dimensionsChart"), { type: "bar", data: { labels: report.dimensions.map(item => item.label), datasets: [{ data: report.dimensions.map(item => item.value), backgroundColor: "#91a8ff", borderRadius: 8, borderSkipped: false }] }, options: { plugins: { legend: { display: false } }, scales: { x: { grid: { display: false }, ticks: { color: "#9ea3b9" } }, y: { beginAtZero: true, max: 100, ticks: { stepSize: 25, color: "#9ea3b9" }, grid: { color: "rgba(255,255,255,.07)" } } } } });
  const techs = report.technologies.length ? report.technologies : ["Not specified"];
  technologyChart = new Chart($("#technologyChart"), { type: "doughnut", data: { labels: techs, datasets: [{ data: techs.map(() => 1), backgroundColor: palette, borderWidth: 0, spacing: 4 }] }, options: { cutout: "76%", plugins: { legend: { display: false }, tooltip: { callbacks: { label: item => ` ${item.label}` } } } } });
}
function renderHistory() {
  $("#historyList").innerHTML = reports.length ? reports.map((report, index) => `
    <div class="history-item" data-index="${index}" style="cursor:default">
      <span class="history-score">${report.score}</span>
      <span><strong>${escapeHtml(report.projectName)}</strong><small>${escapeHtml(report.domain)} · ${new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(report.createdAt))}</small></span>
      <em>${escapeHtml(report.readiness)}</em>
      <a href="/api/reports/${report.id}/pdf" style="color:var(--mint);text-decoration:none;font-size:11px;margin-left:10px" title="Download PDF">⬇ PDF</a>
    </div>`).join("") : '<p class="empty-state">Reports you create will be listed here.</p>';
  document.querySelectorAll(".history-item").forEach(item => item.addEventListener("click", event => {
    if (event.target.tagName === "A") return;
    setLatest(reports[Number(item.dataset.index)]); location.hash = "overview";
  }));
}
async function loadData() {
  const [me, history] = await Promise.all([fetch("/api/me"), fetch("/api/reports")]);
  if (!me.ok || !history.ok) return location.assign("/");
  const { user } = await me.json(); reports = (await history.json()).reports;
  $("#userName").textContent = user.name; $("#userEmail").textContent = user.email; $("#avatar").textContent = user.name.trim().charAt(0).toUpperCase();
  renderHistory(); if (reports[0]) setLatest(reports[0]);
}
$("#reportForm").addEventListener("submit", async event => {
  event.preventDefault(); const message = $("#formMessage"), button = $("#submitButton");
  message.textContent = "Analysing project signals…"; message.className = ""; button.disabled = true;
  try { const response = await fetch("/api/reports", { method: "POST", body: new FormData(event.currentTarget) }); const data = await response.json(); if (!response.ok) throw new Error(data.message); reports.unshift(data.report); setLatest(data.report); renderHistory(); event.currentTarget.reset(); $("#fileName").textContent = ""; message.textContent = "Report generated and saved."; message.className = "success"; location.hash = "overview"; } catch (error) { message.textContent = error.message || "Something went wrong. Please try again."; message.className = "error"; } finally { button.disabled = false; }
});
$("input[name='projectFile']").addEventListener("change", event => { $("#fileName").textContent = event.target.files[0]?.name || ""; });
loadData().catch(() => location.assign("/"));
