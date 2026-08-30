/* ============================================================
   EvoLuzon — content.js
   Renders every data-driven section (Explore, Fossil Gallery,
   Timeline, Learning Modules, Compare, Reflection) from the
   content defined in data.js.
   ============================================================ */

/* ============================================================
   EXPLORE — now powered by the first-person 3D cave.
   See js/explore3d.js for the Three.js scene itself. What
   stays here is the shared "info card" opener that both the
   3D hotspots and (previously) the 2D scene use, so there's
   only ever one popup component on the whole site.
   ============================================================ */
function openInfoOverlay({ eyebrow, title, body, prompt }){
  const overlay = document.getElementById("info-card-overlay");
  const card = document.getElementById("info-card-content");
  card.innerHTML = `
    <button class="close-btn" aria-label="Close">✕</button>
    ${eyebrow ? `<span class="eyebrow">${eyebrow}</span>` : ""}
    <h3>${title}</h3>
    <p>${body}</p>
    ${prompt ? `<div class="reflect-prompt"><strong>Think about it:</strong> ${prompt}</div>` : ""}
  `;
  overlay.classList.add("is-open");
  card.querySelector(".close-btn").addEventListener("click", closeInfoOverlay);
  document.getElementById("info-card").focus();
}

function closeInfoOverlay(){
  document.getElementById("info-card-overlay").classList.remove("is-open");
  // The 3D cave unlocks pointer controls before showing this overlay
  // (so the cursor is actually visible/usable) — re-lock on close.
  if(typeof Explore3D !== "undefined" && Explore3D.modalOpen){
    Explore3D.modalOpen = false;
    Explore3D.controls?.lock();
  }
}

/* ============================================================
   SHARED FOSSIL PROGRESS
   One source of truth for "has this fossil been examined,"
   used by the Fossil Gallery flip cards AND by artifact
   inspection inside the 3D cave — so XP and the Researcher
   badge can never be double-tracked or fall out of sync.
   ============================================================ */
function markFossilSeen(id, opts = {}){
  if(EvoState.seenFossils.has(id)) return false;
  EvoState.seenFossils.add(id);
  addXP(opts.xp ?? 8, opts.reason ?? "Examined a fossil");
  updateFossilCardVisual(id);
  if(EvoState.seenFossils.size === EVOLUZON_DATA.fossils.length){
    awardBadge("researcher");
  }
  saveProgress();
  return true;
}

function updateFossilCardVisual(id){
  const card = document.querySelector(`.fossil-card[data-id="${id}"]`);
  if(card) card.classList.add("is-known");
}

/* ============================================================
   FOSSIL GALLERY — flip cards
   ============================================================ */
function renderFossilGallery(){
  const grid = document.getElementById("fossil-grid");
  if(!grid) return;

  grid.innerHTML = EVOLUZON_DATA.fossils.map(f => `
    <div class="fossil-card reveal ${EvoState.seenFossils.has(f.id) ? "is-known" : ""}" data-id="${f.id}" tabindex="0" role="button"
         aria-label="Flip card: ${f.name}">
      <div class="fossil-card-inner">
        <div class="fossil-face fossil-face-front">
          <div class="fossil-icon" aria-hidden="true">${f.icon}</div>
          <h3>${f.name}</h3>
          <p class="flip-hint">Click or press Enter to examine →</p>
          <span class="known-ribbon">✓ Examined in cave</span>
        </div>
        <div class="fossil-face fossil-face-back">
          <h4>Description</h4><p>${f.description}</p>
          <h4>Scientific Importance</h4><p>${f.importance}</p>
          <h4>Discovery</h4><p>${f.discovery}</p>
          <h4>Function</h4><p>${f.function}</p>
        </div>
      </div>
    </div>
  `).join("");

  grid.querySelectorAll(".fossil-card").forEach(card => {
    const flip = () => {
      card.classList.toggle("is-flipped");
      markFossilSeen(card.dataset.id);
    };
    card.addEventListener("click", flip);
    card.addEventListener("keydown", (e) => {
      if(e.key === "Enter" || e.key === " "){ e.preventDefault(); flip(); }
    });
  });
}

/* ============================================================
   EVOLUTION TIMELINE
   ============================================================ */
function renderTimeline(){
  const scroller = document.getElementById("timeline-scroller");
  const detail = document.getElementById("timeline-detail");
  if(!scroller) return;

  scroller.innerHTML = EVOLUZON_DATA.timeline.map((t, i) => `
    ${i > 0 ? '<div class="timeline-connector" aria-hidden="true" style="align-self:center; width:40px;"></div>' : ""}
    <div class="timeline-node reveal" data-id="${t.id}" tabindex="0" role="button" aria-expanded="false">
      <span class="t-years">${t.years}</span>
      <h3>${t.name}</h3>
      <p class="t-region">${t.region}</p>
    </div>
  `).join("");

  const nodes = scroller.querySelectorAll(".timeline-node");
  nodes.forEach(node => {
    const open = () => {
      nodes.forEach(n => n.classList.remove("is-active"));
      node.classList.add("is-active");
      const t = EVOLUZON_DATA.timeline.find(x => x.id === node.dataset.id);
      detail.innerHTML = `
        <span class="eyebrow">${t.years}</span>
        <h3>${t.name}</h3>
        <p>${t.summary}</p>
        <p><strong style="color:var(--gold)">Migration &amp; range:</strong> ${t.migration}</p>
        <div class="map-placeholder"><!-- Replace with a real migration-route map graphic -->
          🗺️ Migration map placeholder — ${t.region}
        </div>
      `;
      detail.classList.add("is-open");

      if(!EvoState.seenTimelineNodes.has(t.id)){
        EvoState.seenTimelineNodes.add(t.id);
        addXP(6, `Studied ${t.name}`);
        if(EvoState.seenTimelineNodes.size === EVOLUZON_DATA.timeline.length){
          awardBadge("archaeologist");
        }
      }
    };
    node.addEventListener("click", open);
    node.addEventListener("keydown", (e) => {
      if(e.key === "Enter" || e.key === " "){ e.preventDefault(); open(); }
    });
  });
}

