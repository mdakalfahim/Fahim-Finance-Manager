/** Fahim Finance Manager | Google Apps Script backend
 * Base currency AED. All records are stored in the bound Google Spreadsheet.
 */
const APP = { name: 'Fahim Finance Manager', version: '1.0.0', timezone: 'Asia/Dubai', baseCurrency: 'AED' };
const SCHEMA = {
  Accounts: ['id','name','type','currency','openingBalance','notes','createdAt','updatedAt','archived'],
  Transactions: ['id','date','type','accountId','category','amount','currency','rate','baseAmount','note','createdAt','updatedAt','archived'],
  Transfers: ['id','date','fromAccountId','toAccountId','amount','currency','rate','baseAmount','note','createdAt','updatedAt','archived'],
  Budgets: ['id','name','category','period','limit','currency','rate','baseLimit','startDate','endDate','notes','createdAt','updatedAt','archived'],
  Goals: ['id','name','target','saved','currency','rate','baseTarget','baseSaved','targetDate','notes','createdAt','updatedAt','archived'],
  Assets: ['id','name','category','value','currency','rate','baseValue','notes','createdAt','updatedAt','archived'],
  Debts: ['id','name','direction','principal','outstanding','currency','rate','baseOutstanding','dueDate','notes','createdAt','updatedAt','archived'],
  Bills: ['id','name','amount','currency','rate','baseAmount','dueDate','frequency','status','notes','createdAt','updatedAt','archived'],
  Settings: ['key','value','updatedAt'],
  AuditLog: ['id','date','action','module','recordId','details']
};
const MODULES = Object.keys(SCHEMA).filter(x => !['Settings','AuditLog'].includes(x));
function doGet() {
  setupDatabase();
  return HtmlService.createHtmlOutputFromFile('Index').setTitle(APP.name).addMetaTag('viewport','width=device-width, initial-scale=1');
}
function setupDatabase() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(SCHEMA).forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    if (sh.getLastRow() === 0) sh.appendRow(SCHEMA[name]);
    else {
      const headers = sh.getRange(1,1,1,Math.max(sh.getLastColumn(),1)).getValues()[0].filter(String);
      const missing = SCHEMA[name].filter(h => !headers.includes(h));
      if (missing.length) sh.getRange(1,headers.length+1,1,missing.length).setValues([missing]);
    }
    sh.setFrozenRows(1);
    sh.getRange(1,1,1,sh.getLastColumn()).setFontWeight('bold').setBackground('#241b3d').setFontColor('#ffffff');
  });
  const settings = getSheet_('Settings');
  if (settings.getLastRow() < 2) {
    [['baseCurrency','AED'],['timezone','Asia/Dubai'],['theme','dark-purple'],['language','en'],['rates',JSON.stringify({AED:1,BDT:33,USD:0.272,EUR:0.25})],['categories',JSON.stringify(['Salary','Food','Transport','Shopping','Housing','Utilities','Healthcare','Education','Business','Investment','Other'])]].forEach(r => settings.appendRow([...r,new Date()]));
  }
  return {ok:true,message:'Database ready'};
}
function getSheet_(name) {
  const sh = SpreadsheetApp.getActive().getSheetByName(name);
  if (!sh) throw new Error('Missing sheet: '+name+'. Run setupDatabase first.');
  return sh;
}
function rows_(name) {
  const sh=getSheet_(name), values=sh.getDataRange().getValues();
  if(values.length<2) return [];
  const headers=values[0];
  return values.slice(1).filter(r=>r.some(v=>v!==''&&v!==null)).map(r=>{
    const o={}; headers.forEach((h,i)=>o[h]=r[i] instanceof Date ? Utilities.formatDate(r[i],APP.timezone,'yyyy-MM-dd') : r[i]); return o;
  });
}
function getInitialData() {
  setupDatabase();
  const data={}; MODULES.forEach(m=>data[m]=rows_(m).filter(x=>String(x.archived)!=='true'));
  data.settings=getSettings_();
  data.dashboard=buildDashboard_();
  data.version=APP.version; data.appName=APP.name;
  return data;
}
function getSettings_(){ const o={}; rows_('Settings').forEach(r=>o[r.key]=r.value); try{o.rates=JSON.parse(o.rates||'{}')}catch(e){o.rates={AED:1}} try{o.categories=JSON.parse(o.categories||'[]')}catch(e){o.categories=[]} return o; }
function saveSetting(key,value) {
  const sh=getSheet_('Settings'), all=rows_('Settings'), found=all.find(x=>x.key===key);
  if(found){ const row=all.findIndex(x=>x.key===key)+2; sh.getRange(row,2).setValue(typeof value==='object'?JSON.stringify(value):value); sh.getRange(row,3).setValue(new Date()); }
  else sh.appendRow([key,typeof value==='object'?JSON.stringify(value):value,new Date()]);
  audit_('UPDATE','Settings',key,'Setting changed'); return {ok:true};
}
function saveRecord(module,record) {
  if(!MODULES.includes(module)) throw new Error('Invalid module');
  if(!record || typeof record!=='object') throw new Error('Invalid record');
  const lock=LockService.getDocumentLock(); lock.waitLock(15000);
  try {
    const sh=getSheet_(module), headers=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0];
    const now=new Date(), id=record.id||Utilities.getUuid();
    const existing=rows_(module).find(x=>String(x.id)===String(id));
    record.id=id; record.updatedAt=now; if(!existing) record.createdAt=now; record.archived=false;
    validateRecord_(module,record);
    normalizeRecord_(module,record);
    const values=headers.map(h=>record[h]===undefined?'':record[h]);
    if(existing){ const idx=rows_(module).findIndex(x=>String(x.id)===String(id))+2; sh.getRange(idx,1,1,headers.length).setValues([values]); }
    else sh.appendRow(values);
    audit_(existing?'UPDATE':'CREATE',module,id,record.name||record.note||record.category||'Record saved');
    return {ok:true,id:id};
  } finally {lock.releaseLock();}
}
function validateRecord_(module,r) {
  const required = {
    Accounts:['name','type','currency'],
    Transactions:['date','type','accountId','category','amount'],
    Transfers:['date','fromAccountId','toAccountId','amount'],
    Budgets:['name','category','limit'],
    Goals:['name','target'],
    Assets:['name','value'],
    Debts:['name','outstanding'],
    Bills:['name','amount']
  }[module] || [];
  required.forEach(k=>{if(r[k]===undefined||r[k]===null||String(r[k]).trim()==='') throw new Error('Required field missing: '+k);});
  ['amount','limit','target','saved','value','outstanding','principal','openingBalance'].forEach(k=>{
    if(r[k]!==undefined && r[k]!=='' && (!isFinite(Number(r[k])) || Number(r[k])<0)) throw new Error(k+' must be a valid non-negative number');
  });
  if(r.rate!==undefined && r.rate!=='' && (!isFinite(Number(r.rate)) || Number(r.rate)<=0)) throw new Error('Exchange rate must be greater than zero');
  if(module==='Transactions' && !['Income','Expense'].includes(r.type)) throw new Error('Transaction type must be Income or Expense');
  if(module==='Transfers' && r.fromAccountId===r.toAccountId) throw new Error('Source and destination accounts must be different');
  if(module==='Transfers' && Number(r.amount)<=0) throw new Error('Transfer amount must be greater than zero');
  if(module==='Debts' && r.direction && !['I Owe','Owed To Me'].includes(r.direction)) throw new Error('Invalid debt direction');
}
function normalizeRecord_(module,r) {
  const rates=getSettings_().rates||{AED:1}, currency=r.currency||'AED';
  const configuredRate=(r.rate!==undefined&&r.rate!==''?Number(r.rate):Number(rates[currency]||0));
  if(currency!=='AED'&&(!isFinite(configuredRate)||configuredRate<=0)) throw new Error('Set a valid '+currency+' to AED exchange rate in Settings before saving this record');
  const rate=currency==='AED'?1:configuredRate; r.rate=rate;
  if(module==='Transactions') r.baseAmount=Number(r.amount||0)*rate;
  if(module==='Transfers') r.baseAmount=Number(r.amount||0)*rate;
  if(module==='Budgets') r.baseLimit=Number(r.limit||0)*rate;
  if(module==='Goals'){r.baseTarget=Number(r.target||0)*rate;r.baseSaved=Number(r.saved||0)*rate;}
  if(module==='Assets') r.baseValue=Number(r.value||0)*rate;
  if(module==='Debts') r.baseOutstanding=Number(r.outstanding||0)*rate;
  if(module==='Bills') r.baseAmount=Number(r.amount||0)*rate;
}
function deleteRecord(module,id) {
  if(!MODULES.includes(module)) throw new Error('Invalid module');
  const sh=getSheet_(module), list=rows_(module), idx=list.findIndex(x=>String(x.id)===String(id));
  if(idx<0) throw new Error('Record not found');
  const headers=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0], row=idx+2;
  const obj={}; headers.forEach((h,i)=>obj[h]=sh.getRange(row,i+1).getValue()); obj.archived=true; obj.updatedAt=new Date();
  sh.getRange(row,1,1,headers.length).setValues([headers.map(h=>obj[h]===undefined?'':obj[h])]);
  audit_('ARCHIVE',module,id,'Moved to recycle bin'); return {ok:true};
}
function restoreRecord(module,id) {
  if(!MODULES.includes(module)) throw new Error('Invalid module');
  const sh=getSheet_(module), list=rows_(module), idx=list.findIndex(x=>String(x.id)===String(id));
  if(idx<0) throw new Error('Record not found');
  const row=idx+2, headers=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0], vals=sh.getRange(row,1,1,headers.length).getValues()[0];
  vals[headers.indexOf('archived')]=false; vals[headers.indexOf('updatedAt')]=new Date(); sh.getRange(row,1,1,headers.length).setValues([vals]);
  audit_('RESTORE',module,id,'Restored from recycle bin'); return {ok:true};
}
function getRecycleBin(){ const out=[]; MODULES.forEach(m=>rows_(m).filter(r=>String(r.archived)==='true').forEach(r=>out.push({module:m,record:r}))); return out; }
function audit_(action,module,id,details){ getSheet_('AuditLog').appendRow([Utilities.getUuid(),new Date(),action,module,id,details]); }
function buildDashboard_() {
  const accounts=rows_('Accounts').filter(x=>String(x.archived)!=='true'), tx=rows_('Transactions').filter(x=>String(x.archived)!=='true'), transfers=rows_('Transfers').filter(x=>String(x.archived)!=='true');
  const income=tx.filter(x=>x.type==='Income').reduce((s,x)=>s+Number(x.baseAmount||0),0), expense=tx.filter(x=>x.type==='Expense').reduce((s,x)=>s+Number(x.baseAmount||0),0);
  const accountBalances=accounts.map(a=>{
    const opening=Number(a.openingBalance||0)*(Number((getSettings_().rates||{})[a.currency]||1));
    const ins=tx.filter(t=>t.accountId===a.id&&t.type==='Income').reduce((s,t)=>s+Number(t.baseAmount||0),0);
    const outs=tx.filter(t=>t.accountId===a.id&&t.type==='Expense').reduce((s,t)=>s+Number(t.baseAmount||0),0);
    const tin=transfers.filter(t=>t.toAccountId===a.id).reduce((s,t)=>s+Number(t.baseAmount||0),0);
    const tout=transfers.filter(t=>t.fromAccountId===a.id).reduce((s,t)=>s+Number(t.baseAmount||0),0);
    return {id:a.id,name:a.name,currency:a.currency,balance:opening+ins-outs+tin-tout};
  });
  const goals=rows_('Goals').filter(x=>String(x.archived)!=='true'), bills=rows_('Bills').filter(x=>String(x.archived)!=='true'&&x.status!=='Paid').sort((a,b)=>String(a.dueDate||'').localeCompare(String(b.dueDate||''))), debts=rows_('Debts').filter(x=>String(x.archived)!=='true');
  const budgets=rows_('Budgets').filter(x=>String(x.archived)!=='true').map(b=>{
    let from=b.startDate||'0000-01-01', to=b.endDate||'9999-12-31';
    const now=new Date(), y=Utilities.formatDate(now,APP.timezone,'yyyy'), m=Utilities.formatDate(now,APP.timezone,'MM');
    if(b.period==='Monthly'){from=y+'-'+m+'-01';to=Utilities.formatDate(new Date(Number(y),Number(m),0),APP.timezone,'yyyy-MM-dd');}
    else if(b.period==='Yearly'){from=y+'-01-01';to=y+'-12-31';}
    else if(b.period==='Weekly'){const d=new Date(now);const day=(d.getDay()+6)%7;d.setDate(d.getDate()-day);from=Utilities.formatDate(d,APP.timezone,'yyyy-MM-dd');d.setDate(d.getDate()+6);to=Utilities.formatDate(d,APP.timezone,'yyyy-MM-dd');}
    const spent=tx.filter(t=>t.type==='Expense'&&t.category===b.category&&t.date>=from&&t.date<=to).reduce((s,t)=>s+Number(t.baseAmount||0),0);
    return {...b,spent,remaining:Number(b.baseLimit||0)-spent,rangeStart:from,rangeEnd:to};
  });
  const assetTotal=rows_('Assets').filter(x=>String(x.archived)!=='true').reduce((s,a)=>s+Number(a.baseValue||0),0);
  const debtNet=debts.reduce((s,d)=>s+(d.direction==='Owed To Me'?1:-1)*Number(d.baseOutstanding||0),0);
  return {currency:APP.baseCurrency,income,expense,netCash:accountBalances.reduce((s,a)=>s+a.balance,0),netWorth:accountBalances.reduce((s,a)=>s+a.balance,0)+assetTotal+debtNet,assetTotal,debtNet,accountBalances,budgets,goals,bills,debts,recent:tx.slice(-8).reverse()};
}
function getDashboard(){return buildDashboard_();}
function saveTransfer(record) {
  const accounts=rows_('Accounts').filter(x=>String(x.archived)!=='true');
  if(!accounts.some(a=>a.id===record.fromAccountId)||!accounts.some(a=>a.id===record.toAccountId)) throw new Error('Select valid source and destination accounts');
  if(record.fromAccountId===record.toAccountId) throw new Error('Source and destination must be different');
  return saveRecord('Transfers',record);
}
function generateFinancialPDF(startDate,endDate,accountId) {
  const tx=rows_('Transactions').filter(x=>String(x.archived)!=='true'&&(!startDate||x.date>=startDate)&&(!endDate||x.date<=endDate)&&(!accountId||x.accountId===accountId));
  const totals={income:0,expense:0}; tx.forEach(t=>totals[t.type==='Income'?'income':'expense']+=Number(t.baseAmount||0));
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const body=tx.map(t=>'<tr><td>'+esc(t.date)+'</td><td>'+esc(t.type)+'</td><td>'+esc(t.category)+'</td><td>'+esc(t.amount)+' '+esc(t.currency)+'</td><td>AED '+Number(t.baseAmount||0).toFixed(2)+'</td><td>'+esc(t.note)+'</td></tr>').join('');
  const html='<html><head><style>body{font:10px Arial;color:#222}h1{color:#38245d}table{width:100%;border-collapse:collapse}th,td{padding:7px;border:1px solid #ddd;text-align:left}th{background:#eee}.totals{margin:16px 0;font-size:13px}</style></head><body><h1>'+APP.name+'</h1><h2>Financial Report</h2><p>Period: '+esc(startDate||'All')+' to '+esc(endDate||'All')+'</p><div class="totals">Income: AED '+totals.income.toFixed(2)+' &nbsp; Expenses: AED '+totals.expense.toFixed(2)+' &nbsp; Net: AED '+(totals.income-totals.expense).toFixed(2)+'</div><table><tr><th>Date</th><th>Type</th><th>Category</th><th>Amount</th><th>Base AED</th><th>Note</th></tr>'+body+'</table></body></html>';
  const blob=Utilities.newBlob(html,'text/html','report.html').getAs(MimeType.PDF).setName('Fahim-Finance-Report.pdf');
  const file=DriveApp.createFile(blob);
  return {url:file.getUrl(),name:file.getName(),income:totals.income,expense:totals.expense};
}
function exportBackup(){const backup={app:APP,createdAt:new Date().toISOString(),data:{}}; Object.keys(SCHEMA).forEach(n=>backup.data[n]=getSheet_(n).getDataRange().getValues()); return backup;}
function importBackup(backup) {
  if(!backup||!backup.data||typeof backup.data!=='object') throw new Error('Invalid backup file');
  Object.keys(SCHEMA).forEach(n=>{
    const rows=backup.data[n];
    if(!Array.isArray(rows)||!rows.length||!Array.isArray(rows[0])) throw new Error('Backup is missing valid sheet data: '+n);
    const headers=rows[0];
    SCHEMA[n].forEach(h=>{if(headers.indexOf(h)<0) throw new Error('Backup sheet '+n+' is missing column '+h);});
    rows.forEach((r,i)=>{if(!Array.isArray(r)||r.length!==headers.length) throw new Error('Invalid row '+(i+1)+' in '+n);});
  });
  const lock=LockService.getDocumentLock(); lock.waitLock(15000);
  try {
    Object.keys(SCHEMA).forEach(n=>{
      const rows=backup.data[n], sh=getSheet_(n);
      sh.clearContents();
      sh.getRange(1,1,rows.length,rows[0].length).setValues(rows);
      sh.setFrozenRows(1);
    });
    setupDatabase();
    audit_('IMPORT','Backup','all','Backup restored');
    return {ok:true};
  } finally {lock.releaseLock();}
}
