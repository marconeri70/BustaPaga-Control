import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const source=html.split('<script type="module">')[1].split('</script>')[0];
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]).filter(x=>!x.includes("'"));
assert.equal(new Set(ids).size,ids.length,'duplicate DOM ids');
class El {
 constructor(id='',value=''){this.id=id;this.value=value;this.style={};this.options=[];this.handlers={};this.children=[];this.dataset={};this.nextElementSibling={textContent:''};this.firstElementChild={style:{}};this.classList={add(){},remove(){},toggle(){}};this.textContent='';this.checked=false}
 set innerHTML(v){this._html=v;this.options=[...v.matchAll(/<option value="([^"]+)"/g)].map(x=>({value:x[1]}));if(this.options.length)this.value=this.options[0].value}
 get innerHTML(){return this._html||''}
 replaceChildren(){this.children=[];this.options=[]}
 append(el){this.children.push(el);this.options.push(el)}
 addEventListener(name,fn){this.handlers[name]=fn}
 get valueAsNumber(){return this.value===''?NaN:Number(this.value)}
 setAttribute(name,val){this[name]=val}
 scrollIntoView(){}
 focus(){}
 click(){return this.onclick?.({target:this})}
}
const elements=new Map(ids.map(id=>[id,new El(id)]));
for(const [id,value] of Object.entries({controlMonth:'all',controlArea:'all',controlSeverity:'all',controlWorkflow:'all',saveFilter:'all',dayType:'sick'}))elements.get(id).value=value;
const tabs=[...html.matchAll(/data-tab="([a-z]+)"/g)].map(m=>{const el=new El();el.dataset.tab=m[1];return el});
const questions=[...html.matchAll(/data-question="([^"]+)"/g)].map(m=>{const el=new El();el.dataset.question=m[1];return el});
const doc={getElementById:id=>elements.get(id)||null,querySelectorAll:s=>s==='[data-tab]'?tabs:s==='[data-question]'?questions:s==='.panel'?[]:[],createElement:()=>new El(),querySelector:s=>tabs.find(t=>s.includes('"'+t.dataset.tab+'"')),body:{classList:{add(){},remove(){}}}};
const local=new Map([['bpc-control-states-v31',JSON.stringify({'2026-01|quadratura':'resolved'})]]);
let alerts=[],downloads=[];
const context=vm.createContext({document:doc,window:{addEventListener(){},scrollTo(){}},navigator:{},location:{protocol:'http:'},localStorage:{getItem:k=>local.get(k)||null,setItem:(k,v)=>local.set(k,v),removeItem:k=>local.delete(k)},console,TextEncoder,TextDecoder,crypto:webcrypto,btoa,atob,alert:m=>alerts.push(m),confirm:()=>true,prompt:()=>'synthetic-test-password',setTimeout,Date,JSON,Number,Math,URL,Blob});
const run=(s)=>vm.runInContext(s,context);
const result=(s)=>JSON.parse(JSON.stringify(run(s)));
const end=source.lastIndexOf('load().catch(');
assert(end>0);
run(source.slice(0,end));
run(`download=(name,data,type)=>__downloads.push({name,data,type});`);
context.__downloads=downloads;
const months=['Gennaio','Febbraio','Marzo','Aprile'];
const rec=(month,net,absences=[],year=2026)=>({id:year+'-'+String(month).padStart(2,'0'),year,month,period:months[month-1]+' '+year,filename:'cedolino-test.pdf',fields:{net,gross:2500,deductions:500,base:1800,taxable:2200,tax:350,inps:200,holidayPrev:2,holidayIndividual:14,rolPrev:4,rolCollective:8,rolIndividual:12,tfr:120,thirteenth:300},absences,text:'Documento sintetico\nNETTO A PAGARE\nTFR\nFERIE FRUITE'});
const e=(type,value,unit,range=null)=>({type,value,unit,range,refYear:2026,refMonth:1,sourceLine:'test'});
context.__seed=[rec(1,2000,[e('sickCarency',8,'ore','10/01/2026'),e('sickLost',8,'ore'),e('vacation',1,'giorni','12/01/2026'),e('rol',4,'ore','13/01/2026')]),rec(2,1800),rec(3,null),rec(4,-100)];
context.__days=[{date:'2026-01-15',type:'vacation',hours:8,source:'manual'}];
run('records=__seed;days=__days;render()');
assert.equal(elements.get('year').value,2026);
const contains=(id,rx)=>assert.match(elements.get(id).innerHTML||elements.get(id).textContent,rx,id);
contains('metrics',/4/);contains('calendarGrid',/cal-day sick" data-day="2026-01-10"/);contains('calendarGrid',/cal-day vacation" data-day="2026-01-12"/);contains('calendarGrid',/cal-day rol" data-day="2026-01-13"/);contains('calendarGrid',/cal-day vacation" data-day="2026-01-15"/);
assert.equal((elements.get('calendarGrid').innerHTML.match(/class="cal-month"/g)||[]).length,12);
contains('illnessList',/Carenza malattia/);contains('vacationList',/PAR\/ROL fruiti/);contains('archiveList',/Gennaio 2026/);contains('quality',/data-quality-record="2026-01"/);contains('controlResults',/Quadratura del cedolino/);
elements.get('controlMonth').value='1';elements.get('controlArea').value='totals';elements.get('controlWorkflow').value='resolved';elements.get('controlSeverity').value='ok';run('renderControlResults()');assert.equal(run('filteredControls().length'),1);assert.equal(run('filteredControls()[0].id'),'2026-01|quadratura');
elements.get('controlResults').handlers.change({target:{matches:()=>true,dataset:{controlState:'2026-01|quadratura'},value:'reviewing'}});assert.equal(run('filteredControls().length'),0);elements.get('controlWorkflow').value='reviewing';assert.equal(run('filteredControls().length'),1);elements.get('controlReset').click();assert(run('filteredControls().length')>1);elements.get('qualityShortcut').click();assert(elements.get('qualityCard').open);
assert.match(run("assistantReply('Quanto ho guadagnato?')"),/2026/);
let rows=result("savingsRows(2026,records,savings,'2026-12-27')");
assert.deepEqual(rows.slice(0,4).map(r=>r.target),[20000,18000,null,0]);assert.equal(rows[2].status,'missing');assert.equal(rows[3].status,'done');contains('saveMetrics',/380,00/);contains('saveChartMonthly',/save-column/);contains('saveChartCumulative',/save-column/);
run("$('saveMonths').onclick({target:{closest:()=>({dataset:{savePay:'2026-01'}})}})");assert.equal(elements.get('savePaymentAmount').value,'200.00');
elements.get('savePaymentAmount').value='100';elements.get('savePaymentDate').value='2026-01-15';elements.get('savePaymentForm').onsubmit({preventDefault(){}});assert.equal(run('savings.payments.length'),1);assert.equal(run('savingsRows(2026)[0].paid'),10000);
run("$('saveMonths').onclick({target:{closest:()=>({dataset:{savePay:'2026-01'}})}})");elements.get('savePaymentDate').value='2026-01-20';elements.get('savePaymentForm').onsubmit({preventDefault(){}});assert.equal(run('savingsRows(2026)[0].status'),'done');
elements.get('savePercent').value='12.5';elements.get('saveGoal').value='1000';elements.get('saveDueDay').value='31';elements.get('saveDestination').value='Libretto test';elements.get('saveSettingsForm').onsubmit({preventDefault(){}});assert.equal(run('savingsRows(2026)[0].target'),25000);assert.equal(run('savingsRows(2026)[1].due'),'2026-02-28');assert.equal(run('savingsRows(2028)[1].due'),'2028-02-29');assert.equal(run('savingsRows(2026)[0].paid'),20000);
run("$('saveMonths').onclick({target:{closest:()=>({dataset:{saveExclude:'2026-02'}})}})");elements.get('saveExclusion').value='200';elements.get('saveExclusionForm').onsubmit({preventDefault(){}});assert.equal(run('savingsRows(2026)[1].target'),20000);
elements.get('saveFilter').value='due';run('renderSavingsMonths()');assert.equal((elements.get('saveMonths').innerHTML.match(/class="save-month"/g)||[]).length,2);elements.get('saveFilter').value='all';
run("$('saveHistory').onclick({target:{closest:()=>({dataset:{saveEdit:savings.payments[0].id}})}})");elements.get('savePaymentAmount').value='90';elements.get('savePaymentForm').onsubmit({preventDefault(){}});assert.equal(run('savings.payments.length'),2);assert.equal(run('savingsRows(2026)[0].paid'),19000);assert.match(elements.get('saveGoalText').textContent,/19%/);
run('records[0].fields.net=2100;renderData()');assert.equal(run('savingsRows(2026)[0].target'),26250);assert.equal(run('savingsRows(2026)[0].paid'),19000);
run('savings=normalizeSavings(JSON.parse(localStorage.getItem(SAVINGS_KEY)));renderSavings()');assert.equal(run('savings.settings.percent'),12.5);assert.equal(run('savings.payments.length'),2);
const backup=result('backupPayload()');assert.equal(backup.savings.payments.length,2);assert.equal(backup.controlStates['2026-01|quadratura'],'reviewing');
await elements.get('encryptedBackup').onclick();assert.equal(downloads.length,1);const encoded=downloads.pop();context.__encFile={text:async()=>encoded.data};const decoded=await run('decodeBackup(__encFile)');assert.equal(decoded.savings.payments.length,2);assert.equal(decoded.controlStates['2026-01|quadratura'],'reviewing');
context.__backup=backup;run('savings=savingsDefault();restoreSavings(__backup.savings);restoreSavings(__backup.savings)');assert.equal(run('savings.payments.length'),2);
run('restoreSavings(undefined)');assert.equal(run('savings.payments.length'),2);
run("$('saveHistory').onclick({target:{closest:()=>({dataset:{saveDelete:savings.payments[0].id}})}})");assert.equal(run('savings.payments.length'),1);
run("$('saveExport').onclick()");assert.match(downloads.pop().data,/Piano mensile/);
context.__text='Gennaio 2027\nTotale Trattenute Totale Competenze\n500,00 2.600,00\nData valuta Netto a pagare\nACCREDITO 2.100,00\nDocumento di prova';
const parsed=result("parsePayslip(__text,'2027_1_test.pdf')");assert.equal(parsed.year,2027);assert.equal(parsed.fields.net,2100);assert.equal(parsed.id,'2027-01');assert.equal(result("parsePayslip('test senza periodo','2027_2_test.pdf')").month,2);
run('savings=savingsDefault();records=[];days=[];render()');contains('calendarGrid',/cal-month/);contains('controlResults',/Non ci sono ancora/);contains('quality',/Nessun cedolino/);contains('saveHistory',/Nessun versamento/);
assert.equal(run("validDate('2026-02-30')"),false);assert.equal(run("validDate('2028-02-29')"),true);
assert.equal(alerts.length,0,alerts.join(';'));
console.log('PASS: full script rendering (mock DOM), calendar and dates, absence details, archive, quality and controls filters/states, assistant, percent and cents, partial/multiple deposits, editing and deletion, exclusion, goal, leap years, pay changes, persistence, encrypted backup round trip, deduplicated restore, CSV, parser for synthetic text, empty state.');
