const root = $('#root'); let me = null, cur = 'overview';
const SECTIONS = [['overview', '📊 لوحة التحكم الرئيسية'], ['students', '🎓 إدارة الطلاب'], ['teachers', '👨‍🏫 إدارة المدرسين'], ['courses', '📚 إدارة الكورسات'], ['lectures', '🎬 إدارة المحاضرات'], ['review', '✅ مراجعة المحتوى'], ['exams', '📝 الامتحانات وبنك الأسئلة'], ['homework', '📚 الواجبات'], ['subs', '💳 إدارة الاشتراكات'], ['pay', '🧾 المدفوعات والمعاملات المالية'], ['codes', '🏷️ أكواد الخصم'], ['notifs', '🔔 الإشعارات'], ['landing', '🌐 إدارة صفحة الزائر'], ['msgs', '📞 بيانات التواصل وإرسال الرسائل'], ['tickets', '🎫 تذاكر الدعم'], ['reports', '📈 التقارير'], ['staff', '🛡️ إدارة الموظفين'], ['general', '⚙️ إعدادات المنصة'], ['sep', 'أقسام أخرى'], ['academic', '🏫 المراحل والصفوف والمواد'], ['cats', '🗂️ التصنيفات'], ['enr', '🧾 التسجيلات'], ['reviews', '⭐ التقييمات'], ['partners', '🤝 الشركاء'], ['about', 'ℹ️ عن المنصة والشروط والخصوصية'], ['media', '🖼️ مكتبة الصور']];
const get = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
const set = (o, p, v) => { const ks = p.split('.'); let a = o; ks.slice(0, -1).forEach(k => a = a[k] = a[k] || {}); a[ks.at(-1)] = v; };
async function saveS() { const { error } = await sb.from('site_settings').upsert({ key: 'site', value: S }); toast(error ? 'فشل الحفظ: ' + error.message : 'تم الحفظ ✓'); if (!error) loadSettingsTheme(); }
function loadSettingsTheme() { const r = document.documentElement.style; if (S.primary) { r.setProperty('--p', S.primary); r.setProperty('--p2', shade(S.primary, -35)); } if (S.accent) r.setProperty('--a', S.accent); }

