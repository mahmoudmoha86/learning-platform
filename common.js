const sb = supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PCOLS = 'id,full_name,role,bio,avatar_url,created_at,title,suspended,permissions,approved';
const TCOLS = 'id,full_name,role,bio,avatar_url,created_at,title';
const arErr = m => { m = String(m || ''); const t = [[/row-level security|permission denied|42501/i, 'ليس لديك صلاحية لهذه العملية'], [/Invalid login credentials/i, 'البريد الإلكتروني أو كلمة المرور غير صحيحة'], [/banned|suspended/i, 'هذا الحساب موقوف، تواصل مع الإدارة'], [/already registered|already been registered/i, 'هذا البريد مسجّل بالفعل'], [/duplicate key/i, 'هذا العنصر موجود بالفعل'], [/Failed to fetch|NetworkError/i, 'تعذّر الاتصال بالخادم، تحقق من الإنترنت'], [/violates foreign key/i, 'لا يمكن تنفيذ العملية لوجود بيانات مرتبطة'], [/Password should be at least/i, 'كلمة المرور قصيرة (6 أحرف على الأقل)'], [/rate limit/i, 'محاولات كثيرة، حاول بعد قليل']]; for (const [r, a] of t) if (r.test(m)) return a; return m; };
const toast = m => { m = arErr(m); const d = document.createElement('div'); d.className = 'toast'; d.textContent = m; document.body.append(d); setTimeout(() => d.remove(), 2400); };
const roleAr = { student: 'طالب', teacher: 'مدرس', admin: 'أدمن', supervisor: 'مشرف' };
const TK_ST = { open: 'مفتوحة', answered: 'تم الرد', closed: 'مغلقة' };
const TK_PR = { low: 'منخفضة', normal: 'عادية', high: 'عاجلة' };
const stAr = { draft: 'مسودة', pending: 'بانتظار الموافقة', published: 'منشور' };
const fmtDate = d => new Date(d).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
const ytId = u => { const m = String(u || '').trim().match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#\s]*&)?v=|embed\/|shorts\/|live\/|v\/)|[?&]v=)([\w-]{11})/); return m ? m[1] : null; };
const emb = u => { u = String(u || '').trim(); if (!u) return ''; const id = ytId(u); if (id) return 'https://www.youtube.com/embed/' + id + '?rel=0'; const v = u.match(/vimeo\.com\/(?:video\/)?(\d+)/); return v ? 'https://player.vimeo.com/video/' + v[1] : u; };
const vidHtml = u => { u = String(u || '').trim(); if (!u) return ''; const wm = (typeof me !== 'undefined' && me) ? `<span class="wm" aria-hidden="true">${esc(me.full_name || me.email || '')}</span>` : ''; const fsb = '<button type="button" class="vfs" title="ملء الشاشة" aria-label="ملء الشاشة">⛶</button>';
  if (/^private:/.test(u)) return `<div class="vp">${`<video class="vid" data-priv="${esc(u.slice(8))}" controls controlsList="nodownload nofullscreen noremoteplayback" disablePictureInPicture playsinline></video>`}${wm}${fsb}</div>`;
  if (/\.(mp4|webm|ogg)(\?|$)/i.test(u)) return `<div class="vp"><video class="vid" src="${esc(u)}" controls controlsList="nodownload nofullscreen noremoteplayback" disablePictureInPicture playsinline></video>${wm}${fsb}</div>`;
  const id = ytId(u); const src = id ? emb(u) + '&modestbranding=1&iv_load_policy=3&playsinline=1&fs=0&disablekb=0&cc_load_policy=0&enablejsapi=1&origin=' + encodeURIComponent(location.origin) : emb(u);
  return `<div class="vp vidle"><iframe class="vid" src="${esc(src)}" title="video" allow="accelerometer; autoplay; encrypted-media; gyroscope" referrerpolicy="strict-origin-when-cross-origin" onload="ytL(this)"></iframe>${id ? '<div class="vtop"></div>' : ''}${wm}${fsb}</div>`; };
function ytL(f) { [0, 800, 2000, 4000].forEach(t => setTimeout(() => { try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1 }), '*'); } catch (e) { } }, t)); try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1 }), '*'); } catch (e) { } }
window.addEventListener('message', e => { if (!/youtube(-nocookie)?\.com$/.test(String(e.origin).replace(/^https?:\/\//, ''))) return; let d = e.data; try { if (typeof d === 'string') d = JSON.parse(d); } catch (x) { return; } if (!d) return; let st = null; if (d.event === 'onStateChange') st = d.info; else if (d.event === 'infoDelivery' && d.info && typeof d.info.playerState === 'number') st = d.info.playerState; if (st === null) return; document.querySelectorAll('.vp iframe').forEach(f => { if (f.contentWindow === e.source) f.parentNode.classList.toggle('vidle', st === -1 || st === 0 || st === 5 || st === 2); }); });
function vpScan() { document.querySelectorAll('img[data-priv-img]:not([data-ok]),a[data-priv-a]:not([data-ok])').forEach(e => { e.dataset.ok = 1; const p = e.dataset.privImg || e.dataset.privA; sb.storage.from('lvideos').createSignedUrl(p, 7200).then(r => { if (r.data && r.data.signedUrl) { if (e.tagName === 'IMG') e.src = r.data.signedUrl; else e.href = r.data.signedUrl; } }); }); document.querySelectorAll('video[data-priv]:not([data-ok])').forEach(v => { v.dataset.ok = 1; sb.storage.from('lvideos').createSignedUrl(v.dataset.priv, 7200).then(r => { if (r.data && r.data.signedUrl) v.src = r.data.signedUrl; else v.insertAdjacentHTML('afterend', '<p class="muted">تعذر تحميل الفيديو</p>'); }); }); }
document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('.vp')) e.preventDefault(); });
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.vfs'); if (!b) return; const w = b.closest('.vp'); if (document.fullscreenElement) document.exitFullscreen(); else (w.requestFullscreen || w.webkitRequestFullscreen || (() => { })).call(w); });
(() => { const go = () => { const a = document.getElementById('app'); if (a) new MutationObserver(vpScan).observe(a, { childList: true, subtree: true }); }; document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', go) : go(); })();
let S = {}; // site settings
const SCACHE = 'site_cache_v1';
function cacheRead() { try { const o = JSON.parse(localStorage.getItem(SCACHE) || 'null'); return o && o.site ? o : null; } catch (e) { return null; } }
function cacheWrite(site, landing) { try { localStorage.setItem(SCACHE, JSON.stringify({ site: site, landing: landing })); } catch (e) { } }
function applySite(site, land) {
  S = site || {};
  S.contact = S.contact || {}; S.social = S.social || {}; S.tracks = S.tracks || []; S.features = S.features || [];
  const r = document.documentElement.style;
  if (S.primary) { r.setProperty('--p', S.primary); r.setProperty('--p2', shade(S.primary, -35)); }
  if (S.accent) r.setProperty('--a', S.accent);
  if (S.name) document.title = S.name;
  LND = land || null;
  applyDesign(LND && LND.design);
}
function applyCachedSettings() { const c = cacheRead(); if (!c) return false; applySite(c.site, c.landing); return true; }
async function loadSettings() {
  let rowSite = null, rowLand = null, failed = false;
  try {
    const { data, error } = await sb.from('site_settings').select('key,value').in('key', ['site', 'landing']);
    if (error) failed = true;
    (data || []).forEach(r => { if (r.key === 'site') rowSite = r.value; else if (r.key === 'landing') rowLand = r.value; });
  } catch (e) { failed = true; }
  if (failed) { if (!S.name) applyCachedSettings(); return false; }
  const c = cacheRead();
  const changed = !c || JSON.stringify(c.site) !== JSON.stringify(rowSite) || JSON.stringify(c.landing) !== JSON.stringify(rowLand);
  applySite(rowSite, rowLand);
  cacheWrite(rowSite, rowLand);
  return changed;
}
let LND = null;
function applyDesign(d) {
  d = d || {}; const r = document.documentElement.style;
  if (d.primary) { r.setProperty('--p', d.primary); r.setProperty('--p2', shade(d.primary, -35)); }
  if (d.accent) r.setProperty('--a', d.accent);
  if (d.bg) r.setProperty('--bg', d.bg);
  if (d.font) document.body.style.fontFamily = d.font + ',Cairo,sans-serif';
}
function applySeo(o) {
  o = o || {}; if (o.title) document.title = o.title;
  const m = (attr, name, val) => { if (!val) return; let e = document.head.querySelector(`meta[${attr}="${name}"]`); if (!e) { e = document.createElement('meta'); e.setAttribute(attr, name); document.head.appendChild(e); } e.setAttribute('content', val); };
  m('name', 'description', o.description); m('name', 'keywords', o.keywords); m('property', 'og:title', o.title); m('property', 'og:description', o.description); m('property', 'og:image', o.image); m('name', 'twitter:card', o.image ? 'summary_large_image' : '');
}
function shade(hex, pct) {
  const n = parseInt((hex || '#1b5fd1').slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = v => Math.max(0, Math.min(255, Math.round(v + (v * pct) / 100)));
  return '#' + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1);
}
async function uploadImage(file, folder = 'misc') {
  if (!file) return null;
  if (file.size > 5 * 1024 * 1024) { toast('الصورة أكبر من 5 ميجا'); return null; }
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext || 'jpg'}`;
  const { error } = await sb.storage.from('media').upload(path, file, { cacheControl: '3600', contentType: file.type });
  if (error) { toast('فشل رفع الصورة: ' + error.message); return null; }
  return sb.storage.from('media').getPublicUrl(path).data.publicUrl;
}
async function uploadFile(file, folder = 'files', max = 50) {
  if (!file) return null;
  if (file.size > max * 1024 * 1024) { toast('الملف أكبر من ' + max + ' ميجا'); return null; }
  const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext || 'bin'}`;
  const { error } = await sb.storage.from('media').upload(path, file, { cacheControl: '3600', contentType: file.type || 'application/octet-stream' });
  if (error) { toast('فشل الرفع: ' + error.message); return null; }
  return sb.storage.from('media').getPublicUrl(path).data.publicUrl;
}
function rmStored(u) { u = String(u || ''); let b = '', p = ''; if (/^private:/.test(u)) { b = 'lvideos'; p = u.slice(8); } else { const m = u.match(/\/object\/public\/media\/(.+?)(\?|$)/); if (m) { b = 'media'; p = decodeURIComponent(m[1]); } } return b ? sb.storage.from(b).remove([p]).catch(() => { }) : Promise.resolve(); }
const prvImg = (u, st) => /^private:/.test(u || '') ? `<img data-priv-img="${esc(u.slice(8))}" style="${st}">` : `<img src="${esc(u)}" style="${st}">`;
const prvA = (u, cls, inner) => /^private:/.test(u || '') ? `<a class="${cls}" href="#" data-priv-a="${esc(u.slice(8))}" target="_blank" rel="noopener">${inner}</a>` : `<a class="${cls}" href="${esc(u)}" target="_blank" rel="noopener">${inner}</a>`;
async function uploadPriv(file, folder, max, deft) {
  if (!file) return null;
  if (file.size > max * 1024 * 1024) { toast('الملف أكبر من ' + max + ' ميجا'); return null; }
  const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext || 'bin'}`;
  const { error } = await sb.storage.from('lvideos').upload(path, file, { cacheControl: '3600', contentType: file.type || deft });
  if (error) { toast('فشل الرفع: ' + error.message); return null; }
  return 'private:' + path;
}
async function uploadVideo(file, max = 50) {
  if (!file) return null;
  if (file.size > max * 1024 * 1024) { toast('الملف أكبر من ' + max + ' ميجا'); return null; }
  const ext = (file.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `videos/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext || 'mp4'}`;
  const { error } = await sb.storage.from('lvideos').upload(path, file, { cacheControl: '3600', contentType: file.type || 'video/mp4' });
  if (error) { toast('فشل رفع الفيديو: ' + error.message); return null; }
  return 'private:' + path;
}
async function getMe() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return null;
  const { data } = await sb.from('profiles').select(PCOLS).eq('id', session.user.id).single();
  if (data) { data.email = session.user.email; const { data: ph } = await sb.rpc('get_my_phone'); data.phone = ph || ''; }
  return data;
}
