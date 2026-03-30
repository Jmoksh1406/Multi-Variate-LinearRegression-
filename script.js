/* =========================================================
   SCRIPT.JS — Multi-Variate Predictive Modeling Engine
   ========================================================= */

// -------- Coefficients (realistic dummy values) --------
const COEFFICIENTS = {
  b0: 20.0,   // intercept – baseline emission
  b1: 14.0,   // engine size (litres)
  b2: 0.65,   // vehicle speed (km/h)
  b3: 0.0018, // load weight (kg)
  b4: 0.4,    // ambient temperature (°C)
};

const FUEL_FACTORS = {
  petrol:   30,
  diesel:   45,
  electric:  0,
};

// -------- DOM References --------
const engineSlider = document.getElementById('engineSize');
const speedSlider  = document.getElementById('speed');
const loadSlider   = document.getElementById('load');
const tempSlider   = document.getElementById('temp');
const fuelSelect   = document.getElementById('fuel');

const engineOut = document.getElementById('engineSizeVal');
const speedOut  = document.getElementById('speedVal');
const loadOut   = document.getElementById('loadVal');
const tempOut   = document.getElementById('tempVal');

const predictBtn    = document.getElementById('predictBtn');
const resultCard    = document.getElementById('resultCard');
const placeholder   = document.getElementById('resultPlaceholder');
const resultContent = document.getElementById('resultContent');
const emissionValue = document.getElementById('emissionValue');
const levelBadge    = document.getElementById('levelBadge');
const interpretation = document.getElementById('interpretation');
const formulaDisplay = document.getElementById('formulaDisplay');

// -------- Live Slider Output --------
function syncOutput(slider, output, decimals = 0) {
  output.textContent = Number(slider.value).toFixed(decimals);
  slider.addEventListener('input', () => {
    output.textContent = Number(slider.value).toFixed(decimals);
  });
}

syncOutput(engineSlider, engineOut, 1);
syncOutput(speedSlider, speedOut);
syncOutput(loadSlider, loadOut);
syncOutput(tempSlider, tempOut);

// -------- Prediction Engine --------
function predictEmission(engine, speed, load, fuel, temp) {
  const fuelFactor = FUEL_FACTORS[fuel] ?? 0;
  return (
    COEFFICIENTS.b0 +
    COEFFICIENTS.b1 * engine +
    COEFFICIENTS.b2 * speed +
    COEFFICIENTS.b3 * load +
    COEFFICIENTS.b4 * temp +
    fuelFactor
  );
}

function classifyLevel(emission) {
  if (emission < 120) return { level: 'Low',    cls: 'level-low',    desc: 'This vehicle produces relatively low CO₂ emissions — comparable to a modern compact car or electric-assisted vehicle.' };
  if (emission < 220) return { level: 'Medium', cls: 'level-medium', desc: 'Moderate emission level — typical of mid-size diesel trucks or buses. Optimisation of speed and load may reduce output.' };
  return               { level: 'High',   cls: 'level-high',   desc: 'High emission output — indicative of heavy-load industrial vehicles. Consider alternative fuels or load reduction strategies.' };
}

// -------- Handle Prediction --------
predictBtn.addEventListener('click', () => {
  const engine = parseFloat(engineSlider.value);
  const speed  = parseFloat(speedSlider.value);
  const load   = parseFloat(loadSlider.value);
  const fuel   = fuelSelect.value;
  const temp   = parseFloat(tempSlider.value);

  const emission = predictEmission(engine, speed, load, fuel, temp);
  const rounded  = Math.max(0, emission).toFixed(1);
  const info     = classifyLevel(emission);

  // Show result
  placeholder.style.display = 'none';
  resultContent.classList.remove('hidden');

  emissionValue.textContent = rounded;

  levelBadge.textContent = info.level + ' Pollution';
  levelBadge.className   = 'level-badge ' + info.cls;

  interpretation.textContent = info.desc;

  // Formula display
  const fuelLabel = fuel.charAt(0).toUpperCase() + fuel.slice(1);
  formulaDisplay.innerHTML =
    `E = ${COEFFICIENTS.b0} + ${COEFFICIENTS.b1}×(${engine.toFixed(1)}) ` +
    `+ ${COEFFICIENTS.b2}×(${speed}) + ${COEFFICIENTS.b3}×(${load}) ` +
    `+ ${COEFFICIENTS.b4}×(${temp}) + fuel(${fuelLabel}:${FUEL_FACTORS[fuel]})<br>` +
    `<strong>E = ${rounded} g/km</strong>`;

  // Small animation
  resultCard.style.animation = 'none';
  void resultCard.offsetWidth;
  resultCard.style.animation = 'fadeUp 0.5s ease both';

  // Update chart
  updateChart(engine, load, fuel, temp);
});

