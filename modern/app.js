const STORAGE_KEY = "legacy-rebuild-g52-overrides-v2";
const PLAN_EXPORT_TYPE = "legacy-rebuild-g52-plan-v1";
const DEFAULT_MILESTONES = [
  {
    id: 1,
    title: "Repository identity baseline",
    owner: "Legacy surface",
    status: "done",
    priority: 10,
    ownerNotes: "Preserve the `G-52` repository name and current top-level files.",
    action: "Expose repo identity and license links in a first-class card."
  },
  {
    id: 2,
    title: "Legacy metadata migration",
    owner: "Legacy surface",
    status: "done",
    priority: 9,
    ownerNotes: "Keep historical root README and LICENSE untouched and directly linked.",
    action: "Add a one-screen legacy snapshot panel for continuity."
  },
  {
    id: 3,
    title: "Interactive planning surface",
    owner: "Modernized path",
    status: "in-progress",
    priority: 8,
    ownerNotes: "Create actionable cards so non-technical contributors can track progress.",
    action: "Add search, sort, status filtering, and count chips."
  },
  {
    id: 4,
    title: "UX clarity pass",
    owner: "Modernized path",
    status: "planned",
    priority: 7,
    ownerNotes: "Improve readability on mobile with clearer hierarchy and status signals.",
    action: "Refine spacing, contrast, and keyboard focus visibility in a second pass."
  },
  {
    id: 5,
    title: "Deployment preview",
    owner: "Modernized path",
    status: "planned",
    priority: 6,
    ownerNotes: "Keep this as static HTML/CSS/JS so Vercel deploy remains straightforward.",
    action: "Add a Vercel deployment and smoke-check URL on next run."
  },
  {
    id: 6,
    title: "Accessibility and local persistence",
    owner: "Modernized path",
    status: "in-progress",
    priority: 8,
    ownerNotes: "Complete keyboard-first operations and persist edits for repeatable review sessions.",
    action: "Add shortcut-driven filters and local override state saved in browser storage."
  }
];

const STATUS_OPTIONS = ["done", "in-progress", "planned", "blocked"];
const statusOrder = {
  done: 0,
  "in-progress": 1,
  planned: 2,
  blocked: 3
};

const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");
const statusInputs = [...document.querySelectorAll('input[name="status"]')];
const clearFiltersButton = document.getElementById("clearFilters");
const clearOverridesButton = document.getElementById("clearOverrides");
const resetAllButton = document.getElementById("resetAll");
const cardsContainer = document.getElementById("cards");
const statsContainer = document.getElementById("stats");
const resultSummary = document.getElementById("resultSummary");
const overrideSummary = document.getElementById("overrideSummary");
const exportPlanButton = document.getElementById("exportPlan");
const importPlanButton = document.getElementById("importPlan");
const importPlanFile = document.getElementById("importPlanFile");
const ioStatus = document.getElementById("ioStatus");

const state = {
  query: "",
  statusFilter: "all",
  sortMode: "priority-desc",
  overrides: loadOverrides()
};

function setIOStatus(message = "", type = "neutral") {
  ioStatus.textContent = message;
  ioStatus.classList.remove("success", "error");
  if (type === "success") {
    ioStatus.classList.add("success");
  } else if (type === "error") {
    ioStatus.classList.add("error");
  }
}

function loadOverrides() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveOverrides() {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.overrides));
}

function getCanonicalStatus(raw) {
  return typeof raw === "string" && STATUS_OPTIONS.includes(raw) ? raw : null;
}

function buildPlanPayload() {
  return {
    type: PLAN_EXPORT_TYPE,
    repository: "Hardik-S/G-52",
    generatedAt: new Date().toISOString(),
    defaultBranch: "main",
    milestoneCount: DEFAULT_MILESTONES.length,
    overrides: state.overrides
  };
}

function saveExportFile() {
  const payload = buildPlanPayload();
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  link.href = url;
  link.download = `g52-modern-plan-${stamp}.json`;
  link.style.position = "fixed";
  link.style.left = "-9999px";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  setIOStatus("Export complete. JSON downloaded locally.", "success");
}

