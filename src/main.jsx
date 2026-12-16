import React from 'react'
import ReactDOM from 'react-dom/client'
import App from '@/App.jsx'
import '@/index.css'
import '@/globals.css'
import '@/styles/botanical.css'
import '@/styles/android-safe-viewport.css'
import '@/styles/coach-responsive.css'
import '@/styles/crisis-support.css'
import '@/components/i18n/i18nConfig'

ReactDOM.createRoot(document.getElementById('root')).render(
  <App />
)

if (import.meta.env.DEV && location.hostname.endsWith('--b-ed21565.base44.app')) {
  const button=document.createElement('button')
  button.style.cssText='position:fixed;bottom:70px;right:30px;z-index:2147483646;background:white;color:black;border:2px solid teal;padding:8px'
  button.textContent='Check Test context'
  const runCheck=async data=>{
    button.disabled=true
    try {
      const {base44}=await import('@/api/base44Client')
      const res=await base44.functions.invoke('uploadAttachment',{probe:'file-path-qa', ...data})
      button.textContent=JSON.stringify(res.data?.result||'no result')
      if(res.data?.result==='Test reviewer ready') {
        const input=document.createElement('input');input.type='file';input.accept='image/jpeg'
        input.onchange=async()=>{
          const f=input.files[0]
          if(f?.name!=='board.jpg'||f.size!==74115)return
          const reader=new FileReader()
          reader.onload=()=>runCheck({file_name:f.name,file_type:f.type,file_base64:String(reader.result).split(',')[1]})
          reader.readAsDataURL(f)
        }
        button.onclick=()=>input.click()
        button.disabled=false
      }
    }catch(e){button.textContent='check error '+(e?.response?.status||e?.status||'client')}
  }
  button.onclick=()=>runCheck({})
  document.body.append(button)
}
