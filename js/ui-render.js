import { LEAFLET_C_DAILY, getStandardAbwForDoc, getStandardTdfForAbw, getImpliedFrPercent } from './standards.js';
import { calcM1, calcM2, calcM3, calcM4, calcM5, calcM6, calcM7, calcM8, calcM9, calcM10 } from './calculators.js';

export const MODULES_META = [
  { id: 'm1', cat: 'Growth & Survival', title: 'M1 • Survival Rate (SR %)', sub: 'Biomass/ABW or Direct Count + FCR cross-check', info: 'SR% = (Live Shrimp / Stocked PL) × 100. Optimal benchmark ≥ 80%.' },
  { id: 'm2', cat: 'Growth & Survival', title: 'M2 • Average Daily Growth (ADG)', sub: 'Cumulative & interval g/day vs STP Leaflet D curve', info: 'ADG = (ABW₂ − ABW₁) / (DOC₂ − DOC₁). Compares against official STP Leaflet D midpoint curve.' },
  { id: 'm3', cat: 'Feed Management', title: 'M3 • Daily Feed (FR Method)', sub: 'Biomass × FR% with live STP Leaflet Implied FR hint', info: 'Daily Feed (kg) = Biomass (kg) × FR%. For ABW ≥ 3.0 g, shows official STP Leaflet D implied FR%.' },
  { id: 'm4', cat: 'Feed Management', title: 'M4 • Daily Feed (Index Method)', sub: 'Official STP Leaflet C (DOC 1–30) & Leaflet D (DOC 31+)', info: 'DOC 1–30 uses Leaflet C (kg/lakh stocked, SR locked). DOC 31+ interpolates Leaflet D ABW & TDF × SR.' },
  { id: 'm5', cat: 'Water Quality', title: 'M5 • Free Ammonia (NH₃-N)', sub: 'Toxic unionized ammonia via pKa(Temp, Salinity)', info: 'Computes unionized NH₃-N from TAN, pH, Temperature (°C), and Salinity (ppt) with ionic strength correction.' },
  { id: 'm6', cat: 'Water Quality', title: 'M6 • N:P Ratio (Lab / Spectro)', sub: 'NO₃ + TAN vs PO₄ elemental ratio for bloom stability', info: 'Converts NO₃ (×0.2259) and PO₄ (×0.3261) to elemental N & P. Target balanced diatom bloom: 10:1–20:1.' },
  { id: 'm7', cat: 'Aeration & Energy (INR)', title: 'M7 • Production per HP', sub: 'Biomass carrying capacity per aerator HP', info: 'Carrying capacity = Biomass (kg) / Installed HP. Earthen ≤ 500 kg/hp; HDPE/Lined ≤ 700 kg/hp [IN DEVELOPMENT].' },
  { id: 'm8', cat: 'Aeration & Energy (INR)', title: 'M8 • Daily Feed per HP', sub: 'Peak daily feed oxygen demand per aerator HP', info: 'Feed load = Daily Feed (kg) / Operating HP. Earthen ≤ 12 kg/day/hp; HDPE/Lined ≤ 18 kg/day/hp [IN DEVELOPMENT].' },
  { id: 'm9', cat: 'Aeration & Energy (INR)', title: 'M9 • Aeration Costs (₹ INR)', sub: 'kWh & INR cost (1 hp = 0.746 kW, motor eff.)', info: 'Input kW = (HP × 0.746) / Motor Efficiency. Multiplies daily kWh by INR tariff.' },
  { id: 'm10', cat: 'Aeration & Energy (INR)', title: 'M10 • Water Pumping Costs (₹ INR)', sub: 'Operator (HP/Hours) & Manager (Volume m³/Flow) modes', info: 'Calculates total energy, INR cost, and cost per m³ of water exchanged.' }
];

