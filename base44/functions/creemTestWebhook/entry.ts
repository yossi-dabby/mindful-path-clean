import { createClientFromRequest } from 'npm:@base44/sdk@0.8.72';
import { webhook, type Table } from '../../shared/creemTestHandlers.ts';

Deno.serve((req) => webhook(req, {
  read: name => Deno.env.get(name), fetch,
  store: () => createClientFromRequest(req).asServiceRole.entities.CreemTestCheckout as unknown as Table,
}));
