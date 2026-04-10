/**
 * ============================================================
 * FIBER-REINFORCED COMPOSITE SIMULATOR — script.js
 * Author: Nalin M | 2026
 * Uses: Chart.js (CDN)
 * ============================================================
 */

// ─── MATERIAL DATABASE ──────────────────────────────────────
/**
 * Fiber properties (at 100% volume fraction)
 *   strength : MPa
 *   density  : g/cm³
 *   costIndex: 0–100
 */
const FIBERS = {
  glass:  { strength: 2000, density: 2.54, costIndex: 18,  label: 'Glass Fiber',  color: '#60a5fa' },
  carbon: { strength: 3500, density: 1.76, costIndex: 82,  label: 'Carbon Fiber', color: '#a78bfa' },
  aramid: { strength: 2900, density: 1.44, costIndex: 45,  label: 'Aramid Fiber', color: '#fbbf24' },
};

/**
 * Matrix properties (at 100% volume fraction)
 *   strengthFactor : relative multiplier applied to composite strength
 */
const MATRICES = {
  thermoset: {
    strength: 80,      // MPa
    density:  1.25,    // g/cm³
    costIndex: 10,
    strengthBonus: 1.05, // 5% bonus for higher cure density
    label: 'Thermosetting Polymer',
    desc:  'Higher strength · Lower recyclability',
    badge: 'Thermoset',
  },
  thermoplastic: {
    strength: 60,
    density:  1.10,
    costIndex: 8,
    strengthBonus: 0.96,
    label: 'Thermoplastic Polymer',
    desc:  'Higher toughness · Recyclable',
    badge: 'Thermoplastic',
  },
};

// ─── SPARKLINE DATA HISTORY ──────────────────────────────────
const HISTORY_LEN = 20;
const history = {
  strength: [],
  density:  [],
  cost:     [],
};

// ─── STATE ──────────────────────────────────────────────────
let state = {
  fiber:   'glass',
  matrix:  'thermoset',
  vf:      40,          // fiber volume fraction (%)
  prop:    'all',       // active chart property
};

// ─── PREVIOUS VALUES (for delta indicators) ─────────────────
let prev = { strength: null, density: null, cost: null };

// ─── CHART INSTANCES ─────────────────────────────────────────
let mainChart     = null;
let sparkStrength = null;
let sparkDensity  = null;
let sparkCost     = null;

// ─── RULE OF MIXTURES ────────────────────────────────────────
/**
 * Calculates composite property using linear rule of mixtures.
 * Pc = Vf·Pf + Vm·Pm   where Vm = 1 - Vf
 * @param {number} vf   - fiber volume fraction [0,1]
 * @param {number} pf   - fiber property value
 * @param {number} pm   - matrix property value
 * @returns {number}
 */
function ruleMixtures(vf, pf, pm) {
  return vf * pf + (1 - vf) * pm;
}

/**
 * Compute all three properties for a given Vf (0–100).
 * @param {string} fiberKey
 * @param {string} matrixKey
 * @param {number} vfPct  (0–100)
 * @returns {{ strength, density, cost }}
 */
function computeProperties(fiberKey, matrixKey, vfPct) {
  const f   = FIBERS[fiberKey];
  const m   = MATRICES[matrixKey];
  const vf  = vfPct / 100;

  const strength = ruleMixtures(vf, f.strength, m.strength) * m.strengthBonus;
  const density  = ruleMixtures(vf, f.density,  m.density);
  const cost     = ruleMixtures(vf, f.costIndex, m.costIndex);

  return {
    strength: +strength.toFixed(1),
    density:  +density.toFixed(3),
    cost:     +cost.toFixed(1),
  };
}

/**
 * Build a full array of property values across 0–100% Vf (step 5).
 */
function buildCurveData(fiberKey, matrixKey) {
  const labels = [], strengthData = [], densityData = [], costData = [];
  for (let v = 0; v <= 100; v += 5) {
    const p = computeProperties(fiberKey, matrixKey, v);
    labels.push(v + '%');
    strengthData.push(p.strength);
    densityData.push(p.density);
    costData.push(p.cost);
  }
  return { labels, strengthData, densityData, costData };
}

