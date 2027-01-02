(function () {
  'use strict';
  const tg = window.Telegram && window.Telegram.WebApp;
  const initData = (tg && tg.initData) || '';
  const demo = !initData && new URLSearchParams(location.search).get('demo') === '1';
  const main = document.getElementById('main');
  const nav = document.getElementById('nav');
  const toastBox = document.getElementById('toast');
  const savingBox = document.getElementById('saving');
  const skeleton = main.firstElementChild;
  const skeletonText = skeleton.querySelector('[role=status]');

  const STATUS = { NF: 'New Friend', GI: 'Growing Integration', R: 'Regular' };
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const HINT = {
    'Check-in': 'How are they doing?', 'Meet-up': 'What did you do or talk about?',
    'Stage change': 'Optional note', 'Life event': 'New job, exams, NS, family news', 'Prayer request': 'What can we pray for?', 'Point B': 'Their current goal and next step',
  };
  const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const JOURNEY = ['Incubation', 'NF', 'Guest', 'Integration', 'GI', 'R'];
  const STAGE_COLOUR = { Visitor: 'grey', Incubation: 'purple', NF: 'pink', Guest: 'yellow', Integration: 'orange', GI: 'blue', R: 'teal', PTL: 'indigo', TL: 'indigo', ZM: 'indigo' };
  const TYPE_ICON = { 'Check-in': 'message', 'Meet-up': 'users', 'Attended service/CG': 'calendar', 'Stage change': 'trend', 'Life event': 'star', 'Prayer request': 'heart', 'Point B': 'flag' };
  const ICONS = {
    check: 'M5 12.500l4.500 4.500L19 7.500',
    home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', plus: 'M12 5v14M5 12h14', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l4 4',
    users: 'M9 5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM3 20c0-3.5 2.500-5 6-5s6 1.500 6 5M16 5.500a3.500 3.500 0 0 1 0 6.500M17.500 15.300c2.200.6 3.500 2 3.500 4.700',
    help: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM9.800 9.800a2.300 2.300 0 1 1 3.400 2c-.8.500-1.200.9-1.200 1.700M12 16.500v.01', refresh: 'M19 12a7 7 0 1 1-2-5M19 4v4h-4',
    userplus: 'M9 5a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM3 20c0-3.500 2.500-5 6-5s6 1.500 6 5M19 8v6M16 11h6',
    edit: 'M5 19l1-4L16.500 4.500l3 3L9 18zM14.500 6.500l3 3', cake: 'M4 20v-8h16v8zM4 16c2 1.500 3.500 1.500 5 0s3.500-1.500 5 0 4 1.500 6 0M12 12V8M12 5v.01',
    calendar: 'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4', alert: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v5M12 16v.01',
    pin: 'M12 21c-4-5-6.500-8-6.500-11.500a6.500 6.500 0 0 1 13 0C18.500 13 16 16 12 21zM12 7.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
    receipt: 'M6 3v18l2-1.500 2 1.500 2-1.500 2 1.500 2-1.500 2 1.500V3zM9 8h6M9 12h6',
    heart: 'M12 20l-7-7a4.500 4.500 0 0 1 7-5.500A4.500 4.500 0 0 1 19 13z', message: 'M4 5h16v11H11l-4 4v-4H4z',
    trend: 'M4 17l6-6 4 4 6-7M15 8h5v5', star: 'M12 4l2.400 5 5.600.8-4 3.900 1 5.500-5-2.700-5 2.700 1-5.500-4-3.900 5.600-.8z', flag: 'M6 21V4h12l-3 4 3 4H6',
  };

  const BY_MEMBER = / \(E3-\d+\)$/; // members' updates are signed with their ID, leaders' are not

  const OTHER = 'other'; // chosen for someone who is not in the list

  let data = null;
  let view = { name: 'home' };
  let filter = { text: '', activity: 'Active', stage: '', due: false };
  let draft = null;
  let postDraft = null;
  let verseDraft = null;
  let feedbackDraft = null;
  let shareDraft = null;
  let billDraft = null;
  let orderDraft = null;
  let seatDraft = null;
  let hideLevel = 0;
  let homeShow = 'all';
  let postShow = 'Prayer request';
  let notice = '';
  let busy = false;

  // ── Small helpers. Text always goes in as text nodes, never as HTML. ──
  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    Object.entries(props || {}).forEach(([k, v]) => {
      if (v === null || v === undefined || v === false) return;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'value') el.value = v;
      else if (k === 'style') Object.assign(el.style, v); // the page's security rule blocks style attributes
      else el.setAttribute(k, v === true ? '' : v);
    });
    kids.flat().forEach((c) => { if (c !== null && c !== undefined && c !== false && c !== '') el.append(c); });
    return el;
  }
  function icon(name) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', ICONS[name]);
    svg.append(path);
    return svg;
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
  const nearby = (s) => (Math.abs(daysFrom(s)) < 2 ? relative(s).toLowerCase() : niceDate(s));
  const weekday = (s) => new Date(dayNumber(s) * 86400000).getUTCDay();
  const plusDays = (n) => new Date((dayNumber(data.today) + n) * 86400000).toISOString().slice(0, 10);
  const soon = (s) => (daysFrom(s) > 1 && daysFrom(s) < 7 ? WEEKDAYS[weekday(s)].slice(0, 3) : nearby(s));
  function ago(s) {
    const n = -daysFrom(s);
    if (n < 2 || n > 62) return n < 2 && n > -1 ? nearby(s) : niceDate(s);
    return n < 14 ? n + ' days ago' : Math.floor(n / 7) + ' weeks ago';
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
  const isLeader = () => data.role !== 'member';
  const isCurrent = (p) => p.details.Activity === 'Active' || p.details.Activity === 'Inconsistent';

  let toastTimer;
  function toast(text) {
    toastBox.textContent = text;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastBox.textContent = ''; }, 3500);
  }

  // ── Talking to the script ──
  const demoApi = demo ? window.E3_DEMO() : null;
  async function api(action, payload, lite) {
    if (demoApi) return demoApi(action, payload, lite);
    const early = window.E3_EARLY;
    window.E3_EARLY = null; // only good for the first load
    if (action === 'load' && early && early.initData === initData) return early.reply;
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 45000);
    try {
      // text/plain keeps this a simple request, which Apps Script needs
      const res = await fetch(window.E3_API_URL, {
        method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ initData, action, data: payload, lite: !!lite }), signal: stop.signal,
      });
      return await res.json();
    } catch (e) {
      return { ok: false, code: 'network', message: 'Could not connect. Check your internet and try again.' };
    } finally {
      clearTimeout(timer);
    }
  }
  // ── The last Home screen, so the app opens straight away ──
  // Kept on this phone. Only the greeting, seats and verse: nothing about other people, no prayers and no bills.
  const HOME_KEY = 'e3-home';
  const account = demo ? 'demo' : String((tg && tg.initDataUnsafe && tg.initDataUnsafe.user || {}).id || '');
  function keepHome() {
    try { localStorage.setItem(HOME_KEY, JSON.stringify({ account, leader: data.leader, seats: data.seats && { date: data.seats.date, at: data.seats.at }, verse: data.verse && Object.assign({}, data.verse, { pickedBy: '' }) })); } catch (e) { /* storage is off or full */ }
  }
  function forgetHome() {
    try { localStorage.removeItem(HOME_KEY); } catch (e) { /* storage is off */ }
  }
  function lastHome() {
    try {
      const s = JSON.parse(localStorage.getItem(HOME_KEY));
      if (!s) return null;
      if (!account || s.account !== account) { forgetHome(); return null; } // another Telegram account on this phone
      const today = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10); // Singapore
      return { saved: 'updating', today, leader: s.leader, seats: s.seats && s.seats.date >= today ? s.seats : undefined,
        verse: s.verse && dayNumber(today) - dayNumber(s.verse.week) < 7 ? s.verse : undefined };
    } catch (e) { return null; }
  }
  async function load() {
    data = lastHome();
    view = { name: 'home' };
    if (data) render();
    else {
      nav.hidden = true;
      skeletonText.textContent = 'Opening E3…';
      main.replaceChildren(skeleton);
    }
    const slow = setTimeout(() => { skeletonText.textContent = 'Still opening. The sheet can take a few seconds.'; }, 6000);
    const r = await api('load', undefined, true);
    clearTimeout(slow);
    if (r.ok) { data = r.data; keepHome(); render(); return; }
    if (data && r.code === 'network') { data.saved = 'failed'; render(); return; }
    data = null;
    if (r.code !== 'network' && r.code !== 'server') forgetHome(); // this account may no longer have access
    if (r.code === 'pending') message('Waiting for approval', 'Your request was sent. Try again once you have been approved.', load);
    else message('Could not open the app', r.message, load);
  }
  // Leaders' full profiles and timelines, asked for the first time People or a profile is opened
  let askingPeople = false;
  let peopleProblem = '';
  async function needPeople() {
    if (!data.lite || askingPeople || peopleProblem) return;
    askingPeople = true;
    const asked = data;
    const r = await api('people');
    askingPeople = false;
    if (data.lite) {
      if (data !== asked) { needPeople(); return; } // something was saved meanwhile, so this reply is old
      if (r.ok) Object.assign(data, r.data, { lite: false });
      else peopleProblem = r.message || 'Something went wrong. Please try again.';
    }
    // Leave the People list alone while someone is typing in it
    if (!busy && (view.name === 'profile' || (view.name === 'people' && document.activeElement.tagName !== 'INPUT'))) render();
  }
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  /** Covers the screen while saving. Call with no text to take it away. */
  function cover(text, done) {
    const on = !!text;
    savingBox.hidden = !on;
    main.inert = nav.inert = on;
    savingBox.replaceChildren(...(on ? [h('div', { class: 'saving' }, done ? icon('check') : h('span', { class: 'spinner', 'aria-hidden': 'true' }), h('p', {}, text))] : []));
    if (tg && initData) tg[on && !done ? 'enableClosingConfirmation' : 'disableClosingConfirmation']();
  }
  /** Saves, then keeps the fresh data. Returns an error message, or '' when saved. */
  async function save(action, payload, button, label, doneLabel) {
    if (busy) return 'Still saving…';
    busy = true;
    cover(label);
    const slow = setTimeout(() => cover('Still saving. Please keep the app open.'), 8000);
    const r = await api(action, payload, data.lite && action !== 'addUpdate'); // a saved update opens the full profile
    clearTimeout(slow);
    if (r.ok) {
      data = r.data;
      keepHome();
      notice = r.notice || '';
      if (tg && tg.HapticFeedback && initData) tg.HapticFeedback.notificationOccurred('success');
      cover(doneLabel, true);
      await wait(700);
    }
    cover('');
    busy = false;
    if (r.ok) return '';
    button.focus();
    return r.message || 'Something went wrong. Please try again.';
  }

  // ── Screens ──
  function message(title, text, retry) {
    nav.hidden = true;
    main.replaceChildren(h('div', { class: 'center' }, h('h1', {}, title), text && h('p', { class: 'muted' }, text),
      retry && h('button', { class: 'small', type: 'button', onclick: retry }, 'Try again')));
  }
  function go(next) {
    toastBox.textContent = '';
    if (notice) toast(notice);
    notice = '';
    view = next;
    render();
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
  function back() {
    if (busy) return;
    go(view.name === 'setSeats' && data.seats ? { name: 'seats' } : view.name === 'edit' ? { name: 'profile', id: view.id, from: view.from } : view.name === 'order' ? { name: 'bill', id: view.id, from: view.from } : { name: view.from || 'home' });
  }
  const INNER = ['goal', 'suggest', 'mine', 'feedback', 'bills', 'bill', 'newBill', 'order', 'seats', 'setSeats']; // screens opened from Home
  function render() {
    const screens = { home, people, profile, add, edit, posts, post, newPost, goal, suggest, mine, feedback, share, bills, bill, newBill, order, seats, setSeats };
    main.replaceChildren(...screens[view.name]().filter(Boolean));
    nav.hidden = !!data.saved;
    const tabs = [['home', 'Home', 'home'], data.posts && ['posts', 'Prayer & Q&A', 'heart'], isLeader() ? ['add', 'Add update', 'plus'] : data.names && ['share', 'Add update', 'plus'], isLeader() && ['people', 'People', 'users']].filter(Boolean);
    const at = view.name === 'post' || view.name === 'newPost' ? 'posts' : INNER.includes(view.name) ? 'home' : view.name;
    nav.replaceChildren(...tabs.map(([name, label, pic]) =>
      h('button', { type: 'button', 'aria-current': at === name ? 'page' : null, onclick: () => { if (name === 'add') startDraft(''); go({ name }); } }, icon(pic), label)));
    if (tg && tg.BackButton && initData) tg.BackButton[['profile', 'edit', 'post', 'newPost'].concat(INNER).includes(view.name) ? 'show' : 'hide']();
  }
  const backButton = () => !initData && h('p', {}, h('button', { class: 'small', type: 'button', onclick: back }, 'Back'));
  const avatar = (p) => {
    const words = p.name.trim().split(/\s+/);
    const letters = [words[0], words.length > 1 ? words[words.length - 1] : ''].map((w) => Array.from(w)[0] || '').join('');
    return h('span', { class: 'avatar', 'aria-hidden': 'true' }, letters.toUpperCase());
  };
  const pill = (s) => s && h('span', { class: 'pill st-' + (STAGE_COLOUR[s] || 'none') }, statusName(s));
  const openProfile = (p) => go({ name: 'profile', id: p.id, from: view.name });
  const logFor = (p) => { startDraft(p.id); go({ name: 'add' }); };
  function personRow(p, detail, tone, extra) {
    return h('button', { class: 'row' + (isCurrent(p) ? '' : ' faded'), type: 'button', onclick: () => openProfile(p) },
      avatar(p), h('span', { class: 'grow' }, p.name, detail && h('span', { class: 'sub ' + (tone || '') }, detail)), extra);
  }
  /** Someone who is not in the list, so there is no profile to open. */
  const otherRow = (name, detail, tone) => h('div', { class: 'row' }, avatar({ name }), h('span', { class: 'grow' }, name, h('span', { class: 'sub' }, 'Not in the list'), h('span', { class: 'sub ' + (tone || '') }, detail)));
  const checkInRow = (p, detail, tone) => h('div', { class: 'split' }, personRow(p, detail, tone),
    h('button', { class: 'small', type: 'button', 'aria-label': 'Log an update for ' + p.name, onclick: () => logFor(p) }, 'Log'));
  const list = (rows, empty) => (rows.length ? h('div', { class: 'list' }, rows) : h('div', { class: 'empty' }, empty));
  /** A row of buttons where one is chosen. */
  function choices(label, options, current, pick, cls) {
    const buttons = options.map(([value, text]) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(value === current), onclick: (e) => {
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
      pick(value);
    } }, text));
    return h('div', { class: cls || 'chips', role: 'group', 'aria-label': label }, buttons);
  }

  /** The last Home screen, shown while the latest one loads. There is nothing to tap that needs fresh data. */
  function savedHome() {
    return [h('h1', { class: 'tight' }, 'Hi ' + data.leader), h('p', { class: 'muted' }, WEEKDAYS[weekday(data.today)] + ', ' + niceDate(data.today)),
      data.saved === 'failed' ? h('div', { class: 'card', role: 'status' }, h('p', {}, 'Could not get the latest. Check your internet.'), h('button', { class: 'small', type: 'button', onclick: load }, 'Try again'))
        : h('p', { class: 'loading' }, h('span', { class: 'spinner', 'aria-hidden': 'true' }), h('span', { role: 'status' }, 'Getting the latest…')),
      ...seatsCard(), ...verseCard(), data.saved !== 'failed' && bones()];
  }
  const bones = () => h('div', { 'aria-hidden': 'true' }, skeleton.querySelector('.list').cloneNode(true));
  function home() {
    if (data.saved) return savedHome();
    const leads = isLeader();
    const filters = [['all', 'All'], leads && ['checkins', 'Check-ins'], leads && ['followups', 'Follow-ups'], data.feedback && data.feedback.length && ['feedback', 'Feedback'], data.posts && ['prayer', 'Prayer'], data.posts && ['questions', 'Questions'], data.bills && ['bills', 'Bills'], ['birthdays', 'Birthdays']].filter(Boolean);
    const show = (name) => homeShow === 'all' || homeShow === name;
    return [
      h('h1', { class: 'tight' }, 'Hi ' + data.leader),
      h('p', { class: 'muted' }, WEEKDAYS[weekday(data.today)] + ', ' + niceDate(data.today)),
      ...billsDue(),
      ...seatsCard(),
      choices('Show on Home', filters, homeShow, (v) => { homeShow = v; render(); main.querySelector('[aria-pressed=true]').focus({ preventScroll: true }); }),
    ].concat(leads ? pastoral(show) : [],
      homeShow === 'all' ? verseCard() : [],
      homeShow === 'all' ? goalCard() : [],
      homeShow === 'all' ? mineCard() : [],
      homeShow === 'all' ? sentUpdates() : [],
      data.posts && show('prayer') ? postSection('Prayer request', 'Prayer requests', 'No prayer requests right now.') : [],
      data.posts && show('questions') ? postSection('Question', 'Questions', 'No open questions.') : [],
      show('bills') ? billsCard() : [],
      show('birthdays') ? birthdays() : [],
      show('feedback') ? feedbackInbox() : [],
      homeShow === 'all' ? feedbackCard() : []);
  }
  // ── Feedback ──
  // ── Where the CG sits in church ──
  // [name, left, top, width, height, rows, where row 1 is]. Places are on a 600 x 1160 plan with the stage at the top.
  // Row counts are estimates; changing one here is all it takes (the script accepts up to 20).
  const SECTIONS = [
    ['A1', 195, 122, 97, 456, 16, 'top'], ['A2', 80, 122, 97, 105, 4, 'right'], ['A3', 80, 240, 97, 106, 4, 'right'], ['A4', 80, 360, 97, 105, 4, 'right'],
    ['C1', 388, 122, 97, 456, 16, 'top'], ['C2', 503, 122, 97, 105, 4, 'left'], ['C3', 503, 240, 97, 106, 4, 'left'], ['C4', 503, 360, 97, 105, 4, 'left'],
    ['B1', 80, 479, 97, 347, 11, 'top'], ['B2', 189, 608, 80, 218, 7, 'top'], ['B3', 280, 608, 119, 218, 7, 'top'], ['B4', 411, 608, 80, 218, 7, 'top'], ['B5', 503, 479, 97, 347, 11, 'top'],
    ['D1', 80, 839, 97, 245, 10, 'top'], ['D2', 189, 839, 146, 135, 6, 'top'], ['D3', 345, 839, 146, 135, 6, 'top'], ['D4', 503, 839, 97, 245, 10, 'top'], ['D5', 189, 988, 85, 97, 3, 'top'], ['D6', 406, 988, 85, 97, 3, 'top'],
    ['E', 0, 479, 70, 171, 6, 'top'],
  ];
  const LANDMARKS = [['', 309, 0, 60, 578, 'stage'], ['Stage', 202, 38, 277, 63, 'stage'], ['Drums', 80, 38, 97, 39, 'mark'], ['Keyboard', 486, 38, 114, 39, 'mark'], ['Door', 142, 1121, 91, 39, 'mark'], ['Sound', 286, 1045, 108, 39, 'stage'], ['Door', 448, 1121, 91, 39, 'mark']];
  const seatKey = (section, row) => section + ' row ' + row;
  const rowsIn = (at, section) => at.filter((s) => s.startsWith(section + ' row ')).map((s) => Number(s.split(' row ')[1])).sort((a, b) => a - b);
  /** "B5, rows 1–2 and 4". */
  function seatWords(at) {
    return SECTIONS.map(([name]) => {
      const runs = [];
      rowsIn(at, name).forEach((n) => { const last = runs[runs.length - 1]; if (last && last[1] === n - 1) last[1] = n; else runs.push([n, n]); });
      const text = runs.map(([a, b]) => (a === b ? a : a + '–' + b));
      return runs.length && name + (runs.length > 1 || runs[0][0] !== runs[0][1] ? ', rows ' : ', row ') + (text.length > 1 ? text.slice(0, -1).join(', ') + ' and ' + text[text.length - 1] : text[0]);
    }).filter(Boolean).join('; ');
  }
  function seatSide(at) {
    const spots = SECTIONS.filter(([name]) => rowsIn(at, name).length).map(([, left, , width]) => left + width / 2);
    return spots.length && spots.every((x) => x > 350) ? 'Keyboard side' : spots.length && spots.every((x) => x < 328) ? 'Drums side' : '';
  }
  const placed = ([left, top, width, height]) => ({ left: left / 6 + '%', top: top / 11.6 + '%', width: width / 6 + '%', height: height / 11.6 + '%' });
  /** The plan of the hall. With pick, each section is a button. */
  function seatMap(at, pick, open) {
    return h('div', { class: 'hall', role: pick ? 'group' : 'img', 'aria-label': pick ? 'Choose a section' : 'Map of the hall. We are at ' + seatWords(at) },
      LANDMARKS.map(([text, l, t, w, ht, cls]) => h('span', { class: 'place ' + cls, style: placed([l, t, w, ht]), 'aria-hidden': 'true' }, text)),
      SECTIONS.map(([name, l, t, w, ht, count, first]) => {
        const chosen = rowsIn(at, name);
        return h(pick ? 'button' : 'span', { class: 'block from-' + first + (chosen.length ? ' ours' : ''), style: placed([l, t, w, ht]), type: pick && 'button',
          'aria-pressed': pick && String(open === name), 'aria-label': pick && (chosen.length ? seatWords(at.filter((s) => s.startsWith(name + ' row '))) + ' chosen' : name), onclick: pick && (() => pick(name)) },
          Array.from({ length: count }, (_, i) => h('i', { class: chosen.includes(i + 1) && 'on' })), h('b', {}, name));
      }));
  }
  const startSeats = () => {
    const now = data.seats;
    const at = now ? now.at : data.lastSeats || [];
    seatDraft = { date: now ? now.date : plusDays((7 - weekday(data.today)) % 7), at: at.slice(), note: now ? now.note : '', open: (SECTIONS.find(([name]) => rowsIn(at, name).length) || [''])[0] };
    go({ name: 'setSeats' });
  };
  const seatDay = (s) => WEEKDAYS[weekday(s)].slice(0, 3) + ', ' + niceDate(s);
  function seatsCard() {
    const s = data.seats;
    if (s === undefined) return [];
    return [h('div', { class: 'list seat-card' }, h('div', { class: 'row' }, icon('pin'),
      h('div', { class: 'grow' }, s ? 'We\u2019re at ' + seatWords(s.at) : 'Where we\u2019re sitting', h('span', { class: 'sub' }, s ? [s.date === data.today ? 'Today' : seatDay(s.date), seatSide(s.at)].filter(Boolean).join(' · ') : 'Not set for the next service yet')),
      !data.saved && h('button', { class: 'small', type: 'button', 'aria-label': s ? 'See the seat map' : 'Set where we are sitting', onclick: s ? () => go({ name: 'seats' }) : startSeats }, s ? 'Map' : 'Set')))];
  }
  function seats() {
    const s = data.seats;
    return [backButton(), h('h1', { class: 'tight' }, seatWords(s.at)),
      h('p', { class: 'muted' }, [s.date === data.today ? 'Today' : seatDay(s.date), seatSide(s.at)].filter(Boolean).join(' · ')),
      s.note && h('p', { class: 'note' }, s.note),
      seatMap(s.at), h('p', { class: 'muted after' }, 'Rows are an estimate. Row 1 is nearest the stage.'),
      h('div', { class: 'acts' }, h('button', { class: 'small', type: 'button', onclick: startSeats }, 'Change'))];
  }
  function setSeats() {
    const d = seatDraft;
    const error = h('p', { class: 'error', role: 'alert' });
    const map = h('div', {});
    const rows = h('div', { class: 'field seat-rows' });
    const words = h('p', { class: 'label chosen', 'aria-live': 'polite' });
    const paint = () => {
      const focused = map.contains(document.activeElement);
      map.replaceChildren(seatMap(d.at, (name) => { d.open = name; paint(); rows.scrollIntoView({ block: 'nearest' }); }, d.open));
      if (focused) map.querySelector('[aria-pressed=true]').focus({ preventScroll: true });
      words.textContent = d.at.length ? 'Chosen: ' + seatWords(d.at) : 'Nothing chosen yet';
      const section = SECTIONS.find(([name]) => name === d.open);
      if (!section) { rows.replaceChildren(h('p', { class: 'muted' }, 'Tap a section on the map to choose its rows.')); return; }
      rows.replaceChildren(h('p', { class: 'label' }, 'Rows in ' + d.open), h('div', { class: 'chips', role: 'group', 'aria-label': 'Rows in ' + d.open },
        Array.from({ length: section[5] }, (_, i) => {
          const key = seatKey(d.open, i + 1);
          return h('button', { class: 'chip', type: 'button', 'aria-label': 'Row ' + (i + 1), 'aria-pressed': String(d.at.includes(key)), onclick: () => {
            d.at = d.at.includes(key) ? d.at.filter((x) => x !== key) : d.at.concat(key);
            paint();
            rows.querySelectorAll('.chip')[i].focus({ preventScroll: true });
          } }, String(i + 1));
        })), h('p', { class: 'muted' }, 'Row 1 is nearest the stage.'));
    };
    const send = async (at, button, label, done) => {
      error.textContent = '';
      error.textContent = await save('saveSeats', { date: d.date, at, note: d.note }, button, label, done);
      if (!error.textContent) go({ name: 'home' });
    };
    const button = h('button', { class: 'primary', type: 'submit' }, 'Save location');
    const submit = (e) => {
      e.preventDefault();
      if (!d.at.length) { error.textContent = 'Choose at least one row.'; return; }
      if (!d.date || d.date < data.today) { error.textContent = 'Choose today or a later date.'; return; }
      send(d.at, button, 'Saving the location…', 'Location saved');
    };
    const remove = data.seats && h('button', { class: 'small', type: 'button', onclick: () => {
      if (remove.dataset.sure) send([], remove, 'Removing the location…', 'Location removed');
      else { remove.dataset.sure = '1'; remove.textContent = 'Tap again to remove'; }
    } }, 'Remove location');
    paint();
    return [backButton(), h('h1', {}, 'Where we\u2019re sitting'), h('form', { onsubmit: submit, novalidate: true },
      h('div', { class: 'field' }, h('label', { for: 'seat-date' }, 'Service date'), h('input', { id: 'seat-date', type: 'date', min: data.today, value: d.date, oninput: (e) => { d.date = e.target.value; } })),
      map, rows, words,
      h('div', { class: 'field' }, h('label', { for: 'seat-note' }, 'Note (optional)'), h('input', { id: 'seat-note', maxlength: 100, placeholder: 'e.g. Look for us near the aisle', value: d.note, oninput: (e) => { d.note = e.target.value; } })),
      error, button, remove && h('div', { class: 'acts' }, remove))];
  }
  function feedbackCard() {
    if (!data.feedbackAbout) return [];
    const start = () => { feedbackDraft = feedbackDraft || { requestId: newId(), about: '', text: '', anonymous: null, leaders: [] }; go({ name: 'feedback' }); };
    return [h('h2', {}, 'Got feedback?'), h('div', { class: 'list' }, h('div', { class: 'row' }, icon('message'),
      h('div', { class: 'grow' }, h('div', { class: 'note' }, 'Tell us what is going well or what could be better'), h('span', { class: 'sub' }, 'With your name or anonymously')),
      h('button', { class: 'small', type: 'button', onclick: start }, 'Give feedback')))];
  }
  /** Open feedback, for leaders. */
  function feedbackInbox() {
    if (!data.feedback || !data.feedback.length) return homeShow === 'feedback' ? [h('div', { class: 'empty' }, 'No new feedback.')] : [];
    const finish = async (id, button) => { const problem = await save('finishFeedback', { id }, button, 'Marking as done…', 'Marked as done'); if (problem) toast(problem); else go({ name: 'home' }); };
    return [h('h2', {}, 'New feedback'), ...data.feedback.map((f) => h('div', { class: 'card' },
      h('div', { class: 'post-top' }, h('strong', { class: 'grow' }, f.name), h('span', { class: 'pill st-teal' }, f.about), h('span', { class: 'muted' }, relative(f.date))),
      h('p', { class: 'note' }, f.text),
      f.sharedWith && h('p', { class: 'muted' }, f.secret ? 'Sent anonymously. Only shared with: ' + f.sharedWith + '. Please keep their name private.' : f.sharedWith + ' can follow up with this person.'),
      f.canFinish && h('div', { class: 'acts' }, h('button', { class: 'small', type: 'button', 'aria-label': 'Mark feedback from ' + f.name + ' as done', onclick: (e) => finish(f.id, e.currentTarget) }, 'Mark as done'))))];
  }
  function feedback() {
    const d = feedbackDraft;
    const error = h('p', { class: 'error', role: 'alert' });
    const nameNote = h('p', { class: 'muted' });
    const paint = () => {
      nameNote.textContent = d.anonymous === null ? 'Only the leaders can read your feedback.'
        : d.anonymous ? 'The other leaders see \u201cAnonymous\u201d and who you chose. People may still guess from what you write.' : 'All the leaders will see your name and feedback.';
      leaderField.hidden = !d.anonymous;
    };
    d.leaders = d.leaders.filter((n) => data.feedbackLeaders.includes(n));
    const leaderField = h('div', { class: 'field' }, h('p', { class: 'label' }, 'Who can know it\u2019s you?'),
      h('div', { class: 'chips', role: 'group', 'aria-label': 'Leaders who can see your name' }, data.feedbackLeaders.map((n) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(d.leaders.includes(n)), onclick: (e) => {
        d.leaders = d.leaders.includes(n) ? d.leaders.filter((x) => x !== n) : d.leaders.concat(n);
        e.currentTarget.setAttribute('aria-pressed', String(d.leaders.includes(n)));
      } }, n))),
      h('p', { class: 'muted' }, data.feedbackLeaders.length ? 'Choose at least one, so someone can follow up with you.' : 'No other leader is using the app yet, so this can\u2019t be sent anonymously.'));
    const text = h('textarea', { id: 'feedback-text', maxlength: 1000, placeholder: 'What is going well? What could be better?', value: d.text, oninput: (e) => { d.text = e.target.value; } });
    const button = h('button', { class: 'primary', type: 'submit' }, 'Send feedback');
    const submit = async (e) => {
      e.preventDefault();
      error.textContent = !d.about ? 'Choose what your feedback is about.' : !d.text.trim() ? 'Write something first.' : d.anonymous === null ? 'Choose your name or Anonymous.' : d.anonymous && !d.leaders.length ? 'Choose at least one leader who can know it\u2019s you.' : '';
      if (!error.textContent) error.textContent = await save('addFeedback', { ...d, leaders: d.anonymous ? d.leaders : [] }, button, 'Sending your feedback…', 'Feedback sent');
      if (error.textContent) return;
      feedbackDraft = null;
      go({ name: 'home' });
    };
    paint();
    return [backButton(), h('h1', {}, 'Give feedback'), h('form', { onsubmit: submit, novalidate: true },
      h('div', { class: 'field' }, h('p', { class: 'label' }, 'What is it about?'), choices('What is it about?', data.feedbackAbout.map((a) => [a, a]), d.about, (v) => { d.about = v; })),
      h('div', { class: 'field' }, h('label', { for: 'feedback-text' }, 'Your feedback'), text),
      h('div', { class: 'field' }, h('p', { class: 'label' }, 'Send as'), choices('Send as', [[false, data.leader], [true, 'Anonymous']], d.anonymous, (v) => { d.anonymous = v; paint(); }), nameNote),
      leaderField, error, button)];
  }
  // ── Memory verse ──
  const bibleLink = (v, label) => h('a', { class: 'link', href: v.link, target: '_blank', rel: 'noopener' }, label);
  /** Hides about a third more of the words at each level, spread out so the verse keeps its shape. */
  function verseWords(text) {
    let n = 0;
    return text.split(/(\s+)/).map((w) => {
      if (!/[\p{L}\p{N}]/u.test(w)) return w;
      const hidden = [1, 0, 2][n++ % 3] < hideLevel;
      return hidden ? h('span', { class: 'gap' }, h('span', { 'aria-hidden': 'true' }, w), h('span', { class: 'sr' }, 'blank')) : w;
    });
  }
  function verseCard() {
    if (data.verse === undefined) return [];
    const v = data.verse;
    const suggestButton = !data.saved && h('button', { class: 'small', type: 'button', onclick: () => { verseDraft = verseDraft || { ref: '', text: '', why: '', requestId: newId() }; go({ name: 'suggest' }); } }, 'Suggest a verse');
    if (!v) return [h('h2', {}, 'Memory verse'), h('div', { class: 'card' }, h('p', { class: 'muted' }, 'No verse planned for this week yet.'), h('div', { class: 'acts' }, suggestButton))].concat(verseIdeas());
    const words = h('p', { class: 'verse' });
    const LABELS = ['Hide some words', 'Hide more', 'Hide all', 'Show all'];
    const hide = v.text && h('button', { class: 'small', type: 'button', onclick: () => { hideLevel = (hideLevel + 1) % 4; paint(); } });
    const paint = () => { words.replaceChildren(...verseWords(v.text)); hide.textContent = LABELS[hideLevel]; };
    if (v.text) paint();
    return [h('h2', {}, v.week > data.today ? 'Memory verse for ' + niceDate(v.week) : 'This week\u2019s memory verse'), h('div', { class: 'card' },
      h('div', { class: 'post-top' }, h('strong', { class: 'grow' }, v.ref), v.theme && h('span', { class: 'pill st-teal' }, v.theme)),
      v.text && words,
      v.pickedBy && h('p', { class: 'muted' }, 'Picked by ' + v.pickedBy),
      h('p', { class: 'muted' }, bibleLink(v, 'Read it in ' + v.version)),
      v.context && h('p', { class: 'note' }, v.context),
      v.readings && h('p', { class: 'note' }, h('b', {}, 'Readings: '), v.readings),
      v.question && h('p', { class: 'note' }, h('b', {}, 'Think about: '), v.question),
      h('div', { class: 'acts' }, hide, suggestButton))].concat(verseIdeas());
  }
  /** Suggestions waiting for a leader. */
  function verseIdeas() {
    if (!data.verseIdeas || !data.verseIdeas.length) return [];
    const act = async (action, payload, button, label, done) => { const problem = await save(action, payload, button, label, done); if (problem) toast(problem); else go({ name: 'home' }); };
    return [h('h2', {}, 'Verse suggestions'), !data.nextPick && h('p', { class: 'muted' }, 'There is no open member pick week. Add one in the Memory Verses tab to use these.'),
      ...data.verseIdeas.map((s) => h('div', { class: 'card' },
        h('div', { class: 'post-top' }, h('strong', { class: 'grow' }, s.ref), h('span', { class: 'muted' }, s.name)),
        s.text && h('p', { class: 'note' }, s.text), s.why && h('p', { class: 'note muted' }, s.why),
        h('p', { class: 'muted' }, bibleLink(s, 'Check it on Bible Gateway')),
        h('div', { class: 'acts' },
          data.nextPick && h('button', { class: 'small', type: 'button', onclick: (e) => act('pickVerse', { id: s.id, week: data.nextPick }, e.currentTarget, 'Setting the verse…', 'Verse set') }, 'Use for ' + niceDate(data.nextPick)),
          h('button', { class: 'small', type: 'button', 'aria-label': 'Do not use ' + s.ref, onclick: (e) => act('passVerse', { id: s.id }, e.currentTarget, 'Removing the suggestion…', 'Removed') }, 'Don\u2019t use'))))];
  }
  function suggest() {
    const error = h('p', { class: 'error', role: 'alert' });
    const d = verseDraft;
    const field = (key, tag, label, attrs, hint) => h('div', { class: 'field' }, h('label', { for: 'v-' + key }, label),
      h(tag, Object.assign({ id: 'v-' + key, value: d[key], oninput: (e) => { d[key] = e.target.value; } }, attrs)), hint && h('p', { class: 'muted' }, hint));
    const button = h('button', { class: 'primary', type: 'submit' }, 'Send suggestion');
    const submit = async (e) => {
      e.preventDefault();
      error.textContent = d.ref.trim() ? '' : 'Add the verse reference, e.g. Psalm 23:1.';
      if (!error.textContent) error.textContent = await save('suggestVerse', d, button, 'Sending your suggestion…', 'Suggestion sent');
      if (error.textContent) return;
      verseDraft = null;
      go({ name: 'home' });
    };
    return [backButton(), h('h1', {}, 'Suggest a verse'), h('p', { class: 'muted' }, 'One verse a month is picked from the CG. Leaders will see your name, and it is shown with the verse if yours is picked.'),
      h('form', { onsubmit: submit, novalidate: true },
        field('ref', 'input', 'Which verse?', { type: 'text', maxlength: 60, placeholder: 'e.g. Psalm 23:1', autocomplete: 'off' }),
        field('why', 'textarea', 'Why this verse? (optional)', { maxlength: 300 }, 'If it is picked, everyone sees this too.'),
        field('text', 'textarea', 'Words of the verse (optional)', { maxlength: 800 }, 'NLT if you can, so everyone memorises the same words.'),
        error, button)];
  }
  /** Only for accounts linked to a member. */
  function goalCard() {
    if (typeof data.myGoal !== 'string') return [];
    return [h('h2', {}, 'My ' + data.goalYear + ' goal'), h('div', { class: 'list' }, h('div', { class: 'row' }, icon('flag'),
      h('div', { class: 'grow' }, h('div', { class: 'note' }, data.myGoal || 'What are you hoping for in ' + data.goalYear + '?'), h('span', { class: 'sub' }, 'Only you and the leaders can see this')),
      h('button', { class: 'small', type: 'button', 'aria-label': (data.myGoal ? 'Edit' : 'Add') + ' my goal', onclick: () => go({ name: 'goal', text: data.myGoal }) }, data.myGoal ? 'Edit' : 'Add')))];
  }
  /** What a member has sent the leaders, newest first. */
  function sentUpdates() {
    if (!data.sent || !data.sent.length) return [];
    const shown = view.allSent ? data.sent : data.sent.slice(0, 3);
    const about = (u) => (u.id === data.me ? 'Myself' : u.name || (data.names.find((p) => p.id === u.id) || { name: 'Someone no longer listed' }).name);
    return [h('h2', {}, 'Updates you\u2019ve sent'),
      list(shown.map((u) => h('div', { class: 'row start' }, icon(TYPE_ICON[u.type] || 'message'), h('div', { class: 'grow' }, h('div', {}, about(u)),
        h('div', { class: 'note' }, u.text), h('span', { class: 'sub' }, (u.type === 'Prayer request' ? 'Prayer' : 'News') + ' · ' + niceDate(u.date)))))),
      h('p', { class: 'muted after' }, 'Only you and the leaders can see these.'),
      data.sent.length > shown.length && h('p', {}, h('button', { class: 'small', type: 'button', onclick: () => { view.allSent = true; render(); } }, 'Show all ' + data.sent.length))];
  }
  function mineCard() {
    if (!data.myDetails) return [];
    const filled = Object.values(data.myDetails).filter(Boolean).length;
    return [h('h2', {}, 'My profile'), h('div', { class: 'list' }, h('div', { class: 'row' }, icon('edit'),
      h('div', { class: 'grow' }, h('div', { class: 'note' }, 'Work schedule, food, allergies, likes and more'), h('span', { class: 'sub' }, filled + ' of ' + Object.keys(data.myFields).length + ' filled in · only you and the leaders can see this')),
      h('button', { class: 'small', type: 'button', 'aria-label': 'Update my profile', onclick: () => go({ name: 'mine' }) }, 'Update')))];
  }
  function goal() {
    const error = h('p', { class: 'error', role: 'alert' });
    const text = h('textarea', { id: 'goal', maxlength: 300, placeholder: 'e.g. Read the Bible consistently', value: view.text, oninput: (e) => { view.text = e.target.value; } });
    const button = h('button', { class: 'primary', type: 'submit' }, 'Save goal');
    const submit = async (e) => {
      e.preventDefault();
      if (view.text.trim() !== data.myGoal) {
        error.textContent = '';
        error.textContent = await save('saveGoal', { year: data.goalYear, from: data.myGoal, text: view.text }, button, 'Saving your goal…', 'Goal saved');
        if (error.textContent) return;
      }
      go({ name: 'home' });
    };
    return [backButton(), h('h1', {}, 'My ' + data.goalYear + ' goal'), h('form', { onsubmit: submit, novalidate: true },
      h('div', { class: 'field' }, h('label', { for: 'goal' }, 'One goal for the year'), text, h('p', { class: 'muted after' }, 'Only you and the leaders can see this. You can change it any time, or clear it to remove it.')), error, button)];
  }
  function postSection(type, title, empty) {
    const all = data.posts.filter((p) => p.type === type && p.status === 'Open');
    const shown = homeShow === 'all' ? all.slice(0, 3) : all;
    return [h('h2', {}, title), all.length ? h('div', {}, shown.map(postCard)) : h('div', { class: 'empty' }, empty),
      all.length > shown.length && h('p', { class: 'after' }, h('button', { class: 'small', type: 'button', onclick: () => { postShow = type; go({ name: 'posts' }); } }, 'See all ' + all.length))];
  }
  function birthdays() {
    const near = (list_) => list_.map((x) => Object.assign(x, { b: nextBirthday(x.p) })).filter((x) => x.b && daysFrom(x.b.date) <= 14).sort((a, b) => a.b.date.localeCompare(b.b.date));
    const when = (b) => h('span', { class: 'when' }, daysFrom(b.date) < 2 ? relative(b.date) : 'In ' + daysFrom(b.date) + ' days');
    const rows = isLeader()
      ? near(data.people.filter(isCurrent).map((p) => ({ p }))).map(({ p, b }) => personRow(p, [b.turning && 'Turns ' + b.turning, p.details['Birthday Cake']].filter(Boolean).join(' · '), '', when(b)))
      : near(data.birthdays.map((p) => ({ p }))).map(({ p, b }) => h('div', { class: 'row' }, avatar(p), h('span', { class: 'grow' }, p.name, h('span', { class: 'sub' }, p.birthday.day + ' ' + MONTHS[p.birthday.month - 1])), when(b)));
    return [h('h2', {}, 'Birthdays'), list(rows, 'None in the next 14 days.')];
  }
  /** Check-ins and follow-ups, for leaders. */
  function pastoral(show) {
    const off = (p) => p.details['Work Schedule / Off Days'];
    const byDue = (state) => data.people.filter((p) => p.state === state).sort((a, b) => a.due.localeCompare(b.due) || a.name.localeCompare(b.name));
    const overdue = byDue('Overdue');
    const week = byDue('Due this week');
    const never = byDue('No check-in yet');
    const due = overdue.concat(week);
    const shown = view.all ? due : due.slice(0, 6);
    const follow = data.updates.filter((u) => u.followUp && u.followUpStatus !== 'Done' && (person(u.id) || u.name)).sort((a, b) => a.followUp.localeCompare(b.followUp));
    const dueText = (p) => {
      const n = p.due ? -daysFrom(p.due) : 0;
      return [n > 0 ? n + (n === 1 ? ' day' : ' days') + ' overdue' : p.due ? 'Due ' + soon(p.due) : p.state, off(p)].filter(Boolean).join(' · ');
    };
    const stat = (n, label, tone) => h('div', { class: 'stat' }, h('b', { class: n ? tone : '' }, n), h('span', {}, label));
    return [
      homeShow === 'all' && h('div', { class: 'stats' }, stat(overdue.length, 'Overdue', 'red'), stat(week.length, 'This week', 'amber'), stat(follow.length, follow.length === 1 ? 'Follow-up' : 'Follow-ups', '')),
    ].concat(!show('checkins') ? [] : [
      h('h2', {}, 'Check in with'),
      list(shown.map((p) => checkInRow(p, dueText(p), p.state === 'Overdue' ? 'red' : '')), 'No check-ins due this week.'),
      due.length > shown.length && h('p', { class: 'after' }, h('button', { class: 'small', type: 'button', onclick: () => { view.all = true; render(); } }, 'Show all ' + due.length)),
      never.length > 0 && h('details', { class: 'fold', open: !!view.never, ontoggle: (e) => { view.never = e.currentTarget.open; } },
        h('summary', {}, icon('userplus'), h('span', { class: 'grow' }, never.length + ' without a first check-in')),
        never.map((p) => checkInRow(p, [statusName(p.details.Status), off(p)].filter(Boolean).join(' · ')))),
    ], !show('followups') || (homeShow === 'all' && !follow.length) ? [] : [
      h('h2', {}, 'Follow-ups'),
      list(follow.map((u) => {
        const p = person(u.id);
        const late = daysFrom(u.followUp) < 0;
        const detail = relative(u.followUp) + (late ? ' (late)' : '') + (BY_MEMBER.test(u.by) ? ' · from ' + u.by.replace(BY_MEMBER, '') : '') + ' · ' + u.text;
        return h('div', { class: 'split' }, p ? personRow(p, detail, late ? 'red' : '') : otherRow(u.name, detail, late ? 'red' : ''),
          h('button', { class: 'small', type: 'button', 'aria-label': 'Mark follow-up with ' + (p ? p.name : u.name) + ' as done', onclick: (e) => finish(u, e.currentTarget) }, 'Done'));
      }), 'No open follow-ups.'),
    ]);
  }

  // ── Bills ──
  const SERVICE = 10;
  const GST = 9;
  const money = (cents) => '$' + (cents / 100).toFixed(2);
  /** Typed dollars as cents, or 0 if it is not an amount. */
  const cents = (s) => (/^\d{1,5}(\.\d{1,2})?$/.test(s.trim()) ? Math.round(Number(s) * 100) : 0);
  /** Service charge first, then GST on both. The script works it out the same way. */
  function charged(food, service, gst) {
    const s = Math.round(food * service / 100);
    const g = Math.round((food + s) * gst / 100);
    return { food, service: s, gst: g, total: food + s + g };
  }
  /** Splits a final amount back into food, service charge and GST. */
  function unpack(total, service, gst) {
    const food = Math.round(total / (1 + service / 100) / (1 + gst / 100));
    const s = Math.round(food * service / 100);
    return { food, service: s, gst: total - food - s, total };
  }
  const sums = (x, service, gst, last) => h('dl', { class: 'sums' }, [['Food and drinks', x.food], service && ['Service charge, ' + service + '%', x.service], gst && ['GST, ' + gst + '%', x.gst], [last, x.total]]
    .filter(Boolean).map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, money(v)))));
  const myShare = (b) => b.shares.find((s) => s.me);
  const waiting = (b) => b.shares.filter((s) => s.status === 'To pay' || s.status === 'Needs order');
  const iOwe = (b) => { const s = myShare(b); return s && waiting(b).includes(s) ? s : null; };
  /** What nobody has claimed yet. A cent or so each is only rounding, which the payer covers. */
  function unclaimed(b) {
    const left = b.total - b.shares.reduce((n, s) => n + s.amount, 0);
    return Math.abs(left) <= b.shares.length ? 0 : left;
  }
  const openBill = (b) => go({ name: 'bill', id: b.id, from: view.name === 'bills' ? 'bills' : 'home' });
  const openOrder = (b, s) => { orderDraft = null; go({ name: 'order', id: b.id, share: s.id, from: view.name === 'bill' ? view.from : 'home' }); };
  async function pay(s, on, button, next) {
    const problem = await save('payBill', { id: s.id, on }, button, 'Saving…', on ? 'Marked as paid' : 'Payment undone');
    if (problem) toast(problem); else go(next);
  }
  /** Unpaid bills, always first on Home whatever is being shown. */
  function billsDue() {
    const due = (data.bills || []).filter(iOwe);
    if (!due.length) return [];
    return [h('h2', {}, 'For you to pay'), h('div', { class: 'list due' }, due.map((b) => {
      const s = iOwe(b);
      const ready = s.status === 'To pay';
      return h('div', { class: 'split' }, h('button', { class: 'row', type: 'button', onclick: () => openBill(b) }, icon('receipt'), h('span', { class: 'grow' }, b.place,
        h('span', { class: 'sub' }, (ready ? money(s.amount) + ' to ' : 'Paid by ') + b.payer + ' · ' + nearby(b.date)))),
        h('button', { class: 'small', type: 'button', 'aria-label': (ready ? 'I\u2019ve paid for ' : 'Add my order for ') + b.place, onclick: (e) => (ready ? pay(s, true, e.currentTarget, { name: 'home' }) : openOrder(b, s)) }, ready ? 'I\u2019ve paid' : 'Add order'));
    }))];
  }
  function billRow(b) {
    const s = myShare(b);
    const n = waiting(b).length;
    const detail = b.settled ? 'All paid' : iOwe(b) ? (s.status === 'To pay' ? 'You owe ' + money(s.amount) : 'Add your order') : b.manage ? 'Waiting for ' + plural(n, 'person', 'people') : 'You\u2019ve paid';
    return h('button', { class: 'row', type: 'button', onclick: () => openBill(b) }, icon('receipt'), h('span', { class: 'grow' }, b.place, h('span', { class: 'sub' }, niceDate(b.date) + ' · ' + detail)), h('span', { class: 'when' }, money(b.total)));
  }
  const billCredit = () => data.billIdeaBy && h('p', { class: 'credit' }, 'Bills idea by ' + data.billIdeaBy);
  const splitButton = () => h('button', { class: 'small', type: 'button', onclick: () => {
    billDraft = billDraft || { requestId: newId(), place: '', date: data.today, total: '', before: false, service: true, gst: true, equal: true, payer: data.billMe, ids: [data.billMe], others: [], find: '', receipt: '' };
    go({ name: 'newBill', from: view.name === 'bills' ? 'bills' : 'home' });
  } }, 'Split a bill');
  function billsCard() {
    if (!data.bills) return [];
    if (!data.billMe) return [h('h2', {}, 'Bills'), h('div', { class: 'empty' }, isLeader() ? 'To split bills, choose your own name under Member in the Bot Access tab.' : 'To split bills, ask a leader to link your name first.'), billCredit()];
    const open = data.bills.filter((b) => !b.settled && !iOwe(b));
    return [h('h2', {}, 'Bills'), h('div', { class: 'list' }, h('div', { class: 'row' }, icon('receipt'), h('div', { class: 'grow' }, 'Ate together?', h('span', { class: 'sub' }, 'Work out who pays what')), splitButton()), open.map(billRow)),
      data.bills.length > 0 && h('p', { class: 'after' }, h('button', { class: 'small', type: 'button', onclick: () => go({ name: 'bills', from: 'home' }) }, 'See all bills')), billCredit()];
  }
  function bills() {
    const open = data.bills.filter((b) => !b.settled);
    const done = data.bills.filter((b) => b.settled);
    return [backButton(), h('div', { class: 'person' }, h('h1', { class: 'grow' }, 'Bills'), splitButton()),
      list(open.map(billRow), 'No open bills.'), done.length > 0 && h('h2', {}, 'All paid'), done.length > 0 && list(done.map(billRow))];
  }
  function bill() {
    const b = data.bills.find((x) => x.id === view.id);
    if (!b) return [backButton(), h('div', { class: 'empty' }, 'This bill is no longer available.')];
    const here = { ...view };
    const mine = iOwe(b);
    const left = b.equal ? 0 : unclaimed(b);
    const row = (s) => {
      const payer = s.status === 'Paid the bill';
      const detail = [payer ? 'Paid the bill' : s.status === 'Needs order' ? 'No order yet' : s.status, !payer && !s.inApp && b.manage && 'not in the app'].filter(Boolean).join(' · ');
      const canOrder = !b.equal && s.status !== 'Paid' && (b.manage || s.me) && !(s.me && s.status === 'Needs order');
      const canPay = s.status === 'To pay' && b.manage && !s.me; // your own button is at the top
      const canUndo = s.status === 'Paid' && (b.manage || s.me);
      return h('div', { class: 'row start' }, avatar(s), h('div', { class: 'grow' }, h('div', { class: 'between' }, h('b', {}, s.name + (s.me ? ' (you)' : '')), h('span', {}, s.amount ? money(s.amount) : '')),
        h('span', { class: 'sub' + (s.status === 'Paid' ? ' green' : '') }, detail),
        s.items.length > 0 && h('div', { class: 'muted note' }, s.items.map((i) => i.name + ' ' + money(i.cents)).join('\n')),
        (canOrder || canPay || canUndo) && h('div', { class: 'acts' },
          canOrder && h('button', { class: 'small', type: 'button', 'aria-label': (s.items.length ? 'Edit' : 'Add') + ' order for ' + s.name, onclick: () => openOrder(b, s) }, s.items.length ? 'Edit order' : 'Add order'),
          canPay && h('button', { class: 'small', type: 'button', 'aria-label': 'Mark ' + s.name + ' as paid', onclick: (e) => pay(s, true, e.currentTarget, here) }, 'Mark as paid'),
          canUndo && h('button', { class: 'small', type: 'button', 'aria-label': 'Undo payment by ' + s.name, onclick: (e) => pay(s, false, e.currentTarget, here) }, 'Undo payment'))));
    };
    let sure = false;
    const cancel = h('button', { class: 'small', type: 'button', onclick: async () => {
      if (!sure) { sure = true; cancel.textContent = 'Tap again to cancel this bill for everyone'; cancel.classList.add('red'); return; }
      const problem = await save('cancelBill', { id: b.id }, cancel, 'Cancelling the bill…', 'Bill cancelled');
      if (problem) toast(problem); else go({ name: here.from });
    } }, 'Cancel bill');
    const amount = mine && mine.status === 'To pay' ? mine.amount : 0;
    return [backButton(), h('h1', { class: 'tight' }, b.place), h('p', { class: 'muted' }, niceDate(b.date) + ' · Paid by ' + b.payer + ' · ' + (b.equal ? 'Split equally' : 'Pay for your own')),
      mine && h('div', { class: 'card' }, h('p', { class: 'label' }, amount ? 'You owe ' + b.payer : 'Add what you ordered'), amount > 0 && h('p', { class: 'big' }, money(amount)),
        amount > 0 && (b.service || b.gst) ? sums(b.equal ? unpack(amount, b.service, b.gst) : charged(mine.items.reduce((n, i) => n + i.cents, 0), b.service, b.gst), b.service, b.gst, 'Your total') : null,
        h('p', { class: 'muted' }, amount ? 'Send it to ' + b.payer + ' yourself, such as by PayNow, then tap I\u2019ve paid. The app does not move any money.' : 'The app adds the charges and shows your total.'),
        h('button', { class: 'primary', type: 'button', onclick: (e) => (amount ? pay(mine, true, e.currentTarget, here) : openOrder(b, mine)) }, amount ? 'I\u2019ve paid' : 'Add my order')),
      h('h2', {}, 'Whole bill'), h('div', { class: 'card' }, b.service || b.gst ? sums(unpack(b.total, b.service, b.gst), b.service, b.gst, 'Total') : h('div', { class: 'between' }, 'Total', h('b', {}, money(b.total))),
        left > 0 && h('p', { class: 'amber' }, money(left) + ' has not been claimed yet.'), left < 0 && h('p', { class: 'red' }, 'The orders add up to ' + money(-left) + ' more than the bill. Please check them.'),
        h('p', { class: 'muted' }, (b.receipt ? 'The receipt is in the Finances! topic. ' : '') + (b.equal ? b.payer + ' covers any leftover cents.' : ''))),
      h('h2', {}, 'Who ate'), h('div', { class: 'list' }, b.shares.map(row)),
      b.manage && h('p', { class: 'after' }, cancel)];
  }
  function order() {
    const b = data.bills.find((x) => x.id === view.id);
    const s = b && b.shares.find((x) => x.id === view.share);
    if (!s) return [backButton(), h('div', { class: 'empty' }, 'This bill is no longer available.')];
    const d = orderDraft = orderDraft || { rows: s.items.length ? s.items.map((i) => ({ name: i.name, price: (i.cents / 100).toFixed(2) })) : [{ name: '', price: '' }] };
    const error = h('p', { class: 'error', role: 'alert' });
    const result = h('div', { class: 'card' });
    const rows = h('div', {});
    const used = () => d.rows.filter((r) => r.name.trim() || r.price.trim());
    const paint = () => result.replaceChildren(sums(charged(used().reduce((n, r) => n + cents(r.price), 0), b.service, b.gst), b.service, b.gst, 'To pay'));
    const draw = () => {
      rows.replaceChildren(...d.rows.map((r, i) => h('div', { class: 'item' },
        h('input', { type: 'text', maxlength: 60, autocomplete: 'off', placeholder: 'Item', 'aria-label': 'Item ' + (i + 1), value: r.name, oninput: (e) => { r.name = e.target.value; } }),
        h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', placeholder: '0.00', 'aria-label': 'Price of item ' + (i + 1), value: r.price, oninput: (e) => { r.price = e.target.value; paint(); } }),
        h('button', { class: 'small', type: 'button', 'aria-label': 'Remove item ' + (i + 1), disabled: d.rows.length === 1, onclick: () => { d.rows.splice(i, 1); draw(); } }, '✕'))));
      paint();
    };
    const button = h('button', { class: 'primary', type: 'submit' }, 'Save order');
    const submit = async (e) => {
      e.preventDefault();
      const items = used().map((r) => ({ name: r.name, cents: cents(r.price) }));
      error.textContent = !items.length ? 'Add at least one item.' : items.some((i) => !i.cents) ? 'Check the prices. Use numbers, such as 12.50.' : '';
      if (!error.textContent) error.textContent = await save('saveOrder', { id: s.id, items }, button, 'Saving the order…', 'Order saved');
      if (error.textContent) return;
      orderDraft = null;
      go({ name: 'bill', id: b.id, from: view.from });
    };
    draw();
    return [backButton(), h('h1', { class: 'tight' }, s.me ? 'Your order' : 'Order for ' + s.name), h('p', { class: 'muted' }, b.place + '. Use the menu prices' + (b.service || b.gst ? ', before service charge and GST' : '') + '. For a shared dish, enter only this person\u2019s part.'),
      h('form', { onsubmit: submit, novalidate: true }, rows,
        h('p', {}, h('button', { class: 'small', type: 'button', onclick: () => { if (d.rows.length >= 20) return; d.rows.push({ name: '', price: '' }); draw(); rows.lastChild.firstChild.focus(); } }, 'Add another item')),
        result, error, button)];
  }
  /** Shrinks a photo so it sends quickly, and turns it into a JPEG. */
  async function shrink(file) {
    const photo = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(photo.width, photo.height));
    const canvas = h('canvas', { class: 'receipt', role: 'img', 'aria-label': 'Receipt photo' });
    canvas.width = Math.round(photo.width * scale);
    canvas.height = Math.round(photo.height * scale);
    const pen = canvas.getContext('2d');
    pen.fillStyle = '#fff'; // see-through parts would turn black
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.drawImage(photo, 0, 0, canvas.width, canvas.height);
    const code = canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
    if (!code || code.length > 2900000) throw new Error('too big');
    return { canvas, code };
  }
  function newBill() {
    const d = billDraft;
    const names = (data.names || data.people).slice().sort((a, b) => a.name.localeCompare(b.name));
    const nameOf = (id) => (names.find((p) => p.id === id) || { name: 'You' }).name;
    d.ids = d.ids.filter((id) => names.some((p) => p.id === id));
    const error = h('p', { class: 'error', role: 'alert' });
    const field = (label, id, input, note) => h('div', { class: 'field' }, h('label', { for: id }, label), input, note);
    const place = h('input', { id: 'place', type: 'text', maxlength: 60, autocomplete: 'off', placeholder: 'Such as Hai Di Lao', value: d.place, oninput: (e) => { d.place = e.target.value; } });
    const date = h('input', { id: 'bill-date', type: 'date', max: data.today, value: d.date, onchange: (e) => { d.date = e.target.value; } });
    const total = h('input', { id: 'total', type: 'text', inputmode: 'decimal', autocomplete: 'off', placeholder: '0.00', value: d.total, oninput: (e) => { d.total = e.target.value; paint(); } });
    const fullTotal = () => (d.before ? charged(cents(d.total), d.service ? SERVICE : 0, d.gst ? GST : 0).total : cents(d.total));
    const totalLabel = h('label', { for: 'total' });
    const totalNote = h('p', { class: 'muted after' });
    const chargesLabel = h('p', { class: 'label' });
    const chargesNote = h('p', { class: 'muted' });
    const payer = h('select', { id: 'payer', onchange: (e) => { d.payer = e.target.value; paint(); } });
    const drawPayer = () => {
      payer.replaceChildren(...names.filter((p) => !quiet(p) || p.id === data.billMe || p.id === d.payer || d.ids.includes(p.id)).map((p) => h('option', { value: p.id }, p.name + (p.id === data.billMe ? ' (you)' : ''))));
      payer.value = d.payer;
    };
    const toggle = (key, text) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(d[key]), onclick: (e) => { d[key] = !d[key]; e.currentTarget.setAttribute('aria-pressed', String(d[key])); paint(); } }, text);
    // Who ate
    const picked = h('p', { class: 'muted', role: 'status' });
    const people = h('div', { class: 'chips pick', role: 'group', 'aria-label': 'Who ate?' });
    const drawPeople = () => {
      const q = d.find.trim().toLowerCase();
      const chips = names.filter((p) => (q ? p.name.toLowerCase().includes(q) : !quiet(p) || p.id === data.billMe || d.ids.includes(p.id))).map((p) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(d.ids.includes(p.id)), onclick: (e) => {
        d.ids = d.ids.includes(p.id) ? d.ids.filter((x) => x !== p.id) : d.ids.concat(p.id);
        e.currentTarget.setAttribute('aria-pressed', String(d.ids.includes(p.id)));
        drawPayer(); paint();
      } }, p.name + (p.id === data.billMe ? ' (you)' : '')));
      people.replaceChildren(...(chips.length ? chips : [h('span', { class: 'muted' }, 'Nobody by that name.')]));
    };
    const guests = h('div', { class: 'chips' });
    const drawGuests = () => {
      guests.hidden = !d.others.length;
      guests.replaceChildren(...d.others.map((n) => h('button', { class: 'chip', type: 'button', 'aria-pressed': 'true', 'aria-label': 'Remove ' + n, onclick: () => { d.others = d.others.filter((x) => x !== n); drawGuests(); paint(); guest.focus(); } }, n + ' ✕')));
    };
    const guest = h('input', { id: 'guest', type: 'text', maxlength: 60, autocomplete: 'off', onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); addGuest(); } } });
    const addGuest = () => {
      const n = guest.value.trim().replace(/\s+/g, ' ');
      const same = names.find((p) => p.name.toLowerCase() === n.toLowerCase());
      if (same && !d.ids.includes(same.id)) d.ids.push(same.id);
      else if (!same && n && !d.others.some((x) => x.toLowerCase() === n.toLowerCase())) d.others.push(n);
      guest.value = '';
      drawPeople(); drawPayer(); drawGuests(); paint();
    };
    // Receipt
    const preview = h('div', {});
    const photo = h('input', { id: 'receipt', type: 'file', accept: 'image/*', onchange: async () => {
      const file = photo.files[0];
      d.receipt = '';
      preview.replaceChildren();
      if (!file) return;
      preview.replaceChildren(h('p', { class: 'muted' }, 'Getting the photo ready…'));
      button.disabled = true;
      try {
        const small = await shrink(file);
        d.receipt = small.code;
        preview.replaceChildren(small.canvas);
      } catch (e) {
        photo.value = '';
        preview.replaceChildren(h('p', { class: 'red' }, 'That photo could not be used. Try a screenshot of it.'));
      }
      button.disabled = false;
    } });
    if (d.receipt) preview.append(h('p', { class: 'muted' }, 'Your photo is still attached. Choose another to replace it.'));
    const result = h('div', { class: 'card', role: 'status' });
    const paint = () => {
      const count = d.ids.length + d.others.length;
      const t = fullTotal();
      totalLabel.textContent = d.before ? 'Amount before charges' : 'Final total on the receipt';
      totalNote.textContent = d.before ? 'The subtotal for food and drinks. The app adds the charges below.' : 'The full amount paid, with all charges.';
      chargesLabel.textContent = d.before ? 'Charges to add' : 'Charges in the total';
      chargesNote.textContent = d.before ? 'Turn off any that were not charged.' : 'Turn off any that are not on the receipt.';
      picked.textContent = count ? plural(count, 'person', 'people') + ': ' + d.ids.map(nameOf).concat(d.others).join(', ') : 'Nobody chosen yet.';
      result.hidden = !t || !count;
      const service = d.service ? SERVICE : 0;
      const gst = d.gst ? GST : 0;
      const each = Math.floor(t / (count || 1));
      result.replaceChildren(...(d.before ? [h('p', { class: 'label' }, 'Whole bill'), sums(charged(cents(d.total), service, gst), service, gst, 'Total'), h('p', { class: 'muted' }, 'Check this against the receipt. It can differ by a cent or two.')] : []).concat(d.equal ? [h('p', { class: 'label' }, 'Each person pays'), h('p', { class: 'big' }, money(each)), service || gst ? sums(unpack(each, service, gst), service, gst, 'Each') : '',
        t - each * count ? h('p', { class: 'muted' }, nameOf(d.payer) + ' covers the leftover ' + plural(t - each * count, 'cent', 'cents') + '.') : '']
        : [h('p', { class: 'label' }, 'Everyone adds their own order'), !d.before && (service || gst) ? sums(unpack(t, service, gst), service, gst, 'Total') : '', h('p', { class: 'muted' }, 'The app adds the charges to each order. You can add orders for people who are not in the app.')]).filter(Boolean));
    };
    const button = h('button', { class: 'primary', type: 'submit' }, data.billGroup ? 'Save and send to Finances!' : 'Save bill');
    const submit = async (e) => {
      e.preventDefault();
      if (guest.value.trim()) addGuest();
      error.textContent = !d.place.trim() ? 'Type where you ate.' : !d.date || d.date > data.today ? 'Choose a date that is not in the future.' : !cents(d.total) ? 'Type the ' + (d.before ? 'amount' : 'total') + ', such as 71.95.' :
        fullTotal() > 1000000 ? 'The total can be up to $10,000.' : !d.ids.some((id) => id !== d.payer) && !d.others.length ? 'Choose someone besides the person who paid.' : d.ids.length + d.others.length > 30 ? 'Choose up to 30 people.' : '';
      if (error.textContent) return;
      const before = new Set(data.bills.map((b) => b.id));
      error.textContent = await save('addBill', { requestId: d.requestId, place: d.place, date: d.date, total: fullTotal(), service: d.service, gst: d.gst, equal: d.equal, payer: d.payer,
        people: d.ids.map((id) => ({ id })).concat(d.others.map((other) => ({ other }))), receipt: data.billGroup ? d.receipt : '' }, button, data.billGroup ? 'Saving and sending the bill…' : 'Saving the bill…', 'Bill saved');
      if (error.textContent) return;
      billDraft = null;
      const made = data.bills.find((b) => !before.has(b.id));
      go(made ? { name: 'bill', id: made.id, from: 'home' } : { name: 'home' });
    };
    drawPeople(); drawPayer(); drawGuests(); paint();
    return [backButton(), h('h1', {}, 'Split a bill'), h('form', { onsubmit: submit, novalidate: true },
      field('Where did you eat?', 'place', place), field('Date', 'bill-date', date), 
      h('div', { class: 'field' }, h('p', { class: 'label' }, 'Which amount are you typing?'), choices('Which amount are you typing?', [[false, 'Final total'], [true, 'Before charges']], d.before, (v) => { d.before = v; paint(); })),
      h('div', { class: 'field' }, totalLabel, total, totalNote),
      h('div', { class: 'field' }, chargesLabel, h('div', { class: 'chips', role: 'group', 'aria-label': 'Charges' }, toggle('service', 'Service charge ' + SERVICE + '%'), toggle('gst', 'GST ' + GST + '%')), chargesNote),
      field('Who paid the bill?', 'payer', payer),
      h('div', { class: 'field' }, h('p', { class: 'label' }, 'Who ate?'), h('div', { class: 'search' }, icon('search'), h('input', { type: 'search', 'aria-label': 'Search names', placeholder: 'Search names', value: d.find, oninput: (e) => { d.find = e.target.value; drawPeople(); } })), people, picked, names.some(quiet) && h('p', { class: 'muted after' }, 'Can\u2019t see someone? Search for their name.')),
      h('div', { class: 'field' }, h('label', { for: 'guest' }, 'Someone not in the list'), h('div', { class: 'item two' }, guest, h('button', { class: 'small', type: 'button', onclick: addGuest }, 'Add')), h('p', { class: 'muted after' }, 'Their name stays on this bill only.'), guests),
      h('div', { class: 'field' }, h('p', { class: 'label' }, 'How are you splitting it?'), choices('How are you splitting it?', [[true, 'Equally'], [false, 'By what each ate']], d.equal, (v) => { d.equal = v; paint(); })),
      data.billGroup && h('div', { class: 'field' }, h('label', { for: 'receipt' }, 'Receipt photo (optional)'), photo, h('p', { class: 'muted after' }, 'Cover any card number first. The photo goes to the Finances! topic and is not kept in the sheet.'), preview),
      result, data.billGroup && h('p', { class: 'muted' }, 'Everyone in the Finances! topic will see the names and amounts.'), error, button), billCredit()];
  }
  // ── Prayer requests and questions ──
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
  function prayButton(p) {
    const label = () => '🙏 ' + (p.iPrayed ? 'Prayed' : 'Pray') + (p.prayed ? ' · ' + p.prayed : '');
    const paint = () => { button.textContent = label(); button.setAttribute('aria-pressed', String(p.iPrayed)); };
    const flip = () => { p.iPrayed = !p.iPrayed; p.prayed += p.iPrayed ? 1 : -1; paint(); };
    // Shows the tap straight away and saves behind it, so there is no waiting screen
    const button = h('button', { class: 'small pray', type: 'button', onclick: async () => {
      button.disabled = true;
      flip();
      const r = await api('pray', { id: p.id, on: p.iPrayed });
      button.disabled = false;
      if (!r.ok) { flip(); toast(r.message || 'Could not save that. Please try again.'); }
    } });
    paint();
    return button;
  }
  const postBody = (p) => [
    h('div', { class: 'post-top' }, h('span', { class: 'grow' }, h('b', {}, p.name), ' ', h('span', { class: 'when' }, ago(p.date))),
      p.leadersOnly && h('span', { class: 'pill st-indigo' }, 'Leaders only'), p.status === 'Answered' && h('span', { class: 'pill st-teal' }, 'Answered'), p.status === 'Hidden' && h('span', { class: 'pill st-grey' }, 'Hidden by a leader')),
    h('div', { class: 'note' }, p.text)];
  function postCard(p) {
    const open = () => go({ name: 'post', id: p.id, from: view.name });
    const n = p.replies.length;
    return h('article', { class: 'card' }, postBody(p), h('div', { class: 'acts' }, p.type === 'Prayer request' && p.status !== 'Hidden' && prayButton(p),
      h('button', { class: 'small', type: 'button', 'aria-label': (n ? plural(n, 'reply', 'replies') : 'Open') + ' for the post by ' + p.name, onclick: open }, n ? plural(n, 'reply', 'replies') : p.type === 'Question' && p.status === 'Open' ? 'Reply' : 'Open')));
  }
  function posts() {
    const pick = { 'Prayer request': (p) => p.type === 'Prayer request' && p.status === 'Open', 'Question': (p) => p.type === 'Question' && p.status === 'Open', mine: (p) => p.mine, answered: (p) => p.status === 'Answered' };
    const empty = { 'Prayer request': 'No prayer requests right now.', 'Question': 'No open questions.', mine: 'You have not posted anything yet.', answered: 'Nothing marked as answered yet.' };
    const results = h('div', {});
    const draw = () => {
      const found = data.posts.filter(pick[postShow]);
      results.replaceChildren(...(found.length ? found.map(postCard) : [h('div', { class: 'empty' }, empty[postShow])]));
    };
    draw();
    return [
      h('div', { class: 'person' }, h('h1', { class: 'grow' }, 'Prayer & Q&A'), h('button', { class: 'iconic', type: 'button', 'aria-label': 'Refresh', onclick: load }, icon('refresh'))),
      choices('Show', [['Prayer request', 'Prayer'], ['Question', 'Questions'], ['mine', 'Mine'], ['answered', 'Answered']], postShow, (v) => { postShow = v; draw(); }, 'four'),
      results,
      h('div', { class: 'stick' }, h('button', { class: 'primary', type: 'button', onclick: () => { startPost(); go({ name: 'newPost', from: 'posts' }); } }, 'New post')),
    ];
  }
  const newId = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random());
  function startPost() {
    if (postDraft && postDraft.text) return; // keep an unfinished post
    postDraft = { requestId: newId(), type: postShow === 'Question' ? 'Question' : 'Prayer request', text: '', anonymous: false, leadersOnly: false, send: false };
  }
  function newPost() {
    const d = postDraft;
    const error = h('p', { class: 'error', role: 'alert' });
    const hint = () => (d.type === 'Question' ? 'What would you like to ask?' : 'What can we pray for?');
    const nameNote = h('p', { class: 'muted' });
    const seeNote = h('p', { class: 'muted' });
    const sendField = h('div', { class: 'field' }, h('p', { class: 'label' }, 'Also send to the CG group?'),
      choices('Also send to the CG group?', [[false, 'No'], [true, 'Yes']], d.send, (v) => { d.send = v; }), h('p', { class: 'muted' }, 'It goes to the Prayer topic. The bot may not be able to delete it after 2 days.'));
    const paint = () => {
      text.placeholder = hint();
      nameNote.textContent = d.anonymous ? 'Your name is not saved or shown, even to leaders. In a small group, people may still guess from what you write.' : 'People who can see this post will see your name.';
      seeNote.textContent = d.leadersOnly ? 'Only the leaders and you can see this.' : 'Everyone using the E3 app can see this.';
      sendField.hidden = !data.canSend || d.leadersOnly || d.type !== 'Prayer request';
    };
    const text = h('textarea', { id: 'post-text', maxlength: 1000, value: d.text, oninput: (e) => { d.text = e.target.value; } });
    const button = h('button', { class: 'primary', type: 'submit' }, 'Post');
    const submit = async (e) => {
      e.preventDefault();
      error.textContent = d.text.trim() ? '' : 'Write something first.';
      if (error.textContent) { text.focus(); return; }
      error.textContent = await save('addPost', { requestId: d.requestId, type: d.type, text: d.text, anonymous: d.anonymous, leadersOnly: d.leadersOnly, send: d.send && !sendField.hidden }, button, 'Posting…', 'Posted');
      if (error.textContent) return;
      postDraft = null;
      postShow = d.type;
      go({ name: 'posts' });
    };
    paint();
    return [backButton(), h('h1', {}, 'New post'), h('form', { onsubmit: submit, novalidate: true },
      h('div', { class: 'field' }, choices('Type', [['Prayer request', 'Prayer request'], ['Question', 'Question']], d.type, (v) => { d.type = v; paint(); })),
      h('div', { class: 'field' }, h('label', { for: 'post-text' }, 'Your post'), text),
      h('div', { class: 'field' }, h('p', { class: 'label' }, 'Post as'), choices('Post as', [[false, data.leader], [true, 'Anonymous']], d.anonymous, (v) => { d.anonymous = v; paint(); }), nameNote),
      h('div', { class: 'field' }, h('p', { class: 'label' }, 'Who can see it?'), choices('Who can see it?', [[false, 'Everyone in E3'], [true, 'Leaders only']], d.leadersOnly, (v) => { d.leadersOnly = v; paint(); }), seeNote),
      sendField, error, button)];
  }
  function post() {
    const p = data.posts.find((x) => x.id === view.id);
    if (!p) return [backButton(), h('div', { class: 'empty' }, 'This post is no longer available.')];
    if (!view.reply) view.reply = { requestId: newId(), text: '' };
    const r = view.reply;
    const error = h('p', { class: 'error', role: 'alert' });
    const act = async (action, payload, button, label, doneLabel, after) => {
      error.textContent = await save(action, payload, button, label, doneLabel);
      if (!error.textContent) after();
    };
    const stay = () => go({ name: 'post', id: p.id, from: view.from });
    const leave = () => go({ name: view.from || 'posts' });
    /** Asks again in place before taking something away. */
    const confirmed = (label, ask, run) => {
      const button = h('button', { class: 'small red', type: 'button', onclick: () => {
        if (button.dataset.sure) { run(button); return; }
        button.dataset.sure = '1';
        button.textContent = ask;
      } }, label);
      return button;
    };
    const text = h('textarea', { id: 'reply', maxlength: 1000, value: r.text, oninput: (e) => { r.text = e.target.value; } });
    const send = h('button', { class: 'primary', type: 'submit' }, 'Reply');
    const unnamed = p.mine && p.name === 'Anonymous';
    return [backButton(), h('h1', {}, p.type),
      h('article', { class: 'card' }, postBody(p), p.sent && h('span', { class: 'sub' }, 'Also sent to the CG group'),
        h('div', { class: 'acts' }, p.type === 'Prayer request' && p.status !== 'Hidden' && prayButton(p),
          p.mine && p.status !== 'Hidden' && h('button', { class: 'small', type: 'button', onclick: (e) => act('setAnswered', { id: p.id, on: p.status !== 'Answered' }, e.currentTarget, 'Saving…', 'Saved', stay) }, p.status === 'Answered' ? 'Reopen' : 'Mark answered'),
          p.mine && confirmed('Remove', 'Remove for good?', (b) => act('removePost', { id: p.id }, b, 'Removing…', 'Removed', leave)),
          isLeader() && !p.mine && confirmed('Hide', 'Hide for everyone?', (b) => act('hidePost', { id: p.id }, b, 'Hiding…', 'Hidden', leave)))),
      h('h2', {}, 'Replies'),
      list(p.replies.map((x) => h('div', { class: 'row start' }, h('div', { class: 'grow' }, h('b', {}, x.name), x.leader && h('span', { class: 'pill st-teal lead' }, 'Leader'), h('div', { class: 'note' }, x.text), h('span', { class: 'sub' }, ago(x.date))),
        (x.mine || isLeader()) && confirmed('Remove', 'Sure?', (b) => act('removeReply', { id: x.id }, b, 'Removing…', 'Removed', stay)))), 'No replies yet.'),
      p.status !== 'Hidden' && h('form', { class: 'after', novalidate: true, onsubmit: (e) => {
        e.preventDefault();
        if (!r.text.trim()) { error.textContent = 'Write something first.'; text.focus(); return; }
        act('addReply', { requestId: r.requestId, id: p.id, text: r.text }, send, 'Sending reply…', 'Reply sent', stay);
      } }, h('div', { class: 'field' }, h('label', { for: 'reply' }, 'Your reply'), text, h('p', { class: 'muted after' }, unnamed ? 'You posted this anonymously, so your reply will be anonymous too.' : 'Your reply will show your name.')), error, send),
      p.status === 'Hidden' && error];
  }

  async function finish(u, button) {
    const error = await save('finishFollowUp', { row: u.row, id: u.id, followUp: u.followUp, text: u.text }, button, 'Marking as done…', 'Follow-up done');
    if (error) { toast(error); return; }
    render();
  }

  function people() {
    needPeople();
    const others = data.updates.filter((u) => u.name).sort((x, y) => y.date.localeCompare(x.date) || y.row - x.row);
    const results = h('div', {});
    const draw = () => {
      const q = filter.text.trim().toLowerCase();
      // A search looks through everyone, whatever the filters say
      const found = data.people.filter((p) => (q ? p.name.toLowerCase().includes(q) :
        (!filter.activity || p.details.Activity === filter.activity) && (!filter.stage || p.details.Status === filter.stage) &&
        (!filter.due || (p.state && p.state !== 'On track')))).sort((a, b) => a.name.localeCompare(b.name));
      results.replaceChildren(h('p', { class: 'muted' }, found.length + (found.length === 1 ? ' person' : ' people')),
        list(found.map((p) => personRow(p, [q && p.details.Activity, p.lastCheckIn ? 'Last check-in ' + ago(p.lastCheckIn) : 'No check-in yet'].filter(Boolean).join(' · '), '', pill(p.details.Status))), 'No one matches.'));
    };
    const count = (a) => data.people.filter((p) => p.details.Activity === a).length;
    const activities = ['Active', 'Inconsistent', 'Inactive'].filter((a) => count(a) || a === filter.activity).map((a) => [a, a + ' ' + count(a)]).concat([['', 'All ' + data.people.length]]);
    const stage = h('select', { 'aria-label': 'Stage', onchange: (e) => { filter.stage = e.target.value; draw(); } }, h('option', { value: '' }, 'Any stage'),
      data.stages.filter((s) => s === filter.stage || data.people.some((p) => p.details.Status === s)).map((s) => h('option', { value: s }, statusName(s))));
    stage.value = filter.stage;
    draw();
    return [
      h('h1', {}, 'People'),
      h('div', { class: 'search' }, icon('search'), h('input', { type: 'search', 'aria-label': 'Search a name', placeholder: 'Search a name', value: filter.text, oninput: (e) => { filter.text = e.target.value; draw(); } })),
      choices('Activity', activities, filter.activity, (a) => { filter.activity = a; draw(); }),
      h('div', { class: 'filters' }, stage, h('button', { class: 'chip', type: 'button', 'aria-pressed': String(filter.due), onclick: (e) => {
        filter.due = !filter.due;
        e.currentTarget.setAttribute('aria-pressed', String(filter.due));
        draw();
      } }, 'Check-in due')),
      results,
      others.length > 0 && h('details', { class: 'fold' }, h('summary', {}, icon('userplus'), h('span', { class: 'grow' }, 'Updates about people not in the list (' + others.length + ')')),
        others.map((u) => h('div', { class: 'row start' }, icon(TYPE_ICON[u.type] || 'message'), h('div', { class: 'grow' }, h('div', {}, u.name), h('div', { class: 'note' }, u.text),
          h('span', { class: 'sub' }, [typeName(u.type), niceDate(u.date), u.by.replace(BY_MEMBER, '')].filter(Boolean).join(' · ')))))),
    ];
  }

  function journey(status) {
    const at = JOURNEY.indexOf(status);
    if (at < 0) return null;
    return h('div', { class: 'card' },
      h('div', { class: 'steps', 'aria-hidden': 'true' }, JOURNEY.map((s, i) => h('span', { class: i <= at ? 'done' : '' }))),
      statusName(status), h('span', { class: 'sub' }, at < JOURNEY.length - 1 ? 'Next stage: ' + statusName(JOURNEY[at + 1]) : 'Stage ' + (at + 1) + ' of ' + JOURNEY.length));
  }
  function profile() {
    const p = person(view.id);
    if (!p) return [h('div', { class: 'empty' }, 'This person is no longer in the list.')];
    needPeople();
    const b = nextBirthday(p);
    const d = p.details;
    const quick = [['cake', 'Birthday', p.birthday && [p.birthday.day + ' ' + MONTHS[p.birthday.month - 1], b && b.turning && 'turns ' + b.turning, d['Birthday Cake']].filter(Boolean).join(' · ')],
      ['calendar', 'Work Schedule / Off Days', d['Work Schedule / Off Days']], ['alert', 'Allergies / Dietary Needs', d['Allergies / Dietary Needs']], ['heart', 'Likes & Interests', d['Likes & Interests']]].filter((x) => x[2]);
    const used = ['Activity', 'Status'].concat(quick.map((x) => x[1]), p.birthday ? ['Birthday Cake'] : []);
    const facts = [['Last attended', p.lastAttended && niceDate(p.lastAttended)]]
      .concat(Object.keys(d).filter((k) => !used.includes(k)).map((k) => [k === 'Profile / Interesting Facts / Remarks' ? 'About' : k, /^\d{4}-/.test(d[k]) ? niceDate(d[k]) : d[k]]))
      .concat([['Earlier notes (undated)', p.oldNote]]).filter((x) => x[1]);
    const history = data.updates.filter((u) => u.id === p.id).sort((x, y) => y.date.localeCompare(x.date) || y.row - x.row);
    const checkIn = p.state === 'Overdue' ? 'check-in overdue' : p.due ? 'next check-in ' + niceDate(p.due) : p.state ? p.state.toLowerCase() : '';
    return [
      backButton(),
      h('div', { class: 'person' }, avatar(p), h('div', { class: 'grow' }, h('h1', {}, p.name), h('span', { class: 'sub' }, [d.Activity, checkIn].filter(Boolean).join(' · '))),
        !data.lite && h('button', { class: 'iconic', type: 'button', 'aria-label': 'Edit details', onclick: () => go({ name: 'edit', id: p.id, from: view.from }) }, icon('edit'))),
      journey(d.Status) || (d.Status && h('div', { class: 'card' }, pill(d.Status))),
    ].concat(data.lite ? [peopleProblem
      ? h('div', { class: 'card', role: 'status' }, h('p', {}, peopleProblem), h('button', { class: 'small', type: 'button', onclick: () => { peopleProblem = ''; render(); } }, 'Try again'))
      : h('div', {}, h('p', { class: 'loading' }, h('span', { class: 'spinner', 'aria-hidden': 'true' }), h('span', { role: 'status' }, 'Getting their details…')), bones()),
    ] : [
      p.goal && h('div', { class: 'card' }, h('span', { class: 'sub' }, data.goalYear + ' goal'), h('div', { class: 'note' }, p.goal)),
      p.pointB && h('div', { class: 'card' }, h('span', { class: 'sub' }, 'Point B'), h('div', { class: 'note' }, p.pointB)),
      quick.length > 0 && h('h2', {}, 'Good to know'),
      quick.length > 0 && h('div', { class: 'list' }, quick.map(([pic, label, text]) => h('div', { class: 'row' }, icon(pic), h('div', { class: 'grow note' }, h('span', { class: 'sr' }, label + ': '), text)))),
      facts.length > 0 && h('details', { class: 'fold' }, h('summary', {}, h('span', { class: 'grow' }, 'All details')), h('dl', {}, facts.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))))),
      h('h2', {}, 'Timeline'),
      list(history.map((u) => h('div', { class: 'row start' }, icon(TYPE_ICON[u.type] || 'message'), h('div', { class: 'grow' }, h('div', { class: 'note' }, u.text),
        h('span', { class: 'sub' }, [typeName(u.type), niceDate(u.date), u.by.replace(BY_MEMBER, '')].filter(Boolean).join(' · ')),
        u.followUp && h('span', { class: 'sub' }, 'Follow-up ' + niceDate(u.followUp) + (u.followUpStatus === 'Done' ? ', done' : ''))))), 'No updates yet.'),
    ], h('div', { class: 'stick' }, h('button', { class: 'primary', type: 'button', onclick: () => logFor(p) }, 'Add update')));
  }

  const quiet = (p) => (p.details ? !isCurrent(p) : !!p.more); // inactive people only show when searched for or chosen
  /** One person to choose, with a search. pick gets their ID, or OTHER for someone not in the list. */
  function personPicker(id, people, chosen, pick) {
    const sorted = people.slice().sort((a, b) => a.name.localeCompare(b.name));
    const box = h('div', { class: 'chips pick', role: 'group', 'aria-label': 'Person' });
    const search = h('input', { id, type: 'search', autocomplete: 'off', placeholder: 'Search names', oninput: () => draw(),
      onkeydown: (e) => { if (e.key === 'Enter') e.preventDefault(); } }); // Enter would send the form
    const chip = (value, text) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(value === chosen), onclick: (e) => {
      chosen = value;
      box.querySelectorAll('.chip').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
      pick(value);
    } }, text);
    const draw = () => {
      const q = search.value.trim().toLowerCase();
      const found = sorted.filter((p) => (q ? p.name.toLowerCase().includes(q) : !quiet(p) || p.id === chosen));
      box.replaceChildren(...found.map((p) => chip(p.id, p.name)), ...(found.length ? [] : [h('span', { class: 'muted' }, 'Nobody by that name.')]), ...(data.canName ? [chip(OTHER, 'Someone not in the list')] : []));
    };
    draw();
    return h('div', { class: 'field' }, h('label', { for: id }, 'Person'), h('div', { class: 'search' }, icon('search'), search), box,
      people.some(quiet) && h('p', { class: 'muted' }, 'Can\u2019t see someone? Search for their name.'));
  }
  function startDraft(id) {
    if (draft && draft.text && (!id || id === draft.id)) return; // keep an unfinished note
    draft = { requestId: newId(), id, other: '', type: 'Check-in', date: data.today, when: 'today', text: '', stage: '', followUp: '', follow: 'no' };
  }
  /** A member's update about themselves or someone else. Only leaders can read it. */
  function share() {
    const d = shareDraft = shareDraft || { requestId: newId(), self: true, id: '', other: '', type: 'Life event', text: '' };
    const error = h('p', { class: 'error', role: 'alert' });
    const note = h('p', { class: 'muted' });
    const otherInput = h('input', { id: 'other', type: 'text', maxlength: 60, autocomplete: 'off', value: d.other, oninput: (e) => { d.other = e.target.value; } });
    const otherField = h('div', { class: 'field' }, h('label', { for: 'other' }, 'Their name'), otherInput);
    const whoField = personPicker('about', data.names.filter((p) => p.id !== data.me), d.id, (id) => { d.id = id; paint(); if (id === OTHER) otherInput.focus(); });
    const text = h('textarea', { id: 'share-text', maxlength: 2000, value: d.text, oninput: (e) => { d.text = e.target.value; } });
    const paint = () => {
      whoField.hidden = d.self;
      otherField.hidden = d.self || d.id !== OTHER;
      text.placeholder = d.type === 'Prayer request' ? HINT[d.type] : d.self ? 'New job, exams, NS, family news, or how you are doing' : 'What is happening with them, or how are they doing?';
      note.textContent = 'Only the leaders can read this, and they will see your name.' + (d.self ? '' : ' Please check that the person is happy for you to share it.');
    };
    const button = h('button', { class: 'primary', type: 'submit' }, 'Send to leaders');
    const submit = async (e) => {
      e.preventDefault();
      error.textContent = !d.self && !d.id ? 'Choose who this is about.' : !otherField.hidden && !d.other.trim() ? 'Type their name.' : !d.text.trim() ? 'Write a short update.' : '';
      if (!error.textContent) error.textContent = await save('shareUpdate', { requestId: d.requestId, id: d.self ? data.me : d.id === OTHER ? '' : d.id, other: otherField.hidden ? '' : d.other, type: d.type, text: d.text }, button, 'Sending your update…', 'Sent to the leaders');
      if (error.textContent) return;
      shareDraft = null;
      go({ name: 'home' });
    };
    paint();
    return [h('h1', {}, 'Add update'), h('form', { onsubmit: submit, novalidate: true },
      h('div', { class: 'field' }, h('p', { class: 'label' }, 'Who is it about?'), choices('Who is it about?', [[true, 'Myself'], [false, 'Someone else']], d.self, (v) => { d.self = v; paint(); })),
      whoField, otherField,
      h('div', { class: 'field' }, h('p', { class: 'label' }, 'What is it?'), choices('What is it?', [['Life event', 'News or how it\u2019s going'], ['Prayer request', 'Prayer']], d.type, (v) => { d.type = v; paint(); })),
      h('div', { class: 'field' }, h('label', { for: 'share-text' }, 'Update'), text, note),
      error, button)];
  }
  function add() {
    if (!draft) startDraft('');
    const error = h('p', { class: 'error', role: 'alert' });
    const chosen = person(draft.id);
    let who;
    if (chosen) {
      who = h('div', { class: 'list field' }, h('div', { class: 'row' }, avatar(chosen), h('span', { class: 'grow' }, chosen.name),
        h('button', { class: 'small', type: 'button', 'aria-label': 'Change person', onclick: () => { draft.id = ''; render(); document.getElementById('who').focus(); } }, 'Change')));
    } else if (draft.id === OTHER) {
      if (draft.type === 'Stage change') draft.type = 'Check-in'; // there is no profile to change
      who = h('div', { class: 'field' }, h('label', { for: 'other' }, 'Their name'),
        h('input', { id: 'other', type: 'text', maxlength: 60, autocomplete: 'off', value: draft.other, oninput: (e) => { draft.other = e.target.value; } }),
        h('p', { class: 'after' }, h('button', { class: 'small', type: 'button', onclick: () => { draft.id = ''; render(); document.getElementById('who').focus(); } }, 'Choose from the list')));
    } else {
      who = personPicker('who', data.people, '', (id) => { draft.id = id; render(); if (id === OTHER) document.getElementById('other').focus(); });
    }
    const stage = h('select', { id: 'stage', onchange: (e) => { draft.stage = e.target.value; } }, h('option', { value: '' }, 'Choose a stage'), data.stages.map((s) => h('option', { value: s }, statusName(s))));
    stage.value = draft.stage;
    const stageField = h('div', { class: 'field', hidden: draft.type !== 'Stage change' }, h('label', { for: 'stage' }, 'New stage'), stage);
    const text = h('textarea', { id: 'text', maxlength: 2000, placeholder: HINT[draft.type], value: draft.text, oninput: (e) => { draft.text = e.target.value; } });
    const date = h('input', { type: 'date', 'aria-label': 'Date', max: data.today, value: draft.date, hidden: draft.when !== 'pick', onchange: (e) => { draft.date = e.target.value; } });
    const follow = h('input', { type: 'date', 'aria-label': 'Follow-up date', value: draft.followUp, hidden: draft.follow !== 'pick', onchange: (e) => { draft.followUp = e.target.value; } });
    const submit = async (e) => {
      e.preventDefault();
      const d = draft;
      const other = d.id === OTHER;
      const problem = !d.id ? 'Choose a person.' : other && !d.other.trim() ? 'Type their name.' : !d.date ? 'Choose a date.' : d.date > data.today ? 'The date cannot be in the future.' :
        d.type === 'Stage change' && !d.stage ? 'Choose the new stage.' : d.type !== 'Stage change' && !d.text.trim() ? 'Write a short update.' :
        d.follow === 'pick' && !d.followUp ? 'Choose a follow-up date.' : '';
      error.textContent = problem;
      if (!problem) error.textContent = await save('addUpdate', { requestId: d.requestId, id: other ? '' : d.id, other: other ? d.other : '', type: d.type, date: d.date, text: d.text, stage: d.type === 'Stage change' ? d.stage : '', followUp: d.followUp }, button, 'Saving update for ' + (other ? d.other.trim() : person(d.id).name) + '…', 'Update saved');
      if (error.textContent) return;
      draft = null;
      go(other ? { name: 'people' } : { name: 'profile', id: d.id, from: 'home' });
    };
    const button = h('button', { class: 'primary', type: 'submit' }, 'Save update');
    // Attendance will come from the attendance bot, so it is not offered here
    const types = data.types.filter((t) => t !== 'Attended service/CG' && !(draft.id === OTHER && t === 'Stage change')).map((t) => [t, t]);
    return [h('h1', {}, 'Add update'), h('form', { onsubmit: submit, novalidate: true },
      who,
      h('p', { class: 'label' }, 'What happened?'),
      choices('What happened?', types, draft.type, (t) => { draft.type = t; text.placeholder = HINT[t] || ''; stageField.hidden = t !== 'Stage change'; }, 'types'),
      stageField,
      h('div', { class: 'field' }, h('label', { for: 'text' }, 'Update'), text),
      h('p', { class: 'label' }, 'When?'),
      h('div', { class: 'field' }, choices('When?', [['today', 'Today'], ['yesterday', 'Yesterday'], ['pick', 'Pick a date']], draft.when, (v) => {
        draft.when = v;
        date.hidden = v !== 'pick';
        draft.date = v === 'yesterday' ? plusDays(-1) : data.today;
        date.value = draft.date;
      }), date),
      h('p', { class: 'label' }, 'Follow up?'),
      h('div', { class: 'field' }, choices('Follow up?', [['no', 'No'], ['1w', '1 week'], ['2w', '2 weeks'], ['pick', 'Pick a date']], draft.follow, (v) => {
        draft.follow = v;
        follow.hidden = v !== 'pick';
        draft.followUp = v === '1w' ? plusDays(7) : v === '2w' ? plusDays(14) : '';
        follow.value = draft.followUp;
      }), follow),
      error, button)];
  }

  function edit() {
    const p = person(view.id);
    if (!p) return profile();
    return detailsForm('Edit ' + p.name, null, data.fields, p.details, (changes) => ['saveDetails', { id: p.id, changes }], { name: 'profile', id: p.id, from: view.from });
  }
  function mine() {
    return detailsForm('My profile', 'Only you and the leaders can see this. Fill in what you like. If your name or birthday is wrong, tell a leader.',
      data.myFields, data.myDetails, (changes) => ['saveMyDetails', { changes }], { name: 'home' });
  }
  function detailsForm(title, hint, kinds, values, request, next) {
    const inputs = {};
    const error = h('p', { class: 'error', role: 'alert' });
    const fields = Object.entries(kinds).map(([name, kind], i) => {
      const value = values[name] || '';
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
        error.textContent = '';
        const [action, payload] = request(changes);
        error.textContent = await save(action, payload, button, 'Saving details…', 'Details saved');
        if (error.textContent) return;
      }
      go(next);
      if (!Object.keys(changes).length) toast('Nothing changed');
    };
    return [backButton(), h('h1', {}, title), hint && h('p', { class: 'muted' }, hint),
      h('form', { onsubmit: submit, novalidate: true }, fields, error, button)];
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
