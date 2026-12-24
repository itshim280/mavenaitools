const STORAGE_KEY = "maven_ai_tools_unlocked";
const FOLLOW_URL = "https://x.com/intent/follow?screen_name=big_maven1";
const FILTERS = ["All", "Video", "Image", "Local", "Online", "Free", "Audio", "LLM"];

const statsEl = document.getElementById("stats");
const gateEl = document.getElementById("gate");
const directoryEl = document.getElementById("directory");
const step1El = document.getElementById("step-1");
const step2El = document.getElementById("step-2");
const step1Status = document.getElementById("step-1-status");
const followStep = document.getElementById("follow-step");
const postInput = document.getElementById("post-url");
const pasteBtn = document.getElementById("paste-btn");
const verifyBtn = document.getElementById("verify-btn");
const urlMsg = document.getElementById("url-msg");
const searchInput = document.getElementById("search");
const filtersEl = document.getElementById("filters");
const countEl = document.getElementById("count");
const groupsEl = document.getElementById("groups");
const emptyEl = document.getElementById("empty");
const previewEl = document.getElementById("preview");

let step1Done = false;
let followArmed = false;
let followTimer = 0;
let activeFilter = "All";
let verifying = false;

function readUnlocked() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function saveUnlocked() {
  try {
    localStorage.setItem(STORAGE_KEY, "1");
  } catch {
    // Private mode can block storage; the session still unlocks in memory.
  }
}

function computeStats() {
  return {
    total: TOOLS.length,
    video: TOOLS.filter((tool) => tool.badges.includes("Video")).length,
    local: TOOLS.filter((tool) => tool.local).length,
    fullyFree: TOOLS.filter((tool) => tool.fullyFree).length,
  };
}

function renderStats() {
  const stats = computeStats();
  const chips = [
    [stats.total, "Total tools"],
    [stats.video, "Video"],
    [stats.local, "Local PC"],
    [stats.fullyFree, "Fully free"],
  ];
  statsEl.replaceChildren(
    ...chips.map(([value, label]) => {
      const chip = document.createElement("div");
      chip.className = "stat";
      const strong = document.createElement("strong");
      strong.textContent = String(value);
      const span = document.createElement("span");
      span.textContent = label;
      chip.append(strong, span);
      return chip;
    })
  );
}

