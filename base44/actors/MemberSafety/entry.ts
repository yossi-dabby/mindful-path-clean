import { Actor, ActorError } from 'base44:runtime/actors';

const validId = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(value);
const reasons = ['general_crisis', 'self_harm', 'suicide', 'overdose', 'immediate_danger'];

// Only the authenticated backend selects the room. Its queue covers all tabs
// and function instances. Check persisted records even after an actor restart.
export default class MemberSafety extends Actor {
  static callable = ['record'];
  pending = Promise.resolve();

  record(input, context) {
    const id = this.instanceId;
    if (context?.identity?.type !== 'service' || !validId(id)) throw new ActorError(403, 'Unavailable');
    if (!input || Object.keys(input).length !== 3 || !validId(input.conversation_id) ||
        !['chat', 'companion'].includes(input.surface) || !reasons.includes(input.reason_code) ||
        (input.surface === 'chat' && input.reason_code !== 'general_crisis')) {
      throw new ActorError(400, 'Invalid signal');
    }
    const run = this.pending.then(async () => {
      try {
        const { User, CrisisAlert } = this.client.asServiceRole.entities;
        const me = await User.get(id);
        if (me?.id !== id || typeof me.email !== 'string' || !me.email.trim() || me.disabled ||
            me.mp_adult_policy !== '2026-11-11' || me.mp_account_deletion_pending !== false) {
          throw new ActorError(403, 'Unavailable');
        }
        const key = { subject_user_id: id, surface: input.surface, reason_code: input.reason_code };
        const recent = await CrisisAlert.filter(key, '-created_date', 1);
        if (!Array.isArray(recent) || recent.length > 1 || recent.some(row =>
          !row?.id || Object.keys(key).some(k => row[k] !== key[k]) || !Number.isFinite(Date.parse(row.created_date)))) {
          throw new Error('Unexpected result');
        }
        if (recent.length && Date.now() - Date.parse(recent[0].created_date) < 60000) return { ok: true };
        await CrisisAlert.create({ ...key, user_email: me.email, conversation_id: input.conversation_id });
        return { ok: true };
      } catch (error) {
        if (error instanceof ActorError) throw error;
        throw new Error('Unavailable');
      }
    });
    this.pending = run.then(() => undefined, () => undefined);
    return run;
  }

  handleConnect(conn) { conn.reject(4003, 'Server calls only'); }
  handleMessage() {}
  handleClose() {}
  handleTick() {}
}
