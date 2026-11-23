(() => {
  "use strict";

  const DATA = window.SHOT_MENU;
  if (!DATA || !Array.isArray(DATA.shots)) {
    document.getElementById("stats").textContent = "data.js 缺失，请运行 node tools/build-menu.mjs";
    return;
  }

  const ROLE_ORDER = ["opening", "entrance", "transition", "camera", "typography", "data", "ui", "emphasis", "ambient", "unspecified"];
  const ROLE_LABEL = {
    opening: "开场", entrance: "入场", transition: "转场", camera: "运镜",
    typography: "文字", data: "数据", ui: "界面", emphasis: "强调", ambient: "氛围",
    unspecified: "未分类",
  };
  const ASSET_LABEL = {
    image: "单图", "image-set": "多图", text: "文字", page: "页面",
    mixed: "混合", icons: "图标", data: "数据", ambient: "无需素材",
    unspecified: "未标注",
  };

  const STORAGE_KEY_SEL = "shot-menu-selection-v2";
  const STORAGE_KEY_LEGACY = "shot-menu-selection";
  const STORAGE_KEY_EP = "shot-menu-episode";
  const STORAGE_KEY_AUTOPLAY = "shot-menu-autoplay";

  const $ = (sel, root = document) => root.querySelector(sel);
  const grid = $("#grid");
  const empty = $("#empty");
  const rolesNav = $("#roles");
  const qInput = $("#q");
  const autoplayInput = $("#autoplay");
  const onlySelectedInput = $("#onlySelected");
  const tray = $("#tray");
  const drawer = $("#drawer");
  const orderList = $("#orderList");
  const toggleDrawerBtn = $("#toggleDrawer");
  const episodeInput = $("#episodeInput");
  const importBtn = $("#importBtn");
  const importFile = $("#importFile");
  const modal = $("#modal");
  const modalVideo = $("#modalVideo");
  const toast = $("#toast");

  const isMac = /mac/i.test(navigator.platform || navigator.userAgent || "");
  $("#shortcutKey").textContent = isMac ? "⌘K" : "Ctrl K";
  document.title = `本地动效菜谱 · ${DATA.count} 个镜头`;

  const byKey = new Map(DATA.shots.map((s) => [s.key, s]));
  const roleCounts = new Map();
  for (const s of DATA.shots) roleCounts.set(s.role, (roleCounts.get(s.role) || 0) + 1);
  const roles = [...roleCounts.keys()].sort((a, b) => {
    const ia = ROLE_ORDER.indexOf(a), ib = ROLE_ORDER.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
  });

  let query = "";
  let role = "all";
  let onlySelected = false;
  let autoplay = true;
  let drawerOpen = false;
  let activeModalKey = null;
  let modalSpeed = 1;
  let nextItemId = 1;
  /** @type {Array<{id: number, key: string, slot: string}>} */
  let selection = [];

  function makeItem(key, slot = "") {
    return { id: nextItemId++, key, slot: String(slot || "") };
  }

  // Restore state (with seamless migration from legacy string[] format).
  try {
    const rawV2 = localStorage.getItem(STORAGE_KEY_SEL);
    if (rawV2) {
      const parsed = JSON.parse(rawV2);
      if (Array.isArray(parsed)) {
        selection = parsed
          .map((it) => (typeof it === "string" ? makeItem(it) : makeItem(it?.key, it?.slot || it?.note || "")))
          .filter((it) => byKey.has(it.key));
      }
    } else {
      const legacy = JSON.parse(localStorage.getItem(STORAGE_KEY_LEGACY) || "[]");
      if (Array.isArray(legacy)) {
        selection = legacy.filter((k) => byKey.has(k)).map((k) => makeItem(k));
      }
    }
    autoplay = localStorage.getItem(STORAGE_KEY_AUTOPLAY) !== "0";
    episodeInput.value = localStorage.getItem(STORAGE_KEY_EP) || "";
  } catch {}
  autoplayInput.checked = autoplay;

  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
  const roleLabel = (r) => ROLE_LABEL[r] || r;
  const assetLabel = (a) => ASSET_LABEL[a] || a;
  const todayStr = () => new Date().toISOString().slice(0, 10);

  function indicesOfKey(key) {
    const out = [];
    for (let i = 0; i < selection.length; i++) {
      if (selection[i].key === key) out.push(i + 1);
    }
    return out;
  }

  /* ── render catalog ───────────────────────────────── */

  rolesNav.innerHTML = [
    `<button type="button" class="role-btn is-active" data-role="all">全部 <span class="n">${DATA.count}</span></button>`,
    ...roles.map((r) => `<button type="button" class="role-btn" data-role="${esc(r)}">${esc(roleLabel(r))} <span class="n">${roleCounts.get(r)}</span></button>`),
  ].join("");

  grid.innerHTML = DATA.shots.map((s) => {
    const dep = s.deps && s.deps.length
      ? `<span class="badge warn" title="${esc(s.deps.join("\n"))}">需纹理 ${s.deps.length}</span>`
      : "";
    const searchIndex = [
      s.key, s.card, s.role, roleLabel(s.role), s.category,
      s.asset, assetLabel(s.asset), s.hint, s.use, s.summary, s.frames, s.seconds,
    ].join(" ").toLowerCase();
    return `
      <article class="card" data-key="${esc(s.key)}" data-role="${esc(s.role)}" data-search="${esc(searchIndex)}">
        <div class="media" data-action="toggle-play" title="单击暂停/播放 · 双击放大预览">
          <video muted loop playsinline preload="none" data-src="${esc(s.video)}" aria-label="${esc(s.key)} 动效预览"></video>
          <div class="media-state">载入预览…</div>
          <button type="button" class="pick" data-action="pick" aria-pressed="false">
            <span class="tick" aria-hidden="true"></span>
            <span class="pick-label">选择</span>
          </button>
          <button type="button" class="zoom-btn" data-action="preview" aria-label="放大预览 ${esc(s.key)}">放大</button>
          <span class="play-badge">已暂停</span>
          <span class="duration">${s.frames ? s.frames + "f" : "?"} · ${s.seconds ? s.seconds + "s" : "?"}</span>
        </div>
        <div class="body">
          <div class="titleline">
            <h2 title="${esc(s.key)}">${esc(s.key)}</h2>
            <button type="button" class="copy-key" data-action="copy-key" aria-label="复制 ${esc(s.key)}">复制</button>
          </div>
          <p class="cardname">卡片 <b>${esc(s.card)}</b></p>
          <p class="hint" title="${esc(s.hint || "")}">${esc(s.hint || "—")}</p>
          <div class="meta">
            <span class="badge role">${esc(roleLabel(s.role))} · ${esc(s.role)}</span>
            <span class="badge">${esc(assetLabel(s.asset))}</span>
            ${dep}
          </div>
          <div class="links">
            <a href="${esc(s.card_md)}" target="_blank" rel="noreferrer">镜头卡 <code>.md</code></a>
            <a href="${esc(s.tsx)}" target="_blank" rel="noreferrer">源码 <code>${esc(s.tsx_name)}</code></a>
          </div>
        </div>
      </article>`;
  }).join("");

  const cards = [...grid.querySelectorAll(".card")];
  const cardByKey = new Map(cards.map((c) => [c.dataset.key, c]));

  /* ── filtering & playback ─────────────────────────── */

  const userPaused = new WeakSet();

  function pauseCard(card) {
    const v = card.querySelector("video");
    if (v && !v.paused) v.pause();
  }

  function ensureLoaded(card) {
    const v = card.querySelector("video");
    if (v && !v.dataset.loaded) {
      v.dataset.loaded = "1";
      v.src = v.dataset.src;
      v.load();
    }
    return v;
  }

  function syncVisiblePlayback() {
    if (activeModalKey || document.hidden) {
      for (const card of cards) pauseCard(card);
      return;
    }
    for (const card of cards) {
      if (card.hidden) { pauseCard(card); continue; }
      const r = card.getBoundingClientRect();
      const visibleH = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
      const ratio = r.height > 0 ? visibleH / r.height : 0;
      const v = card.querySelector("video");
      if (!v) continue;
      if (!autoplay) { v.pause(); continue; }
      if (ratio >= 0.3 && !userPaused.has(v)) {
        ensureLoaded(card);
        v.play().catch(() => {});
      } else if (ratio < 0.12) {
        v.pause();
      }
    }
  }

  function visibleCards() {
    return cards.filter((c) => !c.hidden);
  }

  function applyFilter() {
    const q = query.trim().toLowerCase();
    const terms = q ? q.split(/\s+/).filter(Boolean) : [];
    const selectedSet = new Set(selection.map((it) => it.key));
    let shown = 0;
    for (const card of cards) {
      const key = card.dataset.key;
      const okRole = role === "all" || card.dataset.role === role;
      const okQuery = terms.length === 0 || terms.every((t) => card.dataset.search.includes(t));
      const okSelected = !onlySelected || selectedSet.has(key);
      const ok = okRole && okQuery && okSelected;
      card.hidden = !ok;
      if (ok) shown++;
      else pauseCard(card);
    }
    empty.hidden = shown !== 0;
    const totalFramesAll = DATA.shots.reduce((n, s) => n + (s.frames || 0), 0);
    $("#resultCount").textContent = shown === cards.length
      ? `${cards.length} 个动效 · ${(totalFramesAll / DATA.fps).toFixed(1)}s 总素材`
      : `${shown} / ${cards.length} 个动效`;
    requestAnimationFrame(syncVisiblePlayback);
  }

  function setRole(next) {
    role = next;
    for (const b of rolesNav.querySelectorAll(".role-btn")) {
      b.classList.toggle("is-active", b.dataset.role === next);
    }
    applyFilter();
  }

  rolesNav.addEventListener("click", (e) => {
    const b = e.target.closest(".role-btn");
    if (b) setRole(b.dataset.role);
  });

  qInput.addEventListener("input", () => { query = qInput.value; applyFilter(); });

  onlySelectedInput.addEventListener("change", () => {
    onlySelected = onlySelectedInput.checked;
    applyFilter();
  });

  $("#reset").addEventListener("click", () => {
    qInput.value = ""; query = "";
    onlySelectedInput.checked = false; onlySelected = false;
    setRole("all");
  });

  const loadObserver = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      ensureLoaded(en.target);
      loadObserver.unobserve(en.target);
    }
  }, { rootMargin: "420px 0px" });

  const playObserver = new IntersectionObserver((entries) => {
    if (activeModalKey || document.hidden) return;
    for (const en of entries) {
      const card = en.target;
      const v = card.querySelector("video");
      if (!v) continue;
      if (!autoplay || card.hidden) { v.pause(); continue; }
      if (en.isIntersecting && en.intersectionRatio >= 0.32 && !userPaused.has(v)) {
        ensureLoaded(card);
        v.play().catch(() => {});
      } else if (!en.isIntersecting || en.intersectionRatio < 0.12) {
        v.pause();
      }
    }
  }, { threshold: [0, 0.12, 0.32, 0.6] });

  for (const card of cards) {
    loadObserver.observe(card);
    playObserver.observe(card);
    const media = card.querySelector(".media");
    const v = card.querySelector("video");
    v.addEventListener("loadeddata", () => media.classList.add("is-ready"));
    v.addEventListener("error", () => {
      media.classList.add("is-error");
      media.classList.remove("is-ready");
      media.querySelector(".media-state").textContent = "视频缺失";
    });
    v.addEventListener("play", () => card.classList.add("is-playing"));
    v.addEventListener("pause", () => card.classList.remove("is-playing"));
  }

  autoplayInput.addEventListener("change", () => {
    autoplay = autoplayInput.checked;
    try { localStorage.setItem(STORAGE_KEY_AUTOPLAY, autoplay ? "1" : "0"); } catch {}
    if (!autoplay) {
      for (const card of cards) pauseCard(card);
    } else {
      for (const card of cards) {
        const v = card.querySelector("video");
        if (v) userPaused.delete(v);
        card.classList.remove("is-paused-manual");
      }
      syncVisiblePlayback();
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      for (const card of cards) pauseCard(card);
      if (activeModalKey) modalVideo.pause();
    } else {
      syncVisiblePlayback();
    }
  });

  /* ── selection & ordering ─────────────────────────── */

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY_SEL, JSON.stringify(selection.map(({ key, slot }) => ({ key, slot }))));
      localStorage.setItem(STORAGE_KEY_EP, episodeInput.value.trim());
    } catch {}
  }

  function refreshAllCards() {
    const posMap = new Map();
    selection.forEach((it, idx) => {
      if (!posMap.has(it.key)) posMap.set(it.key, []);
      posMap.get(it.key).push(idx + 1);
    });
    for (const card of cards) {
      const positions = posMap.get(card.dataset.key) || [];
      const on = positions.length > 0;
      card.classList.toggle("is-selected", on);
      const btn = card.querySelector(".pick");
      btn.setAttribute("aria-pressed", String(on));
      btn.querySelector(".tick").textContent = on ? "✓" : "";
      btn.querySelector(".pick-label").textContent = on
        ? positions.map((n) => `#${n}`).join(", ")
        : "选择";
    }
  }

  function totalFramesSelected() {
    return selection.reduce((n, it) => n + (byKey.get(it.key)?.frames || 0), 0);
  }

  function renderOrderDrawer() {
    orderList.innerHTML = selection.map((it, idx) => {
      const s = byKey.get(it.key);
      return `
        <li class="order-row" draggable="true" data-index="${idx}" data-id="${it.id}">
          <span class="drag-handle" title="拖动调整顺序" aria-hidden="true">⠿</span>
          <span class="order-idx">#${idx + 1}</span>
          <div class="order-key-wrap">
            <div class="order-key" title="${esc(s.key)}">${esc(s.key)}</div>
            <div class="order-meta">${esc(roleLabel(s.role))} · ${s.frames ?? "?"}f (${s.seconds ?? "?"}s)</div>
          </div>
          <input type="text" class="slot-input" data-slot-id="${it.id}" value="${esc(it.slot)}"
            placeholder="口播段落/槽位备注（可选，如：开头钩子）" aria-label="第 ${idx + 1} 个镜头备注">
          <div class="row-ops">
            <button type="button" data-row-op="up" data-idx="${idx}" ${idx === 0 ? "disabled" : ""} title="上移">↑</button>
            <button type="button" data-row-op="down" data-idx="${idx}" ${idx === selection.length - 1 ? "disabled" : ""} title="下移">↓</button>
            <button type="button" data-row-op="dup" data-idx="${idx}" title="再加一次该动效">+1</button>
            <button type="button" data-row-op="del" data-idx="${idx}" class="del" title="移除">×</button>
          </div>
        </li>`;
    }).join("");
  }

  function setDrawerOpen(next) {
    drawerOpen = Boolean(next) && selection.length > 0;
    drawer.hidden = !drawerOpen;
    toggleDrawerBtn.setAttribute("aria-expanded", String(drawerOpen));
  }

  function updateSelectionUI({ rerenderDrawer = true } = {}) {
    const n = selection.length;
    tray.hidden = n === 0;
    if (n === 0) setDrawerOpen(false);
    const frames = totalFramesSelected();
    $("#selCount").textContent = n;
    $("#selFrames").textContent = `${frames}f`;
    $("#selTime").textContent = `${(frames / DATA.fps).toFixed(1)}s`;
    refreshAllCards();
    if (rerenderDrawer) renderOrderDrawer();
    if (activeModalKey) updateModalPickButton();
    if (onlySelected) applyFilter();
  }

  function togglePick(key) {
    const exists = selection.some((it) => it.key === key);
    if (exists) {
      selection = selection.filter((it) => it.key !== key);
    } else {
      selection.push(makeItem(key));
    }
    persist();
    updateSelectionUI();
  }

  function addShotAgain(key) {
    selection.push(makeItem(key));
    persist();
    updateSelectionUI();
    showToast(`已追加 #${selection.length} ${key}`);
  }

  toggleDrawerBtn.addEventListener("click", () => setDrawerOpen(!drawerOpen));
  $("#closeDrawer").addEventListener("click", () => setDrawerOpen(false));
  episodeInput.addEventListener("input", persist);

  orderList.addEventListener("input", (e) => {
    const inp = e.target.closest(".slot-input");
    if (!inp) return;
    const id = Number(inp.dataset.slotId);
    const item = selection.find((it) => it.id === id);
    if (item) {
      item.slot = inp.value;
      persist();
    }
  });

  orderList.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-row-op]");
    if (!btn) return;
    const idx = Number(btn.dataset.idx);
    const op = btn.dataset.rowOp;
    if (op === "up" && idx > 0) {
      [selection[idx - 1], selection[idx]] = [selection[idx], selection[idx - 1]];
    } else if (op === "down" && idx < selection.length - 1) {
      [selection[idx + 1], selection[idx]] = [selection[idx], selection[idx + 1]];
    } else if (op === "dup") {
      selection.splice(idx + 1, 0, makeItem(selection[idx].key));
    } else if (op === "del") {
      selection.splice(idx, 1);
    }
    persist();
    updateSelectionUI();
  });

  // Native drag-and-drop reorder inside drawer.
  let dragFromIdx = null;
  orderList.addEventListener("dragstart", (e) => {
    if (e.target.closest("input, button")) { e.preventDefault(); return; }
    const row = e.target.closest(".order-row");
    if (!row) return;
    dragFromIdx = Number(row.dataset.index);
    row.classList.add("is-dragging");
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(dragFromIdx));
  });
  orderList.addEventListener("dragover", (e) => {
    if (dragFromIdx === null) return;
    e.preventDefault();
    const row = e.target.closest(".order-row");
    for (const r of orderList.querySelectorAll(".order-row.is-over")) r.classList.remove("is-over");
    if (row && Number(row.dataset.index) !== dragFromIdx) row.classList.add("is-over");
  });
  orderList.addEventListener("drop", (e) => {
    if (dragFromIdx === null) return;
    e.preventDefault();
    const row = e.target.closest(".order-row");
    if (!row) return;
    const toIdx = Number(row.dataset.index);
    if (Number.isInteger(toIdx) && toIdx !== dragFromIdx) {
      const [moved] = selection.splice(dragFromIdx, 1);
      selection.splice(toIdx, 0, moved);
      persist();
      updateSelectionUI();
    }
    dragFromIdx = null;
  });
  orderList.addEventListener("dragend", () => {
    dragFromIdx = null;
    for (const r of orderList.querySelectorAll(".order-row")) r.classList.remove("is-dragging", "is-over");
  });

  /* ── grid interactions ────────────────────────────── */

  grid.addEventListener("click", (e) => {
    const actionEl = e.target.closest("[data-action]");
    const card = e.target.closest(".card");
    if (!card || !actionEl) return;
    const key = card.dataset.key;
    const action = actionEl.dataset.action;

    if (action === "pick") {
      e.preventDefault();
      togglePick(key);
      return;
    }
    if (action === "preview") {
      e.preventDefault();
      openModal(key);
      return;
    }
    if (action === "copy-key") {
      e.preventDefault();
      copyText(key, `已复制 ${key}`);
      return;
    }
    if (action === "toggle-play") {
      const v = ensureLoaded(card);
      if (!v) return;
      if (v.paused) {
        userPaused.delete(v);
        card.classList.remove("is-paused-manual");
        v.play().catch(() => {});
      } else {
        userPaused.add(v);
        card.classList.add("is-paused-manual");
        v.pause();
      }
    }
  });

  grid.addEventListener("dblclick", (e) => {
    if (e.target.closest("button, a")) return;
    const media = e.target.closest(".media");
    const card = e.target.closest(".card");
    if (media && card) openModal(card.dataset.key);
  });

  /* ── preview modal ────────────────────────────────── */

  function updateModalPickButton() {
    if (!activeModalKey) return;
    const positions = indicesOfKey(activeModalKey);
    const pickBtn = $("#modalPick");
    const againBtn = $("#modalAddAgain");
    if (positions.length) {
      pickBtn.textContent = `移出清单（当前 ${positions.map((n) => "#" + n).join(", ")}）`;
      againBtn.hidden = false;
    } else {
      pickBtn.textContent = "加入本期清单";
      againBtn.hidden = true;
    }
  }

  function openModal(key) {
    const s = byKey.get(key);
    if (!s) return;
    activeModalKey = key;
    for (const card of cards) pauseCard(card);
    document.body.classList.add("modal-open");
    modal.hidden = false;

    $("#modalTitle").textContent = s.key;
    $("#modalCard").textContent = `镜头卡 ${s.card} · ${s.frames ?? "?"}f (${s.seconds ?? "?"}s @${DATA.fps}fps)`;

    const badges = [
      `<span class="badge role">${esc(roleLabel(s.role))} · ${esc(s.role)}</span>`,
      `<span class="badge">${esc(assetLabel(s.asset))}</span>`,
      s.imports_fixtures ? `<span class="badge">依赖 _fixtures</span>` : "",
      s.deps?.length ? `<span class="badge warn">需纹理 ${s.deps.length}</span>` : "",
    ].filter(Boolean);
    $("#modalBadges").innerHTML = badges.join("");

    $("#modalHint").textContent = s.hint || "—";
    $("#modalUseBlock").hidden = !s.use;
    $("#modalUse").textContent = s.use || "";
    $("#modalSummaryBlock").hidden = !s.summary || s.summary === s.hint;
    $("#modalSummary").textContent = s.summary || "";
    $("#modalEnergyBlock").hidden = !s.energy;
    $("#modalEnergy").textContent = s.energy || "";

    $("#modalPaths").innerHTML = `
      <a href="${esc(s.card_md)}" target="_blank" rel="noreferrer">
        <span>镜头卡</span><code>${esc(s.repo_card_md)}</code>
      </a>
      <a href="${esc(s.tsx)}" target="_blank" rel="noreferrer">
        <span>TSX 源码</span><code>${esc(s.repo_tsx)}</code>
      </a>`;

    modalVideo.src = s.video;
    modalVideo.playbackRate = modalSpeed;
    modalVideo.play().catch(() => {});
    updateModalPickButton();
  }

  function closeModal() {
    if (!activeModalKey) return;
    activeModalKey = null;
    modalVideo.pause();
    modalVideo.removeAttribute("src");
    modalVideo.load();
    modal.hidden = true;
    document.body.classList.remove("modal-open");
    requestAnimationFrame(syncVisiblePlayback);
  }

  function stepModal(delta) {
    if (!activeModalKey) return;
    const list = visibleCards().map((c) => c.dataset.key);
    const pool = list.length ? list : DATA.shots.map((s) => s.key);
    const idx = pool.indexOf(activeModalKey);
    const nextIdx = idx < 0 ? 0 : (idx + delta + pool.length) % pool.length;
    openModal(pool[nextIdx]);
  }

  modal.addEventListener("click", (e) => {
    if (e.target.closest("[data-modal-close]")) closeModal();
  });
  $("#modalPrev").addEventListener("click", () => stepModal(-1));
  $("#modalNext").addEventListener("click", () => stepModal(1));
  $("#modalPick").addEventListener("click", () => { if (activeModalKey) togglePick(activeModalKey); });
  $("#modalAddAgain").addEventListener("click", () => { if (activeModalKey) addShotAgain(activeModalKey); });
  $("#modalCopyKey").addEventListener("click", () => {
    if (activeModalKey) copyText(activeModalKey, `已复制 ${activeModalKey}`);
  });
  modal.querySelectorAll(".speed-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      modalSpeed = Number(btn.dataset.speed) || 1;
      modalVideo.playbackRate = modalSpeed;
      modal.querySelectorAll(".speed-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
    });
  });

  document.addEventListener("keydown", (e) => {
    if (activeModalKey) {
      if (e.key === "Escape") { e.preventDefault(); closeModal(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); stepModal(-1); }
      else if (e.key === "ArrowRight") { e.preventDefault(); stepModal(1); }
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault(); qInput.focus(); qInput.select();
    } else if (e.key === "Escape") {
      if (document.activeElement === qInput) {
        qInput.value = ""; query = ""; applyFilter(); qInput.blur();
      } else if (drawerOpen) {
        setDrawerOpen(false);
      }
    }
  });

  /* ── copy / export / import ───────────────────────── */

  let toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2400);
  }

  async function copyText(value, label) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = value;
      ta.style.cssText = "position:fixed;opacity:0;pointer-events:none";
      document.body.append(ta);
      ta.select();
      try { document.execCommand("copy"); } catch {}
      ta.remove();
    }
    showToast(label || "已复制");
  }

  function orderedKeys() {
    return selection.map((it) => it.key);
  }

  function episodeSlug() {
    const raw = episodeInput.value.trim();
    return raw || `ep-${todayStr()}`;
  }

  function exportJson() {
    const frames = totalFramesSelected();
    return {
      episode: episodeSlug(),
      fps: DATA.fps,
      resolution: DATA.resolution,
      libraryRevision: DATA.libraryRevision,
      totalFrames: frames,
      totalSeconds: Number((frames / DATA.fps).toFixed(2)),
      pickCommand: selection.length ? `node menu/pick.mjs ${orderedKeys().join(" ")}` : "",
      shots: selection.map((it, idx) => {
        const s = byKey.get(it.key);
        return {
          order: idx + 1,
          key: s.key,
          ...(it.slot.trim() ? { slot: it.slot.trim() } : {}),
          card: s.card,
          role: s.role,
          asset: s.asset,
          frames: s.frames,
          seconds: s.seconds,
          tsx: s.repo_tsx,
          card_md: s.repo_card_md,
        };
      }),
    };
  }

  function exportTxt() {
    const frames = totalFramesSelected();
    const lines = [
      `# 本期动效点菜单 · ${episodeSlug()}`,
      `# 共 ${selection.length} 个镜头 · ${(frames / DATA.fps).toFixed(1)}s (${frames}f @${DATA.fps}fps)`,
      `# 调用命令: node menu/pick.mjs --file <本文件路径>`,
      "",
      ...selection.map((it, idx) => {
        const slot = it.slot.trim();
        return `${idx + 1}. ${it.key}${slot ? ` | ${slot}` : ""}`;
      }),
      "",
    ];
    return lines.join("\n");
  }

  function exportAgentPrompt() {
    const frames = totalFramesSelected();
    const listLines = selection.map((it, idx) => {
      const s = byKey.get(it.key);
      const slot = it.slot.trim() ? ` —— 对应口播/段落：${it.slot.trim()}` : "";
      return `${idx + 1}. \`${s.key}\`（${roleLabel(s.role)} · ${assetLabel(s.asset)} · ${s.frames ?? "?"}f）${slot}`;
    });
    return [
      `本期视频（${episodeSlug()}）已选定以下 ${selection.length} 个动效镜头（按顺序，总计 ${(frames / DATA.fps).toFixed(1)}s / ${frames}f @${DATA.fps}fps）：`,
      "",
      ...listLines,
      "",
      `请先运行取菜命令获取精准路径：`,
      `\`node menu/pick.mjs ${orderedKeys().join(" ")}\``,
      "",
      `严格遵循 AGENTS.md：只读上面输出对应的镜头卡 .md 和 .tsx，复制到本期工程中仅替换文字/图片/品牌色/数据，绝不改动上游 video-shotcraft-main/ 源码，也绝不修改原有 durationInFrames、easing、stagger、hold 与相机关键帧。`,
    ].join("\n");
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function safeFileSlug(name) {
    return name.replace(/[\\/:*?"<>|\s]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "") || todayStr();
  }

  $("#copyPrompt").addEventListener("click", () => {
    copyText(exportAgentPrompt(), `已复制智能体点菜指令（${selection.length} 个镜头）`);
  });

  $("#copyCmd").addEventListener("click", () => {
    copyText(`node menu/pick.mjs ${orderedKeys().join(" ")}`, "已复制点菜命令");
  });

  $("#copyKeys").addEventListener("click", () => {
    copyText(orderedKeys().join("\n"), `已复制 ${selection.length} 个镜头名`);
  });

  $("#downloadJson").addEventListener("click", () => {
    const fn = `selection-${safeFileSlug(episodeSlug())}.json`;
    downloadFile(fn, JSON.stringify(exportJson(), null, 2) + "\n", "application/json");
    showToast(`已下载 ${fn}`);
  });

  $("#downloadTxt").addEventListener("click", () => {
    const fn = `selection-${safeFileSlug(episodeSlug())}.txt`;
    downloadFile(fn, exportTxt(), "text/plain;charset=utf-8");
    showToast(`已下载 ${fn}`);
  });

  $("#clear").addEventListener("click", () => {
    selection = [];
    persist();
    updateSelectionUI();
    showToast("已清空选择");
  });

  importBtn.addEventListener("click", () => importFile.click());
  importFile.addEventListener("change", async () => {
    const file = importFile.files?.[0];
    importFile.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      let imported = [];
      let ep = "";
      if (text.trimStart().startsWith("{")) {
        const spec = JSON.parse(text);
        ep = spec.episode || "";
        imported = (spec.shots || []).map((s) => (
          typeof s === "string"
            ? { key: s, slot: "" }
            : { key: s.key, slot: s.slot || s.note || "" }
        ));
      } else {
        for (const rawLine of text.split(/\r?\n/)) {
          const line = rawLine.trim();
          if (!line || line.startsWith("#") || line.startsWith("//")) continue;
          const cleaned = line.replace(/^(?:#?\d+[.)、:\s]+)+/, "").trim();
          const pipeIdx = cleaned.indexOf("|");
          const left = (pipeIdx >= 0 ? cleaned.slice(0, pipeIdx) : cleaned).trim();
          const right = pipeIdx >= 0 ? cleaned.slice(pipeIdx + 1).trim() : "";
          const keyToken = left.split(/\s+/)[0];
          const inlineNote = left.slice(keyToken.length).trim();
          if (keyToken) imported.push({ key: keyToken, slot: [inlineNote, right].filter(Boolean).join(" · ") });
        }
      }
      const valid = imported.filter((it) => byKey.has(it.key)).map((it) => makeItem(it.key, it.slot));
      const skipped = imported.length - valid.length;
      if (!valid.length) {
        showToast("未识别到有效的动效 key");
        return;
      }
      selection = valid;
      if (ep) episodeInput.value = ep;
      persist();
      updateSelectionUI();
      setDrawerOpen(true);
      showToast(skipped ? `已导入 ${valid.length} 个镜头（忽略 ${skipped} 个未知项）` : `已导入 ${valid.length} 个镜头`);
    } catch {
      showToast("导入失败：请确认是有效的 selection.json 或 .txt");
    }
  });

  /* ── boot ─────────────────────────────────────────── */

  $("#stats").textContent =
    `${DATA.count} 个本地动效 · 库版本 ${DATA.libraryRevision} · ${DATA.fps}fps · ${DATA.resolution}`;
  updateSelectionUI();
  applyFilter();
})();
