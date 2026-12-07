(function () {
  "use strict";

  const DATA = window.REUNION_DATA;
  const STORAGE_KEY = "reunion_2027_shortlist_v1";
  const DEFAULT_SHORTLIST = ["wingon-ajhop05m", "egl-htjkhk07", "miramar-jsss06"];

  const state = {
    selectedAgency: "all",
    selectedDays: "all",
    selectedTheme: "all",
    priceMode: "allIn", // "allIn" | "base"
    sortBy: "brosFit",
    searchQuery: "",
    shortlistIds: loadShortlist(),
    preferredWindow: "2027年5月12–17日（佛誕請3放6）",
    organizerNote: ""
  };

  function loadShortlist() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const validIds = parsed.filter((id) => DATA.tours.some((t) => t.id === id));
          return validIds.slice(0, 4);
        }
      }
    } catch (_) {
      // Ignore storage errors in restricted contexts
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

  function formatHkd(amount) {
    return "HK$" + Number(amount).toLocaleString("en-HK");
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
      if (state.selectedDays !== "all" && String(t.days) !== String(state.selectedDays)) return false;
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
    countEl.textContent = `顯示 ${tours.length} / ${DATA.tours.length} 個適合 43 歲男同學會的 5–7 天日本團`;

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
    const cards = document.querySelectorAll("[data-archetype-tour]");
    cards.forEach((card) => {
      card.addEventListener("click", () => {
        const id = card.getAttribute("data-archetype-tour");
        openTourModal(id);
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
        showToast("投票候選名單最多可選 4 個團（請先移除一個）");
        return;
      }
      state.shortlistIds.push(tourId);
      showToast("已加入投票候選名單");
    }
    saveShortlist();
    renderTours();
    renderShortlistUI();
  }

  function renderShortlistUI() {
    const selectedTours = state.shortlistIds
      .map((id) => DATA.tours.find((t) => t.id === id))
      .filter(Boolean);

    // Floating dock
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

    // Inline Poll Builder Selected List
    const pollList = document.getElementById("poll-selected-list");
    if (pollList) {
      if (selectedTours.length === 0) {
        pollList.innerHTML = `<p style="margin:0;color:var(--ink-muted);font-size:0.86rem;">尚未選擇任何候選團。請於上方目錄點擊「+ 加入投票候選」（最多 4 團）。</p>`;
      } else {
        pollList.innerHTML = selectedTours
          .map(
            (t, i) => `
            <div class="poll-item-row">
              <div>
                <strong>選項 ${i + 1}：${escapeHtml(t.agencyName)} ${escapeHtml(t.code)}（${t.days}天）</strong>
                <div style="font-size:0.78rem;color:var(--ink-secondary);">${escapeHtml(t.region)} · 落樓估算 ${formatHkd(t.basePriceHkd + t.extraFeesEstimateHkd)} 起</div>
              </div>
              <button type="button" class="btn btn-ghost btn-sm" data-poll-remove="${escapeHtml(t.id)}">移除</button>
            </div>`
          )
          .join("");
        pollList.querySelectorAll("[data-poll-remove]").forEach((btn) => {
          btn.addEventListener("click", () => toggleShortlist(btn.getAttribute("data-poll-remove")));
        });
      }
    }

    // Update WhatsApp Poll Preview
    const textarea = document.getElementById("whatsapp-poll-preview");
    if (textarea) {
      textarea.value = generateWhatsAppPollText(selectedTours);
    }
  }

  function generateWhatsAppPollText(selectedTours) {
    const numEmojis = ["1️⃣", "2️⃣", "3️⃣", "4️⃣"];
    const headerNote = state.organizerNote.trim() ? `（${state.organizerNote.trim()}）` : "";
    const lines = [
      `🇯🇵 *2027年5月 中學同學會日本團投票* ${headerNote}`,
      `📅 心水檔期：${state.preferredWindow}`,
      `👨🏻 對象：43歲全男班（5–7天，已避開日本黃金週）`,
      ""
    ];

    if (selectedTours.length === 0) {
      lines.push("（請先喺網頁揀選 2–4 個心水旅行團，系統會自動生成投票選項）");
    } else {
      selectedTours.forEach((t, idx) => {
        const allIn = t.basePriceHkd + t.extraFeesEstimateHkd;
        const feeTag = t.extraFeesEstimateHkd === 0 ? "一價全包" : `連稅及小費估算約 ${formatHkd(allIn)}`;
        lines.push(`${numEmojis[idx] || idx + 1 + "."} *${t.agencyName} (${t.code})｜${t.days}天【${t.region}】*`);
        lines.push(`   ${t.title}`);
        lines.push(`   💰 標價 ${formatHkd(t.basePriceHkd)} 起（${feeTag}）`);
        lines.push(`   ✨ ${t.highlights[0]}`);
        lines.push("");
      });
    }

    lines.push("👇 *請大家 Reply 投票（可多選）+ 報人數/雙床定單人房：*");
    lines.push("🔗 完整行程、請假月曆及五大社比較表：");
    lines.push(DATA.meta.liveUrl);
    return lines.join("\n");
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
    state.selectedDays = "all";
    state.selectedTheme = "all";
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
    document.querySelectorAll("[data-filter-days]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-filter-days") === state.selectedDays);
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

    document.querySelectorAll("[data-filter-days]").forEach((btn) => {
      btn.addEventListener("click", () => {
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
        if (textarea) copyText(textarea.value, "已複製 WhatsApp 投票訊息！");
      });
    }

    const btnClearShortlist = document.getElementById("btn-clear-shortlist");
    if (btnClearShortlist) {
      btnClearShortlist.addEventListener("click", () => {
        state.shortlistIds = [];
        saveShortlist();
        renderTours();
        renderShortlistUI();
        showToast("已清空候選名單，可重新挑選心水旅行團");
      });
    }

    const windowSelect = document.getElementById("poll-window-select");
    if (windowSelect) {
      windowSelect.addEventListener("change", (e) => {
        state.preferredWindow = e.target.value;
        renderShortlistUI();
      });
    }

    const orgNoteInput = document.getElementById("poll-organizer-note");
    if (orgNoteInput) {
      orgNoteInput.addEventListener("input", (e) => {
        state.organizerNote = e.target.value;
        renderShortlistUI();
      });
    }

    // Modal close buttons & backdrop click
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
    renderMayCalendar();
    renderDateWindows();
    renderAgencies();
    renderTips();
    renderArchetypes();
    syncChipActives();
    renderTours();
    renderShortlistUI();
    bindEvents();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
