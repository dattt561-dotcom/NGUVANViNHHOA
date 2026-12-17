/* ========== CLASSES ========== */
function renderClasses(){
    if(!isTeacherRole())return;
    const visible=getVisibleClasses();
    const subtitle=document.getElementById('classesSubtitle');if(subtitle)subtitle.innerText=isSuperAdmin()?'Admin — thấy toàn bộ lớp.':'Các lớp bạn sở hữu hoặc được phân công.';
    const ts=getAllTeachers();const tSel=document.getElementById('cmTeacherSelect');
    if(tSel){tSel.innerHTML='<option value="">— Chọn GV —</option>'+ts.map(t=>`<option value="${t.code}" ${t.code===cmTeacherCode?'selected':''}>${escapeHtml(t.name)}</option>`).join('');tSel.classList.toggle('hidden',!isSuperAdmin());}
    const clsFiltered=isSuperAdmin()?(cmTeacherCode?visible.filter(c=>c.teacherCode===cmTeacherCode):visible):visible;
    if(!cmClassId||!clsFiltered.some(c=>c.id===cmClassId))cmClassId=clsFiltered[0]?.id||null;
    const cSel=document.getElementById('cmClassSelect');if(cSel)cSel.innerHTML='<option value="">— Chọn lớp —</option>'+clsFiltered.map(c=>`<option value="${c.id}" ${c.id===cmClassId?'selected':''}>${escapeHtml(c.name)} · ${escapeHtml(c.code)}</option>`).join('');
    document.querySelectorAll('#cmTabs .tab-pill').forEach(x=>x.classList.remove('active'));
    if(cmView==='teachers'){document.getElementById('cmTab-teachers').classList.add('active');document.getElementById('cmTeachersView').classList.remove('hidden');document.getElementById('cmClassesView').classList.add('hidden');document.getElementById('cmStudentsView').classList.add('hidden');renderCmTeachers();}
    else if(cmView==='classes'){document.getElementById('cmTab-classes').classList.add('active');document.getElementById('cmTeachersView').classList.add('hidden');document.getElementById('cmClassesView').classList.remove('hidden');document.getElementById('cmStudentsView').classList.add('hidden');renderCmClasses();}
    else{document.getElementById('cmTab-students').classList.add('active');document.getElementById('cmTeachersView').classList.add('hidden');document.getElementById('cmClassesView').classList.add('hidden');document.getElementById('cmStudentsView').classList.remove('hidden');renderCmStudents();}
}
function cmTabClick(view){cmView=view;if(view==='teachers'){cmTeacherCode=null;cmClassId=null;}if(view==='classes'&&!cmTeacherCode){const t=getAllTeachers()[0];if(t)cmTeacherCode=t.code;}if(view==='students'&&!cmClassId){const c=getVisibleClasses()[0];if(c)cmClassId=c.id;}renderClasses();}
function cmPickTeacher(){const sel=document.getElementById('cmTeacherSelect');cmTeacherCode=sel.value||null;cmClassId=null;renderClasses();}
function cmPickClass(){const sel=document.getElementById('cmClassSelect');cmClassId=sel.value||null;if(cmClassId&&!isSuperAdmin())cmTeacherCode=currentUser.teacherCode;else if(cmClassId){const c=getClassById(cmClassId);if(c)cmTeacherCode=c.teacherCode;}cmView='students';renderClasses();}
function renderCmTeachers(){const ts=getAllTeachers();const g=document.getElementById('cmTeachersView');if(!ts.length){g.innerHTML='<div class="col-span-full glass-card rounded-3xl p-12 text-center"><h3 class="font-bold">Chưa có GV</h3></div>';return;}g.innerHTML=ts.map(t=>{const init=t.name.split(' ').map(n=>n[0]).slice(-2).join('').toUpperCase();return `<div class="profile-card p-5 cursor-pointer" onclick="cmView='classes';cmTeacherCode='${t.code}';cmClassId=null;renderClasses()"><div class="flex items-start justify-between gap-2 mb-3"><div class="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-700 to-cyan-500 text-white flex items-center justify-center shadow-lg font-black text-lg">${init}</div><span class="text-[10px] font-bold text-cyan-800 bg-cyan-50 border border-cyan-200 px-2 py-0.5 rounded-full font-mono">${t.code.substring(0,6)}…</span></div><h3 class="font-black">${escapeHtml(t.name)}</h3><div class="grid grid-cols-2 gap-2 pt-3 mt-3 border-t border-ink-100"><div class="text-center"><div class="text-lg font-black text-blue-700">${t.classCount}</div><div class="text-[10px] text-ink-500 uppercase font-bold">Lớp sở hữu</div></div><div class="text-center"><div class="text-lg font-black text-emerald-700">${t.studentCount}</div><div class="text-[10px] text-ink-500 uppercase font-bold">HS</div></div></div></div>`;}).join('');}
function renderCmClasses(){const cls=getVisibleClasses().filter(c=>!isSuperAdmin()||!cmTeacherCode||c.teacherCode===cmTeacherCode);const g=document.getElementById('cmClassesView');if(!cls.length){g.innerHTML='<div class="col-span-full glass-card rounded-3xl p-12 text-center"><h3 class="font-bold">Chưa có lớp được sở hữu hoặc phân công</h3></div>';return;}g.innerHTML=cls.map(c=>{const sc=getStudentsByClass(c.id).length,ac=assignmentsData.filter(a=>a.classId===c.id).length;const assigned=(classTeachersData||[]).filter(x=>x.classId===c.id).map(x=>getTeacherName(x.teacherCode));const canDel=isSuperAdmin()||(currentUser&&c.teacherCode===currentUser.teacherCode);return `<div class="profile-card p-5 cursor-pointer" onclick="cmView='students';cmClassId='${c.id}';renderClasses()"><div class="flex items-start justify-between gap-2 mb-3"><div class="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-700 to-cyan-500 text-white flex items-center justify-center shadow-lg font-black text-xl">${escapeHtml(c.name)}</div>${canDel?`<div class="flex items-center gap-1"><button type="button" onclick="event.stopPropagation();openEditClassModal('${c.id}')" class="text-blue-700 hover:bg-blue-50 border border-blue-200 text-[11px] font-bold px-2.5 py-1.5 rounded-lg" title="Sửa lớp"><i class="fa-solid fa-pen mr-1"></i>Sửa</button><button type="button" onclick="event.stopPropagation();hvDeleteClass('${c.id}')" class="text-rose-600 hover:bg-rose-50 border border-rose-200 text-[11px] font-bold px-2.5 py-1.5 rounded-lg" title="Xóa lớp"><i class="fa-solid fa-trash mr-1"></i>Xóa lớp</button></div>`:''}</div><h3 class="font-black">Lớp ${escapeHtml(c.name)}</h3><p class="text-xs text-ink-500 italic">Mã: <b class="font-mono text-blue-700">${escapeHtml(c.code)}</b></p><p class="text-[10px] text-ink-500 mt-1">GV chủ lớp: ${escapeHtml(getTeacherName(c.teacherCode))}${assigned.length?' · Phân công: '+escapeHtml([...new Set(assigned)].join(', ')):''}</p><div class="grid grid-cols-2 gap-2 pt-3 mt-3 border-t border-ink-100"><div class="text-center"><div class="text-lg font-black text-cyan-800">${sc}</div><div class="text-[10px] text-ink-500 uppercase font-bold">HS</div></div><div class="text-center"><div class="text-lg font-black text-amber-700">${ac}</div><div class="text-[10px] text-ink-500 uppercase font-bold">Bài</div></div></div></div>`;}).join('');}
var hvRosterStudentUsernames = Object.create(null);
function hvRosterStudentNameKey(value){return String(value==null?'':value).trim().replace(/[\s]+/g,' ').toLocaleLowerCase('vi');}
function renderCmStudents(){
    const c=getClassById(cmClassId);const box=document.getElementById('cmStudentsView');if(!box)return;
    if(!c||!getVisibleClassIds().includes(c.id)){box.innerHTML='<div class="glass-card rounded-3xl p-12 text-center"><p class="text-ink-400 italic">Chọn lớp bạn được phân công để xem roster.</p></div>';return;}
    const students=getStudentsByClass(c.id);const duplicateNameCounts=new Map();students.forEach(s=>{const key=hvRosterStudentNameKey(s.name);if(key)duplicateNameCounts.set(key,(duplicateNameCounts.get(key)||0)+1);});const assigned=(classTeachersData||[]).filter(x=>x.classId===c.id).map(x=>getTeacherName(x.teacherCode));
    const canManageClass=isSuperAdmin()||(currentUser&&c.teacherCode===currentUser.teacherCode);
    const lastBatch=window.hvLastImportedRoster&&window.hvLastImportedRoster.classId===c.id&&Array.isArray(window.hvLastImportedRoster.ids)&&window.hvLastImportedRoster.ids.length?window.hvLastImportedRoster:null;
    let html=`<div class="glass-card p-4 rounded-2xl mb-4 space-y-3"><div class="flex flex-wrap items-center justify-between gap-2"><div><h3 class="hero-title font-black">Lớp ${escapeHtml(c.name)} — ${escapeHtml(getTeacherName(c.teacherCode))}</h3><p class="text-xs text-ink-500">Mã: <b class="font-mono text-blue-700">${escapeHtml(c.code)}</b> · class_id: <code>${escapeHtml(c.id)}</code> · ${students.length} HS</p><p class="text-[10px] text-ink-500">Giáo viên được phân công: ${escapeHtml([...new Set(assigned)].join(', ')||'Chưa có thông tin')}</p></div><div class="flex flex-wrap items-center gap-2"><button onclick="openAddStudentModalForClass('${c.id}')" class="btn-primary text-xs font-bold px-3.5 py-2 rounded-xl"><i class="fa-solid fa-plus mr-1"></i>Thêm hồ sơ HS</button>${canManageClass?`<button type="button" onclick="hvDeleteClass('${c.id}')" class="btn-ghost text-rose-600 border border-rose-200 text-xs font-bold px-3 py-2 rounded-xl"><i class="fa-solid fa-trash mr-1"></i>Xóa lớp</button>`:''}</div></div><div class="flex flex-wrap items-center gap-2"><label class="btn-ghost text-xs font-bold px-3 py-2 rounded-xl cursor-pointer"><i class="fa-solid fa-file-arrow-up mr-1"></i>Nhập roster XLSX/CSV/Word/PDF/Ảnh<input id="cmRosterFile" type="file" accept=".xlsx,.xls,.csv,.docx,.pdf,.txt,.png,.jpg,.jpeg,.webp" class="hidden" onchange="hvRosterPreviewSelected(this,'existing','${c.id}')"></label>${lastBatch&&canManageClass?`<button type="button" onclick="hvDeleteLastImportedRoster('${c.id}')" class="btn-ghost text-amber-700 border border-amber-200 text-xs font-bold px-3 py-2 rounded-xl"><i class="fa-solid fa-rotate-left mr-1"></i>Xóa danh sách vừa thêm (${lastBatch.ids.length} HS)</button>`:''}${students.length&&canManageClass?`<button type="button" onclick="hvDeleteClassRoster('${c.id}')" class="btn-ghost text-rose-600 border border-rose-200 text-xs font-bold px-3 py-2 rounded-xl"><i class="fa-solid fa-users-slash mr-1"></i>Xóa danh sách trong lớp (${students.length})</button>`:''}<span class="text-[10px] text-ink-500">Chỉ thêm hồ sơ còn thiếu; không sửa điểm, nhận xét hoặc rubric.</span></div><div id="cmRosterPreview" class="hidden"></div></div>`;
    if(!students.length)html+='<div class="glass-card rounded-3xl p-12 text-center"><p class="text-ink-400 italic">Chưa có HS</p></div>';
    else{html+=`<div class="glass-card rounded-3xl overflow-hidden"><div class="overflow-x-auto custom-scrollbar"><table class="w-full text-xs"><thead><tr class="bg-paper-50 border-b border-ink-100 text-[10px] font-bold text-ink-500 uppercase"><th class="p-2 pl-4">Mã HS</th><th class="p-2">Họ và tên</th><th class="p-2">Tài khoản (TK & MK)</th><th class="p-2 text-center">Trạng thái</th><th class="p-2 text-center">TBM</th><th class="p-2 text-right pr-4">Thao tác</th></tr></thead><tbody>`;students.forEach(s=>{const duplicate=(duplicateNameCounts.get(hvRosterStudentNameKey(s.name))||0)>=2;const knownUsername=hvRosterStudentUsernames[String(s.id)]||s.studentUsername||s.student_username||'';const duplicateLabel=duplicate?`<small id="hv-roster-duplicate-${encodeURIComponent(s.id)}" class="ml-1 inline-flex items-center rounded-full bg-cyan-50 text-cyan-700 border border-cyan-100 px-1.5 py-0.5 text-[9px] font-semibold normal-case">${knownUsername?'@'+escapeHtml(knownUsername):'#'+escapeHtml(String(s.id).slice(-4))}</small>`:'';html+=`<tr class="border-b border-ink-100"><td class="p-2 pl-4 font-mono font-bold text-cyan-700">${escapeHtml(s.id)}</td><td class="p-2 font-bold">${escapeHtml(s.name)}${duplicateLabel}</td><td class="p-2 text-[10px]" id="hv-roster-auth-${encodeURIComponent(s.id)}">Đang kiểm tra…</td><td class="p-2 text-center" id="hv-roster-status-${encodeURIComponent(s.id)}"><span class="inline-flex px-2 py-1 rounded-full text-[9px] font-bold bg-paper-100 text-ink-500">Đang kiểm tra…</span></td><td class="p-2 text-center font-black text-emerald-700">${s.tbm??'-'}</td><td class="p-2 text-right pr-4 space-x-1"><button onclick="openEditStudentModal('${s.id}')" class="text-ink-400 hover:text-cyan-700 p-1"><i class="fa-solid fa-pen"></i></button></td></tr>`;});html+=`</tbody></table></div></div>`;}
    box.innerHTML=html;hvLoadRosterStatus(c.id);
}
var hvRosterStatusByClass=Object.create(null);
async function hvLoadRosterStatus(classId){
    try{
        const {data,error}=await SupabaseDB.client.rpc('hv_teacher_class_roster',{p_class_id:String(classId)});if(error)throw error;
        const rosterRows=Array.isArray(data)?data:[],rosterById=new Map(rosterRows.map(row=>[String(row.id),row]));
        hvRosterStatusByClass[classId]=Object.fromEntries(rosterRows.map(row=>[String(row.id),!!row.has_account]));
        const students=getStudentsByClass(classId);
        students.forEach(s=>{
            const row=rosterById.get(String(s.id))||{},active=!!row.has_account,username=String(row.student_username||'').trim();
            if(username)hvRosterStudentUsernames[String(s.id)]=username;
            const duplicate=students.filter(x=>hvRosterStudentNameKey(x.name)===hvRosterStudentNameKey(s.name)).length>=2;
            const alias=document.getElementById('hv-roster-duplicate-'+encodeURIComponent(s.id));
            if(alias&&duplicate)alias.textContent=username?'@'+username:'#'+String(s.id).slice(-4);
            const stEl=document.getElementById('hv-roster-status-'+encodeURIComponent(s.id));
            if(stEl)stEl.innerHTML=active?'<span class="inline-flex px-2 py-1 rounded-full text-[9px] font-bold bg-emerald-50 text-emerald-700">Đã kích hoạt</span>':'<span class="inline-flex px-2 py-1 rounded-full text-[9px] font-bold bg-amber-50 text-amber-700">Chưa có tài khoản</span>';
            const authEl=document.getElementById('hv-roster-auth-'+encodeURIComponent(s.id));
            if(authEl&&authEl.textContent.trim()==='Đang kiểm tra…')authEl.innerHTML=active?'<span class="font-bold text-emerald-700">TK: '+escapeHtml(username||s.name)+'</span><br><small class="text-ink-400">MK: đã thiết lập</small>':'<span class="text-ink-400">Chưa có TK</span>';
        });
    }catch(err){getStudentsByClass(classId).forEach(s=>{const stEl=document.getElementById('hv-roster-status-'+encodeURIComponent(s.id));if(stEl)stEl.innerHTML='<span class="text-ink-400 text-[9px]">Chưa xác minh</span>';});console.warn('Roster Auth status',err);}
}
function openAddClassModal(){document.getElementById('classModalTitle').innerText='Thêm lớp';document.getElementById('classModalId').value='';document.getElementById('classForm').reset();window.hvClassDraftId='C_'+Date.now()+'_'+randCode(4);window.hvRosterPendingFile=null;window.hvRosterPreview=null;const code=isSuperAdmin()?SUPER_ADMIN_CODE:(currentUser.teacherCode||'');document.getElementById('classModalTeacher').value=getTeacherName(code);document.getElementById('classModalCode').innerText='LOP-XXX-XXXX (tự sinh)';const pv=document.getElementById('classRosterPreview');if(pv){pv.innerHTML='';pv.classList.add('hidden');}openModalShell('classModal');}
function closeClassModal(){closeModalShell('classModal');window.hvRosterPendingFile=null;window.hvRosterPreview=null;}
async function handleSaveClass(e){
    e.preventDefault();const id=document.getElementById('classModalId').value;const name=document.getElementById('classModalName').value.trim();const tc=isSuperAdmin()?(currentUser.teacherCode||SUPER_ADMIN_CODE):(currentUser.teacherCode||'');
    if(!name||!tc){showToast('Thiếu tên lớp hoặc mã giáo viên.','error');return;}
    if(id){const i=classesData.findIndex(x=>x.id===id);if(i===-1)return;const upd={...classesData[i],name};const ok=await SupabaseDB.commit(()=>SupabaseDB.upsert('classes',SupabaseDB.row.classes(upd)));if(!ok)return;classesData[i]=upd;saveLocalData();showToast('Đã cập nhật lớp.','success');}
    else{
        if(classesData.some(c=>c.name.toLowerCase()===name.toLowerCase()&&c.teacherCode===tc)){showToast('Lớp cùng tên và cùng giáo viên đã tồn tại.','error');return;}
        const code='LOP-'+name.toUpperCase().replace(/\s/g,'')+'-'+randCode(4);const grade=parseInt(name.match(/\d+/)?.[0])||10;const nc={id:window.hvClassDraftId||('C_'+Date.now()),name,code,teacherCode:tc,grade,createdAt:new Date().toISOString()};
        const ok=await SupabaseDB.commit(()=>SupabaseDB.upsert('classes',SupabaseDB.row.classes(nc)));if(!ok)return;classesData.push(nc);saveLocalData();
        if(window.hvRosterPreview&&window.hvRosterPreview.classId===nc.id){await hvRosterCommitPreview();}
        showToast('Đã tạo lớp. Mã: '+code,'success');
    }
    closeClassModal();cmClassId=id||window.hvClassDraftId||cmClassId;cmTeacherCode=currentUser.teacherCode;cmView='students';renderClasses();populateClassFilterDropdowns();populateClassDropdowns();populateImportClassSelect();broadcastRT('class_updated',{});
}

