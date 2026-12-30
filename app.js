(() => {
'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const today=()=>new Date().toLocaleDateString('en-CA');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const STORE='rasd_local_v1';
function tr(m){if(state.settings.lang!=='en')return m;if(EN[m])return EN[m];let out=m;for(const [a,b] of Object.entries(EN).sort((x,y)=>y[0].length-x[0].length))if(a.length>4)out=out.replaceAll(a,b);return out}
const alert=m=>window.alert(tr(m)),confirm=m=>window.confirm(tr(m));
const seed={settings:{appName:'RASD QC',factoryName:'',inspectorName:'',logo:'',lang:'ar',theme:'light'},library:{warehouse:[],packing:[]},reports:[]};
let state=structuredClone(seed),page='home',draft=null,editingDefect=null;
function openDB(){return new Promise((resolve,reject)=>{if(!('indexedDB'in window)){resolve(null);return}let r=indexedDB.open('rasd-local-db',1);r.onupgradeneeded=()=>r.result.createObjectStore('state');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
let db=null;
async function load(){try{db=await openDB();if(db){let val=await new Promise((res,rej)=>{let r=db.transaction('state').objectStore('state').get(STORE);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});if(val)state={...structuredClone(seed),...val,settings:{...seed.settings,...val.settings},library:{...seed.library,...val.library}}}else{let v=localStorage.getItem(STORE);if(v)state={...structuredClone(seed),...JSON.parse(v)}}}catch(e){console.warn(e)}if(state.settings.appName==='رَصْد')state.settings.appName='RASD QC'}
const DEFECTS_VERSION=2;
const DEFAULT_DEFECTS={packing:[
 ['بدون استيكر هانج تاج','Missing hangtag sticker'],
 ['بدون هانج تاج','Missing hangtag'],
 ['هانج تاج خطأ','Wrong hangtag'],
 ['استيكر خطأ','Wrong sticker'],
 ['بدون تكت كم','Missing sleeve label'],
 ['بدون تكت ظهر','Missing back label'],
 ['بدون تكت صدر','Missing chest label'],
 ['بدون بادج شماعة','Missing hanger badge'],
 ['مقاس الشماعة خطأ','Wrong hanger size']
],warehouse:[
 ['تعشيق خطأ','Incorrect interlocking'],
 ['البضاعة مضغوطة','Goods are compressed'],
 ['تخزين في مكان خطأ','Stored in the wrong location'],
 ['الاستاند مكسور','Broken stand'],
 ['تعليق القطعة خطأ','Item hung incorrectly'],
 ['نظافة الممرات','Aisle cleanliness'],
 ['تكدس الاستاند','Overcrowded stand']
]};
// Each step runs once per device
const DEPT={packing:['التعبئة','Packing'],warehouse:['المخزن','Warehouse']};
const L=(ar,en)=>state.settings.lang==='en'?en:ar;
const secName=g=>g==='jacket'?L('جاكيت','Jacket'):g==='trousers'?L('بنطلون','Trousers'):'';
const deptLabel=d=>L(d.deptAr,d.deptEn)||L(d.deptEn,d.deptAr)||'';
const DEPTS={lining:['تحضيرات البطانة','Lining preparation'],press:['المكوى','Pressing'],sleeve:['تحضيرات الكم','Sleeve preparation'],assembly:['التجميع','Assembly'],trousers:['تحضيرات البنطلون','Trousers preparation']};
const NEW_DEFECTS={jacket:[['بدون تيكيت','Missing label','lining'],['تيكيت خطأ','Wrong label','lining'],['بدون زرار الجيب','Missing pocket button','press'],['زرار الكم مكسور','Broken sleeve button','sleeve'],['زرار خطأ','Wrong button','sleeve'],['بدون علاقة','Missing hanging loop','assembly'],['علاقة خطأ','Wrong hanging loop','assembly']],
 trousers:[['بدون تيكيت','Missing label','trousers'],['تيكيت خطأ','Wrong label','trousers'],['بدون زرار الجيب','Missing pocket button','assembly'],['زرار خطأ','Wrong button','assembly']]};
function addNewDefects(){for(const [group,list] of Object.entries(NEW_DEFECTS))list.forEach(([nameAr,nameEn,k],i)=>{const [deptAr,deptEn]=DEPTS[k],old=state.library.packing.find(x=>x.group===group&&x.nameAr===nameAr);if(old)Object.assign(old,{deptAr,deptEn});else state.library.packing.push({id:'v4-'+group+'-'+i,name:nameAr,nameAr,nameEn,group,deptAr,deptEn})})}
function seedDefects(){
 let v=state.settings.defectsVersion;if(v===4)return;
 if(v!==3){
 if(v!==2)for(const type of ['packing','warehouse'])state.library[type]=DEFAULT_DEFECTS[type].map(([nameAr,nameEn],i)=>({id:'v2-'+type+'-'+i,name:nameAr,nameAr,nameEn}));
 for(const type of ['packing','warehouse'])state.library[type]=state.library[type].map(x=>({deptAr:DEPT[type][0],deptEn:DEPT[type][1],...x}));
 const p=state.library.packing;
 state.library.packing=['jacket','trousers'].flatMap(g=>p.filter(x=>x.group!==(g==='jacket'?'trousers':'jacket')).map(x=>({...x,id:x.id+'-'+g,group:g})));
 }
 addNewDefects();state.settings.defectsVersion=4;
}
const isSplit=r=>r.type==='packing'&&(r.jacketQty!==undefined||r.trousersQty!==undefined);
function stats(r){const n=g=>r.defects.filter(d=>!g||d.group===g).reduce((a,d)=>a+(Number(d.qty)||0),0),pct=(a,b)=>b>0?(a*100/b).toFixed(1)+'%':'—';
 const j=Number(r.jacketQty)||0,t=Number(r.trousersQty)||0,total=isSplit(r)?j+t:Number(r.quantity)||0;
 return {total,count:n(),rate:pct(n(),total),j,t,jn:n('jacket'),tn:n('trousers'),jr:pct(n('jacket'),j),tr:pct(n('trousers'),t)}}
function liveStats(){const box=$('#liveStats');if(!box)return;
 const lib=state.library[draft.type],s=stats({...draft,defects:draft.defects.map(d=>({...d,group:(lib.find(x=>x.id===d.defectId)||d).group}))});
 const cell=(v,t)=>`<div class="stat"><b>${v}</b><span>${t}</span></div>`;
 box.innerHTML=cell(s.count,L('عدد العيوب','Defect count'))+cell(s.rate,L('النسبة المئوية','Defect rate'))+(draft.type==='packing'?cell(s.jr,L('نسبة الجاكيت','Jacket rate'))+cell(s.tr,L('نسبة البنطلون','Trousers rate')):'')}
async function save(){try{if(db)await new Promise((res,rej)=>{let t=db.transaction('state','readwrite');t.objectStore('state').put(state,STORE);t.oncomplete=res;t.onerror=()=>rej(t.error)});else localStorage.setItem(STORE,JSON.stringify(state))}catch(e){alert('مساحة التخزين غير كافية. صدّر نسخة احتياطية واحذف الصور الكبيرة غير الضرورية.');throw e}}
function setPage(p){if(draft?.editing)draft=null;page=p;render();window.scrollTo(0,0)}
function imgLogo(){return state.settings.logo||'./assets/rasd-icon.png'}
function pageTitle(k){return k==='warehouse'?'عيوب المخزن':'عيوب التعبئة'}
function defectLabel(d){const en=state.settings.lang==='en';return en?(d.nameEn||d.name||d.nameAr||''):(d.nameAr||d.name||d.nameEn||'')}
function applyTheme(){document.documentElement.dataset.theme=state.settings.theme==='dark'?'dark':'light';const b=$('#themeBtn');if(b){b.textContent=state.settings.theme==='dark'?'☀':'☾';b.title=state.settings.theme==='dark'?'الوضع الفاتح':'الوضع الداكن'}}
function fmtDate(d){try{return new Date(d+'T12:00:00').toLocaleDateString(state.settings.lang==='en'?'en-US':'ar-EG')}catch{return d}}
function render(){ $('#brandName').textContent=state.settings.appName||'RASD QC';const root=$('#view');
 if(page==='home')root.innerHTML=home();
 else if(page==='warehouse'||page==='packing')root.innerHTML=inspectionPage(page);
 else if(page==='archive')root.innerHTML=archivePage();
 else if(page==='library')root.innerHTML=libraryPage();
 else if(page==='settings'||page==='more')root.innerHTML=morePage();
 bind();applyLanguage();applyTheme();}
function home(){let wh=state.reports.filter(x=>x.type==='warehouse').length,pk=state.reports.filter(x=>x.type==='packing').length;return `<div class="container">
 <section class="card hero"><h1>رَصْد</h1><p>تسجيل عيوب المخزن والتعبئة، مع الصور وتقارير PDF في خطوات بسيطة.</p><div class="actions">
 <button class="action-card" data-go="warehouse"><i>▤</i><b>عيوب المخزن</b><span>ابدأ تقرير مخزن جديد</span></button>
 <button class="action-card" data-go="packing"><i>▣</i><b>عيوب التعبئة</b><span>ابدأ تقرير تعبئة جديد</span></button></div></section>
 <div class="section-title">ملخص التقارير</div><div class="stat-grid">
 <div class="stat"><b>${state.reports.length}</b><span>إجمالي التقارير</span></div><div class="stat"><b>${wh}</b><span>تقارير المخزن</span></div><div class="stat"><b>${pk}</b><span>تقارير التعبئة</span></div><div class="stat"><b>${state.library.warehouse.length+state.library.packing.length}</b><span>عيوب بالمكتبة</span></div></div>
 <section class="card" style="margin-top:14px"><div class="section-title">اختصارات</div><div class="grid2"><button class="btn secondary" data-go="archive">أرشيف التقارير</button><button class="btn outline" data-go="library">إدارة مكتبة العيوب</button></div></section>
 <p class="footnote">كل البيانات محفوظة على هذا الجهاز فقط. لا توجد مزامنة بين أجهزة المفتشين.</p></div>`}
function inspectionPage(type){if(!draft||draft.type!==type)draft={id:uid(),type,date:today(),inspector:state.settings.inspectorName,quantity:'',defects:[],notes:''};
 const lib=state.library[type]||[];
 return `<div class="container"><div class="page-head"><div><h1>${pageTitle(type)}</h1><p>${draft.editing?L('تعديل تقرير محفوظ','Editing a saved report'):'تقرير جديد — البيانات الأساسية والصور'}</p></div><button class="btn outline small" data-go="home">رجوع</button></div>
 <div class="card"><div class="section-title">بيانات التقرير</div><div class="grid2">
 <div class="field"><label>اسم المفتش</label><input id="inspector" value="${esc(draft.inspector)}" placeholder="اكتب اسم المفتش"></div>
 <div class="field"><label>التاريخ</label><input id="date" type="date" value="${esc(draft.date)}"></div></div>
 <div class="field"><label>مشرف القسم</label><input id="supervisor" value="${esc(draft.supervisor||'')}" placeholder="اكتب اسم مشرف القسم"></div>
 ${type==='packing'?`<div class="grid2">${[['jacketQty',L('كمية فحص الجاكيت','Jackets checked')],['trousersQty',L('كمية فحص البنطلون','Trousers checked')]].map(([k,t])=>`<div class="field"><label>${t}</label><input id="${k}" type="number" min="0" inputmode="numeric" value="${esc(draft[k]||'')}"></div>`).join('')}</div>`:`<div class="field"><label>الكمية</label><input id="quantity" type="number" min="0" inputmode="numeric" value="${esc(draft.quantity)}" placeholder="إجمالي الكمية"></div>`}</div>
 <div class="card"><div class="section-title"><span>تفاصيل العيوب</span><span class="badge-count">${draft.defects.length} عيب</span></div>
 ${draft.defects.length?draft.defects.map((d,i)=>defectEditor(d,i,lib)).join(''):`<div class="empty"><strong>لا توجد عيوب مسجلة</strong>اضغط إضافة عيب لبدء التسجيل.</div>`}
 <button class="btn secondary full" id="addDefect">＋ إضافة عيب</button></div>
 <div class="card"><div class="stat-grid" id="liveStats"></div></div>
 <div class="card"><div class="field"><label>ملاحظات المفتش (اختياري)</label><textarea id="notes" rows="2" placeholder="أي ملاحظات إضافية...">${esc(draft.notes)}</textarea></div>
 <button class="btn full" id="saveReport">${draft.editing?L('حفظ التعديلات','Save changes'):'حفظ التقرير'}</button></div></div>`}
function defectEditor(d,i,lib){const opt=x=>`<option value="${esc(x.id)}" ${d.defectId===x.id?'selected':''}>${esc((x.group?secName(x.group)+' - ':'')+defectLabel(x))}</option>`;let opts=['jacket','trousers'].map(g=>{const a=lib.filter(x=>x.group===g);return a.length?`<optgroup label="${secName(g)}">${a.map(opt).join('')}</optgroup>`:''}).join('')+lib.filter(x=>!x.group).map(opt).join('');if(d.defectId&&!lib.some(x=>x.id===d.defectId))opts+=opt({...d,id:d.defectId});return `<div class="defect-row" data-defect="${d.id}"><div class="defect-top"><b>العيب ${i+1}</b><button class="btn danger small" data-remove-defect="${d.id}">حذف</button></div>
 <div class="field"><label>اسم العيب</label><select data-defect-select="${d.id}"><option value="">اختر العيب من المكتبة</option>${opts}</select></div>
 <div class="field"><label>كمية العيب</label><input type="number" min="1" inputmode="numeric" data-defect-qty="${d.id}" value="${esc(d.qty)}" placeholder="عدد القطع"></div>
 <div class="photo-actions"><button class="btn outline small" data-camera="${d.id}">📷 تصوير بالكاميرا</button><button class="btn outline small" data-gallery="${d.id}">▧ اختيار صور</button></div>
 <div class="photo-grid">${(d.photos||[]).map((src,j)=>`<div class="photo-thumb"><img src="${src}"><button title="حذف الصورة" data-remove-photo="${d.id}:${j}">×</button></div>`).join('')}</div>
 <div class="muted" style="font-size:10px;margin-top:7px">${(d.photos||[]).length} صورة مضافة</div></div>`}
function archivePage(){let rows=[...state.reports].sort((a,b)=>b.createdAt-a.createdAt);return `<div class="container"><div class="page-head"><div><h1>أرشيف التقارير</h1><p>التقارير المحفوظة على هذا الجهاز</p></div><span class="badge-count">${rows.length} تقرير</span></div>
 <div class="archive-filter"><select id="archiveType"><option value="all">كل التقارير</option><option value="warehouse">المخزن</option><option value="packing">التعبئة</option></select><input class="search" id="archiveSearch" placeholder="بحث باسم المفتش أو التاريخ"></div>
 <button class="btn full" id="openSummary" style="margin-bottom:12px">${L('تقرير مجمع (يومي / أسبوعي / شهري)','Summary report (day / week / month)')}</button>
 <div class="card" id="archiveRows">${rows.length?rows.map(reportRow).join(''):`<div class="empty"><strong>الأرشيف فارغ</strong>التقارير التي تحفظها ستظهر هنا.</div>`}</div></div>`}
function reportRow(r){let photos=r.defects.reduce((n,d)=>n+(d.photos||[]).length,0);return `<div class="list-item" data-report-row="${r.id}"><div class="grow"><b>${pageTitle(r.type)}</b><small>${esc(r.inspector)}${r.supervisor?` · ${esc(r.supervisor)}`:''} · ${fmtDate(r.date)} · كمية ${esc(r.quantity||'—')} · ${r.defects.length} عيب · ${photos} صورة</small></div><div class="tools"><button class="btn small" data-open="${r.id}">فتح</button><button class="btn secondary small" data-edit="${r.id}">${L('تعديل','Edit')}</button><button class="btn outline small" data-pdf="${r.id}">PDF</button><button class="btn danger small" data-delete-report="${r.id}">×</button></div></div>`}
function libraryPage(){const en=state.settings.lang==='en';return `<div class="container"><div class="page-head"><div><h1>${en?'Defect Library Management':'إدارة مكتبة العيوب'}</h1><p>${en?'Enter each defect in Arabic and English. The app displays the selected language.':'أدخل اسم كل عيب بالعربية والإنجليزية، وسيظهر حسب لغة التطبيق المختارة.'}</p></div></div>
 <div class="card"><div class="section-title"><span>${en?'Warehouse Defects':'عيوب المخزن'}</span><button class="btn small" data-add-lib="warehouse">＋ ${en?'Add Defect':'إضافة عيب'}</button></div>${libraryRows('warehouse')}</div>
 <div class="card"><div class="section-title"><span>${en?'Packing Defects':'عيوب التعبئة'}</span><button class="btn small" data-add-lib="packing">＋ ${en?'Add Defect':'إضافة عيب'}</button></div>${libraryRows('packing')}</div></div>`}
function libraryRows(type){const arr=state.library[type]||[];if(!arr.length)return `<div class="empty">${L('لا توجد عيوب مضافة حتى الآن.','No defects have been added yet.')}</div>`;return ['jacket','trousers'].map(g=>{const a=arr.filter(d=>d.group===g);return a.length?`<div class="library-group"><h3>${secName(g)}</h3>${a.map(d=>libraryRow(type,d)).join('')}</div>`:''}).join('')+arr.filter(d=>!d.group).map(d=>libraryRow(type,d)).join('')}
function libraryRow(type,d){const en=state.settings.lang==='en';return `<div class="list-item"><div class="grow"><b>${esc(defectLabel(d))}</b><small>${esc(deptLabel(d))}</small></div><div class="tools"><button class="btn outline small" data-edit-lib="${type}:${d.id}">${en?'Edit':'تعديل'}</button><button class="btn danger small" data-del-lib="${type}:${d.id}">${en?'Delete':'مسح العيب'}</button></div></div>`}
function morePage(){return `<div class="container"><div class="page-head"><div><h1>المزيد والإعدادات</h1><p>إعدادات هذا الجهاز فقط</p></div></div>
 <div class="card"><div class="section-title">إعدادات التقرير</div><div class="field"><label>اسم التطبيق</label><input id="appName" value="${esc(state.settings.appName)}"></div>
 <div class="field"><label>اسم المصنع</label><input id="factoryName" value="${esc(state.settings.factoryName)}" placeholder="اسم المصنع الذي يظهر في التقرير"></div>
 <div class="field"><label>اسم المفتش الافتراضي</label><input id="settingsInspector" value="${esc(state.settings.inspectorName)}" placeholder="يظهر تلقائياً في التقارير"></div>
 <div class="field"><label>لوجو المصنع</label><div style="display:flex;align-items:center;gap:12px"><img class="logo-preview" id="logoPreview" src="${imgLogo()}"><div><input type="file" id="logoFile" accept="image/*"><button class="btn outline small" id="removeLogo">إزالة اللوجو</button></div></div></div>
 <div class="field"><label>تنسيق صفحات الصور في PDF</label><div class="notice">كل صفحة A4 تحتوي على 6 صور بأبعادها الأصلية. تظهر الصور التي أضفتها فقط.</div></div>
 <button class="btn full" id="saveSettings">حفظ الإعدادات</button></div>
 <div class="card"><div class="section-title">النسخ الاحتياطي ونقل البيانات</div><p class="muted">احفظ نسخة تشمل التقارير والصور ومكتبة العيوب والإعدادات. احتفظ بها في مكان آمن لاستعادتها عند تغيير الهاتف.</p><div class="grid2"><button class="btn secondary" id="exportBackup">تصدير نسخة احتياطية</button><label class="btn outline" style="text-align:center">استيراد نسخة احتياطية<input type="file" id="importBackup" accept="application/json,.json" hidden></label></div></div>
 <div class="notice">مهم: كل جهاز له قاعدة بيانات مستقلة. لا يرى المدير تقارير المفتشين من جهازه، ولا تنتقل التعديلات بين الأجهزة تلقائياً. مشاركة ملف PDF عبر واتساب لا تنقل قاعدة البيانات.</div></div>`}
function bind(){const os=$('#openSummary');if(os)os.onclick=summaryModal;
 $$('[data-go]').forEach(b=>b.onclick=()=>setPage(b.dataset.go));
 $$('[data-page]').forEach(b=>b.onclick=()=>setPage(b.dataset.page));

 if(page==='warehouse'||page==='packing'){
  $('#inspector').oninput=e=>draft.inspector=e.target.value;$('#supervisor').oninput=e=>draft.supervisor=e.target.value;$('#date').onchange=e=>draft.date=e.target.value;$$('#quantity,#jacketQty,#trousersQty').forEach(el=>el.oninput=()=>{draft[el.id]=el.value;liveStats()});liveStats();$('#notes').oninput=e=>draft.notes=e.target.value;
  $$('[data-defect-select]').forEach(el=>el.onchange=e=>{let d=draft.defects.find(x=>x.id===el.dataset.defectSelect);d.defectId=e.target.value;liveStats()});
  $$('[data-defect-qty]').forEach(el=>el.oninput=e=>{let d=draft.defects.find(x=>x.id===el.dataset.defectQty);d.qty=e.target.value;liveStats()});
  $$('[data-remove-defect]').forEach(b=>b.onclick=()=>{draft.defects=draft.defects.filter(d=>d.id!==b.dataset.removeDefect);render()});
  $$('[data-camera]').forEach(b=>b.onclick=()=>photoPicker(b.dataset.camera,true));
  $$('[data-gallery]').forEach(b=>b.onclick=()=>photoPicker(b.dataset.gallery,false));
  $$('[data-remove-photo]').forEach(b=>b.onclick=()=>{let [id,j]=b.dataset.removePhoto.split(':');let d=draft.defects.find(x=>x.id===id);d.photos.splice(Number(j),1);render()});
  $('#addDefect').onclick=()=>{if(!state.library[page].length){alert('أضف عيوباً إلى مكتبة '+pageTitle(page)+' أولاً من صفحة مكتبة العيوب.');return}draft.defects.push({id:uid(),defectId:'',qty:'',photos:[]});render()};
  $('#saveReport').onclick=saveReport;
 }
 if(page==='archive'){filterArchive();$('#archiveType').onchange=filterArchive;$('#archiveSearch').oninput=filterArchive;$$('[data-open]').forEach(b=>b.onclick=()=>openReport(b.dataset.open));$$('[data-edit]').forEach(b=>b.onclick=()=>editReport(b.dataset.edit));$$('[data-pdf]').forEach(b=>b.onclick=()=>downloadPdf(b.dataset.pdf));$$('[data-delete-report]').forEach(b=>b.onclick=()=>deleteReport(b.dataset.deleteReport))}
 if(page==='library'){
  $$('[data-add-lib]').forEach(b=>b.onclick=()=>editLibrary(b.dataset.addLib));
  $$('[data-edit-lib]').forEach(b=>b.onclick=()=>{let [t,id]=b.dataset.editLib.split(':');editLibrary(t,id)});
  $$('[data-del-lib]').forEach(b=>b.onclick=()=>{let [t,id]=b.dataset.delLib.split(':');if(confirm('حذف هذا العيب من المكتبة؟')){state.library[t]=state.library[t].filter(x=>x.id!==id);save().then(render)}});
 }
 if(page==='settings'||page==='more'){
  $('#saveSettings').onclick=saveSettings;$('#logoFile').onchange=readLogo;$('#removeLogo').onclick=()=>{state.settings.logo='';$('#logoPreview').src=imgLogo()};
  $('#exportBackup').onclick=exportBackup;$('#importBackup').onchange=importBackup;
 }
}
function photoPicker(id,camera){let inp=document.createElement('input');inp.type='file';inp.accept='image/*';inp.multiple=!camera;if(camera)inp.setAttribute('capture','environment');inp.onchange=async()=>{let d=draft.defects.find(x=>x.id===id);for(let f of [...inp.files]){let data=await compressImage(f);d.photos.push(data)}render()};inp.click()}
function compressImage(file){return new Promise((resolve,reject)=>{let r=new FileReader();r.onerror=reject;r.onload=()=>{let im=new Image();im.onload=()=>{let max=1800,scale=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*scale);c.height=Math.round(im.height*scale);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);resolve(c.toDataURL('image/jpeg',.82))};im.onerror=reject;im.src=r.result};r.readAsDataURL(file)})}
async function saveReport(){if(!draft.inspector.trim()){alert('اكتب اسم المفتش.');return}if(draft.type==='packing'){draft.quantity=String((Number(draft.jacketQty)||0)+(Number(draft.trousersQty)||0));draft.jacketQty=draft.jacketQty||'';draft.trousersQty=draft.trousersQty||''}
 if(!draft.quantity||Number(draft.quantity)<=0){alert('اكتب الكمية.');return}
 for(const g of ['jacket','trousers'])if(draft.type==='packing'&&!(Number(draft[g+'Qty'])>0)&&draft.defects.some(d=>(state.library.packing.find(x=>x.id===d.defectId)||d).group===g)){alert(g==='jacket'?'اكتب كمية فحص الجاكيت.':'اكتب كمية فحص البنطلون.');return}if(!draft.defects.length){if(!confirm('لم تسجل أي عيوب. هل تريد حفظ التقرير بدون عيوب؟'))return}
 for(let d of draft.defects){if(!d.defectId){alert('اختر اسم العيب لكل سطر.');return}if(!d.qty||Number(d.qty)<=0){alert('اكتب كمية كل عيب.');return}}
 let rec={...draft,createdAt:Date.now(),defects:draft.defects.map(d=>{let lib=(state.library[draft.type]||[]).find(x=>x.id===d.defectId);return {...d,nameAr:lib?lib.nameAr||lib.name:d.nameAr||'',nameEn:lib?lib.nameEn||lib.name:d.nameEn||'',group:(lib||d).group||'',deptAr:(lib||d).deptAr||'',deptEn:(lib||d).deptEn||'',photos:[...d.photos]}})};const edited=rec.editing;delete rec.editing;if(edited){const old=state.reports.find(x=>x.id===rec.id);rec.createdAt=old.createdAt;state.reports[state.reports.indexOf(old)]=rec}else state.reports.push(rec);await save();draft=null;alert(edited?L('تم حفظ التعديلات.','Changes saved.'):'تم حفظ التقرير على هذا الجهاز.');setPage('archive')}
function editLibrary(type,id){const old=id?state.library[type].find(x=>x.id===id):null;
 const field=(k,label,val,ltr)=>`<div class="field"><label>${label}</label><input id="${k}" ${ltr?'dir="ltr"':''} value="${esc(val||'')}"></div>`;
 const sec=type==='packing'?`<div class="field"><label>${L('جاكيت أو بنطلون','Jacket or trousers')}</label><select id="libGroup">${old?'':`<option value="both">${L('الاثنين','Both')}</option>`}${['jacket','trousers'].map(g=>`<option value="${g}" ${old?.group===g?'selected':''}>${secName(g)}</option>`).join('')}</select></div>`:'';
 modal(`<h2>${old?'تعديل العيب':'إضافة عيب جديد'}</h2>${sec}${field('libNameAr','اسم العيب بالعربي',old?.nameAr||old?.name)}${field('libNameEn','اسم العيب بالإنجليزي',old?.nameEn||old?.name,true)}${field('libDeptAr',L('اسم القسم بالعربي','Department in Arabic'),old?old.deptAr:DEPT[type][0])}${field('libDeptEn',L('اسم القسم بالإنجليزي','Department in English'),old?old.deptEn:DEPT[type][1],true)}<div class="modal-actions"><button class="btn outline" id="cancelModal">إلغاء</button><button class="btn" id="saveLib">حفظ العيب</button></div>`);
 $('#cancelModal').onclick=closeModal;$('#saveLib').onclick=async()=>{const v=k=>$('#'+k).value.trim(),nameAr=v('libNameAr'),nameEn=v('libNameEn');if(!nameAr||!nameEn){alert('اكتب اسم العيب بالعربي والإنجليزي.');return}
  const data={name:nameAr,nameAr,nameEn,deptAr:v('libDeptAr'),deptEn:v('libDeptEn')},g=type==='packing'?v('libGroup'):'';
  if(old)Object.assign(old,data,g?{group:g}:{});else for(const x of g==='both'?['jacket','trousers']:[g])state.library[type].push({id:uid(),...data,...(x?{group:x}:{})});
  await save();closeModal();render()}}
function modal(html){$('#modalRoot').innerHTML=`<div class="modal-backdrop"><div class="modal">${html}</div></div>`;applyLanguage()}
function closeModal(){$('#modalRoot').innerHTML=''}
function filterArchive(){let type=$('#archiveType').value,q=$('#archiveSearch').value.toLowerCase();let rows=state.reports.filter(r=>(type==='all'||r.type===type)&&(`${r.inspector} ${r.supervisor||''} ${r.date} ${pageTitle(r.type)}`.toLowerCase().includes(q))).sort((a,b)=>b.createdAt-a.createdAt);$('#archiveRows').innerHTML=rows.length?rows.map(reportRow).join(''):`<div class="empty">لا توجد تقارير مطابقة.</div>`;$$('[data-open]').forEach(b=>b.onclick=()=>openReport(b.dataset.open));$$('[data-edit]').forEach(b=>b.onclick=()=>editReport(b.dataset.edit));$$('[data-pdf]').forEach(b=>b.onclick=()=>downloadPdf(b.dataset.pdf));$$('[data-delete-report]').forEach(b=>b.onclick=()=>deleteReport(b.dataset.deleteReport))}
function editReport(id){const r=state.reports.find(x=>x.id===id);if(!r)return;setPage(r.type);draft={...structuredClone(r),editing:true};render()}
const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
function summaryData(type,from,to){const reports=state.reports.filter(r=>r.type===type&&r.date>=from&&r.date<=to),sum=k=>reports.reduce((a,r)=>a+(Number(r[k])||0),0);
 const defects=reports.flatMap(r=>r.defects),merged=new Map();
 defects.forEach(d=>{const name=getDefName(d.defectId,type,d),dept=deptLabel(d)||L('غير محدد','Not set'),k=[name,d.group||'',dept].join('|'),m=merged.get(k);if(m)m.qty+=Number(d.qty)||0;else merged.set(k,{name,dept,group:d.group,qty:Number(d.qty)||0})});
 const rows=[...merged.values()].sort((a,b)=>b.qty-a.qty),byDept=new Map();rows.forEach(x=>byDept.set(x.dept,(byDept.get(x.dept)||0)+x.qty));
 const count=rows.reduce((a,x)=>a+x.qty,0),n=g=>rows.filter(x=>x.group===g).reduce((a,x)=>a+x.qty,0),pct=(a,b)=>b>0?(a*100/b).toFixed(1)+'%':'—',total=sum('quantity'),j=sum('jacketQty'),t=sum('trousersQty');
 return {type,from,to,reports:reports.length,rows,depts:[...byDept].sort((a,b)=>b[1]-a[1]),count,total,rate:pct(count,total),j,t,jn:n('jacket'),tn:n('trousers'),jr:pct(n('jacket'),j),tr:pct(n('trousers'),t)}}
function summaryModal(){const today=ymd(new Date());
 const opt=(v,ar,en)=>`<option value="${v}">${L(ar,en)}</option>`,date=(id,label)=>`<div class="field"><label>${label}</label><input type="date" id="${id}" value="${today}"></div>`;
 modal(`<h2>${L('تقرير مجمع','Summary report')}</h2><div class="field"><label>${L('نوع التقرير','Report type')}</label><select id="sumType">${opt('packing','التعبئة','Packing')}${opt('warehouse','المخزن','Warehouse')}</select></div>
 <div class="field"><label>${L('الفترة','Period')}</label><select id="sumPeriod">${opt('day','اليوم','Today')}${opt('week','آخر 7 أيام','Last 7 days')}${opt('month','هذا الشهر','This month')}${opt('custom','من تاريخ إلى تاريخ','Custom dates')}</select></div>
 <div class="grid2">${date('sumFrom',L('من','From'))}${date('sumTo',L('إلى','To'))}</div><p id="sumInfo"></p>
 <div class="modal-actions"><button class="btn" id="sumPdf">PDF</button><button class="btn secondary" id="sumShare">${L('واتساب','WhatsApp')}</button><button class="btn outline" id="cancelModal">${L('إغلاق','Close')}</button></div>`);
 const data=()=>summaryData($('#sumType').value,$('#sumFrom').value,$('#sumTo').value);
 const update=()=>{const x=data();$('#sumInfo').innerHTML=x.reports?`<b>${L('عدد التقارير','Reports')}: ${x.reports}<br>${L('كمية الفحص','Quantity checked')}: ${x.total}<br>${L('عدد العيوب','Defects')}: ${x.count} (\u200E${x.rate})</b>`:L('لا توجد تقارير في هذه الفترة.','No reports in this period.');$('#sumPdf').disabled=$('#sumShare').disabled=!x.reports};
 $('#sumPeriod').onchange=e=>{const v=e.target.value,d=new Date();if(v!=='custom'){if(v==='week')d.setDate(d.getDate()-6);if(v==='month')d.setDate(1);$('#sumFrom').value=ymd(d);$('#sumTo').value=today}update()};
 $('#sumType').onchange=update;$('#sumFrom').onchange=$('#sumTo').onchange=()=>{$('#sumPeriod').value='custom';update()};
 $('#cancelModal').onclick=closeModal;$('#sumPdf').onclick=()=>{const o=makeSummaryPdf(data());if(o)downloadBlob(o.blob,o.filename)};
 $('#sumShare').onclick=()=>{const o=makeSummaryPdf(data());if(o)shareOut(o,tr('تقرير عيوب الجودة'))};update()}
// One page without photos (a very long defect list continues on another page)
function makeSummaryPdf(x){if(!window.jspdf?.jsPDF){alert('تعذر تحميل مكتبة PDF. تأكد من الاتصال بالإنترنت ثم أعد المحاولة.');return}
 const {jsPDF}=window.jspdf,pdf=new jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true}),en=state.settings.lang==='en',K=6,split=x.type==='packing'&&(x.j>0||x.t>0);
 const c=document.createElement('canvas');c.width=210*K;c.height=297*K;const g=c.getContext('2d');let y,logo,first=true;
 const X=(a,w=0)=>en?a:210-a-w;
 const box=(a,b,w,h,fill,stroke)=>{g.beginPath();g.roundRect(a,b,w,h,1.2);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=.3;g.stroke()}};
 const text=(v,a,b,size=3.4,color='#12301c',align,max=190)=>{v=String(v);g.font=`700 ${size}px Cairo,Tahoma,Arial`;g.fillStyle=color;g.direction=/[\u0600-\u06FF]/.test(v)?'rtl':'ltr';g.textAlign=align||(en?'left':'right');g.fillText(v,a,b,max)};
 const cell=(v,a,w,b,size,color)=>text(v,X(a,w)+w/2,b,size,color,'center',w-3);
 const start=()=>{g.setTransform(K,0,0,K,0,0);g.fillStyle='#fff';g.fillRect(0,0,210,297);box(8,8,194,37,'#b7db9c');
  logo=state.settings.logo||(defaultLogo.complete&&defaultLogo.naturalWidth?defaultLogo:null);if(logo)box(12,11,22,22,'#fff');
  text(x.type==='packing'?L('التقرير المجمع لعيوب التعبئة','Packing Defects Summary'):L('التقرير المجمع لعيوب المخزن','Warehouse Defects Summary'),12,41,5.6,'#12301c','left',150);
  if(state.settings.factoryName)text(state.settings.factoryName,198,19,4.4,'#12301c','right',120);
  text(x.from===x.to?x.from:L('من ','From ')+x.from+L(' إلى ',' to ')+x.to,198,27,3.4,'#12301c','right');text(L('عدد التقارير: ','Reports: ')+x.reports,198,34,3.4,'#12301c','right');y=49};
 const finish=()=>{if(!first)pdf.addPage();first=false;pdf.addImage(c.toDataURL('image/jpeg',.92),'JPEG',0,0,210,297,undefined,'FAST');
  if(logo)try{const str=typeof logo==='string',q=str?pdf.getImageProperties(logo):{width:logo.naturalWidth,height:logo.naturalHeight},k=20/Math.max(q.width,q.height),w=q.width*k,h=q.height*k;pdf.addImage(logo,str?dataFormat(logo):'PNG',13+(20-w)/2,12+(20-h)/2,w,h,undefined,'FAST')}catch(e){console.warn(e)}};
 const bar=v=>{box(8,y,194,8,'#b7db9c');text(v,X(12),y+5.6,3.8);y+=10};
 start();
 const tiles=split?[[L('فحص الجاكيت','Jackets checked'),x.j,'#0f4c7a',L('العيوب ','Defects ')+x.jn+' | \u200E'+x.jr],[L('فحص البنطلون','Trousers checked'),x.t,'#388a47',L('العيوب ','Defects ')+x.tn+' | \u200E'+x.tr]]:[[L('كمية الفحص','Quantity checked'),x.total,'#0f4c7a']];
 tiles.push([L('عدد العيوب','Defects found'),x.count,'#c53a3c'],[L('النسبة المئوية','Defect rate'),x.rate,'#e08126']);
 const tw=(194-(tiles.length-1)*3)/tiles.length;
 tiles.forEach(([k,v,color,sub],i)=>{const a=8+i*(tw+3);box(X(a,tw),y,tw,22,color);cell(k,a,tw,y+6,3,'#fff');cell(v,a,tw,y+14,6.5,'#fff');if(sub)cell(sub,a,tw,y+19.5,2.7,'#fff')});
 y+=26;
 const cols=split?[[L('اسم العيب','Defect name'),76],[L('جاكيت/بنطلون','Jacket/Trousers'),34],[L('العدد','Qty'),24],[L('القسم','Department'),60]]:[[L('اسم العيب','Defect name'),100],[L('العدد','Qty'),30],[L('القسم','Department'),64]];
 const deptH=Math.max(50,10+x.depts.length*6),h=Math.min(7,Math.max(4,(285-y-22-deptH)/(x.rows.length+2)));
 const row=(vals,fill)=>{let a=8;vals.forEach((v,i)=>{const w=cols[i][1];box(X(a,w),y,w,h,fill,'#cfd8cc');cell(v,a,w,y+h*.72,Math.min(3.2,h*.62));a+=w});y+=h};
 const head=()=>row(cols.map(v=>v[0]),'#c8e3b4');
 const room=n=>{if(y+n>287){finish();start();return true}return false};
 bar(L('تفاصيل العيوب','Details of defects found'));head();
 x.rows.forEach((d,i)=>{if(room(h))head();row(split?[d.name,secName(d.group)||'-',d.qty,d.dept]:[d.name,d.qty,d.dept],i%2?'#fbf9f3':'#fff')});
 room(h);row(split?[L('الإجمالي','Total'),'',x.count,'']:[L('الإجمالي','Total'),x.count,''],'#e3f0d8');y+=4;
 if(x.count>0){const colors=['#2461a3','#4aa55a','#e79a2f','#c53a3c','#7b5ea7','#2a9d9b','#8a6d3b','#d0588f'];room(10+deptH);bar(L('إجمالي العيوب حسب القسم','Total defects by department'));
  const top=y;cell(L('القسم','Department'),8,70,y+5,3);cell(L('العدد','Total'),78,28,y+5,3);cell(L('من الفحص','Of checked'),106,30,y+5,3);y+=8;
  x.depts.forEach(([k,n],i)=>{box(X(10,4),y+1,4,4,colors[i%8]);text(k,X(17),y+4.4,3.2,'#12301c',null,58);cell(n,78,28,y+4.4,3.2);cell(x.total>0?(n*100/x.total).toFixed(1)+'%':'—',106,30,y+4.4,3.2);y+=6});
  let a=-Math.PI/2;const cx=X(170),cy=top+22;x.depts.forEach(([k,n],i)=>{const b=a+n/x.count*Math.PI*2;g.beginPath();g.arc(cx,cy,21,a,b);g.arc(cx,cy,11.5,b,a,true);g.fillStyle=colors[i%8];g.fill();a=b});
  text(x.count,cx,cy+1,7,'#12301c','center');text(L('عيوب','Defects'),cx,cy+6,3,'#12301c','center')}
 finish();return {blob:pdf.output('blob'),filename:safeFile(`summary-${x.type}-${x.from}_${x.to}`)+'.pdf',pdf}}
