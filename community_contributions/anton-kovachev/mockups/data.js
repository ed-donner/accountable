// Sample data and calculations shared by the mockups, following docs/spec.md.
const TODAY = "2026-12-30";
const SALESPERSON = "Sam Carter";

const STAGES = [
  { id: "new", name: "New" },
  { id: "qualified", name: "Qualified" },
  { id: "proposal", name: "Proposal" },
  { id: "negotiation", name: "Negotiation" },
  { id: "won", name: "Won" },
  { id: "lost", name: "Lost" },
];
const OPEN_STAGES = STAGES.slice(0, 4);

const open = (stage, name, org, value, probability, close) => ({
  stage, name, org, value: value * 100, probability, close,
  reached: OPEN_STAGES.findIndex((s) => s.id === stage),
});
const won = (name, org, value, actual, close) => ({
  stage: "won", name, org, value: value * 100, actual: actual * 100,
  probability: 100, close, reached: 4,
});
const lost = (name, org, value, close, reached) => ({
  stage: "lost", name, org, value: value * 100, probability: 0, close, reached,
});

// Array order is the card order within a column.
const DEALS = [
  open("new", "Warehouse scanner rollout", "Harbourline Logistics", 18000, 10, "2027-02-19"),
  open("new", "Patient reminder system", "Northfield Dental", 9500, 10, "2027-02-05"),
  open("new", "Kitchen stock tracking", "Copperleaf Foods", 14200, 10, "2027-03-12"),
  open("new", "Site safety training", "Vantage Build", 7800, 20, "2027-01-29"),
  open("qualified", "Solar monitoring pilot", "Brightwater Energy", 32000, 25, "2027-02-26"),
  open("qualified", "Document archive move", "Kestrel Legal", 12500, 25, "2026-12-18"),
  open("qualified", "Design studio licences", "Alder & Finch", 8400, 25, "2027-01-22"),
  open("proposal", "District timetable platform", "Summit Ridge Schools", 46000, 50, "2027-01-31"),
  open("proposal", "Clinic intake forms", "Tidewell Health", 21500, 60, "2027-01-08"),
  open("proposal", "Print shop job tracking", "Marlow Print Works", 11600, 50, "2027-01-15"),
  open("negotiation", "Fleet route planning", "Harbourline Logistics", 54000, 80, "2027-01-20"),
  open("negotiation", "Booking desk upgrade", "Pinecrest Hotels", 38000, 75, "2027-01-12"),
  open("negotiation", "Service bay scheduling", "Oakhurst Motors", 27500, 75, "2026-12-22"),
  won("Tender response tool", "Vantage Build", 31000, 29500, "2026-12-21"),
  won("Cold room sensors", "Copperleaf Foods", 24500, 23800, "2026-12-15"),
  won("Support renewal", "Northfield Dental", 12000, 12000, "2026-12-04"),
  lost("Staff rota app", "Tidewell Health", 6800, "2026-12-17", 1),
  lost("Guest Wi-Fi refit", "Pinecrest Hotels", 16000, "2026-12-09", 2),
];

// Older closed deals: off the board, still counted on the dashboard.
const EARLIER_WINS = [
  [18500], [22000, 9400], [31000], [14000, 16500], [27800], [19000, 8200, 12000],
  [23500], [15600, 28000], [41000], [17000, 21300], [26400, 13900],
];
EARLIER_WINS.forEach((values, month) => {
  values.forEach((v, i) => {
    const date = `2026-${String(month + 1).padStart(2, "0")}-${String(8 + i * 6).padStart(2, "0")}`;
    DEALS.push(won("Earlier sale", "", v, v, date));
  });
});
[[12000, 0], [9000, 0], [15500, 1], [22000, 1], [18000, 2], [11000, 2], [27000, 3]].forEach(
  ([v, reached]) => DEALS.push(lost("Earlier lost sale", "", v, "2026-08-14", reached)),
);

