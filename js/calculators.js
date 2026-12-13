import {
  LEAFLET_C_DAILY,
  IN_DEVELOPMENT_STANDARDS,
  getStandardAbwForDoc,
  getStandardTdfForAbw,
  getFeedCodeForAbw,
  getImpliedFrPercent
} from './standards.js';

const fmt = (n, d = 2) => Number.isFinite(n) ? n.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d }) : '0.00';
const fmtInt = (n) => Number.isFinite(n) ? Math.round(n).toLocaleString('en-IN') : '0';

export function calcM1(input) {
  const mode = input.mode || 'biomass';
  const stockedPl = Number(input.stockedPl);
  const totalFeed = Number(input.totalFeed) || 0;
  const doc = Number(input.doc) || 0;
  if (stockedPl <= 0) return { error: 'Stocked PL must be greater than 0.' };

  let liveCount = 0;
  let biomassKg = 0;
  const abw = Number(input.abw) || 0;

  if (mode === 'biomass') {
    biomassKg = Number(input.biomassKg);
    if (biomassKg <= 0 || abw <= 0) return { error: 'Harvest Biomass (kg) and ABW (g) must be greater than 0.' };
    liveCount = (biomassKg * 1000) / abw;
  } else {
    liveCount = Number(input.liveCount);
    if (liveCount <= 0) return { error: 'Estimated Live Count must be greater than 0.' };
    biomassKg = abw > 0 ? (liveCount * abw) / 1000 : 0;
  }

  const sr = (liveCount / stockedPl) * 100;
  const fcr = (totalFeed > 0 && biomassKg > 0) ? (totalFeed / biomassKg) : null;

  let status = 'green';
  let statusLabel = 'Optimal Survival (≥ 80%)';
  if (sr < 65) { status = 'red'; statusLabel = 'Low Survival (< 65%)'; }
  else if (sr < 80) { status = 'yellow'; statusLabel = 'Moderate Survival (65–79.9%)'; }

  const warnings = [];
  if (sr > 100) warnings.push(`Calculated SR is ${fmt(sr, 1)}% (> 100%). Verify Stocked PL count, hatchery bonus PL, or ABW sampling accuracy.`);
  if (fcr !== null && fcr < 0.8 && doc > 90) warnings.push(`Implied FCR is ${fmt(fcr, 2)} at DOC ${doc} (> 90). Cross-check total feed logs and harvest weight.`);

  const rows = [
    { label: 'Estimated Live Shrimp', value: `${fmtInt(liveCount)} pcs` },
    { label: 'Harvest Biomass', value: biomassKg > 0 ? `${fmt(biomassKg, 1)} kg` : 'N/A' }
  ];
  if (fcr !== null) rows.push({ label: 'Realized FCR', value: fmt(fcr, 2) });

  return {
    moduleId: 'M1',
    title: 'Survival Rate (SR %)',
    kpiLabel: 'Survival Rate (SR)',
    kpiValue: `${fmt(sr, 1)}%`,
    status,
    statusLabel,
    rows,
    warnings,
    whatsapp: `*STP AquaCalc — Survival Rate (M1)*\n• Stocked PL: ${fmtInt(stockedPl)}\n• Live Count: ${fmtInt(liveCount)} pcs\n• Survival Rate: *${fmt(sr, 1)}%* (${statusLabel})${biomassKg > 0 ? `\n• Biomass: ${fmt(biomassKg, 1)} kg` : ''}${fcr !== null ? `\n• FCR: ${fmt(fcr, 2)}` : ''}`
  };
}

