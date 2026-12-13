import * as THREE from 'three';

/* ================= roster ================= */
const ROSTER = [
  { id:'mohamed-ashraf', name:'محمد أشرف', role:'تسويق ومنسق عام',        color:'#0f766e', admin:true },
  { id:'nadeen',         name:'نادين',      role:'تنسيق إداري ومتابعة',    color:'#b45309' },
  { id:'moataz',         name:'معتز',       role:'صيانة وتشغيل',           color:'#be123c' },
  { id:'mohamed-hamdy',  name:'محمد حمدي',  role:'نظافة وخدمات بيئية',     color:'#1d4ed8' },
  { id:'hazem',          name:'حازم',       role:'أمن وسلامة',             color:'#7c3aed' },
  { id:'walid',          name:'وليد',       role:'مشتريات ومخازن',         color:'#059669' },
  { id:'mohamed-ammar',  name:'محمد عمار',  role:'علاقات السكان وخدمة العملاء', color:'#dc2626' },
  { id:'person-8',       name:'عضو ٨',      role:'عضو فريق الشرق',          color:'#0891b2' },
  { id:'person-9',       name:'عضو ٩',      role:'عضو فريق الشرق',          color:'#c2410c' },
  { id:'person-10',      name:'عضو ١٠',     role:'عضو فريق الشرق',          color:'#4d7c0f' },
  { id:'person-11',      name:'عضو ١١',     role:'عضو فريق الشرق',          color:'#9333ea' },
];
const ADMIN_ID = 'mohamed-ashraf';
const DEFAULT_OFFICE = 'شركة الشرق';
const KEY = 'sharq-office-v2';
const DEFAULT_ADMIN_PHONE = '201111641052';

/* ================= storage ================= */
function defaultState(){
  return {
    officeName: DEFAULT_OFFICE,
    me: null,
    people: ROSTER.map(p=>({...p, materials:[], chat:[]})),
    reports: [],
    monthly: [],
    key:'',
    filter:'الكل',
    active:null,
    showBadge:true,
  };
}
/* المحفوظ بيغلب الديفولت، والديفولت بيملا الناقص بس */
function mergeState(saved){
  const out = defaultState();
  if(!saved || typeof saved !== 'object') return out;
  const savedPeople = Array.isArray(saved.people) ? saved.people.filter(p=>p && p.id) : [];
  const byId = new Map(savedPeople.map(p=>[p.id, p]));
  out.people = out.people.map(def=>{
    const s = byId.get(def.id);
    if(!s) return def;
    return Object.assign({}, def, s, {
      name: typeof s.name === 'string' && s.name.trim() ? s.name : def.name,
      role: typeof s.role === 'string' ? s.role : def.role,
      materials: Array.isArray(s.materials) ? s.materials : [],
      chat: Array.isArray(s.chat) ? s.chat : [],
    });
  });
  if(Array.isArray(saved.reports)) out.reports = saved.reports;
  if(Array.isArray(saved.monthly)) out.monthly = saved.monthly;
  ['officeName','key','filter','active','me'].forEach(k=>{ if(typeof saved[k] === 'string') out[k] = saved[k]; });
  if(typeof saved.showBadge === 'boolean') out.showBadge = saved.showBadge;
  if(!String(out.officeName||'').trim()) out.officeName = DEFAULT_OFFICE;
  if(out.me && !out.people.some(p=>p.id===out.me)) out.me = null;
  if(out.active && !out.people.some(p=>p.id===out.active)) out.active = null;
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

/* الهوية من اللينك: ?u=hazem */
const ADMIN_PATH = /\/admin\/?$/.test(location.pathname);
function slugFromUrl(){
  if(typeof window !== 'undefined' && window.SHARQ_USER) return String(window.SHARQ_USER).toLowerCase();
  try{
    const u = new URLSearchParams(location.search).get('u');
    if(u) return u.trim().toLowerCase();
  }catch(e){}
  const seg = location.pathname.replace(/\/+$/,'').split('/').pop();
  if(seg && seg !== 'sharq-office' && !/\.html?$/.test(seg) && seg !== 'admin') return seg.toLowerCase();
  return null;
}
const urlMe = slugFromUrl();
if(urlMe && state.people.some(p=>p.id===urlMe)) state.me = urlMe;
const person = id => state.people.find(p=>p.id===id) || state.people[0];
const me = () => state.people.find(p=>p.id===state.me) || null;
const isAdmin = () => !!(me() && me().admin);
const myId = () => (me() ? me().id : null);

let storageOk = true;
function setStorageWarning(msg){
  const n = document.getElementById('storageWarn');
  if(!n) return;
  if(msg){ n.textContent = msg; n.classList.remove('hidden'); }
  else { n.textContent = ''; n.classList.add('hidden'); }
}
/* بيرجع true بس لو الكتابة اتأكدت بالقراءة */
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
        setStorageWarning('المساحة على المتصفح امتلت، فاتحفظت الأسماء والمواد من غير سجل المحادثات. امسح مواد أو محادثات قديمة لو عايز المساحة ترجع.');
        return true;
      }
    }catch(e2){}
    storageOk = false;
    setStorageWarning('مش قادر أحفظ على المتصفح ده، فأي تغيير هيرجع زي ما كان بعد الـRefresh. لو فاتح الموقع من وضع التصفح الخاص (Private) أو الكوكيز مقفولة، افتحه في نافذة عادية واسمح بالكوكيز.');
    return false;
  }
}
window.addEventListener('storage', e=>{
  if(e.key && e.key !== KEY) return;
  const incoming = readStored();
  if(!incoming) return;
  const merged = mergeState(incoming);
  Object.assign(state, merged);
  applyHeader(); renderStats(); renderOfficeList(); refreshDeskLabels();
  if(!$('#view-setup').classList.contains('hidden') && !isEditingSetup()) renderSetup();
  if(!$('#view-chat').classList.contains('hidden')) renderChat();
  if(!$('#view-reports').classList.contains('hidden')) renderReports();
  if(!$('#view-admin').classList.contains('hidden')) renderAdmin();
});
function isEditingSetup(){
  const a = document.activeElement;
  return !!(a && a.closest && a.closest('#view-setup') && /^(INPUT|TEXTAREA)$/.test(a.tagName));
}

