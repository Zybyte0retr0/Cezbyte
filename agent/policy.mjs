export const commands = {
  click:['ref'], double:['ref'], move:['ref'], type:['ref','text'], key:['ref','key'],
  scroll:['pixels'], navigate:['url'], open:['url'], switch:['tab'],
  wait:[], screenshot:[], done:['text']
};
export function web(value) {
  const u=new URL(value);
  if(!['http:','https:'].includes(u.protocol)||u.username||u.password||
     /(?:password|token|secret|api_key|session|auth|code)=/i.test(value) ||
     (u.protocol==='http:'&&!['localhost','127.0.0.1','[::1]'].includes(u.hostname)))
    throw Error('Use um endereço HTTPS sem credenciais.');
  return u;
}
export function protectedText(text) {
  return /(?:\d[ -]?){13,}|\b(?:sk-|ghp_|AIza)[\w-]{12,}|(?:senha|password|token|cvv|secret|api.key)\s*[:=]\s*\S+/i.test(text);
}
export function validate(a,page,tabs) {
  const invalid=()=>{throw Error('Comando inválido ou fora dos limites.');};
  if(!a||typeof a.action!=='string'||!Object.hasOwn(commands,a.action))invalid();
  let fields=commands[a.action];
  if(fields.includes('ref')&&a.ref===undefined&&['click','move','double'].includes(a.action)){
    fields=['x','y'];
    if(!Number.isInteger(a.x)||!Number.isInteger(a.y)||a.x<0||a.y<0||a.x>=page.width||a.y>=page.height)invalid();
  }
  if(Object.keys(a).some(k=>k!=='action'&&!fields.includes(k))||fields.some(k=>!Object.hasOwn(a,k)))invalid();
  if(a.ref!==undefined&&!page.elements.some(e=>e.ref===a.ref))invalid();
  if(a.text!==undefined&&(typeof a.text!=='string'||a.text.length>(a.action==='done'?6000:1000)||
      (a.action==='type'&&(!a.text||protectedText(a.text)||/[\x00-\x1f]/.test(a.text)))))invalid();
  if(a.key!==undefined&&!['Enter','ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Space'].includes(a.key))invalid();
  if(a.url!==undefined){
    if(typeof a.url!=='string'||a.url.length>2048)invalid();
    web(a.url);
  }
  if(a.tab!==undefined&&!tabs.has(a.tab))invalid();
  if(a.pixels!==undefined&&(!Number.isInteger(a.pixels)||!a.pixels||Math.abs(a.pixels)>2500))invalid();
  return a;
}