const FOLLOW_UPS = [
  { group: "Overdue", date: "2026-12-22", task: "Send revised terms", record: "Service bay scheduling", org: "Oakhurst Motors" },
  { group: "Overdue", date: "2026-12-28", task: "Call about archive volumes", record: "Document archive move", org: "Kestrel Legal" },
  { group: "Today", date: "2026-12-30", task: "Confirm the demo time", record: "Clinic intake forms", org: "Tidewell Health" },
  { group: "Upcoming", date: "2027-01-04", task: "Walk through the proposal", record: "District timetable platform", org: "Summit Ridge Schools" },
  { group: "Upcoming", date: "2027-01-06", task: "Check the pilot budget", record: "Solar monitoring pilot", org: "Brightwater Energy" },
  { group: "Upcoming", date: "2027-01-11", task: "Share a case study", record: "Warehouse scanner rollout", org: "Harbourline Logistics" },
];

const ACTIVITIES = [
  { date: "2026-12-30", type: "Call", record: "Booking desk upgrade", text: "Agreed a February start with Priya Nair." },
  { date: "2026-12-29", type: "Stage change", record: "Fleet route planning", text: "Moved from Proposal to Negotiation" },
  { date: "2026-12-29", type: "Email", record: "Design studio licences", text: "Sent a quote with two licence options." },
  { date: "2026-12-23", type: "Note", record: "Oakhurst Motors", text: "Finance wants quarterly billing." },
  { date: "2026-12-22", type: "Reopened", record: "Print shop job tracking", text: "Reopened from Lost to Proposal" },
  { date: "2026-12-21", type: "Stage change", record: "Tender response tool", text: "Moved from Negotiation to Won" },
  { date: "2026-12-18", type: "Call", record: "Clinic intake forms", text: "Asked for a demo with two front desk staff." },
  { date: "2026-12-17", type: "Stage change", record: "Staff rota app", text: "Moved from Qualified to Lost" },
  { date: "2026-12-16", type: "Email", record: "Summit Ridge Schools", text: "Shared the draft rollout plan." },
  { date: "2026-12-15", type: "Stage change", record: "Cold room sensors", text: "Moved from Negotiation to Won" },
];

const sum = (items, pick) => items.reduce((total, item) => total + pick(item), 0);
const expected = (deal) => Math.round((deal.value * deal.probability) / 100);
const isOpen = (deal) => OPEN_STAGES.some((s) => s.id === deal.stage);
const isLate = (deal) => isOpen(deal) && deal.close < TODAY;

const money = (cents) => `$${(cents / 100).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
const shortMoney = (cents) => `$${(cents / 100000).toFixed(cents % 100000 ? 1 : 0)}k`;
const day = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });

const openDeals = DEALS.filter(isOpen);
const wonDeals = DEALS.filter((d) => d.stage === "won");
const wonThisMonth = wonDeals.filter((d) => d.close.startsWith(TODAY.slice(0, 7)));
const HEADLINE = {
  openCount: openDeals.length,
  openValue: sum(openDeals, (d) => d.value),
  openExpected: sum(openDeals, expected),
  wonRevenue: sum(wonThisMonth, (d) => d.actual),
  wonCount: wonThisMonth.length,
};

const FUNNEL = STAGES.slice(0, 5).map((stage, i) => {
  const reached = DEALS.filter((d) => d.reached >= i);
  return { ...stage, count: reached.length, value: sum(reached, (d) => d.value) };
});
const LOST_VALUE = sum(DEALS.filter((d) => d.stage === "lost"), (d) => d.value);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
  .map((name, i) => {
    const deals = wonDeals.filter((d) => Number(d.close.slice(5, 7)) === i + 1);
    return { name, revenue: sum(deals, (d) => d.actual), count: deals.length };
  });

const DEFAULT_RETENTION_DAYS = 30;
const onBoard = (deal) =>
  isOpen(deal) ||
  (new Date(TODAY) - new Date(deal.close)) / 86_400_000 <= DEFAULT_RETENTION_DAYS;

const COLUMNS = STAGES.map((stage) => {
  const cards = DEALS.filter((d) => d.stage === stage.id && onBoard(d));
  return {
    ...stage,
    cards,
    value: sum(cards, (d) => d.value),
    expected: sum(cards, expected),
    actual: stage.id === "won" ? sum(cards, (d) => d.actual) : null,
  };
});

function navLinks(design, current) {
  const pages = ["Dashboard", "Organizations", "Contacts", "Deals", "Pipeline", "Settings"];
  const built = { Dashboard: `${design}-dashboard.html`, Pipeline: `${design}-pipeline.html` };
  return pages
    .map((p) => `<a href="${built[p] ?? "#"}"${p === current ? ' aria-current="page"' : ""}>${p}</a>`)
    .join("");
}

