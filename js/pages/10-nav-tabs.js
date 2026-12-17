
/* ============================================================
   Physics Hub 6.2.5.43 — JAVASCRIPT PHẦN 2
   ============================================================ */

/* ========== NAV ========== */
function navGroup(title,icon,items){return `<div class="nav-group"><div class="nav-group-title"><i class="fa-solid ${icon}"></i> ${title}</div><div class="nav-group-items">${items}</div></div>`;}
function navBtn(tabId,icon,label,color){return `<button onclick="switchTab('${tabId}')" id="nav-${tabId}" class="nav-btn w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl font-semibold text-xs text-ink-500"><i class="fa-solid ${icon} w-5 text-center ${color||'text-cyan-600'} text-sm"></i><span>${label}</span></button>`;}
function setupNavigationByRole(){
    const user=(typeof currentUser!=='undefined'&&currentUser)||window.currentUser||null;
    if(!user)return;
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
        nav.innerHTML=navGroup('Dạy học','fa-chalkboard-user',navBtn('assignments','fa-book-open','Giao bài','text-emerald-500')+navBtn('submissions','fa-envelope-open-text','Bài nộp','text-cyan-600')+navBtn('rubric','fa-wand-magic-sparkles','Chấm Rubric','text-amber-500')+navBtn('khbd','fa-book-bookmark','KHBD','text-blue-600')+navBtn('materials','fa-photo-film','Học liệu','text-violet-600')+navBtn('worklog','fa-user-clock','Nhật ký làm bài','text-amber-500'))+navGroup('Lớp & HS','fa-users',navBtn('classes','fa-school','Quản lý lớp','text-blue-600')+navBtn('students','fa-address-book','Sổ điểm','text-emerald-600')+navBtn('dashboard','fa-chart-pie','Tổng quan','text-cyan-600')+navBtn('hocba','fa-scroll','Học bạ số','text-amber-600'))+navGroup('Tương tác','fa-comments',navBtn('discussion','fa-comments','Diễn đàn','text-emerald-600')+navBtn('call','fa-video','Gọi Video HS','text-rose-600')+navBtn('rewards','fa-trophy','Huy hiệu & PH','text-amber-500'))+navGroup('Hệ thống','fa-toolbox',navBtn('advanced','fa-toolbox','Công cụ','text-rose-500')+navBtn('history','fa-clock-rotate-left','Lịch sử điểm','text-amber-600')+navBtn('import','fa-file-arrow-up','Nhập file','text-blue-600')+navBtn('settings','fa-gear','Cài đặt','text-ink-500'));
        mob.innerHTML=`<button onclick="switchTab('assignments')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-book-open text-base text-emerald-500"></i><span>Giao</span></button><button onclick="switchTab('submissions')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-envelope-open-text text-base text-cyan-600"></i><span>Chấm</span></button><button onclick="switchTab('classes')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-school text-base text-blue-600"></i><span>Lớp</span></button><button onclick="switchTab('call')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-video text-base text-rose-600"></i><span>Call</span></button><button onclick="switchTab('settings')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-gear text-base"></i><span>CĐ</span></button>`;
        switchTab('assignments');
    }else if(isStudentRole()){
        nav.innerHTML=navGroup('Học tập','fa-graduation-cap',navBtn('my-classes','fa-layer-group','Các lớp','text-cyan-700')+navBtn('assignments','fa-book-open','Bài tập lớp em','text-emerald-500')+navBtn('submit','fa-calculator','Nộp bài','text-cyan-600')+navBtn('mindmap','fa-diagram-project','Sơ đồ tư duy','text-blue-600')+navBtn('flashcards','fa-clone','Flashcard 3D','text-cyan-700')+navBtn('creative','fa-lightbulb','Giả thuyết sáng tạo','text-rose-600')+navBtn('library','fa-book-bookmark','Thư viện','text-blue-600')+navBtn('materials','fa-photo-film','Học liệu','text-violet-600'))+navGroup('Khám phá Vật lí','fa-atom',navBtn('kahoot','fa-bolt','Đấu trường','text-amber-600')+navBtn('examroom','fa-hourglass-half','Phòng thi thử','text-rose-600')+navBtn('voice','fa-microphone-lines','Thuyết minh TN','text-cyan-700')+navBtn('annotation','fa-chart-line','Phân tích dữ liệu','text-amber-600')+navBtn('trends','fa-chart-bar','Xu hướng đề','text-blue-600'))+navGroup('Cá nhân','fa-user',navBtn('gdpt','fa-radar','Năng lực GDPT','text-violet-600')+navBtn('rewards','fa-trophy','Huy chương','text-amber-500')+navBtn('student-results','fa-clock-rotate-left','Lịch sử / Kết quả','text-cyan-700'))+navGroup('Kết nối','fa-comments',navBtn('discussion','fa-comments','Diễn đàn','text-emerald-600')+navBtn('call','fa-video','Gọi thầy cô','text-rose-600')+navBtn('companion','fa-brain','Trợ lý AI','text-cyan-700'))+navGroup('Hệ thống','fa-cog',navBtn('settings','fa-gear','Cài đặt','text-ink-500'));
        mob.innerHTML=`<button onclick="switchTab('my-classes')" class="flex flex-col items-center py-1 px-2 text-cyan-700 text-[10px] font-bold"><i class="fa-solid fa-layer-group text-base"></i><span>Lớp</span></button><button onclick="switchTab('assignments')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-book-open text-base text-emerald-500"></i><span>Bài</span></button><button onclick="switchTab('submit')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-calculator text-base text-cyan-600"></i><span>Nộp</span></button><button onclick="switchTab('mindmap')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-diagram-project text-base text-blue-600"></i><span>SĐTD</span></button><button onclick="switchTab('kahoot')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-bolt text-base text-amber-600"></i><span>ĐT</span></button><button onclick="switchTab('companion')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-brain text-base text-cyan-700"></i><span>AI</span></button><button onclick="switchTab('student-results')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-clock-rotate-left text-base text-cyan-700"></i><span>KQ</span></button><button onclick="switchTab('settings')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-gear text-base"></i><span>CĐ</span></button>`;
        switchTab('assignments');
    }else if(isParentRole()){
        nav.innerHTML=navGroup('Phụ huynh','fa-people-roof',navBtn('parent-view','fa-people-roof','Kết quả của con','text-emerald-600')+navBtn('settings','fa-gear','Cài đặt','text-ink-500'));
        mob.innerHTML=`<button onclick="switchTab('parent-view')" class="flex flex-col items-center py-1 px-2 text-ink-500 text-[10px]"><i class="fa-solid fa-people-roof text-base text-emerald-600"></i><span>Xem</span></button>`;
        switchTab('parent-view');
    }
    loadSidebarState();updateCloudStatusBadge();
}
function updateUserUI(){
    const user=(typeof currentUser!=='undefined'&&currentUser)||window.currentUser||null;
    if(!user)return;
    const name=String(user.name||'Học sinh'),email=String(user.email||'');
    const nameNode=document.getElementById('userNameDisplay');if(nameNode)nameNode.innerText=name;
    const editNameBtn=document.getElementById('editTeacherNameBtn');if(editNameBtn)editNameBtn.classList.toggle('hidden',!isTeacherRole());
    const editNameBtnMobile=document.getElementById('editTeacherNameBtnMobile');if(editNameBtnMobile)editNameBtnMobile.classList.toggle('hidden',!isTeacherRole());
    const emailNode=document.getElementById('userEmailDisplay');if(emailNode)emailNode.innerText=email;
    const init=name.split(' ').map(n=>n[0]).slice(-2).join('').toUpperCase();
    const avatar=document.getElementById('userAvatar');if(avatar)avatar.innerText=init||'U';
    const settingsName=document.getElementById('settingsName');if(settingsName)settingsName.value=name;
    const settingsEmail=document.getElementById('settingsEmail');if(settingsEmail)settingsEmail.value=email;
    const settingsSchool=document.getElementById('settingsSchool');if(settingsSchool)settingsSchool.value=user.school||'';
    refreshGeminiUI();refreshSupabaseUI();updateSoundUI();updateMusicUI();if(typeof updateThemeUI==='function')updateThemeUI();
    const tg=document.getElementById('teacherGreeting');
    if(tg){const isT=isTeacherRole();tg.classList.toggle('hidden',!isT);if(isT){const p=submissionsData.filter(s=>s.status==='UNGRADED'&&(isSuperAdmin()||getVisibleClassIds().includes(s.classId))).length;document.getElementById('teacherGreetingName').innerText=name;document.getElementById('teacherGreetingMeta').innerText=`Hôm nay có ${p} bài cần chấm • ${getVisibleClasses().length} lớp`;document.getElementById('teacherGreetingAvatar').innerText=init||'GV';}}
}

