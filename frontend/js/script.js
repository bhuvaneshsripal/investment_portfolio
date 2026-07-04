(function () {
  "use strict";

  const STORAGE_KEY = "allocationLedgerData_v2";

  /* ------------------------------------------------------------
     1. ASSET CLASSES
     mode: "simple"      -> just a ₹ amount, no growth assumed
           "sip"         -> monthly contribution + rate + duration,
                            grown with the SIP (recurring) formula
           "lump-growth" -> one-time principal + rate + duration,
                            grown with compound-interest formula
           "gold"        -> lump sum + monthly purchase, summed as-is
     ------------------------------------------------------------ */
  const ASSETS = [
    { key: "cash",       label: "Cash",                    color: "#4285F4", mode: "simple" },
    { key: "debt",       label: "Debt / Fixed Income",      color: "#EA4335", mode: "simple" },
    { key: "equityIN",   label: "Equity (Indian)",          color: "#FBBC05", mode: "sip", unitLabel: "Monthly SIP", defaultRate: 12,  defaultDuration: 5 },
    { key: "equityINTL", label: "Equity (International)",  color: "#34A853", mode: "sip", unitLabel: "Monthly SIP", defaultRate: 12,  defaultDuration: 5 },
    { key: "gold",       label: "Gold",                     color: "#FF6D01", mode: "gold" },
    { key: "silver",     label: "Silver",                   color: "#46BDC6", mode: "simple" },
    { key: "crypto",     label: "Crypto",                   color: "#7B61FF", mode: "simple" },
    { key: "realestate", label: "Real Estate",              color: "#FF3E9D", mode: "simple" },
    { key: "fd",         label: "Fixed Deposit (FD)",        color: "#3F51B5", mode: "lump-growth", unitLabel: "Principal",       defaultRate: 7,   defaultDuration: 5 },
    { key: "rd",         label: "Recurring Deposit (RD)",    color: "#8D6E63", mode: "sip", unitLabel: "Monthly Deposit", defaultRate: 6.5, defaultDuration: 3 }
  ];

  const state = {};      // ₹ amount fields
  const params = {};     // { rate, duration } for sip / lump-growth assets

  ASSETS.forEach(a => {
    if (a.mode === "gold") {
      state.gold = 0;
      state.goldMonthly = 0;
    } else {
      state[a.key] = 0;
    }
    if (a.mode === "sip" || a.mode === "lump-growth") {
      params[a.key] = { rate: a.defaultRate, duration: a.defaultDuration };
    }
  });

  /* ------------------------------------------------------------
     2. PERSISTENCE (survive a page refresh)
     ------------------------------------------------------------ */
  function loadSaved() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved.state) Object.assign(state, saved.state);
      if (saved.params) {
        Object.keys(saved.params).forEach(key => {
          if (params[key]) Object.assign(params[key], saved.params[key]);
        });
      }
    } catch (err) {
      // corrupted or blocked storage — just start fresh
      console.warn("Could not load saved ledger data:", err);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ state, params }));
    } catch (err) {
      console.warn("Could not save ledger data:", err);
    }
  }

  loadSaved();

  /* ------------------------------------------------------------
     3. BUILD ENTRY ROWS
     ------------------------------------------------------------ */
  const entryGrid = document.getElementById("entryGrid");

  function fieldValue(v) {
    return v === 0 || v === undefined || v === null || v === "" ? "" : v;
  }

  ASSETS.forEach(asset => {
    const row = document.createElement("div");

    if (asset.mode === "gold") {
      row.className = "entry-row entry-row--gold";
      row.innerHTML = `
        <span class="swatch" style="background:${asset.color}"></span>
        <div class="gold-fields">
          <span class="entry-fields">
            <label class="entry-label" for="input-gold">${asset.label} — lump sum</label>
            <span class="entry-input-row">
              <span class="rupee-sign">₹</span>
              <input id="input-gold" type="number" inputmode="decimal" min="0" step="any" placeholder="0" data-key="gold" value="${fieldValue(state.gold)}" />
            </span>
          </span>
          <span class="entry-fields">
            <label class="entry-label" for="input-goldMonthly">Monthly investment</label>
            <span class="entry-input-row">
              <span class="rupee-sign">₹</span>
              <input id="input-goldMonthly" type="number" inputmode="decimal" min="0" step="any" placeholder="0" data-key="goldMonthly" value="${fieldValue(state.goldMonthly)}" />
            </span>
          </span>
        </div>
      `;
      entryGrid.appendChild(row);
      return;
    }

    const hasGrowth = asset.mode === "sip" || asset.mode === "lump-growth";
    row.className = hasGrowth ? "entry-row entry-row--growth" : "entry-row";

    const amountLabel = asset.unitLabel || asset.label;

    const extraHTML = hasGrowth ? `
        <div class="growth-extra">
          <div class="mini-field">
            <span class="mini-field-label">Expected return</span>
            <span class="mini-field-row">
              <input id="rate-${asset.key}" type="number" inputmode="decimal" min="0" step="any" value="${params[asset.key].rate}" data-rate-key="${asset.key}" />
              <span class="mini-field-suffix">%</span>
            </span>
          </div>
          <div class="mini-field">
            <span class="mini-field-label">Duration</span>
            <span class="mini-field-row">
              <input id="duration-${asset.key}" type="number" inputmode="decimal" min="0" step="any" value="${params[asset.key].duration}" data-duration-key="${asset.key}" />
              <span class="mini-field-suffix">yrs</span>
            </span>
          </div>
        </div>
      ` : "";

    row.innerHTML = `
      <span class="swatch" style="background:${asset.color}"></span>
      <span class="entry-fields">
        <label class="entry-label" for="input-${asset.key}">${asset.label}${hasGrowth ? ` <span class="entry-sub-label">(${amountLabel})</span>` : ""}</label>
        <span class="entry-input-row">
          <span class="rupee-sign">₹</span>
          <input id="input-${asset.key}" type="number" inputmode="decimal" min="0" step="any" placeholder="0" data-key="${asset.key}" value="${fieldValue(state[asset.key])}" />
        </span>
      </span>
      ${extraHTML}
    `;
    entryGrid.appendChild(row);
  });

  const inputs = Array.from(document.querySelectorAll("input[data-key]"));

  /* ------------------------------------------------------------
     4. LEGEND
     ------------------------------------------------------------ */
  const legendList = document.getElementById("legendList");
  ASSETS.forEach(asset => {
    const li = document.createElement("li");
    li.className = "legend-item";
    li.id = `legend-${asset.key}`;
    li.innerHTML = `
      <span class="legend-name">
        <span class="swatch" style="background:${asset.color}"></span>
        ${asset.label}
      </span>
      <span class="legend-figures">
        <span class="legend-amount">₹0</span>
        <span class="legend-pct">0%</span>
      </span>
    `;
    legendList.appendChild(li);
  });

  /* ------------------------------------------------------------
     5. FORMATTING
     ------------------------------------------------------------ */
  const inr = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  });

  /* ------------------------------------------------------------
     6. GROWTH MATH
     ------------------------------------------------------------ */
  function investedAmount(asset) {
    if (asset.mode === "gold") return (state.gold || 0) + (state.goldMonthly || 0);
    return state[asset.key] || 0;
  }

  function projectedAmount(asset) {
    if (asset.mode === "simple") return state[asset.key] || 0;

    if (asset.mode === "gold") {
      // no rate supplied for gold, so treat as a straight sum
      return (state.gold || 0) + (state.goldMonthly || 0);
    }

    if (asset.mode === "lump-growth") {
      const principal = state[asset.key] || 0;
      const { rate, duration } = params[asset.key];
      return principal * Math.pow(1 + (rate || 0) / 100, duration || 0);
    }

    if (asset.mode === "sip") {
      const monthly = state[asset.key] || 0;
      const { rate, duration } = params[asset.key];
      const months = (duration || 0) * 12;
      const i = (rate || 0) / 100 / 12;
      if (months <= 0 || monthly <= 0) return 0;
      if (i === 0) return monthly * months;
      // standard SIP future-value formula (deposit at start of each month)
      return monthly * ((Math.pow(1 + i, months) - 1) / i) * (1 + i);
    }

    return state[asset.key] || 0;
  }

  /* ------------------------------------------------------------
     7. DONUT CHART (hand-drawn canvas, multi-colour)
     ------------------------------------------------------------ */
  const canvas = document.getElementById("donutChart");
  const ctx = canvas.getContext("2d");

  function getThemeColors() {
    const styles = getComputedStyle(document.body);
    return {
      track: styles.getPropertyValue("--bg-elev-2").trim() || "#1c1c1f"
    };
  }

  function drawDonut() {
    const dpr = window.devicePixelRatio || 1;
    const size = canvas.clientWidth || 280;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = size / 2;
    const cy = size / 2;
    const outerR = size / 2 - 6;
    const innerR = outerR * 0.62;

    ctx.clearRect(0, 0, size, size);

    const total = ASSETS.reduce((sum, a) => sum + investedAmount(a), 0);
    const { track } = getThemeColors();

    ctx.beginPath();
    ctx.arc(cx, cy, (outerR + innerR) / 2, 0, Math.PI * 2);
    ctx.lineWidth = outerR - innerR;
    ctx.strokeStyle = track;
    ctx.stroke();

    if (total <= 0) return;

    // small angular gap between segments (Google-Fit-ring style) so
    // adjacent round-capped slices don't visually collide with each other
    const GAP = 0.045;

    // Guarantee every non-zero category gets a minimum visible slice,
    // so a single dominant amount (e.g. a big FD) doesn't visually
    // swallow the rest of the donut — everyone still shows up.
    const activeAssets = ASSETS.filter(a => investedAmount(a) > 0);
    const MIN_FRACTION = activeAssets.length > 1 ? Math.min(0.03, 0.6 / activeAssets.length) : 0;
    const reserved = MIN_FRACTION * activeAssets.length;
    const remaining = Math.max(1 - reserved, 0);

    let start = -Math.PI / 2;
    ASSETS.forEach(asset => {
      const value = investedAmount(asset);
      if (value <= 0) return;
      const rawFraction = value / total;
      const fraction = MIN_FRACTION + rawFraction * remaining;
      const end = start + fraction * Math.PI * 2;

      const isFullCircle = activeAssets.length === 1;
      const width = end - start;
      const hasRoomForGap = width > GAP * 2.2;

      const drawStart = !isFullCircle && hasRoomForGap ? start + GAP / 2 : start;
      const drawEnd = !isFullCircle && hasRoomForGap ? end - GAP / 2 : end;

      ctx.beginPath();
      ctx.arc(cx, cy, (outerR + innerR) / 2, drawStart, drawEnd);
      ctx.lineWidth = outerR - innerR;
      ctx.lineCap = isFullCircle ? "butt" : "round";
      ctx.strokeStyle = asset.color;
      ctx.stroke();

      start = end;
    });
  }

  /* ------------------------------------------------------------
     8. UPDATE LOOP
     ------------------------------------------------------------ */
  const totalValueEl = document.getElementById("totalValue");
  const projectedValueEl = document.getElementById("projectedValue");
  const donutCenterValue = document.getElementById("donutCenterValue");
  const donutCenterLabel = document.getElementById("donutCenterLabel");
  const insightsGrid = document.getElementById("insightsGrid");

  function update() {
    const total = ASSETS.reduce((sum, a) => sum + investedAmount(a), 0);
    const totalProjected = ASSETS.reduce((sum, a) => sum + projectedAmount(a), 0);

    totalValueEl.textContent = inr.format(total);
    projectedValueEl.textContent = inr.format(totalProjected);

    ASSETS.forEach(asset => {
      const value = investedAmount(asset);
      const pct = total > 0 ? (value / total) * 100 : 0;
      const legendAmount = document.querySelector(`#legend-${asset.key} .legend-amount`);
      const legendPct = document.querySelector(`#legend-${asset.key} .legend-pct`);
      if (legendAmount) legendAmount.textContent = inr.format(value);
      if (legendPct) legendPct.textContent = `${pct.toFixed(1)}%`;
    });

    if (total > 0) {
      const largest = ASSETS.reduce((max, a) =>
        investedAmount(a) > investedAmount(max) ? a : max
      , ASSETS[0]);
      const largestPct = (investedAmount(largest) / total) * 100;
      donutCenterValue.textContent = `${largestPct.toFixed(0)}%`;
      donutCenterLabel.textContent = largest.label;
    } else {
      donutCenterValue.textContent = "0%";
      donutCenterLabel.textContent = "allocated";
    }

    drawDonut();
    updateInsights(total);
    saveState();
  }

  function updateInsights(total) {
    const growth = investedAmount(ASSETS.find(a => a.key === "equityIN"))
                 + investedAmount(ASSETS.find(a => a.key === "equityINTL"))
                 + investedAmount(ASSETS.find(a => a.key === "crypto"));
    const stability = investedAmount(ASSETS.find(a => a.key === "debt"))
                     + investedAmount(ASSETS.find(a => a.key === "cash"))
                     + investedAmount(ASSETS.find(a => a.key === "fd"))
                     + investedAmount(ASSETS.find(a => a.key === "rd"));
    const hard = investedAmount(ASSETS.find(a => a.key === "gold"))
               + investedAmount(ASSETS.find(a => a.key === "silver"))
               + investedAmount(ASSETS.find(a => a.key === "realestate"));

    const pct = v => (total > 0 ? ((v / total) * 100).toFixed(1) : "0.0");

    insightsGrid.innerHTML = `
      <div class="insight-card">
        <h3>Growth-oriented</h3>
        <p>Equity (India + International) and crypto make up <strong>${pct(growth)}%</strong> of the portfolio — the part built to compound over time, with the most volatility along the way.</p>
      </div>
      <div class="insight-card">
        <h3>Stability cushion</h3>
        <p>Cash, debt, FD and RD together are <strong>${pct(stability)}%</strong> — the part that holds steady and covers near-term needs.</p>
      </div>
      <div class="insight-card">
        <h3>Hard assets</h3>
        <p>Gold, silver and real estate account for <strong>${pct(hard)}%</strong> — historically the hedge against inflation and currency moves.</p>
      </div>
    `;
  }

  /* ------------------------------------------------------------
     9. LISTENERS
     ------------------------------------------------------------ */
  inputs.forEach(input => {
    input.addEventListener("input", () => {
      const key = input.dataset.key;
      const value = parseFloat(input.value);
      state[key] = isNaN(value) || value < 0 ? 0 : value;
      update();
    });
  });

  document.querySelectorAll("[data-rate-key]").forEach(input => {
    input.addEventListener("input", () => {
      const key = input.dataset.rateKey;
      const value = parseFloat(input.value);
      params[key].rate = isNaN(value) || value < 0 ? 0 : value;
      update();
    });
  });

  document.querySelectorAll("[data-duration-key]").forEach(input => {
    input.addEventListener("input", () => {
      const key = input.dataset.durationKey;
      const value = parseFloat(input.value);
      params[key].duration = isNaN(value) || value < 0 ? 0 : value;
      update();
    });
  });

  window.addEventListener("resize", drawDonut);

  /* ------------------------------------------------------------
     10. THEME TOGGLE (dark: black+yellow / light: white+yellow)
     ------------------------------------------------------------ */
  const body = document.body;
  const themeToggle = document.getElementById("themeToggle");
  const themeLabel = document.getElementById("themeLabel");
  const settingsThemeToggle = document.getElementById("settingsThemeToggle");
  const settingsThemeLabel = document.getElementById("settingsThemeLabel");

  function setTheme(theme) {
    body.setAttribute("data-theme", theme);
    const label = theme === "dark" ? "Dark" : "Light";
    themeLabel.textContent = label;
    if (settingsThemeLabel) settingsThemeLabel.textContent = label;
    requestAnimationFrame(drawDonut);
  }

  themeToggle.addEventListener("click", () => {
    const current = body.getAttribute("data-theme");
    setTheme(current === "dark" ? "light" : "dark");
  });

  if (settingsThemeToggle) {
    settingsThemeToggle.addEventListener("click", () => {
      const current = body.getAttribute("data-theme");
      setTheme(current === "dark" ? "light" : "dark");
    });
  }

  /* ------------------------------------------------------------
     11. SCROLL-DIRECTION REVEAL FOR INSIGHTS PANEL
     ------------------------------------------------------------ */
  const insightsPanel = document.getElementById("insightsPanel");
  const scrollHint = document.getElementById("scrollHint");

  let lastY = window.scrollY;
  let scrollTimer;

  window.addEventListener("scroll", () => {
    const currentY = window.scrollY;

    if (Math.abs(currentY - lastY) > 20) {
      insightsPanel.classList.remove("is-visible");
      scrollHint.classList.remove("hide");
    }

    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      insightsPanel.classList.add("is-visible");
      scrollHint.classList.add("hide");
      lastY = window.scrollY;
    }, 80);
  }, { passive: true });

  /* ------------------------------------------------------------
     13. SPLASH / TRAIL SCREEN — shown every time the page opens
     ------------------------------------------------------------ */
  const splash = document.getElementById("splashScreen");
  const splashEnter = document.getElementById("splashEnter");

  splashEnter.addEventListener("click", () => {
    splash.classList.add("is-hidden");
  });

  /* ------------------------------------------------------------
     14. CALCULATORS MODAL — SIP / Lumpsum / Step-up SIP
     ------------------------------------------------------------ */
  const calcModal = document.getElementById("calcModal");
  const calcButton = document.getElementById("calcButton");
  const calcClose = document.getElementById("calcClose");
  const calcOverlay = document.getElementById("calcOverlay");
  const calcSelector = document.getElementById("calcSelector");
  const calcForms = Array.from(document.querySelectorAll("[data-calc-form]"));

  function openCalcModal() {
    calcModal.hidden = false;
    showCalcSelector();
  }
  function closeCalcModal() {
    calcModal.hidden = true;
  }
  function showCalcSelector() {
    calcSelector.hidden = false;
    calcForms.forEach(f => (f.hidden = true));
  }
  function showCalcForm(name) {
    calcSelector.hidden = true;
    calcForms.forEach(f => (f.hidden = f.dataset.calcForm !== name));
  }

  calcButton.addEventListener("click", openCalcModal);
  calcClose.addEventListener("click", closeCalcModal);
  calcOverlay.addEventListener("click", closeCalcModal);
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !calcModal.hidden) closeCalcModal();
  });

  document.querySelectorAll(".calc-option").forEach(btn => {
    btn.addEventListener("click", () => showCalcForm(btn.dataset.calc));
  });
  document.querySelectorAll("[data-back]").forEach(btn => {
    btn.addEventListener("click", showCalcSelector);
  });

  // --- math ---
  function calcSipFV(monthly, ratePct, years) {
    const months = years * 12;
    const i = ratePct / 100 / 12;
    if (months <= 0 || monthly <= 0) return { invested: 0, futureValue: 0 };
    const invested = monthly * months;
    const futureValue = i === 0
      ? invested
      : monthly * ((Math.pow(1 + i, months) - 1) / i) * (1 + i);
    return { invested, futureValue };
  }

  function calcLumpsumFV(principal, ratePct, years) {
    const futureValue = principal * Math.pow(1 + ratePct / 100, years);
    return { invested: principal, futureValue };
  }

  function calcStepUpSipFV(startMonthly, stepUpPct, ratePct, years) {
    const i = ratePct / 100 / 12;
    let balance = 0;
    let invested = 0;
    let currentMonthly = startMonthly;

    for (let year = 0; year < years; year++) {
      for (let m = 0; m < 12; m++) {
        balance = (balance + currentMonthly) * (1 + i);
        invested += currentMonthly;
      }
      currentMonthly *= 1 + stepUpPct / 100;
    }
    return { invested, futureValue: balance };
  }

  function renderResults(container, invested, futureValue) {
    const gains = Math.max(futureValue - invested, 0);
    container.innerHTML = `
      <div class="calc-result-card">
        <span class="calc-result-label">Invested</span>
        <span class="calc-result-value">${inr.format(invested)}</span>
      </div>
      <div class="calc-result-card">
        <span class="calc-result-label">Est. gains</span>
        <span class="calc-result-value">${inr.format(gains)}</span>
      </div>
      <div class="calc-result-card span-2">
        <span class="calc-result-label">Total value</span>
        <span class="calc-result-value">${inr.format(futureValue)}</span>
      </div>
    `;
  }

  // SIP form
  const sipInputs = ["sipAmount", "sipRate", "sipDuration"].map(id => document.getElementById(id));
  const sipResults = document.getElementById("sipResults");
  function updateSip() {
    const amount = parseFloat(document.getElementById("sipAmount").value) || 0;
    const rate = parseFloat(document.getElementById("sipRate").value) || 0;
    const duration = parseFloat(document.getElementById("sipDuration").value) || 0;
    const { invested, futureValue } = calcSipFV(amount, rate, duration);
    renderResults(sipResults, invested, futureValue);
  }
  sipInputs.forEach(el => el.addEventListener("input", updateSip));

  // Lumpsum form
  const lumpInputs = ["lumpAmount", "lumpRate", "lumpDuration"].map(id => document.getElementById(id));
  const lumpResults = document.getElementById("lumpResults");
  function updateLumpsum() {
    const amount = parseFloat(document.getElementById("lumpAmount").value) || 0;
    const rate = parseFloat(document.getElementById("lumpRate").value) || 0;
    const duration = parseFloat(document.getElementById("lumpDuration").value) || 0;
    const { invested, futureValue } = calcLumpsumFV(amount, rate, duration);
    renderResults(lumpResults, invested, futureValue);
  }
  lumpInputs.forEach(el => el.addEventListener("input", updateLumpsum));

  // Step-up SIP form
  const stepInputs = ["stepAmount", "stepUpPct", "stepRate", "stepDuration"].map(id => document.getElementById(id));
  const stepResults = document.getElementById("stepResults");
  function updateStepUp() {
    const amount = parseFloat(document.getElementById("stepAmount").value) || 0;
    const stepUp = parseFloat(document.getElementById("stepUpPct").value) || 0;
    const rate = parseFloat(document.getElementById("stepRate").value) || 0;
    const duration = parseFloat(document.getElementById("stepDuration").value) || 0;
    const { invested, futureValue } = calcStepUpSipFV(amount, stepUp, rate, duration);
    renderResults(stepResults, invested, futureValue);
  }
  stepInputs.forEach(el => el.addEventListener("input", updateStepUp));

  // seed all three with their default values so results show before any typing
  updateSip();
  updateLumpsum();
  updateStepUp();

  /* ------------------------------------------------------------
     14b. SETTINGS MODAL — opened from the ₹ mark, top left
     ------------------------------------------------------------ */
  const settingsModal = document.getElementById("settingsModal");
  const brandMarkBtn = document.getElementById("brandMarkBtn");
  const settingsClose = document.getElementById("settingsClose");
  const settingsOverlay = document.getElementById("settingsOverlay");
  const resetLedgerBtn = document.getElementById("resetLedgerBtn");

  function openSettingsModal() {
    settingsModal.hidden = false;
  }
  function closeSettingsModal() {
    settingsModal.hidden = true;
  }

  brandMarkBtn.addEventListener("click", openSettingsModal);
  settingsClose.addEventListener("click", closeSettingsModal);
  settingsOverlay.addEventListener("click", closeSettingsModal);
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !settingsModal.hidden) closeSettingsModal();
  });

  resetLedgerBtn.addEventListener("click", () => {
    const sure = confirm("Reset every amount, rate and duration in this ledger? This can't be undone.");
    if (!sure) return;

    ASSETS.forEach(a => {
      if (a.mode === "gold") {
        state.gold = 0;
        state.goldMonthly = 0;
      } else {
        state[a.key] = 0;
      }
      if (a.mode === "sip" || a.mode === "lump-growth") {
        params[a.key] = { rate: a.defaultRate, duration: a.defaultDuration };
      }
    });

    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      console.warn("Could not clear saved ledger data:", err);
    }

    // reflect the reset values back into every visible input
    document.querySelectorAll("input[data-key]").forEach(input => {
      input.value = "";
    });
    document.querySelectorAll("[data-rate-key]").forEach(input => {
      input.value = params[input.dataset.rateKey].rate;
    });
    document.querySelectorAll("[data-duration-key]").forEach(input => {
      input.value = params[input.dataset.durationKey].duration;
    });

    update();
    closeSettingsModal();
  });

  /* ------------------------------------------------------------
     15. INIT
     ------------------------------------------------------------ */
  update();
})();
