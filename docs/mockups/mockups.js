const sampleDate = '2026-06-18';
const stages = ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'];
const probabilities = [0.1, 0.25, 0.5, 0.75, 1, 0];
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const previousWon = [[18000, 1], [36000, 2], [28000, 1], [51000, 3], [43000, 2]];
const stageDeals = [
  [
    ['Website refresh', 'Hawthorne Studio', 12000, '2026-07-08'],
    ['Dispatch pilot', 'Atlas Freight', 16000, '2026-07-15'],
  ],
  [
    ['Retail rollout', 'Juniper & Field', 24000, '2026-07-06'],
    ['Studio onboarding', 'Copperline Design', 12000, '2026-06-30'],
  ],
  [
    ['Inventory planning', 'Northwind Supply', 32000, '2026-06-15'],
    ['Annual support', 'Cedar Dental', 18000, '2026-06-26'],
    ['Reporting pilot', 'Eastgate Foods', 10000, '2026-07-02'],
  ],
  [
    ['Distribution upgrade', 'Atlas Freight', 52000, '2026-06-29'],
    ['Service agreement', 'Harbor Coffee', 20000, '2026-06-18'],
  ],
  [
    ['Warehouse expansion', 'Morrow Tools', 32000, '2026-06-17'],
    ['Team onboarding', 'Solstice Health', 24000, '2026-06-09'],
  ],
  [
    ['Storefront pilot', 'Briar Books', 16000, '2026-06-16'],
    ['Scheduling review', 'Meadow Works', 18000, '2026-06-04'],
  ],
].map((records, stage) => records.map(([name, org, value, date], index) => ({
  id: `${stage}-${index}`, name, org, value,
  expected: stage < 4 ? date : '', actual: stage >= 4 ? date : '',
})));

const followups = [
  { id: 1, due: '2026-06-16', record: 'Inventory planning', org: 'Northwind Supply', task: 'Send revised quote' },
  { id: 2, due: '2026-06-17', record: 'Retail rollout', org: 'Juniper & Field', task: 'Confirm the pilot locations' },
  { id: 3, due: '2026-06-18', record: 'Service agreement', org: 'Harbor Coffee', task: 'Call about the service terms' },
  { id: 4, due: '2026-06-22', record: 'Annual support', org: 'Cedar Dental', task: 'Send the support package' },
];
const activity = [
  ['stage', 'Moved from Proposal to Negotiation', 'Distribution upgrade', 'Jun 18, 10:24'],
  ['call', 'Call logged', 'Service agreement', 'Jun 18, 09:10'],
  ['stage', 'Moved from Negotiation to Won', 'Warehouse expansion', 'Jun 17, 15:42'],
  ['email', 'Email logged', 'Annual support', 'Jun 17, 13:20'],
  ['note', 'Note added', 'Retail rollout', 'Jun 17, 11:05'],
  ['stage', 'Moved from Proposal to Lost', 'Storefront pilot', 'Jun 16, 16:05'],
  ['call', 'Call logged', 'Inventory planning', 'Jun 16, 10:20'],
  ['note', 'Note added', 'Website refresh', 'Jun 15, 14:48'],
  ['email', 'Email logged', 'Reporting pilot', 'Jun 15, 11:30'],
  ['call', 'Call logged', 'Dispatch pilot', 'Jun 14, 11:00'],
];

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
const money = value => `$${number.format(value)} USD`;
const dateLabel = date => dateFormat.format(new Date(`${date}T12:00:00`));
const escape = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);

