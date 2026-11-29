// Homework: staff (teacher/admin) and student views
const hwDate = d => d ? new Date(d).toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' }) : 'بدون موعد';
const HW_OK = /^(image\/(jpeg|png|webp|gif|heic|heif)|application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document)$/;
async function hwUpload(f, kind) {
  const ext = (f.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'bin';
  const okType = HW_OK.test(f.type) || /\.(jpe?g|png|webp|gif|heic|heif|pdf|docx?)$/i.test(f.name);
  if (!okType) { toast('الملف لازم يكون صورة أو PDF أو Word'); return null; }
  if (f.size > 10 * 1024 * 1024) { toast('الحد الأقصى للملف 10 ميجا'); return null; }
  const path = `${kind}/${me.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await sb.storage.from('hwfiles').upload(path, f, { cacheControl: '3600', contentType: f.type || 'application/octet-stream' });
  if (error) { toast('تعذّر رفع الملف'); return null; }
  return 'private:' + path;
}
const hwRm = u => (u && /^private:/.test(u)) ? sb.storage.from('hwfiles').remove([u.slice(8)]).catch(() => { }) : Promise.resolve();
const hwFile = (u, n) => u ? `<a class="btn s o" href="#" data-hwf="${esc(String(u).slice(8))}" target="_blank" rel="noopener">📎 ${esc(n || 'الملف المرفق')}</a>` : '';
function hwScan(root) { $$('a[data-hwf]:not([data-ok])', root).forEach(a => { a.dataset.ok = 1; sb.storage.from('hwfiles').createSignedUrl(a.dataset.hwf, 7200).then(r => { if (r.data && r.data.signedUrl) a.href = r.data.signedUrl; }); }); }
async function hwStaff(box, view) {
  const all = me.role !== 'teacher';
  const cq = sb.from('courses').select('id,title').order('title'); if (!all) cq.eq('teacher_id', me.id);
  const { data: courses } = await cq; const cn = id => ((courses || []).find(c => c.id === id) || {}).title || '-';
  if (view && view.id) {
    const h = view; const { data: subs } = await sb.from('homework_submissions').select('*,profiles!student_id(full_name)').eq('homework_id', h.id).order('submitted_at', { ascending: false });
    box.innerHTML = `<div class="row" style="margin-bottom:12px"><button class="btn s o" id="hb">← رجوع</button><h2 style="margin:0">${esc(h.title)}</h2></div><p class="muted">${esc(cn(h.course_id))} · الدرجة العظمى ${h.max_score} · التسليم: ${hwDate(h.due_at)}</p>
    ${(subs || []).map(s => `<div class="box" data-s="${s.id}"><div class="row"><b style="flex:1">${esc((s.profiles || {}).full_name || 'طالب')}</b><span class="muted">${hwDate(s.submitted_at)}</span>${s.late ? '<span class="tag y">متأخر</span>' : ''}${s.graded_at ? '<span class="tag">تم التصحيح</span>' : ''}</div>
    <p style="white-space:pre-wrap">${esc(s.content)}</p>${s.file_url ? `<p>${hwFile(s.file_url, s.file_name)}</p>` : ''}<div class="row"><input type="number" class="gs" style="max-width:110px" min="0" max="${h.max_score}" step="0.5" placeholder="الدرجة" value="${s.score ?? ''}"><input class="gf" style="flex:1" placeholder="ملاحظات للطالب" value="${esc(s.feedback || '')}"><button class="btn s gsave">حفظ</button></div></div>`).join('') || '<div class="box muted">لا توجد تسليمات بعد.</div>'}`;
    hwScan(box); $('#hb', box).onclick = () => hwStaff(box);
    $$('.gsave', box).forEach(b => b.onclick = async () => {
      const c = b.closest('[data-s]'); const v = c.querySelector('.gs').value; if (v === '') return toast('اكتب الدرجة');
      if (+v < 0 || +v > +h.max_score) return toast('الدرجة خارج الحد المسموح');
      const { error } = await sb.from('homework_submissions').update({ score: +v, feedback: c.querySelector('.gf').value, graded_at: new Date().toISOString() }).eq('id', c.dataset.s);
      if (error) return toast(error.message); toast('تم الحفظ ✓'); hwStaff(box, h);
    }); return;
  }
  const { data: hs } = await sb.from('homework').select('*,homework_submissions(id,graded_at)').order('created_at', { ascending: false });
  box.innerHTML = `<div class="row" style="justify-content:space-between;margin-bottom:12px"><h1 style="margin:0">الواجبات</h1><button class="btn" id="hnew">+ واجب جديد</button></div>
  <div class="tw"><table><tr><th>العنوان</th><th>الكورس</th><th>موعد التسليم</th><th>الدرجة</th><th>التسليمات</th><th>الحالة</th><th></th></tr>${(hs || []).map(h => { const n = (h.homework_submissions || []).length, g = (h.homework_submissions || []).filter(x => x.graded_at).length; return `<tr><td>${esc(h.title)}</td><td>${esc(cn(h.course_id))}</td><td>${hwDate(h.due_at)}</td><td>${h.max_score}</td><td>${n} (مصحح ${g})</td><td><span class="tag ${h.status === 'published' ? '' : 'y'}">${h.status === 'published' ? 'منشور' : 'مسودة'}</span></td><td><button class="btn s" data-v="${h.id}">التسليمات</button> <button class="btn s o" data-e="${h.id}">تعديل</button> <button class="btn s red" data-d="${h.id}">حذف</button></td></tr>`; }).join('') || '<tr><td colspan="7" class="muted" style="text-align:center">لا توجد واجبات بعد</td></tr>'}</table></div>`;
  const edit = h => {
    h = h || {}; const dv = h.due_at ? new Date(new Date(h.due_at).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
    xmodal(`<h2>${h.id ? 'تعديل الواجب' : 'واجب جديد'}</h2><label>العنوان</label><input id="ht" value="${esc(h.title || '')}"><label>الكورس</label><select id="hc">${(courses || []).map(c => `<option value="${c.id}" ${c.id === h.course_id ? 'selected' : ''}>${esc(c.title)}</option>`).join('')}</select>
    <label>تعليمات الواجب</label><textarea id="hd" rows="4">${esc(h.description || '')}</textarea><div class="two"><div><label>موعد التسليم (اختياري)</label><input type="datetime-local" id="hdue" value="${dv}"></div><div><label>الدرجة العظمى</label><input type="number" id="hm" value="${h.max_score || 10}" min="1"></div></div>
    <label>ملف أو صورة مرفقة (اختياري، حتى 10 ميجا: صورة أو PDF أو Word)</label><input type="file" id="hf" accept="image/*,.pdf,.doc,.docx">${h.file_url ? `<div class="row" style="margin-top:6px">${hwFile(h.file_url, h.file_name)}<label style="margin:0"><input type="checkbox" id="hfrm" style="width:auto;margin:0 0 0 6px">إزالة الملف الحالي</label></div>` : ''}<label>الحالة</label><select id="hst"><option value="draft" ${h.status !== 'published' ? 'selected' : ''}>مسودة</option><option value="published" ${h.status === 'published' ? 'selected' : ''}>منشور للطلاب</option></select><button class="btn" id="hsave" style="margin-top:14px">حفظ</button>`, (o, close) => {
      o.querySelector('#hsave').onclick = async () => {
        const t = o.querySelector('#ht').value.trim(); if (!t) return toast('اكتب العنوان'); if (!o.querySelector('#hc').value) return toast('اختر الكورس');
        const row = { title: t, course_id: o.querySelector('#hc').value, description: o.querySelector('#hd').value, due_at: o.querySelector('#hdue').value ? new Date(o.querySelector('#hdue').value).toISOString() : null, max_score: +o.querySelector('#hm').value || 10, status: o.querySelector('#hst').value };
        const fi = o.querySelector('#hf').files[0], rmf = o.querySelector('#hfrm') && o.querySelector('#hfrm').checked;
        if (fi) { toast('جاري رفع الملف...'); const u = await hwUpload(fi, 'hw'); if (!u) return; row.file_url = u; row.file_name = fi.name; } else if (rmf) { row.file_url = null; row.file_name = null; }
        const { error } = h.id ? await sb.from('homework').update(row).eq('id', h.id) : await sb.from('homework').insert(row);
        if (error) { if (fi) hwRm(row.file_url); return toast(error.message); }
        if ((fi || rmf) && h.file_url) hwRm(h.file_url);
        close(); hwStaff(box);
      };
      hwScan(o);
    });
  };
  $('#hnew', box).onclick = () => edit();
  $$('[data-e]', box).forEach(b => b.onclick = () => edit(hs.find(x => x.id === b.dataset.e)));
  $$('[data-v]', box).forEach(b => b.onclick = () => hwStaff(box, hs.find(x => x.id === b.dataset.v)));
  $$('[data-d]', box).forEach(b => b.onclick = async () => { if (!confirm('حذف الواجب وكل تسليماته؟')) return; const hh = hs.find(x => x.id === b.dataset.d), { data: fs } = await sb.from('homework_submissions').select('file_url').eq('homework_id', b.dataset.d); const { error } = await sb.from('homework').delete().eq('id', b.dataset.d); if (!error) { hwRm(hh && hh.file_url); (fs || []).forEach(x => hwRm(x.file_url)); } if (error) return toast(error.message); hwStaff(box); });
}
async function hwStudent(box) {
  const { data: hs } = await sb.from('homework').select('*,courses(title)').eq('status', 'published').order('created_at', { ascending: false });
  const { data: ss } = await sb.from('homework_submissions').select('*').eq('student_id', me.id); const by = Object.fromEntries((ss || []).map(s => [s.homework_id, s]));
  box.innerHTML = `<h1>الواجبات</h1>${(hs || []).map(h => { const s = by[h.id]; return `<div class="box" data-h="${h.id}"><div class="row"><b style="flex:1">${esc(h.title)}</b><span class="muted">${esc((h.courses || {}).title || '')}</span>${s && s.graded_at ? `<span class="tag">${s.score}/${h.max_score}</span>` : s ? '<span class="tag y">تم التسليم</span>' : '<span class="tag y">لم يتم التسليم</span>'}</div>
    <p style="white-space:pre-wrap">${esc(h.description || '')}</p>${h.file_url ? `<p>${hwFile(h.file_url, h.file_name)}</p>` : ''}<p class="muted">موعد التسليم: ${hwDate(h.due_at)}${h.due_at && new Date() > new Date(h.due_at) ? ' (انتهى الموعد، التسليم يُسجَّل متأخرًا)' : ''}</p>
    ${s && s.graded_at ? `<div class="box" style="background:#f4fff4"><b>الدرجة: ${s.score} من ${h.max_score}</b>${s.feedback ? `<p>${esc(s.feedback)}</p>` : ''}<p style="white-space:pre-wrap" class="muted">إجابتك: ${esc(s.content)}</p>${s.file_url ? `<p>${hwFile(s.file_url, s.file_name)}</p>` : ''}</div>` : `<textarea rows="4" class="hans" placeholder="اكتب إجابتك هنا">${esc(s ? s.content : '')}</textarea>${s && s.file_url ? `<p>${hwFile(s.file_url, s.file_name)}</p>` : ''}<label class="muted">إرفاق ملف أو صورة (اختياري، حتى 10 ميجا: صورة أو PDF أو Word)${s && s.file_url ? ' - اختيار ملف جديد يستبدل الحالي' : ''}</label><input type="file" class="hfile" accept="image/*,.pdf,.doc,.docx"><button class="btn s hsend" style="margin-top:8px">${s ? 'تعديل التسليم' : 'تسليم الواجب'}</button>`}</div>`; }).join('') || '<div class="box muted">لا توجد واجبات حاليًا.</div>'}`;
  hwScan(box);
  $$('.hsend', box).forEach(b => b.onclick = async () => {
    const c = b.closest('[data-h]'), txt = c.querySelector('.hans').value.trim(), f = c.querySelector('.hfile').files[0];
    const id = c.dataset.h, s = by[id]; if (!txt && !f && !(s && s.file_url)) return toast('اكتب إجابتك أو أرفق ملفًا');
    let fu = s ? s.file_url : null, fn = s ? s.file_name : null;
    if (f) { b.disabled = true; toast('جاري رفع الملف...'); const u = await hwUpload(f, 'sub'); if (!u) { b.disabled = false; return; } if (fu) hwRm(fu); fu = u; fn = f.name; }
    const { error } = s ? await sb.from('homework_submissions').update({ content: txt, file_url: fu, file_name: fn }).eq('id', s.id) : await sb.from('homework_submissions').insert({ homework_id: id, student_id: me.id, content: txt, file_url: fu, file_name: fn });
    if (error) { b.disabled = false; return toast(error.message); } toast('تم التسليم ✓'); hwStudent(box);
  });
}