function hydrateOverrides(rawOverrides) {
  const baseById = Object.fromEntries(DEFAULT_MILESTONES.map((item) => [item.id, item.status]));
  const nextOverrides = {};
  Object.entries(rawOverrides || {}).forEach(([rawId, rawStatus]) => {
    const id = Number(rawId);
    const status = getCanonicalStatus(rawStatus);
    if (!Number.isInteger(id) || !baseById[id] || !status) return;
    if (status !== baseById[id]) {
      nextOverrides[id] = status;
    }
  });
  state.overrides = nextOverrides;
}

function mergeOverridesFromPayload(payload) {
  if (!payload || typeof payload !== "object") {
    throw new Error("Invalid import file format.");
  }

  if (payload.overrides && typeof payload.overrides === "object") {
    hydrateOverrides(payload.overrides);
    return;
  }

  if (Array.isArray(payload.milestones)) {
    const mapped = Object.fromEntries(
      payload.milestones
        .filter((entry) => entry && Number.isInteger(Number(entry.id)))
        .map((entry) => [String(entry.id), entry.status])
    );
    hydrateOverrides(mapped);
    return;
  }

  throw new Error("Import file has no supported override payload.");
}

function readImportFile(file) {
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    try {
      const payload = JSON.parse(reader.result);
      mergeOverridesFromPayload(payload);
      saveOverrides();
      refresh();
      setIOStatus("Import complete. Local milestone changes updated.", "success");
    } catch (error) {
      setIOStatus(`Import failed: ${error.message}`, "error");
    }
  });
  reader.addEventListener("error", () => {
    setIOStatus("Import failed while reading the file.", "error");
  });
  reader.readAsText(file);
}

function handleImportClick() {
  importPlanFile.click();
}

function handleImportFile(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const isJson = file.type === "application/json" || file.name.toLowerCase().endsWith(".json");
  if (!isJson) {
    setIOStatus("Only JSON files are supported for import.", "error");
    event.target.value = "";
    return;
  }
  readImportFile(file);
  event.target.value = "";
}

function getMilestones() {
  return DEFAULT_MILESTONES.map((item) => {
    const override = state.overrides[item.id];
    return override ? { ...item, status: override } : item;
  });
}

function bySearch(item, q) {
  if (!q) return true;
  const hay = `${item.title} ${item.owner} ${item.ownerNotes} ${item.action}`.toLowerCase();
  return hay.includes(q.toLowerCase());
}

function buildChips(data, overridesCount) {
  const total = data.length;
  const done = data.filter((m) => m.status === "done").length;
  const inProgress = data.filter((m) => m.status === "in-progress").length;
  const planned = data.filter((m) => m.status === "planned").length;
  const blocked = data.filter((m) => m.status === "blocked").length;

  return [
    `<span class="chip">Total ${total}</span>`,
    `<span class="chip">Done ${done}</span>`,
    `<span class="chip">In progress ${inProgress}</span>`,
    `<span class="chip">Planned ${planned}</span>`,
    `<span class="chip">Blocked ${blocked}</span>`,
    `<span class="chip">Overrides ${overridesCount}</span>`
  ].join("");
}

function labelForStatus(status) {
  return status.replace("-", " ");
}

function statusButtonMarkup(id, currentStatus) {
  return STATUS_OPTIONS
    .map((value) => {
      const active = value === currentStatus;
      return `<button type="button" class="chip-button ${
        active ? "active" : ""
      }" data-status="${value}" data-id="${id}" aria-pressed="${active}">${labelForStatus(
      value
    )}</button>`;
    })
    .join("");
}

