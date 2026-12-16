// Exercise keyboard navigation and spoken slider feedback without network calls.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const pages=['index.html','features.html','about.html','privacy.html'];
const sources=pages.map(name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8'));
const navigation=source=>source.match(/\(function\(\)\{\n var h=document.getElementById\('hdr'\)[\s\S]*?\n\}\)\(\);/)[0];
function menu(){
 const handlers={},links=[{addEventListener:(name,fn)=>handlers.link=fn}];
 const classes=new Set(),attributes={'aria-expanded':'false'};
 const document={activeElement:null};
 const toggle={getAttribute:name=>attributes[name],setAttribute:(name,value)=>attributes[name]=value,
  focus(){document.activeElement=this},addEventListener:(name,fn)=>handlers.click=fn};
 const header={classList:{contains:name=>classes.has(name),toggle(name,on){on?classes.add(name):classes.delete(name)}},
  contains:element=>element===toggle||links.includes(element),addEventListener:(name,fn)=>handlers[name]=fn};
 const nav={contains:element=>links.includes(element),querySelectorAll:()=>links};
 const media={matches:true,addEventListener:(name,fn)=>handlers.resize=fn};
 document.getElementById=id=>id==='hdr'?header:nav;document.querySelector=()=>toggle;
 vm.runInNewContext(navigation(sources[0]),{document,window:{matchMedia:()=>media}});
 return {document,toggle,attributes,classes,handlers,links,media};
}
test('every marketing page provides the same keyboard menu and skip destination',()=>{
 for(const source of sources){
  assert.equal(navigation(source),navigation(sources[0]));
  assert.match(source,/<a class="skip-link" href="#main-content">Skip to main content<\/a>/);
  assert.match(source,/<main id="main-content" tabindex="-1">/);
  assert.match(source,/aria-expanded="false" aria-controls="primary-navigation"/);
  assert(source.indexOf('<button type="button" class="nav-toggle"')<source.indexOf('<nav id="primary-navigation"'), 'Tab from the menu button must reach the revealed links');
  assert.match(source,/\.nav-links\{visibility:hidden\}header.open \.nav-links\{visibility:visible/);
 }
});
test('Escape closes the expanded menu and returns keyboard focus to its button',()=>{
 const m=menu();m.handlers.click();assert.equal(m.attributes['aria-expanded'],'true');
 assert(m.classes.has('open'));m.document.activeElement=m.links[0];
 m.handlers.keydown({key:'Escape'});assert.equal(m.attributes['aria-expanded'],'false');
 assert(!m.classes.has('open'));assert.equal(m.document.activeElement,m.toggle);
});
test('tabbing out and following a link close the menu without stealing focus',()=>{
 const m=menu();m.handlers.click();m.handlers.focusout({relatedTarget:m.links[0]});
 assert.equal(m.attributes['aria-expanded'],'true');
 const next={};m.document.activeElement=next;m.handlers.focusout({relatedTarget:next});
 assert.equal(m.attributes['aria-expanded'],'false');assert.equal(m.document.activeElement,next);
 m.handlers.click();m.handlers.link();assert.equal(m.attributes['aria-expanded'],'false');
});
test('switching to mobile never leaves focus inside a collapsed navigation',()=>{
 const m=menu();m.document.activeElement=m.links[0];m.handlers.resize();
 assert.equal(m.document.activeElement,m.toggle);assert.equal(m.attributes['aria-expanded'],'false');
});
test('slider exposes its percentage and next milestone at every threshold',()=>{
 let update;
 const slider={value:'96',setAttribute(name,value){this[name]=value},addEventListener(name,fn){update=fn}};
 const nodes={tgSlider:slider,tgProgress:{},tgVal:{},tgDelta:{}};
 const code=sources[0].match(/\/\/ ---- targets ladder:[\s\S]*?\(function\(\)\{([\s\S]*?)\}\)\(\);/)[1];
 vm.runInNewContext('(function(){'+code+'})();',{document:{getElementById:id=>nodes[id],querySelectorAll:()=>[]}});
 assert.equal(slider['aria-valuetext'],'96 percent. 4 percent more to reach the core target.');
 for(const [value,spoken] of [['80','20 percent more to reach the core target'],['100','20 percent more to reach the stretch target'],['120','Stretch target reached'],['140','Stretch target reached']]){
  slider.value=value;update();assert(slider['aria-valuetext'].startsWith(value+' percent. '));assert(slider['aria-valuetext'].includes(spoken));
 }
});
