// ------------------------------------------------------------
// School-day schedule helpers (plain script, shared by both pages)
// Mon–Fri school days, per-day cutoffs, holidays.
// window.ScheduleUtil
// ------------------------------------------------------------
(function () {
  const DAYS = [
    { key: 'mon', label: 'Monday', short: 'Mon', dow: 1 },
    { key: 'tue', label: 'Tuesday', short: 'Tue', dow: 2 },
    { key: 'wed', label: 'Wednesday', short: 'Wed', dow: 3 },
    { key: 'thu', label: 'Thursday', short: 'Thu', dow: 4 },
    { key: 'fri', label: 'Friday', short: 'Fri', dow: 5 }
  ];

  const pad = (n) => String(n).padStart(2, '0');
  function ymd(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }

  function addDays(d, n) {
    const x = new Date(d);
    x.setDate(x.getDate() + n);
    return x;
  }

  function startOfSchoolWeek(now) {
    const dow = now.getDay(); // 0 Sun … 6 Sat
    if (dow === 0) return addDays(now, 1);      // Sunday → next Monday
    if (dow === 6) return addDays(now, 2);      // Saturday → next Monday
    return addDays(now, -(dow - 1));            // weekday → this week's Monday
  }

  // The Mon–Fri of the current (or next) school week, plus the following week.
  function schoolDays(now, weeks) {
    now = now || new Date();
    const start = startOfSchoolWeek(now);
    const out = [];
    for (let w = 0; w < (weeks || 1); w++) {
      DAYS.forEach((d, i) => {
        const date = addDays(start, w * 7 + i);
        out.push({ ...d, date, key: d.key, dateKey: ymd(date) });
      });
    }
    return out;
  }

  // Which day key does a given date map to?
  function dayKeyFor(date) {
    const d = date instanceof Date ? date : new Date(date);
    const dow = d.getDay();
    return (DAYS[dow - 1] || {}).key || null;
  }

  // Cutoff state for one school day.
  // cfg: { cutoffTime:'09:00', daysBefore:1, closedDates:['2026-12-25'], orderingPaused:false }
  function stateForDate(date, cfg, now) {
    now = now || new Date();
    const c = cfg || {};
    const cutoffTime = c.cutoffTime || '09:00';
    const daysBefore = Number(c.daysBefore != null ? c.daysBefore : 0);
    const parts = String(cutoffTime).split(':');
    const h = Math.min(23, Number(parts[0]) || 0);
    const m = Math.min(59, Number(parts[1]) || 0);

    const deadline = addDays(date, -daysBefore);
    deadline.setHours(h, m, 0, 0);

    const dateKey = ymd(date);
    const closedDates = Array.isArray(c.closedDates) ? c.closedDates : [];
    let reason = null;

    if (c.orderingPaused) reason = 'Ordering is paused';
    else if (closedDates.includes(dateKey)) reason = 'No canteen this day';
    else if (now >= deadline) reason = 'Cutoff passed (was ' + fmt(deadline) + ')';

    return { closed: !!reason, reason, deadline, dateKey, deadlineMs: deadline.getTime() };
  }

  // Minutes from start of day for cutoff string 'HH:MM' (used by admin + rules config)
  function cutoffMinutes(t = '09:00') {
    const parts = String(t).split(':');
    return Math.min(23, Number(parts[0]) || 0) * 60 + Math.min(59, Number(parts[1]) || 0);
  }

  function fmt(dt) {
    if (!dt) return '—';
    const d = dt instanceof Date ? dt : new Date(dt);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleString('en-SG', {
      weekday: 'short', day: 'numeric', month: 'short',
      hour: '2-digit', minute: '2-digit'
    });
  }

  function fmtDate(dt) {
    if (!dt) return '—';
    const d = dt instanceof Date ? dt : new Date(dt);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-SG', { weekday: 'short', day: 'numeric', month: 'short' });
  }

  // Does a menu item belong to this day?
  // Items with no `days` field are treated as available every school day (legacy data).
  function itemOnDay(item, dayKey) {
    if (!item) return false;
    const days = item.days;
    if (!Array.isArray(days) || !days.length) return true;
    return days.includes(dayKey);
  }

  window.ScheduleUtil = { DAYS, schoolDays, dayKeyFor, stateForDate, fmt, fmtDate, itemOnDay, ymd, addDays, cutoffMinutes };
})();