function moveMenu(deal) {
  const targets = STAGES.filter(
    (s) => s.id !== deal.stage && (isOpen(deal) || OPEN_STAGES.includes(s)),
  );
  return `<details class="move"><summary aria-label="Move ${deal.name} to another stage">Move to</summary>
    <div>${targets.map((s) => `<button type="button">${s.name}</button>`).join("")}</div></details>`;
}

// Charts are drawn at the panel's real width so labels stay readable.
function chart(el, draw) {
  const render = () => {
    const width = el.clientWidth;
    const height = Number(el.dataset.height || 200);
    el.innerHTML = `<svg width="${width}" height="${height}" role="img" aria-label="${el.dataset.label}">
      ${draw(width, height)}</svg>`;
  };
  new ResizeObserver(render).observe(el);
}

function monthLabels(slot, height) {
  const every = slot < 30 ? 2 : 1;
  return MONTHS.map((m, i) =>
    (MONTHS.length - 1 - i) % every
      ? ""
      : `<text class="axis" x="${slot * (i + 0.5)}" y="${height - 4}">${m.name}</text>`,
  ).join("");
}

function revenueChart(el) {
  chart(el, (width, height) => {
    const slot = width / MONTHS.length;
    const top = Math.max(...MONTHS.map((m) => m.revenue));
    const points = MONTHS.map((m, i) => [slot * (i + 0.5), height - 40 - (m.revenue / top) * (height - 64)]);
    const labels = points
      .map(([x, y], i) => {
        if (slot < 40 && (MONTHS.length - 1 - i) % 2) return "";
        // Label dips underneath the point so the text stays clear of the line.
        const around = [MONTHS[i - 1], MONTHS[i + 1]].filter(Boolean);
        const dip = MONTHS[i].revenue < sum(around, (m) => m.revenue) / around.length;
        return `<text class="value" x="${x}" y="${dip ? y + 20 : y - 10}">${shortMoney(MONTHS[i].revenue)}</text>`;
      })
      .join("");
    return `<polyline class="line" points="${points.map((p) => p.join(",")).join(" ")}"/>
      ${points.map(([x, y]) => `<circle class="dot" cx="${x}" cy="${y}" r="4"/>`).join("")}
      ${labels}${monthLabels(slot, height)}`;
  });
}

function countChart(el) {
  chart(el, (width, height) => {
    const slot = width / MONTHS.length;
    const top = Math.max(...MONTHS.map((m) => m.count));
    const bars = MONTHS.map((m, i) => {
      const barHeight = (m.count / top) * (height - 48);
      const x = slot * i + slot * 0.2;
      const y = height - 24 - barHeight;
      return `<rect class="bar" x="${x}" y="${y}" width="${slot * 0.6}" height="${barHeight}" rx="4"/>
        <text class="value" x="${x + slot * 0.3}" y="${y - 6}">${m.count}</text>`;
    }).join("");
    return `${bars}${monthLabels(slot, height)}`;
  });
}
