import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { handleProviderErasure } from './handler.js';
export default async function handler(req: Request) {
  return handleProviderErasure(req, { createClientFromRequest });
}