export function calcM2(input) {
  const doc = Number(input.doc);
  const abw = Number(input.abw);
  const prevDoc = Number(input.prevDoc) || 0;
  const prevAbw = Number(input.prevAbw) || 0;
  if (doc <= 0 || abw <= 0) return { error: 'Current DOC and Current ABW (g) must be greater than 0.' };

  const cumAdg = abw / doc;
  let intervalAdg = null;
  if (prevDoc > 0 && prevAbw > 0 && doc > prevDoc) {
    intervalAdg = (abw - prevAbw) / (doc - prevDoc);
  }

  const refAdg = intervalAdg !== null ? intervalAdg : cumAdg;
  const minGreen = doc >= 31 ? 0.20 : 0.10;
  const minYellow = doc >= 31 ? 0.14 : 0.07;

  let status = 'green';
  let statusLabel = `Strong Growth (≥ ${minGreen.toFixed(2)} g/day)`;
  if (refAdg < minYellow) { status = 'red'; statusLabel = `Slow Growth (< ${minYellow.toFixed(2)} g/day)`; }
  else if (refAdg < minGreen) { status = 'yellow'; statusLabel = `Moderate Growth (${minYellow.toFixed(2)}–${(minGreen - 0.01).toFixed(2)} g/day)`; }

  const stdAbw = getStandardAbwForDoc(doc);
  const feedCode = getFeedCodeForAbw(abw);
  const warnings = [];
  if (refAdg > 0.65) warnings.push(`ADG of ${fmt(refAdg, 2)} g/day is unusually high for P. vannamei. Verify sampling weight.`);

  const rows = [
    { label: 'Cumulative ADG (from DOC 1)', value: `${fmt(cumAdg, 3)} g/day` }
  ];
  if (intervalAdg !== null) rows.push({ label: `Interval ADG (DOC ${prevDoc}→${doc})`, value: `${fmt(intervalAdg, 3)} g/day` });
  if (stdAbw !== null) rows.push({ label: `STP Leaflet D Std ABW (DOC ${doc})`, value: `${fmt(stdAbw, 2)} g` });
  rows.push({ label: '25kg Bag Feed Code', value: feedCode });

  return {
    moduleId: 'M2',
    title: 'Average Daily Growth (ADG)',
    kpiLabel: intervalAdg !== null ? 'Interval ADG' : 'Cumulative ADG',
    kpiValue: `${fmt(refAdg, 2)} g/day`,
    status,
    statusLabel,
    rows,
    warnings,
    whatsapp: `*STP AquaCalc — ADG Growth Check (M2)*\n• DOC: ${doc} | ABW: ${fmt(abw, 2)} g\n• Cumulative ADG: ${fmt(cumAdg, 2)} g/day${intervalAdg !== null ? `\n• Interval ADG: *${fmt(intervalAdg, 2)} g/day*` : ''}\n• Feed Code: *${feedCode}*`
  };
}

export function calcM3(input) {
  const stockedPl = Number(input.stockedPl);
  const sr = Number(input.sr);
  const abw = Number(input.abw);
  const frPct = Number(input.frPct);
  const actualFeed = Number(input.actualFeed) || 0;

  if (stockedPl <= 0 || sr <= 0 || abw <= 0 || frPct <= 0) {
    return { error: 'Stocked PL, SR%, ABW (g), and Feeding Rate (%) must be greater than 0.' };
  }

  const liveShrimp = stockedPl * (sr / 100);
  const biomassKg = (liveShrimp * abw) / 1000;
  const dailyFeedKg = biomassKg * (frPct / 100);
  const impliedFr = getImpliedFrPercent(abw);
  const feedCode = getFeedCodeForAbw(abw);

  let status = 'green';
  let statusLabel = 'Within Recommended Range';
  let devPct = null;

  if (actualFeed > 0) {
    devPct = ((actualFeed - dailyFeedKg) / dailyFeedKg) * 100;
    const absDev = Math.abs(devPct);
    if (absDev > 20) { status = 'red'; statusLabel = `High Feed Deviation (${devPct > 0 ? '+' : ''}${fmt(devPct, 1)}%)`; }
    else if (absDev > 10) { status = 'yellow'; statusLabel = `Moderate Deviation (${devPct > 0 ? '+' : ''}${fmt(devPct, 1)}%)`; }
    else { status = 'green'; statusLabel = `On Target (${devPct > 0 ? '+' : ''}${fmt(devPct, 1)}%)`; }
  } else if (impliedFr !== null) {
    const frDiff = Math.abs(frPct - impliedFr) / impliedFr;
    if (frDiff > 0.25) { status = 'yellow'; statusLabel = `Differs from STP Leaflet Implied FR (${fmt(impliedFr, 2)}%)`; }
    else { status = 'green'; statusLabel = `Aligned with STP Leaflet Implied FR (${fmt(impliedFr, 2)}%)`; }
  }

  const warnings = [];
  if (sr > 100) warnings.push(`SR entered is ${fmt(sr, 1)}% (> 100%). Confirm survival assumption.`);
  if (frPct > 12) warnings.push(`Feeding Rate ${fmt(frPct, 2)}% is very high for ABW ${fmt(abw, 2)} g. Check check-tray consumption.`);

  const rows = [
    { label: 'Estimated Biomass', value: `${fmt(biomassKg, 1)} kg` },
    { label: '25kg Bags / Day', value: `${fmt(dailyFeedKg / 25, 2)} bags` },
    { label: '25kg Bag Feed Code', value: feedCode }
  ];
  if (impliedFr !== null) rows.push({ label: 'STP Leaflet Implied FR%', value: `${fmt(impliedFr, 2)}%` });
  if (actualFeed > 0) rows.push({ label: 'Actual Feed vs Target', value: `${fmt(actualFeed, 2)} kg (${devPct > 0 ? '+' : ''}${fmt(devPct, 1)}%)` });

  return {
    moduleId: 'M3',
    title: 'Daily Feed (FR Method)',
    kpiLabel: 'Target Daily Feed',
    kpiValue: `${fmt(dailyFeedKg, 2)} kg/day`,
    status,
    statusLabel,
    rows,
    warnings,
    whatsapp: `*STP AquaCalc — Daily Feed FR Method (M3)*\n• Stocked: ${fmtInt(stockedPl)} PL | SR: ${fmt(sr, 1)}%\n• ABW: ${fmt(abw, 2)} g | Biomass: ${fmt(biomassKg, 1)} kg\n• FR: ${fmt(frPct, 2)}% → Target: *${fmt(dailyFeedKg, 2)} kg/day* (${feedCode})`
  };
}

