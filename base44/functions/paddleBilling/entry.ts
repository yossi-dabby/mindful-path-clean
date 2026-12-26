import { createClientFromRequest } from 'npm:@base44/sdk@0.8.71';
import { read, sdk } from '../../shared/paddleRuntime.ts';
import { billing } from '../../shared/paddleHandlers.ts';
import type { Store } from '../../shared/paddleMirror.ts';

Deno.serve((req) => {
  const client = createClientFromRequest(req);
  return billing(req, {
    read, sdk,
    authenticate: () => client.auth.me(),
    store: () => client.asServiceRole.entities as unknown as Store,
    otherAccess: async (owner, email) => {
      const table = client.asServiceRole.entities.Subscription;
      const [owned, legacy] = await Promise.all([
        table.filter({ owner_user_id: owner, entitlement_active: true }, '-updated_date', 1),
        table.filter({ created_by: email, entitlement_active: true }, '-updated_date', 1),
      ]);
      return owned.length > 0 || legacy.length > 0;
    },
  });
});