/* ========== TAB SWITCHING ========== */
function switchTab(tabId){
    document.querySelectorAll('.tab-content').forEach(el=>el.classList.add('hidden'));
    const t=document.getElementById(`tab-${tabId}`);if(t)t.classList.remove('hidden');
    document.querySelectorAll('.nav-btn').forEach(b=>b.classList.remove('bg-indigo-600','text-white'));
    const an=document.getElementById(`nav-${tabId}`);if(an)an.classList.add('bg-indigo-600','text-white');
    const map={ 'my-classes':()=>window.hvRenderMyClasses&&window.hvRenderMyClasses(), submit:prepareStudentSubmit, submissions:()=>{populateClassFilterDropdowns();renderSubmissionsTable();}, dashboard:()=>{populateClassFilterDropdowns();renderDashboard();}, students:()=>{populateClassFilterDropdowns();renderStudentTable();}, rubric:()=>{populateStudentDropdowns();loadStudentRubricData();}, settings:()=>{updateUserUI();refreshGeminiUI();refreshSupabaseUI();updateSoundUI();updateMusicUI();if(typeof updateThemeUI==='function')updateThemeUI();}, assignments:()=>isTeacherRole()?(populateClassFilterDropdowns(),renderAssignments()):renderStudentAssignmentsFiltered(), classes:renderClasses, library:renderLibrary, materials:renderMaterials, worklog:()=>renderWorkLog(true), discussion:()=>{loadDiscussionFromStorage();loadChatFromStorage();switchDiscTab(discTab);}, rewards:renderRewards, teachers:renderTeachersManagement, feedback:()=>renderFeedbackAdmin(true), schedule:renderAdminSchedule, overview:renderAdminOverview, macro:renderMacroReport, history:renderGradeHistory, khbd:renderKHBDList, call:initCallPanel, import:()=>{populateClassFilterDropdowns();populateImportClassSelect();}, 'parent-view':refreshParentView, mindmap:()=>setTimeout(renderMindmap,200), flashcards:renderFlashcards, creative:renderCreative, kahoot:renderKahootLeaderboard, annotation:renderAnnotation, trends:()=>setTimeout(renderTrends,200), hocba:()=>setTimeout(renderHocBa,200), gdpt:()=>setTimeout(renderGdptRadar,200), voice:()=>{if(typeof updateVoiceSample==='function')updateVoiceSample();}, 'student-results':renderStudentAttemptHistory };
    if(map[tabId])map[tabId]();
    if(tabId==='gdpt')applyGdptStudentRestriction();
    try{
        const lazyMap = { materials:['materials'], discussion:['discussions','chat_messages'], rewards:['rewards'], history:['grade_history'], 'student-results':['grade_history'], schedule:['schedule'], feedback:['feedback'] };
        if(lazyMap[tabId] && typeof SupabaseDB!=='undefined' && typeof SupabaseDB.ensureLazyTables==='function'){
            SupabaseDB.ensureLazyTables(lazyMap[tabId]).then(function(ok){
                if(ok && map[tabId]) try{ map[tabId](); }catch(_){}
            }).catch(function(){});
        }
    }catch(_){}
}

