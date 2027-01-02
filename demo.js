// Made-up people for previewing the app with ?demo=1. Nothing here is real or saved.
window.E3_DEMO = function () {
  const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const md = (n) => { const [, m, d] = day(n).split('-').map(Number); return { month: m, day: d }; };
  const person = (id, name, status, o) => Object.assign({ id, name, birthday: null, birthYear: null, lastCheckIn: '', lastAttended: '', due: '', state: '', pointB: '', oldNote: '' }, o,
    { details: Object.assign({ Activity: 'Active', Status: status }, o.details) });
  const data = {
    leader: 'Demo', role: 'leader', canSend: true, canName: true, today: day(0), goalYear: Number(day(6).slice(0, 4)), myGoal: '',
    stages: ['NF', 'Visitor', 'Guest', 'Incubation', 'Integration', 'GI', 'R', 'PTL', 'TL', 'ZM'],
    types: ['Check-in', 'Meet-up', 'Attended service/CG', 'Stage change', 'Life event', 'Prayer request', 'Point B'],
    fields: { 'Work Schedule / Off Days': 'text', 'Life Stage': ['Student', 'NS', 'Working', 'Between jobs', 'Other'], 'Brought By': 'text', 'First Visit': 'date', 'Food Choice': 'text', 'Allergies / Dietary Needs': 'text', 'Birthday Cake': 'text', 'Likes & Interests': 'text', 'Dislikes': 'text', 'Address': 'text' },
    people: [
      person('E3-901', 'Sample Amy', 'Guest', { state: 'Overdue', lastCheckIn: day(-21), due: day(-7), details: { 'Birthday Cake': 'Durian mousse' }, birthday: md(9), birthYear: 1999 }),
      person('E3-902', 'Sample Ben', 'R', { state: 'Due this week', lastCheckIn: day(-27), due: day(3), details: { 'Work Schedule / Off Days': 'Off on Wed' } }),
      person('E3-903', 'Sample Cara', 'GI', { state: 'On track', lastCheckIn: day(-3), due: day(11), pointB: 'Serve in one ministry by June', goal: 'Grow in serving others', details: { 'Work Schedule / Off Days': 'Shifts, off on Tue and Sun', 'Allergies / Dietary Needs': 'No seafood' } }),
      person('E3-904', 'Sample Dan', 'Integration', { state: 'No check-in yet', details: { Activity: 'Inconsistent' } }),
      person('E3-905', 'Sample Eve', 'Visitor', { details: { Activity: 'Inactive' }, oldNote: 'Came for Christmas' })],
    updates: [
      { row: 2, id: 'E3-903', date: day(-3), type: 'Check-in', text: 'Started a new job.\nStill settling in.', stage: '', followUp: day(2), followUpStatus: 'Open', by: 'Demo' },
      { row: 3, id: 'E3-903', date: day(-40), type: 'Stage change', text: 'Integration to GI', stage: 'GI', followUp: '', followUpStatus: '', by: 'Demo' },
      { row: 4, id: 'E3-902', date: day(0), type: 'Life event', text: 'Ben starts a new job on Monday.', stage: '', followUp: day(0), followUpStatus: 'Open', by: 'Sample Amy (E3-901)' }],
  };
  const post = (id, type, name, text, o) => Object.assign({ id, type, name, text, date: day(-1), leadersOnly: false, status: 'Open', sent: false, mine: false, prayed: 0, iPrayed: false, replies: [] }, o);
  data.posts = [
    post('P-1', 'Prayer request', 'Sample Cara', 'Job interview this Friday. Please pray for peace and clear answers.', { prayed: 4, sent: true }),
    post('P-2', 'Prayer request', 'Anonymous', 'My family is going through a hard season.', { date: day(-3), prayed: 6, iPrayed: true }),
    post('P-3', 'Question', 'Sample Ben', 'How do I start reading the Bible if I keep losing track?', { replies: [{ id: 'R-1', date: day(0), name: 'Demo', leader: true, text: 'Try Mark first, one chapter a day.', mine: true }] }),
    post('P-4', 'Prayer request', 'Anonymous', 'Something I would like only the leaders to know.', { date: day(-4), leadersOnly: true, prayed: 1 }),
    post('P-5', 'Prayer request', 'Sample Amy', 'Exams are over, thank you for praying!', { date: day(-12), status: 'Answered', prayed: 8 })];
  const thisMonday = -((new Date().getDay() + 6) % 7);
  const link = 'https://www.biblegateway.com/passage/?search=Sample&version=NLT';
  data.verse = { week: day(thisMonday), theme: 'Sample theme', ref: 'Sample 1:2', text: 'These are made-up words standing in for a verse, so you can try hiding them.', readings: 'Sample 1–5', context: 'Two short lines about who wrote it and why it matters.', question: 'What would change this week if you believed this?', pickedBy: '', link, version: 'NLT' };
  data.nextPick = day(thisMonday + 21);
  data.verseIdeas = [{ id: 'V-1', date: day(-1), ref: 'Sample 3:4', text: '', why: 'It helped me through a hard week.', name: 'Sample Amy', link }];
  data.feedbackAbout = ['CG', 'E3 app', 'Something else'];
  data.feedbackLeaders = ['Sample Leader', 'Other Leader'];
  data.feedback = [{ id: 'F-1', date: day(-1), about: 'CG', text: 'Could we have more time for sharing in small groups?', name: 'Sample Ben', secret: true, sharedWith: 'Demo', canFinish: true },
    { id: 'F-2', date: day(-2), about: 'Something else', text: 'I felt left out last week.', name: 'Anonymous', secret: false, sharedWith: 'Other Leader', canFinish: false }];
  const owes = (id, name, status, amount, items, o) => Object.assign({ id, name, me: false, inApp: true, items: items || [], amount, status }, o);
  const charge = (c, b) => { const s = Math.round(c * b.service / 100); return c + s + Math.round((c + s) * b.gst / 100); };
  data.bills = [
    { id: 'B-1', date: day(-1), place: 'Sample Hotpot', total: 7195, equal: true, service: 10, gst: 9, payer: 'Sample Ben', by: 'E3-902', sent: true, receipt: true, shares: [
      owes('S-1', 'Sample Ben', 'Paid the bill', 1439), owes('S-2', 'Sample Amy', 'To pay', 1439), owes('S-3', 'Sample Cara', 'Paid', 1439), owes('S-4', 'Sample Dan', 'To pay', 1439), owes('S-5', 'Sample Zoe', 'To pay', 1439, [], { inApp: false })] },
    { id: 'B-2', date: day(-2), place: 'Sample Cafe', total: 2878, equal: false, service: 10, gst: 9, payer: 'Sample Cara', by: 'E3-903', sent: true, receipt: false, shares: [
      owes('S-6', 'Sample Cara', 'Paid the bill', 1439, [{ name: 'Pasta', cents: 1200 }]), owes('S-7', 'Sample Amy', 'Needs order', 0)] }];
  data.seats = { date: day((7 - new Date().getDay()) % 7), at: ['B5 row 1', 'B5 row 2'], note: 'Look for the sample banner.' };
  data.lastSeats = data.seats.at;
  const member = new URLSearchParams(location.search).get('as') === 'member';
  if (member) data.leader = 'Sample Amy';
  const kinds = { ...data.fields, 'Telegram': 'text', 'Preferred Contact': ['Telegram', 'WhatsApp', 'Call', 'In person'] };
  ['Brought By', 'First Visit'].forEach((k) => delete kinds[k]);
  const myDetails = { 'Birthday Cake': 'Durian mousse' };
  const meId = member ? 'E3-901' : 'E3-902';
  let lite = false;
  const reply = () => {
    const all = JSON.parse(JSON.stringify(data));
    const meName = all.people.find((x) => x.id === meId).name;
    Object.assign(all, { billMe: meId, billGroup: true, billIdeaBy: 'Sample Gan', bills: all.bills.filter((b) => b.by === meId || b.shares.some((s) => s.name === meName)) });
    all.bills.forEach((b) => {
      b.manage = b.by === meId || b.payer === meName;
      b.iPaid = b.payer === meName;
      b.settled = !b.shares.some((s) => s.status === 'To pay' || s.status === 'Needs order');
      b.shares.forEach((s) => { s.me = s.name === meName; });
    });
    if (!member && lite) {
      const home = ['Activity', 'Status', 'Birthday Cake', 'Work Schedule / Off Days'];
      all.people = all.people.map(({ id, name, birthday, birthYear, lastCheckIn, due, state, details }) => ({ id, name, birthday, birthYear, lastCheckIn, due, state, details: Object.fromEntries(home.map((k) => [k, details[k] || ''])) }));
      all.updates = all.updates.filter((u) => u.followUp && u.followUpStatus !== 'Done');
    }
    if (!member) return { ok: true, data: Object.assign(all, { lite }) };
    return { ok: true, data: { role: 'member', leader: all.leader, today: all.today, feedbackAbout: all.feedbackAbout, feedbackLeaders: all.feedbackLeaders, verse: all.verse, seats: all.seats, lastSeats: all.lastSeats, goalYear: all.goalYear, myGoal: all.myGoal, myDetails: { ...myDetails }, myFields: kinds, me: 'E3-901', names: all.people.map((p) => ({ id: p.id, name: p.name, more: p.details.Activity === 'Inactive' })), sent: all.updates.filter((u) => u.by === 'Sample Amy (E3-901)').reverse(), canSend: true, canName: true, bills: all.bills, billMe: all.billMe, billGroup: true, billIdeaBy: all.billIdeaBy, posts: all.posts.filter((p) => !p.leadersOnly || p.mine), birthdays: all.people.filter((p) => p.birthday).map((p) => ({ name: p.name, birthday: p.birthday })) } };
  };
  return async (action, d, wantLite) => {
    lite = !!wantLite;
    await new Promise((r) => setTimeout(r, 1200));
    const p = d && data.people.find((x) => x.id === d.id);
    if (action === 'addUpdate') {
      data.updates.push({ row: data.updates.length + 2, id: d.id, name: d.other, date: d.date, type: d.type, text: d.text || (d.type === 'Stage change' ? p.details.Status + ' to ' + d.stage : 'Attended'), stage: d.stage || '', followUp: d.followUp || '', followUpStatus: d.followUp ? 'Open' : '', by: 'Demo' });
      if (!p) return reply();
      if (d.stage) p.details.Status = d.stage;
      if (d.type === 'Check-in' || d.type === 'Meet-up') { p.lastCheckIn = d.date; p.state = 'On track'; }
      if (d.type === 'Point B') p.pointB = d.text;
    }
    if (action === 'finishFollowUp') data.updates.find((u) => u.row === d.row).followUpStatus = 'Done';
    if (action === 'saveMyDetails') Object.keys(d.changes).forEach((k) => { myDetails[k] = d.changes[k].to; });
    if (action === 'saveDetails') Object.keys(d.changes).forEach((k) => { p.details[k] = d.changes[k].to; });
    const q = d && data.posts.find((x) => x.id === d.id);
    if (action === 'addPost') data.posts.unshift(post('P-' + Date.now(), d.type, d.anonymous ? 'Anonymous' : data.leader, d.text, { date: day(0), leadersOnly: d.leadersOnly, mine: true, sent: d.send }));
    if (action === 'saveGoal') data.myGoal = d.text.trim();
    if (action === 'pray') { q.prayed += d.on ? 1 : -1; q.iPrayed = d.on; }
    if (action === 'setAnswered') q.status = d.on ? 'Answered' : 'Open';
    if (action === 'hidePost' || action === 'removePost') data.posts.splice(data.posts.indexOf(q), 1);
    if (action === 'addReply') q.replies.push({ id: 'R-' + Date.now(), date: day(0), name: q.mine ? q.name : data.leader, leader: !member && !(q.mine && q.name === 'Anonymous'), text: d.text, mine: true });
    if (action === 'removeReply') data.posts.forEach((x) => { x.replies = x.replies.filter((y) => y.id !== d.id); });
    if (action === 'suggestVerse') data.verseIdeas.push({ id: 'V-' + Date.now(), date: day(0), ref: d.ref, text: d.text, why: d.why, name: data.leader, link });
    if (action === 'pickVerse' || action === 'passVerse') data.verseIdeas = data.verseIdeas.filter((s) => s.id !== d.id);
    if (action === 'pickVerse') data.nextPick = '';
    if (action === 'shareUpdate') data.updates.push({ row: data.updates.length + 2, id: d.id, name: d.other, date: day(0), type: d.type, text: d.text, stage: '', followUp: day(0), followUpStatus: 'Open', by: data.leader + ' (E3-901)' });
    const b = d && data.bills.find((x) => x.id === d.id || x.shares.some((y) => y.id === d.id));
    const s = b && b.shares.find((x) => x.id === d.id);
    if (action === 'payBill') s.status = d.on ? 'Paid' : 'To pay';
    if (action === 'cancelBill') data.bills.splice(data.bills.indexOf(b), 1);
    if (action === 'saveOrder') { s.items = d.items.map((i) => ({ name: i.name || 'Item', cents: i.cents })); s.amount = charge(s.items.reduce((n, i) => n + i.cents, 0), b); if (s.status !== 'Paid the bill') s.status = 'To pay'; }
    if (action === 'addBill') {
      const nameOf = (id) => data.people.find((x) => x.id === id).name;
      const each = Math.floor(d.total / d.people.length);
      const paid = nameOf(d.payer);
      const names = d.people.map((x) => (x.id ? nameOf(x.id) : x.other));
      const owing = names.filter((n) => n !== paid).length;
      data.bills.unshift({ id: 'B-' + Date.now(), date: d.date, place: d.place, total: d.total, equal: d.equal, service: d.service ? 10 : 0, gst: d.gst ? 9 : 0, payer: paid, by: meId, sent: true, receipt: !!d.receipt,
        shares: names.map((n, i) => owes('S-' + Date.now() + i, n, n === paid ? 'Paid the bill' : d.equal ? 'To pay' : 'Needs order', d.equal ? (n === paid ? d.total - each * owing : each) : 0, [], { inApp: !!d.people[i].id })) });
    }
    if (action === 'saveSeats') data.seats = d.at.length ? { date: d.date, at: d.at, note: d.note } : null;
    if (action === 'addFeedback') data.feedback.unshift({ id: 'F-' + Date.now(), date: day(0), about: d.about, text: d.text, name: d.anonymous ? 'Anonymous' : data.leader, sharedWith: d.leaders.join(', '), canFinish: !d.anonymous });
    if (action === 'finishFeedback') data.feedback = data.feedback.filter((f) => f.id !== d.id);
    return reply();
  };
};
