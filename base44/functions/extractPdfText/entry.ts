import { createClientFromRequest } from 'npm:@base44/sdk@0.8.67';
import { handleExtractPdfText } from './handler.js';

Deno.serve((req) => handleExtractPdfText(req, { createClientFromRequest }));