// ─── MAIN CHART SETUP ────────────────────────────────────────
function buildMainChart() {
  const ctx = document.getElementById('main-chart').getContext('2d');

  const { labels, strengthData, densityData, costData } = buildCurveData(state.fiber, state.matrix);

  const datasets = [
    {
      id: 'strength',
      label: 'Tensile Strength (MPa)',
      data: strengthData,
      borderColor: '#22d3a0',
      backgroundColor: 'rgba(34,211,160,0.08)',
      borderWidth: 2.5,
      pointBackgroundColor: '#22d3a0',
      pointRadius: 3,
      pointHoverRadius: 6,
      tension: 0.4,
      fill: true,
      yAxisID: 'yStrength',
    },
    {
      id: 'density',
      label: 'Density (g/cm³)',
      data: densityData,
      borderColor: '#60a5fa',
      backgroundColor: 'rgba(96,165,250,0.08)',
      borderWidth: 2.5,
      pointBackgroundColor: '#60a5fa',
      pointRadius: 3,
      pointHoverRadius: 6,
      tension: 0.4,
      fill: true,
      yAxisID: 'yDensity',
    },
    {
      id: 'cost',
      label: 'Cost Index',
      data: costData,
      borderColor: '#f87171',
      backgroundColor: 'rgba(248,113,113,0.08)',
      borderWidth: 2.5,
      pointBackgroundColor: '#f87171',
      pointRadius: 3,
      pointHoverRadius: 6,
      tension: 0.4,
      fill: true,
      yAxisID: 'yCost',
    },
  ];

  const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
  const gridColor  = isDark ? 'rgba(99,120,255,0.08)' : 'rgba(0,0,0,0.06)';
  const labelColor = isDark ? '#8892b0' : '#3d4a7a';
  const legendColor = isDark ? '#e8ecff' : '#12163a';

  mainChart = new Chart(ctx, {
    type: 'line',
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      interaction: { mode: 'index', intersect: false },
      animation: { duration: 500, easing: 'easeInOutQuart' },
      plugins: {
        legend: {
          labels: {
            color: legendColor,
            font: { family: "'Inter', sans-serif", size: 12, weight: '600' },
            usePointStyle: true,
            pointStyleWidth: 10,
            padding: 20,
          }
        },
        tooltip: {
          backgroundColor: isDark ? 'rgba(24,28,53,0.95)' : 'rgba(255,255,255,0.97)',
          titleColor: legendColor,
          bodyColor: labelColor,
          borderColor: 'rgba(99,120,255,0.3)',
          borderWidth: 1,
          cornerRadius: 10,
          padding: 12,
          titleFont: { size: 12, weight: '700' },
          bodyFont: { size: 11, family: "'JetBrains Mono', monospace" },
          callbacks: {
            title: (items) => `Vf = ${items[0].label}`,
          }
        },
        // Vertical line at current Vf
        annotation: undefined,
      },
      scales: {
        x: {
          grid: { color: gridColor },
          ticks: { color: labelColor, font: { family: "'JetBrains Mono', monospace", size: 10 }, maxTicksLimit: 11 },
          title: { display: true, text: 'Fiber Volume Fraction (Vf)', color: labelColor, font: { size: 12, weight: '600' } },
        },
        yStrength: {
          type: 'linear',
          position: 'left',
          grid: { color: gridColor },
          ticks: { color: '#22d3a0', font: { family: "'JetBrains Mono', monospace", size: 10 } },
          title: { display: true, text: 'Strength (MPa)', color: '#22d3a0', font: { size: 11, weight: '600' } },
        },
        yDensity: {
          type: 'linear',
          position: 'right',
          grid: { drawOnChartArea: false },
          ticks: { color: '#60a5fa', font: { family: "'JetBrains Mono', monospace", size: 10 } },
          title: { display: true, text: 'Density (g/cm³)', color: '#60a5fa', font: { size: 11, weight: '600' } },
        },
        yCost: {
          type: 'linear',
          position: 'right',
          grid: { drawOnChartArea: false },
          ticks: { color: '#f87171', font: { family: "'JetBrains Mono', monospace", size: 10 } },
          title: { display: true, text: 'Cost Index', color: '#f87171', font: { size: 11, weight: '600' } },
        },
      }
    }
  });
}

/**
 * Update main chart data without destroying the instance (smooth transition).
 */
function updateMainChart() {
  if (!mainChart) return;
  const { labels, strengthData, densityData, costData } = buildCurveData(state.fiber, state.matrix);

  mainChart.data.labels = labels;
  mainChart.data.datasets[0].data = strengthData;
  mainChart.data.datasets[1].data = densityData;
  mainChart.data.datasets[2].data = costData;

  // Apply visibility based on selected prop
  mainChart.data.datasets.forEach((ds) => {
    ds.hidden = (state.prop !== 'all') && (ds.id !== state.prop);
  });

  mainChart.update();
}