function isValidPostUrl(raw) {
  const value = String(raw || "").trim();
  if (!value) return false;
  let parsed;
  try {
    parsed = new URL(value.includes("://") ? value : `https://${value}`);
  } catch {
    return false;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
  const host = parsed.hostname.replace(/^www\./i, "").toLowerCase();
  if (!["x.com", "twitter.com", "mobile.x.com", "mobile.twitter.com"].includes(host)) {
    return false;
  }
  const parts = parsed.pathname.split("/").filter(Boolean);
  if (parts.length < 3) return false;
  if (parts[0].toLowerCase() !== "big_maven1") return false;
  if (parts[1].toLowerCase() !== "status") return false;
  return /^\d+$/.test(parts[2]);
}

function setStep1Done() {
  if (step1Done) return;
  step1Done = true;
  followArmed = false;
  window.clearTimeout(followTimer);
  step1El.classList.add("is-done");
  step2El.classList.remove("is-locked");
  step1Status.textContent = "Step 1 complete. Paste a post link next.";
  step1Status.classList.add("is-ok");
  postInput.disabled = false;
  pasteBtn.disabled = false;
  updateVerifyState();
}

function armFollowCheck() {
  followArmed = true;
  window.clearTimeout(followTimer);
  followTimer = window.setTimeout(() => {
    if (followArmed) setStep1Done();
  }, 2500);
}

function maybeCompleteFollow() {
  if (followArmed && document.visibilityState === "visible") {
    setStep1Done();
  }
}

function updateVerifyState() {
  const valid = isValidPostUrl(postInput.value);
  verifyBtn.disabled = !step1Done || !valid || verifying;
  if (!postInput.value.trim()) {
    urlMsg.textContent = "";
    urlMsg.className = "field-msg";
    return;
  }
  if (valid) {
    urlMsg.textContent = "That looks like a valid @big_maven1 post link.";
    urlMsg.className = "field-msg is-ok";
  } else {
    urlMsg.textContent = "Paste a status link from @big_maven1, such as x.com/big_maven1/status/123.";
    urlMsg.className = "field-msg is-error";
  }
}

async function pasteFromClipboard() {
  try {
    const text = await navigator.clipboard.readText();
    postInput.value = text.trim();
    updateVerifyState();
    postInput.focus();
  } catch {
    urlMsg.textContent = "Clipboard access was blocked. Paste the link into the field yourself.";
    urlMsg.className = "field-msg is-error";
    postInput.focus();
  }
}

function syncTopbarHeight() {
  const topbar = document.querySelector(".topbar");
  if (!topbar) return;
  document.documentElement.style.setProperty("--topbar-h", `${topbar.offsetHeight}px`);
}

function scrollDirectoryIntoView() {
  const topbar = document.querySelector(".topbar");
  const offset = (topbar ? topbar.offsetHeight : 69) + 8;
  const top = directoryEl.getBoundingClientRect().top + window.scrollY - offset;
  window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
}

function unlockDirectory() {
  saveUnlocked();
  gateEl.hidden = true;
  directoryEl.hidden = false;
  directoryEl.classList.add("is-ready");
  renderDirectory();
  scrollDirectoryIntoView();
}

function verifyAndUnlock() {
  if (!step1Done || !isValidPostUrl(postInput.value) || verifying) return;
  verifying = true;
  verifyBtn.disabled = true;
  verifyBtn.textContent = "Verifying…";
  window.setTimeout(() => {
    verifying = false;
    verifyBtn.textContent = "Verify & Unlock Tools";
    unlockDirectory();
  }, 1000);
}

function matchesFilter(tool, filter) {
  if (filter === "All") return true;
  return tool.badges.includes(filter);
}

function matchesSearch(tool, query) {
  if (!query) return true;
  const haystack = [tool.name, tool.blurb, tool.kind, tool.category, tool.badges.join(" ")]
    .join(" ")
    .toLowerCase();
  return haystack.includes(query);
}

function createCard(tool, preview) {
  const card = document.createElement(preview ? "div" : "a");
  card.className = "card";
  if (!preview) {
    card.href = tool.url;
    card.target = "_blank";
    card.rel = "noopener noreferrer";
  }

  const top = document.createElement("div");
  top.className = "card-top";
  const title = document.createElement("h3");
  title.textContent = tool.name;
  const kind = document.createElement("span");
  kind.className = "kind";
  kind.textContent = tool.kind;
  top.append(title, kind);

  const blurb = document.createElement("p");
  blurb.textContent = tool.blurb;

  const badges = document.createElement("div");
  badges.className = "badges";
  tool.badges.forEach((badge) => {
    const chip = document.createElement("span");
    chip.className = "badge";
    chip.textContent = badge;
    badges.append(chip);
  });

  const link = document.createElement("span");
  link.className = "card-link";
  link.textContent = "Open tool";

  card.append(top, blurb, badges, link);
  return card;
}

function renderFilters() {
  filtersEl.replaceChildren(
    ...FILTERS.map((filter) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `pill${filter === activeFilter ? " is-active" : ""}`;
      button.textContent = filter;
      button.setAttribute("aria-pressed", filter === activeFilter ? "true" : "false");
      button.addEventListener("click", () => {
        activeFilter = filter;
        renderFilters();
        renderDirectory();
      });
      return button;
    })
  );
}

function renderPreview() {
  const sample = TOOLS.slice(0, 9);
  previewEl.replaceChildren(...sample.map((tool) => createCard(tool, true)));
}

function renderDirectory() {
  const query = searchInput.value.trim().toLowerCase();
  const visible = TOOLS.filter(
    (tool) => matchesFilter(tool, activeFilter) && matchesSearch(tool, query)
  );
  countEl.textContent = `${visible.length} shown`;
  emptyEl.hidden = visible.length > 0;

  const fragments = CATEGORIES.map((category) => {
    const tools = visible.filter((tool) => tool.category === category.id);
    if (!tools.length) return null;
    const section = document.createElement("section");
    section.className = "group";
    const heading = document.createElement("h2");
    heading.textContent = category.label;
    const grid = document.createElement("div");
    grid.className = "cards";
    tools.forEach((tool) => grid.append(createCard(tool)));
    section.append(heading, grid);
    return section;
  }).filter(Boolean);

  groupsEl.replaceChildren(...fragments);
}

function bindGate() {
  followStep.addEventListener("click", armFollowCheck);
  document.addEventListener("visibilitychange", maybeCompleteFollow);
  window.addEventListener("focus", maybeCompleteFollow);
  window.addEventListener("pageshow", maybeCompleteFollow);
  postInput.addEventListener("input", updateVerifyState);
  pasteBtn.addEventListener("click", pasteFromClipboard);
  verifyBtn.addEventListener("click", verifyAndUnlock);
  postInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") verifyAndUnlock();
  });
}

function bindDirectory() {
  searchInput.addEventListener("input", renderDirectory);
}

function init() {
  syncTopbarHeight();
  window.addEventListener("resize", syncTopbarHeight);
  renderStats();
  renderPreview();
  renderFilters();
  bindGate();
  bindDirectory();
  if (readUnlocked()) {
    gateEl.hidden = true;
    directoryEl.hidden = false;
    renderDirectory();
  }
}

init();
