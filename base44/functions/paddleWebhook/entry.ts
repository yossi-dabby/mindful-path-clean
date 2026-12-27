import { createClientFromRequest } from 'npm:@base44/sdk@0.8.71';
import { read, sdk } from '../../shared/paddleRuntime.ts';
import { webhook } from '../../shared/paddleHandlers.ts';
import type { Store } from '../../shared/paddleMirror.ts';

Deno.serve((req) => webhook(req, {
  read, sdk, store: () => createClientFromRequest(req).asServiceRole.entities as unknown as Store,
}));
