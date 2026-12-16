import { createClientFromRequest } from 'npm:@base44/sdk@0.8.67';
import { handlePrivateAttachment } from './handler.js';
const checks:Record<string,string> = {"sheet.jpg":"374742c99ec6d63239347fe13d14f48aefbb9f9b58dfc5f67e09aa18c8be5a6b","agenda.pdf":"4a8b134cc2eaa3fc19b4dadfd2fb37c05f9f221aad84b84da1bdc12acb6bd975","speech.mp3":"5954a5da6b4e8ca8fb06510a1644e5e30da713fe18df303589232cef2fccc90a"};
const origin='https://test-only-file-relay-isolated-qa13.up.railway.app';
export default async function(req: Request): Promise<Response> {
  if (req.headers.get("X-Data-Env") !== "dev") return new Response(null,{status:403});
  const original = await handlePrivateAttachment(req, {createClientFromRequest,downloadBase:origin+'/api/private-attachments/{id}/attachment.{ext}'});
  if (req.method!=="POST"||!original.ok) return original;
  const data=await original.json();
  const signed=new URL(data.file_url);
  if (signed.searchParams.get('data_env')!=='dev' || !Object.hasOwn(checks,data.name)) return new Response(null,{status:403});
  // QA harness only. Dispatch the signed GET using the same Test environment.
  const testClient=createClientFromRequest(req);
  const read=await handlePrivateAttachment(new Request(signed,{method:'GET',headers:{'X-Data-Env':'dev'}}),{createClientFromRequest:()=>testClient});
  const fail=(status:string)=>Response.json({...data,qa13:status},{headers:{'Cache-Control':'no-store'}});
  if(!read.ok)return fail('vault-'+read.status);
  const bytes=await read.arrayBuffer();
  const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  if(actual!==checks[data.name]) return fail('mismatch');
  const registration=await fetch(origin+'/qa13/fixture',{method:'POST',body:bytes,redirect:'manual',signal:AbortSignal.timeout(9000)});
  if(!registration.ok)return fail('stage-'+registration.status);
  const info=await registration.json();
  if(typeof info.path!=='string'||!info.path.startsWith('/api/private-attachments/'))return fail('path-error');
  return Response.json({...data,qa13:'matched',file_url:origin+info.path,expires_in:240},{headers:{'Cache-Control':'no-store'}});
}
