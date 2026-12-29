(function () {
  'use strict';
  const tg = window.Telegram && window.Telegram.WebApp;
  const initData = (tg && tg.initData) || '';
  const demo = !initData && new URLSearchParams(location.search).get('demo') === '1';
  const main = document.getElementById('main');
  const nav = document.getElementById('nav');
  const toastBox = document.getElementById('toast');

  const STATUS = { NF: 'New Friend', GI: 'Growing Integration', R: 'Regular' };
  const TONE = { 'Overdue': 'red', 'No check-in yet': 'red', 'Due this week': 'amber', 'On track': 'green' };
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const HINT = {
    'Check-in': 'How are they doing?', 'Meet-up': 'What did you do or talk about?', 'Attended service/CG': 'Optional note',
    'Stage change': 'Optional note', 'Life event': 'New job, exams, NS, family news', 'Prayer request': 'What can we pray for?', 'Point B': 'Their current goal and next step',
  };

  let data = null;
  let view = { name: 'home' };
  let filter = { text: '', activity: 'Active', due: false };
  let draft = null;
  let busy = false;

  // ── Small helpers. Text always goes in as text nodes, never as HTML. ──
  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    Object.entries(props || {}).forEach(([k, v]) => {
      if (v === null || v === undefined || v === false) return;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'value') el.value = v;
      else el.setAttribute(k, v === true ? '' : v);
    });
    kids.flat().forEach((c) => { if (c !== null && c !== undefined && c !== false && c !== '') el.append(c); });
    return el;
  }
  const statusName = (s) => STATUS[s] || s;
  const typeName = (t) => (t === 'Attended service/CG' ? 'Attended' : t);
  const dayNumber = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 86400000; };
  const daysFrom = (s) => dayNumber(s) - dayNumber(data.today);
  function niceDate(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const [y, m, d] = s.split('-').map(Number);
    return d + ' ' + MONTHS[m - 1] + (y === Number(data.today.slice(0, 4)) ? '' : ' ' + y);
  }
  function relative(s) {
    const n = daysFrom(s);
    if (n === 0) return 'Today';
    if (n === 1) return 'Tomorrow';
    if (n === -1) return 'Yesterday';
    return niceDate(s);
  }
  function nextBirthday(p) {
    if (!p.birthday) return null;
    const year = Number(data.today.slice(0, 4));
    for (const y of [year, year + 1]) {
      const leap = new Date(Date.UTC(y, 1, 29)).getUTCMonth() === 1;
      const day = p.birthday.month === 2 && p.birthday.day === 29 && !leap ? 28 : p.birthday.day;
      const s = y + '-' + String(p.birthday.month).padStart(2, '0') + '-' + String(day).padStart(2, '0');
      if (daysFrom(s) >= 0) return { date: s, turning: p.birthYear ? y - p.birthYear : null };
    }
    return null;
  }
  const person = (id) => data.people.find((p) => p.id === id);
  const isCurrent = (p) => p.details.Activity === 'Active' || p.details.Activity === 'Inconsistent';

  let toastTimer;
  function toast(text) {
    toastBox.textContent = text;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastBox.textContent = ''; }, 3500);
  }

  // ── Talking to the script ──
  const demoApi = demo ? window.E3_DEMO() : null;
  async function api(action, payload) {
    if (demoApi) return demoApi(action, payload);
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 45000);
    try {
      // text/plain keeps this a simple request, which Apps Script needs
      const res = await fetch(window.E3_API_URL, {
        method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ initData, action, data: payload }), signal: stop.signal,
      });
      return await res.json();
    } catch (e) {
      return { ok: false, code: 'network', message: 'Could not connect. Check your internet and try again.' };
    } finally {
      clearTimeout(timer);
    }
  }
  async function load() {
    message('Loading…');
    const r = await api('load');
    if (r.ok) { data = r.data; render(); return; }
    if (r.code === 'pending') message('Waiting for approval', 'Your request was sent. Try again once you have been approved.', load);
    else message('Could not open the app', r.message, load);
  }
  /** Saves, then shows the fresh data. Returns an error message, or '' when saved. */
  async function save(action, payload, button) {
    if (busy) return 'Still saving…';
    busy = true;
    if (button) button.setAttribute('aria-busy', 'true');
    const r = await api(action, payload);
    busy = false;
    if (button) button.removeAttribute('aria-busy');
    if (!r.ok) return r.message || 'Something went wrong. Please try again.';
    data = r.data;
    if (tg && tg.HapticFeedback && initData) tg.HapticFeedback.notificationOccurred('success');
    return '';
  }

  // ── Screens ──
  function message(title, text, retry) {
    nav.hidden = true;
    main.replaceChildren(h('div', { class: 'center' }, h('h1', {}, title), text && h('p', { class: 'muted' }, text),
      retry && h('button', { class: 'small', type: 'button', onclick: retry }, 'Try again')));
  }
  function go(next) {
    toastBox.textContent = '';
    view = next;
    render();
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
  function back() {
    go(view.name === 'edit' ? { name: 'profile', id: view.id, from: view.from } : { name: view.from || 'people' });
  }
  function render() {
    const screens = { home, people, profile, add, edit };
    main.replaceChildren(...screens[view.name]().filter(Boolean));
    nav.hidden = false;
    nav.replaceChildren(...[['home', 'Home'], ['people', 'People'], ['add', 'Add update']].map(([name, label]) =>
      h('button', { type: 'button', 'aria-current': view.name === name ? 'page' : null, onclick: () => { if (name === 'add') startDraft(''); go({ name }); } }, label)));
    if (tg && tg.BackButton && initData) tg.BackButton[view.name === 'profile' || view.name === 'edit' ? 'show' : 'hide']();
  }
  function personRow(p, detail, tag, tone) {
    return h('button', { class: 'row' + (isCurrent(p) ? '' : ' faded'), type: 'button', onclick: () => go({ name: 'profile', id: p.id, from: view.name }) },
      h('div', {}, p.name, h('div', { class: 'muted' }, detail)), tag && h('span', { class: 'tag ' + (tone || 'plain') }, tag));
  }
  const list = (rows, empty) => (rows.length ? h('div', { class: 'list' }, rows) : h('div', { class: 'empty' }, empty));

  function home() {
    const order = { 'Overdue': 0, 'Due this week': 1, 'No check-in yet': 2 };
    const due = data.people.filter((p) => p.state in order).sort((a, b) => order[a.state] - order[b.state] || a.due.localeCompare(b.due) || a.name.localeCompare(b.name));
    const shown = view.all ? due : due.slice(0, 6);
    const follow = data.updates.filter((u) => u.followUp && u.followUpStatus !== 'Done' && person(u.id)).sort((a, b) => a.followUp.localeCompare(b.followUp));
    const bdays = data.people.filter(isCurrent).map((p) => ({ p, b: nextBirthday(p) })).filter((x) => x.b && daysFrom(x.b.date) <= 14).sort((a, b) => a.b.date.localeCompare(b.b.date));
    return [
      h('h1', {}, 'Hi ' + data.leader),
      h('h2', {}, 'Check-ins due' + (due.length ? ' (' + due.length + ')' : '')),
      list(shown.map((p) => personRow(p, [statusName(p.details.Status), p.lastCheckIn ? 'last ' + niceDate(p.lastCheckIn) : '', p.details['Work Schedule / Off Days']].filter(Boolean).join(' · '), p.state === 'No check-in yet' ? 'None yet' : p.state, TONE[p.state])), 'Everyone is up to date.'),
      due.length > shown.length && h('p', {}, h('button', { class: 'small', type: 'button', onclick: () => { view.all = true; render(); } }, 'Show all ' + due.length)),
      h('h2', {}, 'Follow-ups'),
      list(follow.map((u) => h('div', { class: 'row' },
        h('div', {}, person(u.id).name, h('div', { class: 'muted' }, relative(u.followUp) + (daysFrom(u.followUp) < 0 ? ' (late)' : '') + ' · ' + u.text)),
        h('button', { class: 'small', type: 'button', 'aria-label': 'Mark follow-up with ' + person(u.id).name + ' as done', onclick: (e) => finish(u, e.currentTarget) }, 'Done'))), 'No open follow-ups.'),
      h('h2', {}, 'Birthdays in the next 14 days'),
      list(bdays.map(({ p, b }) => personRow(p, [b.turning && 'Turns ' + b.turning, p.details['Birthday Cake'] && 'Cake: ' + p.details['Birthday Cake']].filter(Boolean).join(' · '), relative(b.date))), 'No birthdays coming up.'),
    ];
  }
  async function finish(u, button) {
    const error = await save('finishFollowUp', { row: u.row, id: u.id, followUp: u.followUp, text: u.text }, button);
    if (error) { toast(error); return; }
    render();
    toast('Follow-up done');
  }

  function people() {
    const results = h('div', {});
    const draw = () => {
      const q = filter.text.trim().toLowerCase();
      const found = data.people.filter((p) => (q ? p.name.toLowerCase().includes(q) : !filter.activity || p.details.Activity === filter.activity) &&
        (q || !filter.due || (p.state && p.state !== 'On track'))).sort((a, b) => a.name.localeCompare(b.name));
      results.replaceChildren(h('p', { class: 'muted' }, found.length + (found.length === 1 ? ' person' : ' people')),
        list(found.map((p) => personRow(p, [q && p.details.Activity, p.lastCheckIn ? 'Last check-in ' + niceDate(p.lastCheckIn) : 'No check-in recorded'].filter(Boolean).join(' · '), statusName(p.details.Status))), 'No one matches.'));
    };
    const chip = (label, on, click) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(on), onclick: () => { click(); render(); } }, label);
    draw();
    return [
      h('h1', {}, 'People'),
      h('div', { class: 'field' }, h('input', { type: 'search', 'aria-label': 'Search a name', placeholder: 'Search a name', value: filter.text, oninput: (e) => { filter.text = e.target.value; draw(); } })),
      h('div', { class: 'chips' }, ['Active', 'Inconsistent', 'Inactive'].map((a) => chip(a, filter.activity === a, () => { filter.activity = filter.activity === a ? '' : a; })),
        chip('Check-in due', filter.due, () => { filter.due = !filter.due; })),
      results,
    ];
  }

  function profile() {
    const p = person(view.id);
    if (!p) return [h('div', { class: 'empty' }, 'This person is no longer in the list.')];
    const b = nextBirthday(p);
    const d = p.details;
    const facts = [['Point B', p.pointB], ['Check-in', [p.state, p.due && 'due ' + niceDate(p.due)].filter(Boolean).join(', ')], ['Last attended', p.lastAttended && niceDate(p.lastAttended)],
      ['Birthday', p.birthday && p.birthday.day + ' ' + MONTHS[p.birthday.month - 1] + (b && b.turning ? ', turns ' + b.turning : '')]]
      .concat(Object.keys(d).filter((k) => k !== 'Activity' && k !== 'Status').map((k) => [k === 'Profile / Interesting Facts / Remarks' ? 'About' : k, /^\d{4}-/.test(d[k]) ? niceDate(d[k]) : d[k]]))
      .concat([['Earlier notes (undated)', p.oldNote]]).filter((x) => x[1]);
    const history = data.updates.filter((u) => u.id === p.id).sort((x, y) => y.date.localeCompare(x.date) || y.row - x.row);
    return [
      !initData && h('p', {}, h('button', { class: 'small', type: 'button', onclick: back }, 'Back')),
      h('div', { class: 'top' }, h('div', {}, h('h1', {}, p.name), h('p', { class: 'muted' }, [statusName(d.Status), d.Activity].filter(Boolean).join(' · ')))),
      h('div', { class: 'pair' },
        h('button', { class: 'small', type: 'button', onclick: () => { startDraft(p.id); go({ name: 'add' }); } }, 'Add update'),
        h('button', { class: 'small', type: 'button', onclick: () => go({ name: 'edit', id: p.id, from: view.from }) }, 'Edit details')),
      h('h2', {}, 'Details'),
      facts.length ? h('dl', {}, facts.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))) : h('div', { class: 'empty' }, 'No details yet.'),
      h('h2', {}, 'Timeline'),
      history.length ? h('div', { class: 'list' }, history.map((u) => h('div', { class: 'entry' },
        h('div', { class: 'muted' }, [typeName(u.type), niceDate(u.date), u.by].filter(Boolean).join(' · ')), h('p', {}, u.text),
        u.followUp && h('div', { class: 'muted' }, 'Follow-up ' + niceDate(u.followUp) + (u.followUpStatus === 'Done' ? ', done' : ''))))) : h('div', { class: 'empty' }, 'No updates yet.'),
    ];
  }

  function startDraft(id) {
    if (draft && draft.text && (!id || id === draft.id)) return; // keep an unfinished note
    const uid = window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random();
    draft = { requestId: uid, id, type: 'Check-in', date: data.today, text: '', stage: '', followUp: '' };
  }
  function add() {
    if (!draft) startDraft('');
    const error = h('p', { class: 'error', role: 'alert' });
    const byName = (list_) => list_.sort((a, b) => a.name.localeCompare(b.name)).map((p) => h('option', { value: p.id }, p.name));
    const who = h('select', { id: 'who', onchange: (e) => { draft.id = e.target.value; } }, h('option', { value: '' }, 'Choose a person'),
      h('optgroup', { label: 'Active and Inconsistent' }, byName(data.people.filter(isCurrent))), h('optgroup', { label: 'Inactive' }, byName(data.people.filter((p) => !isCurrent(p)))));
    who.value = draft.id;
    const stage = h('select', { id: 'stage', onchange: (e) => { draft.stage = e.target.value; } }, h('option', { value: '' }, 'Choose a stage'), data.stages.map((s) => h('option', { value: s }, statusName(s))));
    stage.value = draft.stage;
    const stageField = h('div', { class: 'field', hidden: draft.type !== 'Stage change' }, h('label', { for: 'stage' }, 'New stage'), stage);
    const text = h('textarea', { id: 'text', maxlength: 2000, placeholder: HINT[draft.type], value: draft.text, oninput: (e) => { draft.text = e.target.value; } });
    const chips = data.types.map((t) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(draft.type === t), onclick: (e) => {
      draft.type = t;
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c === e.currentTarget)));
      text.placeholder = HINT[t] || '';
      stageField.hidden = t !== 'Stage change';
    } }, typeName(t)));
    const submit = async (e) => {
      e.preventDefault();
      const d = draft;
      const optional = d.type === 'Stage change' || d.type === 'Attended service/CG';
      const problem = !d.id ? 'Choose a person.' : !d.date ? 'Choose a date.' : d.date > data.today ? 'The date cannot be in the future.' :
        d.type === 'Stage change' && !d.stage ? 'Choose the new stage.' : !optional && !d.text.trim() ? 'Write a short update.' : '';
      error.textContent = problem || await save('addUpdate', Object.assign({}, d, { stage: d.type === 'Stage change' ? d.stage : '' }), button);
      if (error.textContent) return;
      draft = null;
      go({ name: 'profile', id: d.id, from: 'home' });
      toast('Update saved');
    };
    const button = h('button', { class: 'primary', type: 'submit' }, 'Save update');
    return [h('h1', {}, 'Add update'), h('form', { onsubmit: submit, novalidate: true },
      h('div', { class: 'field' }, h('label', { for: 'who' }, 'Person'), who),
      h('fieldset', {}, h('legend', {}, 'Type'), h('div', { class: 'chips' }, chips)),
      stageField,
      h('div', { class: 'field' }, h('label', { for: 'text' }, 'Update'), text),
      h('div', { class: 'pair' },
        h('div', { class: 'field' }, h('label', { for: 'date' }, 'Date'), h('input', { id: 'date', type: 'date', max: data.today, value: draft.date, onchange: (e) => { draft.date = e.target.value; } })),
        h('div', { class: 'field' }, h('label', { for: 'follow' }, 'Follow up on'), h('input', { id: 'follow', type: 'date', value: draft.followUp, onchange: (e) => { draft.followUp = e.target.value; } }))),
      error, button)];
  }

  function edit() {
    const p = person(view.id);
    if (!p) return profile();
    const inputs = {};
    const error = h('p', { class: 'error', role: 'alert' });
    const fields = Object.entries(data.fields).map(([name, kind], i) => {
      const value = p.details[name] || '';
      const id = 'f' + i;
      let input;
      if (Array.isArray(kind)) {
        input = h('select', { id }, h('option', { value: '' }, 'Not set'), kind.map((o) => h('option', { value: o }, o)));
        input.value = value;
      } else if (kind === 'date') input = h('input', { id, type: 'date', value });
      else input = h('textarea', { id, maxlength: 2000, rows: 2, value });
      inputs[name] = { input, start: input.value, from: value };
      return h('div', { class: 'field' }, h('label', { for: id }, name), input);
    });
    const button = h('button', { class: 'primary', type: 'submit' }, 'Save details');
    const submit = async (e) => {
      e.preventDefault();
      const changes = {};
      Object.entries(inputs).forEach(([name, x]) => { if (x.input.value !== x.start) changes[name] = { from: x.from, to: x.input.value.trim() }; });
      if (Object.keys(changes).length) {
        error.textContent = await save('saveDetails', { id: p.id, changes }, button);
        if (error.textContent) return;
      }
      go({ name: 'profile', id: p.id, from: view.from });
      toast(Object.keys(changes).length ? 'Details saved' : 'Nothing changed');
    };
    return [!initData && h('p', {}, h('button', { class: 'small', type: 'button', onclick: back }, 'Back')),
      h('h1', {}, 'Edit ' + p.name), h('form', { onsubmit: submit, novalidate: true }, fields, error, button)];
  }

  // ── Start ──
  if (tg && initData) {
    const scheme = () => { document.documentElement.style.colorScheme = tg.colorScheme; };
    scheme();
    tg.onEvent('themeChanged', scheme);
    tg.ready();
    tg.expand();
    tg.BackButton.onClick(back);
  }
  if (demo || (initData && window.E3_API_URL)) load();
  else if (initData) message('Almost ready', 'The app is not connected to the sheet yet.');
  else message('Open this from Telegram', 'Tap the E3 app button in the group.');
})();
