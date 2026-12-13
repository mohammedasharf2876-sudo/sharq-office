let THREE = null;  /* بيتحمّل مع أول رسم للمكتب — لو مش موجود التطبيق بيفضل شغال بالكروت */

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
const DEFAULT_PASS = '1234';

/* ================= storage ================= */
function defaultState(){
  return {
    officeName: DEFAULT_OFFICE,
    me: null,
    people: ROSTER.map(p=>({...p, pass: DEFAULT_PASS, materials:[], chat:[]})),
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
      pass: typeof s.pass === 'string' && s.pass ? s.pass : DEFAULT_PASS,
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
if(urlMe && state.people.some(p=>p.id===urlMe)){
  /* لينك المدير مش بيدخّل حد لوحده — بيسأله كلمة السر زي أي حد */
  if(urlMe === ADMIN_ID){ state.me = null; }
  else state.me = urlMe;
}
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
const localDateStr = (d=new Date()) => {
  const y = d.getFullYear(), m = String(d.getMonth()+1).padStart(2,'0'), day = String(d.getDate()).padStart(2,'0');
  return y + '-' + m + '-' + day;
};
const monthKey = (d=new Date()) => localDateStr(d).slice(0,7);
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
  currentView = view;
  views.forEach(v=>$('#view-'+v).classList.toggle('hidden', v!==view));
  document.querySelectorAll('.tabbar button').forEach(b=>b.classList.toggle('active', b.dataset.view===view));
  if(view==='office'){ requestAnimationFrame(()=>resizeScene()); }
  if(view==='chat') renderChat();
  if(view==='reports') renderReports();
  if(view==='admin') renderAdmin();
  if(view==='setup') renderSetup();
  try{ updateGuideButton(); }catch(e){}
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
function openLogin(preselect){
  const opts = state.people.map(p=>`<option value="${p.id}"${p.id===preselect?' selected':''}>${p.name}</option>`).join('');
  openModal(`<h2>دخول مكتب الشرق</h2>
    <p class="muted">اختار اسمك واكتب كلمة السر. الجهاز هيفضل فاكرك، ومش هيسألك تاني.</p>
    <div class="row"><select id="lgWho" class="grow">${opts}</select></div>
    <div class="row"><input id="lgPass" type="password" inputmode="numeric" placeholder="كلمة السر" autocomplete="off" /></div>
    <div id="lgErr" class="lgErr"></div>
    <div class="row"><button class="primary" id="lgGo">دخول</button></div>
    <p class="lgNote">ده باب بالاسم وكلمة السر بيحدد مين انت على الجهاز ده، مش تسجيل دخول آمن — مفيش سيرفر ومفيش تشفير.</p>`);
  const go = ()=>{
    const id = $('#lgWho').value;
    const pass = $('#lgPass').value.trim();
    const p = state.people.find(x=>x.id===id);
    if(!p) return;
    if((p.pass || DEFAULT_PASS) !== pass){ $('#lgErr').textContent = 'كلمة السر مش مظبوطة.'; return; }
    state.me = id; state.active = id; save();
    closeModal(); applyHeader(); renderStats(); renderOfficeList(); refreshDeskLabels();
    if(id === ADMIN_ID && ADMIN_PATH) show('admin'); else show('office');
  };
  $('#lgGo').onclick = go;
  $('#lgPass').addEventListener('keydown', e=>{ if(e.key==='Enter') go(); });
  setTimeout(()=>{ const i=$('#lgPass'); if(i) i.focus(); }, 120);
}
function logout(){
  state.me = null; save(); applyHeader(); renderStats();
  openLogin(null);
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
  const n = Number(bytes) || 0;
  if(n >= 1024*1024) return (Math.round(n/1024/1024*10)/10)+' م.ب';
  if(n >= 1024) return Math.round(n/1024)+' ك.ب';
  return Math.max(1, n) + ' بايت';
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
    date:localDateStr(), body:text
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
  const parts = month.split('-').map(Number);
  const start = new Date(parts[0], parts[1]-1, 1).getTime();
  const end = new Date(parts[0], parts[1], 1).getTime();
  const inMonth = m => { const t = Number(m && m.t) || 0; return t >= start && t < end; };
  let msgs = (p.chat||[]).filter(inMonth);
  const older = (p.chat||[]).length - msgs.length;
  const reps = state.reports.filter(r=>r.personId===personId && String(r.date||'').startsWith(month));
  const lines = [];
  lines.push('تقرير شهر ' + monthLabel(month));
  lines.push('الاسم: ' + p.name + ' — ' + (p.role||''));
  lines.push('عدد الرسايل في المحادثة: ' + msgs.length + (older>0 ? ' (+' + older + ' رسالة محفوظة من شهور فاتت مش داخلة في الشهر ده)' : ''));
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
  if(!id){ openLogin(null); return; }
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
    state.reports.unshift({ id:'r'+Date.now(), title:$('#rt').value||'تقرير', person:person(pid).name, personId:pid, status:$('#rs').value, date:localDateStr(), body:$('#rb').value });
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
  const btn = el('button','ghost','تغيير المستخدم');
  btn.onclick = logout;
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
    let passRow = null;
    if(isAdmin()){
      passRow = el('div','row');
      const passIn = el('input'); passIn.value = p.pass || DEFAULT_PASS; passIn.placeholder = 'كلمة السر';
      passIn.style.maxWidth = '140px';
      const passBtn = el('button','ghost','حفظ كلمة السر');
      passBtn.onclick = ()=>{ p.pass = passIn.value.trim() || DEFAULT_PASS; const ok = save(); passBtn.textContent = ok ? 'اتحفظ ✓' : 'مش اتحفظ ✕'; setTimeout(()=>{ passBtn.textContent='حفظ كلمة السر'; }, 1500); };
      passRow.append(passIn, passBtn);
    }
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
    if(passRow) c.append(passRow);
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
  <h3 style="margin:12px 0 4px;font-size:14px">الشرح بالصوت</h3>
  <div class="chips" id="guideList">${Object.keys(GUIDE_SEGS).map(k=>`<button data-k="${k}">${CLIP_TITLE[k]}</button>`).join('')}</div>
  <div class="row"><button class="primary" onclick="closeModal()">تمام</button></div>
`);
$('#settingsBtn').onclick = ()=> show('setup');
document.addEventListener('click', e=>{
  const t = e.target.closest && e.target.closest('#guideList button');
  if(t) playGuide(t.dataset.k);
});

/* ---------------- 3D office ---------------- */
let renderer, scene, camera, raycaster, pointer, desks=[], contentRadius=12;
function initScene(){
  const canvas = $('#scene');
  renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:true });
  renderer.setPixelRatio(Math.min(devicePixelRatio||1, 1.75));
  scene = new THREE.Scene();
  scene.background = null;

  const roomW = 16, roomD = 11;
  const floor = new THREE.Mesh(new THREE.BoxGeometry(roomW, .4, roomD), new THREE.MeshLambertMaterial({ color:'#1f2937' }));
  floor.position.y = -.2; scene.add(floor);

  const rug = new THREE.Mesh(new THREE.PlaneGeometry(roomW*.62, roomD*.66), new THREE.MeshLambertMaterial({ color:'#1e3a8a' }));
  rug.rotation.x = -Math.PI/2; rug.position.set(0, .02, .6); scene.add(rug);

  const wallMat = new THREE.MeshLambertMaterial({ color:'#111827' });
  const wallA = new THREE.Mesh(new THREE.BoxGeometry(roomW, 3.2, .3), wallMat); wallA.position.set(0, 1.6, -roomD/2); scene.add(wallA);
  const wallB = new THREE.Mesh(new THREE.BoxGeometry(.3, 3.2, roomD), wallMat); wallB.position.set(-roomW/2, 1.6, 0); scene.add(wallB);

  const light = new THREE.HemisphereLight(0xffffff, 0x1f2937, 0.95); scene.add(light);
  const dir = new THREE.DirectionalLight(0xffffff, .7); dir.position.set(8, 14, 6); scene.add(dir);
  scene.add(new THREE.AmbientLight(0xffffff, .35));

  desks = [];
  const cols = 5, gapX = 2.5, gapZ = 3.3;
  const rows = Math.ceil(state.people.length / cols);
  const startZ = -((rows-1)*gapZ)/2;
  state.people.forEach((p, i)=>{
    const cx = i % cols, rz = Math.floor(i / cols);
    const inRow = Math.min(cols, state.people.length - rz*cols);
    const g = new THREE.Group();
    g.position.set(-((inRow-1)*gapX)/2 + cx*gapX, 0, startZ + rz*gapZ);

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

  // plants
  [[6.9,-4.4],[6.9,4.6],[-7.0,-4.6]].forEach(([x,z])=>{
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
    const head = g.children[3];
    if(head) head.position.y = 1.08 + s*0.25;
  });
  renderer.render(scene, camera);
}


function refreshDeskLabels(){
  if(!desks || !desks.length) return;
  desks.forEach(g=>{
    const oldLabel = g.userData && g.userData.label;
    if(!oldLabel) return;
    const p = state.people.find(x=>x.id===g.userData.id);
    if(!p) return;
    const next = makeLabel(p.name || 'من غير اسم');
    next.position.copy(oldLabel.position);
    g.remove(oldLabel);
    if(oldLabel.material){ if(oldLabel.material.map) oldLabel.material.map.dispose(); oldLabel.material.dispose(); }
    g.add(next);
    g.userData.label = next;
  });
  if(renderer && scene && camera) renderer.render(scene, camera);
}
/* ================= voice guide ================= */
const GUIDE_FILE = new URL('6-guide.mp3', import.meta.url).href;
const GUIDE_SEGS = {
  s1:[0,7.73], s2:[7.73,17.98], s3:[17.98,26.43], s4:[26.43,33.52], s5:[33.52,42.21],
  s6:[42.21,49.06], s7:[49.06,56.91], s8:[56.91,65.80], s9:[65.80,73.73]
};
const VIEW_CLIP = { login:'s3', office:'s4', chat:'s5', reports:'s6', admin:'s7' };
const CLIP_TITLE = { s1:'مقدمة', s2:'المشكلة', s3:'اللينك الواحد والدخول', s4:'المكتب', s5:'المحادثة والملفات', s6:'حفظ التقرير', s7:'لوحة المدير', s8:'البيانات ومفيش سيرفر', s9:'الطلب' };
let guideAudio = null, guideTimer = null, guideKey = null, currentView = 'office';

function guideButton(){
  let b = document.getElementById('guideBtn');
  if(b) return b;
  b = el('button','guidebtn','🔊 اسمع الشرح');
  b.id = 'guideBtn';
  b.onclick = ()=>{ if(guideKey) stopGuide(); else playGuide(VIEW_CLIP[currentView] || 's4'); };
  document.body.append(b);
  return b;
}
function stopGuide(){
  if(guideAudio){ try{ guideAudio.pause(); guideAudio.currentTime = 0; }catch(e){} }
  if(guideTimer){ clearInterval(guideTimer); guideTimer = null; }
  guideKey = null;
  const b = guideButton(); b.textContent = '🔊 اسمع الشرح'; b.classList.remove('on');
}
function playGuide(key){
  const seg = GUIDE_SEGS[key]; if(!seg) return;
  if(guideTimer){ clearInterval(guideTimer); guideTimer = null; }
  if(!guideAudio) guideAudio = new Audio(GUIDE_FILE);
  guideAudio.pause();
  guideAudio.currentTime = seg[0];
  guideKey = key;
  const b = guideButton(); b.textContent = '⏹ إيقاف الشرح'; b.classList.add('on');
  const p = guideAudio.play();
  if(p && p.catch) p.catch(()=>{ stopGuide(); });
  guideTimer = setInterval(()=>{
    if(!guideAudio) return;
    if(guideAudio.currentTime >= seg[1] || guideAudio.paused){ stopGuide(); }
  }, 250);
}
function updateGuideButton(){
  const b = guideButton();
  if(guideKey && VIEW_CLIP[currentView] !== guideKey) stopGuide();
}

/* ================= boot ================= */
/* three من نسخة جوه المستودع، ولو مش موجودة من الـCDN، ولو الاتنين فشلوا التطبيق بيكمل بالكروت */
async function loadThree(){
  const sources = ['./three.module.min.js', 'three',
    'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js',
    'https://unpkg.com/three@0.160.0/build/three.module.min.js'];
  for(const src of sources){
    try{ return await import(src); }catch(e){}
  }
  throw new Error('three unavailable');
}
async function boot(){
  applyHeader();
  renderStats();
  renderOfficeList();
  try{
    THREE = await loadThree();
    initScene();
    animate();
    show('office');
  }catch(e){
    console.warn('3D unavailable', e);
    $('#officeList').classList.remove('hidden');
    $('#sceneWrap').classList.add('hidden');
  }
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(()=>refreshDeskLabels()).catch(()=>{});
  if(!state.me){ openLogin(urlMe || (ADMIN_PATH ? ADMIN_ID : null)); }
  if(state.me && !state.active) state.active = state.me;
  if(urlMe && state.me === urlMe){ save(); }
  if(ADMIN_PATH && isAdmin()) show('admin');
}
boot().catch(e=>console.warn('boot failed', e));