const app = document.querySelector('#app');
app.innerHTML = `
  <a class="skip" href="#dashboard">Skip to content</a>
  <aside class="sidebar">
    <a class="brand" href="#dashboard" aria-label="Accountable dashboard">
      <span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span> Accountable
    </a>
    <nav aria-label="Main navigation">
      <a class="nav-link" href="#dashboard" aria-current="location"><span class="nav-icon dashboard-icon" aria-hidden="true"></span>Dashboard</a>
      <span class="nav-link"><span class="nav-icon organizations-icon" aria-hidden="true"></span>Organizations</span>
      <span class="nav-link"><span class="nav-icon contacts-icon" aria-hidden="true"></span>Contacts</span>
      <span class="nav-link"><span class="nav-icon deals-icon" aria-hidden="true"></span>Deals</span>
      <a class="nav-link" href="#pipeline"><span class="nav-icon pipeline-icon" aria-hidden="true"></span>Pipeline</a>
    </nav>
  </aside>
  <main>
    <section class="dashboard" id="dashboard" aria-labelledby="dashboard-title">
      <header class="page-header">
        <div><h1 id="dashboard-title">Dashboard</h1><time datetime="${sampleDate}">Thursday, June 18, 2026</time></div>
        <button class="primary" type="button" data-add="0"><span aria-hidden="true">+</span> Add deal</button>
      </header>
      <div class="dashboard-grid">
        <div class="overview" id="overview"></div>
        <section class="panel won" aria-labelledby="won-title">
          <div class="panel-head"><h2 id="won-title">Won sales</h2><span class="panel-note">Jan–Jun 2026</span></div>
          <div class="won-detail" id="won-detail" aria-live="polite"></div>
          <div class="sales-chart">
            <div class="chart-scale" aria-hidden="true"><span>$60k</span><span>$40k</span><span>$20k</span><span>$0</span></div>
            <div class="chart-data">
              <canvas id="sales-line" aria-hidden="true"></canvas>
              <div class="month-labels" id="months" aria-label="Won sales by month"></div>
            </div>
          </div>
        </section>
        <section class="panel funnel" aria-labelledby="funnel-title">
          <div class="panel-head"><h2 id="funnel-title">Sales funnel</h2><span class="panel-note">Open deal value</span></div>
          <div id="funnel-values"></div>
        </section>
        <section class="panel stage-overview" aria-labelledby="stages-title">
          <div class="panel-head"><h2 id="stages-title">Pipeline overview</h2><a class="text-link" href="#pipeline">Open pipeline <span aria-hidden="true">→</span></a></div>
          <div id="stage-counts"></div>
        </section>
        <section class="panel tasks" aria-labelledby="followups-title">
          <div class="panel-head"><h2 id="followups-title">Follow-ups</h2><span class="panel-note" id="task-count"></span></div>
          <div id="task-list"></div>
        </section>
        <section class="panel recent" aria-labelledby="activity-title">
          <div class="panel-head"><h2 id="activity-title">Recent activity</h2></div>
          <ul class="activity-list" id="activity-list" tabindex="0" aria-label="Latest ten activities"></ul>
        </section>
      </div>
    </section>
    <section class="pipeline" id="pipeline" aria-labelledby="pipeline-title">
      <header class="page-header">
        <div><h1 id="pipeline-title">Pipeline</h1><p id="board-count"></p></div>
        <button class="primary" type="button" data-add="0"><span aria-hidden="true">+</span> Add deal</button>
      </header>
      <div class="board-summary" id="board-summary"></div>
      <div class="board-scroll" tabindex="0" role="region" aria-label="Deal stages"><div class="board" id="board"></div></div>
      <p class="sr-only" id="announcement" role="status"></p>
    </section>
  </main>
  <dialog id="detail" aria-labelledby="dialog-title"></dialog>
`;

const find = id => document.getElementById(id);
const cashParts = value => `<span>${escape(money(value).replace(' USD', ''))}</span> <small>USD</small>`;
const summary = (label, value, className) => `
  <section class="metric ${className}"><h2>${label}</h2><p class="metric-value">${cashParts(value)}</p></section>`;

function updateDashboard() {
  const stageValues = stageDeals.map(records => records.reduce((sum, record) => sum + record.value, 0));
  const openValues = stageValues.slice(0, 4);
  const openCount = stageDeals.slice(0, 4).flat().length;
  const total = openValues.reduce((sum, value) => sum + value, 0);
  const expected = openValues.reduce((sum, value, stage) => sum + value * probabilities[stage], 0);
  const metrics = summary('Open pipeline', total, 'open-metric') + summary('Expected revenue', expected, 'expected-metric');
  find('overview').innerHTML = metrics;
  find('board-summary').innerHTML = metrics;
  find('board-count').textContent = `${openCount} open deals · ${stageDeals.flat().length} total`;

  const scale = Math.max(80000, ...openValues);
  find('funnel-values').innerHTML = openValues.map((value, stage) => `
    <div class="bar-row stage-${stage}">
      <div><span>${stages[stage]}</span><strong>${money(value)}</strong></div>
      <div class="bar-track" aria-hidden="true"><div style="width: ${100 * value / scale}%"></div></div>
    </div>`).join('');
  find('stage-counts').innerHTML = stages.slice(0, 4).map((stage, index) => {
    const count = stageDeals[index].length;
    return `<a href="#stage-${index}" class="step stage-${index}"><span>${stage}</span><strong>${count} <small>${count === 1 ? 'deal' : 'deals'}</small></strong></a>`;
  }).join('');
  updateMonths();
}