/* ================= helpers ================= */
const $ = s => document.querySelector(s);
const el = (tag, cls, txt) => { const n=document.createElement(tag); if(cls) n.className=cls; if(txt!=null) n.textContent=txt; return n; };
const monthKey = (d=new Date()) => d.toISOString().slice(0,7);
const monthLabel = k => {
  const [y,m] = k.split('-');
  const names = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  return names[Number(m)-1] + ' ' + y;
};
const initials = n => {
  const s = String(n||'').trim();
  const parts = s.split(/\s+/);
  const last = parts[parts.length-1] || '';
  if(parts.length > 1 && /[0-9\u0660-\u0669]/.test(last)) return last.slice(0,2);
  return s.slice(0,2);
};
function downloadText(filename, text){
  const blob = new Blob([text], { type:'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.append(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href), 2000);
}

/* ================= views ================= */
const views = ['office','chat','reports','admin','setup'];
function show(view){
  if(view==='admin' && !isAdmin()) view = 'office';
  views.forEach(v=>$('#view-'+v).classList.toggle('hidden', v!==view));
  document.querySelectorAll('.tabbar button').forEach(b=>b.classList.toggle('active', b.dataset.view===view));
  if(view==='office'){ requestAnimationFrame(()=>resizeScene()); }
  if(view==='chat') renderChat();
  if(view==='reports') renderReports();
  if(view==='admin') renderAdmin();
  if(view==='setup') renderSetup();
}
document.querySelectorAll('.tabbar button').forEach(b=>b.onclick=()=>show(b.dataset.view));

/* ================= header ================= */
function applyHeader(){
  const n = state.officeName || DEFAULT_OFFICE;
  $('#officeName').textContent = n;
  document.title = n;
  const b = $('#demoBadge');
  if(b) b.classList.toggle('hidden', state.showBadge === false);
  const chip = $('#meChip');
  const m = me();
  if(chip){
    if(m){ chip.textContent = (m.admin ? 'مدير · ' : '') + m.name; chip.style.background = m.color + '18'; chip.style.color = m.color; chip.classList.remove('hidden'); }
    else { chip.textContent = 'اختار اسمك'; chip.classList.add('hidden'); }
  }
  $('#adminTab').classList.toggle('hidden', !isAdmin());
}
$('#logo').onerror = () => { const s=el('div','avatar','ش'); s.style.cssText='width:38px;height:38px;background:#0f766e;border-radius:10px;font-size:16px;color:#fff;display:grid;place-items:center'; $('#logo').replaceWith(s); };

/* ================= identity picker ================= */
function openPicker(){
  const cards = state.people.map(p=>`
    <button class="pickcard" data-id="${p.id}" style="--c:${p.color}">
      <span class="pickav" style="background:${p.color}">${initials(p.name)}</span>
      <span class="picktxt"><strong>${p.name}</strong><small>${p.role || ''}</small></span>
    </button>`).join('');
  openModal(`<h2>إنت مين؟</h2>
    <p class="muted">اختار اسمك، وهيفضل محفوظ على الجهاز ده. كل واحد بيفتح اللينك بتاعه ويلاقي مكتبه ومحادثته.</p>
    <div class="pickgrid">${cards}</div>`);
  document.querySelectorAll('.pickcard').forEach(b=>b.onclick=()=>{
    state.me = b.dataset.id; state.active = b.dataset.id; save();
    closeModal(); applyHeader(); renderStats(); renderOfficeList(); refreshDeskLabels(); show('office');
  });
}
function openModal(html){ $('#modalBody').innerHTML = html; $('#modal').classList.remove('hidden'); }
function closeModal(){ $('#modal').classList.add('hidden'); }
window.closeModal = closeModal;
$('#modal').onclick = e => { if(e.target.id==='modal') closeModal(); };

/* ================= office stats + list ================= */
function renderStats(){
  const box = $('#officeStats'); if(!box) return;
  const month = monthKey();
  const mats = state.people.reduce((a,p)=>a + (p.materials||[]).length, 0);
  const monthly = state.monthly.filter(m=>m.month===month).length;
  const chats = state.people.reduce((a,p)=>a + (p.chat||[]).length, 0);
  box.innerHTML = '';
  [['الفريق', state.people.length], ['مواد', mats], ['رسايل', chats], ['تقارير الشهر', monthly]].forEach(([k,v])=>{
    const c = el('div','stat');
    c.append(el('strong', null, String(v)), el('span', null, k));
    box.append(c);
  });
}
function renderOfficeList(){
  const box = $('#officeList'); if(!box) return;
  box.innerHTML='';
  state.people.forEach(p=>{
    const c = el('div','card' + (p.id===state.me ? ' mine' : ''));
    const row = el('div','row');
    const av = el('div','avatar', initials(p.name)); av.style.background = p.color;
    const meta = el('div'); meta.style.flex='1'; meta.style.minWidth='0';
    const nm = el('div','nameline');
    nm.append(el('strong',null,p.name||'من غير اسم'));
    if(p.admin) nm.append(el('span','pill admin','مدير'));
    if(p.id===state.me) nm.append(el('span','pill ok','مكتبك'));
    meta.append(nm, el('div','muted', p.role || ''));
    row.append(av, meta);
    const chips = el('div','chips tight');
    chips.append(el('span','pill', (p.materials||[]).length + ' مواد'), el('span','pill', (p.chat||[]).length + ' رسالة'));
    const btn = el('button','primary','افتح المحادثة');
    btn.onclick = ()=>{ state.active=p.id; save(); show('chat'); renderChat(); };
    btn.style.marginTop='8px'; btn.style.width='100%';
    c.append(row, chips, btn);
    box.append(c);
  });
}
$('#listToggle').onclick = ()=>{ $('#officeList').classList.toggle('hidden'); $('#sceneWrap').classList.toggle('hidden'); };

/* ================= chat ================= */
function renderChat(){
  const people = $('#chatPeople'); people.innerHTML='';
  state.people.forEach(p=>{
    const b = el('button', p.id===state.active?'on':'', p.name||'من غير اسم');
    b.onclick = ()=>{ state.active=p.id; save(); renderChat(); };
    people.append(b);
  });
  if(!state.active) state.active = state.me || state.people[0].id;
  const p = person(state.active);
  $('#chatName').textContent = p.name || 'من غير اسم';
  $('#chatRole').textContent = (p.role || '') + (p.id===state.me ? ' · مكتبك' : '');
  const mats = (p.materials||[]).length;
  $('#chatMaterials').classList.toggle('hidden', !mats);
  $('#chatMaterials').textContent = `شغال على ${mats} مواد`;
  renderMessages();
}
function renderMessages(){
  const p = person(state.active);
  const box = $('#messages'); box.innerHTML='';
  if(!(p.chat||[]).length){
    const empty = el('div','empty');
    empty.textContent = p.id===state.me ? 'دي مساحتك. اكتب طلبك أو ارفع ملف، ورد المساعد بيتحفظ هنا.' : `دي مساحة ${p.name}. تقدر تجربها، وكل رد بيتحفظ كتقرير.`;
    box.append(empty);
  }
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
    s.src = src; s.onload = ()=>res(true);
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
async function loadMammoth(){ if(window.mammoth) return window.mammoth; await loadScript('https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js'); return window.mammoth; }
async function loadXLSX(){ if(window.XLSX) return window.XLSX; await loadScript('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'); return window.XLSX; }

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
    pendingFile = null; a.classList.add('hidden'); alert(err.message);
  }finally{
    $('#attachBtn').disabled = false; e.target.value = '';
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
  return `انت ${p.name||'موظف'}، ${p.role||'عضو فريق'} في شركة الشرق (خدمات وإدارة مرافق ومول).
ردودك بالعامية المصرية، مختصرة وعملية، وبصيغة تقرير أو خطوات قابلة للتنفيذ.
لو في مواد مرفقة استخدمها كأساس للرد واذكر اسم الملف اللي استندت عليه.
المواد المتاحة:
${mats || 'لا يوجد مواد مرفقة بعد.'}`;
}
const MODELS = ['gemini-3.5-flash-lite','gemini-3.6-flash'];
async function askModel(p, userText){
  if(!state.key) throw new Error('مفيش مفتاح تشغيل محفوظ. روح «الإعداد» وحط المفتاح.');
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
      const ne = new Error('مش قادر أوصل لمزود الموديل (شبكة). اتأكد من النت وجرب تاني.');
      if(!firstErr) firstErr = ne;
      throw ne;
    }
    const data = await res.json().catch(()=>null);
    if(!res.ok){
      const msg = (data && data.error && data.error.message) || ('HTTP ' + res.status);
      const line = msg;
      if(!firstErr) firstErr = new Error(line);
      if(res.status === 404) continue;
      if(res.status === 429) throw new Error(line + ' — خلصت حصة الاستخدام المجاني دلوقتي، استنى دقيقة وجرب تاني.');
      if(res.status === 401 || (res.status === 400 && /API key/i.test(msg)))
        throw new Error(line + ' — المفتاح مش مقبول، راجع المفتاح في «الإعداد».');
      throw new Error(line);
    }
    const out = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts
      ? data.candidates[0].content.parts.map(x=>x.text).filter(Boolean).join('\n') : '';
    if(!out) throw new Error('الموديل رجع رد فاضي. جرب تاني.');
    return out;
  }
  throw firstErr || new Error('مفيش موديل متاح دلوقتي.');
}