function downloadPdf(id){const out=makePdf(state.reports.find(r=>r.id===id));if(out)downloadBlob(out.blob,out.filename)}
function openReport(id){const r=state.reports.find(x=>x.id===id);if(!r)return;
 const defects=r.defects.map((d,i)=>`<div class="defect-row"><div class="defect-top"><b>${i+1}. ${d.group?secName(d.group)+' - ':''}${esc(defectLabel(d))}</b><span class="pill">كمية ${esc(d.qty)}</span></div><div class="photo-grid">${(d.photos||[]).map(src=>`<div class="photo-thumb"><img src="${src}"></div>`).join('')}</div></div>`).join('');
 modal(`<h2>${pageTitle(r.type)}</h2><p class="muted">${r.supervisor?`مشرف القسم: ${esc(r.supervisor)}<br>`:''}${esc(r.inspector)} · ${fmtDate(r.date)} · كمية ${esc(r.quantity||'—')}</p><p><b>${L('عدد العيوب','Defect count')}: ${stats(r).count} · ${L('النسبة','Rate')}: ${stats(r).rate}</b>${isSplit(r)?`<br>${secName('jacket')}: ${stats(r).jn} / ${stats(r).j} (${stats(r).jr})<br>${secName('trousers')}: ${stats(r).tn} / ${stats(r).t} (${stats(r).tr})`:''}</p>${defects||'<div class="empty">لا توجد عيوب مسجلة</div>'}${r.notes?`<div class="field"><label>ملاحظات المفتش</label><div>${esc(r.notes)}</div></div>`:''}<div class="modal-actions"><button class="btn" id="viewPdf">تنزيل PDF</button><button class="btn secondary" id="viewShare">واتساب</button><button class="btn outline" id="cancelModal">إغلاق</button></div>`);
 $('#cancelModal').onclick=closeModal;$('#viewPdf').onclick=()=>downloadPdf(id);$('#viewShare').onclick=()=>sharePdf(id)}
