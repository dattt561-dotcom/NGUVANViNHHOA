/* ========== GEMINI AI ========== */
const GeminiAI = {
    LS_KEY:'hv_gemini_api_key', LS_MODEL:'hv_gemini_model', DEFAULT_MODEL:'server-managed',
    getApiKey(){return '';}, setApiKey(){},
    getModel(){return this.DEFAULT_MODEL;}, setModel(){},
    hasKey(){try{return !!(window.HVAIRouter&&window.HVAIRouter.available());}catch(_){return false;}},
    async generate(opts){if(!window.HVAIRouter||!window.HVAIRouter.available())throw new Error('AI Router chưa sẵn sàng. Hãy đăng nhập và kiểm tra Supabase Edge Function.');return window.HVAIRouter.generate(opts||{});},
    async chat(opts){if(!window.HVAIRouter||!window.HVAIRouter.available())throw new Error('AI Router chưa sẵn sàng. Hãy đăng nhập và kiểm tra Supabase Edge Function.');return window.HVAIRouter.chat(opts||{});}
};
const AIChatState = { history: [] };
const CHATBOT_SYSTEM_PROMPT = `Bạn là trợ lý giáo viên KHTN THPT của trường THCS & THPT Vĩnh Hòa. Phong cách: chính xác, thân thiện, khoa học và sư phạm. Khi giải bài: tóm tắt dữ kiện, xác định đại lượng cần tìm, đổi về đơn vị SI, chọn định luật/công thức phù hợp, trình bày phép biến đổi, thay số, ghi đơn vị và kết luận. Không tự bịa dữ kiện; nếu đề thiếu thông tin hãy chỉ rõ. Giải thích bản chất hiện tượng, nêu giả thiết và kiểm tra tính hợp lí của kết quả. Không làm hộ bài kiểm tra đang diễn ra; hãy gợi mở để học sinh tự tư duy. Trả lời Markdown có cấu trúc, xưng Cô và gọi học sinh là em.`;
async function geminiScoreRubric({topic, answerKey, rubricGuide, essay, rubric}) {
    const sys = `Bạn là giáo viên KHTN THPT có kinh nghiệm chấm lời giải. NHIỆM VỤ: Đánh giá bài làm theo đáp án và hướng dẫn chấm của giáo viên. Chú ý tóm tắt dữ kiện, chọn định luật, lập công thức, biến đổi, thay số, phép tính, đơn vị SI, chiều/dấu và kết luận. Chỉ cho điểm phần học sinh thể hiện; không tự thêm dữ kiện hoặc tự suy diễn đáp án ngoài hướng dẫn chấm.
Trả về DUY NHẤT object JSON: {"totalScore":number,"criteria":[{"name":"","score":0,"max":4,"comment":"","matchedAnswer":"yes|partial|no"}],"strengths":[],"improvements":[],"overallFeedback":"","matchWithAnswer":number}`;
    const user = `ĐỀ BÀI: ${topic}\n\n📌 ĐÁP ÁN MẪU / TIÊU CHÍ CỦA GV:\n"""\n${answerKey || '(GV chưa cung cấp đáp án)'}\n"""\n\n📌 HƯỚNG DẪN CHẤM CHI TIẾT:\n"""\n${rubricGuide || '(Chưa có)'}\n"""\n\n📌 RUBRIC 8 TIÊU CHÍ:\n${JSON.stringify(rubric)}\n\n📌 BÀI LÀM HS:\n"""\n${essay}\n"""\n\nHãy chấm THEO ĐÁP ÁN TRÊN. Trả về JSON.`;
    const raw = await GeminiAI.generate({prompt:user,systemPrompt:sys,temperature:0.3,maxTokens:3000,task:'grading'});
    const cleaned = raw.replace(/^```json\s*/i,'').replace(/^```\s*/,'').replace(/```\s*$/i,'').trim();
    try{return JSON.parse(cleaned);}catch(e){const m=cleaned.match(/\{[\s\S]*\}/);if(m)return JSON.parse(m[0]);throw new Error('AI trả về không đúng JSON');}
}
function refreshGeminiUI(){const inp=document.getElementById('geminiApiKeyInput'),mdl=document.getElementById('geminiModelInput'),st=document.getElementById('geminiStatus');if(inp){inp.value='';inp.disabled=true;}if(mdl){mdl.value='AI Router (server)';mdl.disabled=true;}if(st)st.innerHTML=GeminiAI.hasKey()?'<span class="text-emerald-700 font-bold"><i class="fa-solid fa-check-circle"></i> AI Router sẵn sàng · khóa lưu trong Edge Function Secrets</span>':'<span class="text-amber-700 font-bold">Đăng nhập và kiểm tra AI Router.</span>'; }
function saveGeminiConfig(){refreshGeminiUI();showToast('API key không được lưu trong trình duyệt. Quản trị viên cấu hình trong Supabase Edge Function Secrets.','info');}
async function testGeminiConfig(){ const st=document.getElementById('geminiStatus'); st.innerHTML='<span class="text-cyan-700"><i class="fa-solid fa-circle-notch fa-spin"></i> Đang test...</span>'; try{ const r=await GeminiAI.generate({prompt:'Trả lời đúng 1 từ: OK',temperature:0,maxTokens:5}); st.innerHTML=`<span class="text-emerald-700 font-bold"><i class="fa-solid fa-check-circle"></i> OK! "${escapeHtml(r.substring(0,30))}"</span>`; SoundEngine.play('success'); }catch(e){ st.innerHTML=`<span class="text-rose-600 font-bold">${escapeHtml(e.message)}</span>`; SoundEngine.play('error'); } }

/* ========== AUTH HELPERS ========== */
function isSuperAdmin(){return currentUser&&currentUser.role==='superadmin';}
function isTeacherRole(){return currentUser&&(currentUser.role==='teacher'||currentUser.role==='superadmin');}
function isStudentRole(){return currentUser&&currentUser.role==='student';}
function isParentRole(){return currentUser&&currentUser.role==='parent';}
function parseTeacherCode(code){code=String(code||'').toLowerCase().trim();if(!code)return{valid:false};if(code===SUPER_ADMIN_CODE)return{valid:true,role:'superadmin',teacherCode:'bogiaoduc'};const m=code.match(/^bogiaoduc(\d+)$/);if(m)return{valid:true,role:'teacher',teacherCode:code};return{valid:false};}
function getTeacherByCode(code){if(!code)return null;const r=getTeacherRegistry();return r[code]||DEFAULT_TEACHERS[code]||null;}
function getTeacherName(code){const t=getTeacherByCode(code);return t?t.name:'Giáo viên';}
function getClassById(id){return classesData.find(c=>c.id===id);}
function getClassByCode(code){return classesData.find(c=>c.code===code);}
function getVisibleClasses(){if(isSuperAdmin())return classesData;if(isTeacherRole()){const owned=new Set(classesData.filter(c=>c.teacherCode===currentUser.teacherCode).map(c=>c.id));(classTeachersData||[]).forEach(x=>{if(x.teacherCode===currentUser.teacherCode)owned.add(x.classId);});return classesData.filter(c=>owned.has(c.id));}if(isStudentRole()&&currentClassIdForUser)return classesData.filter(c=>c.id===currentClassIdForUser);return[];}
function getVisibleClassIds(){return getVisibleClasses().map(c=>c.id);}
function getClassLabel(id){const c=getClassById(id);if(!c)return'—';return `${c.name} — ${getTeacherName(c.teacherCode)}`;}
function getStudentsByClass(id){return studentsData.filter(s=>s.classId===id);}
function computeTBM(tx1,tx2,tx3,tx4,gk,ck){let s=0,w=0;const add=(v,k)=>{if(v!=null&&!isNaN(v)){s+=v*k;w+=k;}};add(tx1,1);add(tx2,1);add(tx3,1);add(tx4,1);add(gk,2);add(ck,3);if(w===0)return null;return Math.round((s/w)*10)/10;}
function getUniqueClasses(){ const seen={}; return classesData.filter(function(c){ const k=String(c.teacherCode||'')+'|'+String(c.name||'').trim().toLowerCase(); if(seen[k])return false; seen[k]=1; return true; }); }
function getAllTeachers(){ const m={}; const reg=Object.assign({},DEFAULT_TEACHERS,getTeacherRegistry()); getUniqueClasses().forEach(c=>{if(!m[c.teacherCode])m[c.teacherCode]={code:c.teacherCode,name:reg[c.teacherCode]?.name||'GV',classCount:0,studentCount:0};m[c.teacherCode].classCount++;}); Object.keys(reg).forEach(code=>{if(!m[code])m[code]={code,name:reg[code].name,classCount:0,studentCount:0};}); Object.values(m).forEach(t=>{const ids=classesData.filter(c=>c.teacherCode===t.code).map(c=>c.id);t.studentCount=studentsData.filter(s=>ids.includes(s.classId)).length;}); if(isSuperAdmin())return Object.values(m); if(isTeacherRole())return Object.values(m).filter(t=>t.code===currentUser.teacherCode); return[]; }

/* ========== SINH TÀI KHOẢN HS ========== */
function generateStudentAccount(){return null;} // 6.2.5: không tạo email/mật khẩu cấp sẵn cho học sinh.

async function normalizeClassAccounts(){showToast('Đã ngừng cơ chế tài khoản/mật khẩu cấp sẵn. Học sinh tự đăng ký Supabase Auth bằng email cá nhân.','info');return false;}

/* ========== PORTAL HS ========== */
function showPortalLink(){ showPortalPage(); }
function showPortalPage(){ showCommunityPage(); }
function showAccountPortal(){showAuth('register');hvChooseRegisterRole('student');}
function portalReset(){
    document.getElementById('portalStep1').classList.remove('hidden');
    document.getElementById('portalStep2').classList.add('hidden');
    document.getElementById('portalStep3').classList.add('hidden');
    document.getElementById('portalErr').innerText='';
    document.getElementById('portalClassCode').value='';
}
function portalExit(){
    document.getElementById('portalPage').style.display='none';
    document.getElementById('portalPage').classList.add('hidden');
    showCommunityPage();
}
function portalLookup(){showToast('Cổng lấy mật khẩu cấp sẵn đã ngừng. Học sinh dùng tài khoản Auth cá nhân.','info');}
function portalChoose(){showToast('Không còn cấp email/mật khẩu từ roster.','info');}
function portalGoLogin(){showToast('Hãy đăng nhập bằng email và mật khẩu cá nhân.','info');}

/* ========== AUTH FLOW · CREDENTIALS FIRST 5.5 ========== */
function hvAuthSetPanel(id,show){const el=document.getElementById(id);if(el)el.classList.toggle('hidden',!show);}
function hvAuthReset(){
    window.__hvLoginRole='';window.__hvRegisterRole='';window.__hvPendingLoginRole='';window.__hvPendingLoginCode='';window.__hvPortalLoginCode='';
    ['loginRoleStage','loginRoleCodeStage','loginRoleCodeWrap','registerStudentPanel','registerTeacherPanel'].forEach(id=>hvAuthSetPanel(id,false));
    hvAuthSetPanel('loginCredentialsStage',true);hvAuthSetPanel('registerRoleStage',true);
    const code=document.getElementById('loginRoleCode');if(code)code.value='';
    const loginEmail=document.getElementById('loginEmail'),loginPassword=document.getElementById('loginPassword');if(loginEmail)loginEmail.value='';if(loginPassword)loginPassword.value='';
    document.querySelectorAll('[data-login-role],[data-register-role]').forEach(el=>{el.classList.remove('selected');el.setAttribute('aria-pressed','false');});
    const regCode=document.getElementById('regTeacherCode');if(regCode)regCode.value='';
    const studentCode=document.getElementById('regStudentClassCode');if(studentCode)studentCode.value='';
}
function showAuth(tab){
    const a=document.getElementById('authOverlay');if(!a)return;
    a.classList.remove('hidden');a.style.display='flex';a.setAttribute('aria-hidden','false');
    hvAuthReset();switchAuthTab(tab||'login');
    try{if(typeof gsap!=='undefined')gsap.fromTo(a,{opacity:0},{opacity:1,duration:.24,ease:'power2.out'});}catch(e){}
    document.body.classList.add('hv-auth-open');
}
function hideAuth(){
    const a=document.getElementById('authOverlay');if(!a)return;
    const finish=()=>{a.classList.add('hidden');a.style.display='';a.setAttribute('aria-hidden','true');document.body.classList.remove('hv-auth-open');};
    try{if(typeof gsap!=='undefined')gsap.to(a,{opacity:0,duration:.18,ease:'power2.out',onComplete:finish});else finish();}catch(e){finish();}
}
function switchAuthTab(tab){
    const tabs={login:'authTabLoginBtn',register:'authTabRegisterBtn',parent:'authTabParentBtn'};
    Object.entries(tabs).forEach(([key,id])=>{const el=document.getElementById(id);if(el){el.classList.toggle('active',key===tab);el.setAttribute('aria-pressed',key===tab?'true':'false');}});
    ['loginForm','registerForm','parentForm'].forEach(id=>hvAuthSetPanel(id,false));
    const fid={login:'loginForm',register:'registerForm',parent:'parentForm'}[tab]||'loginForm';hvAuthSetPanel(fid,true);
    const title=document.getElementById('authMainTitle'),sub=document.getElementById('authMainSubtitle');
    const copy={login:['Chào mừng trở lại','Nhập tài khoản và mật khẩu. Sau đó chọn Học sinh hoặc Giáo viên để xác minh.'],register:['Bắt đầu hành trình','Học sinh tự tạo tài khoản bằng email và mật khẩu riêng; giáo viên đăng nhập bằng tài khoản do nhà trường cấp.'],parent:['Cổng phụ huynh','Theo dõi hành trình học tập của con.']}[tab]||['Chào mừng',''];
    if(title)title.textContent=copy[0];if(sub)sub.textContent=copy[1];
    if(tab==='login'){
        hvAuthSetPanel('loginCredentialsStage',true);hvAuthSetPanel('loginRoleStage',false);hvAuthSetPanel('loginRoleCodeStage',false);window.__hvLoginRole='';
    }
    if(tab==='register'){hvAuthSetPanel('registerRoleStage',true);hvAuthSetPanel('registerStudentPanel',false);hvAuthSetPanel('registerTeacherPanel',false);window.__hvRegisterRole='';}
}
function hvProceedToLoginRoles(skipValidation){
    const email=document.getElementById('loginEmail'),pass=document.getElementById('loginPassword');
    if(!skipValidation){
        if(email&&!email.reportValidity())return;
        if(pass&&!pass.value){pass.focus();pass.setCustomValidity('Vui lòng nhập mật khẩu.');pass.reportValidity();pass.setCustomValidity('');return;}
    }
    hvAuthSetPanel('loginCredentialsStage',false);hvAuthSetPanel('loginRoleStage',true);hvAuthSetPanel('loginRoleCodeStage',false);
    window.__hvLoginRole='';
    document.querySelectorAll('[data-login-role]').forEach(el=>{el.classList.remove('selected');el.setAttribute('aria-pressed','false');});
}
function hvAdvanceLoginRole(){hvProceedToLoginRoles(false);}
function hvBackToLoginCredentials(){
    hvAuthSetPanel('loginRoleStage',false);hvAuthSetPanel('loginRoleCodeStage',false);hvAuthSetPanel('loginCredentialsStage',true);
    window.__hvLoginRole='';const code=document.getElementById('loginRoleCode');if(code)code.value='';
    document.querySelectorAll('[data-login-role]').forEach(el=>{el.classList.remove('selected');el.setAttribute('aria-pressed','false');});
    const email=document.getElementById('loginEmail');if(email)setTimeout(()=>email.focus(),40);
}
function hvBackLoginCredentials(){
    hvAuthSetPanel('loginRoleCodeStage',false);hvAuthSetPanel('loginRoleStage',true);window.__hvLoginRole='';
    document.querySelectorAll('[data-login-role]').forEach(el=>{el.classList.remove('selected');el.setAttribute('aria-pressed','false');});
    const code=document.getElementById('loginRoleCode');if(code)code.value='';
}
function hvChooseLoginRole(role){
    if(role!=='student'&&role!=='teacher')return;window.__hvLoginRole=role;
    document.querySelectorAll('[data-login-role]').forEach(el=>{el.classList.toggle('selected',el.dataset.loginRole===role);el.setAttribute('aria-pressed',el.dataset.loginRole===role?'true':'false');});
    const label=document.getElementById('loginRoleCodeLabel'),hint=document.getElementById('loginRoleCodeHint'),icon=document.getElementById('loginRoleCodeIcon'),input=document.getElementById('loginRoleCode');
    if(label)label.textContent=role==='student'?'MÃ LỚP CỦA BẠN':'MÃ GIÁO VIÊN';
    if(hint)hint.textContent=role==='student'?'Nhập mã lớp do giáo viên cung cấp để xác minh tài khoản học sinh.':'Nhập mã giáo viên đã được nhà trường/Tổ trưởng cấp.';
    if(icon)icon.className=role==='student'?'fa-solid fa-school':'fa-solid fa-id-badge';
    if(input){input.value=role==='student'?String(window.__hvPortalLoginCode||''):'';input.placeholder=role==='student'?'LOP-10A1-XXXX':'Mã giáo viên';input.autocapitalize='characters';}
    window.__hvPortalLoginCode='';
    const heading=document.getElementById('loginCredentialHeading'),subtitle=document.getElementById('loginCredentialSubtitle');
    if(heading)heading.textContent=role==='student'?'Xác minh học sinh':'Xác minh giáo viên';
    if(subtitle)subtitle.textContent=role==='student'?'Tài khoản và mật khẩu đã nhập sẽ được xác minh cùng mã lớp.':'Tài khoản và mật khẩu đã nhập sẽ được xác minh cùng mã giáo viên.';
    hvAuthSetPanel('loginCredentialsStage',false);hvAuthSetPanel('loginRoleStage',false);hvAuthSetPanel('loginRoleCodeStage',true);hvAuthSetPanel('loginRoleCodeWrap',true);
    if(input)setTimeout(()=>input.focus(),40);
}
function hvChooseRegisterRole(role){
    if(role==='teacher'){showToast('Giáo viên cần được nhà trường tạo hồ sơ và liên kết Auth trước. Không thể tự đăng ký quyền giáo viên.','warning');return;}
    if(role!=='student')return;window.__hvRegisterRole=role;
    document.querySelectorAll('[data-register-role]').forEach(el=>{el.classList.toggle('selected',el.dataset.registerRole===role);el.setAttribute('aria-pressed',el.dataset.registerRole===role?'true':'false');});
    hvAuthSetPanel('registerRoleStage',false);
    if(role==='student'){
        hvAuthSetPanel('registerStudentPanel',true);hvAuthSetPanel('registerTeacherPanel',false);
        const code=document.getElementById('regStudentClassCode');if(code)setTimeout(()=>code.focus(),40);
    }else{
        hvAuthSetPanel('registerStudentPanel',false);hvAuthSetPanel('registerTeacherPanel',true);
        const name=document.getElementById('regName');if(name)setTimeout(()=>name.focus(),40);
    }
}
function hvBackRegisterRoles(){
    window.__hvRegisterRole='';hvAuthSetPanel('registerStudentPanel',false);hvAuthSetPanel('registerTeacherPanel',false);hvAuthSetPanel('registerRoleStage',true);
    document.querySelectorAll('[data-register-role]').forEach(el=>{el.classList.remove('selected');el.setAttribute('aria-pressed','false');});
}
function hvStartStudentPortal(){
    if(window.__hvRegisterRole!=='student'){showToast('Hãy chọn vai trò Học sinh trước.','error');return;}
    const name=document.getElementById('regStudentName');if(name)name.focus();
}

function showApp(){try{SupabaseDB.startRealtime();}catch(_){}try{if(!SupabaseDB._full)SupabaseDB.syncFromCloud().then(function(){try{SupabaseDB.renderAll();}catch(_){}});}catch(_){}const landing=document.getElementById('landingPage');if(landing)landing.style.display='none';const portal=document.getElementById('portalPage');if(portal)portal.style.display='none';const s=document.getElementById('appShell');if(!s)return;s.classList.remove('hidden');s.classList.add('flex');try{if(typeof gsap!=='undefined')gsap.fromTo(s,{opacity:0,y:8},{opacity:1,y:0,duration:.28,ease:'power2.out'});}catch(e){}}
function showLanding(){try{hideCommunity();}catch(_){}const landing=document.getElementById('landingPage');if(landing)landing.style.display='block';const portal=document.getElementById('portalPage');if(portal)portal.style.display='none';const s=document.getElementById('appShell');if(s){s.classList.add('hidden');s.classList.remove('flex');}window.scrollTo({top:0,behavior:'smooth'});}

async function handleLogin(e){
    e.preventDefault();
    if(!window.__hvLoginRole){
        const credentialStage=document.getElementById('loginCredentialsStage');
        if(credentialStage&&!credentialStage.classList.contains('hidden')){hvProceedToLoginRoles(false);return;}
        showToast('Hãy chọn Học sinh hoặc Giáo viên trước.','error');return;
    }
    const email=String(document.getElementById('loginEmail').value||'').trim();
    const pass=document.getElementById('loginPassword').value;
    const codeInput=document.getElementById('loginRoleCode');
    const rawCode=String(codeInput&&codeInput.value||'').trim();
    if(!email||!pass){showToast('Vui lòng nhập email và mật khẩu.','error');return;}
    if(!rawCode){if(codeInput){codeInput.focus();codeInput.setCustomValidity('Vui lòng nhập mã theo vai trò đã chọn.');codeInput.reportValidity();codeInput.setCustomValidity('');}showToast(window.__hvLoginRole==='student'?'Vui lòng nhập mã lớp.':'Vui lòng nhập mã giáo viên.','error');return;}
    const role=window.__hvLoginRole;
    const tcode=role==='teacher'?rawCode:'';
    const ccode=role==='student'?hvCleanCred(rawCode).replace(/\s+/g,'').toUpperCase():'';
    // Học sinh dùng Supabase Auth; mã lớp chỉ dùng để ghép hồ sơ roster có sẵn.
    if(role==='student'){
        if(!SupabaseDB.online){SoundEngine.play('error');showToast('Cần kết nối Supabase để đăng nhập học sinh.','error');return;}
        try{
            const auth=await SupabaseDB.signIn(email,pass);
            if(!auth.ok)throw new Error(auth.error||'Email hoặc mật khẩu không đúng.');
            const profile=auth.profile||{};
            if(String(profile.role||'').toLowerCase()!=='student'){
                await SupabaseDB.client.auth.signOut({scope:'local'});
                throw new Error('Tài khoản chưa được cấp vai trò học sinh. Hãy liên hệ quản trị viên.');
            }
            const joined=await SupabaseDB.client.rpc('hv_student_join_class',{p_class_code:ccode,p_full_name:profile.full_name||auth.user.user_metadata?.full_name||''});
            if(joined.error)throw joined.error;
            const row=joined.data||{};
            if(!row.ok||!row.student_id||!row.class_id)throw new Error('Không ghép được hồ sơ roster. Hãy kiểm tra mã lớp và họ tên.');
            currentUser={name:row.student_name||profile.full_name||email,email:auth.user.email,role:'student',classId:row.class_id,studentId:row.student_id,authId:auth.user.id,teacherCode:'',teachers:Array.isArray(row.teachers)?row.teachers:[]};
            currentClassIdForUser=row.class_id;try{onlineStudents.add(row.student_id);}catch(_){}
            safeSetItem('hv_session_token','');safeSessionSet('hv_current_user',JSON.stringify(currentUser));
            await SupabaseDB.syncFromCloud();try{SupabaseDB.startRealtime();}catch(_){}
            hideAuth();setTimeout(()=>{showApp();setupNavigationByRole();updateUserUI();showToast('Chào '+currentUser.name+'!','success');},180);
        }catch(err){SoundEngine.play('error');showToast(err.message||'Không đăng nhập được.','error');}
        return;
    }
    // Giáo viên/Admin: chỉ yêu cầu mã sau khi đã chọn vai trò.
    const parsed=parseTeacherCode(tcode);
    if(!parsed.valid){SoundEngine.play('error');currentUser=null;showToast('Mã giáo viên không hợp lệ.','error');return;}
    let cloudErr='';
    if(SupabaseDB.online){
        const r=await hvSignInRobust(email,pass);
        if(r.ok){
            const profile=r.profile||{};
            let identity=null,identityErr=null;
            // Teacher code in the admin-managed `teachers` row is canonical.
            // This RPC repairs stale profile/Auth metadata after an admin changes the code.
            try{
                const sync=await SupabaseDB.client.rpc('hv_sync_my_teacher_identity');
                if(!sync.error&&sync.data&&sync.data.ok)identity=sync.data;
                else if(sync.error)identityErr=sync.error;
            }catch(err){identityErr=err;}
            // Never infer a teacher role from a matching email. The database profile must
            // already have been provisioned by the school/admin before this read fallback.
            if(!identity&&['teacher','superadmin','admin'].includes(String(profile.role||'').toLowerCase())){
                try{
                    const tr=await SupabaseDB.client.from('teachers').select('teacher_code,name,school,auth_user_id')
                        .eq('email',String(r.user.email||email).trim().toLowerCase()).maybeSingle();
                    if(!tr.error&&tr.data){
                        if(tr.data.auth_user_id&&tr.data.auth_user_id!==r.user.id){
                            try{await SupabaseDB.client.auth.signOut({scope:'local'});}catch(_){}
                            currentUser=null;SoundEngine.play('error');showToast('Hồ sơ giáo viên đang liên kết với tài khoản Cloud khác. Hãy báo quản trị viên kiểm tra.','error');return;
                        }
                        identity={role:profile.role,teacher_code:tr.data.teacher_code,full_name:tr.data.name,school:tr.data.school,source:'teachers'};
                    }
                }catch(_){}
            }
            if(identityErr&&/liên kết với tài khoản Auth khác|liên kết với tài khoản Cloud khác/i.test(String(identityErr.message||identityErr))){
                try{await SupabaseDB.client.auth.signOut({scope:'local'});}catch(_){}
                currentUser=null;SoundEngine.play('error');showToast(String(identityErr.message||identityErr),'error');return;
            }
            const canonicalRole=String((identity&&identity.role)||profile.role||'').toLowerCase();
            const canonicalCode=String((identity&&identity.teacher_code)||profile.teacher_code||'').toLowerCase().trim();
            const canonicalName=(identity&&identity.full_name)||profile.full_name||email;
            const canonicalSchool=(identity&&identity.school)||profile.school||'THCS & THPT Vĩnh Hòa';
            const validRole=parsed.role==='superadmin' ? ['superadmin','admin'].includes(canonicalRole) : canonicalRole==='teacher';
            if(!validRole){try{await SupabaseDB.client.auth.signOut({scope:'local'});}catch(_){}currentUser=null;SoundEngine.play('error');showToast('Vai trò tài khoản Cloud không khớp với vai trò đã chọn. Hồ sơ hiện ghi: '+canonicalRole+'.','error');return;}
            if(!canonicalCode||canonicalCode!==String(parsed.teacherCode).toLowerCase().trim()){
                try{await SupabaseDB.client.auth.signOut({scope:'local'});}catch(_){}
                currentUser=null;SoundEngine.play('error');
                showToast('Mã giáo viên chưa khớp mã đang quản lý trên Cloud. Hãy kiểm tra mã trong mục Quản lý giáo viên.','error');return;
            }
            currentUser={name:canonicalName,email:r.user.email,role:parsed.role==='superadmin'?'superadmin':'teacher',teacherCode:canonicalCode,school:canonicalSchool,authId:r.user.id};
            safeSessionSet('hv_current_user',JSON.stringify(currentUser));try{await SupabaseDB.syncFromCloud();}catch(_){}try{SupabaseDB.startRealtime();}catch(_){}hideAuth();
            setTimeout(()=>{showApp();setupNavigationByRole();updateUserUI();showToast('Chào '+currentUser.name+'!','success');},180);return;
        }
        console.warn('Supabase login fallback:',r.error);cloudErr=r.error||'unknown';
        SoundEngine.play('error');showToast(hvCloudErrMsg(cloudErr)||'Không xác thực được với Supabase. Không dùng tài khoản cục bộ để vượt qua xác thực Cloud.','error');return;
    }
    let u=getUsers().find(x=>String(x.email||'').toLowerCase()===email.toLowerCase()&&x.password===pass);
    if(!u)u=DEFAULT_USERS.find(x=>String(x.email||'').toLowerCase()===email.toLowerCase()&&x.password===pass);
    if(!u){SoundEngine.play('error');showToast(hvCloudErrMsg(cloudErr)||'Email hoặc mật khẩu không đúng.','error');return;}
    currentUser={...u};
    const localRole=String(currentUser.role||'').toLowerCase();
    const localCode=String(currentUser.teacherCode||'').toLowerCase();
    const localRoleAllowed=parsed.role==='superadmin' ? ['superadmin','admin'].includes(localRole) : localRole==='teacher';
    if(!localRoleAllowed||!localCode||localCode!==String(parsed.teacherCode).toLowerCase()){currentUser=null;SoundEngine.play('error');showToast('Vai trò hoặc mã giáo viên không khớp với hồ sơ tài khoản.','error');return;}
    currentUser.role=parsed.role==='superadmin'?'superadmin':'teacher';currentUser.teacherCode=parsed.teacherCode;
    const teacher=getTeacherByCode(parsed.teacherCode);if(teacher){if(!currentUser.name)currentUser.name=teacher.name;if(!currentUser.school)currentUser.school=teacher.school||'';}
    safeSessionSet('hv_current_user',JSON.stringify(currentUser));
    if(cloudErr&&SupabaseDB.online){try{hvMigrateToast(await hvMigrateLocalTeacher(u,pass,tcode));}catch(_){}}
    if(SupabaseDB.online){try{await SupabaseDB.syncFromCloud();}catch(_){}try{SupabaseDB.startRealtime();}catch(_){}}
    hideAuth();setTimeout(()=>{showApp();setupNavigationByRole();updateUserUI();showToast('Chào '+currentUser.name+'!','success');},180);
}
async function handleRegister(e){
    e.preventDefault();
    if(window.__hvRegisterRole!=='student'){showToast('Chỉ học sinh được tự đăng ký. Giáo viên cần hồ sơ được nhà trường cấp.','error');return;}
    const name=String(document.getElementById('regStudentName')?.value||'').trim().replace(/\s+/g,' ');
    const email=String(document.getElementById('regStudentEmail')?.value||'').trim().toLowerCase();
    const password=String(document.getElementById('regStudentPassword')?.value||'');
    const classCode=String(document.getElementById('regStudentClassCode')?.value||'').trim().toUpperCase().replace(/\s+/g,'');
    if(name.length<2||name.length>80||!email||!classCode||password.length<8){showToast('Nhập họ tên, email, mật khẩu tối thiểu 8 ký tự và mã lớp.','error');return;}
    if(!SupabaseDB.online){showToast('Cần kết nối Supabase để tạo tài khoản học sinh.','error');return;}
    const signup=await SupabaseDB.signUpStudent({email,password,name});
    if(!signup.ok){showToast('Không tạo được tài khoản: '+signup.error,'error');return;}
    try{
        // Supabase auto-confirm is configured for this project; sign in to obtain a JWT before roster join.
        const auth=await SupabaseDB.signIn(email,password);
        if(!auth.ok)throw new Error('Tài khoản đã được tạo nhưng chưa đăng nhập được. Hãy đăng nhập lại: '+(auth.error||''));
        if(String(auth.profile?.role||'').toLowerCase()!=='student')throw new Error('Cấu hình role provisioning chưa áp dụng. Hãy chạy supabase_setup_625.sql rồi đăng nhập lại.');
        const joined=await SupabaseDB.client.rpc('hv_student_join_class',{p_class_code:classCode,p_full_name:name});
        if(joined.error)throw joined.error;
        const row=joined.data||{};
        if(!row.ok||!row.student_id||!row.class_id)throw new Error('Không ghép được hồ sơ học sinh trong roster. Kiểm tra chính xác họ tên và mã lớp; tài khoản Auth đã tạo, có thể đăng nhập để thử ghép lại.');
        currentUser={name:row.student_name||name,email:auth.user.email,role:'student',classId:row.class_id,studentId:row.student_id,authId:auth.user.id,teacherCode:'',teachers:Array.isArray(row.teachers)?row.teachers:[]};
        currentClassIdForUser=row.class_id;safeSetItem('hv_session_token','');safeSessionSet('hv_current_user',JSON.stringify(currentUser));
        await SupabaseDB.syncFromCloud();try{SupabaseDB.startRealtime();}catch(_){}
        hideAuth();setTimeout(()=>{showApp();setupNavigationByRole();updateUserUI();showToast('Đăng ký và ghép lớp thành công. Chào '+currentUser.name+'!','success');},180);
    }catch(err){
        // Keep the Auth account: the roster join can be retried after correcting the name/class code.
        showToast(err.message||'Đăng ký thành công nhưng chưa ghép được lớp. Đăng nhập và thử lại.','error');
        try{await SupabaseDB.client.auth.signOut({scope:'local'});}catch(_){}
    }
}
async function handleParentLogin(e){
    e.preventDefault();
    const code=document.getElementById('parentCode').value.trim().toUpperCase();
    const pass=document.getElementById('parentPassword').value;
    if(!SupabaseDB.online){ showToast('Cần kết nối cloud!','error'); return; }
    try{
        const { data, error } = await SupabaseDB.client.rpc('hv_parent_login', {
            p_code: code, p_password: pass
        });
        if(error) throw error;
        const row = data?.[0];
        if(!row) throw new Error('Sai mã PH');
        currentUser = {
            name: 'PH của '+row.child_name, email: 'parent@local',
            role: 'parent', parentCode: code, childId: row.child_id,
            childClassId: row.class_id, sessionToken: row.token
        };
        safeSetItem('hv_session_token', row.token);
        safeSessionSet('hv_current_user', JSON.stringify(currentUser));
        hideAuth();
        setTimeout(()=>{ showApp(); setupNavigationByRole(); updateUserUI(); showToast('Xin chào PH!','success'); }, 200);
    }catch(e){ showToast(e.message || 'Sai mã','error'); }
}
function handleLogout(){showConfirm('Xác nhận đăng xuất?','Bạn có chắc muốn đăng xuất?',async()=>{try{SupabaseDB.stopPresence();}catch(_){}try{hvReleaseSession();}catch(_){}if(typeof endCall==='function')endCall();if(isStudentRole()&&currentUser){const stu=studentsData.find(s=>s.id===currentUser.studentId);if(stu){onlineStudents.delete(stu.id);saveLocalData();}}try{await SupabaseDB.signOut();}catch(_){}currentUser=null;currentClassIdForUser=null;safeSessionRemove('hv_current_user');safeSetItem('hv_session_token','');showLanding();showToast('Đã đăng xuất!','success');});}
async function checkAuth(){
    const raw=safeSessionGet('hv_current_user');
    if(!raw){currentUser=null;showLanding();return;}
    let cached;
    try{cached=JSON.parse(raw);}catch(_){safeSessionRemove('hv_current_user');currentUser=null;showLanding();return;}
    if(cached&&cached.role==='parent'&&cached.sessionToken){
        currentUser=cached;hideAuth();showApp();setupNavigationByRole();updateUserUI();return;
    }
    if(!cached||!['student','teacher','superadmin'].includes(String(cached.role||''))||!cached.authId){
        // Cached legacy student sessions and browser-edited role objects are never authentication.
        safeSessionRemove('hv_current_user');currentUser=null;currentClassIdForUser=null;showLanding();return;
    }
    try{
        if(!SupabaseDB.client)SupabaseDB.init();
        if(!SupabaseDB.client)throw new Error('Supabase Auth chưa sẵn sàng. Hãy đăng nhập lại khi có kết nối.');
        const sessionResult=await SupabaseDB.client.auth.getSession();
        const authUser=sessionResult?.data?.session?.user;
        if(sessionResult?.error||!authUser||authUser.id!==cached.authId)throw new Error('Phiên Auth đã hết hạn. Hãy đăng nhập lại bằng email và mật khẩu.');
        const profileResult=await SupabaseDB.client.from('profiles').select('id,email,full_name,role,teacher_code,school,class_id,student_id').eq('id',authUser.id).maybeSingle();
        if(profileResult.error||!profileResult.data)throw new Error('Không tìm thấy hồ sơ quyền hạn của tài khoản.');
        const profile=profileResult.data,role=String(profile.role||'').toLowerCase();
        if(cached.role==='student'){
            if(role!=='student'||!profile.student_id||!profile.class_id)throw new Error('Hồ sơ học sinh chưa được ghép roster. Hãy đăng nhập lại và nhập mã lớp.');
            const cls=await SupabaseDB.client.from('classes').select('code').eq('id',profile.class_id).maybeSingle();
            if(cls.error||!cls.data?.code)throw new Error('Không xác minh được lớp đã ghép. Hãy đăng nhập lại.');
            const joined=await SupabaseDB.client.rpc('hv_student_join_class',{p_class_code:cls.data.code,p_full_name:profile.full_name||cached.name||''});
            if(joined.error)throw joined.error;
            const row=joined.data||{};
            if(!row.ok||row.student_id!==profile.student_id||row.class_id!==profile.class_id)throw new Error('Liên kết Auth–roster không còn khớp. Hãy liên hệ giáo viên.');
            currentUser={name:row.student_name||profile.full_name,email:authUser.email,role:'student',classId:row.class_id,studentId:row.student_id,authId:authUser.id,teacherCode:'',teachers:Array.isArray(row.teachers)?row.teachers:[]};
            currentClassIdForUser=row.class_id;
            safeSetItem('hv_session_token','');
        }else{
            if(!['teacher','superadmin','admin'].includes(role))throw new Error('Tài khoản không được cấp vai trò giáo viên/quản trị.');
            const identity=await SupabaseDB.client.rpc('hv_sync_my_teacher_identity');
            if(identity.error||!identity.data?.ok)throw (identity.error||new Error('Không xác minh được hồ sơ giáo viên.'));
            const data=identity.data,canonicalRole=String(data.role||role).toLowerCase();
            const isAdmin=['superadmin','admin'].includes(canonicalRole);
            if(cached.role==='superadmin'&&!isAdmin)throw new Error('Vai trò quản trị không khớp với hồ sơ máy chủ.');
            if(cached.role==='teacher'&&canonicalRole!=='teacher')throw new Error('Vai trò giáo viên không khớp với hồ sơ máy chủ.');
            currentUser={name:data.full_name||profile.full_name||cached.name,email:authUser.email,role:isAdmin?'superadmin':'teacher',teacherCode:data.teacher_code||profile.teacher_code||'',school:data.school||profile.school||'',authId:authUser.id};
            if(!currentUser.teacherCode)throw new Error('Hồ sơ giáo viên thiếu mã quản lý.');
            currentClassIdForUser=null;
        }
        safeSessionSet('hv_current_user',JSON.stringify(currentUser));
        try{await SupabaseDB.syncFromCloud();}catch(_){}
        try{SupabaseDB.startRealtime();}catch(_){}
        hideAuth();showApp();setupNavigationByRole();updateUserUI();
    }catch(err){
        console.warn('Auth restore rejected:',err);
        try{await SupabaseDB.client?.auth.signOut({scope:'local'});}catch(_){}
        currentUser=null;currentClassIdForUser=null;safeSessionRemove('hv_current_user');
        safeSetItem('hv_session_token','');showLanding();
        showToast(err.message||'Phiên đăng nhập không hợp lệ. Hãy đăng nhập lại.','error');
    }
}

/* ========== TÊN HIỂN THỊ GIÁO VIÊN — TỰ CẬP NHẬT HỒ SƠ ========== */
function openTeacherNameEditor(){
    if(!isTeacherRole()||!currentUser||!currentUser.teacherCode){showToast('Chức năng này dành cho tài khoản giáo viên.','error');return;}
    const modal=document.getElementById('teacherNameModal');const input=document.getElementById('teacherDisplayNameInput');const status=document.getElementById('teacherNameSaveStatus');
    if(!modal||!input)return;input.value=currentUser.name||'';if(status)status.textContent='Tên hiển thị hiện tại: '+(currentUser.name||'');
    modal.classList.remove('hidden');modal.classList.add('flex');setTimeout(()=>{input.focus();input.select();},60);
}
function closeTeacherNameEditor(){const modal=document.getElementById('teacherNameModal');if(modal){modal.classList.add('hidden');modal.classList.remove('flex');}}
async function saveTeacherDisplayName(e){
    if(e)e.preventDefault();
    if(!isTeacherRole()||!currentUser||!currentUser.teacherCode){showToast('Không có quyền đổi tên giáo viên.','error');return;}
    const input=document.getElementById('teacherDisplayNameInput');const btn=document.getElementById('teacherNameSaveBtn');const status=document.getElementById('teacherNameSaveStatus');
    const name=String(input&&input.value||'').replace(/\s+/g,' ').trim();
    if(name.length<2||name.length>80){showToast('Tên phải có từ 2 đến 80 ký tự.','error');return;}
    if(name===String(currentUser.name||'').trim()){closeTeacherNameEditor();return;}
    const code=currentUser.teacherCode;const email=currentUser.email||'';const school=currentUser.school||'THCS & THPT Vĩnh Hòa';
    if(btn){btn.disabled=true;btn.innerHTML='<i class="fa-solid fa-circle-notch fa-spin mr-1"></i> Đang lưu…';}
    if(status)status.textContent='Đang cập nhật hồ sơ giáo viên…';
    let cloudSaved=false;let cloudWarning='';
    try{
        if(currentUser.authId){
            if(!SupabaseDB.client)SupabaseDB.init();
            if(!SupabaseDB.client||!SupabaseDB.online)throw new Error('Chưa khởi tạo được kết nối Supabase. Hãy kiểm tra Internet rồi thử lại.');
            // Persist the directory record used by class rosters and teacher lists.
            const regBefore=getTeacherRegistry();
            const old=regBefore[code]||{};
            await SupabaseDB.saveTeacherRow({id:old.id,email,name,teacher_code:code,school,auth_user_id:currentUser.authId});
            // Profiles is the canonical name shown at the next sign-in.
            const profileUpdate=await SupabaseDB.client.from('profiles').update({full_name:name,school}).eq('id',currentUser.authId);
            if(profileUpdate.error)throw profileUpdate.error;
            // Keep Supabase Auth metadata aligned as a fallback if a profile row is absent.
            const authUpdate=await SupabaseDB.client.auth.updateUser({data:{full_name:name,school}});
            if(authUpdate.error)throw authUpdate.error;
            cloudSaved=true;
        }else{
            // Local/demo teacher accounts have no Supabase Auth identity; save clearly as device-local only.
            cloudWarning='Tài khoản này chưa liên kết Supabase Auth; tên mới chỉ lưu trên thiết bị hiện tại.';
        }
        const reg=getTeacherRegistry();reg[code]={...(reg[code]||{}),name,email,school};saveTeacherRegistry(reg);
        currentUser.name=name;currentUser.school=school;
        safeSessionSet('hv_current_user',JSON.stringify(currentUser));
        updateUserUI();
        try{if(typeof renderClasses==='function'&&document.getElementById('tab-classes')&&!document.getElementById('tab-classes').classList.contains('hidden'))renderClasses();}catch(_){}
        try{if(typeof renderTeachersManagement==='function'&&document.getElementById('tab-teachers')&&!document.getElementById('tab-teachers').classList.contains('hidden'))renderTeachersManagement();}catch(_){}
        closeTeacherNameEditor();
        if(cloudSaved){showToast('Đã cập nhật tên giáo viên trên Supabase.','success');try{SupabaseDB.syncFromCloud().then(()=>{try{SupabaseDB.renderAll();}catch(_){}});}catch(_){} }
        else {showToast(cloudWarning,'info');}
    }catch(err){
        console.warn('Teacher display-name update failed',err);
        if(status)status.textContent='Chưa lưu được: '+(err&&err.message?err.message:'Lỗi kết nối');
        showToast('Không thể cập nhật tên trên Cloud: '+(err&&err.message?err.message:'Lỗi không xác định'),'error');
    }finally{
        if(btn){btn.disabled=false;btn.innerHTML='<i class="fa-solid fa-floppy-disk mr-1"></i> Lưu tên';}
    }
}

async function handleSaveSettings(e){
    e.preventDefault();if(!currentUser)return;
    const name=document.getElementById('settingsName').value.trim();
    const email=document.getElementById('settingsEmail').value.trim();
    const school=document.getElementById('settingsSchool').value.trim();
    if(currentUser.authId&&currentUser.role==='teacher'&&email.toLowerCase()!==String(currentUser.email||'').toLowerCase()){
        showToast('Email đăng nhập Auth do nhà trường quản lý. Hãy liên hệ quản trị viên nếu cần đổi email.','warning');return;
    }
    if(currentUser.teacherCode){
        const reg0=getTeacherRegistry();
        const ok=await SupabaseDB.commit(async function(){
            const tid=await SupabaseDB.saveTeacherRow({id:(reg0[currentUser.teacherCode]||{}).id,email:currentUser.authId?currentUser.email:email,name,teacher_code:currentUser.teacherCode,school,auth_user_id:currentUser.authId||undefined});
            if(currentUser.authId){const {error}=await SupabaseDB.client.from('profiles').update({full_name:name,school}).eq('id',currentUser.authId);if(error)throw error;}
            return tid;
        });
        if(!ok)return;
    }
    currentUser.name=name;currentUser.email=currentUser.authId?currentUser.email:email;currentUser.school=school;
    if(currentUser.teacherCode){const r=getTeacherRegistry();r[currentUser.teacherCode]={...(r[currentUser.teacherCode]||{}),name,email:currentUser.email,school};saveTeacherRegistry(r);}
    safeSessionSet('hv_current_user',JSON.stringify(currentUser));updateUserUI();showToast('Đã lưu!','success');
}