/* ================= reports ================= */
function saveReportFrom(p, text){
  state.reports.unshift({
    id:'r'+Date.now(), title:(text.split('\n')[0]||'تقرير').slice(0,48),
    person:p.name||'—', personId:p.id, status:'مسودة',
    date:new Date().toISOString().slice(0,10), body:text
  });
  const ok = save();
  alert(ok ? 'اتحفظ في التقارير.' : 'مش قادر أحفظ على المتصفح ده — شوف التحذير فوق.');
}
function renderReports(){
  const box = $('#reportList'); box.innerHTML='';
  const filters = $('#reportFilters'); filters.innerHTML='';
  ['الكل','مسودة','جاهز','محتاج قرار'].forEach(f=>{
    const b = el('button', state.filter===f?'on':'', f);
    b.onclick = ()=>{ state.filter=f; save(); renderReports(); };
    filters.append(b);
  });
  const mine = state.reports.filter(r=>!r.personId || r.personId===myId());
  const monthly = state.monthly.filter(m=>isAdmin() || m.personId===myId());
  if(!mine.length && !monthly.length){
    const e = el('div','empty','لسه مفيش تقارير. أي رد من المساعد ينفع تحفظه «حفظ كتقرير»، وآخر الشهر دوس «تقرير الشهر».');
    box.append(e);
  }
  monthly.slice(0,6).forEach(m=>{
    const c = el('div','card monthly');
    const head = el('div','row');
    head.append(el('strong',null,'تقرير ' + monthLabel(m.month)), el('span','pill ok','شهري'));
    c.append(head, el('div','muted', m.person + ' · ' + m.month), el('p','preview', m.body.slice(0,220) + (m.body.length>220?'…':'')));
    const b = el('button','ghost','اقرا التقرير'); b.onclick = ()=>openModal(`<h2>تقرير ${monthLabel(m.month)}</h2><pre class="doc">${m.body.replace(/</g,'&lt;')}</pre><div class="row"><button class="primary" onclick="closeModal()">تمام</button></div>`);
    c.append(b);
    box.append(c);
  });
  mine.filter(r=>state.filter==='الكل'||r.status===state.filter).forEach(r=>{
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

/* تقرير الشهر: بيتجمع من محادثات الشخص وتقاريره المحفوظة على الجهاز ده */
function buildMonthly(personId, month=monthKey()){
  const p = person(personId);
  const start = new Date(month + '-01T00:00:00').getTime();
  const msgs = (p.chat||[]).filter(m=>(m.t||0) >= start);
  const reps = state.reports.filter(r=>r.personId===personId && String(r.date||'').startsWith(month));
  const lines = [];
  lines.push('تقرير شهر ' + monthLabel(month));
  lines.push('الاسم: ' + p.name + ' — ' + (p.role||''));
  lines.push('عدد الرسايل في المحادثة: ' + msgs.length);
  lines.push('عدد التقارير المحفوظة: ' + reps.length);
  lines.push('عدد المواد على المكتب: ' + (p.materials||[]).length);
  lines.push('');
  if(reps.length){
    lines.push('أهم البنود:');
    reps.forEach((r,i)=>{
      lines.push((i+1) + '. ' + r.title + ' (' + r.status + ')');
      lines.push('   ' + String(r.body||'').replace(/\s+/g,' ').slice(0,180));
    });
  } else {
    lines.push('مفيش تقارير محفوظة الشهر ده — احفظ أهم الردود بزر «حفظ كتقرير» قبل آخر الشهر.');
  }
  return lines.join('\n');
}
$('#monthlyBtn').onclick = ()=>{
  const id = myId();
  if(!id){ openPicker(); return; }
  const month = monthKey();
  const body = buildMonthly(id, month);
  openModal(`<h2>تقرير ${monthLabel(month)}</h2>
    <p class="muted">ده تقريرك انت، بيتجمع من المحادثات والتقارير اللي على الجهاز ده. راجعه وعدّل اللي تحبه، وبعدين احفظه أو ابعت نسخة للمدير.</p>
    <textarea id="mbBody" class="docedit">${body.replace(/</g,'&lt;')}</textarea>
    <div class="row"><button class="primary" id="mbSave">حفظ التقرير</button></div>
    <div class="row"><button class="ghost" id="mbWa">إرسال على واتساب</button><button class="ghost" id="mbDl">تنزيل ملف</button><button class="ghost" id="mbCopy">نسخ</button><button class="ghost" onclick="closeModal()">إلغاء</button></div>
    <p class="muted">التقرير بيوصل للمدير لما تبعتله انت بنفسك — مفيش إرسال أوتوماتيك.</p>`);
  $('#mbSave').onclick = ()=>{
    const text = $('#mbBody').value.trim();
    state.monthly = state.monthly.filter(m=>!(m.personId===id && m.month===month));
    state.monthly.unshift({ id:'m'+Date.now(), personId:id, person:person(id).name, month, body:text, at:Date.now() });
    const ok = save();
    closeModal(); renderReports(); renderStats(); if(isAdmin()) renderAdmin();
    alert(ok ? 'اتحفظ تقرير الشهر.' : 'مش قادر أحفظ على المتصفح ده — شوف التحذير فوق.');
  };
  $('#mbWa').onclick = ()=>{
    const text = $('#mbBody').value;
    const phone = String(state.adminPhone || DEFAULT_ADMIN_PHONE).replace(/\D/g,'');
    const url = 'https://wa.me/' + phone + '?text=' + encodeURIComponent(text);
    window.open(url, '_blank');
  };
  $('#mbDl').onclick = ()=>{
    const text = $('#mbBody').value;
    downloadText('تقرير-' + (person(id).name||'') + '-' + month + '.txt', text);
  };
  $('#mbCopy').onclick = async ()=>{
    const text = $('#mbBody').value;
    try{ await navigator.clipboard.writeText(text); alert('اتنسخ. ابعته للمدير على واتساب.'); }
    catch(e){ openModal(`<h2>انسخ النص</h2><pre class="doc">${text.replace(/</g,'&lt;')}</pre>`); }
  };
};
$('#newReportBtn').onclick = ()=>{
  const opts = state.people.map(p=>`<option value="${p.id}">${p.name}</option>`).join('');
  openModal(`
    <h2>تقرير سريع</h2>
    <div class="row"><input id="rt" placeholder="العنوان" /></div>
    <div class="row"><select id="rp">${opts}</select></div>
    <div class="row"><input id="rb" placeholder="النص" style="min-height:80px" /></div>
    <div class="row"><select id="rs"><option>مسودة</option><option>جاهز</option><option>محتاج قرار</option></select></div>
    <div class="row"><button class="primary" id="rsave">حفظ</button><button class="ghost" onclick="closeModal()">إلغاء</button></div>
  `);
  $('#rsave').onclick = ()=>{
    const pid = $('#rp').value;
    state.reports.unshift({ id:'r'+Date.now(), title:$('#rt').value||'تقرير', person:person(pid).name, personId:pid, status:$('#rs').value, date:new Date().toISOString().slice(0,10), body:$('#rb').value });
    save(); closeModal(); renderReports(); renderStats(); if(isAdmin()) renderAdmin();
  };
};

/* ================= admin ================= */
function adminMonths(){
  const set = new Set(state.monthly.map(m=>m.month));
  set.add(monthKey());
  const d = new Date(); d.setDate(1);
  for(let i=1;i<=3;i++){ const x=new Date(d.getFullYear(), d.getMonth()-i, 1); set.add(x.toISOString().slice(0,7)); }
  return Array.from(set).sort().reverse().slice(0,5);
}
function renderAdmin(){
  if(!isAdmin()){ return; }
  const head = document.querySelector('#view-admin .sectionhead');
  if(head && !document.getElementById('addReportBtn')){
    const b = el('button','primary','إضافة تقرير');
    b.id = 'addReportBtn';
    b.onclick = openAddReport;
    head.append(b);
  }
  const month = state.adminMonth || monthKey();
  const chips = $('#adminMonth'); chips.innerHTML='';
  adminMonths().forEach(k=>{
    const b = el('button', month===k?'on':'', monthLabel(k));
    b.onclick = ()=>{ state.adminMonth=k; renderAdmin(); };
    chips.append(b);
  });
  const team = $('#adminTeam'); team.innerHTML='';
  state.people.forEach(p=>{
    const rep = state.monthly.find(m=>m.personId===p.id && m.month===month);
    const c = el('div','teamcard' + (p.id===state.me?' mine':''));
    const av = el('div','avatar', initials(p.name)); av.style.background = p.color;
    const info = el('div','teaminfo');
    info.append(el('strong',null,p.name), el('div','muted', p.role||''));
    const status = el('span','pill ' + (rep?'ok':'warn'), rep ? 'تقرير الشهر مستلم' : 'ناقص');
    c.append(av, info, status);
    if(rep){
      const b = el('button','ghost','افتح'); b.style.fontSize='11px';
      b.onclick = ()=>openModal(`<h2>${p.name} — ${monthLabel(month)}</h2><pre class="doc">${rep.body.replace(/</g,'&lt;')}</pre>`);
      c.append(b);
    }
    team.append(c);
  });
  const got = state.people.filter(p=>state.monthly.some(m=>m.personId===p.id && m.month===month)).length;
  $('#adminNote').innerHTML = `<strong>مستلم ${got} من ${state.people.length} تقارير في ${monthLabel(month)}.</strong>
    التقارير بتوصل هنا لما كل واحد يبعتها بنفسه من موبايله (واتساب أو ملف)، وبعدها انت بتضيفها بـ«إضافة تقرير».
    مفيش مزامنة أوتوماتيك بين الأجهزة.`;
  const box = $('#adminReports'); box.innerHTML='';
  const reps = state.monthly.filter(m=>m.month===month);
  if(!reps.length){ box.append(el('div','empty','مفيش تقارير مستلمة الشهر ده لسه.')); }
  reps.forEach(m=>{
    const c = el('div','card');
    const head = el('div','row');
    head.append(el('strong',null,m.person), el('span','pill ok',monthLabel(m.month)));
    c.append(head, el('p','preview', m.body.slice(0,200) + '…'));
    const b = el('button','ghost','افتح التقرير');
    b.onclick = ()=>openModal(`<h2>${m.person} — ${monthLabel(m.month)}</h2><pre class="doc">${m.body.replace(/</g,'&lt;')}</pre>`);
    c.append(b);
    box.append(c);
  });
}

function openAddReport(){
  const opts = state.people.map(p=>`<option value="${p.id}">${p.name}</option>`).join('');
  openModal(`<h2>إضافة تقرير وصل من الفريق</h2>
    <p class="muted">الصق نص التقرير اللي وصلك على واتساب، أو ارفع الملف اللي بعتهولك.</p>
    <div class="row"><select id="arP">${opts}</select><input id="arM" type="month" value="${monthKey()}" /></div>
    <div class="row"><textarea id="arBody" class="docedit" placeholder="الصق نص التقرير هنا…"></textarea></div>
    <div class="row"><input id="arFile" type="file" accept=".txt,.md,.csv,.pdf,.docx" /><button class="ghost" id="arRead">اقرا الملف</button><span id="arStatus" class="muted"></span></div>
    <div class="row"><button class="primary" id="arSave">أضف للتقرير</button><button class="ghost" onclick="closeModal()">إلغاء</button></div>`);
  $('#arRead').onclick = async ()=>{
    const f = $('#arFile').files[0];
    if(!f){ alert('اختار ملف الأول.'); return; }
    $('#arStatus').textContent = 'بيقرا…';
    try{ $('#arBody').value = await readAnyFile(f); $('#arStatus').textContent = 'اتقري ✓'; }
    catch(e){ $('#arStatus').textContent = ''; alert(e.message); }
  };
  $('#arSave').onclick = ()=>{
    const pid = $('#arP').value;
    const month = $('#arM').value || monthKey();
    const body = $('#arBody').value.trim();
    if(!body){ alert('النص فاضي — الصق التقرير الأول.'); return; }
    state.monthly = state.monthly.filter(m=>!(m.personId===pid && m.month===month));
    state.monthly.unshift({ id:'m'+Date.now(), personId:pid, person:person(pid).name, month, body, at:Date.now(), received:true });
    save(); closeModal(); renderAdmin(); renderStats();
  };
}

/* ================= setup ================= */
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
  const sv = el('button','primary','حفظ الاسم');
  sv.onclick = ()=>{
    const v = inp.value.trim() || DEFAULT_OFFICE;
    state.officeName = v;
    const ok = save(); applyHeader();
    sv.textContent = ok ? 'اتحفظ ✓' : 'مش اتحفظ ✕';
    setTimeout(()=>{ sv.textContent = 'حفظ الاسم'; }, 1600);
  };
  row.append(sv, inp);
  const row2 = el('div','row');
  row2.style.cssText = 'display:flex;gap:8px;align-items:center;margin-top:10px';
  const cb = document.createElement('input');
  cb.type = 'checkbox'; cb.id = 'badgeToggle'; cb.checked = state.showBadge !== false;
  cb.onchange = ()=>{ state.showBadge = cb.checked; if(!save()) cb.checked = state.showBadge !== false; applyHeader(); };
  const lbl = el('label','muted','إظهار بادج «نسخة تجريبية» في الهيدر');
  lbl.htmlFor = 'badgeToggle';
  row2.append(cb, lbl);
  c.append(row, row2, el('p','muted','الاسم ده هو اللي بيظهر في الهيدر فوق وفي عنوان الصفحة.'));
  box.append(c);
}
function renderMeBox(){
  const box = $('#meBox'); if(!box) return;
  box.innerHTML='';
  const c = el('div','keybox');
  const m = me();
  c.append(el('h3', null, 'إنت مين'));
  const row = el('div','row');
  const sel = document.createElement('select');
  sel.style.cssText = 'flex:1;min-width:0;border:1px solid #e5e7eb;border-radius:10px;padding:9px;font-family:inherit';
  state.people.forEach(p=>{
    const o = document.createElement('option'); o.value=p.id; o.textContent=p.name; o.selected = p.id===state.me;
    sel.append(o);
  });
  sel.onchange = ()=>{ state.me = sel.value; state.active = sel.value; save(); applyHeader(); renderStats(); renderOfficeList(); refreshDeskLabels(); show('office'); };
  const btn = el('button','ghost','بدّل');
  btn.onclick = openPicker;
  row.append(sel, btn);
  c.append(row, el('p','muted', m ? 'اللينك بتاعك: ' + (location.origin + location.pathname).replace(/[^/]*$/,'') + m.id + '/' : 'اختار اسمك عشان يبقى عندك مكتبك ومحادثتك.'));
  const row2 = el('div','row');
  const ph = el('input'); ph.value = state.adminPhone || DEFAULT_ADMIN_PHONE; ph.placeholder = 'رقم واتساب المدير';
  const phb = el('button','ghost','حفظ الرقم');
  phb.onclick = ()=>{ state.adminPhone = ph.value.replace(/[^0-9]/g,'') || DEFAULT_ADMIN_PHONE; const ok=save(); phb.textContent = ok?'اتحفظ ✓':'مش اتحفظ ✕'; setTimeout(()=>{phb.textContent='حفظ الرقم';},1500); };
  row2.append(ph, phb);
  c.append(row2, el('p','muted','ده الرقم اللي بيتبعت عليه تقرير الشهر من زر «إرسال على واتساب».'));
  box.append(c);
}
function renderSetup(){
  renderOfficeBox(); renderMeBox();
  $('#keyInput').value = state.key ? '••••••••••••' : '';
  $('#keyStatus').textContent = state.key ? 'المفتاح محفوظ على الجهاز' : 'مفيش مفتاح لسه';
  const box = $('#setupList'); box.innerHTML='';
  state.people.forEach(p=>{
    const c = el('div','card' + (p.id===state.me?' mine':''));
    const nameIn = el('input'); nameIn.value = p.name||''; nameIn.placeholder='الاسم';
    const roleIn = el('input'); roleIn.value = p.role||''; roleIn.placeholder='الدور';
    const saveBtn = el('button','primary','حفظ');
    saveBtn.onclick = ()=>{
      p.name = nameIn.value.trim() || p.name;
      p.role = roleIn.value.trim();
      const ok = save();
      renderOfficeList(); renderChat(); refreshDeskLabels(); applyHeader();
      saveBtn.textContent = ok ? 'اتحفظ ✓' : 'مش اتحفظ ✕';
      setTimeout(()=>{ saveBtn.textContent = 'حفظ'; }, 1600);
    };
    const row = el('div','row'); row.append(nameIn, roleIn, saveBtn);
    const mats = el('div','chips');
    (p.materials||[]).forEach((m,i)=>{
      const chip = el('button',null, `${m.name} ✕`);
      chip.onclick = ()=>{ p.materials.splice(i,1); if(save()) renderSetup(); };
      mats.append(chip);
    });
    const ta = el('textarea'); ta.placeholder='الصق نص أو تعليمات';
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
      }catch(err){ alert(err.message); }
      finally{ pick.textContent = old; pick.disabled = false; fileIn.value=''; }
    };
    const row2 = el('div','row'); row2.append(ta);
    const row3 = el('div','row'); row3.append(addTxt, pick, fileIn, el('span','muted',`عدد المواد: ${(p.materials||[]).length}`));
    c.append(row, mats, row2, row3, el('p','muted','بيقرا PDF وWord (docx) وExcel (xlsx/xls) والملفات النصية — لحد ٥ ميجا. ⚠️ نص الملف المستخرج بيتبعت لمزود الموديل — متحطش ملفات شركة أو موظفين أو عملاء أو بيانات شخصية.'));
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
$('#helpBtn').onclick = () => openModal(`
  <h2>كيف تستخدم مكتب الشرق</h2>
  <ol>
    <li>كل واحد بيفتح اللينك بتاعه (فيه اسمه في الآخر) ويلاقي مكتبه ومحادثته.</li>
    <li>من «الإعداد» اكتب اسمك ودورك، وضيف موادك (نص أو ملف).</li>
    <li>حط مفتاح التشغيل في «الإعداد» واضغط «حفظ».</li>
    <li>من «المحادثات» اختار مكتب، ارفع ملف لو حابب، واكتب طلبك.</li>
    <li>أي رد ينفع تحفظه كتقرير، وآخر الشهر دوس «تقرير الشهر».</li>
    <li>المدير بيفتح «المدير» ويشوف تقارير الشهر كلها في مكان واحد.</li>
  </ol>
  <p class="muted">البيانات (الأسماء، المواد، المحادثات، المفتاح) متخزنة على جهازك بس — مفيش سيرفر ومفيش حساب. اللي بيتبعت لمزود الموديل هو نص طلبك والملف اللي بترفعه.</p>
  <div class="row"><button class="primary" onclick="closeModal()">تمام</button></div>
`);
$('#settingsBtn').onclick = ()=> show('setup');

/* ================= 3D office ================= */
let renderer, scene, camera, raycaster, pointer, desks=[], room=null;
const ROOM_W = 19, ROOM_D = 15.5;

function initScene(){
  const canvas = $('#scene');
  renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:true });
  renderer.setPixelRatio(Math.min(devicePixelRatio||1, 2));
  if('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene();

  room = new THREE.Group();
  scene.add(room);

  const floor = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W,.5,ROOM_D), new THREE.MeshLambertMaterial({ color:'#f3f6fa' }));
  floor.position.y = -.25; room.add(floor);

  const rug = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W*.5, ROOM_D*.52), new THREE.MeshLambertMaterial({ color:'#e4edf6' }));
  rug.rotation.x = -Math.PI/2; rug.position.set(0.5,.02,1.4); room.add(rug);

  const wallMat = new THREE.MeshLambertMaterial({ color:'#e9eff6' });
  const wallA = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W, 3.8, .35), wallMat); wallA.position.set(0, 1.9, -ROOM_D/2); room.add(wallA);
  const wallB = new THREE.Mesh(new THREE.BoxGeometry(.35, 3.8, ROOM_D), wallMat); wallB.position.set(-ROOM_W/2, 1.9, 0); room.add(wallB);

  const boardMat = new THREE.MeshLambertMaterial({ color:'#ffffff' });
  const board = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, .08), boardMat);
  board.position.set(2.4, 2.1, -ROOM_D/2 + .22); room.add(board);
  const boardEdge = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.4, .04), new THREE.MeshLambertMaterial({ color:'#cbd5e1' }));
  boardEdge.position.set(2.4, 2.1, -ROOM_D/2 + .18); room.add(boardEdge);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xe8eef6, 1.3));
  const dir = new THREE.DirectionalLight(0xffffff, .5); dir.position.set(10, 18, 12); scene.add(dir);
  scene.add(new THREE.AmbientLight(0xffffff, .28));

  desks = [];
  const cols = 4, gapX = 4.1, gapZ = 3.5;
  const rows = Math.ceil(state.people.length / cols);
  state.people.forEach((p, i)=>{
    const cx = i % cols, rz = Math.floor(i / cols);
    const inRow = Math.min(cols, state.people.length - rz*cols);
    const rowW = (inRow-1)*gapX;
    const g = new THREE.Group();
    g.position.set(-rowW/2 + cx*gapX, 0, -((rows-1)*gapZ)/2 + rz*gapZ);

    const shadow = new THREE.Mesh(new THREE.CircleGeometry(.95, 24), new THREE.MeshBasicMaterial({ color:0x0f172a, transparent:true, opacity:.07 }));
    shadow.rotation.x = -Math.PI/2; shadow.position.y = .03; g.add(shadow);

    const desk = new THREE.Mesh(new THREE.BoxGeometry(2.5,.16,1.5), new THREE.MeshLambertMaterial({ color:'#d9a066' }));
    desk.position.y = .95; g.add(desk);
    const legMat = new THREE.MeshLambertMaterial({ color:'#a9763f' });
    [[-1.05,-.6],[1.05,-.6],[-1.05,.6],[1.05,.6]].forEach(([x,z])=>{
      const leg = new THREE.Mesh(new THREE.BoxGeometry(.13,.95,.13), legMat); leg.position.set(x,.47,z); g.add(leg);
    });
    const screen = new THREE.Mesh(new THREE.BoxGeometry(.85,.52,.06), new THREE.MeshLambertMaterial({ color:'#1f2937' }));
    screen.position.set(0,1.36,-.42); g.add(screen);
    const stand = new THREE.Mesh(new THREE.BoxGeometry(.1,.18,.1), new THREE.MeshLambertMaterial({ color:'#374151' }));
    stand.position.set(0,1.11,-.42); g.add(stand);

    const chair = new THREE.Mesh(new THREE.BoxGeometry(.7,.12,.7), new THREE.MeshLambertMaterial({ color:'#94a3b8' }));
    chair.position.set(0,.5,.95); g.add(chair);
    const back = new THREE.Mesh(new THREE.BoxGeometry(.7,.6,.1), new THREE.MeshLambertMaterial({ color:'#94a3b8' }));
    back.position.set(0,.78,1.28); g.add(back);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(.27,.31,.9,14), new THREE.MeshLambertMaterial({ color: p.color }));
    body.position.set(0,.62,.95); g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(.23,16,16), new THREE.MeshLambertMaterial({ color:'#f2d3b3' }));
    head.position.set(0,1.24,.95); g.add(head);

    const plate = makeLabel(p.name || 'من غير اسم', p.id === state.me ? 'مكتبك' : (p.role || ''));
    plate.position.set(0, 2.05, .5); g.add(plate);

    if(p.id === state.me){
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.45, 40), new THREE.MeshBasicMaterial({ color:0x0f766e, transparent:true, opacity:.55, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI/2; ring.position.y = .04; g.add(ring);
    }

    g.userData = { id:p.id, phase: Math.random()*Math.PI*2, label: plate, head };
    room.add(g);
    desks.push(g);
  });

  [[-8.6,6.4],[8.6,-6.2],[-8.6,-6.4],[8.6,6.2]].forEach(([x,z])=>{
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(.34,.26,.5,14), new THREE.MeshLambertMaterial({ color:'#b07d5f' }));
    pot.position.set(x,.25,z); room.add(pot);
    const leaves = new THREE.Mesh(new THREE.SphereGeometry(.62,14,14), new THREE.MeshLambertMaterial({ color:'#3f9d6b' }));
    leaves.position.set(x,1.05,z); room.add(leaves);
  });

  raycaster = new THREE.Raycaster();
  pointer = new THREE.Vector2();
  canvas.addEventListener('pointerdown', onPick);
  resizeScene();
  animate();
}