let selectedMonth = months.length - 1;
const wonByMonth = () => [...previousWon, [
  stageDeals[4].reduce((sum, deal) => sum + deal.value, 0), stageDeals[4].length,
]];

function updateMonths() {
  find('months').innerHTML = wonByMonth().map(([value, count], index) => `
    <button type="button" data-month="${index}" aria-label="${months[index]} 2026, ${count} won, ${money(value)}">${months[index]}</button>`).join('');
  selectMonth(selectedMonth);
}

function selectMonth(index) {
  selectedMonth = index;
  const [value, count] = wonByMonth()[index];
  find('won-detail').innerHTML = `<strong>${money(value)}</strong><span>${months[index]} · ${count} won</span>`;
  for (const button of find('months').children) {
    button.setAttribute('aria-pressed', Number(button.dataset.month) === index);
  }
  drawSales();
}

function drawSales() {
  const canvas = find('sales-line');
  const { width, height } = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const context = canvas.getContext('2d');
  context.scale(ratio, ratio);
  const data = wonByMonth();
  const maximum = Math.ceil(Math.max(60000, ...data.map(([value]) => value)) / 30000) * 30000;
  const bottom = height - 8;
  for (let tick = 0; tick <= 3; tick++) {
    const y = 8 + tick * (bottom - 8) / 3;
    context.strokeStyle = '#dce6e8';
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(width, y);
    context.stroke();
    document.querySelectorAll('.chart-scale span')[tick].textContent = `$${number.format(maximum * (3 - tick) / 3000)}${tick === 3 ? '' : 'k'}`;
  }
  const points = data.map(([value], index) => [
    width * (index + 0.5) / data.length,
    bottom - value / maximum * (bottom - 8),
  ]);
  context.beginPath();
  points.forEach(([x, y], index) => index === 0 ? context.moveTo(x, y) : context.lineTo(x, y));
  context.lineTo(points.at(-1)[0], bottom);
  context.lineTo(points[0][0], bottom);
  context.closePath();
  context.fillStyle = getComputedStyle(canvas).getPropertyValue('--chart-fill').trim();
  context.fill();
  context.beginPath();
  points.forEach(([x, y], index) => index === 0 ? context.moveTo(x, y) : context.lineTo(x, y));
  context.lineJoin = 'round';
  context.lineWidth = 3;
  context.strokeStyle = getComputedStyle(canvas).getPropertyValue('--chart-ink').trim();
  context.stroke();
  points.forEach(([x, y], index) => {
    context.beginPath();
    context.arc(x, y, index === selectedMonth ? 5 : 3.5, 0, Math.PI * 2);
    context.fillStyle = index === selectedMonth ? context.strokeStyle : '#fff';
    context.fill();
    context.lineWidth = 2;
    context.stroke();
  });
}

function updateTasks() {
  find('task-count').textContent = `${followups.length} open`;
  const groups = [
    ['Overdue', followups.filter(task => task.due < sampleDate)],
    ['Upcoming', followups.filter(task => task.due >= sampleDate)],
  ];
  find('task-list').innerHTML = groups.map(([heading, items]) => items.length ? `
    <section class="task-group ${heading.toLowerCase()}">
      <h3>${heading}</h3>
      ${items.map(({ id, due, record, org, task }) => `
        <div class="task-row">
          <button class="task-label" type="button" data-record="${escape(record)}"><strong>${escape(task)}</strong><span>${escape(org)}</span></button>
          <time datetime="${due}">${due === sampleDate ? 'Today' : dateLabel(due)}</time>
          <button type="button" class="done" data-done="${id}" aria-label="Mark done: ${escape(task)}"><span aria-hidden="true">✓</span> <span class="done-label">Done</span></button>
        </div>`).join('')}
    </section>` : '').join('') || '<p class="empty">No open follow-ups.</p>';
}

