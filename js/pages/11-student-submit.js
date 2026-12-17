/* ========== STUDENT SUBMIT ========== */
/* Student rich-content bridge: keep legacy answer forms image/KaTeX aware too. */
function hvStudentCurrentAssignment(){
    let id=null;try{if(typeof currentAssignmentContext!=='undefined')id=currentAssignmentContext;}catch(_){}
    if(id==null)id=window.currentAssignmentContext;
    const rows=(typeof assignmentsData!=='undefined'&&Array.isArray(assignmentsData))?assignmentsData:(window.assignmentsData||[]);
    return rows.find(x=>String(x.id)===String(id||''))||{};
}
function hvStudentRichHTML(value,assignment){
    const supplied=assignment&&typeof assignment==='object'&&!assignment.nodeType&&typeof assignment.querySelector!=='function'&&(assignment.id||assignment.questions||assignment.examConfig||assignment.sourceImages)?assignment:null;
    const a=supplied||hvStudentCurrentAssignment();
    if(typeof window.hvStudentRenderRichHTML==='function')return window.hvStudentRenderRichHTML(value||'',a);
    if(typeof window.hvExamRichHTML==='function')return window.hvExamRichHTML(value||'',a.sourceImages||a.examConfig?.sourceImages||[]);
    if(typeof window.hvExamTextRichHTML==='function')return window.hvExamTextRichHTML(value||'');
    return escapeHtml(String(value||'')).replace(/\n/g,'<br>');
}
function hvStudentTypesetAnswers(){
    const a=hvStudentCurrentAssignment();
    const roots=['mcqArea','tfArea','splitView','normalView'].map(id=>document.getElementById(id)).filter(Boolean);
    roots.forEach(root=>{
        if(typeof window.hvStudentRenderRichMedia==='function')window.hvStudentRenderRichMedia(root,a);
        else if(typeof window.hvRenderExamMath==='function')window.hvRenderExamMath(root);
    });
}