function makeLabel(name, sub){
  const pad = 26, nameSize = 34, subSize = 20;
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  const fName = `700 ${nameSize}px Cairo, sans-serif`;
  const fSub = `400 ${subSize}px Cairo, sans-serif`;
  ctx.font = fName;
  const wName = ctx.measureText(name).width;
  ctx.font = fSub;
  const wSub = sub ? ctx.measureText(sub).width : 0;
  const w = Math.ceil(Math.max(wName, wSub)) + pad*2;
  const h = sub ? 86 : 56;
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(255,255,255,0.97)';
  roundRect(g, 0, 0, w, h, 18); g.fill();
  g.strokeStyle = '#dbe3ec'; g.lineWidth = 2; roundRect(g, 1, 1, w-2, h-2, 18); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = fName; g.fillStyle = '#0f172a';
  g.fillText(name, w/2, sub ? h/2 - 12 : h/2 + 1);
  if(sub){ g.font = fSub; g.fillStyle = '#64748b'; g.fillText(sub, w/2, h/2 + 20); }
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  const scale = 0.0105;
  sprite.scale.set(w*scale, h*scale, 1);
  return sprite;
}
function roundRect(ctx,x,y,w,h,r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }

function refreshDeskLabels(){
  if(!desks || !desks.length) return;
  desks.forEach(g=>{
    const old = g.userData && g.userData.label;
    if(!old) return;
    const p = state.people.find(x=>x.id===g.userData.id);
    if(!p) return;
    const next = makeLabel(p.name || 'من غير اسم', p.id === state.me ? 'مكتبك' : (p.role || ''));
    next.position.copy(old.position);
    g.remove(old);
    if(old.material){ if(old.material.map) old.material.map.dispose(); old.material.dispose(); }
    g.add(next);
    g.userData.label = next;
  });
  if(renderer && scene && camera) renderer.render(scene, camera);
}

