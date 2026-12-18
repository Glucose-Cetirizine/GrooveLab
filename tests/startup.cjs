const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const code = fs.readFileSync(path.join(__dirname, '../studio/startup.js'), 'utf8');
const tick = () => new Promise(resolve => setImmediate(resolve));

function setup() {
 const frames = [], handlers = {};
 const root = {dataset:{startup:'pending'}};
 const nodes = {
  startup: {remove(){ this.removed = true; }},
  welcome: {open:true, close(){ this.open=false; }},
  startRetry: {hidden:true, focus(){ this.focused=true; }},
  startStatus: {},
  welcomeTitle: {focus(){ this.focused=true; }},
 };
 const ready = new Promise(resolve => handlers.fonts = resolve);
 const boot = vm.runInNewContext(code+'\ngrooveStartup;', {
  document: {
   documentElement:root, getElementById:id=>nodes[id],
   querySelectorAll:()=>[nodes.welcome], fonts:{ready},
  },
  window:{addEventListener:(name,fn)=>handlers[name]=fn, removeEventListener:name=>delete handlers[name]},
  setTimeout:(fn,delay)=>{ handlers.timeout=fn; assert.equal(delay,12000); return 1; },
  clearTimeout:()=>delete handlers.timeout,
  requestAnimationFrame:fn=>frames.push(fn),
 });
 return {frames,handlers,root,nodes,boot};
}

test('the cover remains through font readiness and first paint, without a minimum timer', async()=>{
 const {frames,handlers,root,nodes,boot}=setup();
 let paints=0;
 const done=boot.ready(()=>paints++);
 frames.shift()();
 await tick();
 assert.equal(paints,0);
 assert.equal(root.dataset.startup,'pending');
 handlers.fonts();
 await tick();
 assert.equal(paints,1);
 assert.equal(root.dataset.startup,'pending');
 frames.shift()();
 await done;
 assert.equal(root.dataset.startup,undefined);
 assert.ok(nodes.startup.removed && nodes.welcomeTitle.focused);
 assert.equal(handlers.error,undefined);
 assert.equal(handlers.timeout,undefined);
});
for(const reason of ['timeout','error']) test(reason+' gives keyboard focus to reload and ignores late readiness',async()=>{
 const {frames,handlers,root,nodes,boot}=setup();
 let paints=0;
 const done=boot.ready(()=>paints++);
 frames.shift()();
 handlers[reason]();
 handlers.fonts();
 await done;
 assert.equal(paints,0);
 assert.equal(root.dataset.startup,'failed');
 assert.equal(nodes.welcome.open,false);
 assert.ok(!nodes.startRetry.hidden && nodes.startRetry.focused);
 assert.ok(!nodes.startup.removed);
});
