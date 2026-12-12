/* ========== SUPABASE ========== */
/* Request cancellation is defined in core, not the later enhancement bundle:
   page initialization can start a Cloud pull before feature scripts execute. */
const hvPullAC = Object.create(null);
function hvPullSignal(tableName){
    try{if(hvPullAC[tableName])hvPullAC[tableName].abort();}catch(_){}
    if(typeof AbortController==='undefined')return null;
    const controller=hvPullAC[tableName]=new AbortController();
    try{
        const timeout=(typeof AbortSignal!=='undefined'&&typeof AbortSignal.timeout==='function')?AbortSignal.timeout(25000):null;
        if(timeout&&typeof AbortSignal.any==='function')return AbortSignal.any([controller.signal,timeout]);
    }catch(_){}
    return controller.signal;
}

/* ===== Supabase config (hardcoded — không cần nhập tay) ===== */
const HV_SUPABASE_URL = 'https://nehjwjmgmxkgxujcpric.supabase.co';
const HV_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5laGp3am1nbXhrZ3h1amNwcmljIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIwNDc3MDEsImV4cCI6MjEwNzYyMzcwMX0.3tgfX26YiEqGhmDkKjESxfLizCnTlaXKFtLmVCzS5sw';

var classTeachersData = [];
var classSurveysData = [];
var classSurveyResponsesData = [];

