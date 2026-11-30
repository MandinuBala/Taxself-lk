const E = require('./engine.js');
const assert = require('assert');
const R = n => Math.round(n * 100);
let n = 0; const t = (name, f) => { f(); n++; console.log('ok', name); };

t('toCents parsing', () => {
  assert.strictEqual(E.toCents('1,234.5'), 123450);
  assert.strictEqual(E.toCents('100'), 10000);
  assert.strictEqual(E.toCents(''), 0);
  assert.strictEqual(E.toCents('abc'), 0);
  assert.strictEqual(E.toCents('-5'), 0);
  assert.strictEqual(E.toCents('0.07'), 7);
  assert.strictEqual(E.fmt(123456789), '1,234,567.89');
});

t('below relief -> zero tax', () => {
  const c = E.compute({ route: 'simplified', emp: [{ type: 'A', rem: '1500000', apit: '0' }] });
  assert.strictEqual(c.r50, R(1500000)); assert.strictEqual(c.r80, R(1500000));
  assert.strictEqual(c.r120, 0); assert.strictEqual(c.r170, 0);
});

t('salary 3.6m: hand calc 222,000', () => {
  // taxable 1.8m: 1m*6%=60,000 + 0.5m*18%=90,000 + 0.3m*24%=72,000
  const c = E.compute({ route: 'simplified', emp: [{ type: 'A', rem: '3600000', apit: '222000' }] });
  assert.strictEqual(c.r120, R(1800000));
  assert.strictEqual(c.r170, R(222000));
  assert.strictEqual(c.r190, 0); assert.strictEqual(c.r200, 0); assert.ok(c.checkOk);
});

t('salary + interest, refund from AIT', () => {
  // 2.5m salary + 500k interest = 3.0m; taxable 1.2m -> 60,000 + 36,000 = 96,000
  const c = E.compute({ route: 'simplified',
    emp: [{ type: 'A', rem: '2500000', apit: '60000' }],
    int: [{ bank: 'X', amount: '500000', ait: '50000' }] });
  assert.strictEqual(c.r170, R(96000));
  assert.strictEqual(c.r180, R(110000));
  assert.strictEqual(c.r200, R(14000));
});

t('top band 36%', () => {
  // salary 6.3m -> taxable 4.5m: 420,000 + 2.0m*36% = 1,140,000
  const c = E.compute({ route: 'simplified', emp: [{ type: 'A', rem: '6300000', apit: '0' }] });
  assert.strictEqual(c.r170, R(1140000)); assert.strictEqual(c.r190, R(1140000));
});

t('IRD guide style: rent 1.8m relief 450k', () => {
  const c = E.compute({ route: 'standard', rent: [{ prop: 'H', amount: '1800000', wht: '0' }] });
  assert.strictEqual(c.r60, R(450000));
  // assessable 1.8m, personal relief capped -> taxable 0
  assert.strictEqual(c.r120, 0);
});

t('standard: salary+rent+solar+secondary+instalments', () => {
  const c = E.compute({ route: 'standard', solarOn: true,
    emp: [{ type: 'A', rem: '4000000', apit: '300000' }, { type: 'B', rem: '600000', apit: '60000' }],
    int: [{ amount: '200000', ait: '20000' }],
    rent: [{ amount: '1200000', wht: '0' }],
    solar: { exp: '750000' }, paid: { q1: '10000', final: '5000' } });
  // assessable 4.6m+0.2m+1.2m = 6.0m; reliefs 300k + 600k + 1.8m = 2.7m; taxable 3.3m
  assert.strictEqual(c.r50, R(6000000)); assert.strictEqual(c.r90, R(2700000));
  assert.strictEqual(c.s5_513, R(150000));
  assert.strictEqual(c.r120, R(3300000));
  // tax: 420,000 + 800,000*36% = 708,000
  assert.strictEqual(c.r170, R(708000));
  assert.strictEqual(c.s9_903, R(300000)); assert.strictEqual(c.s9_904, R(60000));
  assert.strictEqual(c.s9_908, R(20000)); assert.strictEqual(c.s9_911, R(15000));
  assert.strictEqual(c.r190, R(708000 - 395000));
});

t('simplified route ignores rent/solar/dividends', () => {
  const c = E.compute({ route: 'simplified', solarOn: true, rent: [{ amount: '999999' }], solar: { exp: '100' },
    div: [{ amount: '5' }], emp: [{ rem: '2000000' }] });
  assert.strictEqual(c.r30, 0); assert.strictEqual(c.r70, 0); assert.strictEqual(c.div_gross, 0);
});

t('cents precision', () => {
  const c = E.compute({ route: 'simplified', emp: [{ rem: '2800000.55' }] });
  // taxable 1,000,000.55 -> 60,000 + 0.55*18% = 0.099 -> rounds to 0.10
  assert.strictEqual(c.r170, R(60000) + 10);
});

t('two methods agree everywhere', () => {
  for (let x = 0; x <= 8e8; x += 1234567) assert.strictEqual(E.progressiveTax(x).tax, E.progressiveTaxCheck(x), 'at ' + x);
  for (const x of [R(1e6), R(1.5e6), R(2e6), R(2.5e6), R(1e6) + 1, R(2.5e6) - 1]) assert.strictEqual(E.progressiveTax(x).tax, E.progressiveTaxCheck(x));
});

t('warnings', () => {
  const c = E.compute({ route: 'simplified', emp: [{ rem: '100', apit: '200' }], int: [{ amount: '1000', ait: '300' }] });
  const k = c.warnings.map(w => w[0]);
  assert.ok(k.includes('w_apit_gt')); assert.ok(k.includes('w_ait_rate'));
});
console.log(n, 'tests passed');
t('IRD guide Example 1 (Ms. Yohani) exact', () => {
  const c = E.compute({ route: 'simplified',
    emp: [{ type: 'A', name: 'Employer', rem: '2880000', apit: '74400' }],
    int: [{ bank: 'Bank', amount: '140000', ait: '14000' }] });
  assert.strictEqual(c.r50, R(3020000)); assert.strictEqual(c.r120, R(1220000));
  assert.strictEqual(c.r170, R(99600)); assert.strictEqual(c.r190, R(11200));
});
t('IRD guide Examples 4,5,6 tax on taxable income', () => {
  assert.strictEqual(E.progressiveTax(R(24865000)).tax, R(8471400));
  assert.strictEqual(E.progressiveTax(R(17685000)).tax, R(5886600));
  assert.strictEqual(E.progressiveTax(R(2535000)).tax, R(432600));
});
t('IRD Example 5 rent relief + credits', () => {
  const c = E.compute({ route: 'standard',
    emp: [{ type: 'A', rem: '9000000', apit: '3912000' }, { type: 'B', rem: '5000000', apit: '0' }],
    int: [{ amount: '4500000', ait: '450000' }], rent: [{ amount: '1800000', wht: '180000' }],
    paid: { q1: '800000' } });
  assert.strictEqual(c.r60, R(450000));
  assert.strictEqual(c.s9_908, R(630000));
});
console.log(n, 'tests passed (with IRD examples)');
t('user test: Kanika-style salary only, bank row with zero interest dropped', () => {
  const c = E.compute({ route: 'simplified', emp: [{ type: 'A', name: 'X', rem: '2310000', apit: '30600' }], int: [{ bank: 'UB', amount: '0' }] });
  assert.strictEqual(c.r120, R(510000)); assert.strictEqual(c.r170, R(30600)); assert.strictEqual(c.r190, 0);
  assert.strictEqual(c.rows.intr.length, 0);
});