function updateActivity() {
  const icons = { stage: '↗', call: '◔', email: '✉', note: '≡' };
  find('activity-list').innerHTML = activity.slice(0, 10).map(([type, title, record, time]) => `
    <li>
      <span class="activity-icon ${type}" aria-hidden="true">${icons[type]}</span>
      <button type="button" class="activity-label" data-record="${escape(record)}"><strong>${title}</strong><span>${escape(record)}</span></button>
      <span class="activity-time">${time}</span>
    </li>`).join('');
}

function updateBoard() {
  find('board').innerHTML = stageDeals.map((records, stage) => {
    const total = records.reduce((sum, record) => sum + record.value, 0);
    return `
      <section class="column stage-${stage}" id="stage-${stage}" data-stage="${stage}" aria-labelledby="heading-${stage}">
        <header class="stage-header">
          <div class="stage-heading"><h2 id="heading-${stage}"><i aria-hidden="true"></i>${stages[stage]}</h2><span class="stage-count" aria-label="${records.length} deals">${records.length}</span></div>
          <strong class="stage-total">${money(total)}</strong>
          ${stage < 4 ? `<span class="stage-expected">${money(total * probabilities[stage])} expected</span>` : '<span class="stage-expected">Closed deals</span>'}
        </header>
        <div class="deal-stack">${records.map(deal => card(deal, stage)).join('')}</div>
        <button class="column-add" data-add="${stage}" type="button" aria-label="Add deal in ${stages[stage]}"><span aria-hidden="true">+</span> Add deal</button>
      </section>`;
  }).join('');
}

function card(deal, stage) {
  const date = stage < 4 ? deal.expected : deal.actual;
  const overdue = stage < 4 && date && date < sampleDate;
  return `
    <article class="deal-card" draggable="true" data-deal="${deal.id}">
      <button type="button" class="deal-name" data-record="${escape(deal.name)}">${escape(deal.name)}</button>
      <p>${escape(deal.org)}</p>
      <strong>${money(deal.value)}</strong>
      ${date ? `<div class="card-date"><span>${stage < 4 ? 'Expected' : 'Closed'}</span><time datetime="${date}">${dateLabel(date)}</time></div>` : ''}
      ${overdue ? '<span class="late"><i aria-hidden="true"></i> Overdue</span>' : ''}
    </article>`;
}

function moveDeal(deal, oldStage, newStage, beforeId) {
  const source = stageDeals[oldStage];
  const destination = stageDeals[newStage];
  source.splice(source.indexOf(deal), 1);
  const index = beforeId ? destination.findIndex(record => record.id === beforeId) : destination.length;
  destination.splice(index < 0 ? destination.length : index, 0, deal);
  if (oldStage !== newStage) {
    if (oldStage < 4 && newStage >= 4) deal.actual = sampleDate;
    if (newStage < 4) deal.actual = '';
    activity.unshift(['stage', `Moved from ${stages[oldStage]} to ${stages[newStage]}`, deal.name, 'Jun 18, now']);
    updateActivity();
  }
  updateDashboard();
  updateBoard();
  find('announcement').textContent = `${deal.name} moved to ${stages[newStage]}`;
  document.querySelector(`[data-deal="${deal.id}"] button`).focus({ preventScroll: true });
}

function stageOptions(selected) {
  return stages.map((stage, index) => `<option value="${index}" ${index === selected ? 'selected' : ''}>${stage}</option>`).join('');
}

const dialog = find('detail');

function showRecord(name) {
  const stage = stageDeals.findIndex(records => records.some(deal => deal.name === name));
  if (stage < 0) return;
  const deal = stageDeals[stage].find(record => record.name === name);
  dialog.innerHTML = `
    <form id="move-form">
      <h2 id="dialog-title">${escape(deal.name)}</h2><p>${escape(deal.org)} · ${money(deal.value)}</p>
      <div class="dialog-field"><label for="move-stage">Stage</label><select id="move-stage" name="stage">${stageOptions(stage)}</select></div>
      <div class="dialog-field"><label for="move-position">Position</label><select id="move-position" name="position"></select></div>
      <div class="dialog-actions"><button type="button" data-close>Close</button><button class="primary" type="submit">Move deal</button></div>
    </form>`;
  const form = find('move-form');
  const updatePositions = () => {
    const records = stageDeals[Number(form.elements.stage.value)].filter(record => record !== deal);
    form.elements.position.innerHTML = records.map(record => `<option value="${record.id}">Before ${escape(record.name)}</option>`).join('') + '<option value="">End of column</option>';
  };
  form.elements.stage.addEventListener('change', updatePositions);
  updatePositions();
  form.addEventListener('submit', event => {
    event.preventDefault();
    dialog.close();
    moveDeal(deal, stage, Number(form.elements.stage.value), form.elements.position.value);
  });
  dialog.showModal();
}

