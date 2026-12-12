import * as THREE from 'three';

/* ---------------- storage ---------------- */
const KEY = 'sharq-office-v1';
const DEFAULT_OFFICE = 'إدارة الـFM';
const DEFAULT_PEOPLE = [
  { id:'p1', name:'نور',   role:'مسؤولة السوشيال ميديا', desc:'بوستات وأفكار محتوى للمول.', color:'#0f766e' },
  { id:'p2', name:'كريم',  role:'مسؤول البازارات والفعاليات', desc:'تنظيم وتنسيق مع العارضين.', color:'#b45309' },
  { id:'p3', name:'سلمى',  role:'مسؤولة التصميم والمحتوى البصري', desc:'بريفات تصميم ونصوص إعلانية.', color:'#be123c' },
  { id:'p4', name:'ياسر',  role:'محلل التقارير', desc:'تقارير أسبوعية وقرارات محتاجة رأي المدير.', color:'#1d4ed8' },
  { id:'p5', name:'أحمد',  role:'تصوير', desc:'تغطية تصويرية للفعاليات والمول.', color:'#059669' },
  { id:'p6', name:'محمد',  role:'علاقات عامة', desc:'تواصل مع الإعلام والشركاء.', color:'#7c3aed' },
  { id:'p7', name:'عمر',   role:'تنسيق عارضين', desc:'تنسيق طلبات العارضين والمساحات.', color:'#dc2626' },
  { id:'p8', name:'يوسف',  role:'محتوى', desc:'كتابة نصوص ومحتوى للمنصات.', color:'#0891b2' },
  { id:'p9', name:'هبة',   role:'خدمة عملاء', desc:'رد على استفسارات الزباين والشكاوى.', color:'#4d7c0f' },
  { id:'p10',name:'دينا',  role:'تسويق رقمي', desc:'حملات مدفوعة وإعلانات مستهدفة.', color:'#9333ea' },
];
const DEFAULT_REPORTS = [
  { id:'r1', title:'خطة محتوى ديسمبر', person:'نور', status:'محتاج قرار', date:'2026-12-08', body:'٢٠ بوست على مدار الشهر: ٨ توعية، ٦ عروض محلات، ٤ إعلانات بازارات، و٢ تغطية مباشرة. محتاجة موافقة على الميزانية قبل يوم ١٥.' },
  { id:'r2', title:'حصر عارضين البازار', person:'كريم', status:'جاهز', date:'2026-12-05', body:'تم تأكيد ١٨ عارض من أصل ٢٤ مقعد. باقي ٣ أيام لتأكيد آخر ٦، والخريطة النهائية تتبعت للتصميم.' },
  { id:'r3', title:'تقرير أداء الصفحة', person:'ياسر', status:'مسودة', date:'2026-12-10', body:'الوصول الأسبوعي زاد ١٢٪، والتفاعل على فيديوهات العروض أعلى من الصور ٣ أضعاف. التوصية: تركيز على الريلز.' },
];
function defaultState(){
  return {
    officeName: DEFAULT_OFFICE,
    officeNameSet: false,
    people: DEFAULT_PEOPLE.map(p=>({...p, materials:[], chat:[]})),
    reports: DEFAULT_REPORTS.slice(),
    key:'',
    filter:'الكل',
    active:'p1',
    showBadge:true,
  };
}

/* أي حاجة محفوظة بتغلب الديفولت. الديفولت بيملا الناقص بس،
   عشان أي حفظ ناقص أو قديم ميرجعش الأسماء التجريبية تاني. */
function mergeState(saved){
  const out = defaultState();
  if(!saved || typeof saved !== 'object') return out;
  const savedPeople = Array.isArray(saved.people) ? saved.people.filter(p=>p && p.id) : [];
  const byId = new Map(savedPeople.map(p=>[p.id, p]));
  out.people = out.people.map(def=>{
    const s = byId.get(def.id);
    if(!s) return def;
    return Object.assign({}, def, s, {
      name: typeof s.name === 'string' ? s.name : def.name,
      role: typeof s.role === 'string' ? s.role : def.role,
      materials: Array.isArray(s.materials) ? s.materials : [],
      chat: Array.isArray(s.chat) ? s.chat : [],
    });
  });
  savedPeople.forEach(s=>{ if(!out.people.some(p=>p.id===s.id)) out.people.push(Object.assign({}, s)); });
  if(Array.isArray(saved.reports)) out.reports = saved.reports;
  ['officeName','key','filter','active'].forEach(k=>{ if(typeof saved[k] === 'string') out[k] = saved[k]; });
  if(typeof saved.showBadge === 'boolean') out.showBadge = saved.showBadge;
  if(typeof saved.officeNameSet === 'boolean') out.officeNameSet = saved.officeNameSet;
  if(!String(out.officeName || '').trim()) out.officeName = DEFAULT_OFFICE;
  if(out.officeName !== DEFAULT_OFFICE) out.officeNameSet = true;
  return out;
}