export function calcM4(input) {
  const species = input.species || 'vannamei';
  const stockedPl = Number(input.stockedPl);
  const doc = Math.round(Number(input.doc));
  if (stockedPl <= 0 || doc < 1) return { error: 'Stocked PL and DOC (≥ 1) must be greater than 0.' };

  const lakhs = stockedPl / 100000;
  const isBlind = doc <= 30;
  const warnings = [];
  if (doc > 120) warnings.push(`DOC ${doc} exceeds Leaflet D range (DOC 115.5–120). Curve clamped at 24.00 g / 46.75 kg/lakh.`);

  if (isBlind) {
    const clampedDoc = Math.min(30, Math.max(1, doc));
    const entry = LEAFLET_C_DAILY[clampedDoc];
    const indexVal = Number(input.feedIndex) > 0 ? Number(input.feedIndex) : entry.kgPerLakh;
    const speciesFactor = species === 'monodon' ? IN_DEVELOPMENT_STANDARDS.monodonFeedFactor : 1.0;
    const dailyFeedKg = indexVal * lakhs * speciesFactor;

    return {
      moduleId: 'M4',
      title: 'Daily Feed (Index Method)',
      kpiLabel: `Blind Feeding • DOC ${clampedDoc}`,
      kpiValue: `${fmt(dailyFeedKg, 2)} kg/day`,
      status: 'green',
      statusLabel: species === 'vannamei' ? 'Official STP Leaflet C (100% PL Basis)' : 'P. monodon Provisional [IN DEVELOPMENT]',
      rows: [
        { label: 'Feeding Phase', value: 'Blind Feeding (DOC 1–30, SR Locked)' },
        { label: 'Feed Index (kg / 100k PL)', value: `${fmt(indexVal, 2)} kg/lakh` },
        { label: '25kg Bags / Day', value: `${fmt(dailyFeedKg / 25, 2)} bags` },
        { label: 'Recommended Feed Code', value: entry.code }
      ],
      warnings,
      whatsapp: `*STP AquaCalc — Index Feed Plan (M4)*\n• DOC: ${clampedDoc} (Blind Feeding)\n• Stocked: ${fmtInt(stockedPl)} PL (${fmt(lakhs, 2)} lakh)\n• Index: ${fmt(indexVal, 2)} kg/lakh\n• Daily Feed: *${fmt(dailyFeedKg, 2)} kg/day* (${entry.code})`
    };
  }

  const sr = Number(input.sr);
  const abw = Number(input.abw);
  const feedIndex = Number(input.feedIndex);
  if (sr <= 0 || abw <= 0 || feedIndex <= 0) {
    return { error: 'SR%, ABW (g), and Feed Index (TDF) must be greater than 0 for DOC 31+.' };
  }

  if (sr > 100) warnings.push(`SR is ${fmt(sr, 1)}% (> 100%). Check survival estimate.`);

  const speciesFactor = species === 'monodon' ? IN_DEVELOPMENT_STANDARDS.monodonFeedFactor : 1.0;
  const dailyFeedKg = feedIndex * lakhs * (sr / 100) * speciesFactor;
  const liveShrimp = stockedPl * (sr / 100);
  const biomassKg = (liveShrimp * abw) / 1000;
  const impliedFr = (dailyFeedKg / biomassKg) * 100;
  const feedCode = getFeedCodeForAbw(abw);

  return {
    moduleId: 'M4',
    title: 'Daily Feed (Index Method)',
    kpiLabel: `Grow-Out Feed • DOC ${doc}`,
    kpiValue: `${fmt(dailyFeedKg, 2)} kg/day`,
    status: 'green',
    statusLabel: species === 'vannamei' ? 'Official STP Leaflet D Curve' : 'P. monodon Provisional [IN DEVELOPMENT]',
    rows: [
      { label: 'ABW / Est. Biomass', value: `${fmt(abw, 2)} g / ${fmt(biomassKg, 1)} kg` },
      { label: 'Feed Index (TDF / lakh live)', value: `${fmt(feedIndex, 2)} kg/lakh` },
      { label: 'Implied Feeding Rate', value: `${fmt(impliedFr, 2)}%` },
      { label: '25kg Bags / Day', value: `${fmt(dailyFeedKg / 25, 2)} bags` },
      { label: '25kg Bag Feed Code', value: feedCode }
    ],
    warnings,
    whatsapp: `*STP AquaCalc — Index Feed Plan (M4)*\n• DOC: ${doc} | SR: ${fmt(sr, 1)}% | ABW: ${fmt(abw, 2)} g\n• TDF Index: ${fmt(feedIndex, 2)} kg/lakh\n• Daily Feed: *${fmt(dailyFeedKg, 2)} kg/day* (${feedCode})`
  };
}