/* ============================================================
   LEARNING MODULES — accordion
   ============================================================ */
function renderModules(){
  const wrap = document.getElementById("modules-accordion");
  if(!wrap) return;

  wrap.innerHTML = EVOLUZON_DATA.modules.map((m, i) => `
    <div class="accordion-item reveal" data-index="${i}">
      <button class="accordion-trigger" aria-expanded="false">
        <span>${m.title}</span>
        <span class="plus" aria-hidden="true">+</span>
      </button>
      <div class="accordion-panel">
        <div class="accordion-panel-inner"><p>${m.body}</p></div>
      </div>
    </div>
  `).join("");

  wrap.querySelectorAll(".accordion-item").forEach(item => {
    const trigger = item.querySelector(".accordion-trigger");
    const panel = item.querySelector(".accordion-panel");
    trigger.addEventListener("click", () => {
      const isOpen = item.classList.contains("is-open");
      wrap.querySelectorAll(".accordion-item").forEach(other => {
        other.classList.remove("is-open");
        other.querySelector(".accordion-trigger").setAttribute("aria-expanded", "false");
        other.querySelector(".accordion-panel").style.maxHeight = null;
      });
      if(!isOpen){
        item.classList.add("is-open");
        trigger.setAttribute("aria-expanded", "true");
        panel.style.maxHeight = panel.scrollHeight + "px";
      }
    });
  });
}

/* ============================================================
   COMPARE — Homo sapiens vs Homo luzonensis slider
   ============================================================ */
function renderCompare(){
  const wrap = document.getElementById("compare-wrap");
  if(!wrap) return;
  const { left, right } = EVOLUZON_DATA.compare;
  const rows = ["height","brain","hands","feet","diet","toolUse"];
  const rowLabels = { height:"Body height", brain:"Cranial capacity", hands:"Hands", feet:"Feet", diet:"Diet", toolUse:"Tool use" };

  wrap.innerHTML = `
    <div class="compare-header">
      <h3 class="name-left">${left.name}</h3>
      <input type="range" min="0" max="100" value="50" class="compare-slider" id="compare-slider" aria-label="Comparison emphasis slider">
      <h3 class="name-right">${right.name}</h3>
    </div>
    <div class="compare-rows">
      ${rows.map(r => `
        <div class="compare-row">
          <div class="compare-cell left">${left[r]}</div>
          <span class="compare-row-label">${rowLabels[r]}</span>
          <div class="compare-cell right">${right[r]}</div>
        </div>
      `).join("")}
    </div>
  `;

  const slider = document.getElementById("compare-slider");
  const leftCells = wrap.querySelectorAll(".compare-cell.left");
  const rightCells = wrap.querySelectorAll(".compare-cell.right");
  slider.addEventListener("input", () => {
    const v = Number(slider.value) / 100;
    leftCells.forEach(c => c.style.opacity = String(0.35 + (1 - v) * 0.65));
    rightCells.forEach(c => c.style.opacity = String(0.35 + v * 0.65));
  });
}

/* ============================================================
   REFLECTION JOURNAL (Reflective Observation)
   Saved to localStorage — this is a downloadable local site,
   not a Claude-hosted artifact, so browser storage is fine here.
   ============================================================ */
function initReflection(){
  const wrap = document.getElementById("reflection-journal");
  if(!wrap) return;
  const prompts = [
    "What surprised you most about Homo luzonensis?",
    "What fossil evidence best supports this being a distinct species?",
    "Why does reaching an island like Luzon matter for the story of human migration?"
  ];
  const KEY = "evoluzon_reflections_v1";
  let saved = {};
  try{ saved = JSON.parse(localStorage.getItem(KEY) || "{}"); }catch(e){ saved = {}; }

  wrap.innerHTML = prompts.map((q, i) => `
    <div class="reflect-q reveal">
      <label for="reflect-${i}">${q}</label>
      <textarea id="reflect-${i}" placeholder="Type your thoughts…">${saved[i] || ""}</textarea>
      <div class="save-note" id="reflect-note-${i}"></div>
    </div>
  `).join("");

  prompts.forEach((_, i) => {
    const textarea = document.getElementById(`reflect-${i}`);
    const note = document.getElementById(`reflect-note-${i}`);
    let timer;
    textarea.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        saved[i] = textarea.value;
        try{ localStorage.setItem(KEY, JSON.stringify(saved)); }catch(e){}
        note.textContent = "Saved ✓";
        if(textarea.value.trim().length > 0) addXP(2, "Reflected on the evidence");
        clearTimeout(note._fade);
        note._fade = setTimeout(() => note.textContent = "", 1800);
      }, 700);
    });
  });
}