function readStored(){
  try{
    const raw = localStorage.getItem(KEY);
    if(!raw) return null;
    const d = JSON.parse(raw);
    return (d && typeof d === 'object') ? d : null;
  }catch(e){ return null; }
}

const state = mergeState(readStored());
const person = id => state.people.find(p=>p.id===id) || state.people[0];

/* ---------------- save ---------------- */
let storageOk = true;
function setStorageWarning(msg){
  const n = document.getElementById('storageWarn');
  if(!n) return;
  if(msg){ n.textContent = msg; n.classList.remove('hidden'); }
  else { n.textContent = ''; n.classList.add('hidden'); }
}
/* بيرجع true بس لو الكتابة اتأكدت بالقراءة. لو المتصفح رافض التخزين
   أو المساحة امتلت، بنقول للمستخدم على طول بدل ما نقول «اتحفظ» وهو مش متحفظ. */
function save(){
  const payload = JSON.stringify(state);
  try{
    localStorage.setItem(KEY, payload);
    if(localStorage.getItem(KEY) !== payload) throw new Error('verify-failed');
    storageOk = true; setStorageWarning('');
    return true;
  }catch(e){
    try{
      const slim = JSON.parse(payload);
      slim.people = slim.people.map(p=>Object.assign({}, p, { chat: [] }));
      const p2 = JSON.stringify(slim);
      localStorage.setItem(KEY, p2);
      if(localStorage.getItem(KEY) === p2){
        storageOk = true;
        setStorageWarning('المساحة على المتصفح امتلت، فاتحفظت الأسماء والأدوار والمواد من غير سجل المحادثات. امسح مواد أو محادثات قديمة لو عايز المساحة ترجع.');
        return true;
      }
    }catch(e2){}
    storageOk = false;
    setStorageWarning('مش قادر أحفظ على المتصفح ده، فأي تغيير هيرجع زي ما كان بعد الـRefresh. لو فاتح الموقع من وضع التصفح الخاص (Private) أو الكوكيز مقفولة، افتحه في نافذة عادية واسمح بالكوكيز.');
    return false;
  }
}
/* لو فيه تاب تاني فاتح نفس الموقع وعدّل حاجة، ناخد أحدث نسخة بدل ما نكتب فوقها بنسخة قديمة */
window.addEventListener('storage', e=>{
  if(e.key && e.key !== KEY) return;
  const incoming = readStored();
  if(!incoming) return;
  const merged = mergeState(incoming);
  Object.assign(state, merged);
  applyHeader(); renderOfficeList(); refreshDeskLabels();
  if(!$('#view-setup').classList.contains('hidden') && !isEditingSetup()) renderSetup();
  if(!$('#view-chat').classList.contains('hidden')) renderChat();
  if(!$('#view-reports').classList.contains('hidden')) renderReports();
});
function isEditingSetup(){
  const a = document.activeElement;
  return !!(a && a.closest && a.closest('#view-setup') && /^(INPUT|TEXTAREA)$/.test(a.tagName));
}

/* ---------------- helpers ---------------- */
const $ = s => document.querySelector(s);
const el = (tag, cls, txt) => { const n=document.createElement(tag); if(cls) n.className=cls; if(txt!=null) n.textContent=txt; return n; };
const esc = s => String(s||'');

/* ---------------- views ---------------- */
const views = ['office','chat','reports','setup'];
function show(view){
  views.forEach(v=>$('#view-'+v).classList.toggle('hidden', v!==view));
  document.querySelectorAll('.tabbar button').forEach(b=>b.classList.toggle('active', b.dataset.view===view));
  if(view==='office'){ requestAnimationFrame(()=>resizeScene()); }
}
document.querySelectorAll('.tabbar button').forEach(b=>b.onclick=()=>{ show(b.dataset.view); if(b.dataset.view==='chat') renderChat(); if(b.dataset.view==='reports') renderReports(); if(b.dataset.view==='setup') renderSetup(); });

/* ---------------- header ---------------- */
function applyHeader(){
  const n = state.officeName || DEFAULT_OFFICE;
  $('#officeName').textContent = n;
  document.title = n;
  const b = $('#demoBadge');
  if(b) b.classList.toggle('hidden', state.showBadge === false);
}
applyHeader();
$('#logo').onerror = () => { const s=el('div','avatar','ش'); s.style.cssText='width:40px;height:40px;background:#0f766e;border-radius:8px;font-size:18px'; $('#logo').replaceWith(s); };

