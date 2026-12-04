function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}})}
function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function clean(s,max){return String(s||'').trim().slice(0,max)}
const EMAIL_RE=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TOPICS={'reader':'Reader question','book':'Book idea','partnership':'Partnership','giving-back':'Giving Back','press':'Press','other':'Other'};

export default {async fetch(request,env){
  const url=new URL(request.url);
  if(url.pathname==='/api/contact'){
    if(request.method!=='POST') return json({error:'Method not allowed'},405);
    const origin=request.headers.get('origin');
    if(origin){try{if(new URL(origin).host!==url.host)return json({error:'Invalid origin'},403)}catch{return json({error:'Invalid origin'},403)}}

    // Required server-side values. Never place the API key or Turnstile secret in public files.
    if(!env.TURNSTILE_SECRET || !env.RESEND_API_KEY || !env.CONTACT_TO){
      console.error('Missing contact form environment variables');
      return json({error:'Contact form is not fully configured yet.'},503);
    }

    let body; try{body=await request.json()}catch{return json({error:'Invalid request'},400)}
    const name=clean(body.name,80), email=clean(body.email,254), topic=clean(body.topic,40), message=clean(body.message,4000), hp=clean(body.website,200), token=clean(body.turnstileToken,2048);
    const startedAt=Number(body.startedAt||0), age=Date.now()-startedAt;

    // Honeypot: pretend success so bots do not learn what triggered the block.
    if(hp) return json({ok:true});
    if(!startedAt || age<2500 || age>7200000) return json({error:'Please reload the page and try again.'},400);
    if(name.length<2 || !EMAIL_RE.test(email) || message.length<10) return json({error:'Please check the form fields.'},400);
    if(!Object.prototype.hasOwnProperty.call(TOPICS,topic)) return json({error:'Invalid topic.'},400);

    // Validate Cloudflare Turnstile server-side.
    const ip=request.headers.get('CF-Connecting-IP')||'';
    let check;
    try{
      const verify=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{
        method:'POST',headers:{'content-type':'application/json'},
        body:JSON.stringify({secret:env.TURNSTILE_SECRET,response:token,remoteip:ip})
      });
      check=await verify.json();
    }catch(e){
      console.error('Turnstile verification request failed',e);
      return json({error:'Bot check could not be verified. Please try again.'},502);
    }
    if(!check.success){
      console.error('Turnstile rejected token',check['error-codes']||[]);
      return json({error:'Bot check failed. Please try again.'},400);
    }
    const expected=(env.TURNSTILE_EXPECTED_HOSTS||'palette-zen.com,www.palette-zen.com').split(',').map(x=>x.trim()).filter(Boolean);
    if(expected.length && check.hostname && !expected.includes(check.hostname)) return json({error:'Bot check hostname mismatch.'},400);

    // Build the transactional notification. The visitor's address is Reply-To,
    // so replying in Gmail responds directly to the person who submitted the form.
    const subject=`[Palette Zen] ${TOPICS[topic]} — ${name}`;
    const text=`Palette Zen contact form\n\nName: ${name}\nEmail: ${email}\nTopic: ${TOPICS[topic]}\n\n${message}\n\nSent from ${url.origin}`;
    const html=`<h2>Palette Zen contact form</h2><p><strong>Name:</strong> ${esc(name)}<br><strong>Email:</strong> ${esc(email)}<br><strong>Topic:</strong> ${esc(TOPICS[topic])}</p><p>${esc(message).replace(/\n/g,'<br>')}</p><hr><p style="color:#666">Sent from ${esc(url.origin)}</p>`;
    const fromAddress=clean(env.CONTACT_FROM||'Palette Zen Website <contact@send.palette-zen.com>',320);

    let sendRes, sendData;
    try{
      sendRes=await fetch('https://api.resend.com/emails',{
        method:'POST',
        headers:{
          'authorization':`Bearer ${env.RESEND_API_KEY}`,
          'content-type':'application/json'
        },
        body:JSON.stringify({
          from:fromAddress,
          to:[clean(env.CONTACT_TO,254)],
          reply_to:email,
          subject,
          text,
          html,
          tags:[{name:'source',value:'palette_zen_contact'}]
        })
      });
      sendData=await sendRes.json().catch(()=>null);
    }catch(e){
      console.error('Resend request failed',e);
      return json({error:'The message could not be delivered right now. Please try again later.'},502);
    }

    if(!sendRes.ok || !sendData || !sendData.id){
      console.error('Resend rejected send',sendRes.status,sendData);
      return json({error:'The message could not be delivered right now. Please try again later.'},502);
    }

    console.log('Palette Zen contact delivered to Resend',sendData.id);
    return json({ok:true});
  }
  return env.ASSETS.fetch(request);
}};
