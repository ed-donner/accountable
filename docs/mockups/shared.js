// Sample figures and small SVG chart helpers shared by the three mockups.
// Today is Dec 9, 2026. All figures agree with each other.

const STAGES = [
  { name: 'New', color: '#118AB2', ink: '#FFFFFF', prob: 10 },
  { name: 'Qualified', color: '#FFC145', ink: '#073B4C', prob: 25 },
  { name: 'Proposal', color: '#F78C6B', ink: '#073B4C', prob: 50 },
  { name: 'Negotiation', color: '#073B4C', ink: '#FFFFFF', prob: 75 },
  { name: 'Won', color: '#06D6A0', ink: '#073B4C', prob: 100 },
  { name: 'Lost', color: '#CDD8DB', ink: '#073B4C', prob: 0 },
];

const DATA = {
  months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  revenue: [42000, 18000, 65000, 38000, 0, 92000, 27000, 54000, 0, 118000, 76000, 84000],
  won: [1, 1, 1, 1, 0, 2, 1, 1, 0, 2, 1, 1],
  lost: [0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0],
  kpis: {
    revenueMonth: 84000, revenuePrev: 76000,
    open: 989000, openCount: 15, expected: 464075,
    winRate: 71, won12: 12, lost12: 5,
  },
  funnel: [
    { stage: 'New', value: 1744000 },
    { stage: 'Qualified', value: 1592500 },
    { stage: 'Proposal', value: 1329000 },
    { stage: 'Negotiation', value: 980000 },
    { stage: 'Won', value: 614000 },
  ],
  board: {
    New: { count: 4, total: 139500, expected: 13950, deals: [
      { name: 'ERP pilot', org: 'Granite Works', value: 62000, close: 'Mar 6' },
      { name: 'Patient portal', org: 'Pinecrest Clinics', value: 38000, close: 'Feb 13' },
      { name: 'Fleet tracking rollout', org: 'Harbor Logistics', value: 24000, close: 'Jan 30' },
      { name: 'Loyalty app', org: 'Lumen Retail', value: 15500, close: 'Jan 16' },
    ] },
    Qualified: { count: 4, total: 218500, expected: 54625, deals: [
      { name: 'Customer onboarding', org: 'Cobalt Bank', value: 120000, close: 'Jan 23' },
      { name: 'Route planning', org: 'Northwind Freight', value: 48000, close: 'Nov 28', late: 11 },
      { name: 'Clinic scheduling', org: 'Brightside Health', value: 32000, close: 'Dec 19' },
      { name: 'POS upgrade', org: 'Maple & Finch', value: 18500, close: 'Jan 9' },
    ] },
    Proposal: { count: 4, total: 311000, expected: 155500, deals: [
      { name: 'MES integration', org: 'Atlas Manufacturing', value: 145000, close: 'Dec 30' },
      { name: 'Data platform', org: 'Summit Credit Union', value: 88000, close: 'Jan 20' },
      { name: 'Supply analytics', org: 'Verdant Foods', value: 56000, close: 'Dec 1', late: 8 },
      { name: 'Support renewal', org: 'Orbit Software', value: 22000, close: 'Dec 16' },
    ] },
    Negotiation: { count: 3, total: 320000, expected: 240000, deals: [
      { name: 'Compliance suite', org: 'Kestrel Pharma', value: 210000, close: 'Dec 5', late: 4 },
      { name: 'Warehouse sensors', org: 'Harbor Logistics', value: 74000, close: 'Dec 22' },
      { name: 'Analytics add-on', org: 'Cobalt Bank', value: 36000, close: 'Dec 18' },
    ] },
    Won: { count: 12, total: 614000, expected: 614000, more: 9, deals: [
      { name: 'Booking engine', org: 'Ridgeway Hotels', value: 84000, close: 'Dec 8' },
      { name: 'Platform license', org: 'Orbit Software', value: 76000, close: 'Nov 14' },
      { name: 'Line sensors', org: 'Atlas Manufacturing', value: 68000, close: 'Oct 22' },
    ] },
    Lost: { count: 5, total: 141000, expected: 0, more: 2, deals: [
      { name: 'Learning platform', org: 'Fairview Schools', value: 30000, close: 'Dec 6' },
      { name: 'Kiosk refresh', org: 'Lumen Retail', value: 38000, close: 'Nov 3' },
      { name: 'Telehealth add-on', org: 'Pinecrest Clinics', value: 12000, close: 'Sep 18' },
    ] },
  },
  followups: [
    { type: 'call', text: 'Chase the signed MSA', on: 'Compliance suite', date: 'Dec 2', overdue: 7 },
    { type: 'email', text: 'Send revised pricing', on: 'Supply analytics', date: 'Dec 4', overdue: 5 },
    { type: 'call', text: 'Check in after the demo', on: 'Dana Whitfield', date: 'Dec 8', overdue: 1 },
    { type: 'email', text: 'Share the logistics case study', on: 'Priya Raman', date: 'Today' },
    { type: 'call', text: 'Book the kick-off workshop', on: 'MES integration', date: 'Dec 10' },
    { type: 'note', text: 'Prepare for the budget review', on: 'Data platform', date: 'Dec 12' },
    { type: 'call', text: 'Intro call', on: 'Marco Bellini', date: 'Dec 15' },
  ],
  recent: [
    { kind: 'stage', from: 'Proposal', to: 'Negotiation', on: 'Analytics add-on', when: '2 hours ago' },
    { kind: 'call', text: 'Walked through the security questions', on: 'Priya Raman', when: '4 hours ago' },
    { kind: 'stage', from: 'Negotiation', to: 'Won', on: 'Booking engine', when: 'Yesterday' },
    { kind: 'email', text: 'Sent the contract redlines', on: 'Tom Okafor', when: 'Yesterday' },
    { kind: 'note', text: 'Budget approved for Q1', on: 'ERP pilot', when: 'Dec 7' },
    { kind: 'stage', from: 'Qualified', to: 'Lost', on: 'Learning platform', when: 'Dec 6' },
  ],
};