export function calcM5(input) {
  const tan = Number(input.tan);
  const ph = Number(input.ph);
  const temp = Number(input.temp);
  const salinity = Number(input.salinity);

  if (tan < 0 || !Number.isFinite(tan) || ph <= 0 || temp <= 0 || salinity < 0) {
    return { error: 'Enter valid TAN, pH, Temperature (°C), and Salinity (ppt).' };
  }

  const ionicStrength = (19.9273 * salinity) / (1000 - 1.005109 * salinity);
  const pKa = 0.09018 + (2729.92 / (temp + 273.15)) + (0.1552 * ionicStrength);
  const fracNh3 = 1 / (1 + Math.pow(10, pKa - ph));
  const nh3 = tan * fracNh3;

  const { greenMax, yellowMax } = IN_DEVELOPMENT_STANDARDS.nh3Threshold;
  let status = 'green';
  let statusLabel = `Safe Toxic Ammonia (< ${greenMax} mg/L) [IN DEVELOPMENT]`;
  if (nh3 > yellowMax) { status = 'red'; statusLabel = `Toxic Alert (> ${yellowMax} mg/L) — Reduce Feeding / Exchange Water`; }
  else if (nh3 >= greenMax) { status = 'yellow'; statusLabel = `Caution (${greenMax}–${yellowMax} mg/L) — Monitor pH & Aeration`; }

  const warnings = [];
  if (ph < 6.5 || ph > 9.5) warnings.push(`pH ${fmt(ph, 2)} is outside typical pond range (6.5–9.5). Verify pH meter calibration.`);
  if (salinity < 2 || salinity > 45) warnings.push(`Salinity ${fmt(salinity, 1)} ppt is outside standard brackish range (2–45 ppt).`);
  if (temp < 18 || temp > 36) warnings.push(`Temperature ${fmt(temp, 1)}°C is outside normal tropical shrimp range (18–36°C).`);

  return {
    moduleId: 'M5',
    title: 'Free Ammonia (NH₃-N)',
    kpiLabel: 'Unionized Toxic NH₃-N',
    kpiValue: `${fmt(nh3, 4)} mg/L`,
    status,
    statusLabel,
    rows: [
      { label: 'Unionized NH₃ Fraction', value: `${fmt(fracNh3 * 100, 2)}%` },
      { label: 'Adjusted pKa (Temp + Salinity)', value: fmt(pKa, 3) },
      { label: 'Input TAN / pH / Temp / Sal', value: `${fmt(tan, 2)} mg/L | ${fmt(ph, 2)} | ${fmt(temp, 1)}°C | ${fmt(salinity, 0)} ppt` }
    ],
    warnings,
    whatsapp: `*STP AquaCalc — Free Ammonia Check (M5)*\n• TAN: ${fmt(tan, 2)} mg/L | pH: ${fmt(ph, 2)} | Temp: ${fmt(temp, 1)}°C | Sal: ${fmt(salinity, 0)} ppt\n• Toxic NH₃-N: *${fmt(nh3, 4)} mg/L* (${fmt(fracNh3 * 100, 2)}%)\n• Status: ${statusLabel}`
  };
}

