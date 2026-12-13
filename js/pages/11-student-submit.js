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
    const name=currentUser.name,classId=currentClassIdForUser;
    const type=document.getElementById('submitTypeText').value;
    const topic=document.getElementById('submitTopic').value.trim();
    const splitActive = !document.getElementById('splitView').classList.contains('hidden');
    const content = splitActive ? (document.getElementById('submitContent')?.value||'').trim() : (document.getElementById('submitContentNormal')?.value||'').trim();
    const needText=!currentAssignmentContext||['Tự luận KHTN','Bài tập định lượng','Tự luận','Phân tích hiện tượng'].includes(type);
    if(needText&&content.length<30&&pendingAttachments.length===0&&!window.__hvForceSubmit){showToast('Bài quá ngắn!','error');return false;}
    const mcqAnswers={};
    if(currentAssignmentContext){
        const a=assignmentsData.find(x=>x.id===currentAssignmentContext);
        if(a?.mcqs)a.mcqs.forEach((q,i)=>{const el=document.querySelector(`input[name="mcq-${i}"]:checked`);mcqAnswers[i]=el?parseInt(el.value):null;});
        if(a?.tfs)a.tfs.forEach((q,i)=>{const el=document.querySelector(`input[name="tf-${i}"]:checked`);mcqAnswers['tf_'+i]=el?(el.value==='true'):null;});
    }
    const newSub={id:(window.__hvExamSubmissionId||'SUB_'+Date.now()),studentId:(currentUser || window.currentUser)?.studentId || null,studentName:name,classId,type,topic,content,attachments:pendingAttachments.slice(),mcqAnswers,time:nowStr(),status:'UNGRADED',score:null,comment:'',assignmentId:currentAssignmentContext,isLate:false,parentViewScore:false};
    if (typeof submitActivityLog!=='undefined') { submitActivityLog.endTime=Date.now(); newSub.antiCheatLog=JSON.parse(JSON.stringify(submitActivityLog)); newSub.plagiarism=checkPlagiarism(newSub); }
    let serverGrade = null, gradeRpcUsed = false, gradeRpcUnavailable = false;
    const runnerAssignmentId = String(window.hvQuizCurrentAssignmentId || '');
    const assignmentForGrade = runnerAssignmentId && String(newSub.assignmentId || '') === runnerAssignmentId
        ? hvStudentCurrentAssignment() : null;
    const isRunnerExam = !!(assignmentForGrade && typeof window.hvIsQuizAssignment === 'function' && window.hvIsQuizAssignment(assignmentForGrade));
    const saveLegacySubmission = async function () {
        if(currentUser?.sessionToken){
            const { error } = await SupabaseDB.client.rpc('hv_student_submit', {
                p_token: currentUser.sessionToken,
                p_payload: {
                    id: newSub.id, assignment_id: newSub.assignmentId,
                    content: newSub.content, type: newSub.type,
                    topic: newSub.topic, attachments: newSub.attachments,
                    student_id: currentUser.studentId,
                    student_name: currentUser.name,
                    class_id: currentClassIdForUser,
                    mcqAnswers: newSub.mcqAnswers
                }
            });
            if(error) throw error;
        } else {
            await SupabaseDB.upsert('submissions', SupabaseDB.row.submissions(newSub));
        }
    };
    const okSub = await SupabaseDB.commit(async function(){
        if (isRunnerExam && SupabaseDB.client && typeof SupabaseDB.client.rpc === 'function') {
            const { data, error } = await SupabaseDB.client.rpc('hv_grade_and_submit', {
                p_token: currentUser?.sessionToken || null,
                p_payload: {
                    id: newSub.id, assignment_id: newSub.assignmentId,
                    content: newSub.content, type: newSub.type, topic: newSub.topic,
                    attachments: newSub.attachments, mcqAnswers: newSub.mcqAnswers
                }
            });
            if (error) {
                const missing = error.code === 'PGRST202' || error.code === '42883' || /hv_grade_and_submit|could not find the function|schema cache|does not exist/i.test(String(error.message || error.details || ''));
                if (!missing) throw error;
                gradeRpcUnavailable = true;
                await saveLegacySubmission();
            } else {
                if (!data || data.ok !== true) throw new Error('Máy chủ không xác nhận kết quả chấm và lưu bài.');
                serverGrade = data;
                gradeRpcUsed = true;
            }
        } else {
            await saveLegacySubmission();
        }
    });
    if(!okSub) return false;
    if (gradeRpcUsed && serverGrade) {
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
    broadcastRT('submission_new',{id:newSub.id});
    try{hvDraftClear(currentAssignmentContext);hvWLEnd(true);}catch(_){}
    pendingAttachments=[];
    if(document.getElementById('submitContent'))document.getElementById('submitContent').value='';
    if(document.getElementById('submitContentNormal'))document.getElementById('submitContentNormal').value='';
    document.getElementById('submitTopic').value='';
    renderAttachmentList();updateWordCount();updateWordCount2();
    if(currentAssignmentContext)cancelAssignmentContext();
    if(!submittedFromRunner)hvClearStudentAssignmentContext();
    renderMySubmissionsList();
    showToast(gradeRpcUnavailable?'Đã lưu bài. Cần áp dụng migration server grading để chấm tự động và mở chức năng xem lại.':'Nộp thành công!','success');
    if(window.confetti)confetti({particleCount:80,spread:80,origin:{y:.7}});
    return {ok:true,submission:newSub,assignmentId:newSub.assignmentId||null};
}
function renderMySubmissionsList(){
    const c=document.getElementById('mySubmissionsList');
    if(!c||!isStudentRole())return;
    const actor=currentUser||window.currentUser||{};
    const mine=(submissionsData||[]).filter(s=>(actor.studentId&&String(s.studentId||s.student_id||'')===String(actor.studentId))||(!actor.studentId&&s.studentName===actor.name));
    const count=document.getElementById('mySubmissionCount');if(count)count.innerText=`${mine.length} bài`;
    if(!mine.length){c.innerHTML='<p class="text-xs text-ink-400 italic py-4 text-center">Chưa có bài nộp.</p>';return;}
    c.innerHTML=mine.map(s=>{
        const pendingEssay=s.status==='PENDING_ESSAY'||s.gradePending;
        const published=s.examScoreVisible===true&&s.score!==null&&s.score!==undefined;
        const status=s.status==='GRADED'?(published?`<span class="bg-emerald-100 text-emerald-800 text-[10px] font-extrabold px-2 py-0.5 rounded">Đã chấm: ${Number(s.score).toFixed(2)}/10</span>`:'<span class="bg-emerald-100 text-emerald-800 text-[10px] font-extrabold px-2 py-0.5 rounded">Đã chấm</span>'):(pendingEssay?'<span class="bg-violet-100 text-violet-800 text-[10px] font-extrabold px-2 py-0.5 rounded">Chờ chấm tự luận</span>':'<span class="bg-amber-100 text-amber-800 text-[10px] font-extrabold px-2 py-0.5 rounded">Đã nộp</span>');
        const canReview=!!s.assignmentId;
        return `<div data-submission-id="${escapeHtml(String(s.id||''))}" class="p-3 bg-paper-50 rounded-xl border border-ink-100 space-y-1.5"><div class="flex justify-between items-center gap-2"><span class="text-[10px] font-bold text-cyan-700">${escapeHtml(s.type||'Bài làm')}</span>${status}</div><h5 class="font-bold text-xs truncate">${escapeHtml(s.topic||'Bài nộp')}</h5><p class="text-[10px] text-ink-400">${escapeHtml(s.time||s.createdAt||'')}</p>${s.comment?`<p class="text-[11px] text-emerald-700 italic bg-emerald-50 p-2 rounded">"${escapeHtml(s.comment)}"</p>`:''}${canReview?`<button type="button" onclick="hvStudentLoadExamResult('${escapeHtml(String(s.id||''))}')" class="mt-1 inline-flex items-center gap-1 text-[10px] font-extrabold text-cyan-800 border border-cyan-200 bg-white px-3 py-1.5 rounded-lg"><i class="fa-solid fa-eye"></i> Kết quả / Xem lại bài</button>`:''}</div>`;
    }).join('');
}
function hvStudentExamReviewShell(){
    let root=document.getElementById('hvStudentExamReviewModal');
    if(root)return root;
    root=document.createElement('div');root.id='hvStudentExamReviewModal';root.className='hidden';
    root.style.cssText='position:fixed;inset:0;z-index:2147483500;background:rgba(8,25,37,.68);padding:16px;overflow:auto;display:none;align-items:center;justify-content:center;';
    root.innerHTML='<section style="width:min(900px,100%);max-height:92vh;overflow:auto;background:#fff;border-radius:18px;padding:18px;box-shadow:0 24px 80px rgba(0,0,0,.25)"><header style="display:flex;justify-content:space-between;align-items:center;gap:12px"><div><div style="font-size:10px;font-weight:900;letter-spacing:.12em;color:#087f95">PHYSICS HUB · KẾT QUẢ THI</div><h3 id="hvStudentExamReviewTitle" style="font-size:20px;font-weight:900;color:#173448">Kết quả / Xem lại bài</h3></div><button type="button" onclick="hvStudentCloseExamReview()" aria-label="Đóng" style="border:1px solid #dce5ea;border-radius:9px;padding:8px 12px;font-weight:800">Đóng ×</button></header><div id="hvStudentExamReviewBody" style="margin-top:14px;color:#284657;font-size:13px;line-height:1.7">Đang tải…</div></section>';
    root.addEventListener('click',function(e){if(e.target===root)window.hvStudentCloseExamReview();});
    document.body.appendChild(root);return root;
}
function hvStudentCloseExamReview(){const root=document.getElementById('hvStudentExamReviewModal');if(root){root.style.display='none';root.classList.add('hidden');}}
function hvStudentReviewEscape(value){return escapeHtml(String(value==null?'':value));}
async function hvStudentLoadExamResult(submissionId){
    const root=hvStudentExamReviewShell(),body=root.querySelector('#hvStudentExamReviewBody'),title=root.querySelector('#hvStudentExamReviewTitle');
    root.classList.remove('hidden');root.style.display='flex';body.innerHTML='<p>Đang tải kết quả an toàn từ máy chủ…</p>';
    const local=(submissionsData||[]).find(s=>String(s.id)===String(submissionId));
    if(title)title.textContent=(local&&local.topic?local.topic+' — ':'')+'Kết quả / Xem lại bài';
    const db=window.SupabaseDB||(typeof SupabaseDB!=='undefined'?SupabaseDB:null);
    if(!db||!db.client||!db.online){body.innerHTML='<p>Thiết bị đang ngoại tuyến. Bài làm đã lưu cục bộ; kết quả chi tiết cần kết nối Supabase.</p>';return false;}
    try{
        const token=(currentUser||window.currentUser||{}).sessionToken||null;
        const {data,error}=await db.client.rpc('hv_student_get_exam_result',{p_token:token,p_submission_id:String(submissionId)});
        if(error)throw error;
        if(!data||data.ok!==true)throw new Error('Máy chủ chưa trả về kết quả hợp lệ.');
        if(data.graded!==true){body.innerHTML='<div style="padding:14px;border-radius:12px;background:#fff7e6;color:#8a5410;font-weight:700">Bài đã được lưu. Hệ thống chưa có dữ liệu chấm tự động cho bài này.</div>';return true;}
        const score=data.score_visible&&data.score!=null?`<strong style="font-size:26px;color:#087f68">${Number(data.score).toFixed(2)}/10</strong>`:(data.status==='PENDING_ESSAY'?'<strong style="color:#8a5a11">Đã chấm phần trắc nghiệm; đang chờ giáo viên chấm tự luận.</strong>':'<strong style="color:#8a5a11">Giáo viên đang ẩn điểm hoặc chưa đến thời điểm công bố.</strong>');
        const answerNote=data.answers_visible?'Đã mở đáp án theo cấu hình bài thi.':'Đáp án đúng hiện đang được giáo viên ẩn.';
        const items=Array.isArray(data.question_results)?data.question_results:[];
        const cards=items.map((q,i)=>{
            const correct=q.correct===true,accent=correct?'#087f68':'#b42318';
            let detail='';
            if(q.type==='tf_group'&&Array.isArray(q.statements))detail='<div style="display:grid;gap:7px">'+q.statements.map(st=>`<div style="padding:9px;background:#f7fafb;border-radius:8px"><b>${hvStudentReviewEscape(st.label||'')}</b> ${hvStudentReviewEscape(st.text||'')}<div style="font-size:11px;color:${st.correct?'#087f68':'#b42318'}">Em chọn: ${hvStudentReviewEscape(st.studentAnswer===true?'Đúng':st.studentAnswer===false?'Sai':'Chưa chọn')}${Object.prototype.hasOwnProperty.call(st,'expectedAnswer')?' · Đáp án: '+hvStudentReviewEscape(st.expectedAnswer):''}${st.explanation?'<p style="font-size:11px;color:#526b79;margin-top:4px">Giải thích: '+hvStudentReviewEscape(st.explanation)+'</p>':''}</div></div>`).join('')+'</div>';
            else detail=`<p style="font-size:12px;margin:5px 0">Em trả lời: ${hvStudentReviewEscape(Array.isArray(q.studentAnswer)?q.studentAnswer.join(', '):q.studentAnswer==null?'Chưa trả lời':q.studentAnswer)}</p>${Object.prototype.hasOwnProperty.call(q,'expectedAnswer')?`<p style="font-size:12px;color:#087f68">Đáp án: ${hvStudentReviewEscape(q.expectedAnswer)}</p>`:''}${q.explanation?`<p style="font-size:11px;color:#526b79;margin-top:5px">Giải thích: ${hvStudentReviewEscape(q.explanation)}</p>`:''}`;
            const points = data.score_visible === true && Object.prototype.hasOwnProperty.call(q, 'earned') && Object.prototype.hasOwnProperty.call(q, 'maxScore')
                ? `<p style="font-size:10px;color:#718590;margin-top:5px">Điểm: ${Number(q.earned||0).toFixed(2)} / ${Number(q.maxScore||0).toFixed(2)}</p>` : '';
            return `<article style="padding:12px;border:1px solid #e1e9ed;border-radius:12px;margin-top:10px"><div style="display:flex;justify-content:space-between;gap:10px"><b>${hvStudentReviewEscape(q.questionText||('Câu '+(i+1)))}</b><b style="color:${accent}">${q.correct===true?'Đúng':q.correct===false?'Chưa đúng':'Đã chấm'}</b></div>${detail}${points}</article>`;
        }).join('');
        body.innerHTML=`<div style="padding:14px;background:#f2f8f9;border-radius:12px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><div>${score}<p style="font-size:11px;color:#647d89">${hvStudentReviewEscape(data.status||'')}</p></div><p style="font-size:11px;color:#587283">${answerNote}</p></div>${items.length?cards:'<p style="margin-top:14px">Chưa có câu hỏi tự động để xem lại; phần tự luận do giáo viên chấm.</p>'}`;
        return true;
    }catch(error){
        body.innerHTML='<p style="padding:12px;background:#fff3ef;border-radius:10px;color:#a33">Không tải được kết quả: '+hvStudentReviewEscape(error.message||error)+'</p><p style="font-size:11px;color:#718590;margin-top:6px">Nếu RPC chưa tồn tại, cần áp dụng file migration server grading của phiên bản này trong Supabase SQL Editor.</p>';
        return false;
    }
}
window.hvStudentLoadExamResult=hvStudentLoadExamResult;window.hvStudentCloseExamReview=hvStudentCloseExamReview;
function hvClearStudentAssignmentContext(){try{if(typeof currentAssignmentContext!=='undefined')currentAssignmentContext=null;}catch(_){}window.currentAssignmentContext=null;}
function cancelAssignmentContext(){document.getElementById('currentAssignmentBanner').classList.add('hidden');document.getElementById('submitTopic').value='';if(document.getElementById('submitContent'))document.getElementById('submitContent').value='';if(document.getElementById('submitContentNormal'))document.getElementById('submitContentNormal').value='';pendingAttachments=[];renderAttachmentList();updateWordCount();updateWordCount2();if (typeof resetAntiCheatLog==='function') resetAntiCheatLog();}
function discardAssignmentContext(){cancelAssignmentContext();hvClearStudentAssignmentContext();}
window.hvClearStudentAssignmentContext=hvClearStudentAssignmentContext;window.discardAssignmentContext=discardAssignmentContext;
function startSubmitFromAssignment(id){const a=assignmentsData.find(x=>x.id===id);if(!a)return;if (typeof resetAntiCheatLog==='function') resetAntiCheatLog();currentAssignmentContext=id;document.getElementById('submitTypeText').value=a.type;document.getElementById('submitTopic').value=a.topic;if(document.getElementById('submitContent'))document.getElementById('submitContent').value='';if(document.getElementById('submitContentNormal'))document.getElementById('submitContentNormal').value='';document.getElementById('currentAssignmentBanner').classList.remove('hidden');document.getElementById('bannerAssignmentTitle').innerText=a.title;document.getElementById('bannerAssignmentDeadline').innerText=`Hạn: ${formatDeadline(a.deadline)}`;switchTab('submit');showToast('Đã mở trang giấy!','success');}
function renderStudentAssignmentsFiltered(){ const clsId=currentClassIdForUser; const hero=document.getElementById('studentHomeHero'); if(hero){hero.classList.toggle('hidden',!isStudentRole());if(isStudentRole()){const st=studentsData.find(s=>s.id===currentUser.studentId);const cl=getClassById(currentClassIdForUser);const subs=submissionsData.filter(s=>s.studentName===currentUser.name);const pending=assignmentsData.filter(a=>a.classId===currentClassIdForUser&&!subs.some(sub=>sub.assignmentId===a.id)).length;const tbm=st?.tbm||0;document.getElementById('studentHeroName').innerText=currentUser.name;document.getElementById('studentHeroMeta').innerText=`Lớp ${cl?.name||'—'} • ${pending} bài chưa làm.`;document.getElementById('studentProgressScore').innerText=tbm.toFixed(1);document.getElementById('studentProgressRing').style.strokeDashoffset=(364.4*(1-Math.min(tbm/10,1))).toFixed(1);}} if(!clsId){document.getElementById('assignmentsGrid').innerHTML='<div class="col-span-full glass-card rounded-3xl p-12 text-center"><h3 class="font-bold">Chưa vào lớp.</h3></div>';return;} const cls=getClassById(clsId); document.getElementById('assignmentsSubtitleText').innerText=`Bài tập lớp ${cls?.name||''} — GV ${getTeacherName(cls?.teacherCode||'')}`; document.getElementById('assignmentsTitleText').innerText='Bài tập lớp em'; document.getElementById('teacherAssignmentActions').style.display='none'; document.getElementById('assignmentStatsRow').style.display='none'; document.getElementById('teacherAssignmentsView').classList.add('hidden'); const filtered=assignmentsData.filter(a=>a.classId===clsId).sort((a,b)=>new Date(b.createdAt||0)-new Date(a.createdAt||0)); const grid=document.getElementById('assignmentsGrid'); if(!filtered.length){grid.innerHTML='<div class="col-span-full glass-card rounded-3xl p-12 text-center"><h3 class="font-bold">Lớp em chưa có bài tập.</h3></div>';return;} grid.innerHTML=filtered.map(a=>{const st=computeDeadlineStatus(a.deadline);const mine=submissionsData.find(s=>s.assignmentId===a.id&&s.studentName===currentUser.name);return `<div class="profile-card p-5 space-y-3 flex flex-col ${st.code==='URGENT'?'urgent-deadline':''}"><div class="flex justify-between items-start gap-2"><span class="bg-red-50 text-cyan-800 border border-cyan-200 text-[10px] font-extrabold px-2 py-0.5 rounded-lg uppercase">${a.type}</span><span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${st.code==='EXPIRED'?'bg-paper-100 text-ink-500 border-ink-100':st.code==='URGENT'?'bg-rose-100 text-rose-700 border-rose-200':'bg-emerald-100 text-emerald-700 border-emerald-200'}">${st.label}</span></div><h3 class="font-black text-base leading-tight">${escapeHtml(a.title)}</h3><p class="text-xs text-ink-600 italic">${escapeHtml(a.topic)}</p>${a.answerKey?'<p class="text-[10px] font-bold text-emerald-700 bg-emerald-50 inline-block px-2 py-0.5 rounded-full"><i class="fa-solid fa-key mr-1"></i>GV đã đưa đáp án</p>':''}<div class="space-y-1 pt-2 border-t border-ink-100 text-[11px]"><div><i class="fa-solid fa-calendar-day text-cyan-600 w-4"></i> ${formatDeadline(a.deadline)}</div><div><i class="fa-solid fa-hourglass-half text-amber-500 w-4"></i> ${formatCountdown(a.deadline)}</div><div><i class="fa-solid fa-paper-plane text-blue-500 w-4"></i> Giao lúc ${formatCreated(a.createdAt)} <span class="hv-ago" data-ts="${hvParseDate(a.createdAt)||''}">(${hvAgo(a.createdAt)})</span></div></div>${hvAsgBadges(a)}${mine?`<div class="bg-emerald-50 border border-emerald-200 rounded-lg p-2 flex items-center gap-2 mt-2"><i class="fa-solid fa-check-circle text-emerald-600"></i><div class="text-[11px] font-bold text-emerald-700">Đã nộp — ${mine.status==='GRADED'?(mine.examScoreVisible===true&&mine.score!=null?'Điểm: '+mine.score:'Đã chấm'):mine.status==='PENDING_ESSAY'?'Chờ chấm tự luận':'Đã nộp'}</div></div>`:`<button onclick="startSubmitFromAssignment('${a.id}')" class="btn-primary text-xs font-bold py-2 rounded-lg mt-2"><i class="fa-solid fa-calculator mr-1"></i>${a.timeLimit>0?'Bắt đầu làm bài':'Làm bài'}</button>`}</div>`;}).join(''); }

