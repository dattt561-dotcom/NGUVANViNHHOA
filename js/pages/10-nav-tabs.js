
/* ============================================================
   KHTN HUB 6.0.2 — JAVASCRIPT PHẦN 2
   ============================================================ */

/* ========== NAV ========== */
function navGroup(title,icon,items){return `<div class="nav-group"><div class="nav-group-title"><i class="fa-solid ${icon}"></i> ${title}</div><div class="nav-group-items">${items}</div></div>`;}
function navBtn(tabId,icon,label,color){return `<button onclick="switchTab('${tabId}')" id="nav-${tabId}" class="nav-btn w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl font-semibold text-xs text-ink-500"><i class="fa-solid ${icon} w-5 text-center ${color||'text-cyan-600'} text-sm"></i><span>${label}</span></button>`;}
function setupNavigationByRole(){
    const nav=document.getElementById('sidebarNav');
    const mob=document.getElementById('mobileNav');
    let label='HỌC SINH';
    if(isSuperAdmin())label='QUẢN TRỊ';else if(isTeacherRole())label='GIÁO VIÊN';else if(isParentRole())label='PHỤ HUYNH';
    document.getElementById('roleBadge').innerText=label;
    document.getElementById('teacherBackupControls').style.display=isTeacherRole()?'block':'none';
    if(isSuperAdmin()){
        nav.innerHTML=navGroup('Tổng quan','fa-gauge-high',navBtn('overview','fa-chart-pie','Dashboard','text-cyan-700')+navBtn('macro','fa-chart-line','Báo cáo vĩ mô','text-rose-600'))+navGroup('Quản lý','fa-users-gear',navBtn('teachers','fa-users-gear','Giáo viên','text-blue-600')+navBtn('students','fa-user-graduate','Học sinh','text-emerald-600')+navBtn('classes','fa-school','Lớp học','text-blue-600')+navBtn('schedule','fa-calendar-days','Lịch trình','text-violet-600')+navBtn('materials','fa-photo-film','Học liệu','text-violet-600')+navBtn('worklog','fa-user-clock','Nhật ký làm bài','text-amber-500'))+navGroup('Học vụ','fa-book-bookmark',navBtn('history','fa-clock-rotate-left','Lịch sử điểm','text-amber-600')+navBtn('hocba','fa-scroll','Học bạ số','text-amber-600'))+navGroup('Hệ thống','fa-cog',navBtn('feedback','fa-star','Đánh giá','text-amber-500')+navBtn('backup','fa-database','Sao lưu','text-emerald-600')+navBtn('call','fa-video','Phòng họp','text-rose-600')+navBtn('settings','fa-gear','Cài đặt','text-ink-500'));
        mob.innerHTML=`<button onclick="switchTab('overview')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-chart-pie text-base text-cyan-700"></i><span>TQ</span></button><button onclick="switchTab('teachers')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-users-gear text-base text-blue-600"></i><span>GV</span></button><button onclick="switchTab('students')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-user-graduate text-base text-emerald-600"></i><span>HS</span></button><button onclick="switchTab('settings')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-gear text-base"></i><span>CĐ</span></button>`;
        switchTab('overview');
    }else if(isTeacherRole()){
        nav.innerHTML=navGroup('Dạy học','fa-chalkboard-user',navBtn('assignments','fa-book-open','Giao bài','text-emerald-500')+navBtn('surveys','fa-square-poll-vertical','Khảo sát','text-cyan-600')+navBtn('submissions','fa-envelope-open-text','Bài nộp','text-cyan-600')+navBtn('rubric','fa-wand-magic-sparkles','Chấm Rubric','text-amber-500')+navBtn('khbd','fa-book-bookmark','KHBD','text-blue-600')+navBtn('materials','fa-photo-film','Học liệu','text-violet-600')+navBtn('worklog','fa-user-clock','Nhật ký làm bài','text-amber-500'))+navGroup('Lớp & HS','fa-users',navBtn('classes','fa-school','Quản lý lớp','text-blue-600')+navBtn('students','fa-address-book','Sổ điểm','text-emerald-600')+navBtn('dashboard','fa-chart-pie','Tổng quan','text-cyan-600')+navBtn('hocba','fa-scroll','Học bạ số','text-amber-600'))+navGroup('Tương tác','fa-comments',navBtn('discussion','fa-comments','Diễn đàn','text-emerald-600')+navBtn('call','fa-video','Gọi Video HS','text-rose-600')+navBtn('rewards','fa-trophy','Huy hiệu & PH','text-amber-500'))+navGroup('Hệ thống','fa-toolbox',navBtn('advanced','fa-toolbox','Công cụ','text-rose-500')+navBtn('history','fa-clock-rotate-left','Lịch sử điểm','text-amber-600')+navBtn('import','fa-file-arrow-up','Nhập file','text-blue-600')+navBtn('settings','fa-gear','Cài đặt','text-ink-500'));
        mob.innerHTML=`<button onclick="switchTab('assignments')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-book-open text-base text-emerald-500"></i><span>Giao</span></button><button onclick="switchTab('surveys')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-square-poll-vertical text-base text-cyan-600"></i><span>Khảo sát</span></button><button onclick="switchTab('submissions')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-envelope-open-text text-base text-cyan-600"></i><span>Chấm</span></button><button onclick="switchTab('classes')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-school text-base text-blue-600"></i><span>Lớp</span></button><button onclick="switchTab('call')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-video text-base text-rose-600"></i><span>Call</span></button><button onclick="switchTab('settings')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-gear text-base"></i><span>CĐ</span></button>`;
        switchTab('assignments');
    }else if(isStudentRole()){
        nav.innerHTML=navGroup('Học tập','fa-graduation-cap',navBtn('assignments','fa-book-open','Bài tập lớp em','text-emerald-500')+navBtn('surveys','fa-square-poll-vertical','Khảo sát','text-cyan-600')+navBtn('submit','fa-calculator','Nộp bài','text-cyan-600')+navBtn('mindmap','fa-diagram-project','Sơ đồ tư duy','text-blue-600')+navBtn('flashcards','fa-clone','Flashcard 3D','text-cyan-700')+navBtn('creative','fa-lightbulb','Giả thuyết sáng tạo','text-rose-600')+navBtn('library','fa-book-bookmark','Thư viện','text-blue-600')+navBtn('materials','fa-photo-film','Học liệu','text-violet-600'))+navGroup('Khám phá KHTN','fa-flask-vial',navBtn('kahoot','fa-bolt','Đấu trường','text-amber-600')+navBtn('examroom','fa-hourglass-half','Phòng thi thử','text-rose-600')+navBtn('voice','fa-microphone-lines','Thuyết minh TN','text-cyan-700')+navBtn('annotation','fa-chart-line','Phân tích dữ liệu','text-amber-600')+navBtn('trends','fa-chart-bar','Xu hướng đề','text-blue-600'))+navGroup('Cá nhân','fa-user',navBtn('gdpt','fa-radar','Năng lực GDPT','text-violet-600')+navBtn('rewards','fa-trophy','Huy chương','text-amber-500'))+navGroup('Kết nối','fa-comments',navBtn('discussion','fa-comments','Diễn đàn','text-emerald-600')+navBtn('call','fa-video','Gọi thầy cô','text-rose-600')+navBtn('companion','fa-brain','Trợ lý AI','text-cyan-700'))+navGroup('Hệ thống','fa-cog',navBtn('settings','fa-gear','Cài đặt','text-ink-500'));
        mob.innerHTML=`<button onclick="switchTab('assignments')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-book-open text-base text-emerald-500"></i><span>Bài</span></button><button onclick="switchTab('surveys')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-square-poll-vertical text-base text-cyan-600"></i><span>Khảo sát</span></button><button onclick="switchTab('submit')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-calculator text-base text-cyan-600"></i><span>Nộp</span></button><button onclick="switchTab('mindmap')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-diagram-project text-base text-blue-600"></i><span>SĐTD</span></button><button onclick="switchTab('kahoot')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-bolt text-base text-amber-600"></i><span>ĐT</span></button><button onclick="switchTab('companion')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-brain text-base text-cyan-700"></i><span>AI</span></button><button onclick="switchTab('settings')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-gear text-base"></i><span>CĐ</span></button>`;
        switchTab('assignments');
    }else if(isParentRole()){
        nav.innerHTML=navGroup('Phụ huynh','fa-people-roof',navBtn('parent-view','fa-people-roof','Kết quả của con','text-emerald-600')+navBtn('settings','fa-gear','Cài đặt','text-ink-500'));
        mob.innerHTML=`<button onclick="switchTab('parent-view')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-people-roof text-base text-emerald-600"></i><span>Xem</span></button>`;
        switchTab('parent-view');
    }
    loadSidebarState();updateCloudStatusBadge();
}
function updateUserUI(){ if(!currentUser)return; document.getElementById('userNameDisplay').innerText=currentUser.name; const editNameBtn=document.getElementById('editTeacherNameBtn'); if(editNameBtn)editNameBtn.classList.toggle('hidden',!isTeacherRole()); const editNameBtnMobile=document.getElementById('editTeacherNameBtnMobile'); if(editNameBtnMobile)editNameBtnMobile.classList.toggle('hidden',!isTeacherRole()); document.getElementById('userEmailDisplay').innerText=currentUser.email; const init=currentUser.name.split(' ').map(n=>n[0]).slice(-2).join('').toUpperCase(); document.getElementById('userAvatar').innerText=init||'U'; document.getElementById('settingsName').value=currentUser.name; document.getElementById('settingsEmail').value=currentUser.email; document.getElementById('settingsSchool').value=currentUser.school||''; refreshGeminiUI(); refreshSupabaseUI(); updateSoundUI(); updateMusicUI(); const tg=document.getElementById('teacherGreeting'); if(tg){const isT=isTeacherRole();tg.classList.toggle('hidden',!isT);if(isT){const p=submissionsData.filter(s=>s.status==='UNGRADED'&&(isSuperAdmin()||getVisibleClassIds().includes(s.classId))).length;document.getElementById('teacherGreetingName').innerText=currentUser.name;document.getElementById('teacherGreetingMeta').innerText=`Hôm nay có ${p} bài cần chấm • ${getVisibleClasses().length} lớp`;document.getElementById('teacherGreetingAvatar').innerText=init||'GV';}} }

