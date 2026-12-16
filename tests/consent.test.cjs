// Run with: node --test tests/consent.test.cjs
// No browser or network requests: exercise the production consent script in a VM.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.join(__dirname,'..');
const pages=['index.html','features.html','about.html','privacy.html'];
const html=pages.map(p=>fs.readFileSync(path.join(root,p),'utf8'));
const extract=s=>s.match(/<script id="marketing-consent">([\s\S]*?)<\/script>/)[1];
const code=extract(html[0]);
const key='jentix-marketing-consent-v1';
const now=1800000000000;
const record=(analytics,expires=now+86400000)=>JSON.stringify({version:1,analytics,expires});

function page({stored,hostname='jentix.io',pathname='/',protocol='https:',blocked=false}={}){
 const storage=new Map(stored?[[key,stored]]:[]),requests=[],cookies=[],timers=new Map();
 const nodes={},events={},docEvents={},calls=[];
 let time=now,id=0,collecting=false;
 const node=name=>({hidden:true,textContent:'',handlers:{},
  addEventListener(type,fn){this.handlers[type]=fn},
  focus(){document.activeElement=this},
  contains(other){return other===nodes.cookieAccept||other===nodes.cookieReject}
 });
 for(const name of ['cookieBanner','cookieTitle','cookieChoice','cookieClose','cookieAccept','cookieReject','settings'])nodes[name]=node(name);
 const document={activeElement:null,visibilityState:'visible',
  getElementById:name=>nodes[name],querySelectorAll:()=>[nodes.settings],
  createElement:()=>({}),head:{appendChild:tag=>requests.push(tag)},
  addEventListener:(type,fn)=>docEvents[type]=fn,
  set cookie(value){cookies.push(value)}
 };
 const window={addEventListener:(type,fn)=>events[type]=fn};
 const localStorage={
  getItem(k){if(blocked)throw Error('Blocked');return storage.get(k)||null},
  setItem(k,v){if(blocked)throw Error('Blocked');storage.set(k,v)},
  removeItem(k){if(blocked)throw Error('Blocked');storage.delete(k)}
 };
 vm.runInNewContext(code,{window,document,localStorage,sessionStorage:{removeItem(){}},
  location:{hostname,pathname,protocol},Date:{now:()=>time},
  setTimeout(fn,delay){assert(delay>0&&delay<=2147483647);timers.set(++id,{fn,delay});return id},
  clearTimeout(id){timers.delete(id)}
 });
 return {nodes,requests,cookies,storage,events,calls,window,timers,
  click(name){document.activeElement=nodes[name];nodes[name].handlers.click()},
  tick(ms){time+=ms;const pending=[...timers.values()];timers.clear();pending.forEach(t=>t.fn())},
  // A remote SDK processes queued commands only when its download completes.
  loadSDK(){const queued=window.clarity.q||[];collecting=true;
   window.clarity=(...args)=>{calls.push(args);if(args[0]==='stop')collecting=false;if(args[0]==='start')collecting=true};
   queued.forEach(args=>window.clarity(...args));
  },
  get collecting(){return collecting}
 };
}

