import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { localCalendarDate } from '../../src/lib/localCalendarDate.js';
import { dailyRecordDate } from '../../src/lib/dailyRecords.js';
import { prepareGoalReminder, localReminderInput, getGoalReminderCopy } from '../../src/lib/goalReminderForm.js';

const source=readFileSync('base44/functions/checkGoalReminders/entry.ts','utf8');
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
function setup({date='2026-12-02T22:30:00Z',reminder={},goal={},owner={},caller={id:'admin',email:'admin@example.test',role:'admin'}}={}) {
  vi.useFakeTimers();vi.setSystemTime(new Date(date));
  const row={id:'r',active:true,created_by_id:'member',created_by:'member@example.test',goal_id:'g',reminder_type:'goal_deadline',notification_method:'both',frequency:'once',days_before:0,time_zone:'Asia/Jerusalem',...reminder};
  const entities={
    GoalReminder:{filter:vi.fn(async()=>[row]),update:vi.fn(async()=>({}))},
    Goal:{get:vi.fn(async()=>({id:'g',created_by_id:'member',created_by:'member@example.test',status:'active',title:'SYNTHETIC_PRIVATE_GOAL',target_date:'2026-12-03',progress:10,...goal}))},
    User:{filter:vi.fn(async()=>[{id:'member',email:'member@example.test',mp_adult_policy:'2026-11-11',mp_account_deletion_pending:false,...owner}])},
    ProactiveReminder:{create:vi.fn(async()=>({}))},
  };
  const send=vi.fn(async()=>({messageId:'synthetic'}));
  const exports={};
  new Function('exports','require',compiled)(exports,name=>name.includes('sdk')?{createClientFromRequest:()=>({auth:{me:async()=>caller},asServiceRole:{entities}})}:{sendBusinessEmail:send});
  return {entities,send,run:async()=>{const response=await exports.default(new Request('https://synthetic.example.test/',{method:'POST',body:'{}'}));return {status:response.status,body:await response.json()}}};
}
afterEach(()=>vi.useRealTimers());

