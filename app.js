(() => {
'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const today=()=>new Date().toLocaleDateString('en-CA');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const STORE='rasd_local_v1';
const seed={settings:{appName:'RASD QC',factoryName:'',inspectorName:'',logo:'',lang:'ar',theme:'light'},library:{warehouse:[],packing:[]},reports:[]};
let state=structuredClone(seed),page='home',draft=null,editingDefect=null;
function openDB(){return new Promise((resolve,reject)=>{if(!('indexedDB'in window)){resolve(null);return}let r=indexedDB.open('rasd-local-db',1);r.onupgradeneeded=()=>r.result.createObjectStore('state');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
let db=null;
async function load(){try{db=await openDB();if(db){let val=await new Promise((res,rej)=>{let r=db.transaction('state').objectStore('state').get(STORE);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});if(val)state={...structuredClone(seed),...val,settings:{...seed.settings,...val.settings},library:{...seed.library,...val.library}}}else{let v=localStorage.getItem(STORE);if(v)state={...structuredClone(seed),...JSON.parse(v)}}}catch(e){console.warn(e)}if(state.settings.appName==='رَصْد')state.settings.appName='RASD QC'}
const PACKING_DEFECTS=[
 {group:'jacket',nameAr:'وجود بقع أو اتساخ',nameEn:'Stains or dirt on the jacket'},
 {group:'jacket',nameAr:'وجود خيوط زائدة',nameEn:'Loose or excess threads'},
 {group:'jacket',nameAr:'عدم تنظيف الجيوب',nameEn:'Pockets not cleaned'},
 {group:'jacket',nameAr:'عدم تركيب بطاقة المقاس',nameEn:'Size label missing'},
 {group:'jacket',nameAr:'بطاقة المقاس غير مطابقة',nameEn:'Incorrect size label'},
 {group:'jacket',nameAr:'بطاقة السعر مفقودة أو غير صحيحة',nameEn:'Price tag missing or incorrect'},
 {group:'jacket',nameAr:'عدم تركيب التيكت أو الهانج تاج',nameEn:'Ticket or hangtag missing'},
 {group:'jacket',nameAr:'التيكت مثبت بطريقة خاطئة',nameEn:'Ticket attached incorrectly'},
 {group:'jacket',nameAr:'عدم تركيب الأزرار الاحتياطية',nameEn:'Spare buttons missing'},
 {group:'jacket',nameAr:'عدم وجود كيس الأزرار الاحتياطية',nameEn:'Spare button bag missing'},
 {group:'jacket',nameAr:'عدم تركيب شماعة الجاكيت',nameEn:'Jacket hanger missing'},
 {group:'jacket',nameAr:'عدم وضع الجاكيت بالطريقة الصحيحة داخل الكيس',nameEn:'Jacket incorrectly placed inside the polybag'},
 {group:'jacket',nameAr:'طيّات أو كرمشة واضحة بسبب التعبئة',nameEn:'Visible folds or creases caused by packing'},
 {group:'jacket',nameAr:'تلف أو قطع في كيس التعبئة',nameEn:'Packing polybag damaged or torn'},
 {group:'jacket',nameAr:'عدم غلق كيس التعبئة جيداً',nameEn:'Packing polybag not properly sealed'},
 {group:'jacket',nameAr:'خلط مقاس أو لون مختلف داخل العبوة',nameEn:'Mixed sizes or colors in one package'},
 {group:'trousers',nameAr:'وجود بقع أو اتساخ',nameEn:'Stains or dirt on the trousers'},
 {group:'trousers',nameAr:'وجود خيوط زائدة',nameEn:'Loose or excess threads'},
 {group:'trousers',nameAr:'عدم تنظيف الجيوب',nameEn:'Pockets not cleaned'},
 {group:'trousers',nameAr:'عدم تركيب بطاقة المقاس',nameEn:'Size label missing'},
 {group:'trousers',nameAr:'بطاقة المقاس غير مطابقة',nameEn:'Incorrect size label'},
 {group:'trousers',nameAr:'بطاقة السعر مفقودة أو غير صحيحة',nameEn:'Price tag missing or incorrect'},
 {group:'trousers',nameAr:'عدم تركيب التيكت',nameEn:'Ticket missing'},
 {group:'trousers',nameAr:'عدم تركيب الأزرار الاحتياطية',nameEn:'Spare buttons missing'},
 {group:'trousers',nameAr:'عدم وضع البنطلون بالطيّة الصحيحة',nameEn:'Trousers folded incorrectly'},
 {group:'trousers',nameAr:'كرمشة أو تجعيد واضح',nameEn:'Visible creases or wrinkles'},
 {group:'trousers',nameAr:'عدم وضع البنطلون داخل الكيس',nameEn:'Trousers not placed inside the polybag'},
 {group:'trousers',nameAr:'تلف كيس التعبئة',nameEn:'Packing polybag damaged'},
 {group:'trousers',nameAr:'عدم غلق الكيس',nameEn:'Polybag not sealed'},
 {group:'trousers',nameAr:'خلط المقاسات أو الألوان',nameEn:'Mixed sizes or colors'},
 {group:'trousers',nameAr:'عدم مطابقة بيانات العبوة للمنتج',nameEn:'Package information does not match the product'},
 {group:'shared',nameAr:'عدم مطابقة عدد القطع للعدد المحدد',nameEn:'Piece quantity does not match the required quantity'},
 {group:'shared',nameAr:'اختلاف بيانات الكرتونة عن محتوياتها',nameEn:'Carton details do not match its contents'},
 {group:'shared',nameAr:'عدم كتابة المقاس أو اللون على الكرتونة',nameEn:'Size or color not marked on the carton'},
 {group:'shared',nameAr:'كرتونة تالفة أو مبللة',nameEn:'Carton damaged or wet'},
 {group:'shared',nameAr:'شريط اللصق غير محكم',nameEn:'Carton sealing tape not secure'},
 {group:'shared',nameAr:'عدم وضع ملصق الكرتونة',nameEn:'Carton label missing'},
 {group:'shared',nameAr:'وضع ملصق على كرتونة خاطئة',nameEn:'Label attached to the wrong carton'},
 {group:'shared',nameAr:'خلط منتجات أو موديلات مختلفة',nameEn:'Different products or styles mixed together'},
 {group:'shared',nameAr:'عدم مطابقة الباركود للمنتج',nameEn:'Barcode does not match the product'},
 {group:'shared',nameAr:'عدم مطابقة بيانات الشحن',nameEn:'Shipping information does not match'}
];
function seedPackingDefects(){
 if(state.settings.packingDefectsSeeded)return;
 if(!Array.isArray(state.library.packing))state.library.packing=[];
 for(const item of PACKING_DEFECTS){
  const exists=state.library.packing.some(d=>(d.nameAr||d.name)===item.nameAr && d.group===item.group);
  if(!exists)state.library.packing.push({id:'seed-'+item.group+'-'+PACKING_DEFECTS.indexOf(item),name:item.nameAr,nameAr:item.nameAr,nameEn:item.nameEn,group:item.group,systemSeed:true});
 }
 state.settings.packingDefectsSeeded=true;
}
async function save(){try{if(db)await new Promise((res,rej)=>{let t=db.transaction('state','readwrite');t.objectStore('state').put(state,STORE);t.oncomplete=res;t.onerror=()=>rej(t.error)});else localStorage.setItem(STORE,JSON.stringify(state))}catch(e){alert('مساحة التخزين غير كافية. صدّر نسخة احتياطية واحذف الصور الكبيرة غير الضرورية.');throw e}}
function setPage(p){page=p;render();window.scrollTo(0,0)}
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
 return `<div class="container"><div class="page-head"><div><h1>${pageTitle(type)}</h1><p>تقرير جديد — البيانات الأساسية والصور</p></div><button class="btn outline small" data-go="home">رجوع</button></div>
 <div class="card"><div class="section-title">بيانات التقرير</div><div class="grid2">
 <div class="field"><label>اسم المفتش</label><input id="inspector" value="${esc(draft.inspector)}" placeholder="اكتب اسم المفتش"></div>
 <div class="field"><label>التاريخ</label><input id="date" type="date" value="${esc(draft.date)}"></div></div>
 <div class="field"><label>الكمية</label><input id="quantity" type="number" min="0" inputmode="numeric" value="${esc(draft.quantity)}" placeholder="إجمالي الكمية"></div></div>
 <div class="card"><div class="section-title"><span>تفاصيل العيوب</span><span class="badge-count">${draft.defects.length} عيب</span></div>
 ${draft.defects.length?draft.defects.map((d,i)=>defectEditor(d,i,lib)).join(''):`<div class="empty"><strong>لا توجد عيوب مسجلة</strong>اضغط إضافة عيب لبدء التسجيل.</div>`}
 <button class="btn secondary full" id="addDefect">＋ إضافة عيب</button></div>
 <div class="card"><div class="field"><label>ملاحظات المفتش (اختياري)</label><textarea id="notes" rows="2" placeholder="أي ملاحظات إضافية...">${esc(draft.notes)}</textarea></div>
 <button class="btn full" id="saveReport">حفظ التقرير</button></div></div>`}
function defectEditor(d,i,lib){let opts=lib.map(x=>`<option value="${esc(x.id)}" ${d.defectId===x.id?'selected':''}>${esc(defectLabel(x))}</option>`).join('');return `<div class="defect-row" data-defect="${d.id}"><div class="defect-top"><b>العيب ${i+1}</b><button class="btn danger small" data-remove-defect="${d.id}">حذف</button></div>
 <div class="field"><label>اسم العيب</label><select data-defect-select="${d.id}"><option value="">اختر العيب من المكتبة</option>${opts}</select></div>
 <div class="field"><label>كمية العيب</label><input type="number" min="1" inputmode="numeric" data-defect-qty="${d.id}" value="${esc(d.qty)}" placeholder="عدد القطع"></div>
 <div class="photo-actions"><button class="btn outline small" data-camera="${d.id}">📷 تصوير بالكاميرا</button><button class="btn outline small" data-gallery="${d.id}">▧ اختيار صور</button></div>
 <div class="photo-grid">${(d.photos||[]).map((src,j)=>`<div class="photo-thumb"><img src="${src}"><button title="حذف الصورة" data-remove-photo="${d.id}:${j}">×</button></div>`).join('')}</div>
 <div class="muted" style="font-size:10px;margin-top:7px">${(d.photos||[]).length} صورة مضافة</div></div>`}
function archivePage(){let rows=[...state.reports].sort((a,b)=>b.createdAt-a.createdAt);return `<div class="container"><div class="page-head"><div><h1>أرشيف التقارير</h1><p>التقارير المحفوظة على هذا الجهاز</p></div><span class="badge-count">${rows.length} تقرير</span></div>
 <div class="archive-filter"><select id="archiveType"><option value="all">كل التقارير</option><option value="warehouse">المخزن</option><option value="packing">التعبئة</option></select><input class="search" id="archiveSearch" placeholder="بحث باسم المفتش أو التاريخ"></div>
 <div class="card" id="archiveRows">${rows.length?rows.map(reportRow).join(''):`<div class="empty"><strong>الأرشيف فارغ</strong>التقارير التي تحفظها ستظهر هنا.</div>`}</div></div>`}
function reportRow(r){let photos=r.defects.reduce((n,d)=>n+(d.photos||[]).length,0);return `<div class="list-item" data-report-row="${r.id}"><div class="grow"><b>${pageTitle(r.type)}</b><small>${esc(r.inspector)} · ${fmtDate(r.date)} · كمية ${esc(r.quantity||'—')} · ${r.defects.length} عيب · ${photos} صورة</small></div><div class="tools"><button class="btn outline small" data-pdf="${r.id}">PDF</button><button class="btn danger small" data-delete-report="${r.id}">×</button></div></div>`}
function libraryPage(){const en=state.settings.lang==='en';return `<div class="container"><div class="page-head"><div><h1>${en?'Defect Library Management':'إدارة مكتبة العيوب'}</h1><p>${en?'Enter each defect in Arabic and English. The app displays the selected language.':'أدخل اسم كل عيب بالعربية والإنجليزية، وسيظهر حسب لغة التطبيق المختارة.'}</p></div></div>
 <div class="card"><div class="section-title"><span>${en?'Warehouse Defects':'عيوب المخزن'}</span><button class="btn small" data-add-lib="warehouse">＋ ${en?'Add Defect':'إضافة عيب'}</button></div>${libraryRows('warehouse')}</div>
 <div class="card"><div class="section-title"><span>${en?'Packing Defects':'عيوب التعبئة'}</span><button class="btn small" data-add-lib="packing">＋ ${en?'Add Defect':'إضافة عيب'}</button></div>${libraryRows('packing')}</div></div>`}
function libraryRows(type){let arr=state.library[type]||[],en=state.settings.lang==='en';if(!arr.length)return `<div class="empty">${en?'No defects have been added yet.':'لا توجد عيوب مضافة حتى الآن.'}</div>`;if(type!=='packing')return arr.map(d=>libraryRow(type,d)).join('');const groups=[['jacket',en?'Jacket Packing':'تعبئة الجاكيت'],['trousers',en?'Trousers Packing':'تعبئة البنطلون'],['shared',en?'Shared Carton & Packing':'عيوب مشتركة للكرتونة والتعبئة']];return groups.map(([key,label])=>{let items=arr.filter(d=>d.group===key);return items.length?`<div class="library-group"><h3>${label}</h3>${items.map(d=>libraryRow(type,d)).join('')}</div>`:''}).join('')+arr.filter(d=>!d.group).map(d=>libraryRow(type,d)).join('')}
function libraryRow(type,d){const en=state.settings.lang==='en';return `<div class="list-item"><div class="grow"><b>${esc(defectLabel(d))}</b></div><div class="tools"><button class="btn outline small" data-edit-lib="${type}:${d.id}">${en?'Edit':'تعديل'}</button><button class="btn danger small" data-del-lib="${type}:${d.id}">${en?'Delete':'مسح العيب'}</button></div></div>`}
function morePage(){return `<div class="container"><div class="page-head"><div><h1>المزيد والإعدادات</h1><p>إعدادات هذا الجهاز فقط</p></div></div>
 <div class="card"><div class="section-title">إعدادات التقرير</div><div class="field"><label>اسم التطبيق</label><input id="appName" value="${esc(state.settings.appName)}"></div>
 <div class="field"><label>اسم المصنع</label><input id="factoryName" value="${esc(state.settings.factoryName)}" placeholder="اسم المصنع الذي يظهر في التقرير"></div>
 <div class="field"><label>اسم المفتش الافتراضي</label><input id="settingsInspector" value="${esc(state.settings.inspectorName)}" placeholder="يظهر تلقائياً في التقارير"></div>
 <div class="field"><label>لوجو المصنع</label><div style="display:flex;align-items:center;gap:12px"><img class="logo-preview" id="logoPreview" src="${imgLogo()}"><div><input type="file" id="logoFile" accept="image/*"><button class="btn outline small" id="removeLogo">إزالة اللوجو</button></div></div></div>
 <div class="field"><label>تنسيق صفحات الصور في PDF</label><div class="notice">كل صفحة A4 تحتوي على 8 صور مرتبة في صفين وأربعة صفوف. التطبيق يحسب عدد الصفحات تلقائياً: 8 صور = صفحة واحدة، 16 صورة = صفحتان، 24 صورة = 3 صفحات، وهكذا.</div></div>
 <button class="btn full" id="saveSettings">حفظ الإعدادات</button></div>
 <div class="card"><div class="section-title">النسخ الاحتياطي ونقل البيانات</div><p class="muted">احفظ نسخة تشمل التقارير والصور ومكتبة العيوب والإعدادات. احتفظ بها في مكان آمن لاستعادتها عند تغيير الهاتف.</p><div class="grid2"><button class="btn secondary" id="exportBackup">تصدير نسخة احتياطية</button><label class="btn outline" style="text-align:center">استيراد نسخة احتياطية<input type="file" id="importBackup" accept="application/json,.json" hidden></label></div></div>
 <div class="notice">مهم: كل جهاز له قاعدة بيانات مستقلة. لا يرى المدير تقارير المفتشين من جهازه، ولا تنتقل التعديلات بين الأجهزة تلقائياً. مشاركة ملف PDF عبر واتساب لا تنقل قاعدة البيانات.</div></div>`}
function bind(){
 $$('[data-go]').forEach(b=>b.onclick=()=>setPage(b.dataset.go));
 $$('[data-page]').forEach(b=>b.onclick=()=>setPage(b.dataset.page));

 if(page==='warehouse'||page==='packing'){
  $('#inspector').oninput=e=>draft.inspector=e.target.value;$('#date').onchange=e=>draft.date=e.target.value;$('#quantity').oninput=e=>draft.quantity=e.target.value;$('#notes').oninput=e=>draft.notes=e.target.value;
  $$('[data-defect-select]').forEach(el=>el.onchange=e=>{let d=draft.defects.find(x=>x.id===el.dataset.defectSelect);d.defectId=e.target.value});
  $$('[data-defect-qty]').forEach(el=>el.oninput=e=>{let d=draft.defects.find(x=>x.id===el.dataset.defectQty);d.qty=e.target.value});
  $$('[data-remove-defect]').forEach(b=>b.onclick=()=>{draft.defects=draft.defects.filter(d=>d.id!==b.dataset.removeDefect);render()});
  $$('[data-camera]').forEach(b=>b.onclick=()=>photoPicker(b.dataset.camera,true));
  $$('[data-gallery]').forEach(b=>b.onclick=()=>photoPicker(b.dataset.gallery,false));
  $$('[data-remove-photo]').forEach(b=>b.onclick=()=>{let [id,j]=b.dataset.removePhoto.split(':');let d=draft.defects.find(x=>x.id===id);d.photos.splice(Number(j),1);render()});
  $('#addDefect').onclick=()=>{if(!state.library[page].length){alert('أضف عيوباً إلى مكتبة '+pageTitle(page)+' أولاً من صفحة مكتبة العيوب.');return}draft.defects.push({id:uid(),defectId:'',qty:'',photos:[]});render()};
  $('#saveReport').onclick=saveReport;
 }
 if(page==='archive'){filterArchive();$('#archiveType').onchange=filterArchive;$('#archiveSearch').oninput=filterArchive;$$('[data-pdf]').forEach(b=>b.onclick=()=>makePdf(state.reports.find(r=>r.id===b.dataset.pdf)));$$('[data-delete-report]').forEach(b=>b.onclick=()=>deleteReport(b.dataset.deleteReport))}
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
function compressImage(file){return new Promise((resolve,reject)=>{let r=new FileReader();r.onerror=reject;r.onload=()=>{let im=new Image();im.onload=()=>{let max=1800,scale=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*scale);c.height=Math.round(im.height*scale);c.getContext('2d').drawImage(im,0,0,c.width,c.height);resolve(c.toDataURL('image/jpeg',.82))};im.onerror=reject;im.src=r.result};r.readAsDataURL(file)})}
async function saveReport(){if(!draft.inspector.trim()){alert('اكتب اسم المفتش.');return}if(!draft.quantity||Number(draft.quantity)<=0){alert('اكتب الكمية.');return}if(!draft.defects.length){if(!confirm('لم تسجل أي عيوب. هل تريد حفظ التقرير بدون عيوب؟'))return}
 for(let d of draft.defects){if(!d.defectId){alert('اختر اسم العيب لكل سطر.');return}if(!d.qty||Number(d.qty)<=0){alert('اكتب كمية كل عيب.');return}}
 let rec={...draft,createdAt:Date.now(),defects:draft.defects.map(d=>{let lib=(state.library[draft.type]||[]).find(x=>x.id===d.defectId);return {...d,nameAr:lib?.nameAr||lib?.name||'',nameEn:lib?.nameEn||lib?.name||'',photos:[...d.photos]}})};state.reports.push(rec);await save();draft=null;alert('تم حفظ التقرير على هذا الجهاز.');setPage('archive')}
function editLibrary(type,id){let old=id?state.library[type].find(x=>x.id===id):null;modal(`<h2>${old?'تعديل العيب':'إضافة عيب جديد'}</h2><div class="field"><label>اسم العيب بالعربي</label><input id="libNameAr" value="${esc(old?.nameAr||old?.name||'')}" placeholder="مثال: بقعة على القماش"></div><div class="field"><label>Defect Name in English</label><input id="libNameEn" dir="ltr" value="${esc(old?.nameEn||old?.name||'')}" placeholder="Example: Fabric stain"></div><div class="modal-actions"><button class="btn outline" id="cancelModal">إلغاء</button><button class="btn" id="saveLib">حفظ العيب</button></div>`);$('#cancelModal').onclick=closeModal;$('#saveLib').onclick=async()=>{let nameAr=$('#libNameAr').value.trim(),nameEn=$('#libNameEn').value.trim();if(!nameAr||!nameEn){alert('اكتب اسم العيب بالعربي والإنجليزي.');return}if(old){old.nameAr=nameAr;old.nameEn=nameEn;old.name=nameAr}else state.library[type].push({id:uid(),name:nameAr,nameAr,nameEn});await save();closeModal();render()}}
function modal(html){$('#modalRoot').innerHTML=`<div class="modal-backdrop"><div class="modal">${html}</div></div>`;applyLanguage()}
function closeModal(){$('#modalRoot').innerHTML=''}
function filterArchive(){let type=$('#archiveType').value,q=$('#archiveSearch').value.toLowerCase();let rows=state.reports.filter(r=>(type==='all'||r.type===type)&&(`${r.inspector} ${r.date} ${pageTitle(r.type)}`.toLowerCase().includes(q))).sort((a,b)=>b.createdAt-a.createdAt);$('#archiveRows').innerHTML=rows.length?rows.map(reportRow).join(''):`<div class="empty">لا توجد تقارير مطابقة.</div>`;$$('[data-pdf]').forEach(b=>b.onclick=()=>makePdf(state.reports.find(r=>r.id===b.dataset.pdf)));$$('[data-delete-report]').forEach(b=>b.onclick=()=>deleteReport(b.dataset.deleteReport))}
async function deleteReport(id){if(!confirm('هل تريد حذف التقرير نهائياً من هذا الجهاز؟'))return;state.reports=state.reports.filter(r=>r.id!==id);await save();filterArchive()}
async function saveSettings(){state.settings.appName=$('#appName').value.trim()||'RASD QC';state.settings.factoryName=$('#factoryName').value.trim();state.settings.inspectorName=$('#settingsInspector').value.trim();await save();render();alert('تم حفظ الإعدادات.')}
async function readLogo(e){let f=e.target.files[0];if(!f)return;state.settings.logo=await compressImage(f);$('#logoPreview').src=state.settings.logo}
function exportBackup(){let blob=new Blob([JSON.stringify({format:'rasd-backup-v1',exportedAt:new Date().toISOString(),state},null,2)],{type:'application/json'});downloadBlob(blob,'Rasd-Backup-'+today()+'.json')}
function importBackup(e){let f=e.target.files[0];if(!f)return;let r=new FileReader();r.onload=async()=>{try{let x=JSON.parse(r.result);if(x.format!=='rasd-backup-v1'||!x.state)throw Error();if(!confirm('سيتم استبدال البيانات الحالية ببيانات النسخة الاحتياطية. هل تريد المتابعة؟'))return;state={...structuredClone(seed),...x.state,settings:{...seed.settings,...x.state.settings},library:{...seed.library,...x.state.library}};await save();render();alert('تم استيراد النسخة الاحتياطية.')}catch{alert('ملف النسخة الاحتياطية غير صالح.')}};r.readAsText(f)}
function downloadBlob(blob,name){let url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)}
function safeFile(s){return String(s||'Report').replace(/[^\w\u0600-\u06FF-]+/g,'_').slice(0,60)}
function getDefName(id,type,snapshot){return snapshot?.nameEn||(state.library[type]||[]).find(x=>x.id===id)?.nameEn||(state.library[type]||[]).find(x=>x.id===id)?.name||'Defect'}
function getDefLabel(d,type){if(d.nameAr&&d.nameEn)return d.nameAr+' / '+d.nameEn;let lib=(state.library[type]||[]).find(x=>x.id===d.defectId);return defectLabel(lib||{name:d.name||getDefName(d.defectId,type)})}
function dataFormat(d){return d.startsWith('data:image/png')?'PNG':'JPEG'}
function makePdf(r){if(!r)return; if(!window.jspdf?.jsPDF){alert('تعذر تحميل مكتبة PDF. تأكد من الاتصال بالإنترنت ثم أعد المحاولة.');return}
 const {jsPDF}=window.jspdf,pdf=new jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true});
 const photos=[];r.defects.forEach(d=>(d.photos||[]).forEach((src)=>photos.push({src,name:getDefName(d.defectId,r.type,d),qty:d.qty})));
 const photosPerPage=8; const pages=Math.max(Math.ceil(photos.length/photosPerPage),1);
 for(let p=0;p<pages;p++){if(p)pdf.addPage();pdf.setFillColor(20,38,61);pdf.rect(0,0,210,38,'F');
  if(state.settings.logo){try{pdf.addImage(state.settings.logo,dataFormat(state.settings.logo),95,2,20,17,undefined,'FAST')}catch{}}
  pdf.setTextColor(255,255,255);pdf.setFont('helvetica','bold');pdf.setFontSize(12);pdf.text(String(state.settings.factoryName||'').slice(0,42),105,24,{align:'center'});
  pdf.setFontSize(11);pdf.text(r.type==='warehouse'?'WAREHOUSE DEFECT':'PACKING DEFECT',105,33,{align:'center'});
  pdf.setTextColor(30,45,60);pdf.setFontSize(9);
  pdf.text('Inspector: '+String(r.inspector||'—').slice(0,45),12,45);pdf.text('Date: '+r.date,112,45);pdf.text('Quantity: '+String(r.quantity||'—'),12,51);pdf.text('Page: '+(p+1)+' / '+pages,185,51,{align:'right'});
  for(let slot=0;slot<photosPerPage;slot++){let idx=p*photosPerPage+slot,ph=photos[idx],col=slot%2,row=Math.floor(slot/2),x=10+col*96,y=56+row*55;
   pdf.setDrawColor(190,200,210);pdf.setLineWidth(.3);pdf.roundedRect(x,y,92,54,2,2,'S');
   pdf.setFillColor(242,246,249);pdf.roundedRect(x+1.5,y+1.5,89,39,1.5,1.5,'F');
   if(ph){try{pdf.addImage(ph.src,dataFormat(ph.src),x+2.5,y+2.5,87,37,undefined,'FAST')}catch{pdf.setFontSize(7);pdf.text('Image could not be embedded',x+46,y+23,{align:'center'})}
    pdf.setFontSize(7);pdf.setTextColor(20,38,61);pdf.text(String(ph.name).slice(0,35),x+2.5,y+45);
    pdf.setFontSize(6.5);pdf.text('Qty: '+String(ph.qty),x+2.5,y+51);
   }else{pdf.setFontSize(8);pdf.setTextColor(135,145,155);pdf.text('No photo',x+46,y+23,{align:'center'});pdf.setFontSize(7);pdf.text('Photo '+(idx+1),x+46,y+47,{align:'center'})}
  }
  pdf.setFontSize(8);pdf.setTextColor(110,120,130);pdf.text('Generated by '+(state.settings.appName||'Rasd'),105,290,{align:'center'});
 }
 // Add a compact defect summary after photo sheets, to ensure every recorded defect is listed even without a photo.
 pdf.addPage();pdf.setFillColor(20,38,61);pdf.rect(0,0,210,25,'F');pdf.setTextColor(255,255,255);pdf.setFontSize(14);pdf.text('DEFECT SUMMARY',105,16,{align:'center'});
 pdf.setTextColor(30,45,60);pdf.setFontSize(10);let y=38;pdf.text('Defect',18,y);pdf.text('Quantity',180,y,{align:'right'});y+=7;pdf.setDrawColor(200,210,220);pdf.line(15,y,195,y);y+=8;
 r.defects.forEach((d,i)=>{if(y>275){pdf.addPage();y=20}pdf.text(String(i+1)+'. '+String(getDefName(d.defectId,r.type,d)).slice(0,65),18,y);pdf.text(String(d.qty),180,y,{align:'right'});y+=9});
 if(r.notes){y+=5;pdf.text('Notes: '+String(r.notes).slice(0,100),18,Math.min(y,285))}
 const blob=pdf.output('blob'),filename=safeFile(`${r.type}-${r.inspector}-${r.date}`)+'.pdf';return {blob,filename,pdf};}
async function sharePdf(id){let r=state.reports.find(x=>x.id===id),out=makePdf(r);if(!out)return;let file=new File([out.blob],out.filename,{type:'application/pdf'});if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file],title:out.filename,text:'تقرير عيوب الجودة'});return}catch(e){if(e.name==='AbortError')return}}
 downloadBlob(out.blob,out.filename);window.open('https://wa.me/?text='+encodeURIComponent('تقرير عيوب الجودة: '+out.filename),'_blank');alert('تم تحميل PDF. أرفقه في محادثة واتساب المفتوحة.')}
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
'تقارير عيوب الجودة':'Defect Inspection Reports','القائمة':'Menu','الرئيسية':'Home','عيوب التعبئة':'Packing Defects','عيوب المخزن':'Warehouse Defects','إدارة مكتبة العيوب':'Manage Defect Library','أرشيف التقارير':'Reports Archive','المزيد والإعدادات':'More & Settings','تسجيل عيوب المخزن والتعبئة، مع الصور وتقارير PDF في خطوات بسيطة.':'Record warehouse and packing defects with photos and PDF reports.','ابدأ تقرير مخزن جديد':'Start a warehouse report','ابدأ تقرير تعبئة جديد':'Start a packing report','ملخص التقارير':'Reports Summary','إجمالي التقارير':'Total Reports','تقارير المخزن':'Warehouse Reports','تقارير التعبئة':'Packing Reports','عيوب بالمكتبة':'Library Defects','اختصارات':'Shortcuts','إدارة مكتبة العيوب':'Manage Defect Library','كل البيانات محفوظة على هذا الجهاز فقط. لا توجد مزامنة بين أجهزة المفتشين.':'All data is stored on this device only. There is no sync between inspectors.','تقرير جديد — البيانات الأساسية والصور':'New report — basic details and photos','رجوع':'Back','بيانات التقرير':'Report Details','اسم المفتش':'Inspector Name','اكتب اسم المفتش':'Enter inspector name','التاريخ':'Date','الكمية':'Quantity','إجمالي الكمية':'Total quantity','تفاصيل العيوب':'Defect Details','لا توجد عيوب مسجلة':'No defects recorded','اضغط إضافة عيب لبدء التسجيل.':'Tap Add Defect to start.','＋ إضافة عيب':'+ Add Defect','ملاحظات المفتش (اختياري)':'Inspector Notes (Optional)','أي ملاحظات إضافية...':'Additional notes...','حفظ التقرير':'Save Report','حذف':'Delete','اسم العيب':'Defect Name','اختر العيب من المكتبة':'Select a defect from the library','كمية العيب':'Defect Quantity','عدد القطع':'Number of pieces','📷 تصوير بالكاميرا':'📷 Take Photo','▧ اختيار صور':'▧ Choose Photos','صورة مضافة':'photos added','الأرشيف فارغ':'Archive is empty','التقارير التي تحفظها ستظهر هنا.':'Saved reports will appear here.','كل التقارير':'All Reports','المخزن':'Warehouse','التعبئة':'Packing','بحث باسم المفتش أو التاريخ':'Search by inspector or date','مكتبة العيوب':'Defect Library','كل مفتش يدير مكتبته على جهازه فقط':'Each inspector manages their own library on this device','إضافة':'Add','تعديل':'Edit','لا توجد عيوب مضافة حتى الآن.':'No defects added yet.','إعدادات هذا الجهاز فقط':'Settings for this device only','إعدادات التقرير':'Report Settings','اسم التطبيق':'App Name','اسم المصنع':'Factory Name','اسم المصنع الذي يظهر في التقرير':'Factory name shown on the report','اسم المفتش الافتراضي':'Default Inspector Name','يظهر تلقائياً في التقارير':'Automatically filled in reports','لوجو المصنع':'Factory Logo','إزالة اللوجو':'Remove Logo','حفظ الإعدادات':'Save Settings','النسخ الاحتياطي ونقل البيانات':'Backup & Data Transfer','احفظ نسخة تشمل التقارير والصور ومكتبة العيوب والإعدادات. احتفظ بها في مكان آمن لاستعادتها عند تغيير الهاتف.':'Back up reports, photos, defect library and settings. Keep it safe to restore when changing phones.','تصدير نسخة احتياطية':'Export Backup','استيراد نسخة احتياطية':'Import Backup','مهم: كل جهاز له قاعدة بيانات مستقلة. لا توجد سحابة أو حسابات أو مزامنة أو وصول مدير لتقارير المفتشين.':'Important: Each device has its own separate database. There is no cloud, account, sync, or manager access to inspectors’ reports.','تنسيق صفحات الصور في PDF':'PDF Photo Page Layout','كل صفحة A4 تحتوي على 8 صور مرتبة في صفين وأربعة صفوف. التطبيق يحسب عدد الصفحات تلقائياً: 8 صور = صفحة واحدة، 16 صورة = صفحتان، 24 صورة = 3 صفحات، وهكذا.':'Each A4 page contains 8 photos arranged in 2 columns and 4 rows. The app calculates pages automatically: 8 photos = 1 page, 16 photos = 2 pages, 24 photos = 3 pages, and so on.','لغة التطبيق / App language':'App Language','العربية':'Arabic','English':'English','حفظ':'Save','إلغاء':'Cancel','واتساب':'WhatsApp','عيب':'defect','صورة':'photo','كمية':'Qty','إجمالي العيوب':'Total defects','العيب':'Defect','صور':'photos','PDF':'PDF','لم تسجل أي عيوب. هل تريد حفظ التقرير بدون عيوب؟':'No defects have been recorded. Save this report anyway?','أضف عيوباً إلى مكتبة ':'Add defects to the library: ',' أولاً من صفحة مكتبة العيوب.':' first from the Defect Library page.','حذف هذا العيب من المكتبة؟':'Delete this defect from the library?','هل تريد حذف التقرير نهائياً من هذا الجهاز؟':'Permanently delete this report from this device?','سيتم استبدال البيانات الحالية ببيانات النسخة الاحتياطية. هل تريد المتابعة؟':'Current data will be replaced by the backup. Continue?','ملف النسخة الاحتياطية غير صالح.':'Invalid backup file.','تم استيراد النسخة الاحتياطية.':'Backup imported.','تم حفظ الإعدادات.':'Settings saved.','تم حفظ التقرير على هذا الجهاز.':'Report saved on this device.','إضافة عيب جديد':'Add New Defect','تعديل العيب':'Edit Defect','إضافة عيب':'Add Defect','مسح العيب':'Delete Defect','اسم العيب بالعربي':'Defect Name in Arabic','Defect Name in English':'Defect Name in English','حفظ العيب':'Save Defect','اكتب اسم العيب':'Enter defect name','لا توجد تقارير مطابقة.':'No matching reports.','تم حفظ الإعدادات.':'Settings saved.','تم حفظ التقرير على هذا الجهاز.':'Report saved on this device.','اختر اسم العيب لكل سطر.':'Select a defect for each row.','اكتب كمية كل عيب.':'Enter the quantity for each defect.','اكتب اسم المفتش.':'Enter the inspector name.','اكتب الكمية.':'Enter the quantity.','تم تحميل PDF. أرفقه في محادثة واتساب المفتوحة.':'PDF downloaded. Attach it to the open WhatsApp chat.','DEFECT SUMMARY':'DEFECT SUMMARY','مساحة التخزين غير كافية. صدّر نسخة احتياطية واحذف الصور الكبيرة غير الضرورية.':'Storage is full. Export a backup and remove large unnecessary photos.','تعذر تحميل مكتبة PDF. تأكد من الاتصال بالإنترنت ثم أعد المحاولة.':'Could not load the PDF library. Check your internet connection and try again.','تقرير عيوب الجودة':'Quality Defect Report','تقرير عيوب الجودة: ':'Quality Defect Report: ','لا توجد تقارير مطابقة.':'No matching reports.','لا توجد تقارير مطابقة':'No matching reports','لا توجد عيوب مضافة حتى الآن.':'No defects have been added yet.','لا توجد عيوب مسجلة':'No defects recorded','اضغط إضافة عيب لبدء التسجيل.':'Tap Add Defect to start recording.','إزالة اللوجو':'Remove Logo','إجمالي العيوب':'Total Defects','ملاحظات المفتش':'Inspector Notes','صور العيب':'Defect Photos','صفحة':'Page','إجمالي الكمية':'Total Quantity','العيب ':'Defect ','ابدأ تقرير مخزن جديد':'Start a Warehouse Report','ابدأ تقرير تعبئة جديد':'Start a Packing Report','إعدادات هذا الجهاز فقط':'Settings on this device only','تقرير جديد':'New Report','التقارير المحفوظة على هذا الجهاز':'Reports saved on this device','النسخ الاحتياطي ونقل البيانات':'Backup & Restore','اختر العيب من المكتبة':'Choose a defect from the library','حذف الصورة':'Delete photo','إضافة عيب':'Add Defect','إضافة عيب جديد':'Add New Defect','تعديل العيب':'Edit Defect','إضافة عيب':'Add Defect','مسح العيب':'Delete Defect','اسم العيب بالعربي':'Defect Name in Arabic','Defect Name in English':'Defect Name in English','حفظ العيب':'Save Defect','تعديل':'Edit','إلغاء':'Cancel','حفظ':'Save','تأكيد':'Confirm','مكتبة العيوب':'Defect Library','اسم المفتش الافتراضي':'Default Inspector Name','اسم المصنع الذي يظهر في التقرير':'Factory name shown in the report','يظهر تلقائياً في التقارير':'Automatically added to reports','كل مفتش يدير مكتبته على جهازه فقط':'Each inspector manages their own library on this device only','كل البيانات محفوظة على هذا الجهاز فقط. لا توجد مزامنة بين أجهزة المفتشين.':'All data is stored locally on this device. No sync between inspectors.','مهم: كل جهاز له قاعدة بيانات مستقلة. لا يرى المدير تقارير المفتشين من جهازه، ولا تنتقل التعديلات بين الأجهزة تلقائياً.':'Important: Each device has its own separate database. The manager cannot view inspectors’ reports remotely, and changes do not sync between devices.'
};
function applyLanguage(){const en=state.settings.lang==='en';document.documentElement.lang=en?'en':'ar';document.documentElement.dir=en?'ltr':'rtl';document.title=en?'RASD QC | Defect Reports':'RASD QC | تقارير العيوب';const subtitle=$('#brandSubtitle');if(subtitle)subtitle.textContent=en?'Defect Inspection Reports':'تقارير عيوب الجودة';const langBtn=$('#langBtn');if(langBtn){langBtn.textContent=en?'عربي':'EN';langBtn.title=en?'Switch to Arabic':'Switch to English';langBtn.setAttribute('aria-label',langBtn.title)}const menu=$('#topMenu');if(menu){menu.querySelectorAll('button').forEach((b,i)=>{const ar=['الرئيسية','عيوب التعبئة','عيوب المخزن','إدارة مكتبة العيوب','أرشيف التقارير','المزيد والإعدادات'],labels=en?['Home','Packing Defects','Warehouse Defects','Manage Defect Library','Reports Archive','More & Settings']:ar;const span=b.querySelector('span');if(span)span.textContent=labels[i]})}if(!en)return;
 const root=document.body;const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while(n=walker.nextNode()){let raw=n.nodeValue,trim=raw.trim();if(!trim)continue;if(EN[trim]){n.nodeValue=raw.replace(trim,EN[trim]);continue}let out=trim;for(const [a,b] of Object.entries(EN)){if(a.length>4&&out.includes(a))out=out.replaceAll(a,b)}if(out!==trim)n.nodeValue=raw.replace(trim,out)}
 root.querySelectorAll('[placeholder],[aria-label],[title]').forEach(el=>['placeholder','aria-label','title'].forEach(a=>{let v=el.getAttribute(a);if(v&&EN[v])el.setAttribute(a,EN[v])}));
 root.querySelectorAll('.muted,.badge-count,.list-item small,.defect-top b').forEach(el=>{let v=el.textContent;v=v.replace(/(\d+) عيب/g,'$1 defects').replace(/(\d+) صورة مضافة/g,'$1 photos added').replace(/كمية /g,'Qty ').replace(/ صورة/g,' photos').replace(/ عيب/g,' defects');el.textContent=v});
}

load().then(async()=>{seedPackingDefects();await save();render()});
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
})();