test('all four self-contained pages share the same consent code, controls and styling',()=>{
 const css=s=>s.match(/\/\* Marketing website cookie controls \*\/([\s\S]*?)@media\(max-width:480px\)\{[^\n]+/)[0];
 for(const source of html){
  assert.equal(extract(source),code);assert.equal(css(source),css(html[0]));
  assert(source.includes('data-cookie-settings hidden>Cookie settings'));
  assert(!source.includes('ntToast'));assert(!source.includes('No cookies. No trackers.'));
  for(const [,attributes,body] of source.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)){
   if(!attributes.includes('application/ld+json'))new vm.Script(body);
  }
 }
 assert(html[0].includes('id="contact-form" data-clarity-mask="true"'));
 assert(!fs.readFileSync(path.join(root,'card/index.html'),'utf8').includes('clarity.ms'));
});
test('new visitor and rejection make no analytics request, and rejection persists',()=>{
 const p=page();assert.equal(p.nodes.cookieBanner.hidden,false);assert.equal(p.requests.length,0);
 assert.equal(p.window.clarity,undefined);
 p.click('cookieReject');assert.equal(p.requests.length,0);assert.equal(p.nodes.cookieBanner.hidden,true);
 const next=page({stored:p.storage.get(key),pathname:'/features.html'});
 assert.equal(next.requests.length,0);assert.equal(next.nodes.cookieBanner.hidden,true);
});
test('acceptance loads once, grants analytics only and persists across pages',()=>{
 const p=page();p.click('cookieAccept');
 assert.equal(p.requests.length,1);assert.equal(p.requests[0].src,'https://www.clarity.ms/tag/zu4b9jlxh5');
 const [method,consent]=p.window.clarity.q[0];assert.equal(method,'consentv2');
 assert.equal(consent.analytics_Storage,'granted');assert.equal(consent.ad_Storage,'denied');
 p.events.pageshow();p.click('settings');p.click('cookieAccept');assert.equal(p.requests.length,1);
 const next=page({stored:p.storage.get(key),pathname:'/privacy.html'});assert.equal(next.requests.length,1);
});
test('withdrawal stops recording, clears only analytics cookies, and can be reversed',()=>{
 const p=page({stored:record('accepted')});p.loadSDK();assert.equal(p.collecting,true);
 p.click('settings');assert.equal(p.nodes.cookieBanner.hidden,false);
 p.click('cookieReject');assert.equal(p.collecting,false);
 assert(p.cookies.some(c=>c.startsWith('_clck=; Max-Age=0')));
 assert(p.cookies.some(c=>c.startsWith('_clsk=; Max-Age=0')));
 assert(p.cookies.every(c=>/^_cl(ck|sk)=; Max-Age=0/.test(c)));
 assert.equal(p.calls.at(-1)[0],'stop');
 p.click('settings');p.click('cookieAccept');assert.equal(p.collecting,true);assert.equal(p.requests.length,1);
});
test('withdrawal during SDK download removes pending grants and stops on arrival',()=>{
 const p=page();p.click('cookieAccept');p.click('settings');p.click('cookieReject');p.loadSDK();
 assert.equal(p.collecting,false);assert.deepEqual(p.calls.map(c=>c[0]),['stop']);
});
test('another tab can revoke consent or clear preferences',()=>{
 const p=page({stored:record('accepted')});p.loadSDK();
 p.storage.set(key,record('rejected'));p.events.storage({key});assert.equal(p.collecting,false);
 p.storage.clear();p.events.storage({key:null});assert.equal(p.nodes.cookieBanner.hidden,false);
});
test('consent expires during a visit and on browser back navigation',()=>{
 const p=page({stored:record('accepted',now+1000)});p.loadSDK();p.tick(1001);
 assert.equal(p.collecting,false);assert.equal(p.nodes.cookieBanner.hidden,false);
 const q=page({stored:record('accepted')});q.loadSDK();q.storage.set(key,record('accepted',now-1));q.events.pageshow();
 assert.equal(q.collecting,false);
});
test('missing, corrupt, expired, unknown and blocked storage all keep analytics off',()=>{
 for(const stored of [undefined,'broken','null',record('accepted',now-1),record('accepted',now+181*86400000),record('unknown'),'{"version":2,"analytics":"accepted"}']){
  const p=page({stored});assert.equal(p.requests.length,0);assert.equal(p.nodes.cookieBanner.hidden,false);
 }
 const p=page({blocked:true});p.click('cookieAccept');assert.equal(p.requests.length,0);
 assert.match(p.nodes.cookieChoice.textContent,/could not save/);
});
test('application, business card, unrelated hosts and local previews never load analytics',()=>{
 for(const options of [{hostname:'app.jentix.io'},{hostname:'jentix.co.uk'},{hostname:'jentix.io.example.com'},
  {hostname:'localhost',protocol:'http:'},{pathname:'/card/'},{pathname:'/app/'},{protocol:'http:'}]){
  const p=page({...options,stored:record('accepted')});p.click('cookieAccept');assert.equal(p.requests.length,0);
 }
 for(const pathname of ['/','/index.html','/features.html','/about.html','/privacy.html']){
  assert.equal(page({hostname:'www.jentix.io',pathname,stored:record('accepted')}).requests.length,1);
 }
});
