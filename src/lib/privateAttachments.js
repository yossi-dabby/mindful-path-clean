export const isPrivateAttachmentRef = (value) => typeof value === 'string' && /^mp-private:[a-f0-9]{24}$/i.test(value);

function resultData(result) {
  const data = result?.data ?? result;
  if (!isPrivateAttachmentRef(data?.file_ref) || !/^https:\/\//.test(data?.file_url || '')) {
    throw new Error('Private file service is unavailable');
  }
  if (import.meta.env.DEV && location.hostname.endsWith("--b-ed21565.base44.app")) {
    const u=new URL(data.file_url);
    const route=u.hostname === "mindful-path-production-7704.up.railway.app" ? "PUBLISHED" : "OTHER";
    const label=route+" "+(u.searchParams.get("data_env")==="dev"?"test":"no-test");
    let flag=document.getElementById("file-qa13-marker");
    if (!flag) {
      flag=document.createElement('output');
      flag.id="file-qa13-marker";
      document.body.append(flag);
      flag.style.cssText='position:fixed;bottom:75px;left:2px;z-index:2147483646;font-size:12px;background:#fff;color:#000;pointer-events:none';
    }
    flag.textContent="File route "+label+" "+(data.qa13||"no-code");
    if(route==="PUBLISHED" && u.searchParams.get("data_env")==="dev") {
      fetch(u.href,{method:"HEAD",credentials:"omit",cache:"no-store"}).then(r=>flag.textContent+=" HTTP"+r.status,()=>flag.textContent+=" HEAD error");
    }
  }
  return data;
}

export async function uploadPrivateAttachment(base44, file) {
  return resultData(await base44.functions.invoke('uploadAttachment', { file }));
}

export async function resolvePrivateAttachment(base44, reference) {
  if (!isPrivateAttachmentRef(reference)) throw new Error('An owned file reference is required');
  const data = resultData(await base44.functions.invoke('uploadAttachment', { action: 'resolve', file_ref: reference }));
  if (data.file_ref !== reference) throw new Error('Private file reference mismatch');
  return data;
}