export function renderHome(container, state, onToggleSpecies) {
  const isVannamei = state.species === 'vannamei';
  container.innerHTML = `
    <section class="card hero-card">
      <h1 class="hero-title">Field Aquaculture Calculator</h1>
      <p class="hero-desc">Offline-ready decision tool for JAPFA STP Technical Support &amp; Sales teams. Built on official STP 2025–26 feed tables and field water/energy models.</p>
      <div class="species-context-bar">
        <div>
          <strong>Active Species:</strong>
          ${isVannamei ? '<span>P. vannamei (Official STP)</span>' : '<span>P. monodon <span class="badge-dev">IN DEVELOPMENT</span></span>'}
        </div>
        <button type="button" id="btn-switch-species" class="btn-outline-sm">Switch Species</button>
      </div>
      <a href="#menu" style="text-decoration:none;display:block;">
        <button type="button" class="btn-primary">Open 10 Field Calculators →</button>
      </a>
    </section>
    <section class="card">
      <strong style="font-size:0.88rem;">Quick Field Highlights</strong>
      <ul style="margin:8px 0 0;padding-left:18px;font-size:0.82rem;color:var(--text-secondary);">
        <li>Official STP Leaflet C (DOC 1–30) &amp; Leaflet D (DOC 31+) auto-interpolation</li>
        <li>Non-blocking Amber Field Sanity Notices for extreme field inputs</li>
        <li>1-Click WhatsApp Summary copy &amp; full offline operation</li>
      </ul>
    </section>
  `;
  container.querySelector('#btn-switch-species').addEventListener('click', onToggleSpecies);
}

export function renderMenu(container, state, onToggleSpecies) {
  const isVannamei = state.species === 'vannamei';
  const categories = ['Growth & Survival', 'Feed Management', 'Water Quality', 'Aeration & Energy (INR)'];

  let html = `
    <div class="nav-bar">
      <a href="#home" style="text-decoration:none;"><button type="button" class="btn-secondary">← Home</button></a>
      <button type="button" id="btn-menu-species" class="btn-outline-sm">
        ${isVannamei ? 'P. vannamei (Official)' : 'P. monodon [IN DEV]'}
      </button>
    </div>
  `;

  for (const cat of categories) {
    html += `<div class="cat-title">${cat}</div><div class="menu-grid">`;
    for (const m of MODULES_META.filter((x) => x.cat === cat)) {
      html += `
        <a href="#calc/${m.id}" class="menu-item">
          <div>
            <div class="menu-item-title">${m.title}</div>
            <div class="menu-item-sub">${m.sub}</div>
          </div>
          <span style="font-weight:800;color:var(--stp-orange);">→</span>
        </a>
      `;
    }
    html += `</div>`;
  }

  container.innerHTML = html;
  container.querySelector('#btn-menu-species').addEventListener('click', onToggleSpecies);
}

export function renderCalculator(container, moduleId, state, onShowInfo, onCopyText) {
  const meta = MODULES_META.find((m) => m.id === moduleId) || MODULES_META[0];
  container.innerHTML = `
    <div class="nav-bar">
      <a href="#menu" style="text-decoration:none;"><button type="button" class="btn-secondary">← All Calculators</button></a>
      <button type="button" id="btn-mod-info" class="btn-info" aria-label="Module Formula Info">i</button>
    </div>
    <section class="card">
      <h2 style="margin:0 0 4px;font-size:1.1rem;">${meta.title}</h2>
      <p style="margin:0 0 14px;font-size:0.8rem;color:var(--text-secondary);">${meta.sub}</p>
      <div id="calc-form-area"></div>
      <div class="action-row">
        <button type="button" id="btn-calculate" class="btn-primary">Calculate</button>
        <button type="button" id="btn-reset" class="btn-secondary">Reset</button>
      </div>
    </section>
    <div id="calc-result-area"></div>
  `;

  container.querySelector('#btn-mod-info').addEventListener('click', () => onShowInfo(meta.title, meta.info));

  const formArea = container.querySelector('#calc-form-area');
  const resultArea = container.querySelector('#calc-result-area');

  const calcBtn = container.querySelector('#btn-calculate');
  const mountForm = () => {
    resultArea.innerHTML = '';
    buildModuleForm(formArea, resultArea, calcBtn, moduleId, state, onCopyText);
  };

  mountForm();
  container.querySelector('#btn-reset').addEventListener('click', mountForm);
}