function prepareStudentSubmit(){
    if(!isStudentRole())return false;
    const cls=getClassById(currentClassIdForUser);
    document.getElementById('submitStudentName').value=currentUser.name||'';
    document.getElementById('submitStudentClassText').value=cls?cls.name:'—';
    document.getElementById('submitTypeText').value=currentAssignmentContext?(assignmentsData.find(a=>a.id===currentAssignmentContext)?.type||'Tự luận'):'Tự luận';
    document.getElementById('mcqArea').classList.add('hidden');
    document.getElementById('tfArea').classList.add('hidden');
    if(currentAssignmentContext){
        const a=assignmentsData.find(x=>x.id===currentAssignmentContext);
        if(a?.mcqs?.length)renderMCQForStudent(a.mcqs);
        if(a?.tfs?.length)renderTFForStudent(a.tfs);
        if(a?.readingPassage && a.readingPassage.trim()){
            document.getElementById('splitView').classList.remove('hidden');
            document.getElementById('normalView').classList.add('hidden');
            document.getElementById('readingPassageContent').textContent = a.readingPassage;
            const oldVal = document.getElementById('submitContentNormal')?.value || '';
            const newTA = document.getElementById('submitContent');
            if (newTA && oldVal) newTA.value = oldVal;
        } else { document.getElementById('splitView').classList.add('hidden'); document.getElementById('normalView').classList.remove('hidden'); }
    } else { document.getElementById('splitView').classList.add('hidden'); document.getElementById('normalView').classList.remove('hidden'); }
    renderMySubmissionsList();renderAttachmentList();
    setTimeout(hvStudentTypesetAnswers,0);
}
function handleAttachmentSelect(e){Array.from(e.target.files||[]).forEach(f=>{const r=new FileReader();r.onload=()=>{pendingAttachments.push({name:f.name,type:f.type||'application/octet-stream',size:f.size,dataUrl:r.result});renderAttachmentList();};r.readAsDataURL(f);});e.target.value='';}
function renderAttachmentList(){const c=document.getElementById('attachmentList');if(!c)return;if(!pendingAttachments.length){c.innerHTML='<p class="text-[10px] text-ink-400 italic">Chưa có tệp.</p>';return;}c.innerHTML=pendingAttachments.map((a,i)=>{const img=(a.type||'').startsWith('image/');return `<div style="display:flex;align-items:center;gap:8px;padding:8px;background:rgba(255,255,255,.8);border:1px solid rgba(31,29,26,.08);border-radius:10px;font-size:11px;"><img src="${img?a.dataUrl:''}" style="width:40px;height:40px;border-radius:8px;object-fit:cover;${img?'':'display:none'}"><div style="${img?'display:none':''};width:40px;height:40px;border-radius:8px;background:#fee2e2;display:flex;align-items:center;justify-content:center;color:#0891b2;"><i class="fa-solid fa-file"></i></div><div style="flex:1;min-width:0;"><p style="font-weight:700;" class="truncate">${escapeHtml(a.name)}</p><p style="font-size:10px;color:#b8b3ab;">${(a.size/1024).toFixed(1)} KB</p></div><button onclick="removeAttachment(${i})" style="color:#b8b3ab;padding:4px;background:none;border:none;cursor:pointer;"><i class="fa-solid fa-xmark"></i></button></div>`;}).join('');}
function removeAttachment(i){pendingAttachments.splice(i,1);renderAttachmentList();}
function updateWordCount(){const ta=document.getElementById('submitContent');if(!ta)return;const c=ta.value;const w=c.trim()?c.trim().split(/\s+/).length:0;const el=document.getElementById('wordCountLabel');if(el)el.innerText=`${w} từ • ${c.length} ký tự`;}
function updateWordCount2(){const ta=document.getElementById('submitContentNormal');if(!ta)return;const c=ta.value;const w=c.trim()?c.trim().split(/\s+/).length:0;const el=document.getElementById('wordCountLabel2');if(el)el.innerText=`${w} từ • ${c.length} ký tự`;}
function renderMCQForStudent(mcqs){const a=document.getElementById('mcqArea');a.classList.remove('hidden');a.innerHTML=`<h3 class="font-bold text-sm flex items-center gap-2"><i class="fa-solid fa-list-check text-cyan-700"></i> Trắc nghiệm</h3>`+mcqs.map((q,i)=>`<div class="bg-paper-50 rounded-xl p-4 border border-ink-100 space-y-2"><p class="font-bold text-sm">Câu ${i+1}: ${hvStudentRichHTML(q.text)}</p><div class="grid grid-cols-1 md:grid-cols-2 gap-2">${q.options.map((o,j)=>`<label class="flex items-center gap-2 p-2 bg-white border border-ink-100 rounded-lg cursor-pointer"><input type="radio" name="mcq-${i}" value="${j}" class="accent-red-600"><span class="text-xs">${String.fromCharCode(65+j)}. ${hvStudentRichHTML(o)}</span></label>`).join('')}</div></div>`).join('');}
function renderTFForStudent(tfs){const a=document.getElementById('tfArea');a.classList.remove('hidden');a.innerHTML=`<h3 class="font-bold text-sm flex items-center gap-2"><i class="fa-solid fa-circle-check text-amber-600"></i> Đúng / Sai</h3>`+tfs.map((q,i)=>`<div class="bg-amber-50/60 rounded-xl p-4 border border-amber-100 space-y-2"><p class="font-bold text-sm">Câu ${i+1}: ${hvStudentRichHTML(q.text)}</p><div class="flex gap-3"><label class="flex items-center gap-2 p-2 bg-white border border-ink-100 rounded-lg cursor-pointer"><input type="radio" name="tf-${i}" value="true" class="accent-emerald-600"><span class="text-xs font-bold text-emerald-700">Đúng</span></label><label class="flex items-center gap-2 p-2 bg-white border border-ink-100 rounded-lg cursor-pointer"><input type="radio" name="tf-${i}" value="false" class="accent-rose-600"><span class="text-xs font-bold text-rose-700">Sai</span></label></div></div>`).join('');}
async function handleStudentSubmitHomework(e){
    e.preventDefault();
    if(!isStudentRole())return false;
    const name=currentUser.name;
    const targetAssignment=currentAssignmentContext?(assignmentsData||[]).find(x=>String(x.id)===String(currentAssignmentContext)):null;
    const classId=String(targetAssignment&&(targetAssignment.classId||targetAssignment.class_id)||window.hvGetActiveClassId&&window.hvGetActiveClassId()||currentClassIdForUser||'');
    const membership=(currentUser.classMemberships||[]).find(x=>String(x.class_id||x.classId)===classId);
    const legacySameClass = String(currentUser.classId || currentClassIdForUser || '') === classId;
    const studentIdForClass=membership&&(membership.student_id||membership.studentId) || (legacySameClass ? currentUser.studentId : null) || null;
    const type=document.getElementById('submitTypeText').value;
    const topic=document.getElementById('submitTopic').value.trim();
    const splitActive = !document.getElementById('splitView').classList.contains('hidden');
    const content = splitActive ? (document.getElementById('submitContent')?.value||'').trim() : (document.getElementById('submitContentNormal')?.value||'').trim();
    const needText=!currentAssignmentContext||['Tự luận Vật lí','Tự luận KHTN','Bài tập định lượng','Tự luận','Phân tích hiện tượng'].includes(type);
    if(needText&&content.length<30&&pendingAttachments.length===0&&!window.__hvForceSubmit){showToast('Bài quá ngắn!','error');return false;}
    const mcqAnswers={};
    if(currentAssignmentContext){
        const a=assignmentsData.find(x=>x.id===currentAssignmentContext);
        if(a?.mcqs)a.mcqs.forEach((q,i)=>{const el=document.querySelector(`input[name="mcq-${i}"]:checked`);mcqAnswers[i]=el?parseInt(el.value):null;});
        if(a?.tfs)a.tfs.forEach((q,i)=>{const el=document.querySelector(`input[name="tf-${i}"]:checked`);mcqAnswers['tf_'+i]=el?(el.value==='true'):null;});
    }
    const newSub={id:(window.__hvExamSubmissionId||'SUB_'+Date.now()),studentId:studentIdForClass,studentName:name,classId,type,topic,content,attachments:pendingAttachments.slice(),mcqAnswers,time:nowStr(),status:'UNGRADED',score:null,comment:'',assignmentId:currentAssignmentContext,isLate:false,parentViewScore:false};
    if (typeof submitActivityLog!=='undefined') { submitActivityLog.endTime=Date.now(); newSub.antiCheatLog=JSON.parse(JSON.stringify(submitActivityLog)); newSub.plagiarism=checkPlagiarism(newSub); }
    let serverGrade = null, gradeRpcUsed = false, gradeRpcUnavailable = false;
    const runnerAssignmentId = String(window.hvQuizCurrentAssignmentId || '');
    const assignmentForGrade = runnerAssignmentId && String(newSub.assignmentId || '') === runnerAssignmentId
        ? hvStudentCurrentAssignment() : null;
    const isRunnerExam = !!(assignmentForGrade && typeof window.hvIsQuizAssignment === 'function' && window.hvIsQuizAssignment(assignmentForGrade));
    const saveLegacySubmission = async function () {
        if (currentUser?.authId && newSub.assignmentId && SupabaseDB.client && typeof SupabaseDB.client.rpc === 'function') {
            const { data, error } = await SupabaseDB.client.rpc('hv_student_save_submission_membership', {
                p_payload: {
                    id: newSub.id, idempotency_key: newSub.id, assignment_id: newSub.assignmentId,
                    content: newSub.content, type: newSub.type,
                    topic: newSub.topic, attachments: newSub.attachments,
                    student_id: newSub.studentId,
                    student_name: newSub.studentName,
                    class_id: newSub.classId,
                    mcqAnswers: newSub.mcqAnswers
                }
            });
            if (error) throw error;
            if (!data || data.ok !== true || String(data.submission_id || '') !== String(newSub.id)) throw new Error('Máy chủ chưa xác nhận đúng bài nộp.');
        } else if(currentUser?.sessionToken){
            const { error } = await SupabaseDB.client.rpc('hv_student_submit', {
                p_token: currentUser.sessionToken,
                p_payload: {
                    id: newSub.id, idempotency_key: newSub.id, assignment_id: newSub.assignmentId,
                    content: newSub.content, type: newSub.type,
                    topic: newSub.topic, attachments: newSub.attachments,
                    student_id: newSub.studentId,
                    student_name: newSub.studentName,
                    class_id: newSub.classId,
                    mcqAnswers: newSub.mcqAnswers
                }
            });
            if(error) throw error;
        } else {
            await SupabaseDB.upsert('submissions', SupabaseDB.row.submissions(newSub));
        }
    };
    let pendingSync = false, okSub = false;
    const slimAttachments = (Array.isArray(newSub.attachments) ? newSub.attachments : []).map(function (att) {
        if (!att || typeof att !== 'object') return null;
        const out = { name: String(att.name || '').slice(0, 160), type: String(att.type || ''), size: Number(att.size) || 0 };
        if (att.bucket && att.path) { out.bucket = att.bucket; out.path = att.path; }
        else if (att.url) { out.url = att.url; }
        else if (typeof att.dataUrl === 'string' && att.dataUrl.length <= 140000) { out.dataUrl = att.dataUrl; }
        return out;
    }).filter(Boolean);
    const runnerPayload = {
        id: newSub.id,
        idempotency_key: newSub.id,
        assignment_id: newSub.assignmentId,
        student_id: newSub.studentId || null,
        class_id: newSub.classId || classId || null,
        content: newSub.content,
        type: newSub.type,
        topic: newSub.topic,
        attachments: slimAttachments,
        mcqAnswers: newSub.mcqAnswers
    };
    const enqueueToLocalSafeQueue = async function (queueOptions) {
        if (typeof window.hvEnqueueExamSubmission !== 'function') {
            showToast('Không có kho đồng bộ ngoại tuyến. Hãy giữ phòng thi mở và kết nối Internet rồi nộp lại.', 'error');
            return false;
        }
        try {
            await window.hvEnqueueExamSubmission(runnerPayload, Object.assign({ title: assignmentForGrade?.title || assignmentForGrade?.topic || '' }, queueOptions || {}));
            pendingSync = true;
            okSub = true;
            if (typeof window.hvScheduleExamQueueRetry === 'function') window.hvScheduleExamQueueRetry(300);
            return true;
        } catch (queueError) {
            showToast('Chưa thể giữ bài ngoại tuyến an toàn: ' + String(queueError && queueError.message || queueError).slice(0, 180), 'error');
            return false;
        }
    };
    if ((isRunnerExam || (currentUser?.authId && newSub.assignmentId)) && typeof navigator !== 'undefined' && navigator.onLine === false) {
        if (!(await enqueueToLocalSafeQueue({ kind: isRunnerExam ? 'exam' : 'homework' }))) return false;
    } else if (isRunnerExam && SupabaseDB.client && typeof SupabaseDB.client.rpc === 'function') {
        const invokeGradeRpc = async function () {
            const runOnce = async function () {
                const rpcName = currentUser && currentUser.authId ? 'hv_grade_and_submit_membership' : 'hv_grade_and_submit';
                const rpcArgs = rpcName === 'hv_grade_and_submit_membership' ? { p_payload: runnerPayload } : { p_token: currentUser?.sessionToken || null, p_payload: runnerPayload };
                const { data, error } = await SupabaseDB.client.rpc(rpcName, rpcArgs);
                if (error) throw error;
                return data;
            };
            if (typeof window.hvWithRetryBackoff === 'function') {
                return await window.hvWithRetryBackoff(runOnce, { maxRetries: 1, timeoutMs: 10000 });
            }
            return await Promise.race([
                runOnce(),
                new Promise(function (_, reject) { setTimeout(function () { reject(new Error('Quá thời gian 10s khi nộp bài')); }, 10000); })
            ]);
        };
        try {
            const data = await invokeGradeRpc();
            if (!data || data.ok !== true) throw new Error('Máy chủ không xác nhận kết quả chấm và lưu bài.');
            serverGrade = data;
            gradeRpcUsed = true;
            okSub = true;
        } catch (rpcError) {
            const missing = rpcError && (rpcError.code === 'PGRST202' || rpcError.code === '42883' || /hv_grade_and_submit|could not find the function|schema cache|does not exist/i.test(String(rpcError.message || rpcError.details || '')));
            if (missing) {
                gradeRpcUnavailable = true;
                okSub = await SupabaseDB.commit(saveLegacySubmission);
            } else {
                const retryable = typeof window.hvIsRetryableNetworkError === 'function'
                    ? window.hvIsRetryableNetworkError(rpcError)
                    : /429|502|503|504|timeout|timed out|quá thời gian|network|fetch|abort/i.test(String(rpcError && (rpcError.message || rpcError.status || rpcError.code) || ''));
                if (retryable && typeof window.hvEnqueueExamSubmission === 'function') {
                    if (!(await enqueueToLocalSafeQueue())) return false;
                } else {
                    showToast('Lỗi nộp bài: ' + String(rpcError && (rpcError.message || rpcError.details) || rpcError).slice(0, 180), 'error');
                    return false;
                }
            }
        }
    } else if (currentUser?.authId && newSub.assignmentId) {
        try { await saveLegacySubmission(); okSub = true; }
        catch (saveError) {
            const retryable = typeof window.hvIsRetryableNetworkError === 'function' ? window.hvIsRetryableNetworkError(saveError) : /network|fetch|timeout|timed out|abort|502|503|504/i.test(String(saveError && saveError.message || saveError));
            if (retryable && typeof window.hvEnqueueExamSubmission === 'function') {
                if (!(await enqueueToLocalSafeQueue({ kind: 'homework' }))) return false;
            } else { showToast('Lỗi nộp bài: ' + String(saveError && (saveError.message || saveError) || saveError).slice(0, 180), 'error'); return false; }
        }
    } else {
        okSub = await SupabaseDB.commit(saveLegacySubmission);
    }
    if(!okSub) return false;
    if (pendingSync) {
        // Local queue is a durable safety copy only; it is not a server submission
        // and never carries a locally computed score or answer key.
        newSub.status = 'PENDING_SYNC';
        newSub.pendingSync = true;
        newSub.score = null;
        newSub.examScoreVisible = false;
        newSub.examAnswersVisible = false;
        newSub.questionResults = [];
    } else if (gradeRpcUsed && serverGrade) {
        newSub.status = serverGrade.status || 'GRADED';
        newSub.examScoreVisible = serverGrade.score_visible === true;
        newSub.examAnswersVisible = serverGrade.answers_visible === true;
        newSub.score = newSub.examScoreVisible && serverGrade.score != null ? Number(serverGrade.score) : null;
        newSub.questionResults = Array.isArray(serverGrade.question_results) ? serverGrade.question_results : [];
        newSub.gradePending = serverGrade.status === 'PENDING_ESSAY';
        newSub.examGradeServer = true;
    } else if (gradeRpcUnavailable && isRunnerExam) {
        newSub.status = 'UNGRADED';
        newSub.score = null;
    }
    const runnerRoot=document.getElementById('hvQuizAttempt');
    const submittedFromRunner=!!(runnerRoot&&!runnerRoot.classList.contains('hidden'));
    submissionsData.unshift(newSub);saveLocalData();
    if (!pendingSync) broadcastRT('submission_new',{id:newSub.id});
    try{hvDraftClear(currentAssignmentContext);hvWLEnd(true);}catch(_){}
    pendingAttachments=[];
    if(document.getElementById('submitContent'))document.getElementById('submitContent').value='';
    if(document.getElementById('submitContentNormal'))document.getElementById('submitContentNormal').value='';
    document.getElementById('submitTopic').value='';
    renderAttachmentList();updateWordCount();updateWordCount2();
    if(currentAssignmentContext)cancelAssignmentContext();
    if(!submittedFromRunner)hvClearStudentAssignmentContext();
    renderMySubmissionsList();
    if (pendingSync) {
        showToast('Đã lưu bài an toàn trên máy, hệ thống đang tự gửi lại...', 'warning');
    } else {
        showToast(gradeRpcUnavailable?'Đã lưu bài. Cần áp dụng migration server grading để chấm tự động và mở chức năng xem lại.':'Nộp thành công!','success');
        if(window.confetti)confetti({particleCount:80,spread:80,origin:{y:.7}});
    }
    return {ok:true,pendingSync:pendingSync,submission:newSub,assignmentId:newSub.assignmentId||null};
}
function hvStudentOwnSubmissions(){
    const actor=(typeof currentUser!=='undefined'&&currentUser)||window.currentUser||{};
    let rows=[];try{rows=typeof submissionsData!=='undefined'&&Array.isArray(submissionsData)?submissionsData:(window.submissionsData||[]);}catch(_){rows=window.submissionsData||[];}
    const studentIds=new Set([actor.studentId||actor.student_id,...(actor.studentIds||[]),(actor.classMemberships||[]).map(x=>x.student_id||x.studentId)].flat().filter(Boolean).map(String));
    const classFilter=window.hvActiveClassFilter||'ALL';
    return rows.filter(s=>{
        const sid=String(s.studentId||s.student_id||'').trim();
        const belongs=studentIds.size&&sid?studentIds.has(sid):String(s.studentName||s.student_name||'')===String(actor.name||actor.full_name||'');
        const classId=String(s.classId||s.class_id||'');
        return belongs&&(classFilter==='ALL'||classId===String(classFilter));
    }).sort((a,b)=>hvStudentSubmissionTimestamp(b)-hvStudentSubmissionTimestamp(a));
}
function hvStudentSubmissionTimestamp(sub){const v=sub&&(sub.createdAt||sub.created_at||sub.time||sub.submittedAt||sub.submitted_at);const n=Date.parse(v||'');return Number.isFinite(n)?n:0;}
function hvStudentAssignmentAttempts(assignmentId){return hvStudentOwnSubmissions().filter(s=>String(s.assignmentId||s.assignment_id||'')===String(assignmentId||'')).sort((a,b)=>hvStudentSubmissionTimestamp(a)-hvStudentSubmissionTimestamp(b));}
var hvStudentAttemptGradeCache=new Map();
var hvStudentAttemptGradePending=new Set();
function hvStudentAttemptGradeMeta(sub){const id=String(sub&&sub.id||'');if(id&&hvStudentAttemptGradeCache.has(id))return hvStudentAttemptGradeCache.get(id);return {visible:!!(sub&&sub.examScoreVisible===true&&sub.score!==null&&sub.score!==undefined),score:sub&&sub.score!=null?Number(sub.score):null,status:sub&&sub.status||'Đã nộp'};}
function hvStudentAttemptScoreText(sub){const meta=hvStudentAttemptGradeMeta(sub);return meta.visible&&Number.isFinite(Number(meta.score))?Number(meta.score).toFixed(2)+'/10':'Chưa công bố điểm';}
function hvStudentAttemptStatusText(sub){const meta=hvStudentAttemptGradeMeta(sub);if(sub&&(sub.pendingSync||meta.status==='PENDING_SYNC'))return 'Đang chờ đồng bộ';if(meta.status==='PENDING_ESSAY')return 'Chờ chấm tự luận';if(meta.status==='GRADED')return meta.visible?'Đã chấm':'Đã chấm · ẩn điểm';return 'Đã nộp';}
async function hvStudentHydrateAttemptScores(assignmentId){
    const db=window.SupabaseDB||(typeof SupabaseDB!=='undefined'?SupabaseDB:null),actor=(typeof currentUser!=='undefined'&&currentUser)||window.currentUser||{},token=actor.sessionToken||actor.session_token||null;
    if(!assignmentId||!token||!db||!db.client||!db.online)return false;
    const attempts=hvStudentAssignmentAttempts(assignmentId),pending=attempts.filter(sub=>{const id=String(sub.id||'');return !!id&&!hvStudentAttemptGradeCache.has(id)&&!hvStudentAttemptGradePending.has(id);});
    if(!pending.length)return true;
    await Promise.all(pending.map(async sub=>{
        const subId=String(sub.id);hvStudentAttemptGradePending.add(subId);
        try{
            const {data,error}=await db.client.rpc('hv_student_get_exam_result',{p_token:token,p_submission_id:subId});
            if(error||!data||data.ok!==true)return;
            const visible=data.score_visible===true&&data.score!==null&&data.score!==undefined;
            hvStudentAttemptGradeCache.set(String(sub.id),{visible:visible,score:visible?Number(data.score):null,status:data.status||sub.status||'Đã nộp'});
            document.querySelectorAll('[data-hv-attempt-score-for],[data-hv-attempt-status-for]').forEach(node=>{
                const id=node.getAttribute('data-hv-attempt-score-for')||node.getAttribute('data-hv-attempt-status-for');if(id!==String(sub.id))return;
                const meta=hvStudentAttemptGradeCache.get(id);
                if(node.hasAttribute('data-hv-attempt-score-for')){node.textContent=meta.visible&&Number.isFinite(meta.score)?meta.score.toFixed(2)+'/10':'Điểm đang ẩn';node.classList.toggle('hv-attempt-score',meta.visible);node.classList.toggle('hv-attempt-hidden-score',!meta.visible);}
                else node.textContent=meta.status==='PENDING_ESSAY'?'Chờ chấm tự luận':meta.status==='GRADED'?'Đã chấm':'Đã nộp';
            });
        }catch(error){console.warn('[PhysicsHub] Không tải được trạng thái điểm lượt thi',error);}
        finally{hvStudentAttemptGradePending.delete(subId);}
    }));
    return true;
}
function hvStudentAttemptRowsHTML(attempts){
    return (attempts||[]).map((sub,i)=>{
        const sid=escapeHtml(String(sub.id||'')),stamp=escapeHtml(String(sub.time||sub.createdAt||sub.created_at||'Chưa rõ thời gian'));
        const scoreMeta=hvStudentAttemptGradeMeta(sub),score=scoreMeta.visible&&Number.isFinite(Number(scoreMeta.score))?`<span class="hv-attempt-score" data-hv-attempt-score-for="${sid}">${Number(scoreMeta.score).toFixed(2)}/10</span>`:`<span class="hv-attempt-hidden-score" data-hv-attempt-score-for="${sid}">Điểm đang ẩn</span>`;
        return `<div class="hv-attempt-row"><div class="hv-attempt-meta"><b>Lượt ${i+1}</b><span>${stamp}</span><span data-hv-attempt-status-for="${sid}">${escapeHtml(hvStudentAttemptStatusText(sub))}</span>${score}</div><button type="button" class="hv-attempt-open" data-hv-review-submission="${sid}"><i class="fa-solid fa-eye"></i> Xem kết quả lượt ${i+1}</button></div>`;
    }).join('');
}
function hvStudentSubmissionGroups(rows){
    const groups=new Map();(rows||[]).forEach(sub=>{const aid=String(sub.assignmentId||sub.assignment_id||'');const key=aid||'__single__'+String(sub.id||('row-'+groups.size));if(!groups.has(key))groups.set(key,{assignmentId:aid,attempts:[]});groups.get(key).attempts.push(sub);});
    return Array.from(groups.values()).map(g=>{g.attempts.sort((a,b)=>hvStudentSubmissionTimestamp(a)-hvStudentSubmissionTimestamp(b));return g;}).sort((a,b)=>hvStudentSubmissionTimestamp(b.attempts[b.attempts.length-1])-hvStudentSubmissionTimestamp(a.attempts[a.attempts.length-1]));
}
function hvStudentBindHistoryActions(){
    if(window.__hvStudentHistoryActionsBound)return;window.__hvStudentHistoryActionsBound=true;
    document.addEventListener('click',function(event){
        const toggle=event.target&&event.target.closest?event.target.closest('[data-hv-history-toggle]'):null;
        if(toggle){const card=toggle.closest('[data-hv-assignment-card]'),panel=card&&card.querySelector('[data-hv-history-panel]');if(panel){const open=toggle.getAttribute('aria-expanded')==='true';panel.hidden=open;toggle.setAttribute('aria-expanded',String(!open));toggle.innerHTML=open?'<i class="fa-solid fa-clock-rotate-left"></i> Lịch sử / Xem lại bài':'<i class="fa-solid fa-chevron-up"></i> Đóng lịch sử';const aid=card.getAttribute('data-hv-assignment-history-id');if(!open&&aid)hvStudentHydrateAttemptScores(aid);}return;}
        const review=event.target&&event.target.closest?event.target.closest('[data-hv-review-submission]'):null;
        if(review){const id=review.getAttribute('data-hv-review-submission');if(id&&typeof window.hvStudentLoadExamResult==='function')window.hvStudentLoadExamResult(id);return;}
    });
}
function renderMySubmissionsList(){
    const c=document.getElementById('mySubmissionsList');if(!c||!isStudentRole())return;
    hvStudentBindHistoryActions();const mine=hvStudentOwnSubmissions();
    const count=document.getElementById('mySubmissionCount');if(count)count.innerText=`${mine.length} lượt`;
    if(!mine.length){c.innerHTML='<p class="text-xs text-ink-400 italic py-4 text-center">Chưa có bài nộp.</p>';return;}
    const assignments=(typeof assignmentsData!=='undefined'&&Array.isArray(assignmentsData))?assignmentsData:(window.assignmentsData||[]);
    c.innerHTML=hvStudentSubmissionGroups(mine).map(group=>{
        const attempts=group.attempts,last=attempts[attempts.length-1],assignment=assignments.find(a=>String(a.id)===String(group.assignmentId)),title=assignment&&assignment.title||last.topic||last.type||'Bài nộp';
        const canReview=!!group.assignmentId;
        const status=hvStudentAttemptStatusText(last),score=`<span data-hv-attempt-score-for="${escapeHtml(String(last.id||''))}" class="${hvStudentAttemptGradeMeta(last).visible?'hv-attempt-score':'hv-attempt-hidden-score'}">${escapeHtml(hvStudentAttemptScoreText(last))}</span>`;
        return `<div class="hv-submission-history-card" data-hv-assignment-card data-hv-assignment-history-id="${escapeHtml(group.assignmentId)}"><div class="flex justify-between items-center gap-2"><span class="text-[10px] font-bold text-cyan-700">${escapeHtml(last.type||'Bài làm')}</span><span class="hv-attempt-status" data-hv-attempt-status-for="${escapeHtml(String(last.id||''))}">${escapeHtml(status)}</span></div><h5 class="font-bold text-xs">${escapeHtml(title)}</h5><p class="text-[10px] text-ink-400">${attempts.length} lượt đã nộp · Lần gần nhất: ${escapeHtml(last.time||last.createdAt||last.created_at||'')}</p><div class="text-[11px] font-extrabold text-emerald-700">${score}</div>${canReview?`<button type="button" class="hv-history-toggle" data-hv-history-toggle aria-expanded="false"><i class="fa-solid fa-clock-rotate-left"></i> Lịch sử / Xem lại bài · ${attempts.length} lượt</button><div class="hv-attempt-list" data-hv-history-panel hidden>${hvStudentAttemptRowsHTML(attempts)}</div>`:''}</div>`;
    }).join('');
}
function renderStudentAttemptHistory(){
    const host=document.getElementById('studentAttemptHistoryList');if(!host||!isStudentRole())return;
    hvStudentBindHistoryActions();const rows=hvStudentOwnSubmissions();
    if(!rows.length){host.innerHTML='<div class="glass-card rounded-2xl p-8 text-center text-sm text-ink-400">Em chưa có bài nộp nào. Khi hoàn thành bài tập, lịch sử các lượt làm sẽ hiển thị tại đây.</div>';return;}
    const assignments=(typeof assignmentsData!=='undefined'&&Array.isArray(assignmentsData))?assignmentsData:(window.assignmentsData||[]);
    host.innerHTML=hvStudentSubmissionGroups(rows).map(group=>{
        const attempts=group.attempts,assignment=assignments.find(a=>String(a.id)===String(group.assignmentId)),last=attempts[attempts.length-1],title=assignment&&assignment.title||last.topic||'Bài nộp';
        return `<article class="glass-card rounded-2xl p-4 space-y-3" data-hv-assignment-card data-hv-assignment-history-id="${escapeHtml(group.assignmentId)}"><div class="flex items-start justify-between gap-3"><div class="min-w-0"><h3 class="font-black text-sm">${escapeHtml(title)}</h3><p class="text-[11px] text-ink-500 mt-1">${attempts.length} lượt làm · ${escapeHtml(last.type||'Bài tập')}</p></div><span class="hv-attempt-status" data-hv-attempt-status-for="${escapeHtml(String(last.id||''))}">${escapeHtml(hvStudentAttemptStatusText(last))}</span></div><button type="button" class="hv-history-toggle" data-hv-history-toggle aria-expanded="true"><i class="fa-solid fa-clock-rotate-left"></i> Lịch sử / Xem lại bài · ${attempts.length} lượt</button><div class="hv-attempt-list" data-hv-history-panel>${hvStudentAttemptRowsHTML(attempts)}</div></article>`;
    }).join('');
    hvStudentSubmissionGroups(rows).forEach(group=>{if(group.assignmentId)hvStudentHydrateAttemptScores(group.assignmentId);});
}
window.renderStudentAttemptHistory=renderStudentAttemptHistory;

