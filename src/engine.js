// Sri Lanka Individual Income Tax engine, Y/A 2025/2026
// All money is handled as integer cents. Sources: IRD Asmt_IIT_001/002/004 2025/2026.
const TaxEngine = (() => {
  const RS = 100; // cents per rupee
  const PERSONAL_RELIEF = 1800000 * RS;
  const SOLAR_CAP = 600000 * RS;
  const BANDS = [ // [width in cents, rate %]
    [1000000 * RS, 6], [500000 * RS, 18], [500000 * RS, 24], [500000 * RS, 30], [Infinity, 36]
  ];

  // "1,234.50" -> 123450 cents. Blank/invalid -> 0. Negative -> 0.
  function toCents(v) {
    if (v === null || v === undefined) return 0;
    const s = String(v).replace(/[,\s]/g, '').replace(/^Rs\.?/i, '');
    if (s === '' || !/^\d*(\.\d{0,2})?$/.test(s)) return 0;
    const [r, c = ''] = s.split('.');
    return (parseInt(r || '0', 10) * RS) + parseInt((c + '00').slice(0, 2), 10);
  }
  const isBadNumber = v => {
    if (v === null || v === undefined || String(v).trim() === '') return false;
    return !/^\d*(\.\d{0,2})?$/.test(String(v).replace(/[,\s]/g, ''));
  };
  function fmt(c) {
    const neg = c < 0; c = Math.abs(c);
    const r = Math.floor(c / RS), ce = String(c % RS).padStart(2, '0');
    return (neg ? '-' : '') + r.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + ce;
  }
  const sum = (rows, k) => (rows || []).reduce((a, r) => a + toCents(r[k]), 0);

  // Method 1: walk the bands.
  function progressiveTax(taxable) {
    let left = taxable, tax = 0; const lines = [];
    for (const [w, p] of BANDS) {
      if (left <= 0) break;
      const part = Math.min(left, w);
      const t = Math.round(part * p / 100);
      lines.push({ amount: part, rate: p, tax: t });
      tax += t; left -= part;
    }
    return { tax, lines };
  }
  // Method 2 (independent check): closed form from cumulative thresholds.
  function progressiveTaxCheck(taxable) {
    const T = [0, 1000000, 1500000, 2000000, 2500000].map(x => x * RS);
    const base = [0, 60000, 150000, 270000, 420000].map(x => x * RS); // tax at each threshold
    const rate = [6, 18, 24, 30, 36];
    let i = T.length - 1; while (i > 0 && taxable < T[i]) i--;
    return base[i] + Math.round((taxable - T[i]) * rate[i] / 100);
  }

  function compute(s) {
    const standard = s.route === 'standard';
    const emp = (s.emp || []).filter(r => toCents(r.rem) || toCents(r.apit) || r.name);
    const primary = emp.filter(r => r.type !== 'B'), secondary = emp.filter(r => r.type === 'B');
    const intr = (s.int || []).filter(r => toCents(r.amount) || toCents(r.ait));
    const rent = standard ? (s.rent || []).filter(r => toCents(r.amount) || toCents(r.wht)) : [];
    const div = standard ? (s.div || []).filter(r => toCents(r.amount) || toCents(r.wht)) : [];

    const c = {};
    // Schedule 1
    c.s1_105 = sum(emp, 'rem');
    c.s1_110 = 0;                     // terminal benefits: not supported
    c.s1_111 = c.s1_105 + c.s1_110;
    // Schedule 3
    c.s3_interest = sum(intr, 'amount');
    c.s3_rent = sum(rent, 'amount');
    c.s3_304 = c.s3_interest + c.s3_rent;
    c.s3_315 = c.s3_304;
    c.s3_316 = Math.round(c.s3_rent * 25 / 100);
    // Return Part A
    c.r10 = c.s1_111; c.r20 = 0; c.r30 = c.s3_315; c.r40 = 0;
    c.r50 = c.r10 + c.r20 + c.r30 + c.r40;
    // Schedule 5C solar
    const solarExp = standard && s.solarOn ? toCents(s.solar && s.solar.exp) : 0;
    c.s5_512 = Math.min(solarExp, SOLAR_CAP);
    c.s5_513 = solarExp - c.s5_512;
    // Part B
    c.r60 = c.s3_316;
    c.r70 = c.s5_512;
    const resident = !s.payer || s.payer.resident !== 'no';
    c.r80 = resident ? Math.min(PERSONAL_RELIEF, c.r50) : 0;
    c.r90 = c.r60 + c.r70 + c.r80;
    c.r100 = 0;
    c.r110 = c.r90 + c.r100;
    c.r120 = Math.max(0, c.r50 - c.r110);
    // Schedule 8
    const pt = progressiveTax(c.r120);
    c.bands = pt.lines;
    c.s8_809A = pt.tax;
    c.check = progressiveTaxCheck(c.r120);
    c.checkOk = c.check === pt.tax;
    c.s8_810 = c.s8_809A;
    c.r130 = 0; c.r140 = 0; c.r150 = c.s8_810; c.r160 = 0;
    c.r170 = c.r130 + c.r140 + c.r150 + c.r160;
    // Schedule 7A / 9
    c.s7_707 = sum(intr, 'ait') + sum(rent, 'wht');
    c.s7_710 = c.s7_707;
    c.s9_903 = sum(primary, 'apit');
    c.s9_904 = sum(secondary, 'apit');
    c.s9_908 = c.s7_710;
    const p = s.paid || {};
    c.s9b_932 = ['q1', 'q2', 'q3', 'q4', 'final'].reduce((a, k) => a + toCents(p[k]), 0);
    c.s9b_934 = c.s9b_932;
    c.s9_911 = c.s9b_934;
    c.s9_912 = c.s9_903 + c.s9_904 + c.s9_908 + c.s9_911;
    c.r180 = c.s9_912;
    c.r190 = Math.max(0, c.r170 - c.r180);
    c.r200 = Math.max(0, c.r180 - c.r170);
    // Final WHT dividends (shown, not taxed again)
    c.div_gross = sum(div, 'amount'); c.div_wht = sum(div, 'wht');

    // Warnings (soft checks)
    const w = [];
    emp.forEach((r, i) => { if (toCents(r.apit) > toCents(r.rem)) w.push(['w_apit_gt', i + 1]); });
    if (primary.length > 1) w.push(['w_two_primary']);
    intr.forEach((r, i) => {
      const a = toCents(r.amount), t = toCents(r.ait);
      if (a && t && Math.abs(t - a * 0.10) > a * 0.005 + 100) w.push(['w_ait_rate', i + 1]);
      if (t > a) w.push(['w_ait_gt', i + 1]);
    });
    div.forEach((r, i) => { const a = toCents(r.amount), t = toCents(r.wht); if (a && !t) w.push(['w_div_nowht', i + 1]); });
    if (!c.checkOk) w.push(['w_check_fail']);
    const bad = [];
    const scan = (rows, keys) => (rows || []).forEach(r => keys.forEach(k => { if (isBadNumber(r[k])) bad.push(k); }));
    scan(s.emp, ['rem', 'apit']); scan(s.int, ['amount', 'ait']); scan(s.rent, ['amount', 'wht']); scan(s.div, ['amount', 'wht']);
    if (bad.length) w.push(['w_bad_number']);
    c.warnings = w;
    c.rows = { primary, secondary, emp, intr, rent, div };
    return c;
  }

  return { compute, toCents, fmt, progressiveTax, progressiveTaxCheck, RS };
})();
if (typeof module !== 'undefined') module.exports = TaxEngine;