export function calcM6(input) {
  const mode = input.mode || 'compound';
  const tan = Number(input.tan) || 0;
  let no3N = 0;
  let po4P = 0;

  if (mode === 'compound') {
    const no3 = Number(input.no3) || 0;
    const po4 = Number(input.po4);
    if (po4 <= 0) return { error: 'Orthophosphate (PO₄ mg/L) must be greater than 0.' };
    no3N = no3 * 0.2259;
    po4P = po4 * 0.3261;
  } else {
    no3N = Number(input.no3N) || 0;
    po4P = Number(input.po4P);
    if (po4P <= 0) return { error: 'PO₄-P (mg/L) must be greater than 0.' };
  }

  const totalN = no3N + tan;
  const ratio = totalN / po4P;
  const { greenMin, greenMax, yellowMin, yellowMax } = IN_DEVELOPMENT_STANDARDS.npRatio;

  let status = 'green';
  let statusLabel = `Balanced Bloom Ratio (${greenMin}:1–${greenMax}:1) [IN DEVELOPMENT]`;
  if (ratio < yellowMin || ratio > yellowMax) {
    status = 'red';
    statusLabel = ratio < yellowMin ? `Low N:P (< ${yellowMin}:1) — Blue-Green Algae Risk` : `High N:P (> ${yellowMax}:1) — Phosphorus Limited`;
  } else if (ratio < greenMin || ratio > greenMax) {
    status = 'yellow';
    statusLabel = `Borderline N:P (${fmt(ratio, 1)}:1) — Monitor Bloom`;
  }

  return {
    moduleId: 'M6',
    title: 'N:P Ratio (Lab / Spectro)',
    kpiLabel: 'Elemental N : P Ratio',
    kpiValue: `${fmt(ratio, 1)} : 1`,
    status,
    statusLabel,
    rows: [
      { label: 'Total Inorganic N (NO₃-N + TAN)', value: `${fmt(totalN, 3)} mg/L` },
      { label: 'Elemental PO₄-P', value: `${fmt(po4P, 3)} mg/L` }
    ],
    warnings: [],
    whatsapp: `*STP AquaCalc — N:P Ratio Check (M6)*\n• Total N: ${fmt(totalN, 3)} mg/L | PO₄-P: ${fmt(po4P, 3)} mg/L\n• N:P Ratio: *${fmt(ratio, 1)} : 1*`
  };
}