var hvStudentReviewFilter = 'all';
var hvStudentReviewCurrentAssignment = null;
var hvStudentReviewReturnTab = 'submit';
var hvStudentReviewLastState = null;
var hvStudentPracticeState = null;
function hvStudentExamReviewShell(){
    let root=document.getElementById('hvStudentExamReviewModal');
    if(root)return root;
    root=document.createElement('div');root.id='hvStudentExamReviewModal';root.className='hidden';
    root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-hidden','true');
    root.style.cssText='position:fixed;inset:0;background:#f3f6f9;display:flex;flex-direction:column;z-index:9600;overflow:hidden;color:#173448;';
    root.innerHTML=`
      <style>
        body.hv-student-review-open{overflow:hidden!important}
        #hvStudentExamReviewModal{font-family:inherit;}
        #hvStudentExamReviewModal[aria-hidden="true"]{display:none!important}
        #hvStudentExamReviewModal .hv-review-header{position:relative;z-index:2;flex:0 0 auto;display:flex;align-items:center;gap:14px;min-height:76px;padding:12px clamp(12px,3vw,30px);background:#fff;border-bottom:1px solid #dce5eb;box-shadow:0 2px 12px rgba(23,52,72,.06)}
        #hvStudentExamReviewModal .hv-review-back{display:inline-flex;align-items:center;gap:7px;flex:0 0 auto;border:1px solid #d7e2e8;background:#fff;color:#23475b;border-radius:11px;padding:10px 13px;font-weight:800;font-size:13px;cursor:pointer}
        #hvStudentExamReviewModal .hv-review-title{font-weight:900;font-size:clamp(15px,2vw,20px);line-height:1.25;min-width:0;overflow-wrap:anywhere}
        #hvStudentExamReviewModal .hv-review-overline{font-size:9px;letter-spacing:.14em;font-weight:900;color:#0b8195;margin-bottom:3px}
        #hvStudentExamReviewModal .hv-review-badges{display:flex;align-items:center;justify-content:flex-end;gap:7px;margin-left:auto;flex-wrap:wrap}
        #hvStudentExamReviewModal .hv-review-badge{display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;border-radius:999px;padding:7px 11px;font-size:11px;font-weight:900;border:1px solid #d8e4e9;background:#f7fafb;color:#456273}
        #hvStudentExamReviewModal .hv-review-score{font-size:16px;background:#e7f6f1;color:#08765f;border-color:#b8e5d7}
        #hvStudentExamReviewModal .hv-review-scroll{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:clamp(12px,2.5vw,28px)}
        #hvStudentExamReviewModal .hv-review-inner{width:min(1060px,100%);margin:0 auto}
        #hvStudentExamReviewModal .hv-review-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:12px}
        #hvStudentExamReviewModal .hv-review-summary-card{min-width:0;padding:14px;background:#fff;border:1px solid #dce6eb;border-radius:14px;box-shadow:0 2px 8px rgba(25,61,82,.035)}
        #hvStudentExamReviewModal .hv-review-summary-title{font-size:10px;font-weight:900;letter-spacing:.05em;text-transform:uppercase;color:#6c8491;margin-bottom:7px}
        #hvStudentExamReviewModal .hv-review-summary-score{font-size:clamp(22px,3vw,30px);font-weight:950;line-height:1.1;color:#08765f}
        #hvStudentExamReviewModal .hv-review-progress{display:flex;height:10px;overflow:hidden;border-radius:999px;background:#e6edf1;margin:9px 0 7px}
        #hvStudentExamReviewModal .hv-review-progress span{display:block;height:100%}
        #hvStudentExamReviewModal .hv-review-part-line{font-size:11px;font-weight:800;color:#3e5e6d;padding:3px 0}
        #hvStudentExamReviewModal .hv-review-practice-btn{display:inline-flex;align-items:center;gap:6px;margin-top:9px;padding:8px 10px;border:0;border-radius:9px;background:#0e7187;color:white;font-size:10px;font-weight:900;cursor:pointer}
        #hvStudentExamReviewModal .hv-review-practice-panel{padding:14px;margin:0 0 12px;border:1px solid #bfdae3;border-radius:14px;background:#eaf5f8}
        #hvStudentExamReviewModal .hv-review-practice-q{padding:12px;margin:8px 0;background:#fff;border:1px solid #dce8ed;border-radius:11px}
        #hvStudentExamReviewModal .hv-review-mcq-meta{display:flex;gap:6px;flex-wrap:wrap;padding:9px 11px;margin-top:10px;border-radius:9px;background:#f3f7f9;color:#375869;font-size:11px;font-weight:800;line-height:1.5}
        #hvStudentExamReviewModal .hv-review-state-label{display:block;margin:5px 0 0;font-size:9px;font-weight:900}
        #hvStudentExamReviewModal .hv-review-tf-table{width:100%;border-collapse:separate;border-spacing:0;margin-top:10px;overflow:hidden;border:1px solid #dce6eb;border-radius:11px;font-size:11px}
        #hvStudentExamReviewModal .hv-review-tf-table th{padding:9px;text-align:left;background:#edf4f7;color:#466474;font-size:10px;font-weight:900}
        #hvStudentExamReviewModal .hv-review-tf-table td{padding:10px 9px;border-top:1px solid #e6edf1;vertical-align:top;line-height:1.6}
        #hvStudentExamReviewModal .hv-review-tf-table td:nth-child(2),#hvStudentExamReviewModal .hv-review-tf-table td:nth-child(3){white-space:nowrap;text-align:center;font-weight:850}
        #hvStudentExamReviewModal .hv-review-tf-badge{display:inline-flex;padding:4px 7px;border-radius:7px;background:#f0f4f6;color:#506b79;font-size:10px;font-weight:900}
        #hvStudentExamReviewModal .hv-review-tf-badge.ok{background:#e5f7ee;color:#08765f}
        #hvStudentExamReviewModal .hv-review-tf-badge.bad{background:#fff0ed;color:#b42318}
        #hvStudentExamReviewModal .hv-review-short-compare{display:grid;grid-template-columns:auto 1fr;gap:8px;align-items:center;margin-top:10px}
        #hvStudentExamReviewModal .hv-review-short-cells{display:flex;gap:5px;align-items:center}
        #hvStudentExamReviewModal .hv-review-short-cell.ok{border-color:#93d5b3;background:#e7f7ee;color:#08734f}
        #hvStudentExamReviewModal .hv-review-short-cell.bad{border-color:#efaaa2;background:#fff0ed;color:#b42318}
        #hvStudentExamReviewModal .hv-review-short-cell.muted{background:#f5f8fa;color:#6e8490}
        #hvStudentExamReviewModal .hv-review-tabs{position:sticky;top:0;z-index:1;display:flex;gap:7px;overflow-x:auto;padding:9px 0 12px;background:#f3f6f9;scrollbar-width:thin}
        #hvStudentExamReviewModal .hv-review-tab{flex:0 0 auto;border:1px solid #d5e0e6;background:#fff;color:#526c7b;border-radius:999px;padding:8px 13px;font-size:11px;font-weight:800;cursor:pointer}
        #hvStudentExamReviewModal .hv-review-tab[aria-pressed="true"]{background:#0e7187;border-color:#0e7187;color:#fff}
        #hvStudentExamReviewModal .hv-review-card{background:#fff;border:1px solid #dbe5ea;border-radius:16px;padding:clamp(13px,2vw,20px);margin:0 0 13px;box-shadow:0 2px 10px rgba(25,61,82,.035)}
        #hvStudentExamReviewModal .hv-review-card[hidden]{display:none!important}
        #hvStudentExamReviewModal .hv-review-card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:12px}
        #hvStudentExamReviewModal .hv-review-qtitle{font-size:14px;font-weight:900;color:#183c51;line-height:1.65;min-width:0}
        #hvStudentExamReviewModal .hv-review-result{font-size:10px;font-weight:900;border-radius:999px;padding:5px 9px;white-space:nowrap;background:#edf2f5;color:#587282}
        #hvStudentExamReviewModal .hv-review-result.ok{background:#e3f6ee;color:#08765f}
        #hvStudentExamReviewModal .hv-review-result.bad{background:#ffebe8;color:#b42318}
        #hvStudentExamReviewModal .hv-review-block{padding:12px 13px;border-radius:12px;background:#f7fafb;margin-top:10px;font-size:12px;line-height:1.7;color:#28495a}
        #hvStudentExamReviewModal .hv-review-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:11px}
        #hvStudentExamReviewModal .hv-review-option{display:flex;align-items:flex-start;gap:9px;border:1px solid #dbe4e9;border-radius:10px;padding:9px 10px;background:#fff;font-size:12px;min-width:0}
        #hvStudentExamReviewModal .hv-review-option.correct{background:#e8f7ef;border-color:#9bd8b8;color:#096847}
        #hvStudentExamReviewModal .hv-review-option.wrong{background:#fff0ee;border-color:#f0aaa2;color:#a72b22}
        #hvStudentExamReviewModal .hv-review-letter{display:inline-flex;align-items:center;justify-content:center;flex:0 0 25px;height:25px;border-radius:6px;border:1px solid currentColor;font-weight:900}
        #hvStudentExamReviewModal .hv-review-lines{display:grid;gap:7px;margin-top:10px}
        #hvStudentExamReviewModal .hv-review-line{display:flex;gap:10px;align-items:flex-start;padding:10px 11px;border-radius:10px;background:#f7fafb;border:1px solid #e3ebef;font-size:12px;line-height:1.65}
        #hvStudentExamReviewModal .hv-review-line.ok{border-color:#b9e6d0;background:#effaf4}
        #hvStudentExamReviewModal .hv-review-line.bad{border-color:#f3c4bf;background:#fff4f2}
        #hvStudentExamReviewModal .hv-review-short-grid{display:flex;align-items:center;justify-content:flex-start;gap:6px;margin-top:10px}
        #hvStudentExamReviewModal .hv-review-short-cell{width:43px;height:45px;display:flex;align-items:center;justify-content:center;background:#fff;border:1.5px solid #b9cbd5;border-radius:7px;font-size:18px;font-weight:900;color:#173e55}
        #hvStudentExamReviewModal .hv-review-muted{font-size:11px;color:#6b8190}
        #hvStudentExamReviewModal .hv-review-rich img{display:block;max-width:100%;height:auto;max-height:440px;object-fit:contain;margin:9px auto;border-radius:9px}
        #hvStudentExamReviewModal .hv-review-rich .katex-display{overflow-x:auto;overflow-y:hidden;padding:4px 0}
        #hvStudentExamReviewModal .hv-review-actions{display:flex;justify-content:flex-end;gap:8px;padding:14px 0 26px}
        @media(max-width:760px){#hvStudentExamReviewModal .hv-review-header{gap:8px;min-height:68px;padding:9px 10px;flex-wrap:wrap}#hvStudentExamReviewModal .hv-review-back{padding:8px 10px;font-size:11px}#hvStudentExamReviewModal .hv-review-title-wrap{flex:1 1 calc(100% - 130px);order:2}#hvStudentExamReviewModal .hv-review-badges{order:3;width:100%;margin-left:0;justify-content:flex-start}#hvStudentExamReviewModal .hv-review-score{font-size:14px}#hvStudentExamReviewModal .hv-review-scroll{padding:10px}#hvStudentExamReviewModal .hv-review-summary{grid-template-columns:1fr}#hvStudentExamReviewModal .hv-review-options{grid-template-columns:repeat(2,minmax(0,1fr)}}
        @media(max-width:430px){#hvStudentExamReviewModal .hv-review-options{grid-template-columns:1fr}#hvStudentExamReviewModal .hv-review-tf-table th,#hvStudentExamReviewModal .hv-review-tf-table td{padding:7px 5px;font-size:10px}}
      </style>
      <header class="hv-review-header">
        <button type="button" class="hv-review-back" data-review-back><span aria-hidden="true">←</span> Quay lại</button>
        <div class="hv-review-title-wrap" style="min-width:0;flex:1 1 auto">
          <div class="hv-review-overline">PHYSICS HUB · KẾT QUẢ THI</div>
          <h1 id="hvStudentExamReviewTitle" class="hv-review-title">Kết quả / Xem lại bài</h1>
        </div>
        <div class="hv-review-badges"><span id="hvStudentExamReviewScore" class="hv-review-badge hv-review-score">Ẩn điểm</span><span id="hvStudentExamReviewStatus" class="hv-review-badge">Đã nộp</span></div>
      </header>
      <main id="hvStudentExamReviewBody" class="hv-review-scroll"><div class="hv-review-inner"><p>Đang tải…</p></div></main>`;
    root.addEventListener('click',function(e){
      const back=e.target&&e.target.closest?e.target.closest('[data-review-back]'):null;
      if(back){window.hvStudentCloseExamReview();return;}
      const tab=e.target&&e.target.closest?e.target.closest('[data-review-filter]'):null;
      if(tab){window.hvStudentReviewSetFilter(tab.getAttribute('data-review-filter'));return;}
      const practice=e.target&&e.target.closest?e.target.closest('[data-hv-wrong-practice]'):null;
      if(practice&&typeof window.hvStudentStartWrongPractice==='function'){window.hvStudentStartWrongPractice(practice.getAttribute('data-hv-wrong-practice'));return;}
      const practiceSubmit=e.target&&e.target.closest?e.target.closest('[data-hv-practice-submit]'):null;
      if(practiceSubmit&&typeof window.hvStudentCheckWrongPractice==='function'){window.hvStudentCheckWrongPractice();return;}
      const practiceClose=e.target&&e.target.closest?e.target.closest('[data-hv-practice-close]'):null;
      if(practiceClose){const panel=root.querySelector('#hvStudentWrongPractice');if(panel)panel.remove();return;}
    });
    document.body.appendChild(root);return root;
}
function hvStudentCloseExamReview(){
    const root=document.getElementById('hvStudentExamReviewModal');
    if(root){root.classList.add('hidden');root.setAttribute('aria-hidden','true');}
    document.body.classList.remove('hv-student-review-open');
    if(typeof window.switchTab==='function')window.switchTab(hvStudentReviewReturnTab||'submit');
}
function hvStudentReviewEscape(value){return escapeHtml(String(value==null?'':value));}
function hvStudentReviewRich(value,assignment){return hvStudentRichHTML(String(value==null?'':value),assignment);}
function hvStudentReviewHas(obj,key){return !!obj&&Object.prototype.hasOwnProperty.call(obj,key)&&obj[key]!==undefined&&obj[key]!==null;}
function hvStudentReviewAnswerLabel(value){
    if(value===true)return 'Đúng';if(value===false)return 'Sai';
    if(value===null||value===undefined||value==='')return 'Không chọn';
    if(typeof value==='number'&&Number.isInteger(value))return String.fromCharCode(65+value);
    if(Array.isArray(value))return value.map(hvStudentReviewAnswerLabel).join(', ');
    const raw=String(value).trim();
    if(/^\d+$/.test(raw))return String.fromCharCode(65+Number(raw));
    return raw;
}
function hvStudentReviewLetters(value){
    if(typeof value==='number'&&Number.isInteger(value)&&value>=0&&value<8)return [String.fromCharCode(65+value)];
    if(Array.isArray(value))return Array.from(new Set(value.map(x=>typeof x==='number'||/^\d+$/.test(String(x))?String.fromCharCode(65+Number(x)):String(x).trim().toUpperCase()).filter(x=>/^[A-H]$/.test(x))));
    const raw=String(value==null?'':value).trim();
    if(/^\d+$/.test(raw)){const n=Number(raw);return n>=0&&n<8?[String.fromCharCode(65+n)]:[];}
    const matches=raw.toUpperCase().match(/[A-H]/g);
    return matches&&matches.length?Array.from(new Set(matches)):[];
}
function hvStudentReviewQuestionSource(assignment,kind,index){
    const a=assignment||{};
    if(kind==='mcq')return (a.mcqs||[])[Number(index)]||{};
    if(kind==='short')return (a.shortAnswers||[])[Number(index)]||{};
    if(kind==='tf_group')return null;
    return {};
}
function hvStudentReviewOptionText(option){return typeof option==='string'?option:String(option&&(option.content||option.text||option.value)||'');}
function hvStudentReviewNormalizeOptions(options,storedOrder){
    const source=Array.isArray(options)?options:[];let candidates=source.slice();
    if(Array.isArray(storedOrder)&&storedOrder.length){const seenIndex=new Set();const ordered=[];storedOrder.forEach(value=>{const index=Number(value);if(Number.isInteger(index)&&index>=0&&index<source.length&&!seenIndex.has(index)){seenIndex.add(index);ordered.push(source[index]);}});if(ordered.length)candidates=ordered;}
    const seenText=new Set(),unique=[];candidates.forEach(option=>{const text=hvStudentReviewOptionText(option),key=text.replace(/\s+/g,' ').trim().normalize('NFC').toLocaleLowerCase('vi');if(!key||seenText.has(key))return;seenText.add(key);unique.push(option);});
    // This review layout is the four-option A–D paper form. Ignore duplicated
    // legacy/hidden-form radio inputs instead of expanding the list to E–H.
    return unique.slice(0,4);
}
window.hvStudentReviewNormalizeOptions=hvStudentReviewNormalizeOptions;
function hvStudentReviewTFLabel(value){if(value===true||/^(true|1|đúng|dung)$/i.test(String(value==null?'':value).trim()))return 'Đúng';if(value===false||/^(false|0|sai)$/i.test(String(value==null?'':value).trim()))return 'Sai';return String(value==null?'':value);}
function hvStudentReviewKind(q){const type=String(q&&q.type||'').toLowerCase();if(type==='mcq'||type==='single_choice'||type==='multiple_choice')return 'mcq';if(type==='tf_group'||type==='true_false'||type==='tf')return 'tf_group';if(type==='short'||type==='short_answer')return 'short';return 'essay';}
function hvStudentReviewQuestionWrong(q,data){if(!data||data.answers_visible!==true)return false;if(Array.isArray(q&&q.statements))return q.statements.some(st=>st&&st.correct===false);return q&&q.correct===false;}
function hvStudentReviewRawMaxPoints(assignment){
    const a=assignment||{};
    if(Array.isArray(a.questions)&&a.questions.length)return a.questions.reduce((sum,q)=>sum+Math.max(0,Number(q&&q.points)||1),0);
    const mcq=(a.mcqs||[]).reduce((sum,q)=>sum+Math.max(0,Number(q&&q.points)||1),0);
    const short=(a.shortAnswers||a.short_answers||[]).reduce((sum,q)=>sum+Math.max(0,Number(q&&q.points)||1),0);
    const groups=new Map();(a.tfs||[]).forEach((q,index)=>{const key=q&&q.parserCardKey?'card:'+q.parserCardKey:q&&Number.isInteger(q.parserSeq)?'seq:'+q.parserSeq:q&&q.parentText?'parent:'+q.parentText:'chunk:'+Math.floor(index/4);groups.set(key,Math.max(groups.get(key)||0,Number(q&&q.points)||1));});
    const tf=Array.from(groups.values()).reduce((sum,n)=>sum+n,0),essays=(a.essayQuestions||a.essay_questions||[]).reduce((sum,q)=>sum+Math.max(0,Number(q&&q.points)||1),0);
    return mcq+tf+short+essays;
}
function hvStudentReviewScoreFactor(assignment){const total=hvStudentReviewRawMaxPoints(assignment);return total>0&&Math.abs(total-10)>=.005?10/total:1;}
function hvStudentReviewScaledPoint(value,assignment){return (Number(value)||0)*hvStudentReviewScoreFactor(assignment);}
function hvStudentReviewCard(q,index,assignment,data,submission){
    const kind=hvStudentReviewKind(q),canReveal=data&&data.answers_visible===true,canScore=data&&data.score_visible===true;
    let correct=canReveal&&typeof q.correct==='boolean'?q.correct:null;
    if(kind==='tf_group'&&canReveal&&Array.isArray(q.statements)&&q.statements.length){correct=q.statements.every(st=>st&&st.correct===true);}
    if(kind==='mcq'&&correct===null&&canReveal&&hvStudentReviewHas(q,'expectedAnswer')){const chosen=hvStudentReviewLetters(q.studentAnswer).slice().sort(),expected=hvStudentReviewLetters(q.expectedAnswer).slice().sort();correct=chosen.length===expected.length&&chosen.every((v,i)=>v===expected[i]);}
    const wrong=canReveal&&(correct===false||(kind==='tf_group'&&Array.isArray(q.statements)&&q.statements.some(st=>st.correct===false)));
    const resultBadge=!canReveal?'<span class="hv-review-result">Chưa mở đáp án</span>':(correct===true?'<span class="hv-review-result ok">Đúng</span>':correct===false?'<span class="hv-review-result bad">Chưa đúng</span>':'<span class="hv-review-result">Đã nộp</span>');
    const points=canScore&&hvStudentReviewHas(q,'earned')&&hvStudentReviewHas(q,'maxScore')?`<div class="hv-review-muted" style="margin-top:8px">Điểm câu: ${hvStudentReviewScaledPoint(q.earned,assignment).toFixed(2)} / ${hvStudentReviewScaledPoint(q.maxScore,assignment).toFixed(2)}</div>`:'';
    let content='';
    if(kind==='mcq'){
        const source=hvStudentReviewQuestionSource(assignment,'mcq',q.index)||{};
        const stem=source.text||source.stem||q.questionText||('Câu '+(index+1));
        const storedOrder=submission&&submission.mcqAnswers&&submission.mcqAnswers.__optionOrder&&submission.mcqAnswers.__optionOrder[q.index];
        const options=hvStudentReviewNormalizeOptions(source.options,storedOrder);
        const selected=hvStudentReviewLetters(q.studentAnswer);
        const expected=canReveal&&hvStudentReviewHas(q,'expectedAnswer')?hvStudentReviewLetters(q.expectedAnswer):[];
        const optionHtml=options.map((option,j)=>{
            const letter=String.fromCharCode(65+j),isSelected=selected.includes(letter),isCorrect=canReveal&&(expected.includes(letter)||(correct===true&&isSelected)),isWrong=canReveal&&isSelected&&(expected.length>0?!expected.includes(letter):correct===false);
            const cls=isCorrect?'correct':(isWrong?'wrong':'');
            const label=isCorrect?'<span class="hv-review-state-label">✓ Đáp án đúng</span>':(isWrong?'<span class="hv-review-state-label">✗ Em chọn</span>':(isSelected?'<span class="hv-review-state-label">Em đã chọn</span>':''));
            return `<div class="hv-review-option ${cls}"><span class="hv-review-letter">${letter}</span><div class="hv-review-rich" style="min-width:0;flex:1">${hvStudentReviewRich(hvStudentReviewOptionText(option),assignment)}${label}</div></div>`;
        }).join('');
        const selectedLabel=selected.length?selected.join(', '):'Bỏ trống';
        const expectedLabel=canReveal?(expected.length?expected.join(', '):(correct===false?'Ẩn theo cài đặt':'Chưa có đáp án')):'Chưa mở';
        const scoreLabel=canScore&&hvStudentReviewHas(q,'earned')&&hvStudentReviewHas(q,'maxScore')?`Điểm: ${hvStudentReviewScaledPoint(q.earned,assignment).toFixed(2)} / ${hvStudentReviewScaledPoint(q.maxScore,assignment).toFixed(2)}`:'';
        const meta=[`Em chọn: ${selectedLabel}`,`Đáp án đúng: ${expectedLabel}`,scoreLabel].filter(Boolean).join('　|　');
        content=`<div class="hv-review-rich">${hvStudentReviewRich(stem,assignment)}</div>${options.length?`<div class="hv-review-options">${optionHtml}</div>`:'<p class="hv-review-muted">Không có dữ liệu phương án an toàn trong bản đề đang tải.</p>'}<div class="hv-review-mcq-meta">${hvStudentReviewEscape(meta)}</div>`;
    } else if(kind==='tf_group'){
        const statements=Array.isArray(q.statements)?q.statements:[];
        const firstIndex=statements.length?statements[0].index:null,sourceTF=firstIndex!=null?(assignment.tfs||[])[Number(firstIndex)]||{}:{};
        const context=sourceTF.sharedContext||sourceTF.shared_context||'';
        const stem=q.questionText||sourceTF.parentText||sourceTF.parent_text||'Nhóm câu Đúng/Sai';
        let correctCount=0,answered=0;
        const rows=statements.map((st,si)=>{
            const label=String(st.label||String.fromCharCode(97+si)).replace(/[.)]$/,'');
            const student=st.studentAnswer===true?'Đúng':st.studentAnswer===false?'Sai':'Không chọn';
            const hasExpected=canReveal&&hvStudentReviewHas(st,'expectedAnswer');
            const expected=hasExpected?hvStudentReviewTFLabel(st.expectedAnswer):'';
            const status=canReveal&&typeof st.correct==='boolean'?st.correct:(hasExpected?student===expected:null);
            if(st.studentAnswer===true||st.studentAnswer===false)answered++;
            if(status===true)correctCount++;
            const studentClass=status===true?'ok':status===false?'bad':'';
            return `<tr><td><b style="color:#0b8195">${hvStudentReviewEscape(label)})</b> <span class="hv-review-rich">${hvStudentReviewRich(st.text||'',assignment)}</span></td><td><span class="hv-review-tf-badge ${studentClass}">${hvStudentReviewEscape(student)}</span></td><td>${canReveal?`<span class="hv-review-tf-badge ${status===true?'ok':status===false?'bad':''}">${hvStudentReviewEscape(expected||'—')}</span>`:'<span class="hv-review-muted">Ẩn</span>'}</td></tr>`;
        }).join('');
        const total=statements.length,award=[0,10,25,50,100][Math.max(0,Math.min(4,correctCount))];
        const statusLine=canReveal?`<span class="hv-review-result ${correctCount===total?'ok':correctCount?'':'bad'}">Đúng ${correctCount}/${total} ý · Nhận ${award}% điểm</span>`:'<span class="hv-review-result">Đáp án từng ý chưa mở</span>';
        content=`${context?`<div class="hv-review-block hv-review-rich">${hvStudentReviewRich(context,assignment)}</div>`:''}<div class="hv-review-rich">${hvStudentReviewRich(stem,assignment)}</div><table class="hv-review-tf-table"><thead><tr><th>Nội dung ý</th><th>Em chọn</th><th>Đáp án</th></tr></thead><tbody>${rows}</tbody></table><div class="hv-review-mcq-meta" style="justify-content:space-between"><span>${statusLine}</span><span>${answered}/${total} ý đã trả lời</span></div>`;
    } else if(kind==='short'){
        const source=hvStudentReviewQuestionSource(assignment,'short',q.index)||{};
        const stem=source.text||source.stem||q.questionText||('Câu '+(index+1));
        const raw=String(q.studentAnswer==null?'':q.studentAnswer).trim().replace(/\./g,',');
        const studentCells=(typeof window.hvShortGridCellLayout==='function'?window.hvShortGridCellLayout(raw):raw.padEnd(4,' ').slice(0,4).split(''));
        const expectedRaw=canReveal&&hvStudentReviewHas(q,'expectedAnswer')?String(q.expectedAnswer).split('|')[0].trim().replace(/\./g,','):'';
        const expectedCells=expectedRaw?(typeof window.hvShortGridCellLayout==='function'?window.hvShortGridCellLayout(expectedRaw):expectedRaw.padEnd(4,' ').slice(0,4).split('')):[];
        const studentGrid=studentCells.map((ch,i)=>{const match=expectedCells.length&&ch===expectedCells[i]?'ok':(expectedCells.length?'bad':'muted');return `<span class="hv-review-short-cell ${match}">${hvStudentReviewRich(ch===' '?'':ch,assignment)}</span>`;}).join('');
        const answerGrid=expectedCells.length?expectedCells.map(ch=>`<span class="hv-review-short-cell ok">${hvStudentReviewRich(ch===' '?'':ch,assignment)}</span>`).join(''):'<span class="hv-review-muted">Đáp án đang ẩn</span>';
        content=`<div class="hv-review-rich">${hvStudentReviewRich(stem,assignment)}</div><div class="hv-review-short-compare"><b class="hv-review-muted">Em nhập</b><div class="hv-review-short-cells">${studentGrid}</div>${expectedCells.length?`<b class="hv-review-muted">Đáp án</b><div class="hv-review-short-cells">${answerGrid}</div>`:''}</div>`;
    } else {
        const essay=q&&q.studentAnswer!=null?String(q.studentAnswer):'';
        const essayContext=q.sharedContext||q.shared_context||q.context||'';
        const isFirstEssay=Number(q.index)===0;
        const teacherScore=canScore&&isFirstEssay&&q.teacherScore!=null?`<div class="hv-review-block" style="background:#e9f8ef;color:#08765f"><b>Điểm phần tự luận:</b> ${Number(q.teacherScore).toFixed(2)}/10</div>`:'';
        const feedback=canScore&&isFirstEssay&&q.teacherComment?`<div class="hv-review-block"><b>Lời phê của giáo viên:</b><div class="hv-review-rich">${hvStudentReviewRich(q.teacherComment,assignment)}</div></div>`:'';
        content=`${essayContext?`<div class="hv-review-block hv-review-rich">${hvStudentReviewRich(essayContext,assignment)}</div>`:''}<div class="hv-review-rich">${hvStudentReviewRich(q.questionText||'Câu tự luận',assignment)}</div><div class="hv-review-block"><b>Bài làm của em:</b><div class="hv-review-rich" style="margin-top:7px;white-space:pre-wrap">${hvStudentReviewRich(essay||'Chưa có nội dung bài làm.',assignment)}</div></div>${teacherScore}${feedback}`;
    }
    const typeLabel=kind==='mcq'?'Phần I · Trắc nghiệm':kind==='tf_group'?'Phần II · Đúng/Sai':kind==='short'?'Phần III · Trả lời ngắn':'Phần IV · Tự luận';
    return `<article class="hv-review-card" data-review-card data-review-kind="${hvStudentReviewEscape(kind)}" data-review-wrong="${wrong?'true':correct===null?'unknown':'false'}"><div class="hv-review-card-head"><div style="min-width:0;flex:1"><div class="hv-review-muted" style="font-weight:900;color:#0b8195;margin-bottom:4px">${typeLabel}</div><div class="hv-review-qtitle">Câu ${index+1}</div></div>${kind==='essay'?'<span class="hv-review-result">Tự luận</span>':resultBadge}</div>${content}${points}</article>`;
}