async function deleteReport(id){if(!confirm('هل تريد حذف التقرير نهائياً من هذا الجهاز؟'))return;state.reports=state.reports.filter(r=>r.id!==id);await save();filterArchive()}
async function saveSettings(){state.settings.appName=$('#appName').value.trim()||'RASD QC';state.settings.factoryName=$('#factoryName').value.trim();state.settings.inspectorName=$('#settingsInspector').value.trim();await save();render();alert('تم حفظ الإعدادات.')}
async function readLogo(e){let f=e.target.files[0];if(!f)return;state.settings.logo=await compressImage(f);$('#logoPreview').src=state.settings.logo}
function exportBackup(){let blob=new Blob([JSON.stringify({format:'rasd-backup-v1',exportedAt:new Date().toISOString(),state},null,2)],{type:'application/json'});downloadBlob(blob,'Rasd-Backup-'+today()+'.json')}
function importBackup(e){let f=e.target.files[0];if(!f)return;let r=new FileReader();r.onload=async()=>{try{let x=JSON.parse(r.result);if(x.format!=='rasd-backup-v1'||!x.state)throw Error();if(!confirm('سيتم استبدال البيانات الحالية ببيانات النسخة الاحتياطية. هل تريد المتابعة؟'))return;state={...structuredClone(seed),...x.state,settings:{...seed.settings,...x.state.settings},library:{...seed.library,...x.state.library}};seedDefects();await save();render();alert('تم استيراد النسخة الاحتياطية.')}catch{alert('ملف النسخة الاحتياطية غير صالح.')}};r.readAsText(f)}
function downloadBlob(blob,name){let url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)}
function safeFile(s){return String(s||'Report').replace(/[^\w\u0600-\u06FF-]+/g,'_').slice(0,60)}
function getDefName(id,type,snapshot){const d=snapshot?.nameAr||snapshot?.nameEn?snapshot:(state.library[type]||[]).find(x=>x.id===id);return d?defectLabel(d):'Defect'}
function getDefLabel(d,type){if(d.nameAr&&d.nameEn)return d.nameAr+' / '+d.nameEn;let lib=(state.library[type]||[]).find(x=>x.id===d.defectId);return defectLabel(lib||{name:d.name||getDefName(d.defectId,type)})}
function dataFormat(d){return d.startsWith('data:image/png')?'PNG':'JPEG'}
const defaultLogo=new Image();defaultLogo.src='./assets/rasd-icon.png';
// Pages are drawn on canvas (Arabic works there); logo and photos are placed on top
function makePdf(r){if(!r)return; if(!window.jspdf?.jsPDF){alert('تعذر تحميل مكتبة PDF. تأكد من الاتصال بالإنترنت ثم أعد المحاولة.');return}
 const {jsPDF}=window.jspdf,pdf=new jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true});
 const en=state.settings.lang==='en',K=6,GREEN='#b7db9c',INK='#12301c',LINE='#cfd8cc';
 const pages=[];let g,over,y;
 const X=(x,w=0)=>en?x:210-x-w;
 const box=(x,yy,w,h,fill,stroke)=>{g.beginPath();g.roundRect(x,yy,w,h,1.5);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=.3;g.stroke()}};
 const font=(size,weight)=>g.font=`${weight} ${size}px Cairo,Tahoma,Arial`;
 const text=(t,x,yy,size=3.4,color=INK,align,max=190,weight=700)=>{t=String(t);font(size,weight);g.fillStyle=color;g.direction=/[\u0600-\u06FF]/.test(t)?'rtl':'ltr';g.textAlign=align||(en?'left':'right');g.fillText(t,x,yy,max)};
 const cell=(t,x,w,yy,size,color,max)=>text(t,X(x,w)+w/2,yy,size,color,'center',max||w-3);
 const wrap=(t,size,max)=>{font(size,700);const out=[];let line='';for(const word of String(t).split(/\s+/)){const next=line?line+' '+word:word;if(line&&g.measureText(next).width>max){out.push(line);line=word}else line=next}if(line)out.push(line);return out};
 const title=r.type==='warehouse'?L('تقرير عيوب المخزن','Warehouse Defect Report'):L('تقرير عيوب التعبئة','Packing Defect Report');
 const factory=String(state.settings.factoryName||'');
 const newPage=()=>{const c=document.createElement('canvas');c.width=210*K;c.height=297*K;g=c.getContext('2d');g.scale(K,K);g.fillStyle='#fff';g.fillRect(0,0,210,297);over=[];pages.push({c,g,over});
  box(8,8,194,37,GREEN);
  const src=state.settings.logo||(defaultLogo.complete&&defaultLogo.naturalWidth?defaultLogo:null);
  if(src){box(12,11,22,22,'#fff');over.push({src,x:13,y:12,w:20,h:20})}
  text(title,12,41,6,INK,'left',150);
  if(factory)text(factory,198,19,4.4,INK,'right',120);text(r.date,198,27,3.4,INK,'right');
  y=50};
 const room=h=>{if(y+h>283){newPage();return true}return false};
 const bar=t=>{box(8,y,194,8,GREEN);text(t,X(12),y+5.6,3.8);y+=10};
 newPage();
 bar(L('بيانات التقرير','Info'));
 [[L('اسم المفتش','Inspector'),r.inspector],[L('مشرف القسم','Section supervisor'),r.supervisor],[L('التاريخ','Date'),r.date]].forEach(([k,v],i)=>{const x=8+i*65.3,w=63.4;box(X(x,w),y,w,14,'#fff',LINE);box(X(x,w),y,w,1,GREEN);text(k,X(x+3),y+5.5,2.8,'#587052',null,w-6);text(v||'-',X(x+3),y+11,3.6,INK,null,w-6)});
 y+=18;
 const s=stats(r),split=isSplit(r);
 const tiles=split?[[L('فحص الجاكيت','Jackets checked'),s.j,'#0f4c7a',L('العيوب ','Defects ')+s.jn+' | \u200E'+s.jr],[L('فحص البنطلون','Trousers checked'),s.t,'#388a47',L('العيوب ','Defects ')+s.tn+' | \u200E'+s.tr]]:[[L('كمية الفحص','Quantity checked'),s.total,'#0f4c7a']];
 tiles.push([L('عدد العيوب','Defects found'),s.count,'#c53a3c'],[L('النسبة المئوية','Defect rate'),s.rate,'#e08126']);
 const tw=(194-(tiles.length-1)*3)/tiles.length;
 tiles.forEach(([k,v,color,sub],i)=>{const x=8+i*(tw+3);box(X(x,tw),y,tw,22,color);cell(k,x,tw,y+6,3,'#fff');cell(v,x,tw,y+14,6.5,'#fff');if(sub)cell(sub,x,tw,y+19.5,2.7,'#fff')});
 y+=26;
 // defect table
 const cols=split?[[L('اسم العيب','Defect name'),76],[L('جاكيت/بنطلون','Jacket/Trousers'),34],[L('العدد','Qty'),24],[L('القسم','Department'),60]]:[[L('اسم العيب','Defect name'),100],[L('العدد','Qty'),30],[L('القسم','Department'),64]];
 const row=(vals,fill)=>{let x=8;vals.forEach((v,i)=>{const w=cols[i][1];box(X(x,w),y,w,7.5,fill,LINE);cell(v,x,w,y+5.2,3.2);x+=w})};
 const thead=()=>{row(cols.map(c=>c[0]),'#c8e3b4');y+=7.5};
 room(30);bar(L('تفاصيل العيوب','Details of defects found'));thead();
 const merged=new Map();r.defects.forEach(d=>{const k=[getDefName(d.defectId,r.type,d),d.group,deptLabel(d)].join('|'),m=merged.get(k);if(m)m.qty+=Number(d.qty)||0;else merged.set(k,{...d,qty:Number(d.qty)||0})});
 [...merged.values()].forEach((d,i)=>{if(room(8))thead();const name=getDefName(d.defectId,r.type,d),dept=deptLabel(d)||'-';row(split?[name,secName(d.group)||'-',d.qty,dept]:[name,d.qty,dept],i%2?'#fbf9f3':'#fff');y+=7.5});
 if(room(8))thead();row(split?[L('الإجمالي','Total'),'',s.count,'']:[L('الإجمالي','Total'),s.count,''],'#e3f0d8');y+=12;
 // totals by department with donut chart
 const byDept=new Map();r.defects.forEach(d=>{const k=deptLabel(d)||L('غير محدد','Not set');byDept.set(k,(byDept.get(k)||0)+Number(d.qty))});
 if(s.count>0){const list=[...byDept].sort((a,b)=>b[1]-a[1]),colors=['#2461a3','#4aa55a','#e79a2f','#c53a3c','#7b5ea7','#2a9d9b'];
  room(Math.max(58,22+list.length*7));bar(L('إجمالي العيوب حسب القسم','Total defects by department'));
  const top=y;cell(L('القسم','Department'),8,70,y+5,3);cell(L('العدد','Total'),78,28,y+5,3);cell(L('من الفحص','Of checked'),106,30,y+5,3);y+=8;
  list.forEach(([k,n],i)=>{box(X(10,4),y+1.5,4,4,colors[i%6]);text(k,X(17),y+5,3.2,INK,null,58);cell(n,78,28,y+5,3.2);cell(s.total>0?(n*100/s.total).toFixed(1)+'%':'—',106,30,y+5,3.2);y+=7});
  const cx=X(170),cy=top+22;let a=-Math.PI/2;list.forEach(([k,n],i)=>{const b=a+n/s.count*Math.PI*2;g.beginPath();g.arc(cx,cy,22,a,b);g.arc(cx,cy,12,b,a,true);g.fillStyle=colors[i%6];g.fill();a=b});
  text(s.count,cx,cy+1,7,INK,'center');text(L('عيوب','Defects'),cx,cy+6,3,INK,'center');
  y=Math.max(y,top+46)+4}
 // comment and footer
 const lines=wrap(r.notes||'-',3.4,184);room(22);bar(L('ملاحظات المفتش','Inspector comment'));
 lines.forEach(l=>{room(6);text(l,X(12),y+4,3.4);y+=6});y+=4;
 room(10);box(8,y,194,9,'#f6f7f4',LINE);text(L('المفتش: ','Inspector: ')+(r.inspector||'-'),X(12),y+6,3.2,INK,null,90);if(factory)text(L('من: ','From: ')+factory,X(198),y+6,3.2,INK,en?'right':'left',90);
 // photo pages
 const photos=[];r.defects.forEach(d=>(d.photos||[]).forEach(src=>photos.push({src,name:(d.group?secName(d.group)+' - ':'')+getDefName(d.defectId,r.type,d),info:(deptLabel(d)?L('القسم: ','Department: ')+deptLabel(d)+'  |  ':'')+L('الكمية: ','Qty: ')+d.qty})));
 photos.forEach((ph,i)=>{const slot=i%6;if(!slot){newPage();bar(L('صور العيوب','Defect photos'))}
  const x=X(8+(slot%2)*98,96),yy=60+Math.floor(slot/2)*75;box(x,yy,96,72,'#fff',LINE);over.push({src:ph.src,x:x+2,y:yy+2,w:92,h:58});text(ph.name,x+48,yy+65,3.4,INK,'center',92);text(ph.info,x+48,yy+70,2.9,'#587052','center',92)});
 pages.forEach((p,i)=>{g=p.g;text(L('صفحة ','Page ')+(i+1)+L(' من ',' of ')+pages.length,105,291,2.8,'#6e7882','center');
  if(i)pdf.addPage();pdf.addImage(p.c.toDataURL('image/jpeg',.92),'JPEG',0,0,210,297,undefined,'FAST');
  for(const o of p.over)try{const str=typeof o.src==='string',q=str?pdf.getImageProperties(o.src):{width:o.src.naturalWidth,height:o.src.naturalHeight},k=Math.min(o.w/q.width,o.h/q.height),w=q.width*k,h=q.height*k;
   pdf.addImage(o.src,str?dataFormat(o.src):'PNG',o.x+(o.w-w)/2,o.y+(o.h-h)/2,w,h,undefined,'FAST')}catch(e){console.warn(e)}});
 const blob=pdf.output('blob'),filename=safeFile(`${r.type}-${r.inspector}-${r.date}`)+'.pdf';return {blob,filename,pdf};}
