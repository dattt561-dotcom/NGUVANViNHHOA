/* ========== IMPORT / BACKUP ========== */
async function handleFileSelect(e){
    if(typeof isTeacherRole!=='function'||!isTeacherRole()){showToast('Chỉ giáo viên được nhập bảng điểm.','error');if(e&&e.target)e.target.value='';return;}
    const file=e&&e.target&&e.target.files&&e.target.files[0];if(!file)return;
    const ext=(file.name.split('.').pop()||'').toLowerCase();
    if(!['xlsx','xls','csv'].includes(ext)){showToast('Chỉ nhận Excel hoặc CSV!','error');e.target.value='';return;}
    if(file.size>20*1024*1024){showToast('File nhập tối đa 20 MB.','error');e.target.value='';return;}
    try{
        if(!window.XLSX&&typeof hvEnsure==='function')await hvEnsure('xlsx');
        if(!window.XLSX)throw new Error('Không tải được bộ đọc Excel.');
        const buffer=await file.arrayBuffer();
        const wb=XLSX.read(new Uint8Array(buffer),{type:'array',cellDates:false});
        if(!wb.SheetNames||!wb.SheetNames.length)throw new Error('Workbook không có sheet.');
        const sn=wb.SheetNames[0];
        const json=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,defval:'',raw:false});
        await processExcelJson(json,file);
    }catch(err){console.error('Import Excel:',err);showToast('Không đọc được file: '+(err.message||err),'error');}
    finally{try{e.target.value='';}catch(_){}}
}
async function processExcelJson(json,file){
    if(typeof isTeacherRole!=='function'||!isTeacherRole()){showToast('Chỉ giáo viên được nhập bảng điểm.','error');return;}
    if(!Array.isArray(json)||!json.length){showToast('File rỗng!','error');return;}
    const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[^a-z0-9]+/g,' ').trim();
    let hi=-1;
    for(let i=0;i<Math.min(40,json.length);i++){
        const row=(json[i]||[]).map(norm);
        if(row.some(x=>/^(ho va ten|ho va ten hs|ho ten|ho ten hs|ten hoc sinh|hoc sinh)$/.test(x))){hi=i;break;}
    }
    if(hi<0){showToast('Không tìm thấy cột Họ và tên trong 40 dòng đầu.','error');return;}
    const headers=(json[hi]||[]).map(norm);
    const find=patterns=>headers.findIndex(h=>patterns.some(re=>re.test(h)));
    const col={
        id:find([/^(ma hs|ma hoc sinh|ma so hoc sinh|id)$/]),
        name:find([/^(ho va ten|ho va ten hs|ho ten|ho ten hs|ten hoc sinh|hoc sinh)$/]),
        tx1:find([/^(tx 1|tx1|thuong xuyen 1|diem tx1|diem thuong xuyen 1)$/]),
        tx2:find([/^(tx 2|tx2|thuong xuyen 2|diem tx2|diem thuong xuyen 2)$/]),
        tx3:find([/^(tx 3|tx3|thuong xuyen 3|diem tx3|diem thuong xuyen 3)$/]),
        tx4:find([/^(tx 4|tx4|thuong xuyen 4|diem tx4|diem thuong xuyen 4)$/]),
        gk:find([/^(gk|giua ky|giua hoc ky|diem gk)$/]),
        ck:find([/^(ck|cuoi ky|cuoi hoc ky|diem ck)$/]),
        tbm:find([/^(tbm|trung binh mon|diem tbm)$/]),
        nx:find([/^(nhan xet|ghi chu|nhan xet cua gv)$/])
    };
    if(col.name<0){showToast('Không tìm thấy cột Họ và tên.','error');return;}
    const ic=document.getElementById('importClassSelect')?.value;
    if(!ic){showToast('Chọn lớp trước khi nhập!','error');return;}
    if(!getVisibleClassIds().includes(ic)){showToast('Bạn không có quyền nhập dữ liệu vào lớp này.','error');return;}
    const parseScore=(row,index,label)=>{
        if(index<0)return null;
        const raw=String(row[index]??'').trim();if(raw==='')return null;
        const n=Number(raw.replace(/\s/g,'').replace(',','.'));
        if(!Number.isFinite(n))throw new Error(label+' không phải số ở dòng dữ liệu '+(row.__line||'?'));
        if(n<0||n>10)throw new Error(label+' phải từ 0 đến 10.');
        return Math.round(n*10)/10;
    };
    const out=[],seen=new Set();let skipped=0;
    for(let i=hi+1;i<json.length;i++){
        const row=json[i]||[];const name=String(row[col.name]||'').trim();
        if(!name||/^(tổng|cộng|trung bình)/i.test(name))continue;
        row.__line=i+1;
        try{
            const id=col.id>=0?String(row[col.id]||'').trim():'';
            const stableId=id||('HS_IMPORT_'+norm(name).replace(/ /g,'_').slice(0,28)+'_'+i);
            const unique=stableId+'|'+ic;if(seen.has(unique)){skipped++;continue;}seen.add(unique);
            const tx1=parseScore(row,col.tx1,'TX1'),tx2=parseScore(row,col.tx2,'TX2'),tx3=parseScore(row,col.tx3,'TX3'),tx4=parseScore(row,col.tx4,'TX4');
            const gk=parseScore(row,col.gk,'Giữa kỳ'),ck=parseScore(row,col.ck,'Cuối kỳ');
            const provided=parseScore(row,col.tbm,'TBM');
            const calculated=computeTBM(tx1,tx2,tx3,tx4,gk,ck);
            if(out.length>=10000)throw new Error('Một lần nhập tối đa 10.000 học sinh. Hãy chia file thành các phần nhỏ hơn.');
            out.push({id:stableId,name,classId:ic,tx1,tx2,tx3,tx4,gk,ck,tbm:provided!==null?provided:calculated,
                nhanXet:col.nx>=0?String(row[col.nx]||'').trim():'',target:'Cập nhật',rubricScores:[3,3,3,3,3,3,3,3],b1:tx1,b2:tx2,b3:tx3,b4:tx4,b5:ck});
        }catch(err){showToast('Dòng '+(i+1)+': '+err.message,'error');return;}
    }
    if(!out.length){showToast('Không có học sinh hợp lệ để nhập.','error');return;}
    const accounts=getStudentAccounts(),pc=getParentCodes();let added=0,upd=0;const finals=[],newAccs=[];
    out.forEach(item=>{
        let i=studentsData.findIndex(s=>s.id===item.id&&s.classId===item.classId);
        if(i===-1)i=studentsData.findIndex(s=>norm(s.name)===norm(item.name)&&s.classId===item.classId);
        const merged=i!==-1?{...studentsData[i],...item,id:studentsData[i].id}:item;
        if(i!==-1)upd++;else added++;
        finals.push({i,merged});
        if(!accounts.some(a=>a.studentId===merged.id&&a.classId===merged.classId)){
            const tc=getClassById(merged.classId)?.teacherCode||'';
            newAccs.push(generateStudentAccount(merged.id,merged.name,merged.classId,tc,newAccs.map(x=>x.email)));
        }
    });
    const okImp=await SupabaseDB.commit(async()=>{const batch=250;for(let i=0;i<finals.length;i+=batch){await SupabaseDB.upsert('students',finals.slice(i,i+batch).map(f=>SupabaseDB.row.students(f.merged)));}});
    if(!okImp)return;
    if(newAccs.length){
        try{for(let i=0;i<newAccs.length;i+=250)await SupabaseDB.upsertAccounts(newAccs.slice(i,i+250));}
        catch(err){showCloudStatus('Đã lưu điểm/danh sách nhưng chưa đồng bộ được tài khoản HS: '+(err.message||err),'error');}
    }
    finals.forEach(f=>{if(f.i!==-1)studentsData[f.i]=f.merged;else studentsData.push(f.merged);});
    newAccs.forEach(a=>{accounts.push(a);if(a.parentCode)pc[a.parentCode]={studentId:a.studentId,classId:a.classId,password:a.parentPassword};});
    saveStudentAccounts(accounts);saveParentCodes(pc);saveLocalData();populateStudentDropdowns();renderStudentTable();renderDashboard();
    try{SupabaseDB.healAccounts(true).then(r=>{if(r&&r.pushed){showToast('Đã đồng bộ thêm '+r.pushed+' tài khoản lên Cloud.','success');renderStudentTable();}});}catch(_){}
    showToast('Nhập thành công: '+added+' mới, '+upd+' cập nhật'+(skipped?' · '+skipped+' dòng trùng đã bỏ qua':'')+'.','success');
    switchTab('students');
}
function exportDataToCSV(){const d=studentsData.map(s=>({"Mã HS":s.id,"Họ và tên":s.name,"Lớp":getClassLabel(s.classId),"TX1":s.tx1,"TX2":s.tx2,"TX3":s.tx3,"TX4":s.tx4,"GK":s.gk,"CK":s.ck,"TBM":s.tbm,"Nhận xét":s.nhanXet}));const ws=XLSX.utils.json_to_sheet(d);const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'SDGHS');XLSX.writeFile(wb,'HOCVAN_VINHHOA_'+new Date().toISOString().slice(0,10)+'.xlsx');showToast('Đã xuất!','success');}
function backupSystemData(){const str='data:text/json;charset=utf-8,'+encodeURIComponent(JSON.stringify({students:studentsData,submissions:submissionsData,assignments:assignmentsData,classes:classesData,teachers:getTeacherRegistry(),users:getUsers(),studentAccounts:getStudentAccounts(),parentCodes:getParentCodes(),discussion:discussionData,chat:chatData,customRewards:getCustomRewards(),weeklyMedals:getWeeklyMedals(),schedule:getSchedule(),khbd:khbdList,gradeHistory:gradeHistoryData}));const a=document.createElement('a');a.href=str;a.download='HOCVAN_VINHHOA_'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();showToast('Đã export!','success');}
function restoreSystemData(e){const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=async ev=>{try{const p=JSON.parse(ev.target.result);const X=SupabaseDB;const ok=await X.commit(async function(){if(p.classes)await X.upsert('classes',p.classes.map(x=>X.row.classes(x)));if(p.students)await X.upsert('students',p.students.map(x=>X.row.students(x)));if(p.assignments)await X.upsert('assignments',p.assignments.map(x=>X.row.assignments(x)));if(p.submissions)await X.upsert('submissions',p.submissions.map(x=>X.row.submissions(x)));if(p.teachers){const codes=Object.keys(p.teachers);for(const c of codes){const t=p.teachers[c];if(t&&t.email)await X.saveTeacherRow({id:t.id,email:t.email,name:t.name,teacher_code:c,school:t.school});}}if(p.discussion)await X.upsert('discussions',p.discussion.map(x=>X.row.extra(x)));if(p.chat)await X.upsert('chat_messages',p.chat.map(x=>X.row.extra(x)));if(p.khbd)await X.upsert('khbd',p.khbd.map(x=>X.row.extra(x)));if(p.gradeHistory)await X.upsert('grade_history',p.gradeHistory.map(x=>X.row.extra(x)));if(p.customRewards)await X.upsert('rewards',p.customRewards.map(x=>X.row.extra(x)));if(p.schedule)await X.upsert('schedule',p.schedule.map(x=>X.row.extra(x)));if(p.studentAccounts){try{await X.upsertAccounts(p.studentAccounts);}catch(err){showCloudStatus('Lỗi lưu tài khoản HS: '+(err&&err.message?err.message:err),'error');}}});if(!ok)return;showToast('Khôi phục thành công!','success');setTimeout(()=>location.reload(),600);}catch(e){showToast('File lỗi!','error');}};r.readAsText(f);}
function clearAllSystemData(){if(typeof isSuperAdmin!=='function'||!isSuperAdmin()){showToast('Chỉ quản trị cấp cao được reset dữ liệu hệ thống.','error');return;}showConfirm('Reset hệ thống?','Toàn bộ dữ liệu sẽ mất!',()=>{Object.keys(localStorage).filter(k=>k.startsWith('hv_')).forEach(k=>localStorage.removeItem(k));location.reload();});}