export function calcM7(input) {
  const pondType = input.pondType || 'earthen';
  const biomassKg = Number(input.biomassKg);
  const totalHp = Number(input.totalHp);
  if (biomassKg <= 0 || totalHp <= 0) return { error: 'Biomass (kg) and Total Aerator HP must be greater than 0.' };

  const kgPerHp = biomassKg / totalHp;
  const limits = IN_DEVELOPMENT_STANDARDS.aerationProdHp[pondType];
  let status = 'green';
  let statusLabel = `Safe Carrying Capacity (≤ ${limits.greenMax} kg/hp) [IN DEVELOPMENT]`;
  if (kgPerHp > limits.yellowMax) { status = 'red'; statusLabel = `Overloaded (> ${limits.yellowMax} kg/hp) — High DO Crash Risk`; }
  else if (kgPerHp > limits.greenMax) { status = 'yellow'; statusLabel = `High Load (${limits.greenMax + 1}–${limits.yellowMax} kg/hp) — Add Aeration`; }

  return {
    moduleId: 'M7',
    title: 'Production per HP',
    kpiLabel: `Biomass Load (${pondType === 'lined' ? 'HDPE / Lined' : 'Earthen'})`,
    kpiValue: `${fmt(kgPerHp, 1)} kg/hp`,
    status,
    statusLabel,
    rows: [
      { label: 'Target / Harvest Biomass', value: `${fmt(biomassKg, 1)} kg` },
      { label: 'Installed Aerator Power', value: `${fmt(totalHp, 1)} hp` }
    ],
    warnings: [],
    whatsapp: `*STP AquaCalc — Production per HP (M7)*\n• Pond: ${pondType === 'lined' ? 'HDPE/Lined' : 'Earthen'} | Biomass: ${fmt(biomassKg, 1)} kg | Power: ${fmt(totalHp, 1)} hp\n• Load: *${fmt(kgPerHp, 1)} kg/hp*`
  };
}

export function calcM8(input) {
  const pondType = input.pondType || 'earthen';
  const dailyFeedKg = Number(input.dailyFeedKg);
  const operatingHp = Number(input.operatingHp);
  if (dailyFeedKg <= 0 || operatingHp <= 0) return { error: 'Daily Feed (kg/day) and Operating HP must be greater than 0.' };

  const feedPerHp = dailyFeedKg / operatingHp;
  const limits = IN_DEVELOPMENT_STANDARDS.aerationFeedHp[pondType];
  let status = 'green';
  let statusLabel = `Adequate Oxygenation (≤ ${limits.greenMax} kg/day/hp) [IN DEVELOPMENT]`;
  if (feedPerHp > limits.yellowMax) { status = 'red'; statusLabel = `Oxygen Deficit Risk (> ${limits.yellowMax} kg/day/hp)`; }
  else if (feedPerHp > limits.greenMax) { status = 'yellow'; statusLabel = `Elevated Feed Load (${limits.greenMax + 0.1}–${limits.yellowMax} kg/day/hp)`; }

  return {
    moduleId: 'M8',
    title: 'Daily Feed per HP',
    kpiLabel: `Feed Oxygen Demand (${pondType === 'lined' ? 'HDPE / Lined' : 'Earthen'})`,
    kpiValue: `${fmt(feedPerHp, 2)} kg/day/hp`,
    status,
    statusLabel,
    rows: [
      { label: 'Peak Daily Feed', value: `${fmt(dailyFeedKg, 2)} kg/day` },
      { label: 'Operating Aerator HP', value: `${fmt(operatingHp, 1)} hp` }
    ],
    warnings: [],
    whatsapp: `*STP AquaCalc — Daily Feed per HP (M8)*\n• Pond: ${pondType === 'lined' ? 'HDPE/Lined' : 'Earthen'} | Feed: ${fmt(dailyFeedKg, 2)} kg/day | Power: ${fmt(operatingHp, 1)} hp\n• Feed/HP: *${fmt(feedPerHp, 2)} kg/day/hp*`
  };
}

export function calcM9(input) {
  const hp = Number(input.hp);
  const hours = Number(input.hours);
  const eff = Number(input.efficiency) || 85;
  const tariff = Number(input.tariff);
  const days = Number(input.days) || 30;

  if (hp <= 0 || hours <= 0 || eff <= 0 || tariff < 0 || days <= 0) {
    return { error: 'HP, Hours/Day, Motor Efficiency (%), and Days must be greater than 0.' };
  }

  const inputKw = (hp * 0.746) / (eff / 100);
  const dailyKwh = inputKw * hours;
  const dailyCost = dailyKwh * tariff;
  const periodCost = dailyCost * days;
  const monthlyCost = dailyCost * 30;

  return {
    moduleId: 'M9',
    title: 'Aeration Costs (₹ INR)',
    kpiLabel: `Aeration Cost (${days} Days)`,
    kpiValue: `₹${fmt(periodCost, 2)}`,
    status: 'green',
    statusLabel: `Daily Cost: ₹${fmt(dailyCost, 2)} / day`,
    rows: [
      { label: 'Electrical Input Power', value: `${fmt(inputKw, 2)} kW (${eff}% eff.)` },
      { label: 'Daily Energy Consumption', value: `${fmt(dailyKwh, 2)} kWh/day` },
      { label: '30-Day Monthly Projection', value: `₹${fmt(monthlyCost, 2)}` }
    ],
    warnings: [],
    whatsapp: `*STP AquaCalc — Aeration Cost (M9)*\n• Power: ${fmt(hp, 1)} hp (${fmt(inputKw, 2)} kW) × ${fmt(hours, 1)} hrs/day\n• Tariff: ₹${fmt(tariff, 2)}/kWh\n• Daily: *₹${fmt(dailyCost, 2)}* | ${days}-Day: *₹${fmt(periodCost, 2)}*`
  };
}

