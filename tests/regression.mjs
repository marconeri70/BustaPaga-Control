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
 select(){}
 click(){return this.onclick?.({target:this})}
}
const elements=new Map(ids.map(id=>[id,new El(id)]));
for(const [id,value] of Object.entries({controlMonth:'all',controlArea:'all',controlSeverity:'all',controlWorkflow:'all',saveFilter:'all',dayType:'sick'}))elements.get(id).value=value;
const tabs=[...html.matchAll(/data-tab="([a-z]+)"/g)].map(m=>{const el=new El();el.dataset.tab=m[1];return el});
const questions=[...html.matchAll(/data-question="([^"]+)"/g)].map(m=>{const el=new El();el.dataset.question=m[1];return el});
const doc={getElementById:id=>elements.get(id)||null,querySelectorAll:s=>s==='[data-tab]'?tabs:s==='[data-question]'?questions:s==='.panel'?[]:[],createElement:()=>new El(),querySelector:s=>tabs.find(t=>s.includes('"'+t.dataset.tab+'"')),body:{classList:{add(){},remove(){}}}};
const local=new Map([['bpc-control-states-v31',JSON.stringify({'2026-01|quadratura':'resolved'})]]);
let alerts=[],downloads=[],confirms=[],confirmResult=true,copied=[];
const context=vm.createContext({document:doc,window:{addEventListener(){},scrollTo(){}},navigator:{clipboard:{writeText:async v=>{copied.push(v)}}},location:{protocol:'http:'},localStorage:{getItem:k=>local.get(k)||null,setItem:(k,v)=>local.set(k,v),removeItem:k=>local.delete(k)},console,TextEncoder,TextDecoder,crypto:webcrypto,btoa,atob,alert:m=>alerts.push(m),confirm:m=>{confirms.push(m);return confirmResult},prompt:()=>'synthetic-test-password',setTimeout,Date,JSON,Number,Math,URL,Blob});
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
elements.get('savePaymentAmount').value='100';elements.get('savePaymentDate').value='2026-01-15';elements.get('savePaymentVerified').checked=true;elements.get('savePaymentForm').onsubmit({preventDefault(){}});assert.equal(run('savings.payments.length'),1);assert.equal(run('savingsRows(2026)[0].paid'),10000);
run("$('saveMonths').onclick({target:{closest:()=>({dataset:{savePay:'2026-01'}})}})");elements.get('savePaymentDate').value='2026-01-20';elements.get('savePaymentVerified').checked=true;elements.get('savePaymentForm').onsubmit({preventDefault(){}});assert.equal(run('savingsRows(2026)[0].status'),'done');
elements.get('savePercent').value='12.5';elements.get('saveGoal').value='1000';elements.get('saveDueDay').value='31';elements.get('saveDestination').value='Libretto test';elements.get('saveSettingsForm').onsubmit({preventDefault(){}});assert.equal(run('savingsRows(2026)[0].target'),25000);assert.equal(run('savingsRows(2026)[1].due'),'2026-02-28');assert.equal(run('savingsRows(2028)[1].due'),'2028-02-29');assert.equal(run('savingsRows(2026)[0].paid'),20000);
run("$('saveMonths').onclick({target:{closest:()=>({dataset:{saveExclude:'2026-02'}})}})");elements.get('saveExclusion').value='200';elements.get('saveExclusionForm').onsubmit({preventDefault(){}});assert.equal(run('savingsRows(2026)[1].target'),20000);
elements.get('saveFilter').value='due';run('renderSavingsMonths()');assert.equal((elements.get('saveMonths').innerHTML.match(/class="save-month"/g)||[]).length,2);elements.get('saveFilter').value='all';
run("$('saveHistory').onclick({target:{closest:()=>({dataset:{saveEdit:savings.payments[0].id}})}})");elements.get('savePaymentAmount').value='90';elements.get('savePaymentVerified').checked=true;elements.get('savePaymentForm').onsubmit({preventDefault(){}});assert.equal(run('savings.payments.length'),2);assert.equal(run('savingsRows(2026)[0].paid'),19000);assert.match(elements.get('saveGoalText').textContent,/19%/);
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

