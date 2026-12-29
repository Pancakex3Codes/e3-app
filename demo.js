// Made-up people for previewing the app with ?demo=1. Nothing here is real or saved.
window.E3_DEMO = function () {
  const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const md = (n) => { const [, m, d] = day(n).split('-').map(Number); return { month: m, day: d }; };
  const person = (id, name, status, o) => Object.assign({ id, name, birthday: null, birthYear: null, lastCheckIn: '', lastAttended: '', due: '', state: '', pointB: '', oldNote: '' }, o,
    { details: Object.assign({ Activity: 'Active', Status: status }, o.details) });
  const data = {
    leader: 'Demo', today: day(0),
    stages: ['NF', 'Visitor', 'Guest', 'Incubation', 'Integration', 'GI', 'R', 'PTL', 'TL', 'ZM'],
    types: ['Check-in', 'Meet-up', 'Attended service/CG', 'Stage change', 'Life event', 'Prayer request', 'Point B'],
    fields: { 'Work Schedule / Off Days': 'text', 'Life Stage': ['Student', 'NS', 'Working', 'Between jobs', 'Other'], 'Brought By': 'text', 'First Visit': 'date', 'Food Choice': 'text', 'Allergies / Dietary Needs': 'text', 'Birthday Cake': 'text', 'Likes & Interests': 'text', 'Dislikes': 'text', 'Address': 'text' },
    people: [
      person('E3-901', 'Sample Amy', 'Guest', { state: 'Overdue', lastCheckIn: day(-21), due: day(-7), details: { 'Birthday Cake': 'Durian mousse' }, birthday: md(9), birthYear: 1999 }),
      person('E3-902', 'Sample Ben', 'R', { state: 'Due this week', lastCheckIn: day(-27), due: day(3), details: { 'Work Schedule / Off Days': 'Off on Wed' } }),
      person('E3-903', 'Sample Cara', 'GI', { state: 'On track', lastCheckIn: day(-3), due: day(11), pointB: 'Serve in one ministry by June', details: { 'Work Schedule / Off Days': 'Shifts, off on Tue and Sun', 'Allergies / Dietary Needs': 'No seafood' } }),
      person('E3-904', 'Sample Dan', 'Integration', { state: 'No check-in yet', details: { Activity: 'Inconsistent' } }),
      person('E3-905', 'Sample Eve', 'Visitor', { details: { Activity: 'Inactive' }, oldNote: 'Came for Christmas' })],
    updates: [
      { row: 2, id: 'E3-903', date: day(-3), type: 'Check-in', text: 'Started a new job.\nStill settling in.', stage: '', followUp: day(2), followUpStatus: 'Open', by: 'Demo' },
      { row: 3, id: 'E3-903', date: day(-40), type: 'Stage change', text: 'Integration to GI', stage: 'GI', followUp: '', followUpStatus: '', by: 'Demo' }],
  };
  return async (action, d) => {
    await new Promise((r) => setTimeout(r, 1200));
    const p = d && data.people.find((x) => x.id === d.id);
    if (action === 'addUpdate') {
      data.updates.push({ row: data.updates.length + 2, id: d.id, date: d.date, type: d.type, text: d.text || (d.type === 'Stage change' ? p.details.Status + ' to ' + d.stage : 'Attended'), stage: d.stage || '', followUp: d.followUp || '', followUpStatus: d.followUp ? 'Open' : '', by: 'Demo' });
      if (d.stage) p.details.Status = d.stage;
      if (d.type === 'Check-in' || d.type === 'Meet-up') { p.lastCheckIn = d.date; p.state = 'On track'; }
      if (d.type === 'Point B') p.pointB = d.text;
    }
    if (action === 'finishFollowUp') data.updates.find((u) => u.row === d.row).followUpStatus = 'Done';
    if (action === 'saveDetails') Object.keys(d.changes).forEach((k) => { p.details[k] = d.changes[k].to; });
    return { ok: true, data: JSON.parse(JSON.stringify(data)) };
  };
};
