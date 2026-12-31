const assert=require('assert'),fs=require('fs'),vm=require('vm');
const html=fs.readFileSync('assets/index.html','utf8'),simple=fs.readFileSync('assets/simple.js','utf8'),release=fs.readFileSync('assets/release.js','utf8');
const els={},actions=[];
const element=()=>({value:'',dataset:{},children:[],classList:{toggle(){}},append(...e){this.children.push(...e)},replaceChildren(){this.children=[]},setAttribute(name,value){this[name]=value},close(){this.open=false},showModal(){this.open=true}});
const $=id=>els[id]??=element();
const ctx=vm.createContext({$,document:{createElement:element},Bridge:{autoFile:()=>true,recents:()=>'[]',requestSaved(){},openSaved:id=>actions.push('open'+id),removeSaved:id=>actions.push('delete'+id),exportSaved:id=>actions.push('export'+id),starSaved(){},setAutoFile(v){actions.push('auto'+v)}},refreshStart(){},previewChip(){},currentDoc:{canBrep:false},cad:{tool:''},flat:true,assembly:null});
const run=s=>vm.runInContext(s,ctx);run(release.slice(release.indexOf('let inSaved='),release.indexOf('function chooseTheme'))+'\n'+simple);
run(`receiveSaved([{id:'01',name:'轴承.dwg',size:200,time:1000}]);showFiles(true)`);
assert($('clearRec').hidden);assert.equal($('manageFiles')['aria-pressed'],'false');run('manageLibrary(true)');assert.equal($('manageFiles').textContent,'完成');const row=$('recentRows').children[0];row.children[0].onclick();row.children[2].onclick();row.children[3].onclick();assert.deepEqual(actions,['open01','export01']);assert($('removeCopy').open);$('confirmCopy').onclick();assert.equal(actions.at(-1),'delete01');
$('libraryAuto').onchange({target:{checked:false}});assert.equal(actions.at(-1),'autofalse');assert(!$('autoFile').checked);
const grid=html.split('id="toolGrid"')[1].split('</div></dialog>')[0];
for(const m of grid.matchAll(/<(h3|button)([^>]*)>([^<]*)<\/(?:button|h3)>/g)){
 const b=element();b.tagName=m[1].toUpperCase();b.textContent=m[3];b.dataset.section=m[2].match(/data-section="(.*?)"/)?.[1];b.dataset.kind=m[2].match(/data-kind="(.*?)"/)?.[1];b.dataset.words=m[2].match(/data-words="(.*?)"/)?.[1];b.id=m[2].match(/ id="(.*?)"/)?.[1];$('toolGrid').append(b);
}
function find(q){$('toolQuery').value=q;run('filterTools()');return $('toolGrid').children.filter(x=>!x.hidden).map(x=>x.textContent)}
assert(find('怎么量孔径').includes('量孔径 / 孔距'));assert(find('找文字').includes('找文字'));assert(!find('爆炸图').includes('拆开看'));
ctx.flat=false;ctx.assembly={selected:0,items:[{name:'螺栓',visible:true},{name:'垫圈',visible:true}]};assert(find('爆炸图').includes('拆开看'));assert(!find('找文字').includes('找文字'));assert(find('高清').includes('调画质'));
run('partDockState()');assert(!$('partDock').hidden&&$('pickedName').textContent.includes('螺栓'));ctx.cad.tool='measure';run('partDockState()');assert($('partDock').hidden);
console.log('副本与历史分离、另存、确认删除、开关联动、按任务找工具和选件条通过');

for(let i=0;i<4;i++)$('toolTabs').append(element());
for(const flat of [true,false]){
 ctx.flat=flat;ctx.currentDoc.canBrep=!flat;
 for(let i=0;i<4;i++){
  run(`toolSection(${i})`);
  const buttons=$('toolGrid').children.filter(b=>b.tagName==='BUTTON'&&!b.hidden);
  assert(buttons.length>0&&buttons.length<=10,`tab ${i}: ${buttons.length}`);
  assert.equal($('toolTabs').hidden,false);
  if(i===0)assert(!buttons.some(b=>b.textContent==='打开文件'));
  if(i===2)assert(buttons.some(b=>b.textContent==='打开文件'));
  if(i===3)assert(buttons.some(b=>b.textContent==='检查更新'));
  assert(find('量孔径').includes('量孔径 / 孔距'));assert($('toolTabs').hidden);
 }
}
console.log('2D / 3D 分类不串页，跨类搜索与检查更新入口通过');