const SupabaseDB = {
    LS_URL:'hv_supabase_url', LS_KEY:'hv_supabase_anon_key', client:null, online:false, authUser:null, connectionState:'unconfigured', lastSyncResult:null, lastPullErrors:[],
    getUrl(){ return HV_SUPABASE_URL || safeGetItem(this.LS_URL,'') || ''; },
    getKey(){ return HV_SUPABASE_ANON_KEY || safeGetItem(this.LS_KEY,'') || ''; },
    isConfigured(){ return !!(this.getUrl() && this.getKey()); },
    configure(u,k){
        if(u) safeSetItem(this.LS_URL, String(u).trim());
        if(k) safeSetItem(this.LS_KEY, String(k).trim());
        this.init();
    },
    init(){
        if(!this.isConfigured()){ this.online=false; this.connectionState='unconfigured'; return false; }
        if(typeof supabase==='undefined'){ this.online=false; this.connectionState='unavailable'; return false; }
        try{
            this.client = supabase.createClient(this.getUrl(), this.getKey(), {
                auth:{ persistSession:true, autoRefreshToken:true, detectSessionInUrl:true }
            });
            this.online = true;
            this.connectionState = navigator.onLine === false ? 'offline' : 'checking';
            this.client.auth.getSession().then(({data})=>{ this.authUser = data?.session?.user || null; }).catch(()=>{});
            return true;
        }catch(e){ console.warn('Supabase init', e); this.online=false; this.connectionState='unavailable'; return false; }
    },
    async signIn(email, password){
        if(!this.client) this.init();
        if(!this.client) return {ok:false, error:'Chưa cấu hình Supabase'};
        try{
            const { data, error } = await this.client.auth.signInWithPassword({ email, password });
            if(error) throw error;
            this.authUser = data.user;
            let profile=null;
            try{
                const { data:p } = await this.client.from('profiles').select('*').eq('id', data.user.id).maybeSingle();
                profile = p;
            }catch(_){}
            return { ok:true, user:data.user, session:data.session, profile };
        }catch(e){ return { ok:false, error:e.message }; }
    },
    async signUpStudent({email, password, name}){
        if(!this.client) this.init();
        if(!this.client) return {ok:false, error:'Chưa cấu hình Supabase'};
        try{
            // Role is intentionally omitted. The server trigger provisions new public signups as students.
            const { data, error } = await this.client.auth.signUp({
                email:String(email||'').trim().toLowerCase(), password,
                options:{ data:{ full_name:String(name||'').trim(), school:'THCS & THPT Vĩnh Hòa' } }
            });
            if(error) throw error;
            return {ok:true,data};
        }catch(e){return {ok:false,error:e.message||'Không tạo được tài khoản học sinh.'};}
    },
    async signUpTeacher(){
        return {ok:false,error:'Không cho phép tự đăng ký vai trò giáo viên. Nhà trường cần tạo hồ sơ giáo viên trước.'};
    },
    async signOut(){
        if(!this.client) return;
        try{ await this.client.auth.signOut(); }catch(_){}
        this.authUser=null;
    },
    TABLES_X:['discussions','chat_messages','khbd','rewards','schedule','grade_history','community_posts','feedback','materials'],
    uid(){
        try{ if(crypto && crypto.randomUUID) return crypto.randomUUID(); }catch(_){}
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,function(c){ const r=Math.random()*16|0; return (c==='x'?r:(r&3|8)).toString(16); });
    },
    ready(){
        if(!this.client) this.init();
        if(!this.client || !this.online){ showToast('Cần kết nối Supabase để lưu dữ liệu!','error'); return false; }
        return true;
    },
    async upsert(table, rows){
        rows = Array.isArray(rows) ? rows : [rows];
        for(let i=0;i<rows.length;i+=200){
            const { error } = await this.client.from(table).upsert(rows.slice(i,i+200), { onConflict:'id' });
            if(error) throw error;
        }
    },
    async upsertAccounts(){ throw new Error('Physics Hub 6.2.5 đã ngừng ghi tài khoản/mật khẩu cấp sẵn. Dữ liệu legacy hiện có được giữ nguyên.'); },
    _scheduleHeal(){ /* Legacy student_accounts auto-provisioning intentionally disabled in 6.2.5. */ },
    async healAccounts(){ return {created:0,pushed:0,adopted:0,disabled:true}; },
    async insert(table, row){
        const { error } = await this.client.from(table).insert([row]);
        if(error) throw error;
    },
    async remove(table, col, val){
        const { error } = await this.client.from(table).delete().eq(col, val);
        if(error) throw error;
    },
    async removeAll(table){
        const { error } = await this.client.from(table).delete().not('id','is',null);
        if(error) throw error;
    },
    async commit(fn){
        if(!this.ready()) return false;
        try{ await fn(); return true; }
        catch(e){
            console.warn('Supabase write failed', e);
            showCloudStatus('Lỗi Supabase: '+(e && e.message ? e.message : e),'error');
            try{ SoundEngine.play('error'); }catch(_){}
            return false;
        }
    },
    async saveTeacherRow(t){
        let id = t.id || null;
        if(!id && t.email){
            const r = await this.client.from('teachers').select('id').eq('email', t.email).limit(1);
            if(r.error) throw r.error;
            if(r.data && r.data[0]) id = r.data[0].id;
        }
        if(!id && t.teacher_code){
            const r = await this.client.from('teachers').select('id').eq('teacher_code', t.teacher_code).limit(1);
            if(r.error) throw r.error;
            if(r.data && r.data[0]) id = r.data[0].id;
        }
        if(!id) id = this.uid();
        const row = { id:id, email:t.email, name:t.name, teacher_code:t.teacher_code, school:t.school || 'THCS & THPT Vĩnh Hòa' };
        if(t.auth_user_id) row.auth_user_id = t.auth_user_id;
        const { error } = await this.client.from('teachers').upsert([row], { onConflict:'id' });
        if(error) throw error;
        return id;
    },
    row:{
        classes(c){ return { id:c.id, name:c.name, code:c.code, teacher_code:c.teacherCode, grade:c.grade, created_at:c.createdAt || new Date().toISOString() }; },
        students(s){ return {
            id:s.id, name:s.name, class_id:s.classId,
            tx1:s.tx1, tx2:s.tx2, tx3:s.tx3, tx4:s.tx4, gk:s.gk, ck:s.ck, tbm:s.tbm,
            nhan_xet:s.nhanXet, rubric_scores:s.rubricScores || [3,3,3,3,3,3,3,3],
            target:s.target, b1:s.b1, b2:s.b2, b3:s.b3, b4:s.b4, b5:s.b5,
            updated_at:new Date().toISOString()
        }; },
        assignments(a){
            const rest = Object.assign({}, a);
            ['id','title','topic','type','classId','teacherCode','answerKey','rubricGuide','deadline','attachments','createdBy','createdAt'].forEach(function(k){ delete rest[k]; });
            return {
                id:a.id, title:a.title, topic:a.topic, type:a.type, class_id:a.classId,
                teacher_code:a.teacherCode || (currentUser && currentUser.teacherCode) || null,
                answer_key:a.answerKey, rubric_guide:a.rubricGuide, deadline:a.deadline || null,
                attachments:a.attachments || [], created_by:a.createdBy, created_at:a.createdAt || new Date().toISOString(),
                data:rest
            };
        },
        submissions(s){
            const rest = Object.assign({}, s);
            ['id','studentId','studentName','assignmentId','classId','teacherCode','content','type','topic','score','comment','gradedBy','gradedAt','attachments','status','createdAt'].forEach(function(k){ delete rest[k]; });
            return {
                id:s.id, student_id:s.studentId || null, student_name:s.studentName || 'unknown',
                assignment_id:s.assignmentId || null, class_id:s.classId || null, teacher_code:s.teacherCode || null,
                content:s.content || '', type:s.type || '', topic:s.topic || '',
                score:(s.score===undefined?null:s.score), comment:s.comment || null,
                graded_by:s.gradedBy || null, graded_at:s.gradedAt || null,
                status:s.status || 'UNGRADED', attachments:s.attachments || [],
                created_at:s.createdAt || new Date().toISOString(), data:rest
            };
        },
        extra(o, id){ return { id:String(id!=null ? id : o.id), data:o, updated_at:new Date().toISOString() }; }
    },
    _needFull(){
        try{
            if(typeof currentUser!=='undefined' && currentUser) return true;
            if(safeSessionGet('hv_current_user')) return true;
            for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); if(k && k.indexOf('sb-')===0 && k.indexOf('auth-token')!==-1) return true; }
        }catch(_){}
        return false;
    },
    async pullAll(only){
        if(!this.client) this.init();
        if(!this.client) return {ok:false, data:{}, errors:[{table:'Supabase',code:'NO_CLIENT',message:'Chưa khởi tạo được Supabase client'}]};
        const out = {}; let any = false; const errors = [];
        const full = !only && this._needFull();
        const names = only || (full ? ['classes','students','assignments','submissions','teachers','class_teachers','class_surveys','class_survey_responses'].concat(this.TABLES_X) : ['community_posts']);
        await Promise.all(names.map(async function(t){
            try{
                // Students/parents read a sanitized assignment view. Direct table access
                // is reserved for teachers/admins so answer_key and correct options stay private.
                const learner = typeof currentUser!=='undefined' && currentUser &&
                    (currentUser.role==='student' || currentUser.role==='parent');
                const sourceTable = t==='assignments' && learner ? 'hv_student_assignments_625' : t;
                const q = SupabaseDB.client.from(sourceTable).select('*');
                const pullSignal = hvPullSignal(t);
                const request = pullSignal && typeof q.abortSignal === 'function' ? q.abortSignal(pullSignal) : q;
                const { data, error } = await request;
                if(error){ errors.push({table:t,code:error.code||'',status:error.status||'',message:error.message||'Truy vấn thất bại'}); return; }
                out[t] = data || []; any = true;
            }catch(e){ errors.push({table:t,code:e&&e.code||'',status:e&&e.status||'',message:e&&e.message||String(e)}); }
        }));
        this.lastPullErrors = errors;
        if(any && full) this._full = true;
        return { ok:any, data:out, errors:errors };
    },
    getSyncMessage(){
        if(typeof navigator!=='undefined' && navigator.onLine===false) return 'Mất kết nối Internet — Supabase chưa thể đồng bộ.';
        if(!this.client) return this.isConfigured() ? 'Chưa khởi tạo được kết nối Supabase.' : 'Chưa cấu hình Supabase.';
        const errors=(this.lastSyncResult&&this.lastSyncResult.errors)||this.lastPullErrors||[];
        const missing=errors.find(function(e){return e.code==='42P01'||e.code==='PGRST205'||/does not exist|could not find the table/i.test(e.message||'');});
        if(missing) return 'Supabase đang phản hồi, nhưng thiếu bảng '+missing.table+' ('+(missing.code||'schema')+'). Hãy chạy supabase_setup.sql trong SQL Editor đúng dự án.';
        const denied=errors.find(function(e){return String(e.status)==='401'||String(e.status)==='403'||e.code==='42501';});
        if(denied) return 'Supabase có phản hồi nhưng từ chối quyền truy cập ('+(denied.status||denied.code)+'). Kiểm tra anon public key, quyền bảng và chính sách RLS.';
        if(errors.length) return 'Supabase đã kết nối nhưng có '+errors.length+' truy vấn chưa đồng bộ: '+errors[0].table+' — '+errors[0].message;
        if(this.connectionState==='online') return 'Đã đồng bộ Supabase thành công.';
        if(this.connectionState==='degraded') return 'Supabase đã kết nối nhưng cần kiểm tra cấu trúc dữ liệu.';
        return 'Đang kiểm tra kết nối và đồng bộ Supabase…';
    },
    _syncP:null, _syncAgain:false,
    syncFromCloud(){
        if(this._syncP){ this._syncAgain = true; return this._syncP; }
        const self = this;
        this._syncP = (async function(){
            let ok = false;
            try{ hvSyncBar(true); }catch(_){}
            try{ do{ self._syncAgain = false; ok = await self._doSync(); }while(self._syncAgain); }
            finally{ self._syncP = null; try{ hvSyncBar(false); }catch(_){} }
            return ok;
        })();
        return this._syncP;
    },
    async _doSync(only){
        const r = await this.pullAll(only);
        if(!r.ok || !r.data){
            this.connectionState = navigator.onLine === false ? 'offline' : (r.errors&&r.errors.length ? 'degraded' : 'unavailable');
            this.lastSyncResult = {ok:false,partial:false,errors:r.errors||[],message:''};
            this.lastSyncResult.message=this.getSyncMessage();
            try{updateCloudStatusBadge();}catch(_){}
            return false;
        }
        const applied = this._applyPulled(r.data);
        this.connectionState = (r.errors&&r.errors.length) ? 'degraded' : 'online';
        this.lastSyncResult = {ok:!!applied,partial:!!(r.errors&&r.errors.length),errors:r.errors||[],message:''};
        this.lastSyncResult.message=this.getSyncMessage();
        try{updateCloudStatusBadge();}catch(_){}
        return !!applied;
    },
    async syncTable(tb){
        const r = await this.pullAll([tb]);
        if(!r.ok || !r.data){
            this.connectionState = navigator.onLine===false ? 'offline' : 'degraded';
            this.lastSyncResult = {ok:false,partial:false,errors:r.errors||[],message:''};
            this.lastSyncResult.message=this.getSyncMessage();
            try{updateCloudStatusBadge();}catch(_){}
            return false;
        }
        const applied=this._applyPulled(r.data);
        if(r.errors&&r.errors.length)this.connectionState='degraded';
        this.lastSyncResult = {ok:!!applied,partial:!!(r.errors&&r.errors.length),errors:r.errors||[],message:''};
        this.lastSyncResult.message=this.getSyncMessage();
        try{updateCloudStatusBadge();}catch(_){}
        return !!applied;
    },
    _saveT:null,
    _saveSoon(){
        clearTimeout(this._saveT);
        this._saveT = setTimeout(function(){ hvIdle(function(){ try{ saveLocalData(); saveDiscussionToStorage(); saveChatToStorage(); }catch(_){} }, 1500); }, 350);
    },
    _applyPayload(tb, p){
        const ev = p.eventType, row = (ev==='DELETE') ? p.old : p.new;
        if(tb==='class_teachers'){
            if(!row||!row.class_id||!row.teacher_code)return false;
            const match=function(x){return String(x.classId)===String(row.class_id)&&String(x.teacherCode)===String(row.teacher_code);};
            if(ev==='DELETE')classTeachersData=classTeachersData.filter(function(x){return !match(x);});
            else{const x={classId:row.class_id,teacherCode:row.teacher_code,assignedBy:row.assigned_by||null,createdAt:row.created_at||null};const i=classTeachersData.findIndex(match);if(i<0)classTeachersData.push(x);else classTeachersData[i]=x;}
            this._saveSoon();
            return true;
        }
        if(!row || row.id==null) return false;
        const id = String(row.id), D = row.data;
        const put = function(arr, obj){ const i = arr.findIndex(function(x){ return String(x.id)===id; }); if(i>=0) arr[i]=obj; else arr.push(obj); return arr; };
        const drop = function(arr){ return arr.filter(function(x){ return String(x.id)!==id; }); };
        if(tb==='chat_messages'){ if(ev==='DELETE') chatData = drop(chatData); else if(D){ put(chatData,D); chatData.sort(function(a,b){ return (a.ts||0)-(b.ts||0); }); } else return false; }
        else if(tb==='discussions'){ if(ev==='DELETE') discussionData = drop(discussionData); else if(D){ put(discussionData,D); discussionData.sort(function(a,b){ return (b.ts||0)-(a.ts||0); }); } else return false; }
        else if(tb==='community_posts'){ if(ev==='DELETE') communityPosts = drop(communityPosts); else if(D) put(communityPosts,D); else return false; try{ cmPersist(); }catch(_){} }
        else if(tb==='khbd'){ if(ev==='DELETE') khbdList = drop(khbdList); else if(D) put(khbdList,D); else return false; }
        else if(tb==='materials'){ if(ev==='DELETE') materialsData = drop(materialsData); else if(D) put(materialsData,D); else return false; hvSaveMaterials(); }
        else if(tb==='class_surveys'){
            if(ev==='DELETE') classSurveysData=classSurveysData.filter(function(x){return x.id!==id;});
            else if(row) { const x={id:row.id,creatorId:row.creator_id,title:row.title,description:row.description||'',targetClassIds:row.target_class_ids||[],questions:row.questions||[],isQuiz:!!row.is_quiz,status:row.status,allowAnonymous:false,opensAt:row.opens_at,closesAt:row.closes_at,createdAt:row.created_at,updatedAt:row.updated_at}; const i=classSurveysData.findIndex(function(v){return v.id===x.id;}); if(i<0)classSurveysData.push(x);else classSurveysData[i]=x; }
            else return false;
        }
        else if(tb==='class_survey_responses'){
            if(ev==='DELETE') classSurveyResponsesData=classSurveyResponsesData.filter(function(x){return x.id!==id;});
            else if(row) { const x={id:row.id,surveyId:row.survey_id,respondentId:row.respondent_id,studentId:row.student_id,classId:row.class_id,answers:row.answers||{},submittedAt:row.submitted_at}; const i=classSurveyResponsesData.findIndex(function(v){return v.id===x.id;}); if(i<0)classSurveyResponsesData.push(x);else classSurveyResponsesData[i]=x; }
            else return false;
        }
        else return false;
        this._saveSoon();
        return true;
    },
    _applyPulled(d){
        const byTs = function(k, dir){ return function(a,b){ return dir*((a[k]||0)-(b[k]||0)); }; };
        if(d.classes && (d.classes.length || currentUser)) classesData = d.classes.map(function(c){ return { id:c.id, name:c.name, code:c.code, teacherCode:c.teacher_code, grade:c.grade, createdAt:c.created_at }; });
        if(d.class_teachers) classTeachersData = d.class_teachers.map(function(x){ return {classId:x.class_id,teacherCode:x.teacher_code,assignedBy:x.assigned_by,createdAt:x.created_at}; });
        if(d.class_surveys) classSurveysData = d.class_surveys.map(function(x){ return {id:x.id,creatorId:x.creator_id,title:x.title,description:x.description||'',targetClassIds:x.target_class_ids||[],questions:x.questions||[],isQuiz:!!x.is_quiz,status:x.status,allowAnonymous:false,opensAt:x.opens_at,closesAt:x.closes_at,createdAt:x.created_at,updatedAt:x.updated_at}; });
        if(d.class_survey_responses) classSurveyResponsesData = d.class_survey_responses.map(function(x){ return {id:x.id,surveyId:x.survey_id,respondentId:x.respondent_id,studentId:x.student_id,classId:x.class_id,answers:x.answers||{},submittedAt:x.submitted_at}; });
        if(d.students && (d.students.length || currentUser)) studentsData = d.students.map(function(s){ return {
            id:s.id, name:s.name, classId:s.class_id,
            tx1:s.tx1, tx2:s.tx2, tx3:s.tx3, tx4:s.tx4, gk:s.gk, ck:s.ck, tbm:s.tbm,
            nhanXet:s.nhan_xet, rubricScores:s.rubric_scores || [3,3,3,3,3,3,3,3],
            target:s.target, b1:s.b1, b2:s.b2, b3:s.b3, b4:s.b4, b5:s.b5
        }; });
        if(d.assignments && (d.assignments.length || currentUser)) assignmentsData = d.assignments.map(function(a){ return Object.assign({}, a.data || {}, {
            id:a.id, title:a.title, topic:a.topic, type:a.type, classId:a.class_id,
            teacherCode:a.teacher_code, answerKey:a.answer_key, rubricGuide:a.rubric_guide,
            deadline:a.deadline, attachments:a.attachments || [], createdBy:a.created_by, createdAt:a.created_at
        }); }).sort(function(a,b){ return String(b.createdAt||'').localeCompare(String(a.createdAt||'')); });
        if(d.submissions && (d.submissions.length || currentUser)) submissionsData = d.submissions.map(function(s){ return Object.assign({}, s.data || {}, {
            id:s.id, studentId:s.student_id, studentName:s.student_name, assignmentId:s.assignment_id,
            classId:s.class_id, teacherCode:s.teacher_code, content:s.content, type:s.type, topic:s.topic, score:s.score,
            comment:s.comment, gradedBy:s.graded_by, gradedAt:s.graded_at,
            attachments:s.attachments || [],
            status:(s.status==='GRADED' || (s.score!==null && s.score!==undefined)) ? 'GRADED' : 'UNGRADED',
            createdAt:s.created_at,
            time:(s.data && s.data.time) || (s.created_at ? new Date(s.created_at).toLocaleString('vi-VN') : '')
        }); }).sort(function(a,b){ return String(b.createdAt||'').localeCompare(String(a.createdAt||'')); });
        if(d.teachers && (d.teachers.length || currentUser)){
            const reg = {};
            d.teachers.forEach(function(t){ if(t.teacher_code) reg[t.teacher_code] = { id:t.id, name:t.name, email:t.email, school:t.school || '', authUserId:t.auth_user_id || null }; });
            saveTeacherRegistry(reg);
        }
        // 6.2.5 deliberately does not pull/render legacy plaintext student credentials.
        const dat = function(rows){ return rows.map(function(x){ return x.data; }).filter(Boolean); };
        if(d.discussions) discussionData = dat(d.discussions).sort(byTs('ts',-1));
        if(d.chat_messages) chatData = dat(d.chat_messages).sort(byTs('ts',1));
        if(d.khbd) khbdList = dat(d.khbd);
        if(d.rewards) saveCustomRewards(dat(d.rewards));
        if(d.schedule) saveSchedule(dat(d.schedule));
        if(d.grade_history) gradeHistoryData = dat(d.grade_history).sort(byTs('ts',-1));
        if(d.community_posts){ communityPosts = dat(d.community_posts); cmPersist(); }
        if(d.feedback) feedbackList = dat(d.feedback);
        if(d.materials){ materialsData = dat(d.materials).sort(function(a,b){ return (b.ts||0)-(a.ts||0); }); hvSaveMaterials(); }
        try{ hvFixAssignmentDeadlines(); }catch(_){}
        try{ hvPruneOrphanSubs(); }catch(_){}
        this._saveSoon();
        this.lastSync = Date.now();
        try{ this._scheduleHeal(); }catch(_){}
        try{ updateCloudStatusBadge(); }catch(_){}
        return true;
    },
    renderers:{
        _safe(fn){ try{ if(typeof fn==='function') fn(); }catch(e){ console.warn('realtime render', e); } },
        _visible(id){ const t=document.getElementById(id); return !!(t && !t.classList.contains('hidden')); },
        teachers(payload){
            try{
                const row = payload && payload.new;
                if(row && currentUser && row.email && currentUser.email && String(row.email).toLowerCase()===String(currentUser.email).toLowerCase() && row.name){
                    currentUser.name = row.name;
                    safeSessionSet('hv_current_user', JSON.stringify(currentUser));
                }
            }catch(_){}
            const self=this;
            this._safe(function(){ if(isSuperAdmin() && self._visible('tab-teachers')) renderTeachersManagement(); });
            this._safe(updateUserUI);
        },
        students(){ const self=this; this._safe(renderStudentTable); this._safe(function(){ if(self._visible('tab-dashboard')) renderDashboard(); }); this._safe(function(){ if(isTeacherRole()) renderClasses(); }); },
        classes(){ this._safe(function(){ if(isTeacherRole()) renderClasses(); }); this._safe(populateClassFilterDropdowns); },
        submissions(){ this._safe(renderSubmissionsTable); this._safe(renderMySubmissionsList); },
        assignments(){ this._safe(function(){ if(isTeacherRole()) renderAssignments(); else renderStudentAssignmentsFiltered(); }); },
        class_teachers(){ const self=this; this._safe(function(){ if(isTeacherRole()) renderClasses(); }); this._safe(populateClassFilterDropdowns); this._safe(populateClassDropdowns); },
        class_surveys(){ this._safe(function(){ if(typeof renderHVSuvveys==='function') renderHVSuvveys(); }); },
        class_survey_responses(){ this._safe(function(){ if(typeof renderHVSuvveys==='function') renderHVSuvveys(); }); },
        discussions(){ const self=this; this._safe(function(){ if(self._visible('tab-discussion') && discTab==='topics') renderDiscussion(); }); },
        chat_messages(){ this._safe(function(){ const sl=document.getElementById('callClassSelect'); if(sl&&sl.value) updateCallRoomId(); }); this._safe(function(){ if(typeof discTab!=='undefined' && discTab==='livechat' && document.getElementById('chatInput')){ const el=document.getElementById('chatInput'); const keep=el.value; renderLiveChat(); const n=document.getElementById('chatInput'); if(n) n.value=keep; } }); },
        khbd(){ this._safe(renderKHBDList); },
        rewards(){ this._safe(renderRewards); },
        schedule(){ this._safe(renderAdminSchedule); },
        grade_history(){ this._safe(renderGradeHistory); },
        community_posts(){ this._safe(function(){ const p=document.getElementById('communityPage'); if(p&&p.style.display==='block'&&cmTab==='forum') renderCmPosts(true); cmUpdateStats(); }); },
        feedback(){ this._safe(function(){ const t=document.getElementById('tab-feedback'); if(t&&!t.classList.contains('hidden')&&isSuperAdmin()) renderFeedbackAdmin(); }); },
        materials(){ this._safe(function(){ const t=document.getElementById('tab-materials'); if(t&&!t.classList.contains('hidden')) renderMaterials(); }); }
    },
    renderAll(){
        if(!currentUser) return;
        const self = this;
        Object.keys(this.renderers).forEach(function(k){ if(k.charAt(0)!=='_'){ try{ self.renderers[k](); }catch(_){} } });
    },
    _rt:{}, _rtRetry:0,
    startRealtime(){
        if(!this.client) this.init();
        if(!this.client || !this.online) return false;
        const self = this;
        const groups = [
            ['hv-realtime', ['teachers','students','classes','class_teachers','submissions','assignments','class_surveys','class_survey_responses','discussions','chat_messages','khbd']],
            ['hv-realtime-extra', ['rewards','schedule','grade_history']],
            ['hv-realtime-community', ['community_posts','feedback']],
            ['hv-realtime-materials', ['materials']]
        ];
        groups.forEach(function(g){
            if(self._rt[g[0]]) return;
            try{
                let ch = self.client.channel(g[0]);
                g[1].forEach(function(tb){
                    ch = ch.on('postgres_changes', { event:'*', schema:'public', table:tb }, function(payload){
                        let fast = false;
                        try{ fast = self._applyPayload(tb, payload); }catch(e){ fast = false; }
                        if(fast && (currentUser || tb==='community_posts')){ try{ self.renderers[tb](payload); }catch(e){ console.warn('realtime ui', e); } }
                        clearTimeout(self._rtTimers[tb]);
                        self._rtTimers[tb] = setTimeout(async function(){
                            try{ await self.syncTable(tb); }catch(e){ console.warn('realtime sync', e); }
                            if(!currentUser && tb!=='community_posts') return;
                            try{ self.renderers[tb](payload); }catch(e){ console.warn('realtime ui', e); }
                        }, fast ? 900 : 60);
                    });
                });
                ch.subscribe(function(status){
                    if(status==='SUBSCRIBED') self._rtRetry = 0;
                    if(status==='CHANNEL_ERROR' || status==='TIMED_OUT' || status==='CLOSED'){
                        try{ self.client.removeChannel(ch); }catch(_){}
                        delete self._rt[g[0]];
                        if(self._rtRetry < 6){ self._rtRetry++; setTimeout(function(){ try{ self.startRealtime(); }catch(_){} }, 5000); }
                    }
                });
                self._rt[g[0]] = ch;
            }catch(e){ console.warn('startRealtime', e); }
        });
        try{ this.startPresence(); }catch(_){}
        return true;
    },
    _pres:null, _presKey:null,
    startPresence(){
        if(!this.client || !this.online) return false;
        const me = currentUser;
        const isStu = !!(me && me.role==='student' && me.studentId);
        const key = isStu ? 'S:'+me.studentId : 'T:'+((me && (me.teacherCode||me.email)) || ('v'+Math.random().toString(36).slice(2,8)));
        if(this._pres && this._presKey===key){ this._trackPresence(); return true; }
        this.stopPresence();
        const self = this;
        const ch = this.client.channel('hv-presence', { config:{ presence:{ key:key } } });
        ch.on('presence', { event:'sync' }, function(){
            try{
                const st = ch.presenceState(); const ids = new Set();
                Object.keys(st).forEach(function(k){ (st[k]||[]).forEach(function(m){ if(m && m.studentId) ids.add(m.studentId); }); });
                onlineStudents = ids;
                try{ renderTeacherStudentStatus(); }catch(_){}
            }catch(e){ console.warn('presence sync', e); }
        });
        ch.subscribe(function(status){ if(status==='SUBSCRIBED') self._trackPresence(); });
        this._pres = ch; this._presKey = key;
        return true;
    },
    async _trackPresence(){
        const me = currentUser;
        if(!this._pres || !me) return;
        try{
            if(me.role==='student' && me.studentId) await this._pres.track({ studentId:me.studentId, name:me.name, classId:me.classId||null, t:Date.now() });
            else await this._pres.untrack();
        }catch(_){}
    },
    stopPresence(){
        if(this._pres){ try{ this._pres.untrack(); this.client.removeChannel(this._pres); }catch(_){} }
        this._pres = null; this._presKey = null;
    },
    _rtTimers:{},
    async registerTeacher(user){
        if(!this.client) this.init();
        if(!this.client) return {ok:false,error:'Chưa cấu hình'};
        try{
            const id = await this.saveTeacherRow({ email:user.email, name:user.name, teacher_code:user.teacher_code||user.teacherCode, school:user.school });
            return {ok:true,id};
        }catch(e){ return {ok:false,error:e.message}; }
    }
};