function onPick(ev){
  const canvas = $('#scene');
  const r = canvas.getBoundingClientRect();
  pointer.x = ((ev.clientX - r.left)/r.width)*2 - 1;
  pointer.y = -((ev.clientY - r.top)/r.height)*2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(desks, true);
  if(hits.length){
    let o = hits[0].object;
    while(o && !(o.userData && o.userData.id)) o = o.parent;
    if(o && o.userData && o.userData.id){ state.active = o.userData.id; save(); show('chat'); renderChat(); }
  }
}

function resizeScene(){
  if(!renderer) return;
  const wrap = $('#sceneWrap');
  const w = Math.max(1, wrap.clientWidth), h = Math.max(1, wrap.clientHeight);
  renderer.setSize(w, h, false);
  const aspect = w / h;
  const portrait = aspect < 0.95;

  /* في الموبايل بنلف الأوضة ٩٠° عشان تملا الشاشة الطويلة */
  if(room) room.rotation.y = portrait ? -Math.PI/2 : 0;
  room.updateMatrixWorld(true);

  if(!camera) camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
  camera.up.set(0, 1, 0);
  const dir = portrait ? new THREE.Vector3(0.32, 1.0, -0.42).normalize() : new THREE.Vector3(0.55, 0.72, 0.62).normalize();
  camera.position.copy(dir.multiplyScalar(80));
  camera.lookAt(0, portrait ? 0.4 : 0.9, 0);
  camera.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(room);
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
  let viewW = (maxU - minU), viewH = (maxV - minV);
  const fill = portrait ? 1.14 : 0.96;
  if (viewW / aspect > viewH) viewH = viewW / aspect; else viewW = viewH * aspect;
  viewW /= fill; viewH /= fill;
  camera.left = cU - viewW / 2; camera.right = cU + viewW / 2;
  camera.bottom = cV - viewH / 2; camera.top = cV + viewH / 2;
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
}
window.addEventListener('resize', ()=>resizeScene());

function animate(){
  requestAnimationFrame(animate);
  if(!renderer) return;
  const t = performance.now()/1000;
  desks.forEach(g=>{
    const s = Math.sin(t*1.2 + g.userData.phase) * 0.02;
    const head = g.userData.head;
    if(head) head.position.y = 1.24 + s*0.5;
  });
  renderer.render(scene, camera);
}

/* ================= boot ================= */
function boot(){
  applyHeader();
  renderStats();
  renderOfficeList();
  try{
    initScene();
    show('office');
  }catch(e){
    console.warn('3D unavailable', e);
    $('#officeList').classList.remove('hidden');
    $('#sceneWrap').classList.add('hidden');
  }
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(()=>refreshDeskLabels()).catch(()=>{});
  if(ADMIN_PATH){ state.me = ADMIN_ID; state.active = ADMIN_ID; save(); }
  if(!state.me){ openPicker(); }
  if(state.me && !state.active) state.active = state.me;
  if(urlMe && state.me === urlMe){ save(); }
  if(ADMIN_PATH && isAdmin()) show('admin');
}
boot();
