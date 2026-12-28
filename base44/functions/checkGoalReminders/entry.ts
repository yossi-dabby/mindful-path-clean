import { createClientFromRequest } from 'npm:@base44/sdk@0.8.63';
import { sendBusinessEmail } from '../../shared/businessEmail.ts';

const DAY = 86_400_000;
const POLICY = '2026-11-11';
const METHODS = new Set(['email', 'in_app', 'both']);
const FREQUENCIES = new Set(['once', 'daily', 'weekly', 'monthly']);

function validZone(value) {
  if (typeof value !== 'string' || value.length > 100) return 'UTC';
  try { return new Intl.DateTimeFormat('en', { timeZone: value }).resolvedOptions().timeZone; }
  catch { return 'UTC'; }
}

function localParts(value, zone) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: zone, calendar: 'gregory', numberingSystem: 'latn',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  }).formatToParts(value);
  return Object.fromEntries(parts.filter(part => part.type !== 'literal').map(part => [part.type, Number(part.value)]));
}

function dayKey(value, zone) {
  const { year, month, day } = localParts(value, zone);
  return [String(year).padStart(4, '0'), String(month).padStart(2, '0'), String(day).padStart(2, '0')].join('-');
}

function dateStamp(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:$|T)/.test(value)) return NaN;
  const key = value.slice(0, 10);
  const stamp = Date.parse(key + 'T00:00:00Z');
  return Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0, 10) === key ? stamp : NaN;
}

function calendarDaysUntil(value, now, zone) {
  return (dateStamp(value) - dateStamp(dayKey(now, zone))) / DAY;
}

function wallStamp(parts) {
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
}

// Keep recurrence on the local calendar rather than adding a fixed 24 hours.
// A monthly reminder clamps to the last valid day instead of skipping February.
// In a DST gap, select the next matching-offset wall time after the gap.
function nextSendDate(frequency, now, zone, missed = 0) {
  const parts = localParts(now, zone);
  const wall = new Date(wallStamp(parts));
  if (frequency === 'monthly') {
    const day = wall.getUTCDate();
    wall.setUTCDate(1);
    wall.setUTCMonth(wall.getUTCMonth() + 1);
    const last = new Date(Date.UTC(wall.getUTCFullYear(), wall.getUTCMonth() + 1, 0)).getUTCDate();
    wall.setUTCDate(Math.min(day, last));
  } else {
    wall.setUTCDate(wall.getUTCDate() + (frequency === 'weekly' ? 7 : 1 + missed));
  }
  const target = wall.getTime();
  const offsets = new Set([-DAY, 0, DAY].map(delta => {
    const probe = target + delta;
    return wallStamp(localParts(new Date(probe), zone)) - probe;
  }));
  const candidates = [...offsets].map(offset => target - offset).sort((a, b) => a - b);
  const exact = candidates.find(value => value > now.getTime() && wallStamp(localParts(new Date(value), zone)) === target);
  const later = candidates.filter(value => value > now.getTime() && wallStamp(localParts(new Date(value), zone)) > target)
    .sort((a, b) => wallStamp(localParts(new Date(a), zone)) - wallStamp(localParts(new Date(b), zone)))[0];
  const result = exact ?? later;
  if (!Number.isFinite(result)) throw new Error('REMINDER_SCHEDULE_INVALID');
  return new Date(result).toISOString();
}

function isEligibleOwner(owner, email) {
  return owner?.email === email && typeof owner.id === 'string' && owner.id.length > 0 &&
    owner.disabled !== true && owner.mp_adult_policy === POLICY &&
    owner.mp_account_deletion_pending === false;
}