$('#helpBtn').onclick = () => openModal(`
  <h2>كيف تستخدم مكتب الشرق</h2>
  <ol>
    <li>من «الإعداد» اكتب اسم ودور كل شخص، واضغط «حفظ».</li>
    <li>في نفس التبويب ضيف مواد كل شخص: الزق نص أو اختار ملف نصي (txt / md / csv).</li>
    <li>حط مفتاح Gemini المجاني من aistudio.google.com في «الإعداد» واضغط «حفظ».</li>
    <li>من «المحادثات» اختار الشخص، ارفق ملف لو حابب، واكتب طلبك.</li>
    <li>أي رد ينفع تحفظه كتقرير من زر «حفظ كتقرير».</li>
    <li>من كروم على الموبايل: «إضافة إلى الشاشة الرئيسية» عشان تفتحه زي التطبيق.</li>
  </ol>
  <p class="muted">البيانات (الأسماء، المواد، المحادثات، المفتاح) متخزنة على جهازك بس — مفيش سيرفر ومفيش حساب. اللي بيتبعت لمزود الموديل هو نص طلبك والملف اللي بترفعه.</p>
  <div class="row"><button class="primary" onclick="document.getElementById('modal').classList.add('hidden')">تمام</button></div>
`);
$('#settingsBtn').onclick = () => { show('setup'); renderSetup(); };

function openModal(html){ $('#modalBody').innerHTML = html; $('#modal').classList.remove('hidden'); }
$('#modal').onclick = e => { if(e.target.id==='modal') $('#modal').classList.add('hidden'); };
window.closeModal = () => $('#modal').classList.add('hidden');

/* ---------------- office list (fallback + list view) ---------------- */
function renderOfficeList(){
  const box = $('#officeList'); box.innerHTML='';
  state.people.forEach(p=>{
    const c = el('div','card');
    const row = el('div','row');
    const av = el('div','avatar', p.name.slice(0,1)); av.style.background = p.color;
    const meta = el('div'); meta.style.flex='1';
    const nm = el('div'); nm.style.cssText='display:flex;gap:6px;align-items:center;flex-wrap:wrap';
    nm.append(el('strong',null,p.name||'من غير اسم'), el('span','pill', 'متاح'));
    if(!p.name) nm.append(el('span','pill warn','من غير اسم'));
    if(!p.materials || !p.materials.length) nm.append(el('span','pill warn','من غير ملفات'));
    meta.append(nm, el('div','muted', p.role));
    row.append(av, meta);
    const btn = el('button','primary','افتح المحادثة');
    btn.onclick = ()=>{ state.active=p.id; save(); show('chat'); renderChat(); };
    c.append(row, el('div','muted', p.desc||''), btn);
    btn.style.marginTop='8px'; btn.style.width='100%';
    box.append(c);
  });
}
$('#listToggle').onclick = ()=>{ $('#officeList').classList.toggle('hidden'); };

/* ---------------- chat ---------------- */
function renderChat(){
  const people = $('#chatPeople'); people.innerHTML='';
  state.people.forEach(p=>{
    const b = el('button', p.id===state.active?'on':'', p.name||'من غير اسم');
    b.onclick = ()=>{ state.active=p.id; save(); renderChat(); };
    people.append(b);
  });
  const p = person(state.active);
  $('#chatName').textContent = p.name || 'من غير اسم';
  $('#chatRole').textContent = p.role || '';
  const mats = (p.materials||[]).length;
  $('#chatMaterials').classList.toggle('hidden', !mats);
  $('#chatMaterials').textContent = `شغال على ${mats} مواد`;
  renderMessages();
}
function renderMessages(){
  const p = person(state.active);
  const box = $('#messages'); box.innerHTML='';
  (p.chat||[]).forEach(m=>{
    const d = el('div','msg '+(m.role==='me'?'me':'them'));
    if(m.role!=='me') d.append(el('span','who', p.name||'—'));
    d.append(document.createTextNode(m.text));
    if(m.role!=='me'){
      const b = el('button','ghost','حفظ كتقرير'); b.style.cssText='margin-top:6px;font-size:11px;padding:4px 8px';
      b.onclick = ()=>saveReportFrom(p, m.text);
      d.append(document.createElement('br'), b);
    }
    box.append(d);
  });
  box.scrollTop = box.scrollHeight;
}

const MAX_BYTES = 5*1024*1024;

function loadScript(src){
  return new Promise((res,rej)=>{
    const s = document.createElement('script');
    s.src = src;
    s.onload = ()=>res(true);
    s.onerror = ()=>rej(new Error('مش قادر أحمّل أداة قراءة الملفات من الإنترنت. اتأكد من النت وجرب تاني.'));
    document.head.append(s);
  });
}
let _pdfjs = null;
async function loadPdfJs(){
  if(_pdfjs) return _pdfjs;
  const lib = await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.6.82/build/pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.6.82/build/pdf.worker.min.mjs';
  _pdfjs = lib; return lib;
}
async function loadMammoth(){
  if(window.mammoth) return window.mammoth;
  await loadScript('https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js');
  return window.mammoth;
}
async function loadXLSX(){
  if(window.XLSX) return window.XLSX;
  await loadScript('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js');
  return window.XLSX;
}

