import { createClientFromRequest } from 'npm:@base44/sdk@0.8.67';
import { handlePrivateAttachment } from './handler.js';

export default async function(req: Request): Promise<Response> {
  if(req.method==="GET" && new URL(req.url).searchParams.get('qa13_health')==='1') return Response.json({probe:'qa13-test', test: req.headers.get("X-Data-Env")==="dev"});
  if (req.headers.get("X-Data-Env") !== "dev") return new Response(null, {status: 403, headers:{'X-QA13-Branch':'wrong-env'}});
  const res = await handlePrivateAttachment(req, { createClientFromRequest, downloadBase:'https://test-only-file-relay-isolated-qa13.up.railway.app/api/private-attachments/{id}/attachment.{ext}' });
  res.headers.set('X-QA13-Branch','qa13-test');
  return res;
}