// -------- Chart.js — Speed vs Emission --------
let emissionChart = null;

function updateChart(engine, load, fuel, temp) {
  const speeds = [];
  const emissions = [];

  for (let s = 0; s <= 180; s += 5) {
    speeds.push(s);
    emissions.push(Math.max(0, predictEmission(engine, s, load, fuel, temp)));
  }

  const ctx = document.getElementById('emissionChart').getContext('2d');

  if (emissionChart) {
    emissionChart.data.labels = speeds;
    emissionChart.data.datasets[0].data = emissions;
    emissionChart.update('none');
    return;
  }

  emissionChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: speeds,
      datasets: [{
        label: 'Predicted CO₂ (g/km)',
        data: emissions,
        fill: true,
        borderColor: '#38bdf8',
        backgroundColor: 'rgba(56, 189, 248, 0.08)',
        borderWidth: 2.5,
        pointRadius: 0,
        pointHoverRadius: 6,
        pointHoverBackgroundColor: '#38bdf8',
        tension: 0.35,
      }],
    },
    options: {
      responsive: true,
      interaction: { intersect: false, mode: 'index' },
      plugins: {
        legend: {
          labels: { color: '#8892a6', font: { family: "'Inter', sans-serif" } }
        },
        tooltip: {
          backgroundColor: '#1a2238',
          titleColor: '#e0e6f0',
          bodyColor: '#38bdf8',
          borderColor: 'rgba(56, 189, 248, 0.25)',
          borderWidth: 1,
          displayColors: false,
          callbacks: {
            title: (items) => `Speed: ${items[0].label} km/h`,
            label: (item) => `CO₂: ${item.raw.toFixed(1)} g/km`,
          }
        }
      },
      scales: {
        x: {
          title: { display: true, text: 'Vehicle Speed (km/h)', color: '#8892a6' },
          ticks: { color: '#8892a6' },
          grid: { color: 'rgba(255,255,255,0.04)' },
        },
        y: {
          title: { display: true, text: 'CO₂ Emission (g/km)', color: '#8892a6' },
          ticks: { color: '#8892a6' },
          grid: { color: 'rgba(255,255,255,0.04)' },
          beginAtZero: true,
        }
      }
    }
  });
}

// -------- Initial Chart with defaults --------
updateChart(
  parseFloat(engineSlider.value),
  parseFloat(loadSlider.value),
  fuelSelect.value,
  parseFloat(tempSlider.value)
);

// =========================================================
//  NULL HYPOTHESIS TESTING (Simulated t-test)
// =========================================================

// Realistic standard errors for each coefficient (simulated)
const STANDARD_ERRORS = {
  'Engine Size (β₁)':   { coeff: COEFFICIENTS.b1, se: 1.8  },
  'Speed (β₂)':         { coeff: COEFFICIENTS.b2, se: 0.09 },
  'Load Weight (β₃)':   { coeff: COEFFICIENTS.b3, se: 0.00035 },
  'Temperature (β₄)':   { coeff: COEFFICIENTS.b4, se: 0.18 },
};