let draftCount = 0;

function showAdd(stage) {
  dialog.innerHTML = `
    <form id="add-form">
      <h2 id="dialog-title">Add deal</h2>
      <div class="dialog-field"><label for="add-name">Deal name</label><input id="add-name" name="name" required></div>
      <div class="dialog-field"><label for="add-org">Organization</label><input id="add-org" name="org" required></div>
      <div class="dialog-field"><label for="add-stage">Stage</label><select id="add-stage" name="stage">${stageOptions(stage)}</select></div>
      <div class="dialog-field"><label for="add-value">Value (USD)</label><input id="add-value" name="value" type="number" min="0" step="0.01" required></div>
      <div class="dialog-actions"><button type="button" data-close>Cancel</button><button class="primary" type="submit">Add deal</button></div>
    </form>`;
  const form = find('add-form');
  form.addEventListener('submit', event => {
    event.preventDefault();
    const fields = new FormData(form);
    const stageIndex = Number(fields.get('stage'));
    stageDeals[stageIndex].push({
      id: `draft-${++draftCount}`, name: fields.get('name'), org: fields.get('org'),
      value: Number(fields.get('value')), expected: '', actual: stageIndex >= 4 ? sampleDate : '',
    });
    dialog.close();
    updateDashboard();
    updateBoard();
  });
  dialog.showModal();
}

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if ('add' in button.dataset) showAdd(Number(button.dataset.add));
  if ('record' in button.dataset) showRecord(button.dataset.record);
  if ('close' in button.dataset) dialog.close();
  if ('month' in button.dataset) selectMonth(Number(button.dataset.month));
  if ('done' in button.dataset) {
    followups.splice(followups.findIndex(task => task.id === Number(button.dataset.done)), 1);
    updateTasks();
    find('announcement').textContent = 'Follow-up marked done';
    document.querySelector('[data-done]')?.focus({ preventScroll: true });
  }
});

find('months').addEventListener('pointerover', event => {
  if (event.target.matches('[data-month]')) selectMonth(Number(event.target.dataset.month));
});

document.querySelector('nav').addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link) return;
  document.querySelector('nav [aria-current]')?.removeAttribute('aria-current');
  link.setAttribute('aria-current', 'location');
});

let dragged = null;
const board = find('board');
board.addEventListener('dragstart', event => {
  const card = event.target.closest('[data-deal]');
  if (!card) return;
  const oldStage = Number(card.closest('[data-stage]').dataset.stage);
  dragged = { card, oldStage, deal: stageDeals[oldStage].find(deal => deal.id === card.dataset.deal) };
  event.dataTransfer.setData('text/plain', card.dataset.deal);
  event.dataTransfer.effectAllowed = 'move';
});

function clearDrop() {
  board.querySelector('.drop-before')?.classList.remove('drop-before');
  board.querySelector('.drop-last')?.classList.remove('drop-last');
}

function beforeCard(column, pointerY) {
  return Array.from(column.querySelectorAll('[data-deal]')).find(card => {
    const rect = card.getBoundingClientRect();
    return card !== dragged.card && pointerY < rect.top + rect.height / 2;
  });
}

board.addEventListener('dragover', event => {
  const column = event.target.closest('[data-stage]');
  if (!column || !dragged) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = 'move';
  clearDrop();
  const before = beforeCard(column, event.clientY);
  if (before) before.classList.add('drop-before');
  else column.querySelector('.deal-stack').classList.add('drop-last');
});

board.addEventListener('drop', event => {
  const column = event.target.closest('[data-stage]');
  if (!column || !dragged) return;
  event.preventDefault();
  const before = beforeCard(column, event.clientY);
  moveDeal(dragged.deal, dragged.oldStage, Number(column.dataset.stage), before?.dataset.deal);
  dragged = null;
  clearDrop();
});

board.addEventListener('dragend', () => { dragged = null; clearDrop(); });

updateDashboard();
updateTasks();
updateActivity();
updateBoard();
new ResizeObserver(drawSales).observe(find('sales-line'));