describe('actual goal reminder handler: calendar and ownership',()=>{
  it('sends the deadline-day reminder after local midnight but before UTC midnight',async()=>{
    const h=setup();const result=await h.run();
    expect(result.body.remindersSent).toBe(1);
    expect(h.send).toHaveBeenCalledTimes(1);
    expect(h.entities.ProactiveReminder.create).toHaveBeenCalledWith(expect.objectContaining({scheduled_date:'2026-12-03'}));
    expect(JSON.stringify(result.body)).not.toContain('SYNTHETIC_PRIVATE_GOAL');
  });
  it('does not resend on the same local day across UTC midnight',async()=>{
    const h=setup({date:'2026-12-03T01:30:00Z',reminder:{last_sent:'2026-12-02T22:45:00Z'}});
    expect((await h.run()).body.remindersSent).toBe(0);expect(h.send).not.toHaveBeenCalled();
  });
  it('does not send a deadline reminder a day too early',async()=>{
    const h=setup({date:'2026-12-02T20:00:00Z'});
    expect((await h.run()).body.remindersSent).toBe(0);
  });
  it('preserves UTC calendar semantics for legacy reminders without a zone',async()=>{
    const h=setup({reminder:{time_zone:undefined,days_before:1}});
    expect((await h.run()).body.remindersSent).toBe(1);
  });
  it('does not send to the owner of a foreign goal',async()=>{
    const h=setup({goal:{created_by:'other@example.test'}});
    expect((await h.run()).body.remindersSent).toBe(0);expect(h.send).not.toHaveBeenCalled();expect(h.entities.ProactiveReminder.create).not.toHaveBeenCalled();
  });
  it.each([{id:'another-member'},{mp_account_deletion_pending:true},{mp_adult_policy:''},{disabled:true},{email:'other@example.test'}])('blocks an ineligible or mismatched owner: %j',async owner=>{
    const h=setup({owner});expect((await h.run()).body.remindersSent).toBe(0);expect(h.send).not.toHaveBeenCalled();
  });
  it.each(['completed','paused'])('does not send reminders for a %s goal',async status=>{
    const h=setup({goal:{status}});expect((await h.run()).body.remindersSent).toBe(0);expect(h.send).not.toHaveBeenCalled();
  });
  it('does not deliver after cancellation or modification during the owner lookup',async()=>{
    for (const replacement of [[], [{id:'r',active:false}], [{id:'r',active:true,last_sent:'2026-12-02T22:45:00Z'}]]) {
      const h=setup();
      h.entities.GoalReminder.filter.mockResolvedValueOnce(await h.entities.GoalReminder.filter()).mockResolvedValueOnce(replacement);
      expect((await h.run()).body.remindersSent).toBe(0);
      expect(h.send).not.toHaveBeenCalled();
      expect(h.entities.ProactiveReminder.create).not.toHaveBeenCalled();
    }
  });
  it('does not dispatch an inactive reminder',async()=>{
    const h=setup({reminder:{active:false}});expect((await h.run()).body.remindersSent).toBe(0);expect(h.send).not.toHaveBeenCalled();
  });
  it('checks milestone dates on the local calendar',async()=>{
    const h=setup({reminder:{reminder_type:'milestone_deadline',milestone_index:0},goal:{milestones:[{title:'step',due_date:'2026-12-03',completed:false}]}});
    expect((await h.run()).body.remindersSent).toBe(1);
  });
  it('rejects impossible dates',async()=>{
    const h=setup({goal:{target_date:'2026-02-30'},date:'2026-03-02T12:00:00Z'});
    expect((await h.run()).body.remindersSent).toBe(0);
  });
  it('clamps a monthly recurrence on January 31',async()=>{
    const h=setup({date:'2026-01-31T12:00:00Z',reminder:{time_zone:'UTC',reminder_type:'custom',frequency:'monthly',custom_message:'synthetic',next_send_date:'2026-01-31T10:00:00Z'}});
    expect((await h.run()).body.remindersSent).toBe(1);
    expect(h.entities.GoalReminder.update).toHaveBeenCalledWith('r',expect.objectContaining({next_send_date:'2026-02-28T12:00:00.000Z'}));
  });
  it('retains a local daily hour across the New York spring DST change',async()=>{
    const h=setup({date:'2026-03-07T14:00:00Z',reminder:{time_zone:'America/New_York',reminder_type:'custom',frequency:'daily',custom_message:'synthetic',next_send_date:'2026-03-07T13:00:00Z'}});
    expect((await h.run()).body.remindersSent).toBe(1);
    expect(h.entities.GoalReminder.update).toHaveBeenCalledWith('r',expect.objectContaining({next_send_date:'2026-03-08T12:00:00.000Z'}));
  });
  it.each([
    ['UTC', '2026-12-23T23:00:00Z', '2026-12-24T04:02:00Z', '2026-12-24T23:00:00.000Z'],
    ['Asia/Jerusalem', '2026-12-20T21:00:00Z', '2026-12-23T22:02:00Z', '2026-12-24T21:00:00.000Z'],
    ['America/New_York', '2026-03-08T04:00:00Z', '2026-03-08T08:02:00Z', '2026-03-09T03:00:00.000Z'],
    ['America/New_York', '2026-11-01T03:00:00Z', '2026-11-01T09:02:00Z', '2026-11-02T04:00:00.000Z'],
    ['UTC', '2026-12-23T23:00:00Z', '2026-12-24T23:00:00Z', '2026-12-25T23:00:00.000Z'],
  ])('reschedules the next future daily occurrence in %s after %s delivered at %s', async (time_zone, next_send_date, date, expected) => {
    const h = setup({ date, reminder: { reminder_type: 'custom', frequency: 'daily', custom_message: 'Practice', time_zone, next_send_date } });
    expect((await h.run()).body.remindersSent).toBe(1);
    expect(h.entities.GoalReminder.update).toHaveBeenCalledWith('r', expect.objectContaining({ next_send_date: expected }));
  });
  it('delivers distinct daily slots only once even when the earlier one ran after midnight', async () => {
    const h = setup({ date: '2026-12-24T04:02:00Z', reminder: {
      time_zone: 'UTC', reminder_type: 'custom', frequency: 'daily', custom_message: 'Practice',
      next_send_date: '2026-12-23T23:00:00Z',
    } });
    const [row] = await h.entities.GoalReminder.filter();
    h.entities.GoalReminder.update.mockImplementation(async (_, data) => Object.assign(row, data));
    expect((await h.run()).body.remindersSent).toBe(1);
    vi.setSystemTime(new Date('2026-12-24T22:59:59Z'));
    expect((await h.run()).body.remindersSent).toBe(0);
    vi.setSystemTime(new Date('2026-12-24T23:00:00Z'));
    expect((await h.run()).body.remindersSent).toBe(1);
    expect((await h.run()).body.remindersSent).toBe(0);
    expect(row.next_send_date).toBe('2026-12-25T23:00:00.000Z');
    expect(h.send).toHaveBeenCalledTimes(2);
    expect(h.entities.ProactiveReminder.create).toHaveBeenCalledTimes(2);
  });
  it('does not dispatch a stale daily slot already covered by last_sent', async () => {
    const h = setup({ date: '2026-12-24T04:02:00Z', reminder: {
      time_zone: 'UTC', reminder_type: 'custom', frequency: 'daily', custom_message: 'Practice',
      next_send_date: '2026-12-23T23:00:00Z', last_sent: '2026-12-23T23:02:00Z',
    } });
    expect((await h.run()).body.remindersSent).toBe(0);
    expect(h.send).not.toHaveBeenCalled();
    expect(h.entities.ProactiveReminder.create).not.toHaveBeenCalled();
  });
  it('skips missed runs without shifting a daily in-app reminder to the worker time', async () => {
    const h = setup({date:'2026-12-24T13:30:00Z',reminder:{reminder_type:'custom',frequency:'daily',
      notification_method:'in_app',custom_message:'Daily practice', next_send_date:'2026-12-20T07:00:00Z'}});
    h.entities.GoalReminder.update.mockImplementation(async (_, data) => {
      const [row] = await h.entities.GoalReminder.filter();
      Object.assign(row,data);
    });
    expect((await h.run()).body.remindersSent).toBe(1);
    expect(h.entities.GoalReminder.update).toHaveBeenCalledWith('r',expect.objectContaining({next_send_date:'2026-12-25T07:00:00.000Z'}));
    expect((await h.run()).body.remindersSent).toBe(0);
    expect(h.send).not.toHaveBeenCalled();
    expect(h.entities.ProactiveReminder.create).toHaveBeenCalledTimes(1);
  });
  it('reports provider failures without exposing message content or claiming success',async()=>{
    const h=setup();h.send.mockRejectedValueOnce(new Error('SYNTHETIC_PRIVATE_TOKEN'));
    const result=await h.run();expect(result.body.success).toBe(false);
    expect(JSON.stringify(result.body)).not.toContain('SYNTHETIC_PRIVATE_TOKEN');
    expect(h.entities.GoalReminder.update).not.toHaveBeenCalled();
  });
  it('keeps the service-role workflow admin-only',async()=>{
    const h=setup({caller:{id:'member',email:'member@example.test',role:'user'}});
    expect((await h.run()).status).toBe(403);expect(h.entities.GoalReminder.filter).not.toHaveBeenCalled();
  });
});

