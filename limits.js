/* Local-only recognition of explicit plan-limit notices; no private API. */
(function(g){
 const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
 const reached=/(?:\b(?:limit(?:s)? (?:reached|hit|exceeded)|(?:reached|hit|used up) (?:your |the )?(?:[\w -]{0,45} )?limit(?:s)?|(?:limite|limites)(?: (?:de |da |do )?[\w -]{1,35})? (?:atingido[s]?|alcancado[s]?|esgotado[s]?)|(?:atingiu|alcancou|esgotou) (?:o |seu |os )?(?:[\w -]{0,45} )?limite[s]?)\b)/;
 const reset=/(?:\breset(?:s|ting)?(?:\s+(?:at|on|in))?|\b(?:redefinid[oa]s?|renovad[oa]s?|reiniciad[oa]s?|renova|reinicia|redefine|reset[a-z]*)(?:\s+(?:as|em|no|na|a))?|\b(?:try again|continuing automatically|available again)(?:\s+at)?|\b(?:tente novamente|disponivel novamente)(?:\s+as)?)[\s:–—-]+(.+)/;
 const weekdays=['sun|sunday|domingo','mon|monday|segunda(?:-feira)?','tue|tues|tuesday|terca(?:-feira)?','wed|wednesday|quarta(?:-feira)?','thu|thur|thurs|thursday|quinta(?:-feira)?','fri|friday|sexta(?:-feira)?','sat|saturday|sabado'];
 function parse(text,now=Date.now()){
  const s=fold(text);if(s.length>650||!reached.test(s)||/\b(?:approaching|almost|near|rate limit|context limit|length limit|limite de contexto|limite de comprimento|limite de taxa|perto do limite)\b/.test(s))return null;
  const kind=/\b(?:weekly|semanal|semanais)\b/.test(s)?(/\bopus\b/.test(s)?'weekly-opus':/\bsonnet\b/.test(s)?'weekly-sonnet':/\bfable\b/.test(s)?'weekly-fable':'weekly'):/\b(?:5[- ]hour|5 horas|five[- ]hour|session|sessao)\b/.test(s)?'session':'usage';
  const m=s.match(reset);if(!m)return null;const tail=m[1];let at=0;
  // Relative countdown: only an explicitly stated duration, never infer five hours.
  const rel=tail.match(/^(?:(\d+)\s*(?:days?|dias?|d)\b\s*)?(?:(\d+)\s*(?:hours?|hrs?|horas?|h)\b\s*)?(?:(\d+)\s*(?:minutes?|mins?|minutos?|m)\b)?/);
  if(rel&&rel[0].trim()){at=now+(Number(rel[1]||0)*1440+Number(rel[2]||0)*60+Number(rel[3]||0))*60000;}
  else {
   const iso=tail.match(/^\d{4}-\d{2}-\d{2}t\d{2}:\d{2}(?::\d{2})?(?:z|[+-]\d{2}:\d{2})\b/i);
   if(iso)at=Date.parse(iso[0]);else{
    const clock=tail.match(/\b(\d{1,2}):(\d{2})\s*(a\.?m\.?|p\.?m\.?)?/);if(!clock)return null;
    const prefix=tail.slice(0,clock.index).trim();const after=tail.slice(clock.index+clock[0].length);
    if(/^(?:\s*\(?\s*(?:utc|gmt|[a-z]{2,4}t)\b|\s*[+-]\d{2}:?\d{2})/i.test(after)||/\d/.test(prefix))return null;
    const day=weekdays.findIndex(w=>new RegExp('^(?:'+w+')[, .]*$').test(prefix));const tomorrow=/^(?:tomorrow|amanha)[, ]*$/.test(prefix);if(prefix&&day<0&&!tomorrow&&!/^(?:today|hoje)[, ]*$/.test(prefix))return null;
    if(kind.startsWith('weekly')&&day<0&&!tomorrow&&!prefix)return null;
    let h=+clock[1],min=+clock[2];const mer=clock[3];if(min>59||h>23||mer&&(h<1||h>12))return null;if(mer)h=h%12+(mer[0]==='p'?12:0);
    const d=new Date(now);d.setHours(h,min,0,0);if(day>=0){let delta=(day-d.getDay()+7)%7;if(!delta&&+d<=now)delta=7;d.setDate(d.getDate()+delta);}else if(tomorrow)d.setDate(d.getDate()+1);else if(+d<=now&&!prefix)d.setDate(d.getDate()+1);at=+d;
   }
  }
  if(!Number.isFinite(at)||at<=now||at-now>8*86400000||kind==='session'&&at-now>6*3600000)return null;
  return {kind,at,key:s.replace(/\d+\s*(?:hours?|hrs?|horas?|minutes?|mins?|minutos?|[hm])\b/g,'#').slice(0,300)};
 }
 function scan(doc,now=Date.now()){
  const out=new Map();const nodes=doc.querySelectorAll('[role="alert"],[role="status"],[aria-live],[data-testid*="limit" i],[data-testid*="usage" i],main p,main span,main div');
  for(const e of Array.from(nodes).slice(-3500)){if(!e.getClientRects().length||e.closest('[hidden],[aria-hidden="true"],pre,code,textarea,[contenteditable="true"],[data-message-author-role],[data-testid="user-message"],[data-testid="assistant-message"],nav'))continue;
   if(e.childElementCount>4)continue;const t=e.innerText||e.textContent||'';const r=parse(t,now);if(r&&!out.has(r.kind))out.set(r.kind,r);}
  return [...out.values()];
 }
 g.CezLimits={parse,scan};
})(globalThis);