function renderResultBox(resultArea, res, onCopyText) {
  if (res.error) {
    resultArea.innerHTML = `<div class="amber-notice"><strong>Input Required:</strong> ${res.error}</div>`;
    return;
  }

  const warningsHtml = (res.warnings || [])
    .map((w) => `<div class="amber-notice"><strong>⚠ Field Sanity Notice:</strong> ${w}</div>`)
    .join('');

  const rowsHtml = (res.rows || [])
    .map((r) => `<div class="res-row"><span>${r.label}</span><span class="res-row-val">${r.value}</span></div>`)
    .join('');

  resultArea.innerHTML = `
    <div class="result-card ${res.status}">
      <div class="result-kpi-label">${res.kpiLabel}</div>
      <div class="result-kpi-value">${res.kpiValue}</div>
      <div class="result-status-pill">${res.statusLabel}</div>
      <div class="res-breakdown">${rowsHtml}</div>
      <button type="button" id="btn-copy-wa" class="btn-whatsapp">📋 Copy Summary (WhatsApp)</button>
    </div>
    ${warningsHtml}
  `;

  resultArea.querySelector('#btn-copy-wa').addEventListener('click', () => onCopyText(res.whatsapp));
  resultArea.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function buildModuleForm(formArea, resultArea, calcBtn, moduleId, state, onCopyText) {

  if (moduleId === 'm1') {
    let mode = 'biomass';
    const render = () => {
      formArea.innerHTML = `
        <div class="toggle-group">
          <button type="button" class="toggle-btn ${mode === 'biomass' ? 'active' : ''}" data-m="biomass">By Biomass &amp; ABW</button>
          <button type="button" class="toggle-btn ${mode === 'count' ? 'active' : ''}" data-m="count">By Direct Count</button>
        </div>
        <div class="form-group">
          <label class="form-label">Stocked PL (pcs)</label>
          <input type="number" id="m1-pl" class="form-input" placeholder="e.g. 100000" min="1" />
        </div>
        ${mode === 'biomass' ? `
          <div class="form-group">
            <label class="form-label">Harvested Biomass (kg)</label>
            <input type="number" id="m1-bio" class="form-input" placeholder="e.g. 1658.6" step="0.1" min="0" />
          </div>
          <div class="form-group">
            <label class="form-label">Harvest ABW (g)</label>
            <input type="number" id="m1-abw" class="form-input" placeholder="e.g. 19.51" step="0.01" min="0" />
          </div>
        ` : `
          <div class="form-group">
            <label class="form-label">Estimated Live Shrimp Count (pcs)</label>
            <input type="number" id="m1-cnt" class="form-input" placeholder="e.g. 85000" min="0" />
          </div>
          <div class="form-group">
            <label class="form-label">Optional ABW (g)</label>
            <input type="number" id="m1-abw" class="form-input" placeholder="Optional" step="0.01" min="0" />
          </div>
        `}
        <div class="form-group">
          <label class="form-label">Optional Cumulative Feed Used (kg)</label>
          <input type="number" id="m1-feed" class="form-input" placeholder="For FCR cross-check" step="0.1" min="0" />
        </div>
        <div class="form-group">
          <label class="form-label">Optional DOC (days)</label>
          <input type="number" id="m1-doc" class="form-input" placeholder="e.g. 100" min="1" />
        </div>
      `;
      formArea.querySelectorAll('.toggle-btn').forEach((b) => {
        b.addEventListener('click', () => { mode = b.dataset.m; render(); });
      });
    };
    render();
    calcBtn.onclick = () => {
      renderResultBox(resultArea, calcM1({
        mode,
        stockedPl: formArea.querySelector('#m1-pl').value,
        biomassKg: formArea.querySelector('#m1-bio')?.value,
        liveCount: formArea.querySelector('#m1-cnt')?.value,
        abw: formArea.querySelector('#m1-abw').value,
        totalFeed: formArea.querySelector('#m1-feed').value,
        doc: formArea.querySelector('#m1-doc').value
      }), onCopyText);
    };
  }

  else if (moduleId === 'm2') {
    formArea.innerHTML = `
      <div class="form-group">
        <label class="form-label">Current DOC (days)</label>
        <input type="number" id="m2-doc" class="form-input" placeholder="e.g. 70" min="1" />
      </div>
      <div class="form-group">
        <label class="form-label">Current ABW (g)</label>
        <input type="number" id="m2-abw" class="form-input" placeholder="e.g. 12.63" step="0.01" min="0" />
      </div>
      <div class="form-group">
        <label class="form-label">Previous Sampling DOC (optional)</label>
        <input type="number" id="m2-pdoc" class="form-input" placeholder="e.g. 60" min="1" />
      </div>
      <div class="form-group">
        <label class="form-label">Previous Sampling ABW (g, optional)</label>
        <input type="number" id="m2-pabw" class="form-input" placeholder="e.g. 10.40" step="0.01" min="0" />
      </div>
    `;
    calcBtn.onclick = () => {
      renderResultBox(resultArea, calcM2({
        doc: formArea.querySelector('#m2-doc').value,
        abw: formArea.querySelector('#m2-abw').value,
        prevDoc: formArea.querySelector('#m2-pdoc').value,
        prevAbw: formArea.querySelector('#m2-pabw').value
      }), onCopyText);
    };
  }

  else if (moduleId === 'm3') {
    formArea.innerHTML = `
      <div class="form-group">
        <label class="form-label">Stocked PL (pcs)</label>
        <input type="number" id="m3-pl" class="form-input" value="100000" min="1" />
      </div>
      <div class="form-group">
        <label class="form-label">Estimated Survival Rate SR (%)</label>
        <input type="number" id="m3-sr" class="form-input" value="85" step="0.1" min="1" />
      </div>
      <div class="form-group">
        <label class="form-label">Current ABW (g)</label>
        <input type="number" id="m3-abw" class="form-input" placeholder="e.g. 8.0" step="0.01" min="0" />
        <div id="m3-fr-hint" class="form-hint">Enter ABW ≥ 3.0 g to see STP Leaflet D Implied FR%.</div>
      </div>
      <div class="form-group">
        <label class="form-label">Target Feeding Rate FR (%)</label>
        <input type="number" id="m3-fr" class="form-input" placeholder="e.g. 3.5" step="0.01" min="0" />
      </div>
      <div class="form-group">
        <label class="form-label">Actual Feed Fed Today (kg, optional audit)</label>
        <input type="number" id="m3-act" class="form-input" placeholder="Optional" step="0.1" min="0" />
      </div>
    `;
    const abwInput = formArea.querySelector('#m3-abw');
    const hintEl = formArea.querySelector('#m3-fr-hint');
    abwInput.addEventListener('input', () => {
      const imp = getImpliedFrPercent(Number(abwInput.value));
      hintEl.textContent = imp !== null
        ? `STP Leaflet D Implied FR% at ${abwInput.value} g: ${imp.toFixed(2)}%`
        : 'Enter ABW ≥ 3.0 g to see STP Leaflet D Implied FR%.';
    });
    calcBtn.onclick = () => {
      renderResultBox(resultArea, calcM3({
        stockedPl: formArea.querySelector('#m3-pl').value,
        sr: formArea.querySelector('#m3-sr').value,
        abw: formArea.querySelector('#m3-abw').value,
        frPct: formArea.querySelector('#m3-fr').value,
        actualFeed: formArea.querySelector('#m3-act').value
      }), onCopyText);
    };
  }

  else if (moduleId === 'm4') {
    let abwManual = false;
    let idxManual = false;

    formArea.innerHTML = `
      <div class="form-group">
        <label class="form-label">Species Standard</label>
        <select id="m4-species" class="form-select">
          <option value="vannamei" ${state.species === 'vannamei' ? 'selected' : ''}>P. vannamei (Official STP 2025–26)</option>
          <option value="monodon" ${state.species === 'monodon' ? 'selected' : ''}>P. monodon [IN DEVELOPMENT]</option>
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Stocked PL (pcs)</label>
        <input type="number" id="m4-pl" class="form-input" value="100000" min="1" />
      </div>
      <div class="form-group">
        <label class="form-label">Day of Culture — DOC (days)</label>
        <input type="number" id="m4-doc" class="form-input" value="31" min="1" max="150" />
        <div id="m4-phase-hint" class="form-hint">DOC 31+: Grow-out phase (SR &amp; ABW active).</div>
      </div>
      <div class="form-group">
        <label class="form-label">Survival Rate — SR (%)</label>
        <input type="number" id="m4-sr" class="form-input" value="100" step="0.1" min="1" />
      </div>
      <div class="form-group">
        <div class="form-label-row">
          <label class="form-label">ABW (g)</label>
          <span>
            <span id="m4-abw-badge" class="badge-auto">STP Auto</span>
            <button type="button" id="m4-abw-reset" class="btn-outline-sm hidden" style="padding:2px 6px;font-size:0.7rem;">Reset</button>
          </span>
        </div>
        <input type="number" id="m4-abw" class="form-input" value="3.00" step="0.01" min="0" />
      </div>
      <div class="form-group">
        <div class="form-label-row">
          <label class="form-label">Feed Index / TDF (kg / 100k)</label>
          <span>
            <span id="m4-idx-badge" class="badge-auto">STP Auto</span>
            <button type="button" id="m4-idx-reset" class="btn-outline-sm hidden" style="padding:2px 6px;font-size:0.7rem;">Reset</button>
          </span>
        </div>
        <input type="number" id="m4-idx" class="form-input" value="18.00" step="0.01" min="0" />
      </div>
    `;

    const docEl = formArea.querySelector('#m4-doc');
    const srEl = formArea.querySelector('#m4-sr');
    const abwEl = formArea.querySelector('#m4-abw');
    const idxEl = formArea.querySelector('#m4-idx');
    const phaseHint = formArea.querySelector('#m4-phase-hint');
    const abwBadge = formArea.querySelector('#m4-abw-badge');
    const abwReset = formArea.querySelector('#m4-abw-reset');
    const idxBadge = formArea.querySelector('#m4-idx-badge');
    const idxReset = formArea.querySelector('#m4-idx-reset');

    const syncStandards = () => {
      const doc = Math.max(1, Math.round(Number(docEl.value) || 1));
      if (doc <= 30) {
        const cEntry = LEAFLET_C_DAILY[doc];
        phaseHint.textContent = `DOC ${doc} (Blind Feeding): SR & ABW locked per Leaflet C.`;
        srEl.value = '100';
        srEl.disabled = true;
        abwEl.value = '';
        abwEl.placeholder = 'Locked (Blind Feeding)';
        abwEl.disabled = true;
        abwManual = false;
        abwBadge.textContent = 'Locked';
        abwBadge.className = 'badge-auto';
        abwReset.classList.add('hidden');

        if (!idxManual) {
          idxEl.value = cEntry.kgPerLakh.toFixed(2);
          idxBadge.textContent = 'STP Auto';
          idxBadge.className = 'badge-auto';
          idxReset.classList.add('hidden');
        }
      } else {
        phaseHint.textContent = `DOC ${doc} (Grow-Out): Leaflet D linear interpolation active.`;
        srEl.disabled = false;
        abwEl.disabled = false;
        abwEl.placeholder = 'e.g. 12.63';

        if (!abwManual) {
          const stdAbw = getStandardAbwForDoc(doc);
          abwEl.value = stdAbw.toFixed(2);
          abwBadge.textContent = 'STP Auto';
          abwBadge.className = 'badge-auto';
          abwReset.classList.add('hidden');
        }

        const currentAbw = Number(abwEl.value) || getStandardAbwForDoc(doc);
        if (!idxManual) {
          const stdTdf = getStandardTdfForAbw(currentAbw);
          idxEl.value = stdTdf.toFixed(2);
          idxBadge.textContent = 'STP Auto';
          idxBadge.className = 'badge-auto';
          idxReset.classList.add('hidden');
        }
      }
    };

    docEl.addEventListener('input', syncStandards);
    abwEl.addEventListener('input', () => {
      abwManual = true;
      abwBadge.textContent = 'Manual Override';
      abwBadge.className = 'badge-manual';
      abwReset.classList.remove('hidden');
      if (!idxManual && Number(abwEl.value) > 0) {
        idxEl.value = getStandardTdfForAbw(Number(abwEl.value)).toFixed(2);
      }
    });
    idxEl.addEventListener('input', () => {
      idxManual = true;
      idxBadge.textContent = 'Manual Override';
      idxBadge.className = 'badge-manual';
      idxReset.classList.remove('hidden');
    });
    abwReset.addEventListener('click', () => { abwManual = false; syncStandards(); });
    idxReset.addEventListener('click', () => { idxManual = false; syncStandards(); });

    syncStandards();

    calcBtn.onclick = () => {
      renderResultBox(resultArea, calcM4({
        species: formArea.querySelector('#m4-species').value,
        stockedPl: formArea.querySelector('#m4-pl').value,
        doc: docEl.value,
        sr: srEl.value,
        abw: abwEl.value,
        feedIndex: idxEl.value
      }), onCopyText);
    };
  }

  else if (moduleId === 'm5') {
    formArea.innerHTML = `
      <div class="form-group">
        <label class="form-label">Total Ammonia Nitrogen — TAN (mg/L)</label>
        <input type="number" id="m5-tan" class="form-input" placeholder="e.g. 1.2" step="0.01" min="0" />
      </div>
      <div class="form-group">
        <label class="form-label">Pond Water pH</label>
        <input type="number" id="m5-ph" class="form-input" placeholder="e.g. 8.2" step="0.01" min="0" />
      </div>
      <div class="form-group">
        <label class="form-label">Water Temperature (°C)</label>
        <input type="number" id="m5-temp" class="form-input" value="29.0" step="0.1" />
      </div>
      <div class="form-group">
        <label class="form-label">Salinity (ppt)</label>
        <input type="number" id="m5-sal" class="form-input" value="15" step="0.5" min="0" />
      </div>
    `;
    calcBtn.onclick = () => {
      renderResultBox(resultArea, calcM5({
        tan: formArea.querySelector('#m5-tan').value,
        ph: formArea.querySelector('#m5-ph').value,
        temp: formArea.querySelector('#m5-temp').value,
        salinity: formArea.querySelector('#m5-sal').value
      }), onCopyText);
    };
  }

  else if (moduleId === 'm6') {
    let mode = 'compound';
    const render = () => {
      formArea.innerHTML = `
        <div class="toggle-group">
          <button type="button" class="toggle-btn ${mode === 'compound' ? 'active' : ''}" data-m="compound">Compound (NO₃ / PO₄)</button>
          <button type="button" class="toggle-btn ${mode === 'elemental' ? 'active' : ''}" data-m="elemental">Elemental (NO₃-N / PO₄-P)</button>
        </div>
        ${mode === 'compound' ? `
          <div class="form-group">
            <label class="form-label">Nitrate — NO₃ (mg/L)</label>
            <input type="number" id="m6-no3" class="form-input" placeholder="e.g. 10.0" step="0.01" min="0" />
          </div>
          <div class="form-group">
            <label class="form-label">TAN (mg/L, optional)</label>
            <input type="number" id="m6-tan" class="form-input" value="0.2" step="0.01" min="0" />
          </div>
          <div class="form-group">
            <label class="form-label">Orthophosphate — PO₄ (mg/L)</label>
            <input type="number" id="m6-po4" class="form-input" placeholder="e.g. 0.5" step="0.01" min="0" />
          </div>
        ` : `
          <div class="form-group">
            <label class="form-label">Nitrate-Nitrogen — NO₃-N (mg/L)</label>
            <input type="number" id="m6-no3n" class="form-input" placeholder="e.g. 2.26" step="0.01" min="0" />
          </div>
          <div class="form-group">
            <label class="form-label">TAN (mg/L, optional)</label>
            <input type="number" id="m6-tan" class="form-input" value="0.2" step="0.01" min="0" />
          </div>
          <div class="form-group">
            <label class="form-label">Phosphate-Phosphorus — PO₄-P (mg/L)</label>
            <input type="number" id="m6-po4p" class="form-input" placeholder="e.g. 0.16" step="0.01" min="0" />
          </div>
        `}
      `;
      formArea.querySelectorAll('.toggle-btn').forEach((b) => {
        b.addEventListener('click', () => { mode = b.dataset.m; render(); });
      });
    };
    render();
    calcBtn.onclick = () => {
      renderResultBox(resultArea, calcM6({
        mode,
        no3: formArea.querySelector('#m6-no3')?.value,
        po4: formArea.querySelector('#m6-po4')?.value,
        no3N: formArea.querySelector('#m6-no3n')?.value,
        po4P: formArea.querySelector('#m6-po4p')?.value,
        tan: formArea.querySelector('#m6-tan').value
      }), onCopyText);
    };
  }

  else if (moduleId === 'm7') {
    let pondType = 'earthen';
    const render = () => {
      formArea.innerHTML = `
        <div class="toggle-group">
          <button type="button" class="toggle-btn ${pondType === 'earthen' ? 'active' : ''}" data-p="earthen">Earthen Pond</button>
          <button type="button" class="toggle-btn ${pondType === 'lined' ? 'active' : ''}" data-p="lined">HDPE / Lined Pond</button>
        </div>
        <div class="form-group">
          <label class="form-label">Target / Harvest Biomass (kg)</label>
          <input type="number" id="m7-bio" class="form-input" placeholder="e.g. 4500" step="1" min="0" />
        </div>
        <div class="form-group">
          <label class="form-label">Total Installed Aerator HP</label>
          <input type="number" id="m7-hp" class="form-input" placeholder="e.g. 10" step="0.5" min="0" />
        </div>
      `;
      formArea.querySelectorAll('.toggle-btn').forEach((b) => {
        b.addEventListener('click', () => { pondType = b.dataset.p; render(); });
      });
    };
    render();
    calcBtn.onclick = () => {
      renderResultBox(resultArea, calcM7({
        pondType,
        biomassKg: formArea.querySelector('#m7-bio').value,
        totalHp: formArea.querySelector('#m7-hp').value
      }), onCopyText);
    };
  }

  else if (moduleId === 'm8') {
    let pondType = 'earthen';
    const render = () => {
      formArea.innerHTML = `
        <div class="toggle-group">
          <button type="button" class="toggle-btn ${pondType === 'earthen' ? 'active' : ''}" data-p="earthen">Earthen Pond</button>
          <button type="button" class="toggle-btn ${pondType === 'lined' ? 'active' : ''}" data-p="lined">HDPE / Lined Pond</button>
        </div>
        <div class="form-group">
          <label class="form-label">Peak Daily Feed (kg/day)</label>
          <input type="number" id="m8-feed" class="form-input" placeholder="e.g. 120" step="0.5" min="0" />
        </div>
        <div class="form-group">
          <label class="form-label">Operating Aerator HP</label>
          <input type="number" id="m8-hp" class="form-input" placeholder="e.g. 10" step="0.5" min="0" />
        </div>
      `;
      formArea.querySelectorAll('.toggle-btn').forEach((b) => {
        b.addEventListener('click', () => { pondType = b.dataset.p; render(); });
      });
    };
    render();
    calcBtn.onclick = () => {
      renderResultBox(resultArea, calcM8({
        pondType,
        dailyFeedKg: formArea.querySelector('#m8-feed').value,
        operatingHp: formArea.querySelector('#m8-hp').value
      }), onCopyText);
    };
  }

  else if (moduleId === 'm9') {
    formArea.innerHTML = `
      <div class="form-group">
        <label class="form-label">Total Aerator Power (HP)</label>
        <input type="number" id="m9-hp" class="form-input" value="10" step="0.5" min="0" />
      </div>
      <div class="form-group">
        <label class="form-label">Operating Hours per Day</label>
        <input type="number" id="m9-hrs" class="form-input" value="24" step="0.5" min="0" max="24" />
      </div>
      <div class="form-group">
        <label class="form-label">Motor Efficiency (%)</label>
        <input type="number" id="m9-eff" class="form-input" value="85" step="1" min="10" max="100" />
      </div>
      <div class="form-group">
        <label class="form-label">Electricity Tariff (₹ INR / kWh)</label>
        <input type="number" id="m9-tar" class="form-input" value="7.0" step="0.1" min="0" />
      </div>
      <div class="form-group">
        <label class="form-label">Projection Period (days)</label>
        <input type="number" id="m9-days" class="form-input" value="30" min="1" />
      </div>
    `;
    calcBtn.onclick = () => {
      renderResultBox(resultArea, calcM9({
        hp: formArea.querySelector('#m9-hp').value,
        hours: formArea.querySelector('#m9-hrs').value,
        efficiency: formArea.querySelector('#m9-eff').value,
        tariff: formArea.querySelector('#m9-tar').value,
        days: formArea.querySelector('#m9-days').value
      }), onCopyText);
    };
  }

  else if (moduleId === 'm10') {
    let mode = 'operator';
    const render = () => {
      formArea.innerHTML = `
        <div class="toggle-group">
          <button type="button" class="toggle-btn ${mode === 'operator' ? 'active' : ''}" data-m="operator">Operator (HP &amp; Hours)</button>
          <button type="button" class="toggle-btn ${mode === 'manager' ? 'active' : ''}" data-m="manager">Manager (Volume m³)</button>
        </div>
        <div class="form-group">
          <label class="form-label">Water Pump Power (HP)</label>
          <input type="number" id="m10-hp" class="form-input" value="15" step="0.5" min="0" />
        </div>
        ${mode === 'operator' ? `
          <div class="form-group">
            <label class="form-label">Pumping Hours per Day</label>
            <input type="number" id="m10-hrs" class="form-input" value="4" step="0.5" min="0" max="24" />
          </div>
          <div class="form-group">
            <label class="form-label">Period (days)</label>
            <input type="number" id="m10-days" class="form-input" value="30" min="1" />
          </div>
        ` : `
          <div class="form-group">
            <label class="form-label">Water Volume Pumped (m³)</label>
            <input type="number" id="m10-vol" class="form-input" value="5000" step="10" min="0" />
          </div>
          <div class="form-group">
            <label class="form-label">Pump Flow Rate (m³ / hour)</label>
            <input type="number" id="m10-flow" class="form-input" value="250" step="5" min="0" />
          </div>
        `}
        <div class="form-group">
          <label class="form-label">Motor Efficiency (%)</label>
          <input type="number" id="m10-eff" class="form-input" value="85" step="1" min="10" max="100" />
        </div>
        <div class="form-group">
          <label class="form-label">Electricity Tariff (₹ INR / kWh)</label>
          <input type="number" id="m10-tar" class="form-input" value="7.0" step="0.1" min="0" />
        </div>
      `;
      formArea.querySelectorAll('.toggle-btn').forEach((b) => {
        b.addEventListener('click', () => { mode = b.dataset.m; render(); });
      });
    };
    render();
    calcBtn.onclick = () => {
      renderResultBox(resultArea, calcM10({
        mode,
        hp: formArea.querySelector('#m10-hp').value,
        hours: formArea.querySelector('#m10-hrs')?.value,
        days: formArea.querySelector('#m10-days')?.value,
        volumeM3: formArea.querySelector('#m10-vol')?.value,
        flowRate: formArea.querySelector('#m10-flow')?.value,
        efficiency: formArea.querySelector('#m10-eff').value,
        tariff: formArea.querySelector('#m10-tar').value
      }), onCopyText);
    };
  }
}