async function shareOut(out,text){const file=new File([out.blob],out.filename,{type:'application/pdf'});if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file],title:out.filename,text});return}catch(e){if(e.name==='AbortError')return}}
 downloadBlob(out.blob,out.filename);window.open('https://wa.me/?text='+encodeURIComponent(text+': '+out.filename),'_blank');alert('تم تحميل PDF. أرفقه في محادثة واتساب المفتوحة.')}
async function sharePdf(id){const r=state.reports.find(x=>x.id===id),out=makePdf(r);if(out)await shareOut(out,tr('تقرير عيوب الجودة')+(r.supervisor?' - '+r.supervisor:''))}
async function shareReportActions(){/* intentionally no remote upload; sharing uses native device sheet */}
async function bindShareButtons(){ }
 // Extend report row with WhatsApp share button after initial render
function addShareButtons(){ $$('[data-pdf]').forEach(b=>{let id=b.dataset.pdf;if(!b.parentElement.querySelector('[data-share="'+id+'"]')){let s=document.createElement('button');s.className='btn secondary small';s.textContent=state.settings.lang==='en'?'WhatsApp':'واتساب';s.dataset.share=id;s.onclick=()=>sharePdf(id);b.parentElement.insertBefore(s,b.nextSibling)}});$$('[data-share]').forEach(b=>b.onclick=()=>sharePdf(b.dataset.share))}
const originalFilter=filterArchive;filterArchive=function(){originalFilter();applyLanguage();addShareButtons()};
const oldRender=render;render=function(){oldRender();if(page==='archive')addShareButtons()};
$('#langBtn').addEventListener('click',async()=>{state.settings.lang=state.settings.lang==='ar'?'en':'ar';await save();render()});
$('#themeBtn').addEventListener('click',async()=>{state.settings.theme=state.settings.theme==='dark'?'light':'dark';await save();applyTheme()});
document.addEventListener('click',e=>{const menu=$('#topMenu');if(e.target.closest('#menuBtn')){menu.classList.toggle('hidden');$('#menuBtn').setAttribute('aria-expanded',String(!menu.classList.contains('hidden')));return}const item=e.target.closest('[data-menu-go]');if(item){menu.classList.add('hidden');$('#menuBtn').setAttribute('aria-expanded','false');setPage(item.dataset.menuGo);return}if(menu&&!e.target.closest('#topMenu'))menu.classList.add('hidden')});