async function pdfToText(file){
  const lib = await loadPdfJs();
  const doc = await lib.getDocument({ data: await file.arrayBuffer() }).promise;
  const parts = [];
  const pages = Math.min(doc.numPages, 40);
  for(let i=1; i<=pages; i++){
    const page = await doc.getPage(i);
    const tc = await page.getTextContent();
    const t = (tc.items || []).map(x=>x.str || '').join(' ').replace(/\s+/g,' ').trim();
    if(t) parts.push('[صفحة '+i+'] '+t);
  }
  const out = parts.join('\n').trim();
  if(out.replace(/\[صفحة \d+\]/g,'').trim().length < 30){
    throw new Error('الـPDF ده مفيهوش نص مقروء — غالبًا صورة ممسوحة (سكانر). ارفع نسخة فيها نص، أو انسخ النص والصقه في المحادثة.');
  }
  return out;
}

async function docxToText(file){
  const mammoth = await loadMammoth();
  const r = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  const out = (r && r.value || '').trim();
  if(out.length < 5) throw new Error('ملف الـWord مفيهوش نص مقروء (يمكن يكون صور بس).');
  return out;
}

async function xlsxToText(file){
  const X = await loadXLSX();
  const wb = X.read(await file.arrayBuffer(), { type:'array' });
  const parts = [];
  (wb.SheetNames || []).slice(0,5).forEach(name=>{
    const csv = X.utils.sheet_to_csv(wb.Sheets[name], { blankrows:false }).trim();
    if(csv) parts.push('[ورقة: '+name+']\n'+csv);
  });
  if(!parts.length) throw new Error('ملف الإكسل مفيهوش بيانات في الخلايا.');
  return parts.join('\n\n');
}

async function readAnyFile(file){
  const mb = Math.round(file.size/1024/1024*10)/10;
  if(file.size > MAX_BYTES) throw new Error('الملف أكبر من ٥ ميجا ('+mb+' م.ب). صغّره أو ارفع الجزء اللي محتاجه بس.');
  const n = (file.name || '').toLowerCase();
  if(/\.(txt|md|csv|json|log)$/.test(n)) return await file.text();
  if(/\.pdf$/.test(n)) return await pdfToText(file);
  if(/\.docx$/.test(n)) return await docxToText(file);
  if(/\.doc$/.test(n)) throw new Error('ملفات Word القديمة (.doc) مش بتتقري هنا. احفظها .docx من Word أو انسخ النص.');
  if(/\.(xlsx|xls)$/.test(n)) return await xlsxToText(file);
  throw new Error('النوع ده مش مدعوم. المدعوم: PDF، Word (.docx)، Excel (.xlsx/.xls)، أو ملف نصي (txt/md/csv/json).');
}

let pendingFile = null;
$('#attachBtn').onclick = ()=> $('#fileInput').click();
$('#fileInput').onchange = async e => {
  const f = e.target.files[0]; if(!f) return;
  const a = $('#attached');
  a.classList.remove('hidden'); a.textContent = '⏳ بيقرا الملف… (النص المستخرج هيتبعت لمزود الموديل مع رسالتك)';
  $('#attachBtn').disabled = true;
  try{
    const text = await readAnyFile(f);
    pendingFile = { name:f.name, size:f.size, text };
    a.textContent = '📎 '+f.name+' ('+mbLabel(f.size)+' — '+text.length.toLocaleString('en')+' حرف مقروء) — النص ده هيتبعت لمزود الموديل مع رسالتك';
  }catch(err){
    pendingFile = null;
    a.classList.add('hidden');
    alert(err.message);
  }finally{
    $('#attachBtn').disabled = false;
    e.target.value = '';
  }
};
function mbLabel(bytes){
  return bytes >= 1024*1024 ? (Math.round(bytes/1024/1024*10)/10)+' م.ب' : Math.round(bytes/1024)+' ك.ب';
}

$('#sendBtn').onclick = send;
$('#chatInput').addEventListener('keydown', e=>{ if(e.key==='Enter'){ e.preventDefault(); send(); } });

async function send(){
  const input = $('#chatInput');
  const text = input.value.trim();
  const p = person(state.active);
  if(!text && !pendingFile) return;
  const userText = text + (pendingFile ? `\n\n[ملف مرفق: ${pendingFile.name}]\n${pendingFile.text.slice(0,40000)}` : '');
  p.chat = p.chat || [];
  p.chat.push({ role:'me', text: text || ('📎 '+pendingFile.name), t:Date.now() });
  input.value=''; save(); renderMessages();

  const box = $('#messages');
  const typing = el('div','msg them typing','… جاري القراءة');
  box.append(typing); box.scrollTop = box.scrollHeight;

  try{
    const reply = await askModel(p, userText);
    typing.remove();
    p.chat.push({ role:'them', text: reply, t:Date.now() });
    save(); renderMessages();
  }catch(err){
    typing.remove();
    p.chat.push({ role:'them', text:'⚠️ '+err.message, t:Date.now() });
    save(); renderMessages();
  }
  pendingFile = null; $('#attached').classList.add('hidden'); $('#fileInput').value='';
}