function field(path, label, type = 'text', def) {
  const v = get(S, path) ?? '';
  if (type === 'bool') { const on = v === '' ? !!def : (v !== false && v !== 'false'); return `<label class="row" style="gap:8px;margin:8px 0"><input type="checkbox" data-b="${path}" ${on ? 'checked' : ''} style="width:auto"> <span>${label}</span></label>`; }
  if (type === 'img') return `<div class="fld"><label>${label}</label><div class="imgf">${v ? `<img src="${esc(v)}">` : ''}<input type="file" accept="image/*" data-img="${path}" style="flex:1"><button class="btn o s" data-clr="${path}">إزالة</button></div></div>`;
  if (type === 'area') return `<div class="fld"><label>${label}</label><textarea data-p="${path}" rows="5">${esc(v)}</textarea></div>`;
  if (type === 'color') return `<div class="fld"><label>${label}</label><input type="color" data-p="${path}" value="${esc(v || '#1b5fd1')}" style="height:44px;padding:4px"></div>`;
  return `<div class="fld"><label>${label}</label><input data-p="${path}" value="${esc(v)}"></div>`;
}
function bindSettings(rerender) {
  $$('[data-p]').forEach(i => i.onchange = () => { set(S, i.dataset.p, i.value); saveS(); });
  $$('[data-img]').forEach(i => i.onchange = async () => { const u = await uploadImage(i.files[0], 'site'); if (u) { set(S, i.dataset.img, u); await saveS(); rerender(); } });
  $$('[data-b]').forEach(i => i.onchange = () => { set(S, i.dataset.b, i.checked); saveS(); });
  $$('[data-clr]').forEach(b => b.onclick = async () => { set(S, b.dataset.clr, ''); await saveS(); rerender(); });
}
function settingsPage(title, fields, intro = '') {
  root.querySelector('#pg').innerHTML = `<h1>${title}</h1>${intro}<div class="box">${fields.map(f => field(...f)).join('')}</div><p class="saved">يتم الحفظ تلقائيًا عند التعديل.</p>`;
  bindSettings(() => settingsPage(title, fields, intro));
}
function listEditor(key, title, fields) { // array inside S
  const arr = S[key] = S[key] || [];
  const draw = () => {
    root.querySelector('#pg').innerHTML = `<h1>${title}</h1>${arr.map((it, i) => `<div class="lrow">${fields.map(([k, l]) => `<div><label>${l}</label><input data-i="${i}" data-k="${k}" value="${esc(it[k])}"></div>`).join('')}<button class="btn s r" data-rm="${i}">حذف</button></div>`).join('')}<button class="btn" id="add">+ إضافة</button><p class="saved">يتم الحفظ تلقائيًا.</p>`;
    $$('[data-k]').forEach(i => i.onchange = async () => { arr[+i.dataset.i][i.dataset.k] = i.value; await saveS(); });
    $$('[data-rm]').forEach(b => b.onclick = async () => { arr.splice(+b.dataset.rm, 1); await saveS(); draw(); });
    $('#add').onclick = async () => { arr.push(Object.fromEntries(fields.map(([k]) => [k, '']))); await saveS(); draw(); };
  }; draw();
}
function tableEditor(table, title, fields, order = 'position') { // fields: [key,label,type]
  const draw = async () => {
    const { data } = await sb.from(table).select('*').order(order);
    root.querySelector('#pg').innerHTML = `<h1>${title}</h1>${(data || []).map(r => `<div class="lrow">${fields.map(([k, l, t]) => t === 'img' ? `<div><label>${l}</label>${r[k] ? `<img src="${esc(r[k])}" style="height:40px;display:block">` : ''}<input type="file" accept="image/*" data-up="${r.id}" data-k="${k}"></div>` : t === 'area' ? `<div><label>${l}</label><textarea rows="2" data-id="${r.id}" data-k="${k}">${esc(r[k])}</textarea></div>` : `<div><label>${l}</label><input ${t === 'num' ? 'type="number"' : ''} data-id="${r.id}" data-k="${k}" value="${esc(r[k])}"></div>`).join('')}<button class="btn s r" data-rm="${r.id}">حذف</button></div>`).join('') || '<p class="muted">لا عناصر بعد.</p>'}<button class="btn" id="add">+ إضافة</button><p class="saved">يتم الحفظ تلقائيًا.</p>`;
    $$('[data-id]').forEach(i => i.onchange = async () => { const v = i.type === 'number' ? +i.value : i.value; const { error } = await sb.from(table).update({ [i.dataset.k]: v }).eq('id', i.dataset.id); toast(error ? error.message : 'تم الحفظ ✓'); });
    $$('[data-up]').forEach(i => i.onchange = async () => { const u = await uploadImage(i.files[0], table); if (u) { await sb.from(table).update({ [i.dataset.k]: u }).eq('id', i.dataset.up); draw(); } });
    $$('[data-rm]').forEach(b => b.onclick = async () => { await sb.from(table).delete().eq('id', b.dataset.rm); draw(); });
    $('#add').onclick = async () => { const o = fields.some(f => f[0] === 'position') ? { position: (data || []).length + 1 } : {}; fields.forEach(([k, , t]) => { if (t !== 'img' && k !== 'position') o[k] = k === 'name' || k === 'q' ? 'جديد' : ''; }); const { error } = await sb.from(table).insert(o); if (error) toast(error.message); draw(); };
  }; draw();
}
function chartBars(title, rows, fmt, note) {
  const max = Math.max(1, ...rows.map(r => r.v));
  return `<div class="box"><h3 style="margin-top:0">${title}</h3>${rows.map(r => `<div class="row" style="gap:8px;margin:7px 0"><span class="muted" style="min-width:96px;font-size:.85rem">${esc(r.l)}</span><div style="flex:1;background:#f1f2f4;border-radius:6px;height:14px;overflow:hidden"><i style="display:block;height:100%;width:${Math.max(r.v ? 3 : 0, Math.round(r.v / max * 100))}%;background:var(--p);border-radius:6px"></i></div><b style="min-width:54px;font-size:.85rem">${fmt ? fmt(r.v) : r.v}</b></div>`).join('') || '<p class="muted">لا بيانات بعد.</p>'}${note ? `<p class="muted" style="margin:8px 0 0;font-size:.8rem">${note}</p>` : ''}</div>`;
}
function lastMonths(n) { const out = []; const d = new Date(); for (let i = n - 1; i >= 0; i--) { const x = new Date(d.getFullYear(), d.getMonth() - i, 1); out.push(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`); } return out; }
const mLabel = k => new Date(k + '-01T00:00:00').toLocaleDateString('ar-EG', { month: 'short', year: '2-digit' });
const fmtDT = d => d ? new Date(d).toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' }) : '-';
const PERMS = [['users', 'إدارة الطلاب والمدرسين'], ['courses', 'إدارة الكورسات والمحتوى'], ['exams', 'إدارة الامتحانات'], ['support', 'الدعم الفني والرسائل'], ['website', 'إدارة الموقع'], ['logs', 'سجل النشاطات'], ['finance', 'الحسابات المالية'], ['reports', 'التقارير']];
const PERM_OF = { exams: 'exams', homework: 'exams', academic: 'courses', landing: 'website', overview: null, general: 'website', hero: 'website', tracks: 'website', features: 'website', faqs: 'website', testi: 'website', partners: 'website', about: 'website', contactset: 'website', legal: 'website', media: 'website', review: 'courses', courses: 'courses', cats: 'courses', reviews: 'courses', teachers: 'users', students: 'users', enr: 'users', msgs: 'support', tickets: 'support', reports: 'reports', logs: 'logs', staff: 'ADMIN', lectures: 'courses', roles: 'ADMIN', subs: 'finance', pay: 'finance', codes: 'finance', notifs: 'ADMIN', sep: null };
const can = k => !me ? false : me.role === 'admin' || (me.role === 'supervisor' && (PERM_OF[k] === null || (PERM_OF[k] !== 'ADMIN' && me.permissions && me.permissions[PERM_OF[k]])));
function modal(html, onReady) {
  const o = document.createElement('div'); o.className = 'mdl'; o.innerHTML = `<div class="mdb"><button class="mdx" aria-label="إغلاق">✕</button>${html}</div>`; document.body.append(o);
  const close = () => o.remove(); o.onclick = e => { if (e.target === o) close(); }; o.querySelector('.mdx').onclick = close; onReady && onReady(o, close); return close;
}
async function call(fn, args, okMsg) { const { data, error } = await sb.rpc(fn, args); if (error) { toast(error.message); return { error }; } if (okMsg) toast(okMsg); return { data }; }
function dtable(cfg) {
  const st = { q: '', f: {}, sc: cfg.sort ? cfg.sort[0] : -1, dir: cfg.sort ? cfg.sort[1] : 1 };
  const box = root.querySelector('#pg');
  box.innerHTML = `<div class="row"><h1 style="flex:1">${cfg.title} <span class="muted" id="dc"></span></h1>${cfg.add || ''}</div>
  <div class="row dtb"><input id="dq" placeholder="بحث..." style="max-width:260px">${(cfg.filters || []).map((f, i) => `<select data-f="${i}"><option value="">${f.l}: الكل</option>${f.opts.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>`).join('')}${cfg.extra || ''}</div>
  <div class="tw"><table><thead><tr>${cfg.cols.map((c, i) => `<th data-s="${i}" style="cursor:pointer">${c.l} <i></i></th>`).join('')}${cfg.actions ? '<th></th>' : ''}</tr></thead><tbody id="dbd"></tbody></table></div>`;
  const draw = () => {
    let rows = (cfg.rows || []).filter(r => (!st.q || String(cfg.search(r)).toLowerCase().includes(st.q)) && (cfg.filters || []).every((f, i) => !st.f[i] || f.f(r, st.f[i])));
    if (st.sc >= 0) { const g = cfg.cols[st.sc].s || (() => ''); rows = [...rows].sort((a, b) => { const x = g(a), y = g(b); return (x > y ? 1 : x < y ? -1 : 0) * st.dir; }); }
    box.querySelector('#dc').textContent = `(${rows.length})`;
    box.querySelector('#dbd').innerHTML = rows.map((r, ri) => `<tr>${cfg.cols.map(c => `<td>${c.v(r)}</td>`).join('')}${cfg.actions ? `<td style="min-width:150px"><div class="row" style="gap:4px">${cfg.actions(r).map(([a, l, cl]) => `<button class="btn s ${cl || 'o'}" data-a="${a}" data-i="${ri}">${l}</button>`).join(' ')}</div></td>` : ''}</tr>`).join('') || `<tr><td colspan="${cfg.cols.length + 1}" class="muted" style="text-align:center">لا توجد نتائج</td></tr>`;
    box.querySelectorAll('th[data-s] i').forEach((el, i) => el.textContent = i === st.sc ? (st.dir > 0 ? '▲' : '▼') : '');
    box.querySelectorAll('#dbd [data-a]').forEach(b => b.onclick = () => cfg.onAct(b.dataset.a, rows[+b.dataset.i]));
  };
  box.querySelector('#dq').oninput = e => { st.q = e.target.value.trim().toLowerCase(); draw(); };
  box.querySelectorAll('[data-f]').forEach(s => s.onchange = () => { st.f[s.dataset.f] = s.value; draw(); });
  box.querySelectorAll('th[data-s]').forEach(th => th.onclick = () => { const i = +th.dataset.s; if (st.sc === i) st.dir *= -1; else { st.sc = i; st.dir = 1; } draw(); });
  cfg.onReady && cfg.onReady(box);
  draw();
}
async function accountsPage(kind) {
  const [{ data: ps, error: e1 }, { data: en }, { data: ls }, { data: pr }, { data: cs }, { data: qa }, { data: rv }] = await Promise.all([sb.rpc('admin_profiles'), sb.from('enrollments').select('student_id,course_id'), sb.from('lessons').select('id,course_id').eq('approved', true), sb.from('lesson_progress').select('student_id,lesson_id'), sb.from('courses').select('id,title,teacher_id,status'), sb.from('quiz_attempts').select('student_id,course_id,score,total,created_at'), sb.from('reviews').select('course_id,rating')]);
  if (e1) throw e1;
  const title = Object.fromEntries((cs || []).map(c => [c.id, c.title])), lc = {}; (ls || []).forEach(l => (lc[l.course_id] = lc[l.course_id] || new Set()).add(l.id));
  const roles = kind === 'staff' ? ['admin', 'supervisor'] : [kind];
  const rows = (ps || []).filter(p => roles.includes(p.role)).map(p => {
    if (kind === 'student') {
      const my = (en || []).filter(e => e.student_id === p.id), done = new Set((pr || []).filter(x => x.student_id === p.id).map(x => x.lesson_id));
      const items = my.map(e => { const all = [...(lc[e.course_id] || [])], d = all.filter(x => done.has(x)).length; return { id: e.course_id, t: title[e.course_id], d, n: all.length, pc: all.length ? Math.round(d / all.length * 100) : 0 }; });
      return { ...p, items, nc: items.length, avg: items.length ? Math.round(items.reduce((s, i) => s + i.pc, 0) / items.length) : 0, att: (qa || []).filter(a => a.student_id === p.id) };
    }
    if (kind === 'teacher') {
      const mine = (cs || []).filter(c => c.teacher_id === p.id), ids = new Set(mine.map(c => c.id)), es = (en || []).filter(e => ids.has(e.course_id)), rr = (rv || []).filter(r => ids.has(r.course_id));
      return { ...p, mine, nc: mine.length, ns: new Set(es.map(e => e.student_id)).size, ne: es.length, rating: rr.length ? +(rr.reduce((s, r) => s + r.rating, 0) / rr.length).toFixed(1) : 0, es };
    }
    return p;
  });
  const lbl = { student: 'طالب', teacher: 'مدرس', staff: 'موظف' }[kind];
  const stTag = r => r.suspended ? '<span class="tag" style="background:#fdeaea;color:#b42318">موقوف</span>' : (r.approved === false ? '<span class="tag" style="background:#fff4e5;color:#b54708">⏳ قيد المراجعة</span>' : '<span class="tag" style="background:#e6f6ea;color:#067647">نشط</span>');
  const common = [{ l: 'الاسم', v: r => `<b>${esc(r.full_name)}</b>`, s: r => r.full_name }, { l: 'البريد', v: r => esc(r.email), s: r => r.email }, { l: 'الهاتف', v: r => esc(r.phone || '-'), s: r => r.phone || '' }];
  const cols = kind === 'student' ? [...common, { l: 'الكورسات', v: r => r.nc, s: r => r.nc }, { l: 'متوسط التقدم', v: r => r.avg + '%', s: r => r.avg }, { l: 'الحالة', v: stTag, s: r => r.suspended }, { l: 'التسجيل', v: r => fmtDate(r.created_at), s: r => r.created_at }]
    : kind === 'teacher' ? [...common, { l: 'الكورسات', v: r => r.nc, s: r => r.nc }, { l: 'الطلاب', v: r => r.ns, s: r => r.ns }, { l: 'التقييم', v: r => r.rating ? '★ ' + r.rating : '-', s: r => r.rating }, { l: 'الحالة', v: stTag, s: r => r.suspended }]
      : [...common, { l: 'الدور', v: r => r.role === 'admin' ? 'مدير رئيسي' : 'مشرف', s: r => r.role }, { l: 'الصلاحيات', v: r => r.role === 'admin' ? 'كاملة' : PERMS.filter(([k]) => r.permissions && r.permissions[k]).map(([, l]) => l).join('، ') || '-', s: r => 0 }, { l: 'الحالة', v: stTag, s: r => r.suspended }, { l: 'آخر دخول', v: r => fmtDT(r.last_sign_in_at), s: r => r.last_sign_in_at || '' }];
  const reload = () => show(cur);
  const form = (r) => {
    const isNew = !r, perms = r?.permissions || {};
    return `<h2>${isNew ? 'إضافة ' : 'تعديل '}${lbl}</h2><label>الاسم</label><input id="fn" value="${esc(r?.full_name || '')}">${isNew ? `<label>البريد الإلكتروني</label><input id="fe" type="email" dir="ltr">` : `<label>البريد</label><input value="${esc(r.email)}" disabled dir="ltr">`}
    <label>الهاتف</label><input id="fp" value="${esc(r?.phone || '')}" dir="ltr">${kind === 'teacher' ? `<label>المسمى</label><input id="ft" value="${esc(r?.title || '')}"><label>نبذة</label><textarea id="fb" rows="2">${esc(r?.bio || '')}</textarea><label><input type="checkbox" id="fcc" style="width:auto;margin:0 0 0 6px" ${perms.create_course === false ? '' : 'checked'}>يسمح له بإنشاء كورسات جديدة</label>` : ''}
    ${isNew ? '<label>كلمة المرور (6 أحرف على الأقل)</label><input id="fw" type="text" dir="ltr" autocomplete="off">' : ''}
    ${kind === 'staff' ? `<label>الدور</label><select id="fr"><option value="supervisor" ${r?.role === 'admin' ? '' : 'selected'}>مشرف</option><option value="admin" ${r?.role === 'admin' ? 'selected' : ''}>مدير رئيسي</option></select><div id="pb"><b>صلاحيات المشرف</b>${PERMS.map(([k, l]) => `<label style="display:block"><input type="checkbox" data-pm="${k}" style="width:auto;margin:0 0 0 6px" ${perms[k] ? 'checked' : ''}>${l}</label>`).join('')}</div>` : ''}
    ${!isNew && kind !== 'staff' ? `<label>الدور</label><select id="fr"><option value="student" ${r.role === 'student' ? 'selected' : ''}>طالب</option><option value="teacher" ${r.role === 'teacher' ? 'selected' : ''}>مدرس</option></select>` : ''}
    <div class="row" style="margin-top:12px"><button class="btn" id="fs">حفظ</button></div>`;
  };
  const openForm = r => modal(form(r), (o, close) => {
    o.querySelector('#fs').onclick = async () => {
      const name = o.querySelector('#fn').value.trim(); if (!name) return toast('اكتب الاسم');
      const perms = {}; o.querySelectorAll('[data-pm]').forEach(c => perms[c.dataset.pm] = c.checked); const cc = o.querySelector('#fcc'); if (cc) perms.create_course = cc.checked;
      const role = o.querySelector('#fr') ? o.querySelector('#fr').value : (kind === 'staff' ? 'supervisor' : kind);
      if (!r) {
        const { error, data: nid } = await call('admin_create_user', { p_email: o.querySelector('#fe').value, p_password: o.querySelector('#fw').value, p_name: name, p_role: role, p_phone: o.querySelector('#fp').value, p_perms: kind === 'student' ? {} : perms }); if (error) return;
        if (kind === 'teacher' && nid) await sb.from('profiles').update({ title: o.querySelector('#ft').value || null, bio: o.querySelector('#fb').value || null }).eq('id', nid);
        toast('تمت الإضافة بنجاح ✓'); close(); reload();
      } else {
        const upd = { full_name: name, phone: o.querySelector('#fp').value || null };
        if (kind === 'teacher') { upd.title = o.querySelector('#ft').value || null; upd.bio = o.querySelector('#fb').value || null; upd.permissions = perms; }
        if (kind === 'staff') { upd.permissions = perms; if (r.id !== me.id) upd.role = role; } else if (o.querySelector('#fr')) upd.role = role;
        if (upd.role === 'teacher') upd.approved = true;
        const { error } = await sb.from('profiles').update(upd).eq('id', r.id); if (error) return toast(error.message); toast('تم الحفظ بنجاح ✓'); close(); reload();
      }
    };
    if (kind === 'teacher' && !r) { /* teacher extra fields saved on edit */ }
  });
  const details = r => modal(kind === 'student' ? `<h2>${esc(r.full_name)}</h2><p class="muted">${esc(r.email)} · ${esc(r.phone || '')}</p><h3>الكورسات والتقدم</h3>${r.items.map(i => `<div class="row" style="margin:6px 0"><span style="min-width:170px">${esc(i.t)}</span><div class="bar" style="flex:1"><i style="width:${i.pc}%"></i></div><span class="muted">${i.pc}% (${i.d}/${i.n})</span><button class="btn s o" data-rs="${i.id}">تصفير</button><button class="btn s r" data-un="${i.id}">إلغاء التسجيل</button></div>`).join('') || '<p class="muted">غير مسجّل في أي كورس</p>'}<h3>نتائج الاختبارات</h3>${r.att.map(a => `<div class="muted">${esc(title[a.course_id])}: ${a.score}/${a.total} · ${fmtDate(a.created_at)}</div>`).join('') || '<p class="muted">لا توجد نتائج</p>'}`
    : `<h2>${esc(r.full_name)}</h2><p class="muted">${esc(r.email)} · ${esc(r.phone || '')}</p><p>الكورسات: <b>${r.nc}</b> · الطلاب: <b>${r.ns}</b> · التسجيلات: <b>${r.ne}</b> · التقييم: <b>${r.rating || '-'}</b></p>${r.mine.map(c => `<div>• ${esc(c.title)} (${stAr[c.status]}): ${r.es.filter(e => e.course_id === c.id).length} طالب</div>`).join('')}<p><a class="btn" href="index.html#/teacher/${r.id}">دخول صفحة المدرس</a></p>`,
    (o, close) => {
      o.querySelectorAll('[data-un]').forEach(b => b.onclick = async () => { if (!confirm('إلغاء تسجيل الطالب من هذا الكورس؟')) return; const { error } = await sb.from('enrollments').delete().eq('student_id', r.id).eq('course_id', b.dataset.un); error ? toast(error.message) : (toast('تم إلغاء التسجيل'), close(), reload()); });
      o.querySelectorAll('[data-rs]').forEach(b => b.onclick = async () => { if (!confirm('تصفير تقدم الطالب في هذا الكورس؟')) return; const ids = [...(lc[b.dataset.rs] || [])]; const { error } = await sb.from('lesson_progress').delete().eq('student_id', r.id).in('lesson_id', ids); error ? toast(error.message) : (toast('تم تصفير التقدم'), close(), reload()); });
    });
  const pwForm = r => modal(`<h2>إعادة تعيين كلمة المرور</h2><p class="muted">${esc(r.full_name)}</p><label>كلمة المرور الجديدة (6 أحرف على الأقل)</label><input id="np" type="text" dir="ltr" autocomplete="off"><button class="btn" id="npb" style="margin-top:10px">تعيين</button>`, (o, close) => { o.querySelector('#npb').onclick = async () => { const { error } = await call('admin_reset_password', { p_user: r.id, p_password: o.querySelector('#np').value }, 'تم تغيير كلمة المرور بنجاح ✓'); if (!error) close(); }; });
  dtable({ title: { student: 'إدارة الطلاب', teacher: 'إدارة المدرسين', staff: 'الموظفون والصلاحيات' }[kind], rows, cols, search: r => `${r.full_name} ${r.email} ${r.phone || ''}`,
    filters: [{ l: 'الحالة', opts: kind === 'teacher' ? [['a', 'نشط'], ['p', 'قيد المراجعة'], ['s', 'موقوف']] : [['a', 'نشط'], ['s', 'موقوف']], f: (r, v) => v === 's' ? r.suspended : v === 'p' ? r.approved === false : (!r.suspended && r.approved !== false) }],
    add: `<button class="btn y" id="addu">+ إضافة ${lbl}</button>`, onReady: b => b.querySelector('#addu').onclick = () => openForm(null),
    actions: r => [['d', 'تفاصيل'], ['e', 'تعديل'], ['p', 'كلمة المرور'], ...(kind === 'teacher' && r.approved === false ? [['a', 'قبول', 'y']] : []), r.suspended ? ['t', 'تفعيل', 'y'] : ['t', 'إيقاف', 'o'], ['x', 'حذف', 'r']].filter(a => !(kind === 'staff' && a[0] === 'd')),
    onAct: async (a, r) => {
      if (a === 'd') return details(r); if (a === 'e') return openForm(r); if (a === 'p') return pwForm(r);
      if (a === 'a') { if (!confirm(`قبول حساب المدرس ${r.full_name}؟ هيقدر ينشر كورساته بعد القبول.`)) return; const { error } = await sb.from('profiles').update({ approved: true }).eq('id', r.id); error ? toast(error.message) : (toast('تم قبول المدرس ✓'), reload()); return; }
      if (a === 't') { if (r.id === me.id) return toast('لا يمكنك إيقاف حسابك'); if (!r.suspended && !confirm(`إيقاف حساب ${r.full_name}؟ لن يتمكن من الدخول.`)) return; const { error } = await sb.from('profiles').update({ suspended: !r.suspended }).eq('id', r.id); error ? toast(error.message) : (toast(r.suspended ? 'تم تفعيل الحساب ✓' : 'تم إيقاف الحساب ✓'), reload()); }
      if (a === 'x') { if (!confirm(`حذف حساب ${r.full_name} نهائيًا؟ لا يمكن التراجع.`)) return; const { error } = await call('admin_delete_user', { p_user: r.id }, 'تم حذف الحساب ✓'); if (!error) reload(); }
    } });
}
const pages = {
  async overview() {
    const cnt = async (t, f) => { let q = sb.from(t).select('created_at', { count: 'exact', head: true }); if (f) q = q.eq(...f); return (await q).count || 0; };
    const [st, te, co, pe, en, ms, rv] = await Promise.all([cnt('profiles', ['role', 'student']), cnt('profiles', ['role', 'teacher']), cnt('courses', ['status', 'published']), cnt('courses', ['status', 'pending']), cnt('enrollments'), cnt('messages', ['is_read', false]), cnt('reviews')]);
    const [{ data: us }, { data: pend }] = await Promise.all([sb.from('profiles').select('full_name,role,created_at').order('created_at', { ascending: false }).limit(6), sb.from('courses').select('id,title').eq('status', 'pending')]);
    const [pu, en2, trx2] = await Promise.all([
      sb.from('profiles').select('created_at,role'),
      sb.from('enrollments').select('course_id,courses(title)'),
      sb.from('transactions').select('kind,amount,created_at')
    ]);
    const months = lastMonths(6);
    const regRows = months.map(k => ({ l: mLabel(k), v: (pu.data || []).filter(x => String(x.created_at).slice(0, 7) === k && x.role !== 'admin' && x.role !== 'supervisor').length }));
    const byCourse = {}; (en2.data || []).forEach(e => { const t = (e.courses && e.courses.title) || 'كورس محذوف'; byCourse[t] = (byCourse[t] || 0) + 1; });
    const courseRows = Object.entries(byCourse).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([l, v]) => ({ l, v }));
    const revRows = months.map(k => ({ l: mLabel(k), v: Math.round((trx2.data || []).filter(t => String(t.created_at).slice(0, 7) === k).reduce((a, t) => a + (t.kind === 'refund' ? -(+t.amount) : +t.amount), 0)) }));
    const chartsHtml = `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px;margin-bottom:12px">${chartBars('المسجلون الجدد (6 شهور)', regRows)}${chartBars('التسجيلات حسب الكورس', courseRows, null, 'أعلى 6 كورسات')}${chartBars('المدفوعات الشهرية', revRows, v => money(v))}</div>`;
    root.querySelector('#pg').innerHTML = `<h1>نظرة عامة</h1><div class="stats">${[[st, 'طلاب'], [te, 'مدرسون'], [co, 'كورسات منشورة'], [pe, 'بانتظار الموافقة'], [en, 'تسجيلات'], [ms, 'رسائل جديدة'], [rv, 'تقييمات']].map(([n, l]) => `<div class="stat"><b>${n}</b>${l}</div>`).join('')}</div>
    <div class="box"><h3>كورسات بانتظار الموافقة</h3>${(pend || []).map(c => `<div class="lrow"><b>${esc(c.title)}</b><a class="btn s o" href="index.html#/edit/${c.id}">مراجعة</a><button class="btn s y" data-pub="${c.id}">نشر</button></div>`).join('') || '<p class="muted">لا يوجد.</p>'}</div>
    <div class="box"><h3>أحدث المسجلين</h3>${(us || []).map(u => `<div class="muted">${esc(u.full_name)} · ${roleAr[u.role]} · ${fmtDate(u.created_at)}</div>`).join('')}</div>
    ${chartsHtml}
    <p><a class="btn" href="index.html" target="_blank">فتح الموقع ↗</a></p>`;
    $$('[data-pub]').forEach(b => b.onclick = async () => { await sb.from('courses').update({ status: 'published' }).eq('id', b.dataset.pub); show('overview'); });
  },
  general() { settingsPage('إعدادات الموقع', [['name', 'اسم المنصة'], ['tagline', 'الشعار النصي'], ['logo_url', 'اللوجو', 'img'], ['announcement', 'شريط الإعلان (اتركه فارغًا لإخفائه)'], ['primary', 'اللون الأساسي', 'color'], ['accent', 'اللون الثانوي', 'color'], ['footer_text', 'نص أسفل الصفحة'], ['registration_open', 'فتح التسجيل الجديد (لو أطفيته مفيش حد يقدر يعمل حساب جديد، والإدارة تقدر تضيف)', 'bool', true], ['maintenance', 'وضع الصيانة (الزوار يشوفون صفحة صيانة، لوحة الإدارة تفضل شغالة)', 'bool', false], ['maintenance_title', 'عنوان صفحة الصيانة'], ['maintenance_text', 'نص صفحة الصيانة', 'area']]); },
  hero() { return lpPage('banners'); },
  tracks() { return lpPage('hero'); },
  features() { return lpPage('features'); },
  faqs() { return lpPage('faqs'); },
  testi() { return lpPage('reviews'); },
  landing() { return lpPage(); },
  partners() { tableEditor('partners', 'الشركاء', [['name', 'الاسم'], ['logo_url', 'الشعار', 'img'], ['position', 'الترتيب', 'num']]); },
  about() {
    const g1 = [['about_title', 'العنوان'], ['about_text', 'النص', 'area'], ['about_image', 'الصورة', 'img'], ['vision', 'الرؤية', 'area'], ['mission', 'الرسالة', 'area']], g2 = [['terms', 'الشروط والأحكام', 'area'], ['privacy', 'سياسة الخصوصية', 'area']];
    root.querySelector('#pg').innerHTML = `<h1>عن المنصة والشروط والخصوصية</h1><div class="box"><h2 style="margin-top:0">ℹ️ عن المنصة</h2>${g1.map(f => field(...f)).join('')}</div><div class="box"><h2 style="margin-top:0">📄 الشروط والخصوصية</h2>${g2.map(f => field(...f)).join('')}</div><p class="saved">يتم الحفظ تلقائيًا عند التعديل.</p>`;
    bindSettings(() => this.about());
  },
  contactset() { return this.msgs(); },
  legal() { return this.about(); },
  async review() {
    const [{ data: pc }, { data: pl }, { data: pq }] = await Promise.all([
      sb.from('courses').select('id,title,created_at,profiles!teacher_id(full_name)').eq('status', 'pending'),
      sb.from('lessons').select('id,title,video_url,image_url,file_url,course_id,courses(title,status,profiles!teacher_id(full_name))').eq('approved', false),
      sb.from('quiz_questions').select('id,question,course_id,courses(title,status,profiles!teacher_id(full_name))').eq('approved', false)]);
    const tn = x => esc(x?.courses?.profiles?.full_name || x?.profiles?.full_name || '');
    root.querySelector('#pg').innerHTML = `<h1>مراجعة المحتوى</h1><p class="muted">كل ما يرفعه المدرسون يظهر هنا. الطالب لا يرى شيئًا حتى توافق عليه.</p>
    <div class="box"><h3>كورسات بانتظار النشر (${(pc || []).length})</h3>${(pc || []).map(c => `<div class="lrow"><div><b>${esc(c.title)}</b><div class="muted">المدرس: ${tn(c)}</div></div><a class="btn s o" href="index.html#/edit/${c.id}">فتح</a><button class="btn s y" data-a="courses:${c.id}">✓ نشر</button><button class="btn s r" data-r="courses:${c.id}">رفض (مسودة)</button></div>`).join('') || '<p class="muted">لا يوجد.</p>'}</div>
    <div class="box"><h3>دروس جديدة أو معدلة (${(pl || []).length})</h3>${(pl || []).map(l => `<div class="lrow"><div><b>${esc(l.title)}</b> ${l.video_url ? '🎬' : ''}${l.image_url ? '🖼️' : ''}${l.file_url ? '📎' : ''}<div class="muted">${esc(l.courses?.title)} · المدرس: ${tn(l)}</div></div><a class="btn s o" href="index.html#/edit/${l.course_id}">فتح</a><button class="btn s y" data-a="lessons:${l.id}">✓ موافقة</button><button class="btn s r" data-d="lessons:${l.id}">حذف</button></div>`).join('') || '<p class="muted">لا يوجد.</p>'}</div>
    <div class="box"><h3>أسئلة اختبار جديدة (${(pq || []).length})</h3>${(pq || []).map(q => `<div class="lrow"><div><b>${esc(q.question)}</b><div class="muted">${esc(q.courses?.title)} · المدرس: ${tn(q)}</div></div><a class="btn s o" href="index.html#/edit/${q.course_id}">فتح</a><button class="btn s y" data-a="quiz_questions:${q.id}">✓ موافقة</button><button class="btn s r" data-d="quiz_questions:${q.id}">حذف</button></div>`).join('') || '<p class="muted">لا يوجد.</p>'}</div>`;
    const done = async (p, o) => { const [t, k] = p.split(':'); const { error } = o ? await sb.from(t).update(o).eq('id', k) : await sb.from(t).delete().eq('id', k); error ? toast(error.message) : show('review'); };
    $$('[data-a]').forEach(b => b.onclick = () => done(b.dataset.a, b.dataset.a.startsWith('courses') ? { status: 'published' } : { approved: true }));
    $$('[data-r]').forEach(b => b.onclick = () => done(b.dataset.r, { status: 'draft' }));
    $$('[data-d]').forEach(b => b.onclick = () => { if (confirm('حذف نهائي؟')) done(b.dataset.d); });
  },
  async lectures() {
    const [{ data, error }, { data: cs, error: e2 }] = await Promise.all([sb.from('lessons').select('id,title,position,approved,video_url,image_url,file_url,course_id,created_at').order('position'), sb.from('courses').select('id,title,status,profiles!teacher_id(full_name)').order('created_at', { ascending: false })]);
    if (error || e2) throw (error || e2);
    const st = { q: '', s: '', c: '' }, all = data || [];
    const box = root.querySelector('#pg');
    const stTag = r => r.approved ? '<span class="tag" style="background:#e6f6ea;color:#067647">معتمد</span>' : '<span class="tag y">بانتظار الموافقة</span>';
    box.innerHTML = `<div class="row"><h1 style="flex:1">إدارة المحاضرات <span class="muted" id="dc"></span></h1></div><div class="row dtb"><input id="dq" placeholder="بحث..." style="max-width:260px"><select id="ds"><option value="">الحالة: الكل</option><option value="a">معتمد</option><option value="p">بانتظار الموافقة</option></select><select id="dcn"><option value="">المحتوى: الكل</option><option value="v">فيديو</option><option value="i">صورة</option><option value="f">ملف</option></select></div><div id="lcs"></div>`;
    const draw = () => {
      let n = 0;
      const html = (cs || []).map(c => {
        const mine = all.filter(l => l.course_id === c.id);
        const rows = mine.filter(r => (!st.q || `${r.title} ${c.title}`.toLowerCase().includes(st.q)) && (!st.s || (st.s === 'a' ? r.approved : !r.approved)) && (!st.c || (st.c === 'v' ? r.video_url : st.c === 'i' ? r.image_url : r.file_url)));
        if ((st.q || st.s || st.c) && !rows.length) return '';
        n += rows.length; const pend = mine.filter(l => !l.approved).length;
        return `<details open class="box" style="margin-bottom:14px"><summary style="cursor:pointer"><b>${esc(c.title)}</b> <span class="muted">· ${esc(c.profiles?.full_name || '-')} · ${mine.length} محاضرة</span>${pend ? ` <span class="tag y">${pend} بانتظار الموافقة</span>` : ''}</summary>
        <div class="tw"><table><thead><tr><th>المحاضرة</th><th>المحتوى</th><th>الحالة</th><th></th></tr></thead><tbody>${rows.map(r => `<tr><td><b>${esc(r.title)}</b></td><td>${`${r.video_url ? '🎬 ' : ''}${r.image_url ? '🖼️ ' : ''}${r.file_url ? '📎' : ''}` || '-'}</td><td>${stTag(r)}</td><td style="min-width:150px"><div class="row" style="gap:4px"><button class="btn s o" data-a="e" data-i="${r.id}">فتح وتعديل</button>${r.approved ? '' : `<button class="btn s y" data-a="a" data-i="${r.id}">موافقة</button>`}<button class="btn s r" data-a="x" data-i="${r.id}">حذف</button></div></td></tr>`).join('') || '<tr><td colspan="4" class="muted" style="text-align:center">لا توجد محاضرات</td></tr>'}</tbody></table></div></details>`;
      }).join('');
      box.querySelector('#lcs').innerHTML = html || '<p class="muted">لا توجد نتائج</p>';
      box.querySelector('#dc').textContent = `(${n})`;
      box.querySelectorAll('#lcs [data-a]').forEach(b => b.onclick = async () => {
        const r = all.find(x => x.id === b.dataset.i), act = b.dataset.a;
        if (act === 'e') { location.href = `index.html#/edit/${r.course_id}/lesson/${r.id}`; return; }
        if (act === 'a') { const { error } = await sb.from('lessons').update({ approved: true }).eq('id', r.id); error ? toast(error.message) : (toast('تمت الموافقة ✓'), show('lectures')); }
        if (act === 'x' && confirm('حذف المحاضرة نهائيًا؟')) { const { error } = await sb.from('lessons').delete().eq('id', r.id); error ? toast(error.message) : (toast('تم الحذف ✓'), show('lectures')); }
      });
    };
    box.querySelector('#dq').oninput = e => { st.q = e.target.value.trim().toLowerCase(); draw(); };
    box.querySelector('#ds').onchange = e => { st.s = e.target.value; draw(); };
    box.querySelector('#dcn').onchange = e => { st.c = e.target.value; draw(); };
    draw();
  },
  async roles() {
    const { data: ps } = await sb.rpc('admin_profiles');
    const n = r => (ps || []).filter(p => p.role === r).length;
    const rows = [['admin', 'المدير الرئيسي', 'كل الصلاحيات: جميع الأقسام والإعدادات والموظفين والتقارير.'], ['supervisor', 'المشرف', 'متابعة الطلاب والمدرسين والكورسات والامتحانات والشكاوى حسب الصلاحيات الممنوحة له فقط. لا يعدّل حسابات المدراء.'], ['teacher', 'المدرس', 'يدير كورساته فقط: محاضرات وفيديوهات وملفات وأسئلة، ويتابع طلابه ونتائجهم. المحتوى لا يظهر للطلاب إلا بعد موافقة الإدارة.'], ['student', 'الطالب', 'يشاهد الكورسات المسجّل بها ويؤدي الاختبارات ويتابع تقدمه وشهاداته.']];
    root.querySelector('#pg').innerHTML = `<h1>الصلاحيات والأدوار</h1><p class="muted">تُطبَّق هذه الصلاحيات من قاعدة البيانات نفسها. لتحديد صلاحيات مشرف أو مدرس افتح صفحة إدارة الموظفين أو إدارة المدرسين.</p>${rows.map(([k, t, d]) => `<div class="box"><div class="row"><b style="flex:1">${t}</b><span class="tag">${n(k)} حساب</span></div><p class="muted">${d}</p>${k === 'supervisor' ? `<div>الصلاحيات المتاحة: ${PERMS.map(([, l]) => `<span class="tag">${l}</span>`).join(' ')}</div>` : ''}</div>`).join('')}<p><a class="btn" href="#" id="gs">إدارة الموظفين والصلاحيات</a></p>`;
    $('#gs').onclick = e => { e.preventDefault(); show('staff'); };
  },
  async teachers() { await accountsPage('teacher'); },
  async students() { await accountsPage('student'); },
  async staff() { await accountsPage('staff'); },
  async logs() {
    const { data, error } = await sb.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(1000);
    if (error) throw error;
    const act = { insert: 'إضافة', update: 'تعديل', delete: 'حذف', suspend: 'إيقاف', activate: 'تفعيل', change_role: 'تغيير الدور', change_permissions: 'تغيير الصلاحيات', approve: 'موافقة', create: 'إنشاء حساب', reset_password: 'إعادة تعيين كلمة المرور', status_published: 'نشر', status_draft: 'إلغاء نشر', status_pending: 'إرسال للمراجعة' };
    const ent = { profiles: 'حسابات', courses: 'كورسات', lessons: 'دروس', quiz_questions: 'أسئلة', enrollments: 'تسجيلات', categories: 'تصنيفات', site_settings: 'إعدادات الموقع' };
    dtable({ title: 'سجل النشاطات', rows: data || [], search: r => `${r.actor_name} ${r.details?.label || ''}`,
      filters: [{ l: 'العملية', opts: Object.entries(act), f: (r, v) => r.action === v }, { l: 'القسم', opts: Object.entries(ent), f: (r, v) => r.entity === v }, { l: 'الدور', opts: [['admin', 'مدير'], ['supervisor', 'مشرف'], ['teacher', 'مدرس']], f: (r, v) => r.actor_role === v }],
      cols: [{ l: 'الوقت', v: r => fmtDT(r.created_at), s: r => r.created_at }, { l: 'المنفّذ', v: r => `${esc(r.actor_name)} <span class="muted">(${roleAr[r.actor_role] || r.actor_role})</span>`, s: r => r.actor_name }, { l: 'العملية', v: r => act[r.action] || esc(r.action), s: r => r.action }, { l: 'القسم', v: r => ent[r.entity] || esc(r.entity), s: r => r.entity }, { l: 'التفاصيل', v: r => esc(r.details?.label || ''), s: r => r.details?.label || '' }], sort: [0, -1] });
  },
  async courses() {
    const { data } = await sb.from('courses').select('*,profiles!teacher_id(full_name)').order('created_at', { ascending: false });
    const { data: tchs } = await sb.from('profiles').select('id,full_name').eq('role', 'teacher').order('full_name');
    const tOpts = c => { const l = tchs || []; const has = l.some(t => t.id === c.teacher_id); return (has ? '' : `<option value="${c.teacher_id}" selected>${esc(c.instructor_name || c.profiles?.full_name || '—')}</option>`) + l.map(t => `<option value="${t.id}" ${t.id === c.teacher_id ? 'selected' : ''}>${esc(t.full_name)}</option>`).join(''); };
    root.querySelector('#pg').innerHTML = `<div class="row"><h1 style="flex:1">الكورسات</h1><button class="btn y" id="nw">+ كورس جديد</button></div>${(data || []).map(c => `<div class="lrow"><div><b>${esc(c.title)}</b><div class="muted">${esc(c.profiles?.full_name || '')}</div></div><div><label>اسم المدرس</label><select data-tsel="${c.id}">${tOpts(c)}</select></div>
    <div><label>الحالة</label><select data-id="${c.id}" data-k="status">${Object.entries(stAr).map(([k, v]) => `<option value="${k}" ${k === c.status ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
    <label><input type="checkbox" data-id="${c.id}" data-k="featured" ${c.featured ? 'checked' : ''} style="width:auto;margin:0 0 0 6px">مميّز</label>
    <div style="display:grid;gap:6px;width:130px"><a class="btn" style="text-align:center" href="index.html#/edit/${c.id}">تعديل</a><button class="btn r" style="text-align:center" data-rm="${c.id}">حذف</button></div></div>`).join('')}`;
    $$('[data-id]').forEach(i => i.onchange = async () => { const v = i.type === 'checkbox' ? i.checked : i.value; const { error } = await sb.from('courses').update({ [i.dataset.k]: v }).eq('id', i.dataset.id); toast(error ? error.message : 'تم ✓'); });
    $$('[data-tsel]').forEach(i => i.onchange = async () => { const t = (tchs || []).find(x => x.id === i.value); if (!t) return; const { error } = await sb.from('courses').update({ teacher_id: t.id, instructor_name: t.full_name }).eq('id', i.dataset.tsel); toast(error ? error.message : 'تم ✓'); });
    $$('[data-rm]').forEach(b => b.onclick = async () => { if (confirm('حذف الكورس؟')) { await sb.from('courses').delete().eq('id', b.dataset.rm); show('courses'); } });
    $('#nw').onclick = async () => { const { data: c, error } = await sb.from('courses').insert({ title: 'كورس جديد', teacher_id: me.id, instructor_name: me.full_name }).select().single(); if (error) toast(error.message); else location.href = `index.html#/edit/${c.id}`; };
  },
  async exams() { root.querySelector('#pg').innerHTML = '<h1>الامتحانات وبنك الأسئلة</h1><div id="exr"></div>'; await examsStaff($('#exr')); },
  async homework() { root.querySelector('#pg').innerHTML = '<div id="hwr"></div>'; await hwStaff($('#hwr')); },
  async academic() {
    const [a1, a2, a3] = await Promise.all([sb.from('stages').select('*').order('position'), sb.from('grades').select('*').order('position'), sb.from('subjects').select('*').order('position')]);
    const st = a1.data || [], gr = a2.data || [], su = a3.data || [];
    const inp = (t, id, k, v, ty = 'text') => `<input ${ty === 'number' ? 'type="number" style="max-width:90px"' : ''} data-t="${t}" data-id="${id}" data-k="${k}" value="${esc(v)}">`;
    root.querySelector('#pg').innerHTML = `<h1>المراحل والصفوف والمواد</h1>
    ${st.map(r => { const gs = gr.filter(g => g.stage_id == r.id); return `<div class="box"><div class="lrow" style="background:#fdeaea;border-color:#f3c4c4"><b style="white-space:nowrap">🏫 المرحلة</b>${inp('stages', r.id, 'name', r.name)}${inp('stages', r.id, 'position', r.position, 'number')}<button class="btn s r" data-del="stages:${r.id}">حذف المرحلة</button></div><div style="margin-inline-start:22px;border-inline-start:3px solid #f3c4c4;padding-inline-start:12px"><div class="muted" style="margin:6px 0">الصفوف (${gs.length})</div>${gs.map(g => `<div class="lrow"><select data-t="grades" data-id="${g.id}" data-k="stage_id">${st.map(x => `<option value="${x.id}" ${x.id == g.stage_id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>${inp('grades', g.id, 'name', g.name)}${inp('grades', g.id, 'position', g.position, 'number')}<button class="btn s r" data-del="grades:${g.id}">حذف</button></div>`).join('') || `<p class="muted">لا صفوف في هذه المرحلة.</p><button class="btn s" data-add="grades" data-stage="${r.id}">+ صف</button>`}</div></div>`; }).join('')}
    <div class="box"><button class="btn" data-add="stages">+ مرحلة</button></div>
    <div class="box"><h2 style="margin-top:0">المواد الدراسية</h2>${su.map(r => `<div class="lrow">${inp('subjects', r.id, 'icon', r.icon)}${inp('subjects', r.id, 'name', r.name)}${inp('subjects', r.id, 'position', r.position, 'number')}<button class="btn s r" data-del="subjects:${r.id}">حذف</button></div>`).join('')}<button class="btn" data-add="subjects">+ مادة</button></div>
    <p class="saved">يتم الحفظ تلقائيًا. حذف مرحلة يحذف صفوفها، وحذف صف أو مادة يترك الكورسات بدون صف أو مادة.</p>`;
    $$('[data-t]').forEach(i => i.onchange = async () => { const v = i.type === 'number' ? +i.value : i.value; const { error } = await sb.from(i.dataset.t).update({ [i.dataset.k]: v }).eq('id', i.dataset.id); toast(error ? error.message : 'تم الحفظ ✓'); });
    $$('[data-del]').forEach(b => b.onclick = async () => { if (!confirm('حذف؟')) return; const [t, id] = b.dataset.del.split(':'); const { error } = await sb.from(t).delete().eq('id', id); if (error) toast(error.message); else this.academic(); });
    $$('[data-add]').forEach(b => b.onclick = async () => { const t = b.dataset.add; const o = t === 'grades' ? { stage_id: b.dataset.stage || st[0]?.id, name: 'صف جديد', position: gr.length + 1 } : { name: t === 'stages' ? 'مرحلة جديدة' : 'مادة جديدة', position: (t === 'stages' ? st : su).length + 1 }; if (t === 'grades' && !st.length) return toast('أضف مرحلة أولا'); const { error } = await sb.from(t).insert(o); if (error) toast(error.message); else this.academic(); });
  },
  cats() { tableEditor('categories', 'التصنيفات', [['name', 'الاسم'], ['icon', 'إيموجي'], ['description', 'الوصف']], 'id'); },
  async enr() {
    const { data } = await sb.from('enrollments').select('created_at,student_id,course_id,profiles(full_name),courses(title)').order('created_at', { ascending: false }).limit(200);
    root.querySelector('#pg').innerHTML = `<h1>التسجيلات</h1><div class="tw"><table><tr><th>الطالب</th><th>الكورس</th><th>التاريخ</th><th></th></tr>${(data || []).map(e => `<tr><td>${esc(e.profiles?.full_name)}</td><td>${esc(e.courses?.title)}</td><td>${fmtDate(e.created_at)}</td><td><button class="btn s r" data-s="${e.student_id}" data-c="${e.course_id}">حذف</button></td></tr>`).join('')}</table></div>`;
    $$('[data-s]').forEach(b => b.onclick = async () => { await sb.from('enrollments').delete().eq('student_id', b.dataset.s).eq('course_id', b.dataset.c); show('enr'); });
  },
  async reviews() {
    const { data } = await sb.from('reviews').select('*,profiles(full_name),courses(title)').order('created_at', { ascending: false });
    root.querySelector('#pg').innerHTML = `<h1>التقييمات</h1>${(data || []).map(r => `<div class="lrow"><div><b>${esc(r.profiles?.full_name)}</b> على ${esc(r.courses?.title)}</div><div class="stars">${'★'.repeat(r.rating)}</div><div>${esc(r.comment)}</div><button class="btn s r" data-c="${r.course_id}" data-s="${r.student_id}">حذف</button></div>`).join('') || '<p class="muted">لا تقييمات.</p>'}`;
    $$('[data-c]').forEach(b => b.onclick = async () => { await sb.from('reviews').delete().eq('course_id', b.dataset.c).eq('student_id', b.dataset.s); show('reviews'); });
  },
  async msgs() {
    const F = [['contact.email', 'البريد الإلكتروني'], ['contact.phone', 'الهاتف'], ['contact.whatsapp', 'واتساب (رقم بكود الدولة)'], ['contact.telegram', 'تيليجرام (اسم المستخدم أو الرابط)'], ['social.linkedin', 'رابط لينكدإن'], ['social.facebook', 'رابط فيسبوك'], ['social.instagram', 'رابط إنستجرام'], ['social.youtube', 'رابط يوتيوب'], ['social.twitter', 'رابط تويتر/X'], ['contact.address', 'العنوان'], ['contact.hours', 'مواعيد العمل']];
    const ed = me.role === 'admin' || (me.permissions && me.permissions.website);
    root.querySelector('#pg').innerHTML = `<h1>بيانات التواصل وإرسال الرسائل</h1>${ed ? `<div class="box"><h2 style="margin-top:0">القسم الأول: بيانات التواصل</h2><div class="cgrid">${F.map(f => field(...f)).join('')}</div><p class="saved">يتم الحفظ تلقائيًا عند التعديل. تظهر في قسم "تواصل معنا" بصفحة الزائر، والخانة الفاضية تتخفي.</p></div>` : ''}<div class="box"><h2 style="margin-top:0">${ed ? 'القسم الثاني: ' : ''}الرسائل الواردة</h2><div id="lpm"></div></div>`;
    if (ed) bindSettings(() => this.msgs());
    await lpMsgs($('#lpm'));
  },
  async media() {
    const folders = ['site', 'covers', 'avatars', 'faqs', 'testimonials', 'partners', 'admin'];
    let files = []; for (const f of folders) { const { data } = await sb.storage.from('media').list(f, { limit: 100, sortBy: { column: 'created_at', order: 'desc' } }); (data || []).filter(x => x.name && x.id).forEach(x => files.push(`${f}/${x.name}`)); }
    root.querySelector('#pg').innerHTML = `<h1>مكتبة الصور</h1><div class="box"><input type="file" id="mu" accept="image/*" multiple></div><div class="mgrid">${files.map(p => { const u = sb.storage.from('media').getPublicUrl(p).data.publicUrl; return `<div class="m"><img src="${esc(u)}" loading="lazy"><div class="row" style="margin-top:6px"><button class="btn s o" data-cp="${esc(u)}">نسخ الرابط</button><button class="btn s r" data-dp="${esc(p)}">حذف</button></div></div>`; }).join('') || '<p class="muted">لا صور بعد.</p>'}</div>`;
    $('#mu').onchange = async e => { for (const f of e.target.files) await uploadImage(f, 'admin'); show('media'); };
    $$('[data-cp]').forEach(b => b.onclick = () => { navigator.clipboard && navigator.clipboard.writeText(b.dataset.cp); toast('تم نسخ الرابط'); });
    $$('[data-dp]').forEach(b => b.onclick = async () => { if (confirm('حذف الصورة؟')) { await sb.storage.from('media').remove([b.dataset.dp]); show('media'); } });
  },
  async subs() {
    const { ps, cs, subs } = await finData();
    const nm = id => (ps.find(p => p.id === id) || {}).full_name || '-';
    const cn = id => (cs.find(c => c.id === id) || {}).title || 'كل الكورسات';
    const rows = subs.map(s => ({ ...s, st: subSt(s) }));
    dtable({ title: 'الاشتراكات', rows, search: r => `${nm(r.student_id)} ${cn(r.course_id)} ${r.plan || ''}`,
      filters: [{ l: 'الحالة', opts: [['a', 'نشط'], ['e', 'منتهي'], ['s', 'موقوف']], f: (r, v) => v === 'a' ? r.st === 'active' : v === 'e' ? r.st === 'expired' : r.st === 'stopped' }],
      cols: [{ l: 'الطالب', v: r => esc(nm(r.student_id)), s: r => nm(r.student_id) }, { l: 'الكورس', v: r => esc(cn(r.course_id)), s: r => cn(r.course_id) }, { l: 'الخطة', v: r => esc(r.plan || '-'), s: r => r.plan || '' }, { l: 'من', v: r => fmtDate(r.start_date), s: r => r.start_date }, { l: 'إلى', v: r => r.end_date ? fmtDate(r.end_date) : 'مفتوح', s: r => r.end_date || '' }, { l: 'المبلغ', v: r => money(r.amount), s: r => +r.amount }, { l: 'الحالة', v: r => `<span class="tag ${r.st === 'active' ? '' : 'y'}">${subAr[r.st]}</span>`, s: r => r.st }],
      add: '<button class="btn y" id="addu">+ اشتراك يدوي</button>',
      onReady: b => b.querySelector('#addu').onclick = () => subForm(null, ps, cs, () => show('subs')),
      actions: r => [['r', 'تجديد', 'y'], ['e', 'تعديل'], r.status === 'stopped' ? ['t', 'تفعيل', 'y'] : ['t', 'إيقاف', 'o'], ['x', 'حذف', 'r']],
      onAct: async (a, r) => {
        if (a === 'e') return subForm(r, ps, cs, () => show('subs'));
        if (a === 'r') { const b = r.end_date && new Date(r.end_date + 'T23:59:59') > new Date() ? new Date(r.end_date) : new Date(); b.setDate(b.getDate() + 30); const { error } = await sb.from('subscriptions').update({ end_date: b.toISOString().slice(0, 10), status: 'active' }).eq('id', r.id); error ? toast(error.message) : (toast('تم التجديد 30 يوم ✓'), show('subs')); return; }
        if (a === 't') { const { error } = await sb.from('subscriptions').update({ status: r.status === 'stopped' ? 'active' : 'stopped' }).eq('id', r.id); error ? toast(error.message) : (toast('تم ✓'), show('subs')); return; }
        if (a === 'x') { if (!confirm('حذف الاشتراك؟')) return; const { error } = await sb.from('subscriptions').delete().eq('id', r.id); error ? toast(error.message) : (toast('تم الحذف'), show('subs')); }
      } });
  },
  async pay() {
    const { ps, subs, trx } = await finData();
    const nm = id => (ps.find(p => p.id === id) || {}).full_name || '-';
    const paid = trx.filter(t => t.kind === 'payment').reduce((a, t) => a + +t.amount, 0);
    const back = trx.filter(t => t.kind === 'refund').reduce((a, t) => a + +t.amount, 0);
    dtable({ title: 'المدفوعات والمعاملات المالية', rows: trx, search: r => `${nm(r.student_id)} ${r.reference || ''} ${r.note || ''}`,
      filters: [{ l: 'النوع', opts: [['p', 'مدفوعات'], ['r', 'استرداد']], f: (r, v) => v === 'p' ? r.kind === 'payment' : r.kind === 'refund' }, { l: 'الطريقة', opts: Object.entries(payMethodAr), f: (r, v) => r.method === v }],
      cols: [{ l: 'التاريخ', v: r => fmtDT(r.created_at), s: r => r.created_at }, { l: 'الطالب', v: r => esc(nm(r.student_id)), s: r => nm(r.student_id) }, { l: 'النوع', v: r => `<span class="tag ${r.kind === 'refund' ? 'y' : ''}">${r.kind === 'refund' ? 'استرداد' : 'دفعة'}</span>`, s: r => r.kind }, { l: 'المبلغ', v: r => money(r.amount), s: r => +r.amount }, { l: 'الطريقة', v: r => payMethodAr[r.method] || esc(r.method), s: r => r.method }, { l: 'المرجع', v: r => esc(r.reference || '-'), s: r => r.reference || '' }, { l: 'ملاحظة', v: r => esc(r.note || '-'), s: r => r.note || '' }],
      add: `<span class="tag">مدفوعات: ${money(paid)}</span> <span class="tag y">استرداد: ${money(back)}</span> <span class="tag">الصافي: ${money(paid - back)}</span> <button class="btn y" id="addu">+ تسجيل دفعة</button>`,
      onReady: b => b.querySelector('#addu').onclick = () => trxForm(ps, subs, () => show('pay')),
      actions: r => r.kind === 'payment' ? [['f', 'استرداد', 'o'], ['x', 'حذف', 'r']] : [['x', 'حذف', 'r']],
      onAct: async (a, r) => {
        if (a === 'f') return trxForm(ps, subs, () => show('pay'), { student_id: r.student_id, subscription_id: r.subscription_id, amount: r.amount, method: r.method, kind: 'refund', reference: r.reference, note: r.note });
        if (a === 'x') { if (!confirm('حذف المعاملة؟')) return; const { error } = await sb.from('transactions').delete().eq('id', r.id); error ? toast(error.message) : (toast('تم الحذف'), show('pay')); }
      } });
  },
  async codes() {
    const { data } = await sb.from('discount_codes').select('*').order('created_at', { ascending: false });
    const rows = data || [];
    dtable({ title: 'أكواد الخصم', rows, search: r => `${r.code} ${r.note || ''}`,
      filters: [{ l: 'الحالة', opts: [['a', 'مفعّل'], ['i', 'موقوف']], f: (r, v) => v === 'a' ? r.active : !r.active }],
      cols: [{ l: 'الكود', v: r => `<b>${esc(r.code)}</b>`, s: r => r.code }, { l: 'النوع', v: r => r.kind === 'percent' ? 'نسبة' : 'مبلغ ثابت', s: r => r.kind }, { l: 'القيمة', v: r => r.kind === 'percent' ? r.value + '%' : money(r.value), s: r => +r.value }, { l: 'الاستخدام', v: r => `${r.used} / ${r.max_uses > 0 ? r.max_uses : '∞'}`, s: r => r.used }, { l: 'ينتهي', v: r => r.expires_at ? fmtDate(r.expires_at) : '-', s: r => r.expires_at || '' }, { l: 'الحالة', v: r => `<span class="tag ${r.active ? '' : 'y'}">${r.active ? 'مفعّل' : 'موقوف'}</span>`, s: r => r.active ? 1 : 0 }, { l: 'ملاحظة', v: r => esc(r.note || '-'), s: r => r.note || '' }],
      add: '<button class="btn y" id="addu">+ كود جديد</button>',
      onReady: b => b.querySelector('#addu').onclick = () => codeForm(null, () => show('codes')),
      actions: r => [['e', 'تعديل'], r.active ? ['t', 'إيقاف', 'o'] : ['t', 'تفعيل', 'y'], ['x', 'حذف', 'r']],
      onAct: async (a, r) => {
        if (a === 'e') return codeForm(r, () => show('codes'));
        if (a === 't') { const { error } = await sb.from('discount_codes').update({ active: !r.active }).eq('id', r.id); error ? toast(error.message) : (toast('تم ✓'), show('codes')); return; }
        if (a === 'x') { if (!confirm('حذف الكود؟')) return; const { error } = await sb.from('discount_codes').delete().eq('id', r.id); error ? toast(error.message) : (toast('تم الحذف'), show('codes')); }
      } });
  },
  async notifs() {
    const { data, error } = await sb.rpc('notif_batches');
    if (error) throw error;
    const rows = data || [];
    const aud = { all: 'الكل (طلاب ومدرسون)', students: 'كل الطلاب', teachers: 'كل المدرسين', user: 'مستخدم محدد' };
    root.querySelector('#pg').innerHTML = `<div class="row"><h1 style="flex:1">الإشعارات</h1><button class="btn y" id="addu">+ إشعار جديد</button></div>
    <p class="muted">الإشعارات تظهر داخل المنصة فقط (زر الجرس في الهيدر وصفحة "الإشعارات")، بدون بريد أو رسائل SMS.</p>
    <div class="tw"><table><thead><tr><th>العنوان</th><th>النص</th><th>المرسل إليه</th><th>التاريخ</th><th>المرسل</th><th>تمت القراءة</th><th></th></tr></thead><tbody>${rows.map(r => `<tr><td><b>${esc(r.title)}</b></td><td>${esc((r.body || '').slice(0, 60))}</td><td>${aud[r.audience] || esc(r.audience)}</td><td>${fmtDT(r.created_at)}</td><td>${esc(r.sender || '-')}</td><td><span class="tag ${+r.read_count ? '' : 'y'}">${r.read_count} / ${r.total}</span></td><td><button class="btn s r" data-del="${r.batch_id}">حذف</button></td></tr>`).join('') || '<tr><td colspan="7" class="muted" style="text-align:center">لا إشعارات مرسلة</td></tr>'}</tbody></table></div>`;
    $('#addu').onclick = () => notifForm(() => show('notifs'));
    $$('[data-del]').forEach(b => b.onclick = async () => {
      if (!confirm('حذف هذا الإشعار من كل المستخدمين؟')) return;
      const { error } = await sb.rpc('notif_delete', { p_batch: b.dataset.del });
      error ? toast(error.message) : (toast('تم الحذف'), show('notifs'));
    });
  },
  async reports() {
    root.querySelector('#pg').innerHTML = `<h1>التقارير</h1>
    <div class="box noprint" style="display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end">
      <div><label>التقرير</label><select id="rk" style="width:auto">${REP_KINDS.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></div>
      <div><label>من تاريخ</label><input id="rf" type="date" style="width:auto"></div>
      <div><label>إلى تاريخ</label><input id="rt" type="date" style="width:auto"></div>
      <button class="btn" id="rgo">عرض</button><button class="btn s o" id="rcsv">⬇️ تصدير Excel (CSV)</button><button class="btn s o" id="rpr">🖨️ طباعة / PDF</button>
    </div>
    <div id="rout"><p class="muted">اختر التقرير ثم اضغط عرض.</p></div>`;
    let cur = null;
    const run = async () => {
      const k = $('#rk').value; $('#rout').innerHTML = '<p class="muted">جاري التحميل...</p>';
      cur = await reportData(k, $('#rf').value, $('#rt').value);
      $('#rout').innerHTML = `<div class="box"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${cur.title}</h3><span class="tag">${cur.rows.length} صف</span></div>
      <div class="tw" style="margin-top:10px"><table><thead><tr>${cur.header.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${cur.rows.map(r => `<tr>${r.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${cur.header.length}" class="muted" style="text-align:center">لا بيانات في هذه الفترة</td></tr>`}</tbody></table></div>
      <p class="muted" style="margin:10px 0 0">${$('#rf').value || $('#rt').value ? `الفترة: ${$('#rf').value || 'البداية'} إلى ${$('#rt').value || 'الآن'}` : 'كل الفترات'}</p></div>`;
    };
    $('#rgo').onclick = run;
    $('#rcsv').onclick = () => { if (!cur) return toast('اعرض التقرير أولا'); downloadCsv(`report-${$('#rk').value}-${todayISO()}.csv`, cur.header, cur.rows); toast('تم تنزيل الملف ✓'); };
    $('#rpr').onclick = () => { if (!cur) return toast('اعرض التقرير أولا'); window.print(); };
    await run();
  },
  async tickets() {
    const { data } = await sb.from('tickets').select('*,profiles!user_id(full_name,role)').order('updated_at', { ascending: false });
    const rows = data || [];
    const cnt = k => rows.filter(r => r.status === k).length;
    dtable({ title: 'تذاكر الدعم', rows, search: r => `${r.subject} ${r.profiles?.full_name || ''}`,
      filters: [{ l: 'الحالة', opts: [['o', 'مفتوحة'], ['a', 'تم الرد'], ['c', 'مغلقة']], f: (r, v) => v === 'o' ? r.status === 'open' : v === 'a' ? r.status === 'answered' : r.status === 'closed' }],
      cols: [{ l: 'الموضوع', v: r => `<b>${esc(r.subject)}</b>`, s: r => r.subject }, { l: 'المستخدم', v: r => esc(r.profiles?.full_name || '-'), s: r => r.profiles?.full_name || '' }, { l: 'الأهمية', v: r => TK_PR[r.priority] || '', s: r => r.priority }, { l: 'الحالة', v: r => `<span class="tag ${r.status === 'open' ? 'y' : ''}">${TK_ST[r.status] || ''}</span>`, s: r => r.status }, { l: 'آخر تحديث', v: r => fmtDT(r.updated_at), s: r => r.updated_at }],
      add: `<span class="tag y">مفتوحة: ${cnt('open')}</span> <span class="tag">تم الرد: ${cnt('answered')}</span> <span class="tag">مغلقة: ${cnt('closed')}</span>`,
      actions: r => [['v', 'فتح', ''], r.status === 'closed' ? ['o', 'إعادة فتح', 'y'] : ['c', 'إغلاق', 'o'], ['x', 'حذف', 'r']],
      onAct: async (a, r) => {
        if (a === 'v') return ticketView(r, () => show('tickets'));
        if (a === 'c' || a === 'o') { const { error } = await sb.rpc('ticket_status', { p_ticket: r.id, p_status: a === 'c' ? 'closed' : 'open' }); error ? toast(error.message) : (toast('تم ✓'), show('tickets')); return; }
        if (a === 'x') { if (!confirm('حذف التذكرة نهائيًا؟')) return; const { error } = await sb.from('tickets').delete().eq('id', r.id); error ? toast(error.message) : (toast('تم الحذف'), show('tickets')); }
      } });
  }
};
function downloadCsv(name, header, rows) {
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const csv = '\uFEFF' + [header.map(q).join(','), ...rows.map(r => r.map(q).join(','))].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
}
const REP_KINDS = [['students', 'الطلاب والمدرسون'], ['enrollments', 'التسجيلات'], ['courses', 'الكورسات'], ['subs', 'الاشتراكات'], ['pay', 'المدفوعات'], ['exams', 'نتائج الامتحانات']];
async function reportData(kind, from, to) {
  const inR = d => (!from || String(d || '').slice(0, 10) >= from) && (!to || String(d || '').slice(0, 10) <= to);
  const day = d => d ? fmtDate(d) : '-';
  if (kind === 'students') {
    const [{ data: ps }, { data: en }] = await Promise.all([sb.rpc('admin_profiles'), sb.from('enrollments').select('student_id')]);
    const c = {}; (en || []).forEach(e => c[e.student_id] = (c[e.student_id] || 0) + 1);
    const rows = (ps || []).filter(p => ['student', 'teacher'].includes(p.role)).filter(p => inR(p.created_at)).map(p => [p.full_name || '', roleAr[p.role] || p.role, p.email || '', p.phone || '', p.suspended ? 'موقوف' : 'نشط', p.approved === false ? 'بانتظار الموافقة' : 'مقبول', c[p.id] || 0, day(p.created_at)]);
    return { title: 'الطلاب والمدرسون', header: ['الاسم', 'الدور', 'البريد', 'الهاتف', 'الحالة', 'الموافقة', 'عدد التسجيلات', 'تاريخ التسجيل'], rows };
  }
  if (kind === 'enrollments') {
    const { data } = await sb.from('enrollments').select('created_at,student_id,course_id,profiles!student_id(full_name),courses(title)');
    const rows = (data || []).filter(e => inR(e.created_at)).map(e => [e.profiles?.full_name || '', e.courses?.title || '', day(e.created_at)]);
    return { title: 'التسجيلات', header: ['الطالب', 'الكورس', 'التاريخ'], rows };
  }
  if (kind === 'courses') {
    const [{ data: cs }, { data: ls }, { data: en }] = await Promise.all([sb.from('courses').select('id,title,price,status,created_at,profiles!teacher_id(full_name)'), sb.from('lessons').select('course_id'), sb.from('enrollments').select('course_id')]);
    const lc = {}, ec = {}; (ls || []).forEach(l => lc[l.course_id] = (lc[l.course_id] || 0) + 1); (en || []).forEach(e => ec[e.course_id] = (ec[e.course_id] || 0) + 1);
    const rows = (cs || []).filter(c => inR(c.created_at)).map(c => [c.title, c.profiles?.full_name || '', +c.price > 0 ? c.price + ' ج.م' : 'مجاني', stAr[c.status] || c.status, lc[c.id] || 0, ec[c.id] || 0, day(c.created_at)]);
    return { title: 'الكورسات', header: ['الكورس', 'المدرس', 'السعر', 'الحالة', 'عدد الدروس', 'عدد التسجيلات', 'تاريخ الإنشاء'], rows };
  }
  if (kind === 'subs') {
    const { data } = await sb.from('subscriptions').select('*,profiles!student_id(full_name),courses(title)').order('created_at', { ascending: false });
    const rows = (data || []).filter(x => inR(x.created_at)).map(x => [x.profiles?.full_name || '', x.courses?.title || 'كل الكورسات', x.plan || '-', day(x.start_date), x.end_date ? day(x.end_date) : 'مفتوح', +x.amount, subAr[subSt(x)] || '', x.code || '']);
    return { title: 'الاشتراكات', header: ['الطالب', 'الكورس', 'الخطة', 'من', 'إلى', 'المبلغ', 'الحالة', 'كود الخصم'], rows };
  }
  if (kind === 'pay') {
    const { data } = await sb.from('transactions').select('*,profiles!student_id(full_name)').order('created_at', { ascending: false });
    const rows = (data || []).filter(x => inR(x.created_at)).map(x => [day(x.created_at), x.profiles?.full_name || '', x.kind === 'refund' ? 'استرداد' : 'دفعة', +x.amount, payMethodAr[x.method] || x.method, x.reference || '', x.note || '']);
    return { title: 'المدفوعات', header: ['التاريخ', 'الطالب', 'النوع', 'المبلغ', 'الطريقة', 'المرجع', 'ملاحظة'], rows };
  }
  const { data: at } = await sb.from('exam_attempts').select('*,profiles!student_id(full_name),exams(title)').order('started_at', { ascending: false });
  const rows = (at || []).filter(a => a.submitted_at).filter(a => inR(a.submitted_at)).map(a => [a.profiles?.full_name || '', a.exams?.title || '', a.score, a.total, a.total ? Math.round(a.score / a.total * 100) + '%' : '-', a.passed ? 'ناجح' : 'راسب', day(a.submitted_at)]);
  return { title: 'نتائج الامتحانات', header: ['الطالب', 'الامتحان', 'الدرجة', 'من', 'النسبة', 'النتيجة', 'تاريخ التسليم'], rows };
}
async function ticketView(t, done) {
  const { data } = await sb.from('ticket_messages').select('*').eq('ticket_id', t.id).order('created_at');
  const body = (data || []).map(m => `<div class="box" style="margin:8px 0;${m.author_role === 'admin' ? 'border-inline-start:4px solid var(--p)' : ''}"><div class="row" style="justify-content:space-between"><b>${m.author_role === 'admin' ? 'الدعم الفني' : 'المستخدم'}</b><span class="muted">${fmtDT(m.created_at)}</span></div><p style="white-space:pre-wrap;margin:8px 0 0">${esc(m.body)}</p></div>`).join('');
  modal(`<h2>${esc(t.subject)}</h2><div class="muted">${esc(t.profiles?.full_name || '')} · ${TK_PR[t.priority] || ''} · ${TK_ST[t.status] || ''}</div><div style="max-height:340px;overflow:auto;margin:10px 0">${body || '<p class="muted">لا رسائل.</p>'}</div>${t.status === 'closed' ? '<p class="muted">التذكرة مغلقة.</p>' : '<label>رد الإدارة</label><textarea id="tvr" rows="3"></textarea><button class="btn" id="tvs">إرسال الرد</button>'}`, (o, close) => {
    const s = o.querySelector('#tvs'); if (!s) return;
    s.onclick = async () => { const v = o.querySelector('#tvr').value.trim(); if (!v) return toast('اكتب الرد'); const { error } = await sb.rpc('ticket_reply', { p_ticket: t.id, p_body: v }); if (error) return toast(error.message); toast('تم إرسال الرد ✓'); close(); done(); };
  });
}
function notifForm(done) {
  modal(`<h2>إشعار جديد</h2>
  <label>المرسل إليه</label><select id="na"><option value="all">الكل (طلاب ومدرسون)</option><option value="students">كل الطلاب</option><option value="teachers">كل المدرسين</option><option value="user">مستخدم محدد</option></select>
  <div id="nuw" style="display:none"><label>المستخدم</label><select id="nu"><option value="">جاري التحميل...</option></select></div>
  <label>العنوان</label><input id="nt" placeholder="مثال: صيانة مؤقتة الليلة">
  <label>النص</label><textarea id="nb" rows="4"></textarea>
  <label>رابط داخل المنصة (اختياري)</label><input id="nl" dir="ltr" placeholder="#/courses">
  <p class="muted">يظهر للمستخدم في جرس الإشعارات فورًا عند فتح الموقع.</p>
  <button class="btn" id="nsv" style="margin-top:12px">إرسال</button>`, (o, close) => {
    const sel = o.querySelector('#na'), uw = o.querySelector('#nuw'), us = o.querySelector('#nu');
    let loaded = false;
    sel.onchange = async () => {
      uw.style.display = sel.value === 'user' ? '' : 'none';
      if (sel.value !== 'user' || loaded) return;
      loaded = true;
      const { data } = await sb.from('profiles').select('id,full_name,role').in('role', ['student', 'teacher']).order('full_name');
      us.innerHTML = (data || []).map(p => `<option value="${p.id}">${esc(p.full_name)} (${roleAr[p.role] || p.role})</option>`).join('') || '<option value="">لا مستخدمين</option>';
    };
    o.querySelector('#nsv').onclick = async () => {
      const title = o.querySelector('#nt').value.trim();
      if (!title) return toast('اكتب عنوان الإشعار');
      if (sel.value === 'user' && !us.value) return toast('اختر المستخدم');
      const { error } = await sb.rpc('notif_send', { p_title: title, p_body: o.querySelector('#nb').value.trim(), p_audience: sel.value, p_user: sel.value === 'user' ? us.value : null, p_link: o.querySelector('#nl').value.trim() });
      if (error) return toast(error.message);
      toast('تم إرسال الإشعار ✓'); close(); done();
    };
  });
}
const money = n => (+n || 0).toLocaleString('ar-EG', { maximumFractionDigits: 2 }) + ' ج.م';
const payMethodAr = { cash: 'نقدي', wallet: 'محفظة إلكترونية', bank: 'تحويل بنكي', other: 'أخرى' };
const subAr = { active: 'نشط', stopped: 'موقوف', expired: 'منتهي' };
const subSt = s => s.status === 'stopped' ? 'stopped' : (s.end_date && new Date(s.end_date + 'T23:59:59') < new Date() ? 'expired' : 'active');
const todayISO = () => new Date().toISOString().slice(0, 10);
async function finData() {
  const [a, b, c, d] = await Promise.all([
    sb.from('profiles').select('id,full_name,role').eq('role', 'student').order('full_name'),
    sb.from('courses').select('id,title').order('title'),
    sb.from('subscriptions').select('*').order('created_at', { ascending: false }),
    sb.from('transactions').select('*').order('created_at', { ascending: false })
  ]);
  return { ps: a.data || [], cs: b.data || [], subs: c.data || [], trx: d.data || [] };
}
function genCode() { const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', r = new Uint32Array(8); crypto.getRandomValues(r); return [...r].map(x => a[x % a.length]).join(''); }
function codeForm(d, done) {
  const isNew = !d;
  modal(`<h2>${isNew ? 'كود خصم جديد' : 'تعديل الكود'}</h2>
  <label>الكود${isNew ? ' (يتولد تلقائيًا)' : ''}</label>${isNew ? `<div class="row"><input id="cc" value="${genCode()}" dir="ltr" readonly style="flex:1"><button type="button" class="btn o s" id="cgen">🔄 كود جديد</button></div>` : `<input id="cc" value="${esc(d?.code || '')}" dir="ltr" placeholder="SUMMER10">`}
  <div class="two"><div><label>النوع</label><select id="ck"><option value="percent" ${d?.kind === 'percent' ? 'selected' : ''}>نسبة %</option><option value="fixed" ${d?.kind === 'fixed' ? 'selected' : ''}>مبلغ ثابت</option></select></div><div><label>القيمة</label><input id="cv" type="number" min="0" step="0.01" value="${d ? +d.value : ''}"></div></div>
  <div class="two"><div><label>أقصى عدد استخدامات (0 = بلا حد)</label><input id="cm" type="number" min="0" value="${d ? d.max_uses : 0}"></div><div><label>ينتهي في (اختياري)</label><input id="ce" type="date" value="${d?.expires_at || ''}"></div></div>
  <label>ملاحظة</label><input id="cn" value="${esc(d?.note || '')}">
  <label><input type="checkbox" id="ca" ${!d || d.active ? 'checked' : ''} style="width:auto;margin:0 0 0 6px">مفعّل</label>
  <button class="btn" id="csv" style="margin-top:12px">حفظ</button>`, (o, close) => {
    const gb = o.querySelector('#cgen'); if (gb) gb.onclick = () => { o.querySelector('#cc').value = genCode(); };
    o.querySelector('#csv').onclick = async () => {
      const code = o.querySelector('#cc').value.trim().toUpperCase();
      const val = +o.querySelector('#cv').value;
      if (!code) return toast('اكتب الكود');
      if (!(val > 0)) return toast('اكتب القيمة');
      if (o.querySelector('#ck').value === 'percent' && val > 100) return toast('النسبة لا تزيد عن 100');
      const row = { code, kind: o.querySelector('#ck').value, value: val, max_uses: Math.max(0, +o.querySelector('#cm').value || 0), expires_at: o.querySelector('#ce').value || null, active: o.querySelector('#ca').checked, note: o.querySelector('#cn').value.trim() };
      if (isNew) row.created_by = me.id;
      let { error } = isNew ? await sb.from('discount_codes').insert(row) : await sb.from('discount_codes').update(row).eq('id', d.id);
      if (error && isNew && /duplicate|unique/i.test(error.message)) { row.code = genCode(); o.querySelector('#cc').value = row.code; ({ error } = await sb.from('discount_codes').insert(row)); }
      if (error) return toast(error.message);
      toast('تم الحفظ ✓'); close(); done();
    };
  });
}
function subForm(s, ps, cs, done) {
  const isNew = !s;
  modal(`<h2>${isNew ? 'اشتراك يدوي' : 'تعديل الاشتراك'}</h2>
  <label>الطالب</label><select id="ss">${ps.map(p => `<option value="${p.id}" ${s && s.student_id === p.id ? 'selected' : ''}>${esc(p.full_name)}</option>`).join('') || '<option value="">لا طلاب</option>'}</select>
  <label>الكورس (اختياري: بدون اختيار = كل الكورسات)</label><select id="sc"><option value="">كل الكورسات</option>${cs.map(c => `<option value="${c.id}" ${s && s.course_id === c.id ? 'selected' : ''}>${esc(c.title)}</option>`).join('')}</select>
  <label>اسم الخطة</label><input id="sp" value="${esc(s?.plan || '')}" placeholder="مثال: اشتراك شهري">
  <div class="two"><div><label>من</label><input id="sd" type="date" value="${s?.start_date || todayISO()}"></div><div><label>إلى (اتركه فاضي = مفتوح)</label><input id="se" type="date" value="${s?.end_date || ''}"></div></div>
  <div class="two"><div><label>المبلغ</label><input id="sa" type="number" min="0" step="0.01" value="${s ? +s.amount : 0}"></div><div><label>ملاحظة</label><input id="sn" value="${esc(s?.note || '')}"></div></div>
  <label>كود خصم (اختياري)</label><div class="row"><input id="sco" value="${esc(s?.code || '')}" dir="ltr"><button type="button" class="btn s o" id="sap">تطبيق</button></div><div id="sinfo" class="muted"></div>
  <button class="btn" id="sv" style="margin-top:12px">حفظ</button>`, (o, close) => {
    const ap = o.querySelector('#sap');
    if (ap) ap.onclick = async () => {
      const code = (o.querySelector('#sco').value || '').trim().toUpperCase(); const base = +o.querySelector('#sa').value || 0;
      const inf = o.querySelector('#sinfo');
      if (!code) { inf.textContent = ''; return; }
      const { data: cd } = await sb.from('discount_codes').select('*').eq('code', code).maybeSingle();
      if (!cd) { inf.textContent = 'الكود غير موجود'; return; }
      if (!cd.active) { inf.textContent = 'الكود موقوف'; return; }
      if (cd.expires_at && new Date(cd.expires_at + 'T23:59:59') < new Date()) { inf.textContent = 'انتهت صلاحية الكود'; return; }
      if (cd.max_uses > 0 && cd.used >= cd.max_uses) { inf.textContent = 'انتهى عدد استخدامات الكود'; return; }
      const off = cd.kind === 'percent' ? Math.round(base * cd.value) / 100 : +cd.value;
      const fin = Math.max(0, base - off);
      o.querySelector('#sa').value = fin;
      inf.textContent = `الخصم ${money(off)} — الإجمالي بعد الخصم ${money(fin)}`;
    };
    o.querySelector('#sv').onclick = async () => {
      const row = { student_id: o.querySelector('#ss').value, course_id: o.querySelector('#sc').value || null, plan: o.querySelector('#sp').value.trim(), start_date: o.querySelector('#sd').value || todayISO(), end_date: o.querySelector('#se').value || null, amount: +o.querySelector('#sa').value || 0, note: o.querySelector('#sn').value.trim() };
      if (!row.student_id) return toast('اختر الطالب');
      row.code = (o.querySelector('#sco').value || '').trim().toUpperCase();
      if (isNew) row.created_by = me.id;
      const { error } = isNew ? await sb.from('subscriptions').insert(row) : await sb.from('subscriptions').update(row).eq('id', s.id);
      if (error) return toast(error.message);
      if (isNew && row.code) { const { data: cd } = await sb.from('discount_codes').select('id,used').eq('code', row.code).maybeSingle(); if (cd) await sb.from('discount_codes').update({ used: cd.used + 1 }).eq('id', cd.id); }
      toast('تم الحفظ ✓'); close(); done();
    };
  });
}
function trxForm(ps, subs, done, base) {
  const r = base || {};
  modal(`<h2>${r.kind === 'refund' ? 'تسجيل استرداد' : 'تسجيل دفعة'}</h2>
  <label>الطالب</label><select id="ts">${ps.map(p => `<option value="${p.id}" ${r.student_id === p.id ? 'selected' : ''}>${esc(p.full_name)}</option>`).join('') || '<option value="">لا طلاب</option>'}</select>
  <label>الاشتراك (اختياري)</label><select id="tb"><option value="">بدون اشتراك</option>${subs.map(s => `<option value="${s.id}" ${r.subscription_id === s.id ? 'selected' : ''}>${esc((ps.find(p => p.id === s.student_id) || {}).full_name || '-')} · ${esc(s.plan || 'اشتراك')} · ${s.end_date ? fmtDate(s.end_date) : 'مفتوح'}</option>`).join('')}</select>
  <div class="two"><div><label>المبلغ</label><input id="ta" type="number" min="0" step="0.01" value="${r.amount ?? ''}"></div><div><label>طريقة الدفع</label><select id="tm">${Object.entries(payMethodAr).map(([k, v]) => `<option value="${k}" ${r.method === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div></div>
  <label>رقم الإيصال / المرجع</label><input id="tr" value="${esc(r.reference || '')}">
  <label>ملاحظة</label><input id="tn" value="${esc(r.note || '')}">
  <button class="btn" id="tv" style="margin-top:12px">حفظ</button>`, (o, close) => {
    o.querySelector('#tv').onclick = async () => {
      const amt = +o.querySelector('#ta').value;
      if (!o.querySelector('#ts').value) return toast('اختر الطالب');
      if (!(amt > 0)) return toast('اكتب المبلغ');
      const row = { student_id: o.querySelector('#ts').value, subscription_id: o.querySelector('#tb').value || null, kind: r.kind === 'refund' ? 'refund' : 'payment', amount: amt, method: o.querySelector('#tm').value, reference: o.querySelector('#tr').value.trim(), note: o.querySelector('#tn').value.trim(), created_by: me.id };
      const { error } = await sb.from('transactions').insert(row);
      if (error) return toast(error.message);
      toast('تم التسجيل ✓'); close(); done();
    };
  });
}
async function show(k) {
  cur = k; location.hash = k;
  $$('.side a[data-k]').forEach(a => a.classList.toggle('on', a.dataset.k === k));
  const pg = root.querySelector('#pg');
  let wait = 0;
  let rendered = false;
  const mo = new MutationObserver(() => { rendered = true; clearTimeout(wait); mo.disconnect(); if (pg) { pg.style.minHeight = ''; pg.style.pointerEvents = ''; } });
  if (pg) { mo.observe(pg, { childList: true }); pg.style.pointerEvents = 'none'; }
  wait = setTimeout(() => { mo.disconnect(); if (!rendered && pg) { pg.style.minHeight = pg.offsetHeight + 'px'; pg.innerHTML = '<p class="muted">جاري التحميل...</p>'; } }, 700);
  try { await pages[k](); } catch (e) { mo.disconnect(); clearTimeout(wait); if (pg) pg.innerHTML = '<p>حصل خطأ: ' + esc(e.message) + '</p>'; console.error(e); } finally { if (pg) { pg.style.minHeight = ''; pg.style.pointerEvents = ''; } }
}
function shell() {
  root.innerHTML = `<div class="shell"><aside class="side"><div class="sbh"><span class="lg">🎓</span> ${esc(S.name || "منصة تعلّم")}<small>لوحة الإدارة</small></div>${SECTIONS.filter(([k]) => can(k)).map(([k, l]) => k === 'sep' ? `<div class="sepl">${l}</div>` : `<a data-k="${k}">${l}</a>`).join('')}<a href="index.html" target="_blank">↗ فتح الموقع</a><a href="index.html#/profile">👤 الملف الشخصي</a><a id="lo">🚪 تسجيل الخروج</a></aside><div class="mw"><div class="tb"><div class="hs2"><button aria-label="بحث">🔍</button><input id="sq" placeholder="ابحث في الأقسام"></div><span class="adm-bell" id="abw"><button id="abb" aria-label="الإشعارات" title="الإشعارات">🔔<i id="abc" style="display:none"></i></button><div id="abm" style="display:none"></div></span><span class="adm-u">👤 ${esc(me.full_name || "الأدمن")}</span></div><section class="cont" id="pg"></section></div></div>`;
  $$('.side a[data-k]').forEach(a => a.onclick = () => show(a.dataset.k));
  $('#sq').oninput = e => { const v = e.target.value.trim(); $$('.side a[data-k]').forEach(a => a.style.display = !v || a.innerText.includes(v) ? '' : 'none'); };
  $('#lo').onclick = async () => { await sb.auth.signOut(); boot(); };
  const abLoad = async () => { const { data } = await sb.from('notifications').select('id,title,body,link,created_at,read_at').eq('user_id', me.id).order('created_at', { ascending: false }).limit(20); const r = data || [], nw = r.filter(x => !x.read_at).length; const c = $('#abc'); c.textContent = nw > 99 ? '99+' : nw; c.style.display = nw ? '' : 'none'; return r; };
  const abGo = (l, t) => { const m = /admin\.html#(\w+)/.exec(l || ''); if (m && pages[m[1]]) show(m[1]); else if (l === 'admin.html') show(/^رسالة جديدة/.test(t || '') ? 'msgs' : 'tickets'); else if (l) location.href = l.startsWith('#') ? 'index.html' + l : l; };
  $('#abb').onclick = async e => { e.stopPropagation(); const m = $('#abm'); if (m.style.display !== 'none') { m.style.display = 'none'; return; } const r = await abLoad(); m.innerHTML = `<div class="abh"><b>الإشعارات</b>${r.some(x => !x.read_at) ? '<a id="abr">تعليم الكل كمقروء</a>' : ''}</div>` + (r.length ? r.map(n => `<div class="abi ${n.read_at ? '' : 'nw'}" data-n="${n.id}" data-l="${esc(n.link || '')}"><b>${esc(n.title)}</b>${n.body ? `<div class="muted">${esc(n.body.slice(0, 90))}</div>` : ''}<small class="muted">${fmtDT(n.created_at)}</small></div>`).join('') : '<p class="muted" style="padding:14px;text-align:center">لا إشعارات بعد.</p>'); m.style.display = ''; const ar = $('#abr'); if (ar) ar.onclick = async () => { await sb.from('notifications').update({ read_at: new Date().toISOString() }).eq('user_id', me.id).is('read_at', null); m.style.display = 'none'; abLoad(); }; $$('.abi', m).forEach(d => d.onclick = async () => { await sb.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', d.dataset.n); m.style.display = 'none'; abLoad(); abGo(d.dataset.l, d.querySelector('b').textContent); }); };
  document.addEventListener('click', e => { const m = $('#abm'); if (m && !e.target.closest('#abw')) m.style.display = 'none'; });
  abLoad(); setInterval(() => { if (document.getElementById('abc')) abLoad(); }, 60000);
  const k = location.hash.slice(1); show(pages[k] && can(k) ? k : 'overview');
}
function login(msg = '') {
  root.innerHTML = `<div class="afm"><h1>دخول الإدارة</h1>${msg ? `<p style="color:#d92d20">${msg}</p>` : ''}<div class="fl"><label for="em">البريد الإلكتروني</label><input id="em" type="email"></div><div class="fl"><label for="pw">كلمة المرور</label><input id="pw" type="password"></div><button class="btn big2" id="ok">دخول</button><p><a href="index.html">← العودة للموقع</a></p></div>`;
  $('#ok').onclick = async () => { const { error } = await sb.auth.signInWithPassword({ email: $('#em').value.trim(), password: $('#pw').value }); if (error) toast(error.message); else boot(); };
}
async function boot() {
  try { await loadSettings(); me = await getMe(); } catch (e) { console.error(e); }
  if (!me) return login();
  if (!['admin', 'supervisor'].includes(me.role) || me.suspended) { await sb.auth.signOut(); return login('هذا الحساب ليس له صلاحية الدخول للوحة الإدارة.'); }
  shell();
}
boot();