export default async function(req) {
  const reply = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
  if (req.method !== 'POST') return reply({ success: false, error: 'METHOD_NOT_ALLOWED' }, 405);
  try {
    const base44 = createClientFromRequest(req);
    const caller = await base44.auth.me().catch(() => null);
    if (!caller?.email) return reply({ success: false, error: 'Unauthorized' }, 401);
    if (caller.role !== 'admin') return reply({ success: false, error: 'Forbidden: Admin access required' }, 403);

    const entities = base44.asServiceRole.entities;
    const reminders = await entities.GoalReminder.filter({ active: true });
    if (!Array.isArray(reminders)) throw new Error('REMINDERS_UNAVAILABLE');
    const now = new Date();
    const remindersSent = [];
    const errors = [];

    for (const reminder of reminders) {
      try {
        if (!reminder?.id || reminder.active !== true || !reminder.created_by || !reminder.goal_id) continue;
        const zone = validZone(reminder.time_zone);
        const today = dayKey(now, zone);
        const lastSent = reminder.last_sent ? new Date(reminder.last_sent) : null;
        if (lastSent && !Number.isFinite(lastSent.getTime())) throw new Error('REMINDER_DATE_INVALID');
        const customDaily = reminder.reminder_type === 'custom' && reminder.frequency === 'daily';
        // A late dispatch can share a local date with the next distinct slot.
        if (lastSent && !customDaily && dayKey(lastSent, zone) === today) continue;
        if (!METHODS.has(reminder.notification_method) || !FREQUENCIES.has(reminder.frequency)) continue;
        // Service-role reads do not enforce the caller's row-level permissions.
        // A reminder may never send to the owner of a different user's goal.
        const goal = await entities.Goal.get(reminder.goal_id);
        if (!goal || goal.id !== reminder.goal_id || !goal.created_by_id || goal.created_by_id !== reminder.created_by_id || goal.created_by !== reminder.created_by || goal.status !== 'active') continue;
        const goalOwner = reminder.created_by;

        let shouldSend = false;
        let message = '';
        let subject = '';
        if (reminder.reminder_type === 'goal_deadline') {
          const daysUntil = calendarDaysUntil(goal.target_date, now, zone);
          if (Number.isInteger(reminder.days_before) && daysUntil === reminder.days_before && daysUntil >= 0) {
            shouldSend = true;
            subject = `🎯 Goal Deadline Reminder: ${goal.title}`;
            message = `Your goal "${goal.title}" is due in ${daysUntil} days (${goal.target_date.slice(0, 10)}).\n\nCurrent progress: ${goal.progress}%\n\nKeep going! 💪`;
          }
        } else if (reminder.reminder_type === 'milestone_deadline') {
          const milestone = Number.isInteger(reminder.milestone_index) && Array.isArray(goal.milestones) ? goal.milestones[reminder.milestone_index] : null;
          if (milestone && !milestone.completed) {
            const daysUntil = calendarDaysUntil(milestone.due_date, now, zone);
            if (Number.isInteger(reminder.days_before) && daysUntil === reminder.days_before && daysUntil >= 0) {
              shouldSend = true;
              subject = `📋 Milestone Reminder: ${milestone.title}`;
              message = `Milestone "${milestone.title}" for goal "${goal.title}" is due in ${daysUntil} days (${milestone.due_date.slice(0, 10)}).\n\nDon't forget to complete it! ✅`;
            }
          }
        } else if (reminder.reminder_type === 'weekly_checkin' && reminder.frequency === 'weekly') {
          const elapsed = lastSent ? (dateStamp(today) - dateStamp(dayKey(lastSent, zone))) / DAY : 999;
          if (elapsed >= 7) {
            shouldSend = true;
            subject = `🔔 Weekly Goal Check-in: ${goal.title}`;
            message = `Time for your weekly check-in on "${goal.title}"!\n\nCurrent progress: ${goal.progress}%\n\nHow are things going? Update your progress to stay on track! 🎯`;
          }
        } else if (reminder.reminder_type === 'custom' && typeof reminder.custom_message === 'string' && reminder.custom_message.trim()) {
          const scheduled = Date.parse(reminder.next_send_date || '');
          if (customDaily && lastSent && scheduled <= lastSent.getTime()) continue;
          if (Number.isFinite(scheduled) && now.getTime() >= scheduled) {
            shouldSend = true;
            subject = `🎯 Goal Reminder: ${goal.title}`;
            message = reminder.custom_message;
          }
        }
        if (!shouldSend) continue;

        // Recheck recipient and account-deletion/age latch before dispatch.
        const owners = await entities.User.filter({ email: goalOwner }, '-created_date', 2);
        if (!Array.isArray(owners) || owners.length !== 1 || owners[0]?.id !== goal.created_by_id || !isEligibleOwner(owners[0], goalOwner)) continue;
        // Re-read after the potentially slow owner lookup. A reminder that
        // was disabled, deleted, edited, or dispatched in the meantime must
        // not send based on the stale initial list.
        const freshRows = await entities.GoalReminder.filter({ id: reminder.id, active: true }, '-created_date', 2);
        const fresh = Array.isArray(freshRows) && freshRows.length === 1 ? freshRows[0] : null;
        const fields = ['id', 'created_by', 'created_by_id', 'goal_id', 'active', 'last_sent', 'next_send_date', 'time_zone',
          'reminder_type', 'notification_method', 'frequency', 'days_before', 'milestone_index', 'custom_message'];
        if (!fresh || fields.some(key => fresh[key] !== reminder[key])) continue;
        const updates = { last_sent: now.toISOString() };
        if (reminder.frequency === 'once') updates.active = false;
        else if (customDaily) {
          // Start with today's local slot if delivery crossed midnight. Advance
          // again only if that slot has passed, always using the original hour.
          const scheduled = new Date(reminder.next_send_date);
          const days = Math.round((dateStamp(today) - dateStamp(dayKey(scheduled, zone))) / DAY);
          const next = nextSendDate('daily', scheduled, zone, Math.max(0, days - 1));
          updates.next_send_date = Date.parse(next) > now.getTime()
            ? next : nextSendDate('daily', scheduled, zone, days);
        } else updates.next_send_date = nextSendDate(reminder.frequency, now, zone);

        if (reminder.notification_method === 'email' || reminder.notification_method === 'both') {
          await sendBusinessEmail(base44, { to: goalOwner, subject, body: message });
        }
        if (reminder.notification_method === 'in_app' || reminder.notification_method === 'both') {
          await entities.ProactiveReminder.create({
            created_by: goalOwner, title: subject, message, reminder_type: 'goal_follow_up',
            reference_id: goal.id, scheduled_date: today, status: 'pending',
            suggested_action: `Review and update your goal: ${goal.title}`
          });
        }
        await entities.GoalReminder.update(reminder.id, updates);
        // Do not include personal goal names or message text in workflow diagnostics.
        remindersSent.push({ reminderId: reminder.id, type: reminder.reminder_type });
      } catch {
        errors.push({ reminderId: reminder?.id || null, error: 'REMINDER_DELIVERY_FAILED' });
      }
    }
    return reply({
      success: errors.length === 0, remindersSent: remindersSent.length,
      details: remindersSent, errors: errors.length ? errors : undefined, timestamp: now.toISOString()
    });
  } catch {
    return reply({ success: false, error: 'REMINDERS_UNAVAILABLE' }, 500);
  }
}