/* ========== ADMIN ========== */
function renderTeachersManagement(){if(!isSuperAdmin()){switchTab('overview');return;}const ts=getAllTeachers();const q=(document.getElementById('adminTeacherSearch')?.value||'').toLowerCase();const f=ts.filter(t=>t.code!==SUPER_ADMIN_CODE).filter(t=>!q||(t.name||'').toLowerCase().includes(q)||(t.code||'').toLowerCase().includes(q));document.getElementById('adminTeacherCount').innerText=ts.filter(t=>t.code!==SUPER_ADMIN_CODE).length;document.getElementById('adminClassCount').innerText=getUniqueClasses().length;document.getElementById('adminStudentCount').innerText=studentsData.length;document.getElementById('adminAccountCount').innerText=getStudentAccounts().length;const g=document.getElementById('teachersAdminGrid');if(!f.length){g.innerHTML='<div class="col-span-full glass-card rounded-3xl p-12 text-center text-ink-400 italic">Không có GV.</div>';return;}g.innerHTML=f.map(t=>{const init=(t.name||'').split(' ').map(n=>n[0]).slice(-2).join('').toUpperCase();const isAd=t.code===SUPER_ADMIN_CODE;return `<div class="profile-card p-5 space-y-3"><div class="flex items-start justify-between gap-2"><div class="w-14 h-14 rounded-2xl bg-gradient-to-tr ${isAd?'from-red-500 to-red-700':'from-blue-500 to-emerald-500'} text-white flex items-center justify-center shadow-lg font-black text-lg">${init||'GV'}</div><span class="text-[10px] font-bold px-2 py-0.5 rounded-full border font-mono ${isAd?'text-cyan-800 bg-red-50 border-cyan-200':'text-blue-700 bg-blue-50 border-blue-200'}">${t.code.substring(0,6)}…</span></div><div><h3 class="font-black">${escapeHtml(t.name)}</h3><p class="text-[11px] text-ink-500 mt-0.5">${isAd?'👑 Quản trị':'Giáo viên KHTN'}</p></div><div class="grid grid-cols-2 gap-2 pt-3 border-t border-ink-100"><div class="text-center"><div class="text-lg font-black text-blue-700">${t.classCount||0}</div><div class="text-[10px] text-ink-500 uppercase font-bold">Lớp</div></div><div class="text-center"><div class="text-lg font-black text-emerald-700">${t.studentCount||0}</div><div class="text-[10px] text-ink-500 uppercase font-bold">HS</div></div></div><div class="flex gap-1.5 pt-1"><button onclick="openEditTeacherModal('${t.code}')" class="flex-1 btn-ghost text-blue-700 text-[11px] font-bold py-1.5 rounded-lg"><i class="fa-solid fa-pen mr-1"></i>Sửa</button>${!isAd?`<button onclick="deleteTeacher('${t.code}')" class="bg-rose-50 text-rose-700 text-[11px] font-bold py-1.5 px-2.5 rounded-lg"><i class="fa-solid fa-trash"></i></button>`:''}</div></div>`;}).join('');}
function renderAdminSchedule(){const c=document.getElementById('adminScheduleList');if(!c)return;const list=getSchedule().slice().sort((a,b)=>new Date(a.datetime)-new Date(b.datetime));if(!list.length){c.innerHTML='<p class="text-xs text-ink-400 italic text-center py-4">Chưa có sự kiện.</p>';return;}const icons={event:'fa-calendar-day text-cyan-700',deadline:'fa-hourglass-half text-rose-600',notice:'fa-bullhorn text-amber-600',exam:'fa-file-pen text-emerald-600'};c.innerHTML=list.map(s=>`<div class="bg-paper-50 rounded-2xl p-4 border border-ink-100 flex items-start gap-3"><div class="w-10 h-10 rounded-xl bg-white border border-ink-100 flex items-center justify-center shrink-0"><i class="fa-solid ${icons[s.type]||'fa-calendar'}"></i></div><div class="flex-1 min-w-0"><p class="font-bold text-sm">${escapeHtml(s.title)}</p><p class="text-[11px] text-ink-500 mt-0.5"><i class="fa-solid fa-clock"></i> ${new Date(s.datetime).toLocaleString('vi-VN')}</p>${s.desc?`<p class="text-[11px] text-ink-600 mt-1 italic">${escapeHtml(s.desc)}</p>`:''}</div><button onclick="deleteSchedule(${s.id})" class="text-ink-400 hover:text-rose-600 p-1.5"><i class="fa-solid fa-trash text-xs"></i></button></div>`).join('');}
function renderAdminOverview(){document.getElementById('ovStudents').innerText=studentsData.length;document.getElementById('ovTeachers').innerText=getAllTeachers().length;document.getElementById('ovClasses').innerText=classesData.length;document.getElementById('ovSubmissions').innerText=submissionsData.length;}
function openAddTeacherModal(){document.getElementById('teacherModalTitle').innerText='Thêm GV';document.getElementById('teacherModalEditCode').value='';document.getElementById('teacherForm').reset();const reg=getTeacherRegistry();let n=1;while(reg[TEACHER_CODE_PREFIX+n]||DEFAULT_TEACHERS[TEACHER_CODE_PREFIX+n])n++;document.getElementById('teacherModalCode').value=TEACHER_CODE_PREFIX+n;document.getElementById('teacherModalPassword').value=randPass(8);{const pw=document.getElementById('teacherModalPassword');pw.required=true;pw.placeholder='';pw.dataset.orig='';}openModalShell('teacherModal');}
function openEditTeacherModal(code){const t=getTeacherByCode(code);if(!t)return;document.getElementById('teacherModalTitle').innerText='Sửa GV';document.getElementById('teacherModalEditCode').value=code;document.getElementById('teacherModalCode').value=code;document.getElementById('teacherModalName').value=t.name||'';document.getElementById('teacherModalEmail').value=t.email||'';document.getElementById('teacherModalPassword').value='';document.getElementById('teacherModalSchool').value=t.school||'';const u=getUsers().find(x=>x.teacherCode===code);if(u)document.getElementById('teacherModalPassword').value=u.password||'';{const pw=document.getElementById('teacherModalPassword');pw.required=false;pw.placeholder='Để trống = giữ nguyên';pw.dataset.orig=pw.value;}openModalShell('teacherModal');}
function closeTeacherModal(){closeModalShell('teacherModal');}
async function handleSaveTeacher(e){e.preventDefault();if(!isSuperAdmin())return;const ec=document.getElementById('teacherModalEditCode').value;const code=document.getElementById('teacherModalCode').value.trim().toLowerCase();const name=document.getElementById('teacherModalName').value.trim();const email=document.getElementById('teacherModalEmail').value.trim();const password=document.getElementById('teacherModalPassword').value;const school=document.getElementById('teacherModalSchool').value.trim();if(!/^bogiaoduc(\d+)?$/.test(code)){showToast('Mã sai!','error');return;}if(code===SUPER_ADMIN_CODE&&ec!==SUPER_ADMIN_CODE){showToast('Không tạo thêm Admin!','error');return;}const reg=getTeacherRegistry();if(!ec&&(reg[code]||DEFAULT_TEACHERS[code])){showToast('Mã tồn tại!','error');return;}const moved=(ec&&ec!==code)?classesData.filter(c=>c.teacherCode===ec).map(c=>({...c,teacherCode:code})):[];const prevId=(reg[ec||code]||{}).id;let savedId=prevId;const okT=await SupabaseDB.commit(async function(){if(moved.length)await SupabaseDB.upsert('classes',moved.map(c=>SupabaseDB.row.classes(c)));savedId=await SupabaseDB.saveTeacherRow({id:prevId,email,name,teacher_code:code,school});});if(!okT)return;if(ec&&ec!==code){classesData.forEach(c=>{if(c.teacherCode===ec)c.teacherCode=code;});saveLocalData();delete reg[ec];}reg[code]={id:savedId,name,email,school};saveTeacherRegistry(reg);const users=getUsers();let u=users.find(x=>String(x.email||'').trim().toLowerCase()===email.toLowerCase())||users.find(x=>x.teacherCode===code)||users.find(x=>ec&&x.teacherCode===ec);if(u){u.name=name;u.email=email;u.role='teacher';u.teacherCode=code;if(password)u.password=password;u.school=school;}else if(password)users.push({name,email,password,role:'teacher',teacherCode:code,school});saveUsers(users);showCloudStatus('Đã đồng bộ giáo viên lên Cloud','success');try{await hvAdminTeacherAuth({ec,email,password,name,code,school,orig:(document.getElementById('teacherModalPassword').dataset.orig||'')});}catch(_){}try{const syncIdentity=await SupabaseDB.client.rpc('hv_admin_sync_teacher_identity',{p_email:email,p_teacher_code:code,p_name:name,p_school:school});if(syncIdentity.error){console.warn('teacher identity sync',syncIdentity.error);showToast('Hồ sơ giáo viên đã lưu, nhưng liên kết đăng nhập Cloud cần kiểm tra: '+syncIdentity.error.message,'error');}else if(syncIdentity.data&&syncIdentity.data.linked===false){showToast('Hồ sơ đã lưu nhưng email chưa có tài khoản Supabase Auth. Hãy nhập mật khẩu để tạo/liên kết tài khoản Cloud.','error');}}catch(syncErr){console.warn('teacher identity sync',syncErr);showToast('Không xác minh được liên kết tài khoản Cloud: '+(syncErr.message||syncErr),'error');}closeTeacherModal();renderTeachersManagement();showToast('Đã lưu!','success');}
function deleteTeacher(code){if(!isSuperAdmin()||code===SUPER_ADMIN_CODE){showToast('Không xóa Admin!','error');return;}const cc=classesData.filter(c=>c.teacherCode===code).length;showConfirm('Xóa GV?',`Xóa GV?${cc>0?` (${cc} lớp chuyển Admin)`:''}`,async()=>{const moved=classesData.filter(c=>c.teacherCode===code).map(c=>({...c,teacherCode:SUPER_ADMIN_CODE}));const reg0=getTeacherRegistry();const ok=await SupabaseDB.commit(async function(){if(moved.length)await SupabaseDB.upsert('classes',moved.map(c=>SupabaseDB.row.classes(c)));if(reg0[code]&&reg0[code].id)await SupabaseDB.remove('teachers','id',reg0[code].id);else await SupabaseDB.remove('teachers','teacher_code',code);});if(!ok)return;classesData.forEach(c=>{if(c.teacherCode===code)c.teacherCode=SUPER_ADMIN_CODE;});saveLocalData();const reg=getTeacherRegistry();delete reg[code];saveTeacherRegistry(reg);saveUsers(getUsers().filter(u=>u.teacherCode!==code));renderTeachersManagement();showToast('Đã xóa!','success');});}
function openScheduleModal(){openModalShell('scheduleModal');}
function closeScheduleModal(){closeModalShell('scheduleModal');}
async function handleSaveSchedule(e){e.preventDefault();const title=document.getElementById('scheduleTitle').value.trim();const date=document.getElementById('scheduleDate').value;const time=document.getElementById('scheduleTime').value||'08:00';const type=document.getElementById('scheduleType').value;const desc=document.getElementById('scheduleDesc').value.trim();if(!title||!date){showToast('Nhập đủ!','error');return;}const item={id:Date.now(),title,datetime:`${date}T${time}`,type,desc,by:currentUser.name};const ok=await SupabaseDB.commit(()=>SupabaseDB.upsert('schedule',SupabaseDB.row.extra(item)));if(!ok)return;const list=getSchedule();list.push(item);saveSchedule(list);closeScheduleModal();renderAdminSchedule();showToast('Đã thêm!','success');}
function deleteSchedule(id){showConfirm('Xóa sự kiện?','Xóa?',async()=>{const ok=await SupabaseDB.commit(()=>SupabaseDB.remove('schedule','id',String(id)));if(!ok)return;saveSchedule(getSchedule().filter(x=>x.id!==id));renderAdminSchedule();showToast('Đã xóa!','success');});}

