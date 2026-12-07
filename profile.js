const $ = selector => document.querySelector(selector);

function applyUser(user) {
  $("#fieldName").value = user.name || "";
  $("#fieldEmail").value = user.email || "";
  $("#fieldPhone").value = user.phone || "";
  $("#fieldDob").value = user.dob || "";
  $("#sidebarName").textContent = user.name || "";
  $("#sidebarEmail").textContent = user.email || "";
  $("#sidebarAvatarInitial").textContent = (user.name || "U").trim().charAt(0).toUpperCase();
  $("#avatarPreview").src = user.avatar || "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI5NiIgaGVpZ2h0PSI5NiI+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0iIzI5MzI0YSIvPjwvc3ZnPg==";
}

async function loadProfile() {
  const response = await fetch("/api/me");
  if (!response.ok) return location.assign("/");
  const { user } = await response.json();
  applyUser(user);
}

$("#profileForm").addEventListener("submit", async event => {
  event.preventDefault();
  const message = $("#profileMessage"), button = $("#profileSubmit");
  message.textContent = "Saving…"; message.className = ""; button.disabled = true;

  try {
    const formData = new FormData(event.currentTarget);
    const response = await fetch("/api/profile", { method: "PUT", body: formData });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Could not save profile.");

    applyUser(data.user);
    message.textContent = "Profile saved.";
    message.className = "success";
  } catch (error) {
    message.textContent = error.message || "Something went wrong.";
    message.className = "error";
  } finally {
    button.disabled = false;
  }
});

loadProfile().catch(() => location.assign("/"));