// ─── SPARKLINES ──────────────────────────────────────────────
function buildSparkline(canvasId, color) {
  const ctx = document.getElementById(canvasId).getContext('2d');
  return new Chart(ctx, {
    type: 'line',
    data: {
      labels: Array(HISTORY_LEN).fill(''),
      datasets: [{
        data: Array(HISTORY_LEN).fill(null),
        borderColor: color,
        borderWidth: 1.5,
        pointRadius: 0,
        tension: 0.4,
        fill: false,
      }]
    },
    options: {
      animation: false,
      responsive: false,
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: { x: { display: false }, y: { display: false } },
    }
  });
}

function pushSparkline(chart, value) {
  const data = chart.data.datasets[0].data;
  data.push(value);
  if (data.length > HISTORY_LEN) data.shift();
  chart.update('none');
}

// ─── UI UPDATE ───────────────────────────────────────────────
function updatePropertyCards(props) {
  const keys = ['strength', 'density', 'cost'];

  keys.forEach((key) => {
    const el    = document.getElementById('val-' + key);
    const barEl = document.getElementById('bar-' + key);
    const deltaEl = document.getElementById('delta-' + key);

    const val = props[key];
    const old = prev[key];

    // Show δ indicator
    if (old !== null) {
      const diff = val - old;
      if (Math.abs(diff) > 0.05) {
        const sign = diff > 0 ? '+' : '';
        deltaEl.textContent = sign + (key === 'density' ? diff.toFixed(3) : diff.toFixed(1));
        deltaEl.className = 'prop-delta show ' + (diff > 0 ? 'up' : 'down');
        setTimeout(() => { deltaEl.className = 'prop-delta'; }, 2000);
      }
    }

    // Value + pulse animation
    el.textContent = key === 'density' ? val.toFixed(3) : val.toFixed(1);
    el.classList.remove('value-update');
    void el.offsetWidth; // reflow
    el.classList.add('value-update');

    // Progress bar
    const pct = {
      strength: (val / 3700) * 100,
      density:  ((val - 1.0) / (2.8 - 1.0)) * 100,
      cost:     val,
    }[key];
    barEl.style.width = Math.min(100, Math.max(0, pct)).toFixed(1) + '%';

    prev[key] = val;
  });
}

function updateSparklines(props) {
  pushSparkline(sparkStrength, props.strength);
  pushSparkline(sparkDensity,  props.density);
  pushSparkline(sparkCost,     props.cost);
}

function updateSummary(props) {
  const fiber  = FIBERS[state.fiber];
  const matrix = MATRICES[state.matrix];
  const vf     = state.vf;

  // Build tags
  const tags = [];

  if (props.strength > 2500) tags.push({ label: 'High Strength', cls: 'stag-good' });
  else if (props.strength > 1500) tags.push({ label: 'Med Strength', cls: 'stag-info' });
  else tags.push({ label: 'Low Strength', cls: 'stag-warn' });

  if (props.density < 1.7) tags.push({ label: 'Ultra Light', cls: 'stag-good' });
  else if (props.density < 2.0) tags.push({ label: 'Lightweight', cls: 'stag-info' });
  else tags.push({ label: 'Medium Weight', cls: 'stag-warn' });

  if (props.cost < 25) tags.push({ label: 'Low Cost', cls: 'stag-good' });
  else if (props.cost < 60) tags.push({ label: 'Moderate Cost', cls: 'stag-warn' });
  else tags.push({ label: 'High Cost', cls: 'stag-bad' });

  if (state.matrix === 'thermoplastic') tags.push({ label: 'Recyclable', cls: 'stag-info' });

  const icons = { glass: '🔵', carbon: '⚫', aramid: '🟡' };

  document.getElementById('summary-icon').textContent = icons[state.fiber] || '🔬';
  document.getElementById('summary-text').innerHTML = `
    <strong>${fiber.label}</strong> reinforced <strong>${matrix.label}</strong> composite at
    <strong>${vf}% fiber volume fraction</strong>.
    Achieves a tensile strength of <strong>${props.strength.toFixed(1)} MPa</strong>,
    density of <strong>${props.density.toFixed(3)} g/cm³</strong>,
    and a cost index of <strong>${props.cost.toFixed(1)}</strong>.
    ${state.matrix === 'thermoset'
      ? 'The thermoset matrix provides excellent dimensional stability and creep resistance but is not recyclable.'
      : 'The thermoplastic matrix offers superior impact toughness and recyclability, ideal for sustainable manufacturing.'}
  `;

  const tagsEl = document.getElementById('summary-tags');
  tagsEl.innerHTML = tags.map(t => `<span class="stag ${t.cls}">${t.label}</span>`).join('');
}

