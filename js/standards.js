// Official JAPFA STP 2025-26 Feeding Standards (P. vannamei)
// Source: Leaflet C (DOC 1-30), Leaflet D (DOC 31-115.5), 25kg Bag Label (E)

export const LEAFLET_C_DAILY = {
  1:  { kgPerLakh: 2.0,  code: 'JSC1' },
  2:  { kgPerLakh: 2.3,  code: 'JSC1' },
  3:  { kgPerLakh: 2.6,  code: 'JSC1' },
  4:  { kgPerLakh: 2.9,  code: 'JSC1' },
  5:  { kgPerLakh: 3.2,  code: 'JSC1' },
  6:  { kgPerLakh: 3.5,  code: 'JSC1' },
  7:  { kgPerLakh: 3.8,  code: 'JSC1' },
  8:  { kgPerLakh: 4.2,  code: 'JSC1' },
  9:  { kgPerLakh: 4.6,  code: 'JSC1+JSC2' },
  10: { kgPerLakh: 5.0,  code: 'JSC1+JSC2' },
  11: { kgPerLakh: 5.4,  code: 'JSC1+JSC2' },
  12: { kgPerLakh: 5.8,  code: 'JSC1+JSC2' },
  13: { kgPerLakh: 6.2,  code: 'JSC2' },
  14: { kgPerLakh: 6.6,  code: 'JSC2' },
  15: { kgPerLakh: 7.1,  code: 'JSC2' },
  16: { kgPerLakh: 7.6,  code: 'JSC2' },
  17: { kgPerLakh: 8.1,  code: 'JSC2' },
  18: { kgPerLakh: 8.6,  code: 'JSC2' },
  19: { kgPerLakh: 9.1,  code: 'JSC2' },
  20: { kgPerLakh: 9.6,  code: 'JSC2+JSP1' },
  21: { kgPerLakh: 10.1, code: 'JSC2+JSP1' },
  22: { kgPerLakh: 10.7, code: 'JSC2+JSP1' },
  23: { kgPerLakh: 11.3, code: 'JSC2+JSP1' },
  24: { kgPerLakh: 11.9, code: 'JSP1' },
  25: { kgPerLakh: 12.5, code: 'JSP1' },
  26: { kgPerLakh: 13.1, code: 'JSP1' },
  27: { kgPerLakh: 13.7, code: 'JSP1' },
  28: { kgPerLakh: 14.3, code: 'JSP1' },
  29: { kgPerLakh: 14.9, code: 'JSP1' },
  30: { kgPerLakh: 15.5, code: 'JSP1' }
};

export const LEAFLET_D_DOC_ABW = [
  [31, 3.0],
  [35.5, 4.0],
  [45.5, 7.0],
  [55.5, 9.5],
  [65.5, 11.5],
  [75.5, 14.0],
  [85.5, 16.5],
  [95.5, 18.5],
  [105.5, 20.75],
  [115.5, 24.0]
];

export const LEAFLET_D_ABW_TDF = [
  [3, 18.0],
  [4, 20.0],
  [5, 22.5],
  [6, 24.0],
  [7, 26.6],
  [8, 28.0],
  [9, 30.6],
  [10, 32.0],
  [11, 33.0],
  [12, 34.8],
  [13, 36.4],
  [14, 37.8],
  [15, 39.0],
  [16, 40.0],
  [17, 40.8],
  [18, 41.4],
  [19, 41.8],
  [20, 42.0],
  [21.5, 44.0],
  [23, 46.0],
  [25, 47.5]
];

export const BAG_LABEL_LIMITS = [
  { maxExclusive: 0.5,  code: 'JSC1' },
  { maxExclusive: 2.4,  code: 'JSC2' },
  { maxExclusive: 3.8,  code: 'JSP1' },
  { maxExclusive: 5.5,  code: 'JGP1' },
  { maxExclusive: 10.2, code: 'JGP2' },
  { maxExclusive: 18.6, code: 'JGP3' },
  { maxExclusive: 25.0, code: 'JFP1' },
  { maxExclusive: Infinity, code: 'JFP2' }
];

// Provisional / Field Reference Benchmarks [IN DEVELOPMENT]
export const IN_DEVELOPMENT_STANDARDS = {
  monodonFeedFactor: 0.88,
  nh3Threshold: { greenMax: 0.05, yellowMax: 0.10 },
  npRatio: { greenMin: 10, greenMax: 20, yellowMin: 6, yellowMax: 30 },
  aerationProdHp: {
    earthen: { greenMax: 500, yellowMax: 650 },
    lined: { greenMax: 700, yellowMax: 850 }
  },
  aerationFeedHp: {
    earthen: { greenMax: 12, yellowMax: 16 },
    lined: { greenMax: 18, yellowMax: 22 }
  }
};

export function interpolateClamped(points, x) {
  if (x <= points[0][0]) return points[0][1];
  const last = points[points.length - 1];
  if (x >= last[0]) return last[1];
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    if (x >= x0 && x <= x1) {
      const t = (x - x0) / (x1 - x0);
      return y0 + t * (y1 - y0);
    }
  }
  return last[1];
}

export function getStandardAbwForDoc(doc) {
  if (doc <= 30) return null;
  return interpolateClamped(LEAFLET_D_DOC_ABW, doc);
}

export function getStandardTdfForAbw(abw) {
  return interpolateClamped(LEAFLET_D_ABW_TDF, abw);
}

export function getFeedCodeForAbw(abw) {
  for (const band of BAG_LABEL_LIMITS) {
    if (abw < band.maxExclusive) return band.code;
  }
  return 'JFP2';
}

export function getImpliedFrPercent(abw) {
  if (!abw || abw < 3.0) return null;
  const tdf = getStandardTdfForAbw(abw);
  // TDF is kg per 100,000 shrimp; biomass of 100,000 shrimp (kg) = abw * 100
  return (tdf / (abw * 100)) * 100;
}