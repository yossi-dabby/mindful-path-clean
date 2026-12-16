import { createClientFromRequest } from 'npm:@base44/sdk@0.8.67';
import { handlePrivateAttachment } from './handler.js';

export default async function(req: Request): Promise<Response> {
  const res=await handlePrivateAttachment(req, { createClientFromRequest });
  if(req.method!=='POST'||!res.ok||req.headers.get('X-Data-Env')!=='dev')return res;
  const data=await res.clone().json();
  if(!['agenda.pdf','sheet.jpg','speech.mp3'].includes(data.name))return res;
  const url=new URL(data.file_url);
  if(url.hostname!=='mindful-path-production-7704.up.railway.app'||url.searchParams.get('data_env')!=='dev')return res;
  const upstream=new URL("https://mindful-path-75aeaf7d.base44.app/functions/uploadAttachment");
  upstream.searchParams.set('token',url.searchParams.get('token')||'');
  upstream.searchParams.set('attachment',url.searchParams.get('attachment')||'');
  const client=createClientFromRequest(req);
  const check=async(res:Response)=>{
    if(res.ok){await res.arrayBuffer();return String(res.status);}
    const e=await res.json().catch(()=>({}));
    const reason=['Access link is invalid or expired','Access link is unavailable','Private file is unavailable','Private file service is unavailable','Unauthorized'].indexOf(e?.error);
    return res.status+'v'+reason;
  };
  const sdkUrl=new URL("https://base44.app/api/apps/69504b725a07f5aa75aeaf7d/functions/uploadAttachment");
  sdkUrl.search = upstream.search;
  const info=await Promise.all([
      fetch(sdkUrl,{headers:{'X-App-Id':'69504b725a07f5aa75aeaf7d','X-Data-Env':'dev'},redirect:'manual',signal:AbortSignal.timeout(10000)}).then(check).catch(()=>'offline'),
      handlePrivateAttachment(new Request(url,{headers:{'X-Data-Env':'dev'}}),{createClientFromRequest:()=>client}).then(check).catch(()=>'offline'),
      fetch(upstream,{headers:{'X-Data-Env':'dev'},redirect:'manual',signal:AbortSignal.timeout(10000)}).then(check).catch(()=>'offline'),
      fetch(url,{redirect:'manual',signal:AbortSignal.timeout(10000)}).then(check).catch(()=>'offline')
  ]);
  return Response.json({...data,qa13:data.name+" "+info.join("/")},{headers:{'Cache-Control':'no-store'}});
}