/* ========== TAB SWITCHING ========== */
function switchTab(tabId){
    document.querySelectorAll('.tab-content').forEach(el=>el.classList.add('hidden'));
    const t=document.getElementById(`tab-${tabId}`);if(t)t.classList.remove('hidden');
    document.querySelectorAll('.nav-btn').forEach(b=>b.classList.remove('bg-indigo-600','text-white'));
    const an=document.getElementById(`nav-${tabId}`);if(an)an.classList.add('bg-indigo-600','text-white');
    const map={ surveys:renderHVSuvveys, submit:prepareStudentSubmit, submissions:()=>{populateClassFilterDropdowns();renderSubmissionsTable();}, dashboard:()=>{populateClassFilterDropdowns();renderDashboard();}, students:()=>{populateClassFilterDropdowns();renderStudentTable();}, rubric:()=>{populateStudentDropdowns();loadStudentRubricData();}, settings:()=>{updateUserUI();refreshGeminiUI();refreshSupabaseUI();updateSoundUI();updateMusicUI();}, assignments:()=>isTeacherRole()?(populateClassFilterDropdowns(),renderAssignments()):renderStudentAssignmentsFiltered(), classes:renderClasses, library:renderLibrary, materials:renderMaterials, worklog:()=>renderWorkLog(true), discussion:()=>{loadDiscussionFromStorage();loadChatFromStorage();switchDiscTab(discTab);}, rewards:renderRewards, teachers:renderTeachersManagement, feedback:()=>renderFeedbackAdmin(true), schedule:renderAdminSchedule, overview:renderAdminOverview, macro:renderMacroReport, history:renderGradeHistory, khbd:renderKHBDList, call:initCallPanel, import:()=>{populateClassFilterDropdowns();populateImportClassSelect();}, 'parent-view':refreshParentView, mindmap:()=>setTimeout(renderMindmap,200), flashcards:renderFlashcards, creative:renderCreative, kahoot:renderKahootLeaderboard, annotation:renderAnnotation, trends:()=>setTimeout(renderTrends,200), hocba:()=>setTimeout(renderHocBa,200), gdpt:()=>setTimeout(renderGdptRadar,200), voice:()=>{if(typeof updateVoiceSample==='function')updateVoiceSample();} };
    if(map[tabId])map[tabId]();
    if(tabId==='gdpt')applyGdptStudentRestriction();
}