// Approximate two-tailed p-value from t-statistic using a simple
// approximation (good enough for demonstration; real projects use
// statistical libraries or look-up tables).
function approxPValue(t, df) {
  // Using a rough approximation of the Student-t CDF
  // For |t| > ~6 the p-value is essentially 0
  const x = Math.abs(t);
  if (x === 0) return 1;
  // Abramowitz & Stegun approximation for normal CDF tail
  const a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741;
  const a4 = -1.453152027, a5 = 1.061405429, p2 = 0.3275911;
  const sign = x >= 0 ? 1 : -1;
  const xAdj = x / Math.sqrt(1 + x * x / df);   // adjust for t-dist
  const tVal = 1 / (1 + p2 * xAdj);
  const y = 1 - (((((a5 * tVal + a4) * tVal) + a3) * tVal + a2) * tVal + a1) * tVal * Math.exp(-xAdj * xAdj / 2);
  const cdf = 0.5 * (1 + sign * y);
  return Math.max(0, 2 * (1 - cdf));   // two-tailed
}

const hypBtn     = document.getElementById('runHypothesisBtn');
const hypResults = document.getElementById('hypothesisResults');
const hypVerdict = document.getElementById('hypothesisVerdict');

hypBtn.addEventListener('click', () => {
  const df = 45;  // degrees of freedom (simulated: n - k - 1)
  const alpha = 0.05;

  let html = '';
  // Header row
  html += `<div class="hyp-row hyp-header">
    <span class="hyp-name">Predictor</span>
    <span class="hyp-val">Coeff</span>
    <span class="hyp-val">SE</span>
    <span class="hyp-val">t-stat</span>
    <span></span>
  </div>`;

  const results = [];

  for (const [name, data] of Object.entries(STANDARD_ERRORS)) {
    const tStat = data.coeff / data.se;
    const pVal  = approxPValue(tStat, df);
    const reject = pVal < alpha;
    results.push({ name, coeff: data.coeff, se: data.se, tStat, pVal, reject });

    html += `<div class="hyp-row">
      <span class="hyp-name">${name}</span>
      <span class="hyp-val">${data.coeff.toFixed(2)}</span>
      <span class="hyp-val">${data.se.toFixed(2)}</span>
      <span class="hyp-val">${tStat.toFixed(2)}</span>
      <span class="hyp-decision ${reject ? 'hyp-reject' : 'hyp-accept'}">
        ${reject ? '✓ Reject H₀' : '✗ Fail to Reject H₀'} <small>(p=${pVal < 0.001 ? '<0.001' : pVal.toFixed(3)})</small>
      </span>
    </div>`;
  }

  hypResults.innerHTML = html;
  hypResults.classList.remove('hidden');

  // Verdict
  const significant = results.filter(r => r.reject).map(r => r.name);
  const insignificant = results.filter(r => !r.reject).map(r => r.name);

  let verdictHtml = '<h4>📋 Verdict</h4>';
  if (significant.length > 0) {
    verdictHtml += `<p><strong>Reject H₀ for:</strong> ${significant.join(', ')}. ` +
      `These predictors have a <strong>statistically significant</strong> effect on CO₂ emissions (p < 0.05). ` +
      `This means the observed relationship is unlikely to be due to chance alone.</p>`;
  }
  if (insignificant.length > 0) {
    verdictHtml += `<p><strong>Fail to reject H₀ for:</strong> ${insignificant.join(', ')}. ` +
      `These predictors did <strong>not</strong> show statistical significance at the 5% level. ` +
      `This does not prove they have no effect — only that the evidence is insufficient given the sample.</p>`;
  }
  verdictHtml += `<p style="margin-top:12px;font-size:0.82rem;opacity:0.7">` +
    `Significance level α = 0.05 · Degrees of freedom = ${df} · Two-tailed t-test</p>`;

  hypVerdict.innerHTML = verdictHtml;
  hypVerdict.classList.remove('hidden');

  // Re-trigger animation
  hypVerdict.style.animation = 'none';
  void hypVerdict.offsetWidth;
  hypVerdict.style.animation = 'fadeUp 0.5s ease both';
});