const EN={
'اكتب كمية فحص الجاكيت.':'Enter the jacket quantity.','اكتب كمية فحص البنطلون.':'Enter the trousers quantity.',
'مشرف القسم':'Section Supervisor','اكتب اسم مشرف القسم':'Enter supervisor name','مشرف القسم: ':'Supervisor: ',
'كل صفحة A4 تحتوي على 6 صور بأبعادها الأصلية. تظهر الصور التي أضفتها فقط.':'Each A4 page holds 6 photos in their original proportions. Only the photos you add appear.',
'تقارير عيوب الجودة':'Defect Inspection Reports','القائمة':'Menu','الرئيسية':'Home','عيوب التعبئة':'Packing Defects','عيوب المخزن':'Warehouse Defects','إدارة مكتبة العيوب':'Manage Defect Library','أرشيف التقارير':'Reports Archive','المزيد والإعدادات':'More & Settings','تسجيل عيوب المخزن والتعبئة، مع الصور وتقارير PDF في خطوات بسيطة.':'Record warehouse and packing defects with photos and PDF reports.','ابدأ تقرير مخزن جديد':'Start a warehouse report','ابدأ تقرير تعبئة جديد':'Start a packing report','ملخص التقارير':'Reports Summary','إجمالي التقارير':'Total Reports','تقارير المخزن':'Warehouse Reports','تقارير التعبئة':'Packing Reports','عيوب بالمكتبة':'Library Defects','اختصارات':'Shortcuts','إدارة مكتبة العيوب':'Manage Defect Library','كل البيانات محفوظة على هذا الجهاز فقط. لا توجد مزامنة بين أجهزة المفتشين.':'All data is stored on this device only. There is no sync between inspectors.','تقرير جديد — البيانات الأساسية والصور':'New report — basic details and photos','رجوع':'Back','بيانات التقرير':'Report Details','اسم المفتش':'Inspector Name','اكتب اسم المفتش':'Enter inspector name','التاريخ':'Date','الكمية':'Quantity','إجمالي الكمية':'Total quantity','تفاصيل العيوب':'Defect Details','لا توجد عيوب مسجلة':'No defects recorded','اضغط إضافة عيب لبدء التسجيل.':'Tap Add Defect to start.','＋ إضافة عيب':'+ Add Defect','ملاحظات المفتش (اختياري)':'Inspector Notes (Optional)','أي ملاحظات إضافية...':'Additional notes...','حفظ التقرير':'Save Report','حذف':'Delete','اسم العيب':'Defect Name','اختر العيب من المكتبة':'Select a defect from the library','كمية العيب':'Defect Quantity','عدد القطع':'Number of pieces','📷 تصوير بالكاميرا':'📷 Take Photo','▧ اختيار صور':'▧ Choose Photos','صورة مضافة':'photos added','الأرشيف فارغ':'Archive is empty','التقارير التي تحفظها ستظهر هنا.':'Saved reports will appear here.','كل التقارير':'All Reports','المخزن':'Warehouse','التعبئة':'Packing','بحث باسم المفتش أو التاريخ':'Search by inspector or date','مكتبة العيوب':'Defect Library','كل مفتش يدير مكتبته على جهازه فقط':'Each inspector manages their own library on this device','إضافة':'Add','تعديل':'Edit','لا توجد عيوب مضافة حتى الآن.':'No defects added yet.','إعدادات هذا الجهاز فقط':'Settings for this device only','إعدادات التقرير':'Report Settings','اسم التطبيق':'App Name','اسم المصنع':'Factory Name','اسم المصنع الذي يظهر في التقرير':'Factory name shown on the report','اسم المفتش الافتراضي':'Default Inspector Name','يظهر تلقائياً في التقارير':'Automatically filled in reports','لوجو المصنع':'Factory Logo','إزالة اللوجو':'Remove Logo','حفظ الإعدادات':'Save Settings','النسخ الاحتياطي ونقل البيانات':'Backup & Data Transfer','احفظ نسخة تشمل التقارير والصور ومكتبة العيوب والإعدادات. احتفظ بها في مكان آمن لاستعادتها عند تغيير الهاتف.':'Back up reports, photos, defect library and settings. Keep it safe to restore when changing phones.','تصدير نسخة احتياطية':'Export Backup','استيراد نسخة احتياطية':'Import Backup','مهم: كل جهاز له قاعدة بيانات مستقلة. لا توجد سحابة أو حسابات أو مزامنة أو وصول مدير لتقارير المفتشين.':'Important: Each device has its own separate database. There is no cloud, account, sync, or manager access to inspectors’ reports.','تنسيق صفحات الصور في PDF':'PDF Photo Page Layout','كل صفحة A4 تحتوي على 8 صور مرتبة في صفين وأربعة صفوف. التطبيق يحسب عدد الصفحات تلقائياً: 8 صور = صفحة واحدة، 16 صورة = صفحتان، 24 صورة = 3 صفحات، وهكذا.':'Each A4 page contains 8 photos arranged in 2 columns and 4 rows. The app calculates pages automatically: 8 photos = 1 page, 16 photos = 2 pages, 24 photos = 3 pages, and so on.','لغة التطبيق / App language':'App Language','العربية':'Arabic','English':'English','حفظ':'Save','إلغاء':'Cancel','واتساب':'WhatsApp','عيب':'defect','صورة':'photo','كمية':'Qty','إجمالي العيوب':'Total defects','العيب':'Defect','صور':'photos','PDF':'PDF','فتح':'Open','تنزيل PDF':'Download PDF','إغلاق':'Close','لم تسجل أي عيوب. هل تريد حفظ التقرير بدون عيوب؟':'No defects have been recorded. Save this report anyway?','أضف عيوباً إلى مكتبة ':'Add defects to the library: ',' أولاً من صفحة مكتبة العيوب.':' first from the Defect Library page.','حذف هذا العيب من المكتبة؟':'Delete this defect from the library?','هل تريد حذف التقرير نهائياً من هذا الجهاز؟':'Permanently delete this report from this device?','سيتم استبدال البيانات الحالية ببيانات النسخة الاحتياطية. هل تريد المتابعة؟':'Current data will be replaced by the backup. Continue?','ملف النسخة الاحتياطية غير صالح.':'Invalid backup file.','تم استيراد النسخة الاحتياطية.':'Backup imported.','تم حفظ الإعدادات.':'Settings saved.','تم حفظ التقرير على هذا الجهاز.':'Report saved on this device.','إضافة عيب جديد':'Add New Defect','تعديل العيب':'Edit Defect','إضافة عيب':'Add Defect','مسح العيب':'Delete Defect','اسم العيب بالعربي':'Defect Name in Arabic','اسم العيب بالإنجليزي':'Defect Name in English','حفظ العيب':'Save Defect','اكتب اسم العيب':'Enter defect name','لا توجد تقارير مطابقة.':'No matching reports.','تم حفظ الإعدادات.':'Settings saved.','تم حفظ التقرير على هذا الجهاز.':'Report saved on this device.','اختر اسم العيب لكل سطر.':'Select a defect for each row.','اكتب كمية كل عيب.':'Enter the quantity for each defect.','اكتب اسم المفتش.':'Enter the inspector name.','اكتب الكمية.':'Enter the quantity.','تم تحميل PDF. أرفقه في محادثة واتساب المفتوحة.':'PDF downloaded. Attach it to the open WhatsApp chat.','DEFECT SUMMARY':'DEFECT SUMMARY','مساحة التخزين غير كافية. صدّر نسخة احتياطية واحذف الصور الكبيرة غير الضرورية.':'Storage is full. Export a backup and remove large unnecessary photos.','تعذر تحميل مكتبة PDF. تأكد من الاتصال بالإنترنت ثم أعد المحاولة.':'Could not load the PDF library. Check your internet connection and try again.','تقرير عيوب الجودة':'Quality Defect Report','تقرير عيوب الجودة: ':'Quality Defect Report: ','لا توجد تقارير مطابقة.':'No matching reports.','لا توجد تقارير مطابقة':'No matching reports','لا توجد عيوب مضافة حتى الآن.':'No defects have been added yet.','لا توجد عيوب مسجلة':'No defects recorded','اضغط إضافة عيب لبدء التسجيل.':'Tap Add Defect to start recording.','إزالة اللوجو':'Remove Logo','إجمالي العيوب':'Total Defects','ملاحظات المفتش':'Inspector Notes','صور العيب':'Defect Photos','صفحة':'Page','إجمالي الكمية':'Total Quantity','العيب ':'Defect ','ابدأ تقرير مخزن جديد':'Start a Warehouse Report','ابدأ تقرير تعبئة جديد':'Start a Packing Report','إعدادات هذا الجهاز فقط':'Settings on this device only','تقرير جديد':'New Report','التقارير المحفوظة على هذا الجهاز':'Reports saved on this device','النسخ الاحتياطي ونقل البيانات':'Backup & Restore','اختر العيب من المكتبة':'Choose a defect from the library','حذف الصورة':'Delete photo','إضافة عيب':'Add Defect','إضافة عيب جديد':'Add New Defect','تعديل العيب':'Edit Defect','إضافة عيب':'Add Defect','مسح العيب':'Delete Defect','اسم العيب بالعربي':'Defect Name in Arabic','اسم العيب بالإنجليزي':'Defect Name in English','حفظ العيب':'Save Defect','تعديل':'Edit','إلغاء':'Cancel','حفظ':'Save','تأكيد':'Confirm','مكتبة العيوب':'Defect Library','اسم المفتش الافتراضي':'Default Inspector Name','اسم المصنع الذي يظهر في التقرير':'Factory name shown in the report','يظهر تلقائياً في التقارير':'Automatically added to reports','كل مفتش يدير مكتبته على جهازه فقط':'Each inspector manages their own library on this device only','كل البيانات محفوظة على هذا الجهاز فقط. لا توجد مزامنة بين أجهزة المفتشين.':'All data is stored locally on this device. No sync between inspectors.','مهم: كل جهاز له قاعدة بيانات مستقلة. لا يرى المدير تقارير المفتشين من جهازه، ولا تنتقل التعديلات بين الأجهزة تلقائياً.':'Important: Each device has its own separate database. The manager cannot view inspectors’ reports remotely, and changes do not sync between devices.'
};
function applyLanguage(){const en=state.settings.lang==='en';document.documentElement.lang=en?'en':'ar';document.documentElement.dir=en?'ltr':'rtl';document.title=en?'RASD QC | Defect Reports':'RASD QC | تقارير العيوب';const subtitle=$('#brandSubtitle');if(subtitle)subtitle.textContent=en?'Defect Inspection Reports':'تقارير عيوب الجودة';const langBtn=$('#langBtn');if(langBtn){langBtn.textContent=en?'عربي':'EN';langBtn.title=en?'Switch to Arabic':'Switch to English';langBtn.setAttribute('aria-label',langBtn.title)}const menu=$('#topMenu');if(menu){menu.querySelectorAll('button').forEach((b,i)=>{const ar=['الرئيسية','عيوب التعبئة','عيوب المخزن','إدارة مكتبة العيوب','أرشيف التقارير','المزيد والإعدادات'],labels=en?['Home','Packing Defects','Warehouse Defects','Manage Defect Library','Reports Archive','More & Settings']:ar;const span=b.querySelector('span');if(span)span.textContent=labels[i]})}if(!en)return;
 const root=document.body;const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while(n=walker.nextNode()){let raw=n.nodeValue,trim=raw.trim();if(!trim)continue;if(EN[trim]){n.nodeValue=raw.replace(trim,EN[trim]);continue}let out=trim;for(const [a,b] of Object.entries(EN)){if(a.length>4&&out.includes(a))out=out.replaceAll(a,b)}if(out!==trim)n.nodeValue=raw.replace(trim,out)}
 root.querySelectorAll('[placeholder],[aria-label],[title]').forEach(el=>['placeholder','aria-label','title'].forEach(a=>{let v=el.getAttribute(a);if(v&&EN[v])el.setAttribute(a,EN[v])}));
 root.querySelectorAll('.muted,.badge-count,.list-item small,.defect-top b,.pill').forEach(el=>{let v=el.textContent;v=v.replace(/(\d+) عيب/g,'$1 defects').replace(/(\d+) صورة مضافة/g,'$1 photos added').replace(/(\d+) تقرير/g,'$1 reports').replace(/كمية /g,'Qty ').replace(/ صورة/g,' photos').replace(/ عيب/g,' defects');el.textContent=v});
}

load().then(async()=>{seedDefects();await save();render()});
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
})();