// BustaPaga 3.3: migration, real vs scheduled amounts, duplicates, calendar and local persistence.
const legacy={version:1,settings:{enabled:true,percent:10,dueDay:15,goal:100000,destination:'Libretto di risparmio'},exclusions:{'2026-01':1000},payments:[{id:'legacy-entry',month:'2026-01',date:'2026-01-15',amount:12000,note:'legacy'}]};
context.__legacy=legacy;
const migrated=result("normalizeSavings(__legacy)");
assert.equal(migrated.version,2);assert.equal(migrated.settings.mode,'guided');assert.equal(migrated.settings.fixedActive,false);
assert.equal(migrated.payments[0].kind,'manual');assert.equal(migrated.payments[0].amount,12000);assert.equal(migrated.exclusions['2026-01'],1000);
context.__modeRecords=[rec(1,2300),rec(2,1000),rec(3,null),rec(4,2400)];
run("records=__modeRecords;days=[];persistSavings(savingsDefault());render()");
assert.equal(run("savingsRows(2026)[0].guideAmount"),23000);
elements.get('saveMode').value='mixed';elements.get('saveFixed').value='150';elements.get('saveFixedDay').value='31';elements.get('saveFixedStart').value='2026-01';elements.get('saveFixedEnd').value='2026-12';elements.get('saveFixedActive').checked=true;
elements.get('saveSettingsForm').onsubmit({preventDefault(){}});
assert.equal(run("savings.settings.mode"),'mixed');
assert.equal(run("savings.settings.fixedActive"),true);
let modeRows=result("savingsRows(2026,records,savings,'2026-01-01')");
assert.equal(modeRows[0].target,23000);assert.equal(modeRows[0].plannedFixed,15000);assert.equal(modeRows[0].estimatedIntegration,8000);assert.equal(modeRows[0].guideAmount,null);assert.equal(modeRows[0].paid,0);
assert.equal(modeRows[1].possibleExcess,5000);assert.equal(modeRows[1].fixedDate,'2026-02-28');assert.equal(modeRows[1].reminderDate,'2026-03-01');assert.equal(modeRows[2].guideAmount,null);
elements.get('saveGuideMonth').value='2026-01';run('renderGuide()');assert.equal(elements.get('saveCopyAmount').disabled,true);assert.match(elements.get('saveGuideMessage').textContent,/prima di verificare/);
await elements.get('saveCopyAmount').onclick();assert.equal(copied.length,0);
elements.get('saveGuideRecurring').click();assert.equal(elements.get('savePaymentKind').value,'recurring');assert.equal(elements.get('savePaymentAmount').value,'150.00');assert.equal(elements.get('savePaymentVerified').checked,false);
elements.get('savePaymentDate').value='2026-01-31';elements.get('savePaymentForm').onsubmit({preventDefault(){}});assert.equal(run('savings.payments.length'),0);assert.match(alerts.pop(),/verificato il movimento/);
elements.get('savePaymentVerified').checked=true;elements.get('savePaymentForm').onsubmit({preventDefault(){}});
assert.equal(run('savingsRows(2026)[0].paid'),15000);assert.equal(run('savingsRows(2026)[0].guideAmount'),8000);assert.equal(elements.get('saveGuideAmount').value,'80,00');
await elements.get('saveCopyAmount').onclick();assert.deepEqual(copied,['80,00']);assert.equal(run('savings.payments.length'),1);
elements.get('saveGuideRecord').click();assert.equal(elements.get('savePaymentKind').value,'integration');assert.equal(elements.get('savePaymentAmount').value,'80.00');
elements.get('savePaymentDate').value='2026-02-01';elements.get('savePaymentVerified').checked=true;elements.get('savePaymentForm').onsubmit({preventDefault(){}});
assert.equal(run('savingsRows(2026)[0].status'),'done');assert.equal(run('savingsRows(2026)[0].paid'),23000);
assert.equal(elements.get('saveCopyAmount').disabled,true);contains('saveHistory',/Girofondo ricorrente/);contains('saveHistory',/Integrazione/);
// A matching date and amount cannot accidentally be inserted twice, even against a different month.
run("fillPayment('2026-02','manual',8000)");elements.get('savePaymentDate').value='2026-02-01';elements.get('savePaymentVerified').checked=true;confirmResult=false;
elements.get('savePaymentForm').onsubmit({preventDefault(){}});assert.equal(run('savings.payments.length'),2);assert.match(confirms.at(-1),/Possibile doppione/);
confirmResult=true;elements.get('savePaymentForm').onsubmit({preventDefault(){}});assert.equal(run('savings.payments.length'),3);assert.match(elements.get('saveDuplicateNotice').textContent,/registrazioni/);
// Mark the February girofondo as NOT expected only after explicit user verification.
elements.get('saveGuideMonth').value='2026-02';run('renderGuide()');assert.equal(run('savingsRows(2026)[1].guideAmount'),null);
elements.get('saveGuideSkip').click();assert.equal(run('savingsRows(2026)[1].noRecurring'),true);assert.equal(run('savingsRows(2026)[1].guideAmount'),2000);
elements.get('saveGuideUndo').click();assert.equal(run('savingsRows(2026)[1].pending'),true);assert.equal(run('savingsRows(2026)[1].guideAmount'),null);
elements.get('saveFilter').value='pending';run('renderSavingsMonths()');assert.equal((elements.get('saveMonths').innerHTML.match(/class="save-month"/g)||[]).length,11);elements.get('saveFilter').value='all';
// No bank order is produced in automatic mode, including if fixed amount is less than goal.
elements.get('saveMode').value='automatic';elements.get('saveSettingsForm').onsubmit({preventDefault(){}});
assert.equal(run("savingsRows(2026)[1].guideAmount"),null);assert.equal(run("savingsRows(2026)[1].plannedFixed"),15000);
elements.get('saveEnabled').checked=false;elements.get('saveSettingsForm').onsubmit({preventDefault(){}});
assert.equal(run("savingsRows(2026)[1].target"),null);assert.equal(run("savingsRows(2026)[1].pending"),true);assert.match(elements.get('saveBankStatus').textContent,/non annulla/);
// Switching to guided must not overlook an externally active girofondo.
elements.get('saveMode').value='guided';elements.get('saveEnabled').checked=true;elements.get('saveLimit').value='200';elements.get('saveSettingsForm').onsubmit({preventDefault(){}});
assert.equal(run("savingsRows(2026)[0].rawTarget"),23000);assert.equal(run("savingsRows(2026)[0].target"),20000);assert.equal(run("savingsRows(2026)[0].paid"),23000);
assert.equal(run("savingsRows(2026)[1].guideAmount"),null);
assert.equal(run("savingsRows(2026)[2].guideAmount"),null);
const backup33=result('backupPayload()');
assert.equal(backup33.savings.version,2);assert.equal(backup33.savings.settings.fixedActive,true);assert.equal(backup33.savings.payments[0].kind,'recurring');
await elements.get('encryptedBackup').onclick();const encrypted33=downloads.pop();context.__enc33={text:async()=>encrypted33.data};
const decrypted33=await run('decodeBackup(__enc33)');assert.equal(decrypted33.savings.settings.fixedAmount,15000);assert.equal(decrypted33.savings.payments.length,3);
context.__backup33=backup33;run('restoreSavings(__backup33.savings)');assert.equal(run('savings.payments.length'),3);
// An old 3.2 backup must not disable the recorded recurring schedule.
context.__legacyNoPayments={...legacy,payments:[]};run('restoreSavings(__legacyNoPayments)');
assert.equal(run('savings.settings.fixedActive'),true);assert.equal(run('savings.settings.mode'),'guided');assert.equal(run('savings.payments.length'),3);
const dupeImport={...backup33.savings,payments:[{id:'new-duplicate-id',month:'2026-01',date:'2026-01-31',amount:15000,kind:'manual',note:''}]};context.__dupeImport=dupeImport;confirmResult=false;
run('restoreSavings(__dupeImport)');assert.equal(run('savings.payments.length'),3);confirmResult=true;
const cal=result("calendarReminderFile(2027,savingsDefault(),'2026-12-27')");
assert.equal(cal.count,12);assert.match(cal.content,/BEGIN:VCALENDAR\r\n/);assert.match(cal.content,/UID:bpc-risparmio-2027-01@bustapaga.local/);assert.match(cal.content,/DTSTART:20270115T090000/);assert.match(cal.content,/TRIGGER:-PT15M/);assert.doesNotMatch(cal.content,/2300|Libretto|BancoPosta|iban/i);
assert.equal(result("calendarReminderFile(2025,savingsDefault(),'2026-12-27')").count,0);
assert.equal(run("monthDay(2028,1,31)"),'2028-02-29');assert.equal(run("nextDate('2028-02-29')"),'2028-03-01');
// A simultaneous write from another tab does not silently overwrite data.
const external={...backup33.savings,settings:{...backup33.savings.settings,percent:7}};local.set('bpc-savings-v32',JSON.stringify(external));
assert.equal(run('persistSavings({...savings,settings:{...savings.settings,percent:42}})'),false);
assert.match(alerts.pop(),/altra scheda/);assert.equal(run('savings.settings.percent'),7);
assert.equal(JSON.parse(local.get('bpc-savings-v32')).settings.percent,7);
// Corrupt local savings data must not be overwritten by ordinary edits.
run("savingsStorageError=true");assert.equal(run('persistSavings(savingsDefault())'),false);assert.match(alerts.pop(),/non è leggibile/);
run('savingsStorageError=false;restoreSavings(__backup33.savings)');
assert.equal(run('savings.settings.fixedActive'),true);
assert.equal(alerts.length,0,alerts.join(';'));
assert.match(html,/rel="noopener noreferrer"/);assert.doesNotMatch(html,/https?:\/\/www\.poste\.it\/[^"\s]*[?&](?:amount|iban)=/i);
console.log('PASS 3.3: migration and legacy merge, 3 modes, recurring forecasts not recorded as paid, exact mixed integration after verification, cap, duplicate checks including imports, typed deposits, external pause warning, encrypted backup, future reminders, write conflict and corrupt-state protection.');

if(process.env.BPC_PDF_TEXT){context.__actualPdfText=fs.readFileSync(process.env.BPC_PDF_TEXT,'utf8');const extracted=result("parsePayslip(__actualPdfText,'cedolino-sintetico.pdf')");assert.equal(extracted.fields.net,2300);assert.equal(extracted.id,'2027-01');console.log('PASS: synthetic PDF text extracted by local PDF.js and parsed by app.');}

// 3.3.1: source-bank compatibility, clean default, persisted selection, safe change.
assert.equal(run('savingsDefault().settings.source'),'fineco');
const old33=JSON.parse(JSON.stringify(backup33.savings));delete old33.settings.source;context.__old33=old33;
assert.equal(run('normalizeSavings(__old33).settings.source'),'bancoposta');
assert.equal(run('normalizeSavings(__legacy).settings.source'),'fineco');
assert.equal(run('normalizeSavings(__old33).payments.length'),3);
assert.equal(run('savings.settings.source'),'fineco');
assert.match(elements.get('saveBankTitle').textContent,/Fineco/);
elements.get('saveSource').value='bancoposta';elements.get('saveSettingsForm').onsubmit({preventDefault(){}});
assert.match(alerts.pop(),/Prima di cambiare conto/);assert.equal(run('savings.settings.source'),'fineco');
elements.get('saveSource').value='fineco';elements.get('saveFixedActive').checked=false;elements.get('saveSettingsForm').onsubmit({preventDefault(){}});
assert.equal(run('savings.settings.fixedActive'),false);
const itemsBefore=run('savings.payments.length');
elements.get('saveSource').value='bancoposta';confirmResult=false;elements.get('saveSettingsForm').onsubmit({preventDefault(){}});
assert.equal(run('savings.settings.source'),'fineco');
confirmResult=true;elements.get('saveSettingsForm').onsubmit({preventDefault(){}});
assert.equal(run('savings.settings.source'),'bancoposta');assert.equal(run('savings.payments.length'),itemsBefore);
assert.equal(run('normalizeSavings(JSON.parse(localStorage.getItem(SAVINGS_KEY))).settings.source'),'bancoposta');
elements.get('saveSource').value='fineco';elements.get('saveSettingsForm').onsubmit({preventDefault(){}});
assert.equal(run('savings.settings.source'),'fineco');assert.equal(run('savings.payments.length'),itemsBefore);
assert.match(elements.get('saveBankTitle').textContent,/Fineco/);
assert.match(html,/help\.finecobank\.com/);assert.match(html,/saveFinecoHelp/);
assert.equal(alerts.length,0);
console.log('PASS 3.3.1: Fineco bank option, migration, guarded source switching, payment preservation, bank links.');

// 4.0: encrypted beneficiary, new local drafts, conservative receipt parsing and exact-once posting.
assert.equal(run("bank40Default().orders.length"),0);
assert.equal(run("bank40IbanValid('IT60X0542811101000000123456')"),true);
assert.equal(run("bank40IbanValid('IT61X0542811101000000123456')"),false);
const vault40=await run("bank40Encrypt('BENEFICIARIO DI TEST','IT60X0542811101000000123456','password-sintetica-40')");
assert.doesNotMatch(JSON.stringify(vault40),/BENEFICIARIO|IT60X/);context.__vault40=vault40;
assert.equal((await run("bank40Decrypt(__vault40,'password-sintetica-40')")).iban,'IT60X0542811101000000123456');
await assert.rejects(run("bank40Decrypt(__vault40,'password-errata-40')"));
assert.equal(result("bank40ParseReceipt('Bonifico eseguito. Importo: 230,00 EUR. Data 27/12/2026. TRN ABCDEF123456','fineco')").stage,'sent');
assert.equal(result("bank40ParseReceipt('Bonifico ricevuto sul Libretto Smart. Importo: EUR 230,00. Data 27/12/2026','poste')").stage,'credited');
assert.equal(result("bank40ParseReceipt('Bonifico non eseguito. Importo: 230,00','fineco')").stage,'unknown');
assert.equal(result("bank40ParseReceipt('Bonifico ricevuto. Importo: 230,00','fineco')").stage,'unknown');
assert.equal(result("bank40ParseReceipt('Importo: 230,00; Importo: 150,00','poste')").amount,null);
run("persistSavings({...savingsDefault(),banking:{...bank40Default(),vault:__vault40}});records=__seed;render()");
elements.get('saveGuideMonth').value='2026-01';run('renderGuide();bank40Render()');
const expected40=run("guideRow().guideAmount");assert(expected40>0);
elements.get('bank40Prepare').click();assert.equal(run('savings.banking.orders.length'),1);assert.equal(run("guideRow().guideAmount"),null);
elements.get('bank40Prepare').click();assert.equal(run('savings.banking.orders.length'),1);
const order40=result('savings.banking.orders[0]');
elements.get('bank40ReceiptOrder').value=order40.id;elements.get('bank40ReceiptStage').value='sent';elements.get('bank40ReceiptSource').value='fineco';elements.get('bank40ReceiptAmount').value=String(order40.amount/100);elements.get('bank40ReceiptDate').value=order40.created;elements.get('bank40ReceiptRef').value='TESTREF400123';elements.get('bank40ReceiptVerified').checked=true;
await elements.get('bank40ReceiptForm').onsubmit({preventDefault(){}});assert.equal(run('savings.banking.orders[0].stage'),'sent');assert.equal(run('savings.payments.length'),0);
elements.get('bank40ReceiptOrder').value=order40.id;elements.get('bank40ReceiptStage').value='credited';elements.get('bank40ReceiptSource').value='fineco';elements.get('bank40ReceiptAmount').value=String(order40.amount/100);elements.get('bank40ReceiptDate').value=order40.created;elements.get('bank40ReceiptVerified').checked=true;
await elements.get('bank40ReceiptForm').onsubmit({preventDefault(){}});assert.equal(run('savings.payments.length'),0);assert.match(elements.get('bank40ReceiptHint').textContent,/non dimostra/);
elements.get('bank40ReceiptSource').value='poste';elements.get('bank40ReceiptRef').value='TESTREF400123';
await elements.get('bank40ReceiptForm').onsubmit({preventDefault(){}});assert.equal(run('savings.payments.length'),1);assert.equal(run('savings.banking.orders[0].stage'),'credited');assert.equal(run('savings.payments[0].amount'),expected40);
elements.get('bank40ReceiptOrder').value=order40.id;elements.get('bank40ReceiptStage').value='credited';elements.get('bank40ReceiptAmount').value=String(order40.amount/100);elements.get('bank40ReceiptDate').value=order40.created;elements.get('bank40ReceiptVerified').checked=true;
await elements.get('bank40ReceiptForm').onsubmit({preventDefault(){}});assert.equal(run('savings.payments.length'),1);
const backup40=result('backupPayload()');context.__backup40=backup40;
run('restoreSavings(__backup40.savings);restoreSavings(__legacy)');assert.equal(run('savings.banking.orders.length'),1);assert.equal(run('savings.banking.orders[0].stage'),'credited');assert.equal(run('savings.banking.vault.format'),'BPC-BEN-1');
assert.doesNotMatch(JSON.stringify(backup40),/IT60X0542811101000000123456|TESTREF400123/);
console.log('PASS 4.0: encrypted local beneficiary, IBAN checksum, conservative sent/credited receipt parser, local order lock, exact-once ledger reconciliation, migration and backup preservation.');

assert.equal(result("bank40ParseReceipt('Bonifico ricevuto sul Libretto Smart. Importo: 230,00. Data 27/12/2026','poste')").amount,23000);