const stage = (name) => STAGES.find((s) => s.name === name);

function money(n, compact = false) {
  if (compact && n >= 1e6) return '$' + (n / 1e6).toFixed(2).replace(/0$/, '') + 'M';
  if (compact && n >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
  return '$' + n.toLocaleString('en-US');
}

const ICONS = {
  call: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  email: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  note: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8"/>',
  stage: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  orgs: '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18zM6 12H4a2 2 0 0 0-2 2v8h4M18 9h2a2 2 0 0 1 2 2v11h-4M10 6h4M10 10h4M10 14h4M10 18h4"/>',
  contacts: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  deals: '<path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  pipeline: '<rect x="3" y="3" width="5" height="18" rx="1"/><rect x="10" y="3" width="5" height="12" rx="1"/><rect x="17" y="3" width="4" height="7" rx="1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
};

function icon(name, size = 18, stroke = 'currentColor') {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
}

function niceStep(raw) {
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const f = raw / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
}

/** Line chart of one series with a soft area fill, labels in text inks. */
function lineChart(el, { values, labels, color = '#06D6A0', height = 240, muted = '#5E7F89', grid = '#E4EBED', area = true, ticks = 3 }) {
  const w = el.clientWidth, h = height, pl = 52, pr = 16, pt = 18, pb = 28;
  const step = niceStep(Math.max(...values) / ticks);
  const max = step * Math.ceil(Math.max(...values) / step);
  const x = (i) => pl + (i * (w - pl - pr)) / (values.length - 1);
  const y = (v) => pt + (1 - v / max) * (h - pt - pb);
  let s = `<svg width="${w}" height="${h}" role="img" aria-label="Revenue won by month">`;
  s += `<defs><linearGradient id="lg-${el.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".28"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>`;
  for (let v = 0; v <= max; v += step) {
    s += `<line x1="${pl}" x2="${w - pr}" y1="${y(v)}" y2="${y(v)}" stroke="${grid}"/>`;
    s += `<text x="${pl - 10}" y="${y(v) + 4}" text-anchor="end" class="tick">${money(v, true)}</text>`;
  }
  labels.forEach((l, i) => { s += `<text x="${x(i)}" y="${h - 6}" text-anchor="middle" class="tick">${l}</text>`; });
  const pts = values.map((v, i) => `${x(i)},${y(v)}`).join(' ');
  if (area) s += `<polygon points="${x(0)},${y(0)} ${pts} ${x(values.length - 1)},${y(0)}" fill="url(#lg-${el.id})"/>`;
  s += `<polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
  values.forEach((v, i) => { s += `<circle cx="${x(i)}" cy="${y(v)}" r="${i === values.length - 1 ? 5 : 3}" fill="${color}" stroke="#fff" stroke-width="2"/>`; });
  const li = values.length - 1;
  s += `<text x="${x(li) - 10}" y="${y(values[li]) - 12}" text-anchor="end" class="point">${money(values[li])}</text>`;
  el.innerHTML = s + '</svg>';
}

/** Grouped bar chart: won and lost deal counts per month. */
function barChart(el, { won, lost, labels, height = 240, grid = '#E4EBED', wonColor = '#06D6A0', lostColor = '#CDD8DB' }) {
  const w = el.clientWidth, h = height, pl = 32, pr = 8, pt = 18, pb = 28;
  const max = Math.max(...won, ...lost);
  const y = (v) => pt + (1 - v / max) * (h - pt - pb);
  const slot = (w - pl - pr) / labels.length, bw = Math.min(14, slot / 3);
  let s = `<svg width="${w}" height="${h}" role="img" aria-label="Deals won and lost by month">`;
  for (let v = 0; v <= max; v++) {
    s += `<line x1="${pl}" x2="${w - pr}" y1="${y(v)}" y2="${y(v)}" stroke="${grid}"/>`;
    s += `<text x="${pl - 10}" y="${y(v) + 4}" text-anchor="end" class="tick">${v}</text>`;
  }
  const bar = (cx, v, c) => {
    if (!v) return '';
    const top = y(v), bot = y(0), r = 4;
    return `<path d="M${cx},${bot} V${top + r} q0,-${r} ${r},-${r} h${bw - 2 * r} q${r},0 ${r},${r} V${bot} Z" fill="${c}"/>`;
  };
  labels.forEach((l, i) => {
    const cx = pl + i * slot + slot / 2;
    s += bar(cx - bw - 1, won[i], wonColor) + bar(cx + 1, lost[i], lostColor);
    s += `<text x="${cx}" y="${h - 6}" text-anchor="middle" class="tick">${l}</text>`;
  });
  el.innerHTML = s + '</svg>';
}
