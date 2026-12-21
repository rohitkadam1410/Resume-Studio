const DEFAULTS = { apiUrl: "http://localhost:8000", appUrl: "http://localhost:3000" };
const $ = (id) => document.getElementById(id);
const state = { settings: { ...DEFAULTS }, token: "", job: null, application: null };

const show = (view) => {
  for (const v of ["settingsView", "loginView", "jobView"]) $(v).hidden = v !== view;
};
const message = (text, isError = false) => {
  const el = $("message");
  el.textContent = text;
  el.className = "message" + (isError ? " error" : "");
  el.hidden = !text;
};

async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  if (options.body && !(options.body instanceof FormData)) headers["Content-Type"] = "application/json";
  let res;
  try {
    res = await fetch(state.settings.apiUrl.replace(/\/$/, "") + path, { ...options, headers });
  } catch (e) {
    throw new Error(`Can't reach Resume Studio at ${state.settings.apiUrl}. Is the backend running?`);
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    await logout();
    throw new Error("Your session expired. Please log in again.");
  }
  if (!res.ok) throw new Error(data.detail || data.message || `Request failed (${res.status})`);
  return data;
}

async function logout() {
  state.token = "";
  await chrome.storage.local.remove("token");
  show("loginView");
}

function renderApplication() {
  const app = state.application;
  const badge = $("savedBadge");
  if (!app) {
    badge.hidden = true;
    $("saveBtn").textContent = "Save to tracker";
    $("saveBtn").disabled = false;
    $("appliedBtn").disabled = false;
    return;
  }
  badge.hidden = false;
  badge.textContent = `In your tracker · ${app.status}`;
  badge.className = "badge" + (app.status === "Applied" ? " applied" : "");
  $("saveBtn").textContent = "Saved ✓";
  $("saveBtn").disabled = true;
  $("appliedBtn").disabled = app.status === "Applied";
  $("appliedBtn").textContent = app.status === "Applied" ? "Applied ✓" : "Mark applied";
}

function currentJobPayload(status) {
  return {
    company_name: $("company").value.trim(),
    job_role: $("role").value.trim(),
    job_link: state.job ? state.job.url : "",
    job_description: $("description").value.trim(),
    status,
    source: state.job ? state.job.site : "extension",
  };
}

async function saveJob(status = "Saved") {
  const data = await api("/api/applications/capture", { method: "POST", body: JSON.stringify(currentJobPayload(status)) });
  state.application = data.application;
  return data;
}

async function readJobFromTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !/^https?:/.test(tab.url || "")) throw new Error("Open a job posting in this tab first.");
  const [result] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["extractor.js"] });
  return result && result.result;
}

async function loadJob() {
  show("jobView");
  message("");
  try {
    state.job = await readJobFromTab();
  } catch (e) {
    state.job = null;
    message(e.message || "Couldn't read this page.", true);
    return;
  }
  $("role").value = state.job.title || "";
  $("company").value = state.job.company || "";
  $("description").value = state.job.description || "";
  const words = (state.job.description || "").split(/\s+/).filter(Boolean).length;
  $("descMeta").textContent = words ? `· ${words} words` : "";

  // Already in the tracker?
  state.application = null;
  try {
    const data = await api(`/api/applications/lookup?url=${encodeURIComponent(state.job.url)}`);
    state.application = data.application;
  } catch (e) {
    message(e.message, true);
  }
  renderApplication();
}

async function init() {
  const stored = await chrome.storage.local.get(["token", "apiUrl", "appUrl"]);
  state.settings.apiUrl = stored.apiUrl || DEFAULTS.apiUrl;
  state.settings.appUrl = stored.appUrl || DEFAULTS.appUrl;
  state.token = stored.token || "";
  $("apiUrl").value = state.settings.apiUrl;
  $("appUrl").value = state.settings.appUrl;
  if (!state.token) return show("loginView");
  await loadJob();
}

$("settingsBtn").addEventListener("click", () => {
  if ($("settingsView").hidden) show("settingsView");
  else init();
});

$("saveSettings").addEventListener("click", async () => {
  await chrome.storage.local.set({ apiUrl: $("apiUrl").value.trim() || DEFAULTS.apiUrl, appUrl: $("appUrl").value.trim() || DEFAULTS.appUrl });
  message("Settings saved.");
  init();
});

$("logoutBtn").addEventListener("click", async () => {
  await logout();
  message("Logged out.");
});

$("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  message("");
  try {
    const data = await api("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: $("email").value.trim(), password: $("password").value }),
    });
    state.token = data.access_token;
    await chrome.storage.local.set({ token: state.token });
    $("password").value = "";
    await loadJob();
  } catch (err) {
    message(err.message === "Invalid credentials" ? "Wrong email or password." : err.message, true);
  }
});

$("saveBtn").addEventListener("click", async () => {
  $("saveBtn").disabled = true;
  try {
    const data = await saveJob("Saved");
    renderApplication();
    message(data.created ? "Saved to your tracker." : "Already in your tracker.");
  } catch (e) {
    $("saveBtn").disabled = false;
    message(e.message, true);
  }
});

$("tailorBtn").addEventListener("click", async () => {
  try {
    if (!state.application) await saveJob("Saved");
    renderApplication();
    const url = `${state.settings.appUrl.replace(/\/$/, "")}/?application_id=${state.application.id}`;
    chrome.tabs.create({ url });
  } catch (e) {
    message(e.message, true);
  }
});

$("appliedBtn").addEventListener("click", async () => {
  $("appliedBtn").disabled = true;
  try {
    if (!state.application) await saveJob("Applied");
    if (state.application.status !== "Applied") {
      const form = new FormData();
      form.append("status", "Applied");
      state.application = await api(`/applications/${state.application.id}/status`, { method: "PATCH", body: form });
    }
    renderApplication();
    message("Marked as applied. Good luck!");
  } catch (e) {
    $("appliedBtn").disabled = false;
    message(e.message, true);
  }
});

init();
