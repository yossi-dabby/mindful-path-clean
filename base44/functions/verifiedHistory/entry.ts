import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { verifiedHistory } from './handler.js';

export default function handler(req: Request) {
  return verifiedHistory(req, { createClientFromRequest, read: name => Deno.env.get(name) });
}
