(function () {
  "use strict";

  const DATA = window.REUNION_DATA;
  const STORAGE_KEY = "reunion_2027_shortlist_v2";
  const DEFAULT_SHORTLIST = ["wingon-ajhop05m", "egl-htjkhk07", "miramar-jsss06"];

  const state = {
    selectedAgency: "all",
    selectedRegion: "all",
    selectedDays: "all",
    selectedTheme: "all",
    syncedRegions: null, // Optional array when synced from Step 2 multi-select
    syncedDays: null, // Optional array when synced from Step 1 multi-select
    priceMode: "allIn", // "allIn" | "base"
    sortBy: "brosFit",
    searchQuery: "",
    shortlistIds: loadShortlist(),
    pollStage: "stage1", // "stage1" | "stage2" | "stage3"
    whatsappMode: "native", // "native" | "text"
    funnelDateIds: ["may12-6d", "may13-5d", "may20-67d"],
    includeFlexibleDateOpt: true,
    funnelRegionIds: ["hokuriku", "kyushu", "hokkaido"],
    organizerNote: "",
    lastCopiedKey: ""
  };

  function loadShortlist() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("reunion_2027_shortlist_v1");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter((id) => DATA.tours.some((t) => t.id === id)).slice(0, 4);
        }
      }
    } catch (_) {
      // Ignore storage errors
    }
    return DEFAULT_SHORTLIST.slice();
  }

  function saveShortlist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.shortlistIds));
    } catch (_) {
      // Ignore storage errors
    }
  }

  function hydrateFromUrlParams() {
    try {
      const params = new URLSearchParams(window.location.search);
      const stageParam = params.get("stage");
      if (stageParam && ["stage1", "stage2", "stage3"].includes(stageParam)) {
        state.pollStage = stageParam;
      }
      const daysParam = params.get("days");
      if (daysParam) {
        const daysArr = daysParam
          .split(",")
          .map((d) => Number(d.trim()))
          .filter((d) => [5, 6, 7].includes(d));
        if (daysArr.length === 1) {
          state.selectedDays = String(daysArr[0]);
        } else if (daysArr.length > 1 && daysArr.length < 3) {
          state.syncedDays = daysArr;
        }
      }
      const regionParam = params.get("region");
      if (regionParam) {
        const regArr = regionParam
          .split(",")
          .map((r) => r.trim())
          .filter((r) => DATA.regions.some((rg) => rg.id === r));
        if (regArr.length === 1) {
          state.selectedRegion = regArr[0];
          state.funnelRegionIds = regArr;
        } else if (regArr.length > 1 && regArr.length < DATA.regions.length) {
          state.syncedRegions = regArr;
          state.funnelRegionIds = regArr;
        }
      }
      const picksParam = params.get("picks");
      if (picksParam) {
        const pickArr = picksParam
          .split(",")
          .map((id) => id.trim())
          .filter((id) => DATA.tours.some((t) => t.id === id))
          .slice(0, 4);
        if (pickArr.length > 0) {
          state.shortlistIds = pickArr;
        }
      }
    } catch (_) {
      // Ignore invalid query strings
    }
  }

  function formatHkd(amount) {
    return "HK$" + Number(amount).toLocaleString("en-HK");
  }

  function formatShortK(amount) {
    const val = Number(amount);
    return "$" + (val / 1000).toFixed(1).replace(/\.0$/, "") + "k";
  }

  function clipStr(str, maxLen) {
    const chars = Array.from(String(str));
    if (chars.length <= maxLen) return String(str);
    return chars.slice(0, maxLen - 1).join("") + "…";
  }

  function getTourDisplayPrice(tour) {
    return state.priceMode === "allIn"
      ? tour.basePriceHkd + tour.extraFeesEstimateHkd
      : tour.basePriceHkd;
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      toast.classList.remove("show");
    }, 2400);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function renderMayCalendar() {
    const container = document.getElementById("may-calendar-grid");
    if (!container) return;

    const dows = ["日", "一", "二", "三", "四", "五", "六"];
    const days = [
      { label: "25/4", cls: "muted", note: "4月" },
      { label: "26/4", cls: "muted", note: "" },
      { label: "27/4", cls: "muted", note: "" },
      { label: "28/4", cls: "muted", note: "" },
      { label: "29/4", cls: "golden-week", note: "日本GW開始" },
      { label: "30/4", cls: "golden-week", note: "日本黃金週" },
      { label: "1", cls: "golden-week", note: "HK勞動節(六)" },

      { label: "2", cls: "golden-week", note: "日本GW" },
      { label: "3", cls: "golden-week", note: "日憲法日" },
      { label: "4", cls: "golden-week", note: "日綠之日" },
      { label: "5", cls: "golden-week", note: "日兒童日" },
      { label: "6", cls: "", note: "GW結束" },
      { label: "7", cls: "", note: "" },
      { label: "8", cls: "", note: "" },

      { label: "9", cls: "", note: "" },
      { label: "10", cls: "", note: "" },
      { label: "11", cls: "", note: "可起步" },
      { label: "12", cls: "prime-window", note: "方案B出發" },
      { label: "13", cls: "hk-holiday", note: "佛誕(紅日)" },
      { label: "14", cls: "prime-window", note: "請AL" },
      { label: "15", cls: "prime-window", note: "週末" },

      { label: "16", cls: "prime-window", note: "週末" },
      { label: "17", cls: "prime-window", note: "方案B返港" },
      { label: "18", cls: "", note: "" },
      { label: "19", cls: "", note: "" },
      { label: "20", cls: "prime-window", note: "錯峰出發" },
      { label: "21", cls: "prime-window", note: "金怡週五" },
      { label: "22", cls: "prime-window", note: "錯峰" },

      { label: "23", cls: "prime-window", note: "錯峰" },
      { label: "24", cls: "prime-window", note: "錯峰" },
      { label: "25", cls: "prime-window", note: "錯峰" },
      { label: "26", cls: "prime-window", note: "7天返港" },
      { label: "27", cls: "", note: "" },
      { label: "28", cls: "", note: "" },
      { label: "29", cls: "", note: "" },

      { label: "30", cls: "", note: "" },
      { label: "31", cls: "", note: "" },
      { label: "1/6", cls: "muted", note: "6月" },
      { label: "2/6", cls: "muted", note: "" },
      { label: "3/6", cls: "muted", note: "" },
      { label: "4/6", cls: "muted", note: "" },
      { label: "5/6", cls: "muted", note: "" }
    ];

    const dowHtml = dows.map((d) => `<div class="cal-dow">${d}</div>`).join("");
    const cellHtml = days
      .map(
        (d) => `
        <div class="cal-cell ${d.cls}">
          <span class="cal-day-num">${escapeHtml(d.label)}</span>
          <span class="cal-note">${escapeHtml(d.note)}</span>
        </div>`
      )
      .join("");
    container.innerHTML = dowHtml + cellHtml;
  }

  function renderDateWindows() {
    const container = document.getElementById("date-windows-stack");
    if (!container) return;
    container.innerHTML = DATA.dateWindows
      .map(
        (w) => `
        <article class="window-card ${escapeHtml(w.type)}">
          <div class="window-top">
            <span class="window-badge">${escapeHtml(w.badge)}</span>
            <span class="window-formula">${escapeHtml(w.leaveFormula)}</span>
          </div>
          <h3 class="window-title">${escapeHtml(w.title)}</h3>
          <p class="window-dates tabular">${escapeHtml(w.dateRange)}${w.altRange ? " ｜ " + escapeHtml(w.altRange) : ""}</p>
          <p class="window-desc">${escapeHtml(w.weatherAndSeason)} ${escapeHtml(w.recommendation)}</p>
        </article>`
      )
      .join("");
  }

  function renderAgencies() {
    const tbody = document.getElementById("agencies-table-body");
    if (!tbody) return;
    tbody.innerHTML = DATA.agencies
      .map(
        (a) => `
        <tr>
          <td class="agency-name-cell">
            <strong>${escapeHtml(a.name)}</strong>
            <span>${escapeHtml(a.enName)} · ${escapeHtml(a.licenseNo)}</span>
          </td>
          <td>${escapeHtml(a.positioning)}</td>
          <td>${escapeHtml(a.airlines)}</td>
          <td>${escapeHtml(a.tipAndTaxPolicy)}</td>
          <td>${escapeHtml(a.may2027Status)}</td>
          <td>${escapeHtml(a.charterSupport)}</td>
          <td>
            <a class="btn btn-outline btn-sm" href="${escapeHtml(a.url)}" target="_blank" rel="noopener noreferrer">前往官網 ↗</a>
          </td>
        </tr>`
      )
      .join("");
  }

  function renderTips() {
    const grid = document.getElementById("tips-grid");
    if (!grid) return;
    grid.innerHTML = DATA.reunionTips
      .map(
        (tip) => `
        <article class="tip-card">
          <div class="tip-num">TIP ${escapeHtml(tip.num)}</div>
          <h3>${escapeHtml(tip.title)}</h3>
          <p>${escapeHtml(tip.body)}</p>
        </article>`
      )
      .join("");
  }

  function getFilteredTours() {
    const q = state.searchQuery.trim().toLowerCase();
    const filtered = DATA.tours.filter((t) => {
      if (state.selectedAgency !== "all" && t.agencyId !== state.selectedAgency) return false;
      if (state.selectedRegion !== "all" && t.regionGroup !== state.selectedRegion) return false;
      if (state.syncedRegions && !state.syncedRegions.includes(t.regionGroup)) return false;
      if (state.selectedDays !== "all" && String(t.days) !== String(state.selectedDays)) return false;
      if (state.syncedDays && !state.syncedDays.includes(t.days)) return false;
      if (state.selectedTheme !== "all" && !t.themeTags.includes(state.selectedTheme)) return false;
      if (q) {
        const hay = [
          t.agencyName,
          t.code,
          t.title,
          t.region,
          t.whyForBros,
          t.themeTags.join(" "),
          t.highlights.join(" ")
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      if (state.sortBy === "priceAsc") return getTourDisplayPrice(a) - getTourDisplayPrice(b);
      if (state.sortBy === "priceDesc") return getTourDisplayPrice(b) - getTourDisplayPrice(a);
      if (state.sortBy === "daysAsc") return a.days - b.days || b.brosFitScore - a.brosFitScore;
      return b.brosFitScore - a.brosFitScore || getTourDisplayPrice(a) - getTourDisplayPrice(b);
    });

    return filtered;
  }

  function renderTours() {
    const grid = document.getElementById("tours-grid");
    const countEl = document.getElementById("results-count");
    if (!grid || !countEl) return;

    const tours = getFilteredTours();
    const syncNotes = [];
    if (state.syncedDays && state.syncedDays.length > 0) {
      syncNotes.push(`${state.syncedDays.join("/")}天`);
    }
    if (state.syncedRegions && state.syncedRegions.length > 0) {
      const regNames = state.syncedRegions
        .map((id) => DATA.regions.find((r) => r.id === id)?.label)
        .filter(Boolean);
      syncNotes.push(regNames.join("・"));
    }
    const syncSuffix = syncNotes.length > 0 ? `（已套用漏斗條件：${syncNotes.join(" × ")}）` : "";
    countEl.textContent = `顯示 ${tours.length} / ${DATA.tours.length} 個適合 43 歲男同學會的 5–7 天日本團${syncSuffix}`;

    if (tours.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <h3>找不到符合條件的旅行團</h3>
          <p>試試清除部份篩選條件或更換關鍵字（例如「立山」、「九州」、「北海道」、「自由活動」）。</p>
          <button type="button" class="btn btn-primary" id="btn-empty-reset">重設所有篩選</button>
        </div>`;
      const resetBtn = document.getElementById("btn-empty-reset");
      if (resetBtn) resetBtn.addEventListener("click", resetAllFilters);
      return;
    }

    grid.innerHTML = tours
      .map((tour) => {
        const isShortlisted = state.shortlistIds.includes(tour.id);
        const displayPrice = getTourDisplayPrice(tour);
        const priceLabel =
          state.priceMode === "allIn"
            ? tour.extraFeesEstimateHkd === 0
              ? "真正一價全包 (已包稅及小費)"
              : "連稅及小費落樓估算價"
            : "旅行社網頁標價 (起)";
        const priceSub =
          tour.extraFeesEstimateHkd === 0
            ? "零額外稅費／小費"
            : state.priceMode === "allIn"
            ? `網頁標價 ${formatHkd(tour.basePriceHkd)} + 稅費小費約 ${formatHkd(tour.extraFeesEstimateHkd)}`
            : `稅項及小費另加約 ${formatHkd(tour.extraFeesEstimateHkd)}`;

        return `
        <article class="tour-card ${isShortlisted ? "shortlisted" : ""}" id="card-${escapeHtml(tour.id)}">
          <div>
            <div class="tour-card-top">
              <div class="tour-agency-row">
                <span class="agency-pill">${escapeHtml(tour.agencyName)}</span>
                <span class="tour-code">${escapeHtml(tour.code)}</span>
                <span class="days-badge tabular">${tour.days}天 · ${escapeHtml(tour.region)}</span>
              </div>
              <span class="fit-score tabular" title="43歲男同學會契合度評分">男團 ${tour.brosFitScore}/100</span>
            </div>

            <h3 class="tour-title">${escapeHtml(tour.title)}</h3>
            <div class="tour-status-line">📅 ${escapeHtml(tour.may2027Status)}</div>

            <div class="tour-price-box">
              <div>
                <span class="price-label">${escapeHtml(priceLabel)}</span>
                <span class="price-main tabular">${formatHkd(displayPrice)}<small style="font-size:0.75em;font-weight:600;"> 起</small></span>
              </div>
              <div class="price-sub tabular">${escapeHtml(priceSub)}</div>
            </div>

            <div class="tour-tags">
              ${tour.themeTags.map((tag) => `<span class="theme-tag">#${escapeHtml(tag)}</span>`).join("")}
              ${tour.onsenNights > 0 ? `<span class="theme-tag">♨️ ${tour.onsenNights}晚溫泉</span>` : ""}
              ${tour.freeDays > 0 ? `<span class="theme-tag">🍺 ${tour.freeDays}日自由活動</span>` : ""}
            </div>

            <ul class="tour-highlights">
              ${tour.highlights.slice(0, 3).map((h) => `<li>${escapeHtml(h)}</li>`).join("")}
            </ul>

            <p class="bros-verdict"><strong>兄弟點評：</strong>${escapeHtml(tour.whyForBros)}</p>
          </div>

          <div class="tour-card-actions">
            <button type="button" class="btn btn-outline btn-sm" id="btn-detail-${escapeHtml(tour.id)}" data-detail-id="${escapeHtml(tour.id)}">查看詳情</button>
            <button type="button" class="btn ${isShortlisted ? "btn-vermilion" : "btn-primary"} btn-sm" id="btn-shortlist-${escapeHtml(tour.id)}" data-shortlist-id="${escapeHtml(tour.id)}">
              ${isShortlisted ? "✓ 已入候選名單" : "+ 加入投票候選"}
            </button>
            <a class="btn btn-ghost btn-sm" href="${escapeHtml(tour.officialUrl)}" target="_blank" rel="noopener noreferrer" aria-label="前往 ${escapeHtml(tour.agencyName)} ${escapeHtml(tour.code)} 官網">官網 ↗</a>
          </div>
        </article>`;
      })
      .join("");

    grid.querySelectorAll("[data-detail-id]").forEach((btn) => {
      btn.addEventListener("click", () => openTourModal(btn.getAttribute("data-detail-id")));
    });
    grid.querySelectorAll("[data-shortlist-id]").forEach((btn) => {
      btn.addEventListener("click", () => toggleShortlist(btn.getAttribute("data-shortlist-id")));
    });
  }

  function renderArchetypes() {
    document.querySelectorAll("[data-archetype-tour]").forEach((card) => {
      card.addEventListener("click", () => {
        openTourModal(card.getAttribute("data-archetype-tour"));
      });
    });
  }

  function openTourModal(tourId) {
    const tour = DATA.tours.find((t) => t.id === tourId);
    const dialog = document.getElementById("tour-detail-modal");
    const body = document.getElementById("tour-detail-body");
    const titleEl = document.getElementById("tour-detail-title");
    const subEl = document.getElementById("tour-detail-sub");
    if (!tour || !dialog || !body || !titleEl || !subEl) return;

    const allIn = tour.basePriceHkd + tour.extraFeesEstimateHkd;
    const isShortlisted = state.shortlistIds.includes(tour.id);

    subEl.textContent = `${tour.agencyName} · ${tour.code} · ${tour.days}天 · ${tour.region} · 男團契合度 ${tour.brosFitScore}/100`;
    titleEl.textContent = tour.title;

    body.innerHTML = `
      <div class="modal-section">
        <div class="tour-price-box">
          <div>
            <span class="price-label">落樓全包估算價（連稅及小費）</span>
            <span class="price-main tabular">${formatHkd(allIn)} 起</span>
          </div>
          <div class="price-sub tabular">
            網頁標價：${formatHkd(tour.basePriceHkd)} 起<br/>
            稅項燃油及小費估算：${tour.extraFeesEstimateHkd === 0 ? "已全包 ($0)" : "+ " + formatHkd(tour.extraFeesEstimateHkd)}
          </div>
        </div>
        <p style="font-size:0.84rem;color:var(--ink-secondary);margin:8px 0 0;">${escapeHtml(tour.feeNote)}</p>
      </div>

      <div class="modal-section">
        <h4>2027年5月成團及適用狀態</h4>
        <p style="margin:0;font-size:0.9rem;">${escapeHtml(tour.may2027Status)}</p>
      </div>

      <div class="modal-section">
        <h4>重點行程亮點</h4>
        <ul class="tour-highlights" style="font-size:0.9rem;">
          ${tour.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}
        </ul>
      </div>

      <div class="modal-section">
        <h4>點解適合 43 歲中學同學會？</h4>
        <p class="bros-verdict" style="margin:0;font-size:0.9rem;">${escapeHtml(tour.whyForBros)}</p>
      </div>

      <div class="modal-section">
        <h4>報團前實話實說（注意事項）</h4>
        <div class="caveat-box">${escapeHtml(tour.caveat)}</div>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:flex-end;margin-top:20px;">
        <button type="button" class="btn ${isShortlisted ? "btn-vermilion" : "btn-primary"}" id="modal-toggle-shortlist">
          ${isShortlisted ? "從投票候選名單移除" : "+ 加入 WhatsApp 投票候選"}
        </button>
        <a class="btn btn-outline" href="${escapeHtml(tour.officialUrl)}" target="_blank" rel="noopener noreferrer">前往旅行社官網查看 ↗</a>
      </div>
    `;

    const modalBtn = document.getElementById("modal-toggle-shortlist");
    if (modalBtn) {
      modalBtn.addEventListener("click", () => {
        toggleShortlist(tour.id);
        openTourModal(tour.id);
      });
    }

    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute("open", "open");
    }
  }

  function toggleShortlist(tourId) {
    const idx = state.shortlistIds.indexOf(tourId);
    if (idx >= 0) {
      state.shortlistIds.splice(idx, 1);
      showToast("已從候選名單移除");
    } else {
      if (state.shortlistIds.length >= 4) {
        showToast("最終決選候選最多可選 4 個團（請先移除一個）");
        return;
      }
      state.shortlistIds.push(tourId);
      showToast("已加入投票候選名單");
    }
    saveShortlist();
    renderTours();
    renderFunnelAndPoll();
  }

  /* ---- 3-Stage Broad-to-Deep Funnel Logic ---- */

  function getFunnelAllowedDays() {
    if (state.funnelDateIds.length === 0) return [5, 6, 7];
    const set = new Set();
    state.funnelDateIds.forEach((id) => {
      const item = DATA.funnelDates.find((d) => d.id === id);
      if (item) item.daysAllowed.forEach((day) => set.add(day));
    });
    return Array.from(set).sort((a, b) => a - b);
  }

  function getRegionMatchStats(regionId, allowedDays) {
    const matches = DATA.tours.filter(
      (t) => t.regionGroup === regionId && allowedDays.includes(t.days)
    );
    if (matches.length === 0) return { count: 0, minAllIn: 0, maxAllIn: 0 };
    const prices = matches.map((t) => t.basePriceHkd + t.extraFeesEstimateHkd);
    return {
      count: matches.length,
      minAllIn: Math.min(...prices),
      maxAllIn: Math.max(...prices)
    };
  }

  function getFunnelNarrowedTours() {
    const allowedDays = getFunnelAllowedDays();
    const useRegions = state.funnelRegionIds.length > 0
      ? state.funnelRegionIds
      : DATA.regions.map((r) => r.id);

    return DATA.tours
      .filter((t) => allowedDays.includes(t.days) && useRegions.includes(t.regionGroup))
      .sort((a, b) => b.brosFitScore - a.brosFitScore || (a.basePriceHkd + a.extraFeesEstimateHkd) - (b.basePriceHkd + b.extraFeesEstimateHkd));
  }

  function buildShareableFilteredUrl() {
    const base = DATA.meta.liveUrl;
    const params = new URLSearchParams();
    const allowedDays = getFunnelAllowedDays();
    params.set("stage", state.pollStage);
    if (allowedDays.length > 0 && allowedDays.length < 3) {
      params.set("days", allowedDays.join(","));
    }
    if (state.pollStage !== "stage1" && state.funnelRegionIds.length > 0 && state.funnelRegionIds.length < DATA.regions.length) {
      params.set("region", state.funnelRegionIds.join(","));
    }
    if (state.pollStage === "stage3" && state.shortlistIds.length > 0) {
      params.set("picks", state.shortlistIds.join(","));
    }
    const qs = params.toString();
    return `${base}${qs ? "?" + qs : ""}#catalog`;
  }

  function buildStagePollData() {
    const allowedDays = getFunnelAllowedDays();
    const daysText = allowedDays.join("/") + "天";
    const note = state.organizerNote.trim();
    const noteSuffix = note ? `（${note}）` : "";
    const shareUrl = buildShareableFilteredUrl();

    if (state.pollStage === "stage1") {
      const selectedDates = DATA.funnelDates.filter((d) => state.funnelDateIds.includes(d.id));
      const rawOpts = selectedDates.map((d) => d.pollOption);
      if (state.includeFlexibleDateOpt) {
        rawOpts.push("以上檔期我都夾到（跟大隊）");
      }
      const options = Array.from(new Set(rawOpts)).map((o) => clipStr(o, 100));
      const question = clipStr(`🗓️【2027年5月日本同學會】第一輪：先夾邊段日子出發？(可多選)${noteSuffix}`, 255);

      const textLines = [
        `🇯🇵 *2027年5月 日本同學會｜第一輪投票：先夾日期* ${noteSuffix}`,
        `👨🏻 對象：43歲全男班（已避開 4/29–5/5 日本黃金週，5/13 佛誕請假最抵）`,
        "",
        "請大家先投邊段時間請到假：",
        ...(options.length > 0
          ? options.map((opt, i) => `${["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣"][i] || i + 1 + "."} ${opt}`)
          : ["（請先於 Step 1 勾選至少 1 個出發檔期）"]),
        "",
        "👇 *Reply 號碼（可多選）+ 順手講定想不想 5天 / 6天 / 7天！*",
        `🔗 五月請假月曆及五大旅行社總覽：`,
        shareUrl
      ];

      const companionMessage = [
        `📊 我開咗第一輪「2027年5月出發日期」投票，請大家揀可以請假嘅日子！`,
        `🔗 5月請假攻略（佛誕請3放6）＋五大社總覽：`,
        shareUrl
      ].join("\n");

      return {
        stageLabel: "第一輪：日期與天數投票",
        question,
        options,
        textMessage: textLines.join("\n"),
        companionMessage,
        shareUrl
      };
    }

    if (state.pollStage === "stage2") {
      const targetRegions = state.funnelRegionIds.length > 0
        ? DATA.regions.filter((r) => state.funnelRegionIds.includes(r.id))
        : DATA.regions;

      const options = Array.from(
        new Set(
          targetRegions.map((r) => {
            const stats = getRegionMatchStats(r.id, allowedDays);
            const statTag = stats.count > 0 ? ` (${stats.count}團 ${formatShortK(stats.minAllIn)}起)` : "";
            return clipStr(`${r.pollLabel}${statTag}`, 100);
          })
        )
      );
      const question = clipStr(`📍【2027年5月同學會】第二輪(${daysText})：最想去日本邊區？(可多選)${noteSuffix}`, 255);

      const textLines = [
        `🇯🇵 *2027年5月 日本同學會｜第二輪投票：揀心水地區* ${noteSuffix}`,
        `📅 已收窄天數：${daysText} 精選團`,
        "",
        "按上面天數篩出各地區落樓估算參考（已計稅及小費）：",
        ...options.map((opt, i) => `${["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣"][i] || i + 1 + "."} ${opt}`),
        "",
        "👇 *Reply 心水地區號碼（可多選），過半數後即開第三輪揀最終旅行團！*",
        `🔗 已幫大家濾好【${daysText}】嘅地區行程對比：`,
        shareUrl
      ];

      const companionMessage = [
        `📊 第二輪「揀地區」投票已開！以下連結已幫大家按【${daysText}】濾好合資格團俾大家參考：`,
        shareUrl
      ].join("\n");

      return {
        stageLabel: `第二輪：地區投票（${daysText}）`,
        question,
        options,
        textMessage: textLines.join("\n"),
        companionMessage,
        shareUrl
      };
    }

    // Stage 3: Final Tour Poll
    const selectedTours = state.shortlistIds
      .map((id) => DATA.tours.find((t) => t.id === id))
      .filter(Boolean);

    const options = Array.from(
      new Set(
        selectedTours.map((t) => {
          const allIn = t.basePriceHkd + t.extraFeesEstimateHkd;
          const hook = t.highlights[0].replace(/【[^】]+】/g, "").trim();
          const baseOption = `${t.agencyName} ${t.code}｜${t.days}天${t.region}｜約${formatShortK(allIn)}｜${hook}`;
          return clipStr(baseOption, 100);
        })
      )
    );

    const regLabels = state.funnelRegionIds
      .map((id) => DATA.regions.find((r) => r.id === id)?.label)
      .filter(Boolean)
      .join("/");
    const question = clipStr(`🏆【2027年5月同學會】第三輪決選：邊個團最正？(可多選)${noteSuffix}`, 255);

    const textLines = [
      `🇯🇵 *2027年5月 日本同學會｜第三輪最終決選* ${noteSuffix}`,
      `📅 鎖定方向：${daysText}${regLabels ? " · " + regLabels : ""}`,
      ""
    ];

    if (selectedTours.length === 0) {
      textLines.push("（請先喺 Step 3 勾選 2–4 個最終候選旅行團）");
    } else {
      const numEmojis = ["1️⃣", "2️⃣", "3️⃣", "4️⃣"];
      selectedTours.forEach((t, idx) => {
        const allIn = t.basePriceHkd + t.extraFeesEstimateHkd;
        const feeTag = t.extraFeesEstimateHkd === 0 ? "一價全包" : `連稅小費估算約 ${formatHkd(allIn)}`;
        textLines.push(`${numEmojis[idx] || idx + 1 + "."} *${t.agencyName} (${t.code})｜${t.days}天【${t.region}】*`);
        textLines.push(`   ${t.title}`);
        textLines.push(`   💰 標價 ${formatHkd(t.basePriceHkd)} 起（${feeTag}）`);
        textLines.push(`   ✨ ${t.highlights[0]}`);
        textLines.push("");
      });
    }

    textLines.push("👇 *請大家投最終心水（可多選）+ 報雙床定單人房：*");
    textLines.push("🔗 查看以上候選團完整行程及並排比較：");
    textLines.push(shareUrl);

    const companionMessage = [
      `🏆 已進入第三輪「最終旅行團決選」！請睇完詳細行程後上去原生投票撳掣：`,
      shareUrl
    ].join("\n");

    return {
      stageLabel: "第三輪：最終旅行團決選",
      question,
      options,
      textMessage: textLines.join("\n"),
      companionMessage,
      shareUrl
    };
  }

  function renderFunnelAndPoll() {
    const allowedDays = getFunnelAllowedDays();
    const narrowedTours = getFunnelNarrowedTours();
    const selectedTours = state.shortlistIds
      .map((id) => DATA.tours.find((t) => t.id === id))
      .filter(Boolean);

    // 1. Update Stepper Tabs & Summaries
    const daysBadgeStr = allowedDays.join(" / ") + " 天";
    const s1Sum = document.getElementById("stage1-summary");
    const s2Sum = document.getElementById("stage2-summary");
    const s3Sum = document.getElementById("stage3-summary");
    if (s1Sum) s1Sum.textContent = `已揀 ${state.funnelDateIds.length} 個檔期（${daysBadgeStr}）`;
    if (s2Sum) {
      const regText = state.funnelRegionIds.length > 0
        ? state.funnelRegionIds.map((id) => DATA.regions.find((r) => r.id === id)?.label).filter(Boolean).join("・")
        : "全部地區";
      s2Sum.textContent = `${regText}（共 ${narrowedTours.length} 團符合）`;
    }
    if (s3Sum) s3Sum.textContent = `已入決選 ${selectedTours.length}/4 團`;

    document.querySelectorAll("[data-poll-stage]").forEach((tab) => {
      const isAct = tab.getAttribute("data-poll-stage") === state.pollStage;
      tab.classList.toggle("active", isAct);
      tab.setAttribute("aria-selected", isAct ? "true" : "false");
    });

    const step1El = document.getElementById("funnel-step-1");
    const step2El = document.getElementById("funnel-step-2");
    const step3El = document.getElementById("funnel-step-3");
    if (step1El) step1El.classList.toggle("hidden", state.pollStage !== "stage1");
    if (step2El) step2El.classList.toggle("hidden", state.pollStage !== "stage2");
    if (step3El) step3El.classList.toggle("hidden", state.pollStage !== "stage3");

    const step1Badge = document.getElementById("step1-days-badge");
    const step2Badge = document.getElementById("step2-scope-badge");
    const step3Badge = document.getElementById("step3-match-badge");
    if (step1Badge) step1Badge.textContent = `已鎖定：${daysBadgeStr}`;
    if (step2Badge) step2Badge.textContent = `承接天數：${daysBadgeStr}`;
    if (step3Badge) step3Badge.textContent = `符合條件：${narrowedTours.length} 團（已選 ${selectedTours.length}/4）`;

    // 2. Render Step 1 Dates Checkboxes
    const datesList = document.getElementById("funnel-dates-list");
    if (datesList) {
      datesList.innerHTML = DATA.funnelDates
        .map((d) => {
          const checked = state.funnelDateIds.includes(d.id);
          return `
          <label class="funnel-check-item ${checked ? "checked" : ""}">
            <input type="checkbox" data-funnel-date="${escapeHtml(d.id)}" ${checked ? "checked" : ""} />
            <div class="funnel-check-body">
              <span class="funnel-check-title">${escapeHtml(d.label)}</span>
              <span class="funnel-check-sub">對應行程天數：${d.daysAllowed.join(" / ")} 天</span>
            </div>
          </label>`;
        })
        .join("");

      datesList.querySelectorAll("[data-funnel-date]").forEach((chk) => {
        chk.addEventListener("change", () => {
          const id = chk.getAttribute("data-funnel-date");
          if (chk.checked) {
            if (!state.funnelDateIds.includes(id)) state.funnelDateIds.push(id);
          } else {
            state.funnelDateIds = state.funnelDateIds.filter((x) => x !== id);
          }
          renderFunnelAndPoll();
        });
      });
    }

    const flexChk = document.getElementById("chk-date-flexible");
    const flexLbl = document.getElementById("lbl-date-flexible");
    if (flexChk) flexChk.checked = state.includeFlexibleDateOpt;
    if (flexLbl) flexLbl.classList.toggle("checked", state.includeFlexibleDateOpt);

    // 3. Render Step 2 Regions Checkboxes with Live Tour Counts
    const regionsList = document.getElementById("funnel-regions-list");
    if (regionsList) {
      regionsList.innerHTML = DATA.regions
        .map((r) => {
          const checked = state.funnelRegionIds.includes(r.id);
          const stats = getRegionMatchStats(r.id, allowedDays);
          const subText = stats.count > 0
            ? `符合【${daysBadgeStr}】共 ${stats.count} 團 · 落樓估算 ${formatHkd(stats.minAllIn)} – ${formatHkd(stats.maxAllIn)}`
            : `目前所選天數 (${daysBadgeStr}) 暫無此區路線`;
          return `
          <label class="funnel-check-item ${checked ? "checked" : ""}">
            <input type="checkbox" data-funnel-region="${escapeHtml(r.id)}" ${checked ? "checked" : ""} />
            <div class="funnel-check-body">
              <span class="funnel-check-title">${escapeHtml(r.pollLabel)}</span>
              <span class="funnel-check-sub tabular">${escapeHtml(subText)}</span>
            </div>
          </label>`;
        })
        .join("");

      regionsList.querySelectorAll("[data-funnel-region]").forEach((chk) => {
        chk.addEventListener("change", () => {
          const id = chk.getAttribute("data-funnel-region");
          if (chk.checked) {
            if (!state.funnelRegionIds.includes(id)) state.funnelRegionIds.push(id);
          } else {
            state.funnelRegionIds = state.funnelRegionIds.filter((x) => x !== id);
          }
          renderFunnelAndPoll();
        });
      });
    }

    // 4. Render Step 3 Narrowed Tours List
    const narrowedEl = document.getElementById("funnel-narrowed-tours");
    if (narrowedEl) {
      if (narrowedTours.length === 0) {
        narrowedEl.innerHTML = `<p style="margin:0;color:var(--ink-muted);font-size:0.86rem;">目前 Step 1 天數與 Step 2 地區組合暫無符合團，請返回上一步放寬日期或地區。</p>`;
      } else {
        narrowedEl.innerHTML = narrowedTours
          .map((t) => {
            const checked = state.shortlistIds.includes(t.id);
            const allIn = t.basePriceHkd + t.extraFeesEstimateHkd;
            return `
            <label class="funnel-check-item ${checked ? "checked" : ""}">
              <input type="checkbox" data-funnel-tour="${escapeHtml(t.id)}" ${checked ? "checked" : ""} />
              <div class="funnel-check-body">
                <span class="funnel-check-title">${escapeHtml(t.agencyName)} ${escapeHtml(t.code)} · ${t.days}天【${escapeHtml(t.region)}】</span>
                <span class="funnel-check-sub tabular">${escapeHtml(t.title)}｜落樓 ${formatHkd(allIn)} 起 · 男團 ${t.brosFitScore}/100</span>
              </div>
            </label>`;
          })
          .join("");

        narrowedEl.querySelectorAll("[data-funnel-tour]").forEach((chk) => {
          chk.addEventListener("change", () => {
            const id = chk.getAttribute("data-funnel-tour");
            toggleShortlist(id);
          });
        });
      }
    }

    // 5. Render Right Column: WhatsApp Poll Output
    const pollData = buildStagePollData();
    const stageLbl = document.getElementById("wa-active-stage-label");
    if (stageLbl) stageLbl.textContent = pollData.stageLabel;

    const btnNative = document.getElementById("btn-wa-mode-native");
    const btnText = document.getElementById("btn-wa-mode-text");
    const nativePanel = document.getElementById("wa-native-panel");
    const textPanel = document.getElementById("wa-text-panel");
    if (btnNative) btnNative.classList.toggle("active", state.whatsappMode === "native");
    if (btnText) btnText.classList.toggle("active", state.whatsappMode === "text");
    if (nativePanel) nativePanel.classList.toggle("hidden", state.whatsappMode !== "native");
    if (textPanel) textPanel.classList.toggle("hidden", state.whatsappMode !== "text");

    const fieldsEl = document.getElementById("native-poll-fields");
    if (fieldsEl) {
      const qCopied = state.lastCopiedKey === "question";
      const qLen = Array.from(pollData.question).length;
      const qHtml = `
        <div class="native-poll-row question-row">
          <div class="native-poll-text-wrap">
            <div class="native-poll-kicker">
              <span>問題欄 (Question)</span>
              <span class="tabular">${qLen} / 255 字</span>
            </div>
            <div class="native-poll-val">${escapeHtml(pollData.question)}</div>
          </div>
          <button type="button" class="copy-pill-btn ${qCopied ? "copied" : ""}" id="btn-copy-poll-question" data-copy-key="question">
            ${qCopied ? "✓ 已複製" : "📋 複製題目"}
          </button>
        </div>`;

      const optsHtml =
        pollData.options.length > 0
          ? pollData.options
              .map((opt, idx) => {
                const key = `opt-${idx}`;
                const copied = state.lastCopiedKey === key;
                const len = Array.from(opt).length;
                return `
                <div class="native-poll-row">
                  <div class="native-poll-text-wrap">
                    <div class="native-poll-kicker">
                      <span>選項 ${idx + 1}</span>
                      <span class="tabular">${len} / 100 字</span>
                    </div>
                    <div class="native-poll-val">${escapeHtml(opt)}</div>
                  </div>
                  <button type="button" class="copy-pill-btn ${copied ? "copied" : ""}" id="btn-copy-poll-opt-${idx + 1}" data-copy-poll-opt="${idx}" data-copy-key="${key}">
                    ${copied ? "✓ 已複製" : `📋 複製選項 ${idx + 1}`}
                  </button>
                </div>`;
              })
              .join("")
          : `<p style="margin:0;color:var(--ink-muted);font-size:0.84rem;">目前沒有選項，請於左邊勾選項目。</p>`;

      fieldsEl.innerHTML = qHtml + optsHtml;

      const qBtn = document.getElementById("btn-copy-poll-question");
      if (qBtn) {
        qBtn.addEventListener("click", () => {
          state.lastCopiedKey = "question";
          copyText(pollData.question, "已複製投票「問題」，請貼入 WhatsApp 投票問題欄！");
          renderFunnelAndPoll();
        });
      }

      fieldsEl.querySelectorAll("[data-copy-poll-opt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.getAttribute("data-copy-poll-opt"));
          const key = btn.getAttribute("data-copy-key");
          const val = pollData.options[idx];
          if (val) {
            state.lastCopiedKey = key;
            copyText(val, `已複製「選項 ${idx + 1}」(${Array.from(val).length}/100字)！`);
            renderFunnelAndPoll();
          }
        });
      });
    }

    const compUrlEl = document.getElementById("companion-url-preview");
    const compSendBtn = document.getElementById("btn-wa-companion-send");
    if (compUrlEl) compUrlEl.textContent = pollData.shareUrl;
    if (compSendBtn) {
      compSendBtn.setAttribute(
        "href",
        `https://wa.me/?text=${encodeURIComponent(pollData.companionMessage)}`
      );
    }

    const textarea = document.getElementById("whatsapp-poll-preview");
    const directSendBtn = document.getElementById("btn-wa-direct-send");
    if (textarea) textarea.value = pollData.textMessage;
    if (directSendBtn) {
      directSendBtn.setAttribute(
        "href",
        `https://wa.me/?text=${encodeURIComponent(pollData.textMessage)}`
      );
    }

    // 6. Floating Shortlist Dock
    const dock = document.getElementById("shortlist-dock");
    const dockCount = document.getElementById("dock-count");
    const dockChips = document.getElementById("dock-chips");
    if (dock && dockCount && dockChips) {
      if (selectedTours.length === 0) {
        dock.classList.add("hidden");
      } else {
        dock.classList.remove("hidden");
        dockCount.textContent = `已選候選 (${selectedTours.length}/4)`;
        dockChips.innerHTML = selectedTours
          .map(
            (t) => `
            <span class="dock-chip">
              <span>${escapeHtml(t.agencyName)} ${escapeHtml(t.code)}</span>
              <button type="button" aria-label="移除 ${escapeHtml(t.code)}" data-dock-remove="${escapeHtml(t.id)}">×</button>
            </span>`
          )
          .join("");
        dockChips.querySelectorAll("[data-dock-remove]").forEach((btn) => {
          btn.addEventListener("click", () => toggleShortlist(btn.getAttribute("data-dock-remove")));
        });
      }
    }
  }

  function openCompareModal() {
    const selectedTours = state.shortlistIds
      .map((id) => DATA.tours.find((t) => t.id === id))
      .filter(Boolean);
    if (selectedTours.length === 0) {
      showToast("請先揀選至少 1 個旅行團先至可以比較");
      return;
    }

    const dialog = document.getElementById("compare-modal");
    const body = document.getElementById("compare-modal-body");
    if (!dialog || !body) return;

    const headerCells = selectedTours
      .map(
        (t) =>
          `<td><strong>${escapeHtml(t.agencyName)} ${escapeHtml(t.code)}</strong><br/><span style="font-size:0.78rem;color:var(--ink-secondary);">${escapeHtml(t.title)}</span></td>`
      )
      .join("");

    const row = (label, fn) =>
      `<tr><th>${escapeHtml(label)}</th>${selectedTours.map((t) => `<td>${fn(t)}</td>`).join("")}</tr>`;

    body.innerHTML = `
      <div class="table-scroll-wrap" style="border:none;box-shadow:none;">
        <table class="compare-table">
          <thead>
            <tr><th>比較項目</th>${headerCells}</tr>
          </thead>
          <tbody>
            ${row("天數及地區", (t) => `<span class="tabular">${t.days} 天</span> · ${escapeHtml(t.region)}`)}
            ${row("網頁標價 (起)", (t) => `<strong class="tabular">${formatHkd(t.basePriceHkd)}</strong>`)}
            ${row("稅項及小費估算", (t) => (t.extraFeesEstimateHkd === 0 ? "已全包 ($0)" : `<span class="tabular">+ ${formatHkd(t.extraFeesEstimateHkd)}</span>`))}
            ${row("落樓全包估算", (t) => `<strong class="tabular" style="color:var(--accent-vermilion);">${formatHkd(t.basePriceHkd + t.extraFeesEstimateHkd)} 起</strong>`)}
            ${row("男團契合度", (t) => `<strong class="tabular" style="color:var(--accent-moss);">${t.brosFitScore} / 100</strong>`)}
            ${row("溫泉住宿", (t) => (t.onsenNights > 0 ? `${t.onsenNights} 晚溫泉` : "市區酒店為主"))}
            ${row("全日自由活動", (t) => (t.freeDays > 0 ? `${t.freeDays} 日自由活動` : "跟團行程為主"))}
            ${row("2027年5月狀態", (t) => escapeHtml(t.may2027Status))}
            ${row("兄弟點評", (t) => escapeHtml(t.whyForBros))}
            ${row("留意事項", (t) => escapeHtml(t.caveat))}
            ${row("官網連結", (t) => `<a class="btn btn-outline btn-sm" href="${escapeHtml(t.officialUrl)}" target="_blank" rel="noopener noreferrer">前往官網 ↗</a>`)}
          </tbody>
        </table>
      </div>`;

    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute("open", "open");
    }
  }

  async function copyText(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch (_) {
      const temp = document.createElement("textarea");
      temp.value = text;
      temp.style.position = "fixed";
      temp.style.opacity = "0";
      document.body.appendChild(temp);
      temp.select();
      document.execCommand("copy");
      document.body.removeChild(temp);
      showToast(successMsg);
    }
  }

  function resetAllFilters() {
    state.selectedAgency = "all";
    state.selectedRegion = "all";
    state.selectedDays = "all";
    state.selectedTheme = "all";
    state.syncedRegions = null;
    state.syncedDays = null;
    state.searchQuery = "";
    state.sortBy = "brosFit";

    const searchInput = document.getElementById("search-input");
    const sortSelect = document.getElementById("sort-select");
    if (searchInput) searchInput.value = "";
    if (sortSelect) sortSelect.value = "brosFit";

    syncChipActives();
    renderTours();
  }

  function syncChipActives() {
    document.querySelectorAll("[data-filter-agency]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-filter-agency") === state.selectedAgency);
    });
    document.querySelectorAll("[data-filter-region]").forEach((btn) => {
      const regVal = btn.getAttribute("data-filter-region");
      const isAct = state.syncedRegions
        ? state.syncedRegions.includes(regVal)
        : regVal === state.selectedRegion;
      btn.classList.toggle("active", isAct);
    });
    document.querySelectorAll("[data-filter-days]").forEach((btn) => {
      const dayVal = btn.getAttribute("data-filter-days");
      const isAct = state.syncedDays
        ? state.syncedDays.includes(Number(dayVal))
        : dayVal === state.selectedDays;
      btn.classList.toggle("active", isAct);
    });
    document.querySelectorAll("[data-filter-theme]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-filter-theme") === state.selectedTheme);
    });
    const btnAllIn = document.getElementById("toggle-price-allin");
    const btnBase = document.getElementById("toggle-price-base");
    if (btnAllIn) btnAllIn.classList.toggle("active", state.priceMode === "allIn");
    if (btnBase) btnBase.classList.toggle("active", state.priceMode === "base");
  }

  function bindEvents() {
    document.querySelectorAll("[data-filter-agency]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedAgency = btn.getAttribute("data-filter-agency");
        syncChipActives();
        renderTours();
      });
    });

    document.querySelectorAll("[data-filter-region]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.syncedRegions = null;
        state.selectedRegion = btn.getAttribute("data-filter-region");
        syncChipActives();
        renderTours();
      });
    });

    document.querySelectorAll("[data-filter-days]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.syncedDays = null;
        state.selectedDays = btn.getAttribute("data-filter-days");
        syncChipActives();
        renderTours();
      });
    });

    document.querySelectorAll("[data-filter-theme]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedTheme = btn.getAttribute("data-filter-theme");
        syncChipActives();
        renderTours();
      });
    });

    const btnAllIn = document.getElementById("toggle-price-allin");
    const btnBase = document.getElementById("toggle-price-base");
    if (btnAllIn) {
      btnAllIn.addEventListener("click", () => {
        state.priceMode = "allIn";
        syncChipActives();
        renderTours();
      });
    }
    if (btnBase) {
      btnBase.addEventListener("click", () => {
        state.priceMode = "base";
        syncChipActives();
        renderTours();
      });
    }

    const searchInput = document.getElementById("search-input");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        state.searchQuery = e.target.value;
        renderTours();
      });
    }

    const sortSelect = document.getElementById("sort-select");
    if (sortSelect) {
      sortSelect.addEventListener("change", (e) => {
        state.sortBy = e.target.value;
        renderTours();
      });
    }

    const resetBtn = document.getElementById("btn-reset-filters");
    if (resetBtn) resetBtn.addEventListener("click", resetAllFilters);

    const shareBtn = document.getElementById("btn-share-link");
    if (shareBtn) {
      shareBtn.addEventListener("click", () => {
        const shareUrl =
          window.location.hostname === "danielwongcx.github.io"
            ? window.location.href
            : DATA.meta.liveUrl;
        copyText(shareUrl, "已複製網頁分享連結，可以直接貼去 WhatsApp！");
      });
    }

    // 3-Stage Funnel Stepper & Controls
    document.querySelectorAll("[data-poll-stage]").forEach((tab) => {
      tab.addEventListener("click", () => {
        state.pollStage = tab.getAttribute("data-poll-stage");
        state.lastCopiedKey = "";
        renderFunnelAndPoll();
      });
    });

    const btnGotoStep2 = document.getElementById("btn-goto-step2");
    if (btnGotoStep2) {
      btnGotoStep2.addEventListener("click", () => {
        state.pollStage = "stage2";
        state.lastCopiedKey = "";
        renderFunnelAndPoll();
      });
    }

    const btnGotoStep3 = document.getElementById("btn-goto-step3");
    if (btnGotoStep3) {
      btnGotoStep3.addEventListener("click", () => {
        state.pollStage = "stage3";
        state.lastCopiedKey = "";
        renderFunnelAndPoll();
      });
    }

    const btnSyncCatalog = document.getElementById("btn-sync-catalog");
    if (btnSyncCatalog) {
      btnSyncCatalog.addEventListener("click", () => {
        const allowedDays = getFunnelAllowedDays();
        if (allowedDays.length === 1) {
          state.selectedDays = String(allowedDays[0]);
          state.syncedDays = null;
        } else if (allowedDays.length < 3) {
          state.selectedDays = "all";
          state.syncedDays = allowedDays;
        } else {
          state.selectedDays = "all";
          state.syncedDays = null;
        }

        if (state.funnelRegionIds.length === 1) {
          state.selectedRegion = state.funnelRegionIds[0];
          state.syncedRegions = null;
        } else if (state.funnelRegionIds.length > 1 && state.funnelRegionIds.length < DATA.regions.length) {
          state.selectedRegion = "all";
          state.syncedRegions = state.funnelRegionIds.slice();
        } else {
          state.selectedRegion = "all";
          state.syncedRegions = null;
        }

        syncChipActives();
        renderTours();
        document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" });
        showToast("已將漏斗天數及地區條件套用至上方目錄！");
      });
    }

    const chkFlex = document.getElementById("chk-date-flexible");
    if (chkFlex) {
      chkFlex.addEventListener("change", () => {
        state.includeFlexibleDateOpt = chkFlex.checked;
        renderFunnelAndPoll();
      });
    }

    const btnAutoTop3 = document.getElementById("btn-auto-top3");
    if (btnAutoTop3) {
      btnAutoTop3.addEventListener("click", () => {
        const narrowed = getFunnelNarrowedTours();
        if (narrowed.length === 0) {
          showToast("目前條件沒有符合的旅行團");
          return;
        }
        state.shortlistIds = narrowed.slice(0, 3).map((t) => t.id);
        saveShortlist();
        renderTours();
        renderFunnelAndPoll();
        showToast(`已自動揀選符合條件最高契合 Top ${state.shortlistIds.length}！`);
      });
    }

    const btnWaNative = document.getElementById("btn-wa-mode-native");
    const btnWaText = document.getElementById("btn-wa-mode-text");
    if (btnWaNative) {
      btnWaNative.addEventListener("click", () => {
        state.whatsappMode = "native";
        renderFunnelAndPoll();
      });
    }
    if (btnWaText) {
      btnWaText.addEventListener("click", () => {
        state.whatsappMode = "text";
        renderFunnelAndPoll();
      });
    }

    const btnCopyComp = document.getElementById("btn-copy-companion-link");
    if (btnCopyComp) {
      btnCopyComp.addEventListener("click", () => {
        const pollData = buildStagePollData();
        copyText(pollData.companionMessage, "已複製補充行程說明及連結！");
      });
    }

    const btnOpenCompare = document.getElementById("btn-open-compare");
    if (btnOpenCompare) btnOpenCompare.addEventListener("click", openCompareModal);

    const btnOpenCompareInline = document.getElementById("btn-open-compare-inline");
    if (btnOpenCompareInline) btnOpenCompareInline.addEventListener("click", openCompareModal);

    const btnJumpPoll = document.getElementById("btn-jump-poll");
    if (btnJumpPoll) {
      btnJumpPoll.addEventListener("click", () => {
        document.getElementById("poll-builder")?.scrollIntoView({ behavior: "smooth" });
      });
    }

    const btnCopyWhatsapp = document.getElementById("btn-copy-whatsapp");
    if (btnCopyWhatsapp) {
      btnCopyWhatsapp.addEventListener("click", () => {
        const textarea = document.getElementById("whatsapp-poll-preview");
        if (textarea) copyText(textarea.value, "已複製 WhatsApp 文字投票訊息！");
      });
    }

    const textareaPreview = document.getElementById("whatsapp-poll-preview");
    if (textareaPreview) {
      textareaPreview.addEventListener("input", () => {
        const directSendBtn = document.getElementById("btn-wa-direct-send");
        if (directSendBtn) {
          directSendBtn.setAttribute(
            "href",
            `https://wa.me/?text=${encodeURIComponent(textareaPreview.value)}`
          );
        }
      });
    }

    const btnClearShortlist = document.getElementById("btn-clear-shortlist");
    if (btnClearShortlist) {
      btnClearShortlist.addEventListener("click", () => {
        state.shortlistIds = [];
        saveShortlist();
        renderTours();
        renderFunnelAndPoll();
        showToast("已清空候選名單，可重新挑選心水旅行團");
      });
    }

    const orgNoteInput = document.getElementById("poll-organizer-note");
    if (orgNoteInput) {
      orgNoteInput.addEventListener("input", (e) => {
        state.organizerNote = e.target.value;
        renderFunnelAndPoll();
      });
    }

    ["tour-detail-modal", "compare-modal"].forEach((modalId) => {
      const dlg = document.getElementById(modalId);
      if (!dlg) return;
      dlg.querySelectorAll("[data-close-modal]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (typeof dlg.close === "function") dlg.close();
          else dlg.removeAttribute("open");
        });
      });
      dlg.addEventListener("click", (e) => {
        if (e.target === dlg) {
          if (typeof dlg.close === "function") dlg.close();
          else dlg.removeAttribute("open");
        }
      });
    });
  }

  function init() {
    hydrateFromUrlParams();
    renderMayCalendar();
    renderDateWindows();
    renderAgencies();
    renderTips();
    renderArchetypes();
    syncChipActives();
    renderTours();
    renderFunnelAndPoll();
    bindEvents();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