function showCloudStatus(msg,type='success'){ const color=type==='success'?'linear-gradient(135deg,#10b981,#059669)':'linear-gradient(135deg,#06b6d4,#0891b2)'; const el=document.createElement('div'); el.className='fixed bottom-4 left-4 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-lg z-[100001] flex items-center gap-2'; el.style.background=color; el.innerHTML=`<i class="fa-solid ${type==='success'?'fa-cloud-arrow-up':'fa-cloud-circle-exclamation'}"></i> ${escapeHtml(msg)}`; document.body.appendChild(el); try { gsap.fromTo(el,{x:-300,opacity:0},{x:0,opacity:1,duration:.4}); setTimeout(()=>gsap.to(el,{x:-300,opacity:0,duration:.3,onComplete:()=>el.remove()}),3000); } catch(e) { setTimeout(()=>el.remove(),3000); } }
function updateCloudStatusBadge(){
    const b=document.getElementById('cloudStatusBadge');if(!b)return;
    const st=SupabaseDB.connectionState;
    if(st==='online') b.innerHTML='<span class="inline-flex items-center gap-1 text-emerald-700"><span class="online-dot"></span> Supabase đã đồng bộ'+(SupabaseDB.lastSync?' · '+new Date(SupabaseDB.lastSync).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'}):'')+'</span>';
    else if(st==='degraded') b.innerHTML='<span class="inline-flex items-center gap-1 text-amber-700"><i class="fa-solid fa-triangle-exclamation"></i> Cloud cần kiểm tra</span>';
    else if(st==='offline'||(typeof navigator!=='undefined'&&navigator.onLine===false)) b.innerHTML='<span class="inline-flex items-center gap-1 text-slate-500"><i class="fa-solid fa-wifi-slash"></i> Mất kết nối Internet</span>';
    else if(SupabaseDB.client) b.innerHTML='<span class="inline-flex items-center gap-1 text-cyan-700"><i class="fa-solid fa-arrows-rotate fa-spin"></i> Đang xác minh Supabase</span>';
    else b.innerHTML='<span class="inline-flex items-center gap-1 text-amber-700"><i class="fa-solid fa-triangle-exclamation"></i> Chưa cấu hình Supabase</span>';
}
function applySecretVisibility(){
    const admin = (typeof isSuperAdmin==='function') && isSuperAdmin();
    const el = document.getElementById('supabaseUrlInput');
    if(!el) return;
    const card = el.closest('.rounded-2xl');
    if(card){ card.classList.toggle('hidden', !admin); const h = card.previousElementSibling; if(h && h.tagName==='H3') h.classList.toggle('hidden', !admin); }
}
function refreshSupabaseUI(){ applySecretVisibility(); if(!((typeof isSuperAdmin==='function') && isSuperAdmin())){ const _u=document.getElementById('supabaseUrlInput'),_k=document.getElementById('supabaseKeyInput'); if(_u)_u.value=''; if(_k)_k.value=''; try{updateCloudStatusBadge();}catch(_){} return; } const u=document.getElementById('supabaseUrlInput'), k=document.getElementById('supabaseKeyInput'), st=document.getElementById('supabaseStatus'); if(u)u.value=HV_SUPABASE_URL||SupabaseDB.getUrl(); if(k)k.value=HV_SUPABASE_ANON_KEY||SupabaseDB.getKey(); if(st){ if(SupabaseDB.connectionState==='online')st.innerHTML='<span class="text-emerald-700 font-bold"><i class="fa-solid fa-check-circle"></i> Đã đồng bộ Supabase</span>'; else if(SupabaseDB.connectionState==='degraded')st.innerHTML='<span class="text-amber-700 font-bold"><i class="fa-solid fa-triangle-exclamation"></i> Cloud có phản hồi — cần kiểm tra bảng/quyền</span>'; else if(SupabaseDB.isConfigured())st.innerHTML='<span class="text-cyan-700 font-bold"><i class="fa-solid fa-arrows-rotate fa-spin"></i> Đang xác minh Supabase</span>'; else st.innerHTML='<span class="text-ink-500 font-bold"><i class="fa-solid fa-hard-drive"></i> Chưa cấu hình Cloud</span>'; } updateCloudStatusBadge(); }
function saveSupabaseConfig(){ if(!((typeof isSuperAdmin==='function') && isSuperAdmin())){ showToast('Chỉ Admin được đổi cấu hình!','error'); return; } const url=document.getElementById('supabaseUrlInput')?.value||''; const key=document.getElementById('supabaseKeyInput')?.value||''; const ready=SupabaseDB.configure(url,key); refreshSupabaseUI(); showToast(ready?'Đã lưu cấu hình Supabase — đang xác minh dịch vụ':'Chưa khởi tạo được Supabase, hãy kiểm tra URL và public key',ready?'info':'error'); }
async function testSupabaseConfig(){
    const st=document.getElementById('supabaseStatus');if(st)st.innerHTML='<span class="text-cyan-700"><i class="fa-solid fa-circle-notch fa-spin"></i> Đang kiểm tra Cloud và bảng dữ liệu...</span>';
    if(!SupabaseDB.client)SupabaseDB.init();
    if(!SupabaseDB.client){if(st)st.innerHTML='<span class="text-rose-600 font-bold">Chưa cấu hình Supabase</span>';return;}
    try{
        const tables=['community_posts','classes','students','assignments','submissions'];
        for(const table of tables){
            const {error}=await SupabaseDB.client.from(table).select('id').limit(1);
            if(error){SupabaseDB.lastPullErrors=[{table:table,code:error.code||'',status:error.status||'',message:error.message||'Truy vấn thất bại'}];SupabaseDB.connectionState='degraded';throw error;}
        }
        SupabaseDB.lastPullErrors=[];SupabaseDB.lastSyncResult={ok:true,partial:false,errors:[],message:'Supabase phản hồi và các bảng kiểm tra đều tồn tại.'};SupabaseDB.connectionState='online';
        if(st)st.innerHTML='<span class="text-emerald-700 font-bold"><i class="fa-solid fa-check-circle"></i> Supabase phản hồi — 5 bảng chính đã sẵn sàng</span>';
        updateCloudStatusBadge();SoundEngine.play('success');
    }catch(e){
        const msg=SupabaseDB.getSyncMessage();if(st)st.innerHTML='<span class="text-rose-600 font-bold">'+escapeHtml(msg||e.message)+'</span>';
        updateCloudStatusBadge();SoundEngine.play('error');
    }
}