/* ========== STUDENT ACCOUNTS ========== */
function regenerateStudentAccount(){pendingStudentAccount=null;showToast('Không tạo mật khẩu cấp sẵn. Học sinh tự đăng ký bằng Tên (TK) + Mật khẩu (MK) + Mã lớp.','info');}
function updateAccountPreview(){['editAccEmail','editAccPass','editAccClassCode','editAccParentCode','editAccParentPass'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});}
function exportAccountsModal(){showToast('Không còn xuất hoặc hiển thị mật khẩu. Hãy xem trạng thái đăng ký Auth trong quản lý lớp.','info');}
function renderExportAccounts(){const box=document.getElementById('exportAccountsTable');if(box)box.textContent='Học sinh tự đăng ký bằng Tên (TK) + Mật khẩu (MK) + Mã lớp. Mật khẩu không được lưu hoặc hiển thị trong hệ thống.';}
function copyAllAccounts(){showToast('Không hỗ trợ sao chép mật khẩu hoặc tài khoản cấp sẵn.','info');}

function openAddStudentModal(){document.getElementById('modalTitle').innerText='Thêm HS';document.getElementById('modalEditIndex').value='-1';document.getElementById('studentForm').reset();document.getElementById('modalTBM').value='';document.getElementById('modalHsId').readOnly=false;document.getElementById('modalHsId').value='HS'+String(studentsData.length+1).padStart(3,'0');populateClassDropdowns();const vis=getVisibleClasses();if(vis.length){document.getElementById('modalHsClass').value=vis[0].id;pendingStudentAccount=null;}openModalShell('studentModal');}
function openAddStudentModalForClass(cid){openAddStudentModal();setTimeout(()=>{document.getElementById('modalHsClass').value=cid;const name = document.getElementById('modalHsName').value;pendingStudentAccount=null;},50);}
function openEditStudentModal(id){const hs=studentsData.find(s=>s.id===id);if(!hs)return;document.getElementById('modalTitle').innerText='Sửa HS';document.getElementById('modalEditIndex').value=id;document.getElementById('modalHsId').readOnly=true;document.getElementById('modalHsId').value=hs.id;document.getElementById('modalHsName').value=hs.name;populateClassDropdowns();document.getElementById('modalHsClass').value=hs.classId;document.getElementById('modalTX1').value=hs.tx1??'';document.getElementById('modalTX2').value=hs.tx2??'';document.getElementById('modalTX3').value=hs.tx3??'';document.getElementById('modalTX4').value=hs.tx4??'';document.getElementById('modalGK').value=hs.gk??'';document.getElementById('modalCK').value=hs.ck??'';document.getElementById('modalTBM').value=hs.tbm??'';document.getElementById('modalNhanXet').value=hs.nhanXet??'';document.getElementById('modalTarget').value=hs.target??'';pendingStudentAccount=null;updateAccountPreview();openModalShell('studentModal');}
function closeStudentModal(){closeModalShell('studentModal');pendingStudentAccount=null;}
function autoComputeTBM(){const v=id=>parseFloat(document.getElementById(id).value);const t=computeTBM(v('modalTX1'),v('modalTX2'),v('modalTX3'),v('modalTX4'),v('modalGK'),v('modalCK'));document.getElementById('modalTBM').value=t!==null?t:'';if(t!==null)showToast('TBM: '+t,'success');}
async function handleSaveStudent(e){
    e.preventDefault();
    const edit=document.getElementById('modalEditIndex').value;
    const v=id=>parseFloat(document.getElementById(id).value);
    const tbmRaw=document.getElementById('modalTBM').value.trim();
    const tbm=tbmRaw!==''?Number(tbmRaw):computeTBM(v('modalTX1'),v('modalTX2'),v('modalTX3'),v('modalTX4'),v('modalGK'),v('modalCK'));
    const old=edit!=='-1'?studentsData.find(s=>s.id===edit):null;
    const obj={id:document.getElementById('modalHsId').value.trim(),name:document.getElementById('modalHsName').value.trim(),classId:document.getElementById('modalHsClass').value,tx1:isNaN(v('modalTX1'))?null:v('modalTX1'),tx2:isNaN(v('modalTX2'))?null:v('modalTX2'),tx3:isNaN(v('modalTX3'))?null:v('modalTX3'),tx4:isNaN(v('modalTX4'))?null:v('modalTX4'),gk:isNaN(v('modalGK'))?null:v('modalGK'),ck:isNaN(v('modalCK'))?null:v('modalCK'),tbm,nhanXet:document.getElementById('modalNhanXet').value.trim(),target:document.getElementById('modalTarget').value.trim()||'Cải thiện',rubricScores:old?.rubricScores||[3,3,3,3,3,3,3,3]};
    obj.b1=obj.tx1;obj.b2=obj.tx2;obj.b3=obj.tx3;obj.b4=obj.tx4;obj.b5=obj.ck;
    if(!obj.id||!obj.name||!obj.classId){showToast('Cần mã học sinh, họ tên và lớp.','error');return;}
    if(old&&obj.id!==old.id){showToast('Không được đổi mã roster đã tồn tại. Mã học sinh cũ phải được giữ nguyên để bảo toàn điểm và lịch sử.','error');return;}
    if(!old&&studentsData.some(s=>String(s.id)===String(obj.id))){showToast('Mã học sinh đã tồn tại ở một lớp khác hoặc trong roster. Hãy dùng đúng mã cũ hoặc mã mới duy nhất.','error');return;}
    if(!getVisibleClassIds().includes(obj.classId)){showToast('Bạn không có quyền quản lý lớp này.','error');return;}
    const entries=[];
    if(old){const fields={tx1:'TX1',tx2:'TX2',tx3:'TX3',tx4:'TX4',gk:'GK',ck:'CK',tbm:'TBM'};Object.keys(fields).forEach(f=>{if(old[f]!==obj[f]&&old[f]!=null&&obj[f]!=null)entries.push(makeGradeEntry(old.id,old.classId,fields[f],old[f],obj[f],'Sửa hồ sơ'));});}
    const ok=await SupabaseDB.commit(async function(){await SupabaseDB.upsert('students',SupabaseDB.row.students(obj));if(entries.length)await SupabaseDB.upsert('grade_history',entries.map(x=>SupabaseDB.row.extra(x)));});
    if(!ok)return;
    if(old){const i=studentsData.findIndex(s=>s.id===edit);if(i!==-1)studentsData[i]=obj;else studentsData.push(obj);}else studentsData.push(obj);
    applyGradeEntries(entries);saveLocalData();closeStudentModal();renderStudentTable();populateStudentDropdowns();if(cmView==='students')renderClasses();broadcastRT('student_updated',{});showToast('Đã lưu!','success');
}
function deleteStudent(){showToast('Bản 6.2.5 khóa thao tác xóa hồ sơ roster để bảo toàn mã học sinh, điểm, nhận xét, rubric và lịch sử. Hãy liên hệ quản trị viên khi cần xử lý hồ sơ sai.','warning');}



