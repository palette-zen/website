(function(){
const form=document.querySelector('[data-contact-form]'); if(!form) return;
const cfg=window.PALETTE_ZEN_CONTACT||{};
const key=cfg.turnstileSiteKey||'';
const slot=document.getElementById('turnstile-slot');
const note=document.getElementById('contact-setup-note');
const submit=document.getElementById('contact-submit');
const status=document.getElementById('contact-status');
const started=document.getElementById('startedAt');
started.value=String(Date.now());
let widgetId=null, token='', attempts=0;
const de=document.documentElement.lang==='de';
function setStatus(msg,ok){status.textContent=msg;status.className='form-status show '+(ok?'ok':'err');}
function clearStatus(){status.textContent='';status.className='form-status';}
function ready(){return key && !key.includes('PASTE_');}
submit.disabled=true;
function tryRender(){
  if(!ready()){
    note.classList.remove('hidden');
    setStatus(de?'Der Bot-Schutz ist noch nicht konfiguriert.':'Bot protection is not configured yet.',false);
    return;
  }
  note.classList.add('hidden');
  if(window.turnstile && slot && widgetId===null){
    widgetId=window.turnstile.render(slot,{
      sitekey:key,
      theme:'light',
      size:'flexible',
      callback:function(t){token=t; submit.disabled=false; clearStatus();},
      'expired-callback':function(){token=''; submit.disabled=true;},
      'timeout-callback':function(){token=''; submit.disabled=true;},
      'error-callback':function(){token=''; submit.disabled=true; setStatus(de?'Der Bot-Schutz konnte nicht geladen werden. Bitte die Seite neu laden.':'The bot check could not load. Please reload the page.',false);}
    });
    return;
  }
  if(!window.turnstile){
    attempts++;
    if(attempts<40) setTimeout(tryRender,250);
    else setStatus(de?'Der Bot-Schutz konnte nicht geladen werden. Bitte die Seite neu laden.':'The bot check could not load. Please reload the page.',false);
  }
}
tryRender();
form.addEventListener('submit',async(e)=>{
  e.preventDefault(); clearStatus();
  if(!ready()){setStatus(de?'Der Bot-Schutz ist noch nicht konfiguriert.':'Bot protection is not configured yet.',false);return;}
  if(!token){setStatus(de?'Bitte den Bot-Schutz abschließen.':'Please complete the bot check.',false);return;}
  const fd=new FormData(form);
  submit.disabled=true;
  const payload={name:fd.get('name'),email:fd.get('email'),topic:fd.get('topic'),message:fd.get('message'),website:fd.get('website'),startedAt:fd.get('startedAt'),turnstileToken:token};
  try{
    const res=await fetch('/api/contact',{method:'POST',headers:{'content-type':'application/json','accept':'application/json'},body:JSON.stringify(payload)});
    const data=await res.json().catch(()=>({}));
    if(!res.ok) throw new Error(data.error|| (de?'Nachricht konnte nicht gesendet werden.':'Message could not be sent.'));
    setStatus(de?'Gesendet. Deine Nachricht ist im Palette-Zen-Universum angekommen.':'Sent. Your message has entered the Palette Zen universe.',true);
    if(typeof window.pzTrack==='function') window.pzTrack('generate_lead',{lead_source:'contact_form',topic:String(payload.topic||'other'),language:de?'de':'en',form_id:'contact_form'});
    form.reset(); started.value=String(Date.now()); token='';
    if(window.turnstile && widgetId!==null) window.turnstile.reset(widgetId);
  }catch(err){
    setStatus(err.message|| (de?'Nachricht konnte nicht gesendet werden.':'Message could not be sent.'),false);
    token='';
    if(window.turnstile && widgetId!==null) window.turnstile.reset(widgetId);
  }finally{submit.disabled=true;}
});
})();