export function calcM10(input) {
  const mode = input.mode || 'operator';
  const hp = Number(input.hp);
  const eff = Number(input.efficiency) || 85;
  const tariff = Number(input.tariff);

  if (hp <= 0 || eff <= 0 || tariff < 0) {
    return { error: 'Pump HP, Motor Efficiency (%), and Tariff must be valid.' };
  }

  const inputKw = (hp * 0.746) / (eff / 100);

  if (mode === 'operator') {
    const hours = Number(input.hours);
    const days = Number(input.days) || 30;
    if (hours <= 0 || days <= 0) return { error: 'Pumping Hours/Day and Period Days must be greater than 0.' };
    const dailyKwh = inputKw * hours;
    const dailyCost = dailyKwh * tariff;
    const periodCost = dailyCost * days;

    return {
      moduleId: 'M10',
      title: 'Water Pumping Costs (₹ INR)',
      kpiLabel: `Pumping Cost (${days} Days)`,
      kpiValue: `₹${fmt(periodCost, 2)}`,
      status: 'green',
      statusLabel: `Daily Pumping Cost: ₹${fmt(dailyCost, 2)} / day`,
      rows: [
        { label: 'Electrical Input Power', value: `${fmt(inputKw, 2)} kW` },
        { label: 'Daily Energy', value: `${fmt(dailyKwh, 2)} kWh/day` },
        { label: '30-Day Projection', value: `₹${fmt(dailyCost * 30, 2)}` }
      ],
      warnings: [],
      whatsapp: `*STP AquaCalc — Water Pumping Cost (M10)*\n• Pump: ${fmt(hp, 1)} hp × ${fmt(hours, 1)} hrs/day @ ₹${fmt(tariff, 2)}/kWh\n• Daily: *₹${fmt(dailyCost, 2)}* | ${days}-Day: *₹${fmt(periodCost, 2)}*`
    };
  }

  const volumeM3 = Number(input.volumeM3);
  const flowRate = Number(input.flowRate);
  if (volumeM3 <= 0 || flowRate <= 0) return { error: 'Water Volume (m³) and Pump Flow Rate (m³/hr) must be greater than 0.' };

  const pumpHours = volumeM3 / flowRate;
  const totalKwh = inputKw * pumpHours;
  const totalCost = totalKwh * tariff;
  const costPerM3 = totalCost / volumeM3;

  return {
    moduleId: 'M10',
    title: 'Water Pumping Costs (₹ INR)',
    kpiLabel: `Total Pumping Cost (${fmtInt(volumeM3)} m³)`,
    kpiValue: `₹${fmt(totalCost, 2)}`,
    status: 'green',
    statusLabel: `Unit Water Cost: ₹${fmt(costPerM3, 3)} / m³`,
    rows: [
      { label: 'Required Pump Runtime', value: `${fmt(pumpHours, 2)} hrs` },
      { label: 'Total Energy Used', value: `${fmt(totalKwh, 2)} kWh` },
      { label: 'Cost per 1,000 m³ (1 ML)', value: `₹${fmt(costPerM3 * 1000, 2)}` }
    ],
    warnings: [],
    whatsapp: `*STP AquaCalc — Water Pumping Cost (M10)*\n• Volume: ${fmtInt(volumeM3)} m³ | Flow: ${fmt(flowRate, 1)} m³/hr (${fmt(pumpHours, 2)} hrs)\n• Total Cost: *₹${fmt(totalCost, 2)}* (₹${fmt(costPerM3, 3)}/m³)`
  };
}