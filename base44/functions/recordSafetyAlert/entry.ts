import { createClientFromRequest } from 'npm:@base44/sdk@0.8.77';
import { handleSafetyAlert } from './handler.js';

export default function handler(req: Request) {
  return handleSafetyAlert(req, { createClientFromRequest });
}
