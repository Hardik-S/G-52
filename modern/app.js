const milestones = [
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
    owner: "Modernized path",
    title: "UX clarity pass",
    status: "planned",
    priority: 7,
    ownerNotes: "Improve readability on mobile with clearer hierarchy and status signals.",
    action: "Refine spacing, contrast, and keyboard focus visibility in a second pass."
  },
  {
    id: 5,
    owner: "Modernized path",
    title: "Deployment preview",
    status: "planned",
    priority: 6,
    ownerNotes: "Keep this as static HTML/CSS/JS so Vercel deploy remains straightforward.",
    action: "Add a Vercel deployment and smoke-check URL on next run."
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
const cardsContainer = document.getElementById("cards");
const statsContainer = document.getElementById("stats");
const resultSummary = document.getElementById("resultSummary");

function bySearch(item, q) {
  if (!q) return true;
  const hay = `${item.title} ${item.owner} ${item.ownerNotes} ${item.action}`.toLowerCase();
  return hay.includes(q.toLowerCase());
}

function buildChips(data) {
  const total = data.length;
  const done = data.filter((m) => m.status === "done").length;
  const inProgress = data.filter((m) => m.status === "in-progress").length;
  const planned = data.filter((m) => m.status === "planned").length;
  const blocked = data.filter((m) => m.status === "blocked").length;

  return `
    <span class="chip">Total ${total}</span>
    <span class="chip">Done ${done}</span>
    <span class="chip">In progress ${inProgress}</span>
    <span class="chip">Planned ${planned}</span>
    <span class="chip">Blocked ${blocked}</span>
  `;
}

function render(data) {
  resultSummary.textContent = `${data.length} milestone${data.length === 1 ? "" : "s"} visible`;
  cardsContainer.innerHTML = "";
  statsContainer.innerHTML = buildChips(milestones);

  for (const item of data) {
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

function refresh() {
  const query = searchInput.value.trim();
  const statusFilter = statusInputs.find((radio) => radio.checked)?.value || "all";
  const mode = sortSelect.value;

  const filtered = milestones.filter((item) => {
    const statusMatch = statusFilter === "all" || item.status === statusFilter;
    return statusMatch && bySearch(item, query);
  });

  const sorted = sortItems(filtered, mode);
  render(sorted);
}

statusInputs.forEach((input) => input.addEventListener("change", refresh));
searchInput.addEventListener("input", refresh);
sortSelect.addEventListener("change", refresh);

render(milestones);
