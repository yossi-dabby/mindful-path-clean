// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { it, vi, expect, beforeEach, afterEach } from 'vitest';
import AudioDraft from '../../src/components/media/AudioDraft.jsx';
vi.mock('../../src/lib/audioImport.js',async original=>({...await original(),normalizeAudio:async file=>file}));
let root,host,finish,transcribe;
const click = async id=>act(async()=>host.querySelector('[data-testid="'+id+'"]').click());
beforeEach(async()=>{
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  host=document.createElement('div');
  root=createRoot(host); finish=vi.fn(); transcribe=vi.fn(async()=>'QA');
  URL.createObjectURL=vi.fn(()=>'blob:audio'); URL.revokeObjectURL=vi.fn();
  await act(async()=>root.render(<AudioDraft label={k=>k} finish={finish} raw={new File(['fixture'],'demo.wav',{type:'audio/wav'})} transcribe={transcribe}/>));
});
afterEach(async()=>{ await act(async()=>root.unmount()); vi.unstubAllGlobals(); });
it('previews locally and revokes the URL on dismissal',async()=>{
  expect(host.querySelector('audio').controls).toBe(true);
  expect(transcribe).not.toHaveBeenCalled();
  await act(async()=>root.render(null));
  expect(finish).not.toHaveBeenCalled();
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:audio');
});
it('only attaches the file on confirmation',async()=>{
  await click('confirm-audio'); expect(transcribe).not.toHaveBeenCalled();
  expect(finish).toHaveBeenCalledWith(expect.objectContaining({name:'demo.wav'}),'');
});
it('uses explicit transcription and inserts text only',async()=>{
  await click('transcribe-audio'); expect(transcribe).toHaveBeenCalledOnce();
  expect(host.querySelector('textarea').value).toBe('QA');
  expect(finish).not.toHaveBeenCalled();
  await click('transcript-only'); expect(finish).toHaveBeenCalledWith(null,'QA');
});
it('retains the player on a provider failure and supports manual retry',async()=>{
  transcribe.mockRejectedValueOnce(Error('unavailable'));
  await click('transcribe-audio'); expect(host.querySelector('[role=alert]')).toBeTruthy();
  expect(host.querySelector('audio')).toBeTruthy(); expect(finish).not.toHaveBeenCalled();
  await click('transcribe-audio'); expect(transcribe).toHaveBeenCalledTimes(2);
});
it('does not send when offline',async()=>{
  vi.spyOn(navigator,'onLine','get').mockReturnValueOnce(false);
  await click('transcribe-audio');
  expect(transcribe).not.toHaveBeenCalled();
  expect(host.querySelector('[role=alert]').textContent).toBe('offline');
  vi.restoreAllMocks();
});

it.each([['he-IL','he'],['en_US','en'],['fr','fr'],['ja','']])('uses supported UI language %s as a selectable default',async(initialLanguage,expected)=>{
  const file = new File(['fixture'],'demo.wav',{ type:'audio/wav' });
  await act(async()=>root.render(<AudioDraft key={initialLanguage} initialLanguage={initialLanguage}
    label={k=>k} finish={finish} raw={file} transcribe={transcribe}/>));
  const select=host.querySelector('select');
  expect(select.options).toHaveLength(8);
  expect(select.value).toBe(expected);
  expect(transcribe).not.toHaveBeenCalled();
  await click('transcribe-audio');
  expect(transcribe).toHaveBeenCalledWith(file,expected || undefined);
  expect(host.querySelector('select')).toBeNull();
});
it('can switch spoken language or retry with automatic detection without attaching the file',async()=>{
  const select=host.querySelector('select');
  const choose=value=>act(async()=>{select.value=value;select.dispatchEvent(new Event('change',{bubbles:true}));});
  await choose('he');
  transcribe.mockRejectedValueOnce(Error('temporary'));
  await click('transcribe-audio');
  expect(transcribe.mock.calls[0][1]).toBe('he');
  await choose('');
  await click('transcribe-audio');
  expect(transcribe.mock.calls[1][1]).toBeUndefined();
  expect(finish).not.toHaveBeenCalled();
});

vi.mock('react-i18next',()=>({useTranslation:()=>({i18n:{language:'he'},t:key=>key})}));
const linkState=vi.hoisted(()=>({value:'pending'}));
vi.mock('../../src/hooks/usePrivateAttachmentUrl',()=>({
  usePrivateAttachmentUrl:(_,pending)=>linkState.value==='pending' ? pending : linkState.value,
}));
it('shows loading, playable and unavailable private audio without flashing a PDF error',async()=>{
  const {default:Media}=await import('../../src/components/PrivateAttachmentMedia.jsx');
  const render=async value=>{
    linkState.value=value;
    await act(async()=>root.render(<Media reference="mp-private:111111111111111111111111" as="audio" controls/>));
    expect(host.textContent).not.toContain('pdf_ui.unavailable');
  };
  await render('pending');
  expect(host.textContent).toContain('טוען את הקובץ');
  await render('https://example.invalid/audio.mp3');
  expect(host.querySelector('audio').controls).toBe(true);
  await render(null);
  expect(host.querySelector('audio')).toBeNull();
  expect(host.textContent).toContain('קובץ השמע אינו זמין');
});