/* ========== CLASS SURVEYS — FORMS WORKSPACE 6.2.5+ ========== */
var hvSurveyDraftQuestions=[];
var hvSurveyEditingId=null;
var hvSurveySourceText='';
function hvSurveyUuid(){return window.crypto&&crypto.randomUUID?crypto.randomUUID():'Q_'+Date.now()+'_'+Math.random().toString(36).slice(2,8);}
function hvSurveyEsc(v){return escapeHtml(String(v==null?'':v));}
function hvSurveyClassLabel(id){const c=getClassById(id);return c?c.name+' · '+c.code:id;}
function hvSurveyDateValue(v){if(!v)return '';const d=new Date(v);if(Number.isNaN(d.getTime()))return '';return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);}
function hvSurveyDateISO(v){if(!v)return null;const d=new Date(v);return Number.isNaN(d.getTime())?null:d.toISOString();}
function hvSurveyResetEditor(){
    hvSurveyEditingId=null;hvSurveyDraftQuestions=[];hvSurveySourceText='';
    ['hvSurveyTitle','hvSurveyDescription','hvSurveyOpenAt','hvSurveyCloseAt'].forEach(id=>{const e=document.getElementById(id);if(e)e.value='';});
    const b=document.getElementById('hvSurveySaveButton');if(b)b.textContent='Lưu bản nháp khảo sát';
    const h=document.getElementById('hvSurveyEditorHeading');if(h)h.textContent='Tạo khảo sát mới';
    const f=document.getElementById('hvSurveyCancelEdit');if(f)f.classList.add('hidden');
    hvSurveyRenderQuestionEditor();
}
function renderHVSuvveys(){
    const root=document.getElementById('tab-surveys');if(!root)return;
    const tPane=document.getElementById('hvSurveyTeacherPane'),sPane=document.getElementById('hvSurveyStudentPane');
    if(isTeacherRole()){if(tPane)tPane.classList.remove('hidden');if(sPane)sPane.classList.add('hidden');hvRenderSurveyTeacher();}
    else if(isStudentRole()){if(tPane)tPane.classList.add('hidden');if(sPane)sPane.classList.remove('hidden');hvRenderSurveyStudent();}
}
function hvRenderSurveyTeacher(){
    const cls=getVisibleClasses();const select=document.getElementById('hvSurveyClassIds');
    if(select){const chosen=Array.from(select.selectedOptions||[]).map(x=>x.value);select.innerHTML=cls.map(c=>`<option value="${hvSurveyEsc(c.id)}" ${chosen.includes(c.id)?'selected':''}>${hvSurveyEsc(c.name)} · ${hvSurveyEsc(c.code)}</option>`).join('');}
    const list=document.getElementById('hvSurveyList');if(!list)return;
    const surveys=(classSurveysData||[]).filter(s=>s.creatorId===currentUser.authId||isSuperAdmin()||(s.targetClassIds||[]).some(id=>getVisibleClassIds().includes(id))).sort((a,b)=>String(b.createdAt||'').localeCompare(String(a.createdAt||'')));
    if(!surveys.length){list.innerHTML='<p class="text-xs text-ink-400 italic">Chưa có khảo sát. Chọn lớp, thêm câu hỏi hoặc tải tài liệu để AI tạo bản nháp.</p>';return;}
    list.innerHTML=surveys.map(s=>{
        const responses=(classSurveyResponsesData||[]).filter(r=>r.surveyId===s.id);
        const canEdit=isSuperAdmin()||s.creatorId===currentUser.authId;
        const now=Date.now(),scheduled=s.status==='published'&&s.opensAt&&new Date(s.opensAt).getTime()>now,expired=s.status==='published'&&s.closesAt&&new Date(s.closesAt).getTime()<now;
        const open=s.status==='published'&&!scheduled&&!expired;
        const statusText=open?'Đang mở':scheduled?'Chờ mở theo lịch':expired?'Đã hết hạn':s.status==='closed'?'Đã đóng':'Bản nháp';
        const dates=[s.opensAt?'Mở: '+new Date(s.opensAt).toLocaleString('vi-VN'):'',s.closesAt?'Đóng: '+new Date(s.closesAt).toLocaleString('vi-VN'):''].filter(Boolean).join(' · ');
        return `<article class="rounded-2xl border border-ink-100 bg-white p-4 space-y-3">
          <div class="flex flex-wrap justify-between gap-2"><div class="min-w-0"><h3 class="font-black text-sm">${hvSurveyEsc(s.title)}</h3><p class="text-[10px] text-ink-500 mt-1">${(s.targetClassIds||[]).map(hvSurveyClassLabel).map(hvSurveyEsc).join(' · ')}</p>${dates?`<p class="text-[10px] text-ink-400 mt-1">${hvSurveyEsc(dates)}</p>`:''}</div><span class="text-[10px] rounded-full px-2 py-1 h-fit ${open?'bg-emerald-50 text-emerald-700':s.status==='closed'||expired?'bg-slate-100 text-slate-700':'bg-amber-50 text-amber-700'}">${statusText}</span></div>
          <p class="text-xs text-ink-600">${hvSurveyEsc(s.description||'')}</p>
          <div class="grid grid-cols-3 gap-2"><div class="rounded-xl bg-slate-50 p-2"><b class="block text-base">${(s.questions||[]).length}</b><span class="text-[10px] text-slate-500">Câu hỏi</span></div><div class="rounded-xl bg-cyan-50 p-2"><b class="block text-base">${responses.length}</b><span class="text-[10px] text-slate-500">Phản hồi</span></div><div class="rounded-xl bg-emerald-50 p-2"><b class="block text-base">${(s.targetClassIds||[]).length}</b><span class="text-[10px] text-slate-500">Lớp nhận</span></div></div>
          <div class="flex flex-wrap gap-2 items-center">${canEdit&&s.status==='draft'?`<button class="btn-ghost text-[11px] px-3 py-1.5 rounded-lg" onclick="hvSurveyEdit('${s.id}')"><i class="fa-solid fa-pen mr-1"></i>Chỉnh sửa</button>`:''}
          ${canEdit&&s.status!=='published'?`<button class="btn-primary text-[11px] px-3 py-1.5 rounded-lg" onclick="hvSetSurveyStatus('${s.id}','published')">Mở khảo sát</button>`:''}
          ${canEdit&&s.status==='published'?`<button class="btn-ghost text-[11px] px-3 py-1.5 rounded-lg" onclick="hvSetSurveyStatus('${s.id}','closed')">Đóng khảo sát</button>`:''}
          ${canEdit&&s.status==='closed'?`<button class="btn-ghost text-[11px] px-3 py-1.5 rounded-lg" onclick="hvSetSurveyStatus('${s.id}','published')">Mở lại</button>`:''}
          <button class="btn-ghost text-[11px] px-3 py-1.5 rounded-lg" onclick="hvShowSurveyResults('${s.id}')">Xem tổng hợp</button><button class="btn-ghost text-[11px] px-3 py-1.5 rounded-lg" onclick="hvExportSurvey('${s.id}')">Xuất Excel</button></div>
          <div id="hvSurveyResults-${s.id}" class="hidden"></div>
        </article>`;
    }).join('');
}
function hvSurveyAddQuestion(type){hvSurveyDraftQuestions.push({id:hvSurveyUuid(),type:type||'short',label:'',required:true,options:[],aiNeedsReview:false});hvSurveyRenderQuestionEditor();}
function hvSurveySetOptions(index,raw){if(!hvSurveyDraftQuestions[index])return;hvSurveyDraftQuestions[index].options=String(raw||'').split(/\r?\n|\|/).map(x=>x.trim()).filter(Boolean);}
function hvSurveyRenderQuestionEditor(){
    const box=document.getElementById('hvSurveyQuestionEditor');if(!box)return;
    box.innerHTML=hvSurveyDraftQuestions.map((q,i)=>`<div class="rounded-xl border border-ink-100 bg-white p-3 space-y-2">
      <div class="flex flex-wrap gap-2 items-center"><b class="text-xs">Câu ${i+1}</b><select class="input-editorial text-xs rounded-lg px-2 py-1" onchange="hvSurveyDraftQuestions[${i}].type=this.value;hvSurveyRenderQuestionEditor()"><option value="short" ${q.type==='short'?'selected':''}>Trả lời ngắn</option><option value="paragraph" ${q.type==='paragraph'?'selected':''}>Đoạn văn</option><option value="single" ${q.type==='single'?'selected':''}>Một lựa chọn</option><option value="multiple" ${q.type==='multiple'?'selected':''}>Nhiều lựa chọn</option><option value="scale" ${q.type==='scale'?'selected':''}>Thang điểm 1–5</option></select><label class="text-[10px] flex items-center gap-1"><input type="checkbox" ${q.required?'checked':''} onchange="hvSurveyDraftQuestions[${i}].required=this.checked"> Bắt buộc</label>${q.aiNeedsReview?`<label class="text-[10px] flex items-center gap-1 text-amber-700"><input type="checkbox" onchange="hvSurveyDraftQuestions[${i}].aiNeedsReview=!this.checked"> Đã kiểm tra câu AI</label>`:''}<button type="button" class="ml-auto text-rose-600 text-xs" onclick="hvSurveyDraftQuestions.splice(${i},1);hvSurveyRenderQuestionEditor()"><i class="fa-solid fa-trash"></i></button></div>
      <input class="input-editorial w-full px-3 py-2 rounded-lg text-xs" value="${hvSurveyEsc(q.label)}" placeholder="Nội dung câu hỏi" oninput="hvSurveyDraftQuestions[${i}].label=this.value">
      ${['single','multiple'].includes(q.type)?`<textarea rows="2" class="input-editorial w-full px-3 py-2 rounded-lg text-xs" placeholder="Mỗi lựa chọn một dòng" oninput="hvSurveySetOptions(${i},this.value)">${hvSurveyEsc((q.options||[]).join('\n'))}</textarea><p class="text-[10px] text-ink-400">Có ${(q.options||[]).length} lựa chọn. Học sinh ${q.type==='single'?'chọn một':'có thể chọn nhiều'}.</p>`:''}
    </div>`).join('')||'<p class="text-xs text-ink-400">Chưa có câu hỏi. Chọn loại câu hỏi hoặc dùng AI tạo từ tài liệu.</p>';
}
function hvSurveyEdit(id){
    const s=(classSurveysData||[]).find(x=>x.id===id);if(!s||(!isSuperAdmin()&&s.creatorId!==currentUser.authId)){showToast('Bạn chỉ sửa được khảo sát do mình tạo.','error');return;}if(s.status!=='draft'){showToast('Chỉ chỉnh sửa được bản nháp. Với khảo sát đã mở/đóng, hãy tạo khảo sát mới để không làm sai lệch các phản hồi đã ghi nhận.','error');return;}
    hvSurveyEditingId=id;document.getElementById('hvSurveyTitle').value=s.title||'';document.getElementById('hvSurveyDescription').value=s.description||'';
    const sel=document.getElementById('hvSurveyClassIds');Array.from(sel.options).forEach(o=>o.selected=(s.targetClassIds||[]).includes(o.value));
    document.getElementById('hvSurveyOpenAt').value=hvSurveyDateValue(s.opensAt);document.getElementById('hvSurveyCloseAt').value=hvSurveyDateValue(s.closesAt);
    hvSurveyDraftQuestions=(s.questions||[]).map(q=>({...q,options:Array.isArray(q.options)?q.options.slice():[]}));
    document.getElementById('hvSurveyEditorHeading').textContent='Chỉnh sửa khảo sát';document.getElementById('hvSurveySaveButton').textContent='Lưu thay đổi';document.getElementById('hvSurveyCancelEdit').classList.remove('hidden');hvSurveyRenderQuestionEditor();
    document.getElementById('hvSurveyTitle').scrollIntoView({behavior:'smooth',block:'center'});
}
async function hvSurveySaveDraft(){
    if(!isTeacherRole()||!currentUser.authId){showToast('Cần tài khoản giáo viên Auth.','error');return;}
    const title=document.getElementById('hvSurveyTitle')?.value.trim()||'',desc=document.getElementById('hvSurveyDescription')?.value.trim()||'';
    const target=Array.from(document.getElementById('hvSurveyClassIds')?.selectedOptions||[]).map(x=>x.value);
    const questions=hvSurveyDraftQuestions.map(q=>({...q,label:String(q.label||'').trim(),options:Array.isArray(q.options)?q.options.map(String):[]}));
    const opensAt=hvSurveyDateISO(document.getElementById('hvSurveyOpenAt')?.value),closesAt=hvSurveyDateISO(document.getElementById('hvSurveyCloseAt')?.value);
    if(!title||!target.length||!questions.length||questions.some(q=>!q.label)){showToast('Nhập tiêu đề, chọn ít nhất một lớp và điền câu hỏi.','error');return;}
    if(target.some(id=>!getVisibleClassIds().includes(id))){showToast('Có lớp bạn không được phân công.','error');return;}
    if(questions.some(q=>['single','multiple'].includes(q.type)&&q.options.length<2)){showToast('Câu hỏi lựa chọn phải có ít nhất hai phương án.','error');return;}
    if(opensAt&&closesAt&&new Date(closesAt)<=new Date(opensAt)){showToast('Thời điểm đóng phải sau thời điểm mở.','error');return;}
    const row={title,description:desc,target_class_ids:target,questions,status:'draft',allow_anonymous:false,opens_at:opensAt,closes_at:closesAt,updated_at:new Date().toISOString()};
    const save=document.getElementById('hvSurveySaveButton');if(save){save.disabled=true;save.textContent='Đang lưu…';}
    try{
        if(hvSurveyEditingId){const old=(classSurveysData||[]).find(x=>x.id===hvSurveyEditingId);if(!old||old.status!=='draft'||(!isSuperAdmin()&&old.creatorId!==currentUser.authId))throw new Error('Chỉ người tạo/quản trị được sửa khảo sát bản nháp.');
            const {error}=await SupabaseDB.client.from('class_surveys').update(row).eq('id',hvSurveyEditingId);if(error)throw error;
        }else{row.creator_id=currentUser.authId;const ok=await SupabaseDB.commit(()=>SupabaseDB.insert('class_surveys',row));if(!ok)return;}
        const targetId=hvSurveyEditingId;hvSurveyResetEditor();await SupabaseDB.syncTable('class_surveys');renderHVSuvveys();showToast(targetId?'Đã cập nhật khảo sát.':'Đã lưu bản nháp khảo sát. Hãy xem trước trước khi mở.','success');
    }catch(err){showToast('Không lưu được khảo sát: '+(err.message||err),'error');}
    finally{if(save){save.disabled=false;save.textContent=hvSurveyEditingId?'Lưu thay đổi':'Lưu bản nháp khảo sát';}}
}
async function hvSurveyAnalyzeFile(input){
    const file=input&&input.files&&input.files[0];if(input)input.value='';if(!file)return;
    const status=document.getElementById('hvSurveyAIStatus');if(status)status.textContent='Đang đọc '+file.name+'…';
    try{
        if(typeof hvExtractAssignmentText!=='function')throw new Error('Bộ đọc tài liệu chưa khởi tạo.');
        hvSurveySourceText=await hvExtractAssignmentText(file);if(!hvSurveySourceText.trim())throw new Error('Không trích xuất được văn bản từ tệp.');
        if(!window.HVAIRouter||!window.HVAIRouter.available())throw new Error('AI Router chưa sẵn sàng. Hãy đăng nhập và kiểm tra ai-orchestrator.');
        if(status)status.textContent='Đã đọc tệp. AI đang tạo cấu trúc biểu mẫu…';
        const system='Bạn là chuyên gia thiết kế Google Forms cho trường học. Trả DUY NHẤT JSON {"title":"...","description":"...","questions":[{"type":"short|paragraph|single|multiple|scale","label":"...","options":["..."],"required":true}]}. Chuyển nội dung nguồn thành khảo sát/phiếu thu thập thông tin, không tạo câu hỏi thi có đáp án. Nếu nguồn có câu hỏi, giữ đúng ý. Với câu hỏi đóng, đề xuất lựa chọn trung tính, không dẫn dắt. Scale là thang 1–5. Tối đa 20 câu.';
        const raw=await window.HVAIRouter.generate({prompt:'Tạo bản nháp khảo sát từ tài liệu sau. Chọn loại câu hỏi phù hợp, không thêm chế độ ẩn danh.\n\n'+hvSurveySourceText.slice(0,36000),systemPrompt:system,temperature:0.2,maxTokens:5000,task:'quiz'});
        const parsed=hvAssessmentParseJSON(raw);if(!Array.isArray(parsed.questions)||!parsed.questions.length)throw new Error('AI chưa nhận diện được câu hỏi khảo sát.');
        if(parsed.title&&!document.getElementById('hvSurveyTitle').value.trim())document.getElementById('hvSurveyTitle').value=String(parsed.title).slice(0,200);
        if(parsed.description&&!document.getElementById('hvSurveyDescription').value.trim())document.getElementById('hvSurveyDescription').value=String(parsed.description).slice(0,2000);
        hvSurveyDraftQuestions=parsed.questions.slice(0,20).map(q=>{
            let type=String(q.type||'short').toLowerCase();if(['mcq','multiple_choice','radio'].includes(type))type='single';if(['checkbox','checklist'].includes(type))type='multiple';if(!['short','paragraph','single','multiple','scale'].includes(type))type='short';
            let opts=Array.isArray(q.options)?q.options.map(String):[];if(type==='single'&&opts.length<2&&/đúng|sai/i.test(q.label||''))opts=['Đúng','Sai'];
            return {id:hvSurveyUuid(),type,label:String(q.label||q.text||'').trim(),required:q.required!==false,options:opts,aiNeedsReview:true};
        }).filter(q=>q.label);
        hvSurveyRenderQuestionEditor();if(status)status.textContent='Đã tạo '+hvSurveyDraftQuestions.length+' câu hỏi từ '+file.name+'. Hãy rà soát từng câu trước khi lưu.';
        showToast('AI đã tạo bản nháp khảo sát từ tệp. Hãy kiểm tra nội dung trước khi lưu.','success');
    }catch(err){if(status)status.textContent='Không tạo được khảo sát: '+(err.message||err);showToast('AI khảo sát: '+(err.message||err),'error');}
}
async function hvSetSurveyStatus(id,status){
    const s=(classSurveysData||[]).find(x=>x.id===id);if(!s||(!isSuperAdmin()&&s.creatorId!==currentUser.authId)){showToast('Bạn chỉ đổi trạng thái khảo sát do mình tạo.','error');return;}
    if(status==='published'&&(!(s.questions||[]).length||!(s.targetClassIds||[]).length)){showToast('Khảo sát cần có câu hỏi và lớp nhận trước khi mở.','error');return;}
    if(status==='published'&&(s.questions||[]).some(q=>q.aiNeedsReview)){showToast('Chưa thể mở khảo sát: hãy chỉnh sửa bản nháp và xác nhận đã kiểm tra từng câu hỏi do AI tạo.','error');return;}
    const {error}=await SupabaseDB.client.from('class_surveys').update({status,updated_at:new Date().toISOString()}).eq('id',id);if(error){showToast(error.message,'error');return;}await SupabaseDB.syncTable('class_surveys');renderHVSuvveys();
}
function hvRenderSurveyStudent(){
    const box=document.getElementById('hvSurveyStudentList');if(!box||!isStudentRole())return;
    const cid=currentClassIdForUser;const mine=(classSurveyResponsesData||[]).filter(r=>r.studentId===currentUser.studentId&&r.classId===cid);
    const surveys=(classSurveysData||[]).filter(s=>s.status==='published'&&(s.targetClassIds||[]).includes(cid)&&(!s.opensAt||new Date(s.opensAt)<=new Date())&&(!s.closesAt||new Date(s.closesAt)>=new Date()));
    if(!surveys.length){box.innerHTML='<p class="text-xs text-ink-400 italic">Hiện không có khảo sát đang mở cho lớp em.</p>';return;}
    box.innerHTML=surveys.map(s=>{const submitted=mine.some(r=>r.surveyId===s.id);return `<article class="max-w-3xl mx-auto rounded-2xl border border-ink-100 bg-white p-4 md:p-6 space-y-3"><div class="border-l-4 border-cyan-600 pl-3"><h3 class="font-black text-base">${hvSurveyEsc(s.title)}</h3><p class="text-xs text-ink-600 mt-1">${hvSurveyEsc(s.description||'')}</p><p class="text-[10px] text-ink-400 mt-1">${(s.questions||[]).length} câu hỏi · Phản hồi gắn với tài khoản học sinh</p></div>${submitted?'<p class="rounded-xl bg-emerald-50 text-emerald-800 p-3 text-xs font-bold">Đã gửi phản hồi. Cảm ơn em!</p>':`<form onsubmit="hvSubmitSurvey(event,'${s.id}')" class="space-y-4">${(s.questions||[]).map((q,i)=>`<div class="rounded-xl border border-ink-100 p-3 space-y-2"><label class="block text-xs font-bold">${i+1}. ${hvSurveyEsc(q.label)} ${q.required?'<span class="text-rose-600">*</span>':''}</label>${hvSurveyInput(q)}</div>`).join('')}<button type="submit" class="btn-primary text-xs font-bold px-5 py-2.5 rounded-xl">Gửi phản hồi</button></form>`}</article>`;}).join('');
}
function hvSurveyInput(q){
    const n='hvq_'+q.id;
    if(q.type==='paragraph')return `<textarea name="${hvSurveyEsc(n)}" rows="4" class="input-editorial w-full rounded-lg p-3 text-xs" placeholder="Câu trả lời của em…" ${q.required?'required':''}></textarea>`;
    if(q.type==='single')return (q.options||[]).map((o,i)=>`<label class="flex items-center gap-2 text-xs py-2 px-2 rounded-lg hover:bg-slate-50"><input type="radio" name="${hvSurveyEsc(n)}" value="${hvSurveyEsc(o)}" ${q.required?'required':''}> ${hvSurveyEsc(o)}</label>`).join('');
    if(q.type==='multiple')return (q.options||[]).map(o=>`<label class="flex items-center gap-2 text-xs py-2 px-2 rounded-lg hover:bg-slate-50"><input type="checkbox" name="${hvSurveyEsc(n)}" value="${hvSurveyEsc(o)}"> ${hvSurveyEsc(o)}</label>`).join('');
    if(q.type==='scale')return `<div class="flex flex-wrap gap-2">${[1,2,3,4,5].map(x=>`<label class="flex items-center gap-1 border rounded-lg px-3 py-2 text-xs"><input type="radio" name="${hvSurveyEsc(n)}" value="${x}" ${q.required?'required':''}> ${x}</label>`).join('')}</div>`;
    return `<input name="${hvSurveyEsc(n)}" type="text" class="input-editorial w-full rounded-lg p-3 text-xs" placeholder="Câu trả lời ngắn…" ${q.required?'required':''}>`;
}
async function hvSubmitSurvey(e,id){
    e.preventDefault();const survey=(classSurveysData||[]).find(x=>x.id===id);if(!survey||!isStudentRole())return;
    const form=e.currentTarget,answers={};for(const q of survey.questions||[]){const name='hvq_'+q.id;let value;if(q.type==='multiple')value=Array.from(form.querySelectorAll(`[name="${name}"]:checked`)).map(x=>x.value);else if(q.type==='single'||q.type==='scale')value=form.querySelector(`[name="${name}"]:checked`)?.value||'';else value=form.elements[name]?.value||'';if(q.required&&(!value||(Array.isArray(value)&&!value.length))){showToast('Vui lòng trả lời câu bắt buộc: '+q.label,'error');return;}answers[q.id]=value;}
    const row={survey_id:id,respondent_id:currentUser.authId,student_id:currentUser.studentId,class_id:currentClassIdForUser,answers};
    const {error}=await SupabaseDB.client.from('class_survey_responses').insert(row);if(error){showToast(/duplicate|unique/i.test(error.message||'')?'Em đã gửi phản hồi khảo sát này.':error.message,'error');return;}
    await SupabaseDB.syncTable('class_survey_responses');renderHVSuvveys();showToast('Đã gửi phản hồi. Cảm ơn em!','success');
}
function hvSurveyAnswerText(s,r){return (s.questions||[]).map(q=>q.label+': '+(Array.isArray(r.answers?.[q.id])?r.answers[q.id].join(', '):r.answers?.[q.id]??'')).join(' | ');}
function hvShowSurveyResults(id){
    const s=(classSurveysData||[]).find(x=>x.id===id);const box=document.getElementById('hvSurveyResults-'+id);if(!s||!box)return;const responses=(classSurveyResponsesData||[]).filter(r=>r.surveyId===id);box.classList.toggle('hidden');if(box.classList.contains('hidden'))return;
    const summaries=(s.questions||[]).map((q,qi)=>{
        const vals=responses.map(r=>r.answers?.[q.id]).filter(v=>v!==undefined&&v!==null&&v!=='');
        if(['single','multiple','scale'].includes(q.type)){
            const opts=q.type==='scale'?['1','2','3','4','5']:(q.options||[]);const bars=opts.map(o=>{const count=vals.reduce((n,v)=>n+(Array.isArray(v)?(v.includes(o)?1:0):(String(v)===String(o)?1:0)),0);const pct=responses.length?Math.round(count/responses.length*100):0;return `<div class="space-y-1"><div class="flex justify-between text-[10px]"><span>${hvSurveyEsc(o)}</span><b>${count} (${pct}%)</b></div><div class="h-2 rounded-full bg-slate-100 overflow-hidden"><div class="h-full bg-cyan-600 rounded-full" style="width:${pct}%"></div></div></div>`;}).join('');return `<section class="rounded-xl border border-ink-100 p-3 space-y-2"><b class="text-xs">${qi+1}. ${hvSurveyEsc(q.label)}</b><p class="text-[10px] text-ink-400">${vals.length} câu trả lời hợp lệ</p>${bars}</section>`;
        }
        const samples=vals.slice(0,8).map(v=>`<li class="text-[10px] text-ink-600 border-b py-1">${hvSurveyEsc(v)}</li>`).join('');return `<section class="rounded-xl border border-ink-100 p-3 space-y-2"><b class="text-xs">${qi+1}. ${hvSurveyEsc(q.label)}</b><p class="text-[10px] text-ink-400">${vals.length} câu trả lời</p><ul>${samples||'<li class="text-[10px] text-ink-400">Chưa có câu trả lời.</li>'}</ul></section>`;
    }).join('');
    const detail=responses.map(r=>{const st=studentsData.find(x=>x.id===r.studentId&&x.classId===r.classId);return `<tr class="border-b"><td class="p-2">${hvSurveyEsc(hvSurveyClassLabel(r.classId))}</td><td class="p-2 font-mono">${hvSurveyEsc(r.studentId)}</td><td class="p-2">${hvSurveyEsc(st?.name||'Không tìm thấy roster')}</td><td class="p-2">${hvSurveyEsc(r.submittedAt?new Date(r.submittedAt).toLocaleString('vi-VN'):'')}</td><td class="p-2 min-w-64">${hvSurveyEsc(hvSurveyAnswerText(s,r))}</td></tr>`;}).join('');
    box.innerHTML=`<div class="space-y-3 pt-3"><div class="flex flex-wrap gap-2"><span class="rounded-lg bg-cyan-50 px-3 py-2 text-xs font-bold">${responses.length} phản hồi đã gửi</span><span class="rounded-lg bg-slate-50 px-3 py-2 text-xs">${(s.targetClassIds||[]).length} lớp được chọn</span></div><div class="grid grid-cols-1 md:grid-cols-2 gap-2">${summaries}</div><h4 class="font-bold text-xs pt-2">Phản hồi từng học sinh</h4><div class="overflow-auto max-h-96"><table class="w-full text-xs"><thead><tr class="bg-paper-50"><th class="p-2 text-left">Lớp</th><th class="p-2 text-left">Mã HS</th><th class="p-2 text-left">Họ tên</th><th class="p-2 text-left">Thời gian</th><th class="p-2 text-left">Nội dung</th></tr></thead><tbody>${detail||'<tr><td colspan="5" class="p-4 text-center text-ink-400">Chưa có phản hồi.</td></tr>'}</tbody></table></div></div>`;
}
async function hvExportSurvey(id){
    if(typeof hvEnsure==='function')await hvEnsure('xlsx');if(!window.XLSX){showToast('Không tải được bộ xuất Excel.','error');return;}
    const s=(classSurveysData||[]).find(x=>x.id===id);if(!s)return;const responses=(classSurveyResponsesData||[]).filter(r=>r.surveyId===id);
    const rows=responses.map(r=>{const st=studentsData.find(x=>x.id===r.studentId&&x.classId===r.classId);const o={'Mã HS':r.studentId,'Họ tên':st?.name||'','Lớp':hvSurveyClassLabel(r.classId),'Thời gian':r.submittedAt};(s.questions||[]).forEach(q=>o[q.label]=Array.isArray(r.answers?.[q.id])?r.answers[q.id].join(', '):r.answers?.[q.id]??'');return o;});
    const wb=window.XLSX.utils.book_new();window.XLSX.utils.book_append_sheet(wb,window.XLSX.utils.json_to_sheet(rows),'PhanHoi');
    const summary=[];(s.questions||[]).forEach(q=>{if(!['single','multiple','scale'].includes(q.type))return;const opts=q.type==='scale'?['1','2','3','4','5']:(q.options||[]);opts.forEach(o=>{const count=responses.reduce((n,r)=>{const v=r.answers?.[q.id];return n+(Array.isArray(v)?(v.includes(o)?1:0):(String(v)===String(o)?1:0));},0);summary.push({'Câu hỏi':q.label,'Lựa chọn':o,'Số lượt':count});});});if(summary.length)window.XLSX.utils.book_append_sheet(wb,window.XLSX.utils.json_to_sheet(summary),'TongHop');
    window.XLSX.writeFile(wb,'KHTN_HUB_KhaoSat_'+id+'.xlsx');
}