function render(data) {
  const filtered = data.filter((item) => {
    const statusMatch = state.statusFilter === "all" || item.status === state.statusFilter;
    return statusMatch && bySearch(item, state.query);
  });

  const sorted = sortItems(filtered, state.sortMode);
  const overrideCount = Object.keys(state.overrides).length;

  resultSummary.textContent = `${sorted.length} milestone${sorted.length === 1 ? "" : "s"} visible`;
  statsContainer.innerHTML = buildChips(data, overrideCount);
  overrideSummary.textContent = `Overrides: ${overrideCount}`;
  cardsContainer.innerHTML = "";

  for (const item of sorted) {
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <div class="card-header">
        <h3>${item.title}</h3>
        <span class="badge ${item.status}" aria-label="Status ${item.status}">${item.status}</span>
      </div>
      <div class="meta">
        <span class="badge priority">Priority ${item.priority}</span>
        <span>Owner: ${item.owner}</span>
      </div>
      <p><strong>Preserve goal:</strong> ${item.ownerNotes}</p>
      <p><strong>Extension in this surface:</strong> ${item.action}</p>
      <div class="card-actions" role="group" aria-label="Update status for ${item.title}">
        ${statusButtonMarkup(item.id, item.status)}
      </div>
    `;
    cardsContainer.appendChild(card);
  }
}

function sortItems(items, mode) {
  const copy = [...items];
  if (mode === "priority-desc") {
    return copy.sort((a, b) => b.priority - a.priority);
  }

  if (mode === "priority-asc") {
    return copy.sort((a, b) => a.priority - b.priority);
  }

  if (mode === "owner") {
    return copy.sort((a, b) => a.owner.localeCompare(b.owner));
  }

  return copy.sort((a, b) => statusOrder[a.status] - statusOrder[b.status]);
}

function setStatus(idRaw, nextStatus) {
  const status = getCanonicalStatus(nextStatus);
  if (!status) return;
  const id = Number(idRaw);
  const exists = DEFAULT_MILESTONES.find((item) => item.id === id);
  if (!exists) return;
  if (status !== exists.status) {
    state.overrides[id] = status;
  } else {
    delete state.overrides[id];
  }
  saveOverrides();
  setIOStatus(`Milestone ${id} status updated to ${status}.`, "success");
  refresh();
}

function clearOverrides() {
  state.overrides = {};
  window.localStorage.removeItem(STORAGE_KEY);
  setIOStatus("Local milestone overrides cleared.", "success");
  refresh();
}

function setStatusFilter(nextValue) {
  const input = statusInputs.find((node) => node.value === nextValue);
  if (!input) return;
  input.checked = true;
  state.statusFilter = nextValue;
  refresh();
}

function resetFilters() {
  state.query = "";
  state.sortMode = "priority-desc";
  state.statusFilter = "all";
  searchInput.value = "";
  sortSelect.value = state.sortMode;
  statusInputs.find((input) => input.value === "all").checked = true;
  refresh();
}

function applyInputState() {
  state.query = searchInput.value.trim();
  state.sortMode = sortSelect.value;
  state.statusFilter = statusInputs.find((radio) => radio.checked)?.value || "all";
}

function handleShortcut(event) {
  const targetTag = (event.target?.tagName || "").toLowerCase();
  const isTypingTarget = targetTag === "input" || targetTag === "textarea";

  if (event.key === "/" && !isTypingTarget) {
    event.preventDefault();
    searchInput.focus();
    return;
  }

  if (isTypingTarget && event.key !== "Escape") return;

  if (event.key === "Escape") {
    searchInput.value = "";
    state.query = "";
    refresh();
    return;
  }

  if (event.key.toLowerCase() === "r") {
    event.preventDefault();
    resetFilters();
    return;
  }

  if (event.key.toLowerCase() === "c") {
    event.preventDefault();
    clearOverrides();
    return;
  }

  if (["1", "2", "3", "4", "5"].includes(event.key)) {
    event.preventDefault();
    const quick = {
      1: "all",
      2: "done",
      3: "in-progress",
      4: "planned",
      5: "blocked"
    };
    setStatusFilter(quick[event.key]);
  }
}

function refresh() {
  applyInputState();
  const milestones = getMilestones();
  render(milestones);
}

cardsContainer.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-id][data-status]");
  if (!button) return;
  setStatus(button.dataset.id, button.dataset.status);
});

searchInput.addEventListener("input", refresh);
sortSelect.addEventListener("change", refresh);
statusInputs.forEach((input) => input.addEventListener("change", refresh));
clearFiltersButton.addEventListener("click", resetFilters);
clearOverridesButton.addEventListener("click", clearOverrides);
resetAllButton.addEventListener("click", resetFilters);
exportPlanButton.addEventListener("click", saveExportFile);
importPlanButton.addEventListener("click", handleImportClick);
importPlanFile.addEventListener("change", handleImportFile);
document.addEventListener("keydown", handleShortcut);

resetFilters();