// ─── SLIDER FILL VISUAL ──────────────────────────────────────
function updateSliderFill(pct) {
  document.getElementById('slider-fill').style.width = pct + '%';
  document.getElementById('vf-display').textContent = pct + '%';
}

// ─── FIBER CHIP SYNC ─────────────────────────────────────────
function syncFiberChips(fiberKey) {
  document.querySelectorAll('.chip').forEach((chip) => {
    chip.classList.toggle('active', chip.dataset.val === fiberKey);
  });
}

// ─── MATRIX BADGE SYNC ───────────────────────────────────────
function syncMatrixBadge(matrixKey) {
  const m = MATRICES[matrixKey];
  document.getElementById('matrix-badge').textContent = m.badge;
  document.getElementById('matrix-desc').textContent  = m.desc;
}

// ─── MAIN SIMULATION TICK ────────────────────────────────────
function simulate() {
  const props = computeProperties(state.fiber, state.matrix, state.vf);

  updatePropertyCards(props);
  updateSparklines(props);
  updateSummary(props);
  updateMainChart();
}

// ─── EVENT LISTENERS ─────────────────────────────────────────

// Fiber dropdown
document.getElementById('fiber-select').addEventListener('change', (e) => {
  state.fiber = e.target.value;
  syncFiberChips(state.fiber);
  simulate();
});

// Fiber chips (alternate input)
document.getElementById('fiber-chips').addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  state.fiber = chip.dataset.val;
  document.getElementById('fiber-select').value = state.fiber;
  syncFiberChips(state.fiber);
  simulate();
});

// Matrix dropdown
document.getElementById('matrix-select').addEventListener('change', (e) => {
  state.matrix = e.target.value;
  syncMatrixBadge(state.matrix);
  simulate();
});

// Volume fraction slider
document.getElementById('vf-slider').addEventListener('input', (e) => {
  state.vf = +e.target.value;
  updateSliderFill(state.vf);
  simulate();
});

// Chart toggle buttons
document.querySelectorAll('.chart-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.chart-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.prop = btn.dataset.prop;
    updateMainChart();
  });
});

// Reset button
document.getElementById('reset-btn').addEventListener('click', () => {
  state = { fiber: 'glass', matrix: 'thermoset', vf: 40, prop: state.prop };

  document.getElementById('fiber-select').value  = 'glass';
  document.getElementById('matrix-select').value = 'thermoset';
  document.getElementById('vf-slider').value     = '40';

  updateSliderFill(40);
  syncFiberChips('glass');
  syncMatrixBadge('thermoset');

  // Clear history
  Object.keys(history).forEach(k => history[k].length = 0);
  ['sparkline-strength', 'sparkline-density', 'sparkline-cost'].forEach((id) => {
    const chart = [sparkStrength, sparkDensity, sparkCost][['sparkline-strength','sparkline-density','sparkline-cost'].indexOf(id)];
    if (chart) {
      chart.data.datasets[0].data = Array(HISTORY_LEN).fill(null);
      chart.update('none');
    }
  });

  prev = { strength: null, density: null, cost: null };
  simulate();
});

// Dark mode toggle
const toggleBtn  = document.getElementById('dark-mode-toggle');
const themeIcon  = document.getElementById('theme-icon');

toggleBtn.addEventListener('click', () => {
  const isLight = document.documentElement.getAttribute('data-theme') === 'light';
  document.documentElement.setAttribute('data-theme', isLight ? 'dark' : 'light');
  themeIcon.textContent = isLight ? '🌙' : '☀️';
  // Rebuild chart with new theme colors
  if (mainChart) {
    mainChart.destroy();
    mainChart = null;
  }
  buildMainChart();
  updateMainChart();
});

// ─── INIT ─────────────────────────────────────────────────────
function init() {
  // Initial slider fill
  updateSliderFill(state.vf);
  syncFiberChips(state.fiber);
  syncMatrixBadge(state.matrix);

  // Build sparklines
  sparkStrength = buildSparkline('sparkline-strength', '#22d3a0');
  sparkDensity  = buildSparkline('sparkline-density',  '#60a5fa');
  sparkCost     = buildSparkline('sparkline-cost',     '#f87171');

  // Build main chart
  buildMainChart();

  // Run first simulation
  simulate();

  // Seed sparklines with curve data to look alive on load
  for (let v = 0; v <= 80; v += 20) {
    const p = computeProperties(state.fiber, state.matrix, v);
    pushSparkline(sparkStrength, p.strength);
    pushSparkline(sparkDensity,  p.density);
    pushSparkline(sparkCost,     p.cost);
  }
}

// Wait for DOM + Chart.js to load
window.addEventListener('DOMContentLoaded', init);
