const fs=require('fs'),vm=require('vm'),assert=require('assert');
class El {
 constructor(){this.children=[];this.attrs={};this.events={};this.clientHeight=300}
 set innerHTML(v){this.append(new El(),new El())}
 get lastElementChild(){return this.children.at(-1)} get firstElementChild(){return this.children[0]}
 get childElementCount(){return this.children.length}
 append(...a){this.children.push(...a)} replaceChildren(){this.children=[]}
 setAttribute(k,v){this.attrs[k]=v}getAttribute(k){return this.attrs[k]}
 querySelector(k){return this[k]??=new El()}
 showModal(){this.open=true}close(){this.open=false}focus(){}
 addEventListener(k,fn){this.events[k]=fn}dispatchEvent(e){calls.push(e.type)}
 contains(o){return this.options.includes(o)}
}
const body=new El(),select=new El(),calls=[];select.id='style';
select.options=['original','edges','solid','wire'].map((value,index)=>({value,index,label:value,disabled:index===0,hidden:index===3,selected:index===1}));
const document={body,createElement:()=>new El(),createElementNS:()=>new El(),querySelectorAll:()=>[select]};
vm.runInNewContext(fs.readFileSync('assets/choices.js','utf8'),{document,Event});
const dlg=body.lastElementChild,list=dlg.lastElementChild.lastElementChild,ev={preventDefault(){},cancelable:true,touches:[{clientX:1,clientY:2}]};
select.events.touchstart(ev);select.events.touchend(ev);assert(dlg.open);assert.equal(list.childElementCount,2);assert.equal(list.children[0].attrs['aria-pressed'],'true');
list.children[0].onclick();assert(!dlg.open);assert.deepEqual(calls,[]);
select.events.click(ev);list.children[1].onclick();assert.equal(select.selectedIndex,2);assert.deepEqual(calls,['input','change']);
select.options[0].disabled=false;select.events.click(ev);assert.equal(list.childElementCount,3);dlg.button.onclick();assert(!dlg.open);
select.events.touchstart(ev);select.events.touchmove({touches:[{clientX:2,clientY:60}]});select.events.touchend(ev);assert(!dlg.open);
console.log('触摸、滚动、取消、选中状态、动态选项及变更事件通过');

function tap(target,dx=0){const a={target,clientX:22,clientY:45,preventDefault(){},stopPropagation(){}};dlg.events.pointerdown(a);dlg.events.pointermove({...a,clientX:22+dx});dlg.events.click(a)}
select.events.click(ev);tap(list.firstElementChild);assert(dlg.open);tap(dlg,32);assert(dlg.open);tap(dlg);assert(!dlg.open);
select.events.click(ev);tap(list);assert(!dlg.open);assert.deepEqual(calls,['input','change']);
console.log('点外部和列表空白取消，拖动不关闭，关闭不修改选择');
