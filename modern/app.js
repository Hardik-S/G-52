const STORAGE_KEY = "legacy-rebuild-g52-overrides-v2";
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

const state = {
  query: "",
  statusFilter: "all",
  sortMode: "priority-desc",
  overrides: loadOverrides()
};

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
  const options = ["done", "in-progress", "planned", "blocked"];
  return options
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
  const id = Number(idRaw);
  const exists = DEFAULT_MILESTONES.find((item) => item.id === id);
  if (!exists) return;
  if (nextStatus !== exists.status) {
    state.overrides[id] = nextStatus;
  } else {
    delete state.overrides[id];
  }
  saveOverrides();
  refresh();
}

function clearOverrides() {
  state.overrides = {};
  window.localStorage.removeItem(STORAGE_KEY);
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
document.addEventListener("keydown", handleShortcut);

resetFilters();
