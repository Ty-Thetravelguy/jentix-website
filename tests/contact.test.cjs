// No real email or CRM requests: exercise the production delivery script.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const code=html.match(/<script id="contact-delivery">([\s\S]*?)<\/script>/)[1];
const enquiry={name:'  Alex Example  ',email:'alex@example.invalid',company:'Website test',phone:'',role:'',message:'Test enquiry',aG9uZXlwb3Q:''};
function setup({sdk=true,captcha='verified',valid=true,values={},send=()=>Promise.resolve(),postError=false}={}){
 let submit,reset=0,requests=0,nextTimer=0;
 const button={disabled:true,textContent:'Request a demo'},note={style:{}},posts=[],timers=new Map(),events={};
 const form={values:{...enquiry,...values},querySelector:()=>button,reportValidity:()=>valid,reset(){reset++},
  setAttribute(){},removeAttribute(){},addEventListener(name,handler){submit=handler}};
 const window={grecaptcha:{getResponse:()=>captcha,reset(){}},addEventListener:(name,handler)=>events[name]=handler};
 if(sdk)window.emailjs={init(){},sendForm(service,template,target){
  assert.equal(service,'service_f71as1r');assert.equal(template,'template_xdidmsf');assert.equal(target,form);requests++;return send();
 }};
 function HTMLFormElement(){}
 HTMLFormElement.prototype.submit=function(){if(postError)throw new Error('Navigation blocked');posts.push(this)};
 const document={getElementById:id=>id==='contact-form'?form:note,body:{appendChild(){}},
  createElement(tag){return tag==='form'?{fields:[],setAttribute(){},appendChild(input){this.fields.push(input)},remove(){this.removed=true}}:{}}};
 vm.runInNewContext(code,{document,window,Promise,HTMLFormElement,FormData:class{constructor(f){this.values=f.values}get(key){return this.values[key]??null}},
  setTimeout(fn){timers.set(++nextTimer,fn);return nextTimer},clearTimeout(id){timers.delete(id)}});
 return {button,note,form,posts,events,submit:()=>submit({preventDefault(){}}),
  timeout(){for(const fn of timers.values())fn()},get reset(){return reset},get requests(){return requests}};
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));

test('a missing, rejecting or throwing email SDK cannot prevent CRM submission',async()=>{
 for(const options of [{sdk:false},{send:()=>Promise.reject(new Error('Disconnected'))},{send:()=>{throw new Error('SDK error')}}]){
  const p=setup(options);p.submit();await settle();
  assert.equal(p.posts.length,1);assert.equal(p.reset,0);assert.match(p.note.textContent,/Saving/);
 }
});
test('invalid, blank, spam or unverified enquiries call neither service',async()=>{
 for(const options of [{valid:false},{captcha:''},{values:{name:'   '}},{values:{aG9uZXlwb3Q:'spam'}}]){
  const p=setup(options);p.submit();await settle();
  assert.equal(p.requests,0);assert.equal(p.posts.length,0);assert.equal(p.reset,0);assert.equal(p.button.disabled,false);
 }
});
test('duplicate clicks send one email and one native POST with complete mapped data',async()=>{
 let complete;const pending=new Promise(resolve=>complete=resolve);
 const p=setup({send:()=>pending,values:{phone:'+44 7700 900000',role:'Director',message:'Hotels & reporting\nSecond line'}});
 p.submit();p.submit();await settle();assert.equal(p.requests,1);assert.equal(p.posts.length,0);
 complete();await settle();
 assert.equal(p.posts.length,1);assert.equal(p.reset,0);assert.equal(p.button.disabled,true);
 const target=p.posts[0],fields=Object.fromEntries(target.fields.map(i=>[i.name,i.value]));
 assert.equal(target.action,'https://crm.zoho.eu/crm/WebToLeadForm');assert.equal(target.method,'POST');
 assert.equal(fields['Last Name'],'Alex Example');assert.equal(fields.Email,enquiry.email);
 assert.equal(fields.Company,enquiry.company);assert.equal(fields.Phone,'+44 7700 900000');assert.equal(fields.Designation,'Director');
 assert.equal(fields.Description,'Hotels & reporting\nSecond line');assert.equal(fields.returnURL,'https://jentix.io/thanks.html');
 assert.equal(fields.actionType,'TGVhZHM=');assert.equal(fields.aG9uZXlwb3Q,'');
 assert(!('g-recaptcha-response' in fields));assert(!('name' in fields));
});
test('a stalled notification times out; late email completion cannot submit twice',async()=>{
 let complete;const p=setup({send:()=>new Promise(resolve=>complete=resolve)});
 p.submit();await settle();p.timeout();await settle();assert.equal(p.posts.length,1);
 complete();await settle();assert.equal(p.posts.length,1);assert.equal(p.reset,0);
});
test('blocked CRM navigation preserves values and offers a retry without claiming success',async()=>{
 const p=setup({postError:true});p.submit();await settle();
 assert.equal(p.posts.length,0);assert.equal(p.reset,0);assert.equal(p.button.disabled,false);
 assert.match(p.note.textContent,/could not confirm/);assert.equal(p.form.values.message,enquiry.message);
});
test('Back restores the form and captcha state without discarding the original enquiry',async()=>{
 const p=setup();p.submit();await settle();p.events.pageshow({persisted:true});
 assert.equal(p.posts[0].removed,true);assert.equal(p.button.disabled,false);assert.equal(p.reset,0);
 assert.equal(p.form.values.email,enquiry.email);assert.equal(p.note.textContent,'');
});