function hvStudentReviewSetFilter(filter){
    hvStudentReviewFilter=String(filter||'all');
    const root=document.getElementById('hvStudentExamReviewModal');if(!root)return;
    root.querySelectorAll('[data-review-filter]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.getAttribute('data-review-filter')===hvStudentReviewFilter)));
    const cards=Array.from(root.querySelectorAll('[data-review-card]'));
    let shown=0;
    cards.forEach(card=>{
        const kind=card.getAttribute('data-review-kind'),wrong=card.getAttribute('data-review-wrong');
        const match=hvStudentReviewFilter==='all'||(hvStudentReviewFilter==='wrong'?wrong==='true':kind===hvStudentReviewFilter);
        card.hidden=!match;if(match)shown++;
    });
    const empty=root.querySelector('#hvStudentReviewFilterEmpty');
    if(empty){empty.hidden=shown>0;empty.textContent=hvStudentReviewFilter==='wrong'?'Chưa có dữ liệu câu làm sai được công bố theo chính sách điểm hiện tại.':'Không có câu thuộc bộ lọc này.';}
}
function hvStudentReviewSummaryData(data,items){
    const result={correct:0,wrong:0,blank:0,total:0,parts:{mcq:{correct:0,total:0},tf:{correct:0,total:0},short:{correct:0,total:0}},wrongQuestions:[]};
    (items||[]).forEach(q=>{
        const kind=hvStudentReviewKind(q);
        if(kind==='tf_group'&&Array.isArray(q.statements)){
            q.statements.forEach(st=>{result.total++;result.parts.tf.total++;const answered=st.studentAnswer===true||st.studentAnswer===false;if(!answered)result.blank++;if(data.answers_visible===true&&typeof st.correct==='boolean'){if(st.correct){result.correct++;result.parts.tf.correct++;}else result.wrong++;}});
        }else if(kind==='mcq'||kind==='short'){
            result.total++;const part=kind==='mcq'?result.parts.mcq:result.parts.short;part.total++;
            const answer=q.studentAnswer;const answered=Array.isArray(answer)?answer.length>0:(answer!==null&&answer!==undefined&&String(answer).trim()!=='');if(!answered)result.blank++;
            if(data.answers_visible===true&&typeof q.correct==='boolean'){if(q.correct){result.correct++;part.correct++;}else result.wrong++;}
        }
        if(hvStudentReviewQuestionWrong(q,data))result.wrongQuestions.push(q);
    });
    return result;
}
function hvStudentReviewGradeLabel(score){const n=Number(score);if(n>=9)return 'Xuất sắc';if(n>=8)return 'Giỏi';if(n>=6.5)return 'Khá';if(n>=5)return 'Trung bình';if(n>=3.5)return 'Cần cố gắng';return 'Cần ôn tập';}
function hvStudentPracticeNormalize(value){return String(value==null?'':value).trim().replace(/\s+/g,'').replace(/\./g,',').replace(/^-0(?:,0+)?$/,'0');}
function hvStudentStartWrongPractice(submissionId){
    const state=hvStudentReviewLastState;if(!state||String(state.local&&state.local.id)!==String(submissionId)||state.data.answers_visible!==true){showToast('Đáp án các câu sai chưa được mở.','info');return false;}
    const wrongs=(state.items||[]).filter(q=>hvStudentReviewQuestionWrong(q,state.data));if(!wrongs.length){showToast('Không có câu sai được công bố để ôn tập.','info');return false;}
    const panel=document.createElement('section');panel.id='hvStudentWrongPractice';panel.className='hv-review-practice-panel';
    const models=[];
    const cards=wrongs.map((q,index)=>{
        const kind=hvStudentReviewKind(q),assignment=state.assignment||{};
        if(kind==='mcq'){
            const source=hvStudentReviewQuestionSource(assignment,'mcq',q.index)||{},options=hvStudentReviewNormalizeOptions(source.options,state.reviewSubmission&&state.reviewSubmission.mcqAnswers&&state.reviewSubmission.mcqAnswers.__optionOrder&&state.reviewSubmission.mcqAnswers.__optionOrder[q.index]);
            const expected=hvStudentReviewLetters(q.expectedAnswer),modelIndex=models.length;models.push({kind:'mcq',expected:expected});
            return `<article class="hv-review-practice-q"><b>Câu ${index+1} · Trắc nghiệm</b><div class="hv-review-rich">${hvStudentReviewRich(source.text||source.stem||q.questionText||'',assignment)}</div><div class="hv-review-options">${options.map((option,j)=>`<label class="hv-review-option"><input type="checkbox" name="hv-practice-${modelIndex}" value="${String.fromCharCode(65+j)}"><span><b>${String.fromCharCode(65+j)}.</b> ${hvStudentReviewRich(hvStudentReviewOptionText(option),assignment)}</span></label>`).join('')}</div><p class="hv-review-muted" data-practice-feedback="${modelIndex}">Chọn đáp án rồi bấm kiểm tra.</p></article>`;
        }
        if(kind==='tf_group'){
            const wrongStatements=(q.statements||[]).filter(st=>st.correct===false);const rows=wrongStatements.map((st,si)=>{const modelIndex=models.length;models.push({kind:'tf',expected:hvStudentReviewTFLabel(st.expectedAnswer)});return `<div class="hv-review-line"><b>${hvStudentReviewEscape(st.label||String.fromCharCode(97+si))})</b><div class="hv-review-rich">${hvStudentReviewRich(st.text||'',assignment)}</div><div style="margin-left:auto;white-space:nowrap"><label><input type="radio" name="hv-practice-tf-${modelIndex}" value="Đúng"> Đúng</label> <label><input type="radio" name="hv-practice-tf-${modelIndex}" value="Sai"> Sai</label></div></div>`;}).join('');
            return `<article class="hv-review-practice-q"><b>Câu ${index+1} · Đúng/Sai</b><div class="hv-review-rich">${hvStudentReviewRich(q.questionText||'',assignment)}</div>${rows}</article>`;
        }
        if(kind==='short'){
            const source=hvStudentReviewQuestionSource(assignment,'short',q.index)||{},modelIndex=models.length;models.push({kind:'short',expected:String(q.expectedAnswer||'').split('|').map(hvStudentPracticeNormalize)});
            return `<article class="hv-review-practice-q"><b>Câu ${index+1} · Trả lời ngắn</b><div class="hv-review-rich">${hvStudentReviewRich(source.text||source.stem||q.questionText||'',assignment)}</div><input type="text" inputmode="decimal" class="input-editorial w-full px-3 py-2 rounded-lg mt-2" data-practice-short="${modelIndex}" placeholder="Nhập đáp án của em"><p class="hv-review-muted" data-practice-feedback="${index}">Nhập đáp án rồi bấm kiểm tra.</p></article>`;
        }
        return '';
    }).join('');
    panel.innerHTML=`<div class="flex items-center justify-between gap-3 flex-wrap"><div><b style="font-size:13px;color:#16475a">Luyện tập cá nhân · ${wrongs.length} nhóm câu sai</b><p class="hv-review-muted">Bài luyện tập riêng trên thiết bị, không thay đổi điểm chính thức.</p></div><button type="button" class="hv-review-tab" data-hv-practice-close>Đóng</button></div>${cards}<div class="flex justify-end"><button type="button" class="hv-review-practice-btn" data-hv-practice-submit><i class="fa-solid fa-check-double"></i> Kiểm tra bài luyện tập</button></div><p id="hvStudentPracticeResult" class="hv-review-muted" aria-live="polite"></p>`;
    const inner=document.querySelector('#hvStudentExamReviewBody .hv-review-inner');if(!inner)return false;const tabs=inner.querySelector('.hv-review-tabs');if(tabs)inner.insertBefore(panel,tabs);else inner.prepend(panel);
    hvStudentPracticeState={models:models,panel:panel};
    if(typeof window.hvStudentRenderRichMedia==='function')window.hvStudentRenderRichMedia(panel,state.assignment||{});
    panel.scrollIntoView({behavior:'smooth',block:'start'});return true;
}
function hvStudentCheckWrongPractice(){
    const state=hvStudentPracticeState;if(!state||!state.panel)return false;let correct=0,checked=0;
    state.models.forEach((model,index)=>{
        let ok=false,hasAnswer=false;
        if(model.kind==='mcq'){
            const selected=Array.from(state.panel.querySelectorAll(`input[name="hv-practice-${index}"]:checked`)).map(n=>n.value).sort(),expected=(model.expected||[]).slice().sort();hasAnswer=selected.length>0;ok=hasAnswer&&selected.length===expected.length&&selected.every((v,i)=>v===expected[i]);
        }else if(model.kind==='tf'){
            const selected=state.panel.querySelector(`input[name="hv-practice-tf-${index}"]:checked`);hasAnswer=!!selected;ok=!!selected&&selected.value===model.expected;
        }else if(model.kind==='short'){
            const field=state.panel.querySelector(`[data-practice-short="${index}"]`),value=hvStudentPracticeNormalize(field&&field.value),accepted=model.expected||[];hasAnswer=!!value;ok=hasAnswer&&accepted.includes(value);
        }
        if(hasAnswer)checked++;if(ok)correct++;
    });
    const total=state.models.length,output=state.panel.querySelector('#hvStudentPracticeResult');if(output)output.textContent=`Kết quả luyện tập: ${correct}/${total} đúng · ${total-checked} ý chưa trả lời. Đây không phải điểm chính thức.`;
    return true;
}
window.hvStudentStartWrongPractice=hvStudentStartWrongPractice;window.hvStudentCheckWrongPractice=hvStudentCheckWrongPractice;

function hvStudentRenderExamResult(data,local,assignment){
    const root=document.getElementById('hvStudentExamReviewModal');
    const body=root&&root.querySelector('#hvStudentExamReviewBody');if(!root||!body)return false;
    const scoreNode=root.querySelector('#hvStudentExamReviewScore'),statusNode=root.querySelector('#hvStudentExamReviewStatus'),titleNode=root.querySelector('#hvStudentExamReviewTitle');
    const scoreVisible=data.score_visible===true&&data.score!=null;
    const cfg=assignment&&(assignment.examConfig||assignment.exam_config)||{};
    const recordedOrder=local&&local.mcqAnswers&&local.mcqAnswers.__optionOrder;
    const orderDiffers=recordedOrder&&Object.keys(recordedOrder).some(key=>Array.isArray(recordedOrder[key])&&recordedOrder[key].some((v,i)=>Number(v)!==i));
    const shuffled=!!(cfg.shuffle_questions||cfg.shuffleQuestions||cfg.shuffle_options||cfg.shuffleOptions||orderDiffers);
    if(titleNode)titleNode.textContent='Kết quả: '+String(assignment&&assignment.title||local&&local.topic||'Bài thi');
    if(scoreNode)scoreNode.textContent=scoreVisible?Number(data.score).toFixed(2)+'/10':'Ẩn điểm';
    if(statusNode)statusNode.textContent=shuffled?'Đề đảo':(data.status==='GRADED'?'Đã chấm':data.status==='PENDING_ESSAY'?'Chờ chấm tự luận':'Đã nộp');
    const displaySubmissionId=String(data.display_submission_id||local&&local.id||'');
    const savedSubmissions=(typeof submissionsData!=='undefined'&&Array.isArray(submissionsData))?submissionsData:(window.submissionsData||[]);
    const reviewSubmission=savedSubmissions.find(sub=>String(sub.id)===displaySubmissionId)||local;
    const items=Array.isArray(data.question_results)?data.question_results:[];
    const essays=Array.isArray(data.essay_responses)?data.essay_responses:[];
    const reviewRows=items.concat(essays.map(q=>Object.assign({type:'essay'},q)));
    const recordedQuestionOrder=reviewSubmission&&reviewSubmission.mcqAnswers&&reviewSubmission.mcqAnswers.__questionOrder;
    if(Array.isArray(recordedQuestionOrder)&&recordedQuestionOrder.length){
        const keyOf=q=>{const kind=String(q.type||q.kind||'').toLowerCase();return (kind==='tfgroup'?'tf_group':kind)+':'+String(q.index==null?0:q.index);};
        const orderMap=new Map(recordedQuestionOrder.map((r,i)=>[((String(r.kind).toLowerCase()==='tfgroup'?'tf_group':String(r.kind).toLowerCase())+':'+String(r.index==null?0:r.index)),i]));
        reviewRows.sort((a,b)=>{const ai=orderMap.has(keyOf(a))?orderMap.get(keyOf(a)):Number.MAX_SAFE_INTEGER;const bi=orderMap.has(keyOf(b))?orderMap.get(keyOf(b)):Number.MAX_SAFE_INTEGER;return ai-bi;});
    }
    const cards=reviewRows.map((q,i)=>hvStudentReviewCard(q,i,assignment,data,reviewSubmission));
    const summary=hvStudentReviewSummaryData(data,items),answersVisible=data.answers_visible===true;
    const ratioText=answersVisible?`Đúng ${summary.correct} · Sai ${summary.wrong} · Bỏ trống ${summary.blank}`:`Tỷ lệ đúng/sai đang ẩn theo cấu hình đề`;
    const ratioTotal=Math.max(1,summary.total),correctPct=answersVisible?summary.correct/ratioTotal*100:0,wrongPct=answersVisible?summary.wrong/ratioTotal*100:0,blankPct=answersVisible?summary.blank/ratioTotal*100:100;
    const scoreBox=scoreVisible?`<div class="hv-review-summary-score">${Number(data.score).toFixed(2)}<span style="font-size:12px;color:#708793"> / 10</span></div><div class="hv-review-muted">${hvStudentReviewEscape(hvStudentReviewGradeLabel(data.score))}</div>`:`<div class="hv-review-summary-score" style="font-size:18px;color:#94600f">Đang ẩn điểm</div><div class="hv-review-muted">${data.status==='PENDING_ESSAY'?'Đang chờ chấm tự luận':'Điểm sẽ mở theo cấu hình của giáo viên.'}</div>`;
    const partLine=(label,part)=>`<div class="hv-review-part-line">${label}: ${answersVisible?part.correct:'—'} / ${part.total}</div>`;
    const practiceButton=answersVisible&&summary.wrongQuestions.length?`<button type="button" class="hv-review-practice-btn" data-hv-wrong-practice="${hvStudentReviewEscape(displaySubmissionId)}"><i class="fa-solid fa-brain"></i> Ôn lại ${summary.wrongQuestions.length} câu sai</button>`:'';
    const timestamp=reviewSubmission&&(reviewSubmission.time||reviewSubmission.createdAt||reviewSubmission.created_at)||local&&(local.time||local.createdAt||local.created_at)||'';
    const wrongText=answersVisible?`${summary.wrong} câu/ý chưa đúng`:`${summary.total} câu hỏi trong bài`;
    body.innerHTML=`<div class="hv-review-inner"><section class="hv-review-summary" aria-label="Tổng quan kết quả"><div class="hv-review-summary-card"><div class="hv-review-summary-title">Điểm tổng & xếp loại</div>${scoreBox}<div class="hv-review-muted" style="margin-top:7px">${hvStudentReviewEscape(data.status||'Đã nộp')} · ${hvStudentReviewEscape(timestamp)}</div></div><div class="hv-review-summary-card"><div class="hv-review-summary-title">Tỷ lệ đúng / sai / bỏ trống</div><div class="hv-review-progress" aria-label="Tỷ lệ kết quả"><span style="width:${correctPct}%;background:#16a36a"></span><span style="width:${wrongPct}%;background:#e45b55"></span><span style="width:${blankPct}%;background:#cbd5dc"></span></div><div class="hv-review-muted">${hvStudentReviewEscape(ratioText)}</div><div class="hv-review-muted" style="margin-top:5px">${answersVisible?`${summary.correct+summary.wrong+summary.blank}/${summary.total} câu/ý đã thống kê`:'Giáo viên chưa mở kết quả từng câu.'}</div></div><div class="hv-review-summary-card"><div class="hv-review-summary-title">Tóm tắt theo phần</div>${partLine('Phần I',summary.parts.mcq)}${partLine('Phần II',summary.parts.tf)}${partLine('Phần III',summary.parts.short)}${practiceButton}</div></section><nav class="hv-review-tabs" aria-label="Lọc câu hỏi"><button type="button" class="hv-review-tab" data-review-filter="all" aria-pressed="true">Tất cả</button><button type="button" class="hv-review-tab" data-review-filter="mcq" aria-pressed="false">Trắc nghiệm</button><button type="button" class="hv-review-tab" data-review-filter="tf_group" aria-pressed="false">Đúng/Sai</button><button type="button" class="hv-review-tab" data-review-filter="short" aria-pressed="false">Trả lời ngắn</button><button type="button" class="hv-review-tab" data-review-filter="wrong" aria-pressed="false">Câu làm sai</button></nav><div class="hv-review-muted" style="margin:0 2px 8px">${hvStudentReviewEscape(wrongText)} · ${items.length+essays.length} nhóm câu</div><div id="hvStudentReviewCards">${cards.join('')||'<div class="hv-review-card">Bài thi đã được lưu. Chưa có câu hỏi tự động để hiển thị chi tiết.</div>'}</div><div id="hvStudentReviewFilterEmpty" class="hv-review-card hv-review-muted" hidden></div><div class="hv-review-actions"><button type="button" class="hv-review-back" data-review-back>← Quay lại lịch sử bài làm</button></div></div>`;
    hvStudentReviewCurrentAssignment=assignment||null;hvStudentReviewLastState={data:data,local:local,assignment:assignment,items:items,essays:essays,reviewSubmission:reviewSubmission};hvStudentReviewSetFilter('all');
    // Render inline image tokens and KaTeX immediately after the result DOM is attached.
    if(typeof window.hvStudentRenderRichMedia==='function'){
        try{window.hvStudentRenderRichMedia(body,assignment||{});}catch(mediaError){console.warn('[PhysicsHub] Review rich-media render failed',mediaError);}
    }else if(typeof window.hvRenderExamMath==='function'){
        try{window.hvRenderExamMath(body);}catch(_){}
    }
    return true;
}
async function hvStudentLoadExamResult(submissionId){
    const activeTab=Array.from(document.querySelectorAll('.tab-content')).find(el=>!el.classList.contains('hidden'));if(activeTab&&activeTab.id)hvStudentReviewReturnTab=activeTab.id.replace(/^tab-/,'');
    const root=hvStudentExamReviewShell(),body=root.querySelector('#hvStudentExamReviewBody'),title=root.querySelector('#hvStudentExamReviewTitle');
    root.classList.remove('hidden');root.setAttribute('aria-hidden','false');document.body.classList.add('hv-student-review-open');
    body.innerHTML='<div class="hv-review-inner"><div class="hv-review-card">Đang tải kết quả an toàn từ máy chủ…</div></div>';
    const local=(submissionsData||[]).find(s=>String(s.id)===String(submissionId));
    const actor=currentUser||window.currentUser||{};
    if(!local){body.innerHTML='<div class="hv-review-inner"><div class="hv-review-card">Không tìm thấy bài nộp trong danh sách tài khoản hiện tại.</div></div>';return false;}
    const rows=(typeof assignmentsData!=='undefined'&&Array.isArray(assignmentsData))?assignmentsData:(window.assignmentsData||[]);
    const assignment=rows.find(a=>String(a.id)===String(local.assignmentId||local.assignment_id||''))||{};
    // Rebuild the same safe client-side question model after a reload so review cards
    // can find MCQ options / TF context / short-answer prompts without answer keys.
    if(Array.isArray(assignment.questions)&&assignment.questions.length&&typeof window.hvQuizQuestionRefs==='function'){
        try{window.hvQuizQuestionRefs(assignment);}catch(modelError){console.warn('[PhysicsHub] Review question model rebuild failed',modelError);}
    }
    if(title)title.textContent='Kết quả: '+String(assignment.title||local.topic||'Bài thi');
    const db=window.SupabaseDB||(typeof SupabaseDB!=='undefined'?SupabaseDB:null);
    if(!db||!db.client||!db.online){body.innerHTML='<div class="hv-review-inner"><div class="hv-review-card">Thiết bị đang ngoại tuyến. Bài làm vẫn được lưu trên thiết bị; kết quả chi tiết cần kết nối Supabase.</div></div>';return false;}
    try{
        const token=actor.sessionToken||null;
        const {data,error}=await db.client.rpc('hv_student_get_exam_result',{p_token:token,p_submission_id:String(submissionId)});
        if(error)throw error;
        if(!data||data.ok!==true)throw new Error('Máy chủ chưa trả về kết quả hợp lệ.');
        if(data.graded!==true){body.innerHTML='<div class="hv-review-inner"><div class="hv-review-card" style="background:#fff7e6;color:#8a5410">Bài đã được lưu. Máy chủ chưa có bản ghi chấm tự động; cần áp dụng migration server grading nếu đây là bài thi trắc nghiệm.</div></div>';return true;}
        hvStudentRenderExamResult(data,local,assignment);
        return true;
    }catch(error){
        body.innerHTML='<div class="hv-review-inner"><div class="hv-review-card" style="color:#a33">Không tải được kết quả: '+hvStudentReviewEscape(error.message||error)+'<p class="hv-review-muted" style="margin-top:8px">Kiểm tra migration server grading 6.2.5.27 đã được áp dụng trên đúng project Supabase.</p></div></div>';
        return false;
    }
}
window.hvStudentLoadExamResult=hvStudentLoadExamResult;window.hvStudentCloseExamReview=hvStudentCloseExamReview;window.hvStudentReviewSetFilter=hvStudentReviewSetFilter;window.hvStudentOwnSubmissions=hvStudentOwnSubmissions;
function hvClearStudentAssignmentContext(){try{if(typeof currentAssignmentContext!=='undefined')currentAssignmentContext=null;}catch(_){}window.currentAssignmentContext=null;}
function cancelAssignmentContext(){document.getElementById('currentAssignmentBanner').classList.add('hidden');document.getElementById('submitTopic').value='';if(document.getElementById('submitContent'))document.getElementById('submitContent').value='';if(document.getElementById('submitContentNormal'))document.getElementById('submitContentNormal').value='';pendingAttachments=[];renderAttachmentList();updateWordCount();updateWordCount2();if (typeof resetAntiCheatLog==='function') resetAntiCheatLog();}
function discardAssignmentContext(){cancelAssignmentContext();hvClearStudentAssignmentContext();}
window.hvClearStudentAssignmentContext=hvClearStudentAssignmentContext;window.discardAssignmentContext=discardAssignmentContext;
function startSubmitFromAssignment(id){const a=assignmentsData.find(x=>x.id===id);if(!a)return;if (typeof resetAntiCheatLog==='function') resetAntiCheatLog();currentAssignmentContext=id;document.getElementById('submitTypeText').value=a.type;document.getElementById('submitTopic').value=a.topic;if(document.getElementById('submitContent'))document.getElementById('submitContent').value='';if(document.getElementById('submitContentNormal'))document.getElementById('submitContentNormal').value='';document.getElementById('currentAssignmentBanner').classList.remove('hidden');document.getElementById('bannerAssignmentTitle').innerText=a.title;document.getElementById('bannerAssignmentDeadline').innerText=`Hạn: ${formatDeadline(a.deadline)}`;switchTab('submit');showToast('Đã mở trang giấy!','success');}
function renderStudentAssignmentsFiltered(){
    const clsId=(typeof currentClassIdForUser!=='undefined'&&currentClassIdForUser)||window.currentClassIdForUser||((window.currentUser||{}).classId)||'';
    const classFilter=window.hvActiveClassFilter||'ALL';
    const actor=(typeof currentUser!=='undefined'&&currentUser)||window.currentUser||{};
    const hero=document.getElementById('studentHomeHero');
    if(hero){hero.classList.toggle('hidden',!isStudentRole());if(isStudentRole()){const mems=actor.classMemberships||[];const selected=classFilter==='ALL'?mems:mems.filter(m=>String(m.class_id)===String(classFilter));const stRows=(typeof studentsData!=='undefined'?studentsData:window.studentsData||[]);const st=stRows.find(s=>String(s.id)===String((selected[0]&&selected[0].student_id)||actor.studentId||actor.student_id));const cl=classFilter==='ALL'?null:getClassById(classFilter);const mine=hvStudentOwnSubmissions();const pending=(typeof assignmentsData!=='undefined'?assignmentsData:window.assignmentsData||[]).filter(a=>(classFilter==='ALL'||String(a.classId||a.class_id)===String(classFilter))&&!mine.some(sub=>String(sub.assignmentId||sub.assignment_id)===String(a.id))).length;const tbm=st?.tbm||0;const nameNode=document.getElementById('studentHeroName'),metaNode=document.getElementById('studentHeroMeta'),scoreNode=document.getElementById('studentProgressScore'),ring=document.getElementById('studentProgressRing');if(nameNode)nameNode.innerText=actor.name||actor.full_name||'Học sinh';if(metaNode)metaNode.innerText=`${classFilter==='ALL'?'Tất cả '+mems.length+' lớp':'Lớp '+(cl?.name||'—')} • ${pending} bài chưa làm.`;if(scoreNode)scoreNode.innerText=Number(tbm).toFixed(1);if(ring)ring.style.strokeDashoffset=(364.4*(1-Math.min(tbm/10,1))).toFixed(1);}}
    if(!clsId){document.getElementById('assignmentsGrid').innerHTML='<div class="col-span-full glass-card rounded-3xl p-12 text-center"><h3 class="font-bold">Chưa vào lớp.</h3></div>';return;}
    const cls=getClassById(clsId)||((window.classesData||[])[0]||null),assignments=(typeof assignmentsData!=='undefined'&&Array.isArray(assignmentsData))?assignmentsData:(window.assignmentsData||[]);
    document.getElementById('assignmentsSubtitleText').innerText=classFilter==='ALL'?'Bài tập từ tất cả các lớp đã tham gia':`Bài tập lớp ${getClassById(classFilter)?.name||cls?.name||''} — GV ${getTeacherName((getClassById(classFilter)||cls)?.teacherCode||'')}`;document.getElementById('assignmentsTitleText').innerText='Bài tập lớp em';document.getElementById('teacherAssignmentActions').style.display='none';document.getElementById('assignmentStatsRow').style.display='none';document.getElementById('teacherAssignmentsView').classList.add('hidden');
    const filtered=assignments.filter(a=>classFilter==='ALL'||String(a.classId||a.class_id)===String(classFilter)).sort((a,b)=>new Date(b.createdAt||b.created_at||0)-new Date(a.createdAt||a.created_at||0)),grid=document.getElementById('assignmentsGrid');
    if(!filtered.length){grid.innerHTML='<div class="col-span-full glass-card rounded-3xl p-12 text-center"><h3 class="font-bold">Lớp em chưa có bài tập.</h3></div>';return;}
    hvStudentBindHistoryActions();
    grid.innerHTML=filtered.map(a=>{
        const st=computeDeadlineStatus(a.deadline),attempts=hvStudentAssignmentAttempts(a.id),latest=attempts[attempts.length-1],submitted=attempts.length>0;
        const history= submitted?`<div class="bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-2 mt-2"><div class="flex items-center gap-2 text-[11px] font-bold text-emerald-800"><i class="fa-solid fa-check-circle"></i> Đã nộp ${attempts.length} lượt · <span data-hv-attempt-status-for="${escapeHtml(String(latest.id||''))}">${escapeHtml(hvStudentAttemptStatusText(latest))}</span></div><div class="text-[11px] font-extrabold text-emerald-700"><span data-hv-attempt-score-for="${escapeHtml(String(latest.id||''))}" class="${hvStudentAttemptGradeMeta(latest).visible?'hv-attempt-score':'hv-attempt-hidden-score'}">${escapeHtml(hvStudentAttemptScoreText(latest))}</span></div><button type="button" class="hv-history-toggle" data-hv-history-toggle aria-expanded="false"><i class="fa-solid fa-clock-rotate-left"></i> Lịch sử / Xem lại bài · ${attempts.length} lượt</button><div class="hv-attempt-list" data-hv-history-panel hidden>${hvStudentAttemptRowsHTML(attempts)}</div></div>`:'';
        return `<div class="profile-card p-5 space-y-3 flex flex-col ${st.code==='URGENT'?'urgent-deadline':''}" data-hv-assignment-card data-hv-assignment-history-id="${escapeHtml(String(a.id||''))}"><div class="flex justify-between items-start gap-2"><span class="bg-red-50 text-cyan-800 border border-cyan-200 text-[10px] font-extrabold px-2 py-0.5 rounded-lg uppercase">${escapeHtml(a.type||a.assignmentType||'Bài tập')}</span><span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${st.code==='EXPIRED'?'bg-paper-100 text-ink-500 border-ink-100':st.code==='URGENT'?'bg-rose-100 text-rose-700 border-rose-200':'bg-emerald-100 text-emerald-700 border-emerald-200'}">${escapeHtml(st.label)}</span></div><h3 class="font-black text-base leading-tight">${escapeHtml(a.title||'Bài tập')}</h3><p class="text-xs text-ink-600 italic">${escapeHtml(a.topic||'')}</p>${a.answerKey?'<p class="text-[10px] font-bold text-emerald-700 bg-emerald-50 inline-block px-2 py-0.5 rounded-full"><i class="fa-solid fa-key mr-1"></i>GV đã đưa đáp án</p>':''}<div class="space-y-1 pt-2 border-t border-ink-100 text-[11px]"><div><i class="fa-solid fa-calendar-day text-cyan-600 w-4"></i> ${formatDeadline(a.deadline)}</div><div><i class="fa-solid fa-hourglass-half text-amber-500 w-4"></i> ${formatCountdown(a.deadline)}</div><div><i class="fa-solid fa-paper-plane text-blue-500 w-4"></i> Giao lúc ${formatCreated(a.createdAt||a.created_at)} <span class="hv-ago" data-ts="${hvParseDate(a.createdAt||a.created_at)||''}">(${hvAgo(a.createdAt||a.created_at)})</span></div></div>${hvAsgBadges(a)}${submitted?history:`<button onclick="startSubmitFromAssignment('${escapeHtml(String(a.id))}')" class="btn-primary text-xs font-bold py-2 rounded-lg mt-2"><i class="fa-solid fa-calculator mr-1"></i>${a.timeLimit>0?'Bắt đầu làm bài':'Làm bài'}</button>`}</div>`;
    }).join('');
}