function systemFor(p){
  const mats = (p.materials||[]).map(m=>`- ${m.name}: ${String(m.text||'').slice(0,4000)}`).join('\n');
  return `انت ${p.name||'موظف'}، ${p.role||'عضو فريق'} في مكتب تسويق تابع لمول تجاري.
ردودك بالعامية المصرية، مختصرة وعملية، وبصيغة تقرير أو خطوات قابلة للتنفيذ.
لو في مواد مرفقة استخدمها كأساس للرد واذكر اسم الملف اللي استندت عليه.
المواد المتاحة:
${mats || 'لا يوجد مواد مرفقة بعد.'}`;
}

const MODELS = ['gemini-3.5-flash-lite','gemini-3.6-flash'];
async function askModel(p, userText){
  if(!state.key) throw new Error('مفيش مفتاح محفوظ. روح «الإعداد» وحط مفتاح Gemini المجاني.');
  let firstErr = null;
  for(const model of MODELS){
    let res;
    try{
      res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(state.key)}`,{
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({
          systemInstruction:{ parts:[{ text: systemFor(p) }] },
          contents:[{ role:'user', parts:[{ text: userText }] }],
          generationConfig:{ temperature:0.6, maxOutputTokens:900 }
        })
      });
    }catch(netErr){
      const ne = new Error(model + ': مش قادر أوصل لمزود الموديل (شبكة). اتأكد من النت وجرب تاني.');
      if(!firstErr) firstErr = ne;
      throw ne;
    }
    const data = await res.json().catch(()=>null);
    if(!res.ok){
      const msg = (data && data.error && data.error.message) || ('HTTP ' + res.status);
      const line = model + ' → ' + msg;
      if(!firstErr) firstErr = new Error(line);
      if(res.status === 404) continue;                       // الموديل ده مش موجود: جرب اللي بعده
      if(res.status === 429) throw new Error(line + ' — خلصت حصة الاستخدام المجاني دلوقتي، استنى دقيقة وجرب تاني.');
      if(res.status === 401 || (res.status === 400 && /API key/i.test(msg)))
        throw new Error(line + ' — المفتاح مش مقبول، راجع المفتاح في «الإعداد».');
      throw new Error(line);
    }
    const out = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts
      ? data.candidates[0].content.parts.map(x=>x.text).filter(Boolean).join('\n') : '';
    if(!out) throw new Error(model + ': الموديل رجع رد فاضي. جرب تاني.');
    return out;
  }
  throw firstErr || new Error('مفيش موديل متاح دلوقتي.');
}

/* ---------------- reports ---------------- */
function renderReports(){
  const box = $('#reportList'); box.innerHTML='';
  const filters = $('#reportFilters'); filters.innerHTML='';
  ['الكل','مسودة','جاهز','محتاج قرار'].forEach(f=>{
    const b = el('button', state.filter===f?'on':'', f);
    b.onclick = ()=>{ state.filter=f; save(); renderReports(); };
    filters.append(b);
  });
  state.reports.filter(r=>state.filter==='الكل'||r.status===state.filter).forEach(r=>{
    const c = el('div','card');
    const head = el('div','row');
    head.append(el('strong',null,r.title), el('span','pill',r.status));
    c.append(head, el('div','muted', `${r.person} · ${r.date}`), el('p',null,r.body));
    const del = el('button','ghost','حذف'); del.style.fontSize='11px';
    del.onclick = ()=>{ state.reports = state.reports.filter(x=>x.id!==r.id); save(); renderReports(); };
    c.append(del);
    box.append(c);
  });
}
function saveReportFrom(p, text){
  state.reports.unshift({ id:'r'+Date.now(), title:(text.split('\n')[0]||'تقرير').slice(0,48), person:p.name||'—', status:'مسودة', date:new Date().toISOString().slice(0,10), body:text });
  save(); alert('اتحفظ في التقارير.'); 
}
$('#newReportBtn').onclick = ()=>{
  openModal(`
    <h2>تقرير جديد</h2>
    <div class="row"><input id="rt" placeholder="العنوان" /></div>
    <div class="row"><input id="rp" placeholder="الشخص" /></div>
    <div class="row"><input id="rb" placeholder="النص" style="min-height:80px" /></div>
    <div class="row"><select id="rs"><option>مسودة</option><option>جاهز</option><option>محتاج قرار</option></select></div>
    <div class="row"><button class="primary" id="rsave">حفظ</button><button class="ghost" onclick="closeModal()">إلغاء</button></div>
  `);
  $('#rsave').onclick = ()=>{
    state.reports.unshift({ id:'r'+Date.now(), title:$('#rt').value||'تقرير', person:$('#rp').value||'—', status:$('#rs').value, date:new Date().toISOString().slice(0,10), body:$('#rb').value });
    save(); closeModal(); renderReports();
  };
};

/* ---------------- setup ---------------- */
function renderOfficeBox(){
  const box = $('#officeBox'); if(!box) return;
  box.innerHTML = '';
  const c = el('div','keybox');
  c.append(el('h3', null, 'اسم المكتب'));

  const row = el('div','row');
  const inp = el('input');
  inp.value = state.officeName || DEFAULT_OFFICE;
  inp.maxLength = 40;
  inp.placeholder = 'اسم المكتب';
  inp.style.cssText = 'flex:1;border:1px solid #e5e7eb;border-radius:10px;padding:8px;font-family:inherit';
  const sv = el('button','primary','حفظ الاسم');
  sv.onclick = ()=>{
    const v = inp.value.trim() || DEFAULT_OFFICE;
    state.officeName = v; state.officeNameSet = true;
    const ok = save();
    applyHeader();
    sv.textContent = ok ? 'اتحفظ ✓' : 'مش اتحفظ ✕';
    setTimeout(()=>{ sv.textContent = 'حفظ الاسم'; }, 1600);
  };
  row.append(sv, inp);

  const row2 = el('div','row');
  row2.style.cssText = 'display:flex;gap:8px;align-items:center;margin-top:10px';
  const cb = document.createElement('input');
  cb.type = 'checkbox';
  cb.id = 'badgeToggle';
  cb.checked = state.showBadge !== false;
  cb.onchange = ()=>{ state.showBadge = cb.checked; if(!save()) cb.checked = state.showBadge !== false; applyHeader(); };
  const lbl = el('label','muted','إظهار بادج «نسخة تجريبية» في الهيدر');
  lbl.htmlFor = 'badgeToggle';
  row2.append(cb, lbl);

  c.append(row, row2, el('p','muted','الاسم ده هو اللي بيظهر في الهيدر فوق وفي عنوان الصفحة.'));
  box.append(c);
}

function renderSetup(){
  renderOfficeBox();
  $('#keyInput').value = state.key ? '••••••••••••' : '';
  $('#keyStatus').textContent = state.key ? 'مفتاح محفوظ على الجهاز' : 'مفيش مفتاح لسه';
  const box = $('#setupList'); box.innerHTML='';
  state.people.forEach(p=>{
    const c = el('div','card');
    const nameIn = el('input'); nameIn.value = p.name||''; nameIn.placeholder='الاسم';
    const roleIn = el('input'); roleIn.value = p.role||''; roleIn.placeholder='الدور';
    const saveBtn = el('button','primary','حفظ');
    saveBtn.onclick = ()=>{
      p.name = nameIn.value.trim();
      p.role = roleIn.value.trim();
      const ok = save();
      renderOfficeList(); renderChat(); refreshDeskLabels();
      saveBtn.textContent = ok ? 'اتحفظ ✓' : 'مش اتحفظ ✕';
      setTimeout(()=>{ saveBtn.textContent = 'حفظ'; }, 1600);
    };
    const row = el('div','row'); row.append(nameIn, roleIn, saveBtn);
    const mats = el('div','chips');
    (p.materials||[]).forEach((m,i)=>{
      const chip = el('button',null, `${m.name} ✕`);
      chip.onclick = ()=>{ p.materials.splice(i,1); save(); renderSetup(); };
      mats.append(chip);
    });
    const ta = el('textarea'); ta.placeholder='الصق نص أو تعليمات'; ta.style.cssText='width:100%;min-height:60px;margin-top:6px;border:1px solid #e5e7eb;border-radius:10px;padding:8px;font-family:inherit';
    const addTxt = el('button','ghost','إضافة نص');
    addTxt.onclick = ()=>{ const v=ta.value.trim(); if(!v) return; p.materials=p.materials||[]; p.materials.push({name:'نص '+(p.materials.length+1), text:v}); if(save()) renderSetup(); };
    const fileIn = el('input'); fileIn.type='file'; fileIn.accept='.pdf,.docx,.xlsx,.xls,.txt,.md,.csv,.json,.log'; fileIn.hidden = true;
    const pick = el('button','ghost','اختار ملف');
    pick.onclick = ()=>fileIn.click();
    fileIn.onchange = async ()=>{
      const f = fileIn.files[0]; if(!f) return;
      const old = pick.textContent;
      pick.textContent = '⏳ بيقرا الملف…'; pick.disabled = true;
      try{
        const txt = await readAnyFile(f);
        p.materials=p.materials||[]; p.materials.push({name:f.name, text:txt}); if(save()) renderSetup();
      }catch(err){
        alert(err.message);
      }finally{
        pick.textContent = old; pick.disabled = false; fileIn.value='';
      }
    };
    const row2 = el('div','row'); row2.append(ta);
    const row3 = el('div','row'); row3.append(addTxt, pick, fileIn, el('span','muted',`عدد المواد: ${(p.materials||[]).length}`));
    c.append(row, mats, row2, row3, el('p','muted','بيقرا PDF وWord (docx) وExcel (xlsx/xls) والملفات النصية — لحد ٥ ميجا. الـPDF الممسوح (صور) مش بيتقري. ⚠️ نص الملف المستخرج بيتبعت لمزود الموديل (Google) — متحطش ملفات شركة أو موظفين أو عملاء أو بيانات شخصية.'));
    box.append(c);
  });
}
$('#saveKeyBtn').onclick = ()=>{
  const v = $('#keyInput').value.trim();
  if(!v || v.startsWith('••')) { alert('الصق المفتاح كامل.'); return; }
  state.key = v; save(); renderSetup();
};
$('#clearKeyBtn').onclick = ()=>{ state.key=''; save(); renderSetup(); };
$('#testKeyBtn').onclick = async ()=>{
  $('#keyStatus').textContent = 'بجرب…';
  try{
    const r = await askModel({ name:'اختبار', role:'اختبار اتصال', materials:[] }, 'اكتب كلمة: تمام');
    $('#keyStatus').textContent = 'شغال ✓ — ' + r.slice(0,40);
  }catch(e){ $('#keyStatus').textContent = 'فشل: ' + e.message; }
};

/* ---------------- 3D office ---------------- */
let renderer, scene, camera, raycaster, pointer, desks=[], contentRadius=12;
function initScene(){
  const canvas = $('#scene');
  renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:true });
  renderer.setPixelRatio(Math.min(devicePixelRatio||1, 1.75));
  scene = new THREE.Scene();
  scene.background = null;

  const roomW = 16, roomD = 11;
  const floor = new THREE.Mesh(new THREE.BoxGeometry(roomW, .4, roomD), new THREE.MeshLambertMaterial({ color:'#e6e8ea' }));
  floor.position.y = -.2; scene.add(floor);

  const wallMat = new THREE.MeshLambertMaterial({ color:'#d7dade' });
  const wallA = new THREE.Mesh(new THREE.BoxGeometry(roomW, 3.2, .3), wallMat); wallA.position.set(0, 1.6, -roomD/2); scene.add(wallA);
  const wallB = new THREE.Mesh(new THREE.BoxGeometry(.3, 3.2, roomD), wallMat); wallB.position.set(-roomW/2, 1.6, 0); scene.add(wallB);

  const light = new THREE.HemisphereLight(0xffffff, 0xd9d9d9, 1.1); scene.add(light);
  const dir = new THREE.DirectionalLight(0xffffff, .55); dir.position.set(8, 14, 6); scene.add(dir);

  desks = [];
  const cols = 5, rows = 2, gapX = 2.5, gapZ = 3.4;
  const startX = -((cols-1)*gapX)/2, startZ = -1.2;
  state.people.forEach((p, i)=>{
    const cx = i % cols, rz = Math.floor(i / cols);
    const g = new THREE.Group();
    g.position.set(startX + cx*gapX, 0, startZ + rz*gapZ);

    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.7,.18,1.1), new THREE.MeshLambertMaterial({ color:'#c2703a' }));
    desk.position.y = .95; g.add(desk);
    const legMat = new THREE.MeshLambertMaterial({ color:'#8a4f27' });
    [[-.75,-.45],[.75,-.45],[-.75,.45],[.75,.45]].forEach(([x,z])=>{
      const leg = new THREE.Mesh(new THREE.BoxGeometry(.12,.95,.12), legMat); leg.position.set(x,.47,z); g.add(leg);
    });
    const screen = new THREE.Mesh(new THREE.BoxGeometry(.7,.45,.06), new THREE.MeshLambertMaterial({ color:'#1f2937' }));
    screen.position.set(0,1.35,-.35); g.add(screen);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(.26,.3,.9,10), new THREE.MeshLambertMaterial({ color: p.color }));
    body.position.set(0,.45,.55); g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(.23,12,12), new THREE.MeshLambertMaterial({ color:'#f2d3b3' }));
    head.position.set(0,1.08,.55); g.add(head);

    const plate = makeLabel(p.name || 'من غير اسم');
    plate.position.set(0, 1.95, .55); g.add(plate);

    g.userData = { id:p.id, baseY: 0, phase: Math.random()*Math.PI*2, label: plate, head };
    scene.add(g);
    desks.push(g);
  });

  // meeting table
  const table = new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.5,.12,20), new THREE.MeshLambertMaterial({ color:'#8b5e3c' }));
  table.position.set(-4.2,.75,3.1); scene.add(table);
  const tleg = new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.75,10), new THREE.MeshLambertMaterial({ color:'#6b4423' }));
  tleg.position.set(-4.2,.37,3.1); scene.add(tleg);

  // plants
  [[6.6,-3.4],[6.6,3.6],[-6.9,4.1]].forEach(([x,z])=>{
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(.28,.22,.4,10), new THREE.MeshLambertMaterial({ color:'#9a6b4f' }));
    pot.position.set(x,.2,z); scene.add(pot);
    const leaves = new THREE.Mesh(new THREE.SphereGeometry(.5,10,10), new THREE.MeshLambertMaterial({ color:'#2f855a' }));
    leaves.position.set(x,.85,z); scene.add(leaves);
  });

  contentRadius = Math.hypot(roomW, roomD)/2 + 1.2;

  raycaster = new THREE.Raycaster();
  pointer = new THREE.Vector2();
  canvas.addEventListener('pointerdown', onPick);
  resizeScene();
}

/* اسم الشخص على المكتب بيتغير بعد الحفظ من غير ما نعمل Refresh */
function refreshDeskLabels(){
  if(!desks || !desks.length) return;
  desks.forEach(g=>{
    const old = g.userData && g.userData.label;
    if(!old) return;
    const p = state.people.find(x=>x.id===g.userData.id);
    if(!p) return;
    const next = makeLabel(p.name || 'من غير اسم');
    next.position.copy(old.position);
    g.remove(old);
    if(old.material){ if(old.material.map) old.material.map.dispose(); old.material.dispose(); }
    g.add(next);
    g.userData.label = next;
  });
  if(renderer && scene && camera) renderer.render(scene, camera);
}

function makeLabel(text){
  const pad = 24, fs = 34;
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  ctx.font = `600 ${fs}px Cairo, sans-serif`;
  const w = Math.ceil(ctx.measureText(text).width) + pad*2;
  c.width = w; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(255,255,255,0.96)';
  roundRect(g, 0, 0, w, 64, 16); g.fill();
  g.strokeStyle = '#e5e7eb'; g.lineWidth = 2; roundRect(g, 1, 1, w-2, 62, 16); g.stroke();
  g.font = `600 ${fs}px Cairo, sans-serif`;
  g.fillStyle = '#111827'; g.textAlign='center'; g.textBaseline='middle';
  g.fillText(text, w/2, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  const scale = 0.011;
  sprite.scale.set(w*scale, 64*scale, 1);
  return sprite;
}
function roundRect(ctx,x,y,w,h,r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }

function onPick(ev){
  const canvas = $('#scene');
  const r = canvas.getBoundingClientRect();
  pointer.x = ((ev.clientX - r.left)/r.width)*2 - 1;
  pointer.y = -((ev.clientY - r.top)/r.height)*2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(desks, true);
  if(hits.length){
    let o = hits[0].object;
    while(o && !o.userData?.id) o = o.parent;
    if(o?.userData?.id){ state.active = o.userData.id; save(); show('chat'); renderChat(); }
  }
}

function resizeScene(){
  if(!renderer) return;
  const wrap = $('#sceneWrap');
  const w = Math.max(1, wrap.clientWidth), h = Math.max(1, wrap.clientHeight);
  renderer.setSize(w, h, false);
  const aspect = w / h;
  const portrait = aspect < 0.95;

  if(!camera) camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
  camera.up.set(0, 1, 0);
  const dir = portrait ? new THREE.Vector3(0.6, 0.74, -0.6) : new THREE.Vector3(0.6, 0.74, 0.6);
  dir.normalize();
  camera.position.copy(dir.multiplyScalar(70));
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld(true);

  // fit the whole scene into the frame, filling ~90% of the smaller dimension
  const box = new THREE.Box3().setFromObject(scene);
  const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
  const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
  let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
  const p = new THREE.Vector3();
  for (let i = 0; i < 8; i++) {
    p.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
    const u = p.dot(right), v = p.dot(up);
    if (u < minU) minU = u; if (u > maxU) maxU = u;
    if (v < minV) minV = v; if (v > maxV) maxV = v;
  }
  const cU = (minU + maxU) / 2, cV = (minV + maxV) / 2;
  let viewW = (maxU - minU) * 1.06, viewH = (maxV - minV) * 1.06;
  if (viewW / aspect > viewH) viewH = viewW / aspect; else viewW = viewH * aspect;
  viewW /= 0.9; viewH /= 0.9;
  camera.left = cU - viewW / 2; camera.right = cU + viewW / 2;
  camera.bottom = cV - viewH / 2; camera.top = cV + viewH / 2;
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
}
window.addEventListener('resize', ()=>resizeScene());

let clock = null;
function animate(){
  requestAnimationFrame(animate);
  if(!renderer) return;
  const t = performance.now()/1000;
  desks.forEach((g,i)=>{
    const s = Math.sin(t*1.4 + g.userData.phase) * 0.035;
    g.children.forEach(ch=>{ if(ch.type==='Sprite') return; });
    g.position.y = Math.max(0, s*0.5);
    const head = g.userData.head;
    if(head) head.position.y = 1.08 + s*0.25;
  });
  renderer.render(scene, camera);
}

/* ---------------- boot ---------------- */
function boot(){
  applyHeader();
  renderOfficeList();
  try{
    initScene();
    animate();
    show('office');
  }catch(e){
    console.warn('3D unavailable', e);
    $('#officeList').classList.remove('hidden');
  }
  $('#listToggle').onclick = ()=> $('#officeList').classList.toggle('hidden');
  // لما خط Cairo يخلص تحميل، نعيد رسم أسماء المكاتب عشان متطلعش مقصوصة
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(()=>refreshDeskLabels()).catch(()=>{});
}
boot();