/* ========== SAFE ROSTER IMPORT 6.2.5 ========== */
function hvRosterNorm(v){return String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();}
function hvRosterHash(value){let h=2166136261;for(const ch of String(value||'')){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}return (h>>>0).toString(36);}
function hvRosterNameCol(headers){return headers.findIndex(h=>/^(ho va ten|ho ten|ho ten hoc sinh|ten hoc sinh|student name|name|ho va ten hs)$/.test(hvRosterNorm(h)));}
function hvRosterIdCol(headers){return headers.findIndex(h=>/^(ma hs|ma hoc sinh|ma so hoc sinh|ma hoc sinh|student id|student code|id|ma so)$/.test(hvRosterNorm(h)));}
async function hvRosterRowsFromFile(file){
    const name=(file.name||'').toLowerCase();
    if(/\.(xlsx|xls|csv)$/.test(name)){if(typeof hvEnsure==='function')await hvEnsure('xlsx');if(!window.XLSX)throw new Error('Không tải được bộ đọc Excel.');const wb=window.XLSX.read(await file.arrayBuffer(),{type:'array'});const sheet=wb.Sheets[wb.SheetNames[0]];return window.XLSX.utils.sheet_to_json(sheet,{header:1,raw:false,defval:''});}
    let text='';
    if(/\.docx$/.test(name)){if(typeof DecompressionStream==='undefined')throw new Error('Trình duyệt không hỗ trợ đọc DOCX.');const zip=await hvReadZip(await file.arrayBuffer()),xml=await zip.get('word/document.xml');if(!xml)throw new Error('Không đọc được file DOCX.');text=hvDocxXmlToText(new TextDecoder().decode(xml));}
    else if(/\.pdf$/.test(name)){text=await hvReadPDFTextForHub(file);}
    else if(/\.txt$/.test(name)){text=await file.text();}
    else if(/^image\//.test(file.type||'')||/\.(png|jpe?g|webp)$/.test(name)){if(typeof hvEnsure==='function')await hvEnsure('tesseract');if(!window.Tesseract)throw new Error('Không tải được OCR.');const o=await window.Tesseract.recognize(file,'vie+eng');text=o.data.text||'';}
    else throw new Error('Định dạng không hỗ trợ.');
    return String(text||'').split(/\r?\n/).map(line=>line.split(/\t+|\s{2,}|\s*[;,|]\s*/).map(x=>x.trim())).filter(row=>row.some(Boolean));
}
function hvRosterMakeRecords(rows,classId){
    const matrix=(rows||[]).filter(r=>Array.isArray(r)&&r.some(x=>String(x||'').trim()));if(!matrix.length)throw new Error('Không tìm thấy dòng dữ liệu.');
    let headerAt=-1,nameCol=-1,idCol=-1;
    for(let i=0;i<Math.min(30,matrix.length);i++){const h=matrix[i].map(hvRosterNorm);const ni=hvRosterNameCol(h);if(ni>=0){headerAt=i;nameCol=ni;idCol=hvRosterIdCol(h);break;}}
    if(headerAt<0){headerAt=-1;const first=String(matrix[0]?.[0]||'').trim(),second=String(matrix[0]?.[1]||'').trim();const idLike=/^(hs|stu|sv)?[-_\d]{2,}$/i.test(first);if(idLike&&second){idCol=0;nameCol=1;}else{nameCol=0;idCol=-1;}}
    const out=[];for(let i=headerAt+1;i<matrix.length;i++){const row=matrix[i]||[];const rawName=String(row[nameCol]||'').replace(/\s+/g,' ').trim();const rawId=idCol>=0?String(row[idCol]||'').trim():'';if(!rawName&&!rawId)continue;out.push({line:i+1,id:rawId,name:rawName,normName:hvRosterNorm(rawName),classId});}
    if(!out.length)throw new Error('Không tìm được cột họ tên hoặc dữ liệu học sinh.');return out;
}
function hvRosterBuildPreview(records,classId){
    const existing=getStudentsByClass(classId),allStudents=studentsData||[],idMap=new Map(allStudents.map(s=>[String(s.id),s]));
    const byName=new Map();existing.forEach(s=>{const k=hvRosterNorm(s.name);if(!byName.has(k))byName.set(k,[]);byName.get(k).push(s);});
    const sourceId=new Map(),sourceName=new Map();const result=[];
    records.forEach((r,idx)=>{
        let status='Thêm mới',issue='';const idKey=String(r.id||'').trim();
        if(!r.name||!r.normName){status='Thiếu tên';issue='Bắt buộc có họ tên';}
        else if(idKey){
            if(sourceId.has(idKey)){status='Trùng dòng';issue='Mã học sinh xuất hiện nhiều lần trong file';}
            else{sourceId.set(idKey,idx);const old=idMap.get(idKey);if(old&&old.classId===classId&&hvRosterNorm(old.name)===r.normName){status='Đã có';issue='Mã HS đã có trong lớp; giữ nguyên dữ liệu học tập';}else if(old&&old.classId===classId){status='Xung đột tên';issue='Mã HS khớp nhưng họ tên khác roster hiện tại; cần giáo viên xác minh';}else if(old&&old.classId!==classId){status='Xung đột mã';issue='Mã HS đang thuộc class_id khác';}}
        }else{
            const n=sourceName.get(r.normName)||0;sourceName.set(r.normName,n+1);
            const matches=byName.get(r.normName)||[];
            if(n>0){status='Trùng tên trong file';issue='Không có mã HS để phân biệt các dòng cùng tên';}
            else if(matches.length>1){status='Tên không duy nhất';issue='Có nhiều học sinh cùng tên trong class_id này';}
            else if(matches.length===1){status='Đã có';issue='Ghép theo tên chuẩn hóa duy nhất; giữ nguyên dữ liệu học tập';}
        }
        result.push({...r,status,issue,importable:status==='Thêm mới'});
    });
    // New rows with no imported legacy ID receive deterministic IDs so re-importing the same name is idempotent.
    result.forEach((r,i)=>{if(r.importable&&!r.id)r.id='HSI_'+String(classId).replace(/[^A-Za-z0-9]/g,'').slice(-12)+'_'+r.normName.replace(/[^a-z0-9]/g,'').slice(0,18)+'_'+hvRosterHash(r.normName);});
    const idDup=new Set();const map=new Map();result.forEach(r=>{if(r.importable){if(map.has(r.id))idDup.add(r.id);else map.set(r.id,true);}});result.forEach(r=>{if(idDup.has(r.id)){r.status='Trùng mã tạo';r.issue='Mã sinh tự động bị trùng';r.importable=false;}});
    return {classId,records:result,addCount:result.filter(x=>x.importable).length,skipCount:result.filter(x=>x.status==='Đã có').length,issueCount:result.filter(x=>!x.importable&&x.status!=='Đã có').length};
}
function hvRosterPreviewHtml(p,mode){
    const body=p.records.slice(0,300).map(r=>`<tr class="border-b"><td class="p-2">${r.line}</td><td class="p-2 font-mono">${escapeHtml(r.id||'—')}</td><td class="p-2">${escapeHtml(r.name||'—')}</td><td class="p-2 font-bold">${escapeHtml(r.status)}</td><td class="p-2 text-[10px]">${escapeHtml(r.issue)}</td></tr>`).join('');
    return `<div class="mt-3 rounded-xl border border-cyan-200 bg-white p-3 space-y-2"><div class="flex flex-wrap gap-3 text-xs"><b>${p.addCount} mới</b><span>${p.skipCount} đã có (bỏ qua)</span><span class="text-rose-700">${p.issueCount} dòng cần xử lý</span></div><div class="overflow-auto max-h-52"><table class="w-full text-xs"><thead class="sticky top-0 bg-paper-50"><tr><th class="p-2">Dòng</th><th class="p-2">Mã</th><th class="p-2">Họ tên</th><th class="p-2">Trạng thái</th><th class="p-2">Ghi chú</th></tr></thead><tbody>${body}</tbody></table></div>${p.records.length>300?`<p class="text-[10px] text-amber-700">Đang hiển thị 300/${p.records.length} dòng đầu; toàn bộ dòng hợp lệ sẽ được nhập.</p>`:''}<p class="text-[10px] text-ink-500">Hệ thống chỉ thêm dòng mới. Hồ sơ trùng được bỏ qua; không ghi đè điểm, nhận xét, rubric, bài tập hoặc lịch sử.</p><div class="flex flex-wrap items-center gap-2"><button type="button" class="btn-primary text-xs font-bold px-4 py-2 rounded-lg" onclick="${mode==='create'?'hvRosterConfirmClassCreate()':'hvRosterCommitPreview()'}">${mode==='create'?'Xác nhận roster và tạo lớp':'Xác nhận nhập '+p.addCount+' học sinh'}</button><button type="button" class="btn-ghost text-rose-600 border border-rose-200 text-xs font-bold px-3 py-2 rounded-lg" onclick="hvRosterClearPreview('${mode}')"><i class="fa-solid fa-xmark mr-1"></i>Xóa danh sách vừa chọn</button></div></div>`;
}
async function hvRosterPreviewSelected(input,mode,classId){
    const file=input?.files?.[0];if(!file)return;
    try{const target=classId||(window.hvClassDraftId);if(!target)throw new Error('Chưa xác định class_id.');const rows=await hvRosterRowsFromFile(file);const records=hvRosterMakeRecords(rows,target);window.hvRosterPendingFile=file;window.hvRosterPreview=hvRosterBuildPreview(records,target);window.hvRosterPreviewMode=mode;
        const box=document.getElementById(mode==='create'?'classRosterPreview':'cmRosterPreview');if(box){box.classList.remove('hidden');box.innerHTML=hvRosterPreviewHtml(window.hvRosterPreview,mode);}
        showToast('Đã đọc '+records.length+' dòng roster. Hãy xem và xác nhận trước khi nhập.','success');
    }catch(err){window.hvRosterPreview=null;showToast('Không đọc được roster: '+(err.message||err),'error');}
}
async function hvRosterCommitPreview(){
    const p=window.hvRosterPreview;if(!p||!p.classId){showToast('Chưa có bản xem trước roster.','error');return false;}
    const items=p.records.filter(x=>x.importable);if(!items.length){showToast('Không có hồ sơ mới để nhập.','info');return true;}
    if(!getVisibleClassIds().includes(p.classId)&&!classesData.some(c=>c.id===p.classId&&c.teacherCode===currentUser.teacherCode)){showToast('Bạn không có quyền quản lý class_id này.','error');return false;}
    try{
        const rows=items.map(x=>({id:x.id,name:x.name,class_id:p.classId}));
        for(let i=0;i<rows.length;i+=100){const {error}=await SupabaseDB.client.from('students').insert(rows.slice(i,i+100));if(error)throw error;}
        items.forEach(x=>{if(!studentsData.some(s=>s.id===x.id&&s.classId===p.classId))studentsData.push({id:x.id,name:x.name,classId:p.classId,tx1:null,tx2:null,tx3:null,tx4:null,gk:null,ck:null,tbm:null,nhanXet:'',rubricScores:[3,3,3,3,3,3,3,3]});});
        window.hvLastImportedRoster={classId:p.classId,ids:items.map(x=>x.id)};saveLocalData();window.hvRosterPreview=null;showToast('Đã thêm '+items.length+' học sinh vào đúng class_id.','success');
        if(window.hvRosterPreviewMode==='create'){const box=document.getElementById('classRosterPreview');if(box)box.innerHTML='<p class="text-emerald-700 text-xs font-bold">Roster đã sẵn sàng. Bấm Lưu lớp để tạo lớp với class_id đã xem trước.</p>';}
        else renderCmStudents();
        return true;
    }catch(err){showToast('Nhập roster thất bại: '+(err.message||err),'error');return false;}
}
async function hvRosterConfirmClassCreate(){
    const p=window.hvRosterPreview;if(!p)return;const items=p.records.filter(x=>x.importable);if(p.issueCount){showToast('Có dòng thiếu/trùng/xung đột. Hãy sửa file rồi xem trước lại; không nhập dữ liệu mơ hồ.','error');return;}
    // Create the class only after the roster preview has no identity conflicts.
    const form=document.getElementById('classForm');if(form)form.requestSubmit();
}


/* ========== DELETE CLASS & ROSTER HELPERS ========== */
function hvRosterClearPreview(mode){
    window.hvRosterPendingFile=null;
    window.hvRosterPreview=null;
    const input=document.getElementById(mode==='create'?'classRosterFile':'cmRosterFile');
    if(input)input.value='';
    const box=document.getElementById(mode==='create'?'classRosterPreview':'cmRosterPreview');
    if(box){box.innerHTML='';box.classList.add('hidden');}
    showToast('Đã xóa danh sách vừa chọn.','info');
}

async function hvConfirmDialog(msg){
    if(typeof window.hvConfirmAction==='function')return await window.hvConfirmAction(msg);
    return window.confirm(msg);
}

async function hvDeleteClass(classId){
    const c=getClassById(classId);
    if(!c){showToast('Không tìm thấy lớp học.','error');return;}
    const canDel=isSuperAdmin()||(currentUser&&c.teacherCode===currentUser.teacherCode);
    if(!canDel){showToast('Bạn chỉ có thể xóa lớp do chính mình tạo hoặc quản lý.','error');return;}
    const stuCount=getStudentsByClass(c.id).length;
    const okConfirm=await hvConfirmDialog(`Xác nhận xóa lớp "${c.name}" (${stuCount} học sinh)? Thao tác này sẽ xóa lớp và danh sách học sinh của lớp khỏi hệ thống.`);
    if(!okConfirm)return;
    try{
        const ok=await SupabaseDB.commit(async function(){
            if(stuCount>0){
                const {error:stuErr}=await SupabaseDB.client.from('students').delete().eq('class_id',c.id);
                if(stuErr)throw stuErr;
            }
            const {error:clsErr}=await SupabaseDB.client.from('classes').delete().eq('id',c.id);
            if(clsErr)throw clsErr;
        });
        if(!ok)return;
        classesData=classesData.filter(x=>x.id!==c.id);
        studentsData=studentsData.filter(s=>s.classId!==c.id);
        if(window.hvLastImportedRoster&&window.hvLastImportedRoster.classId===c.id)window.hvLastImportedRoster=null;
        if(cmClassId===c.id)cmClassId=null;
        cmView='classes';
        saveLocalData();
        renderClasses();
        populateClassFilterDropdowns();
        populateClassDropdowns();
        populateImportClassSelect();
        broadcastRT('class_updated',{});
        showToast('Đã xóa lớp '+c.name+'.','success');
    }catch(err){showToast('Xóa lớp thất bại: '+(err.message||err),'error');}
}

async function hvDeleteLastImportedRoster(classId){
    const batch=window.hvLastImportedRoster;
    if(!batch||batch.classId!==classId||!Array.isArray(batch.ids)||!batch.ids.length){showToast('Không có danh sách vừa thêm nào để xóa.','info');return;}
    const c=getClassById(classId);
    if(!c||(!isSuperAdmin()&&(!currentUser||c.teacherCode!==currentUser.teacherCode))){showToast('Bạn không có quyền xóa danh sách của lớp này.','error');return;}
    const okConfirm=await hvConfirmDialog(`Xóa ${batch.ids.length} học sinh vừa thêm khỏi lớp "${c.name}" để nhập lại danh sách mới?`);
    if(!okConfirm)return;
    try{
        const ok=await SupabaseDB.commit(async function(){
            for(let i=0;i<batch.ids.length;i+=100){
                const {error}=await SupabaseDB.client.from('students').delete().eq('class_id',classId).in('id',batch.ids.slice(i,i+100));
                if(error)throw error;
            }
        });
        if(!ok)return;
        const idSet=new Set(batch.ids.map(String));
        studentsData=studentsData.filter(s=>!(s.classId===classId&&idSet.has(String(s.id))));
        window.hvLastImportedRoster=null;
        saveLocalData();
        renderCmStudents();
        populateStudentDropdowns();
        broadcastRT('student_updated',{});
        showToast('Đã xóa danh sách vừa thêm. Bạn có thể nhập lại danh sách mới.','success');
    }catch(err){showToast('Xóa danh sách vừa thêm thất bại: '+(err.message||err),'error');}
}

async function hvDeleteClassRoster(classId){
    const c=getClassById(classId);
    if(!c){showToast('Không tìm thấy lớp học.','error');return;}
    if(!isSuperAdmin()&&(!currentUser||c.teacherCode!==currentUser.teacherCode)){showToast('Bạn không có quyền xóa danh sách của lớp này.','error');return;}
    const list=getStudentsByClass(classId);
    if(!list.length){showToast('Lớp hiện chưa có học sinh nào.','info');return;}
    const okConfirm=await hvConfirmDialog(`Xác nhận xóa toàn bộ ${list.length} học sinh trong lớp "${c.name}" để thêm lại danh sách mới?`);
    if(!okConfirm)return;
    try{
        const ok=await SupabaseDB.commit(async function(){
            const {error}=await SupabaseDB.client.from('students').delete().eq('class_id',classId);
            if(error)throw error;
        });
        if(!ok)return;
        studentsData=studentsData.filter(s=>s.classId!==classId);
        if(window.hvLastImportedRoster&&window.hvLastImportedRoster.classId===classId)window.hvLastImportedRoster=null;
        saveLocalData();
        renderCmStudents();
        populateStudentDropdowns();
        broadcastRT('student_updated',{});
        showToast('Đã xóa toàn bộ danh sách học sinh trong lớp '+c.name+'.','success');
    }catch(err){showToast('Xóa danh sách lớp thất bại: '+(err.message||err),'error');}
}