describe('device calendar and reminder form',()=>{
  it('formats date-only fields using local calendar components',()=>{
    const date=new Date(2026,11,3,0,30);
    expect(localCalendarDate(date)).toBe('2026-12-03');
    expect(dailyRecordDate(date)).toBe('2026-12-03');
    expect(localCalendarDate(new Date('invalid'))).toBe('');
  });
  it('stores a real scheduled timestamp and the configured IANA zone for custom reminders',()=>{
    const now=new Date(2026,11,3,8);
    const future=new Date(2026,11,3,12,15);
    const saved=prepareGoalReminder({reminder_type:'custom',notification_method:'in_app',frequency:'once',custom_message:' synthetic ',scheduled_local:localReminderInput(future)}, {}, now);
    expect(saved).toMatchObject({custom_message:'synthetic',next_send_date:future.toISOString(),time_zone:expect.any(String)});
    expect(saved).not.toHaveProperty('scheduled_local');
  });
  it('rejects a custom reminder without a future date',()=>{
    expect(()=>prepareGoalReminder({reminder_type:'custom',notification_method:'email',frequency:'once',custom_message:'synthetic'},{})).toThrow();
  });
  it.each([-1,NaN,2.5,366])('rejects an invalid days-before setting: %s',days_before=>{
    expect(()=>prepareGoalReminder({reminder_type:'goal_deadline',notification_method:'email',frequency:'once',days_before},{target_date:'2026-12-03'})).toThrow();
  });
  it('requires an unfinished dated milestone',()=>{
    expect(()=>prepareGoalReminder({reminder_type:'milestone_deadline',notification_method:'email',frequency:'once',days_before:1,milestone_index:0},{milestones:[{completed:true,due_date:'2026-12-03'}]})).toThrow();
  });
  it.each(['en','he','es','fr','de','it','pt'])('has localized scheduling copy in %s', locale=>{
    expect(Object.values(getGoalReminderCopy(locale)).every(Boolean)).toBe(true);
  });
});
