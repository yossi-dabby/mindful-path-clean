import { createClientFromRequest } from 'npm:@base44/sdk@0.8.72';
import { billing, type Table } from '../../shared/creemTestHandlers.ts';

Deno.serve((req) => {
  const client = createClientFromRequest(req);
  return billing(req, {
    read: name => Deno.env.get(name), fetch,
    authenticate: () => client.auth.me(),
    store: () => client.asServiceRole.entities.CreemTestCheckout as unknown as Table,
    otherAccess: async user => {
      const table = client.asServiceRole.entities.Subscription;
      const found = await Promise.all([
        table.filter({ owner_user_id:user.id, entitlement_active:true }, '-updated_date', 1),
        table.filter({ created_by:user.email, entitlement_active:true }, '-updated_date', 1),
      ]);
      return found.some(rows => rows.length > 0);
    },
  });
});
