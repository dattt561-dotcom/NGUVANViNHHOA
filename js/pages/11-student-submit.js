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
var hvStudentReviewFilter = 'all';
var hvStudentReviewCurrentAssignment = null;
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
        #hvStudentExamReviewModal .hv-review-summary{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:16px 18px;background:#fff;border:1px solid #dce6eb;border-radius:16px;margin-bottom:14px}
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
        #hvStudentExamReviewModal .hv-review-choice-strip{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:11px;max-width:560px}
        #hvStudentExamReviewModal .hv-review-choice-box{display:flex;align-items:center;justify-content:center;min-height:42px;border:1.5px solid #d4e0e6;border-radius:9px;background:#fff;color:#607886;font-size:13px;font-weight:950}
        #hvStudentExamReviewModal .hv-review-choice-box.selected{border-color:#7daac0;background:#edf6fa;color:#1d607d}
        #hvStudentExamReviewModal .hv-review-choice-box.correct{border-color:#95d5b4;background:#e7f7ee;color:#08734f}
        #hvStudentExamReviewModal .hv-review-choice-box.wrong{border-color:#efaaa2;background:#ffefec;color:#b42318}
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
        @media(max-width:700px){#hvStudentExamReviewModal .hv-review-header{gap:8px;min-height:68px;padding:9px 10px;flex-wrap:wrap}#hvStudentExamReviewModal .hv-review-back{padding:8px 10px;font-size:11px}#hvStudentExamReviewModal .hv-review-title-wrap{flex:1 1 calc(100% - 130px);order:2}#hvStudentExamReviewModal .hv-review-badges{order:3;width:100%;margin-left:0;justify-content:flex-start}#hvStudentExamReviewModal .hv-review-score{font-size:14px}#hvStudentExamReviewModal .hv-review-scroll{padding:10px}#hvStudentExamReviewModal .hv-review-options{grid-template-columns:1fr}}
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
      if(tab)window.hvStudentReviewSetFilter(tab.getAttribute('data-review-filter'));
    });
    document.body.appendChild(root);return root;
}
function hvStudentCloseExamReview(){
    const root=document.getElementById('hvStudentExamReviewModal');
    if(root){root.classList.add('hidden');root.setAttribute('aria-hidden','true');}
    document.body.classList.remove('hv-student-review-open');
    if(typeof window.switchTab==='function')window.switchTab('submit');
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
function hvStudentReviewCard(q,index,assignment,data,submission){
    const kind=String(q.type||'').toLowerCase();
    let correct=typeof q.correct==='boolean'?q.correct:null;
    const mcqExpected=kind==='mcq'&&hvStudentReviewHas(q,'expectedAnswer')?hvStudentReviewLetters(q.expectedAnswer):[];
    if(correct===null&&mcqExpected.length){const chosen=hvStudentReviewLetters(q.studentAnswer).slice().sort();const expected=mcqExpected.slice().sort();correct=chosen.length===expected.length&&chosen.every((v,i)=>v===expected[i]);}
    const wrong=correct===false||(kind==='tf_group'&&Array.isArray(q.statements)&&q.statements.some(st=>st.correct===false||(hvStudentReviewHas(st,'expectedAnswer')&&((st.studentAnswer===true?'Đúng':st.studentAnswer===false?'Sai':'Không chọn')!==String(st.expectedAnswer)))));
    const resultBadge=correct===true?'<span class="hv-review-result ok">Đúng</span>':correct===false?'<span class="hv-review-result bad">Chưa đúng</span>':'<span class="hv-review-result">Chưa công bố</span>';
    const points=data.score_visible===true&&hvStudentReviewHas(q,'earned')&&hvStudentReviewHas(q,'maxScore')?`<div class="hv-review-muted" style="margin-top:9px">Điểm câu: ${Number(q.earned||0).toFixed(2)} / ${Number(q.maxScore||0).toFixed(2)}</div>`:'';
    let content='';
    if(kind==='mcq'){
        const source=hvStudentReviewQuestionSource(assignment,'mcq',q.index)||{};
        const stem=source.text||source.stem||q.questionText||('Câu '+(index+1));
        let options=Array.isArray(source.options)?source.options:[];
        const storedOrder=submission&&submission.mcqAnswers&&submission.mcqAnswers.__optionOrder&&submission.mcqAnswers.__optionOrder[q.index];
        if(Array.isArray(storedOrder)&&storedOrder.length){options=storedOrder.map(originalIndex=>options[Number(originalIndex)]).filter(option=>option!==undefined);}
        const selected=hvStudentReviewLetters(q.studentAnswer);
        const expected=hvStudentReviewHas(q,'expectedAnswer')?hvStudentReviewLetters(q.expectedAnswer):[];
        const optionHtml=options.map((option,j)=>{
            const letter=String.fromCharCode(65+j),isSelected=selected.includes(letter),isCorrect=expected.includes(letter)||(correct===true&&isSelected),isWrong=isSelected&&(expected.length>0?!expected.includes(letter):(correct===false&&!Array.isArray(q.studentAnswer)));
            const cls=isCorrect?'correct':(isWrong?'wrong':'');
            const optionText=typeof option==='string'?option:String(option&& (option.content||option.text||option.value)||'');
            return `<div class="hv-review-option ${cls}"><span class="hv-review-letter">${letter}</span><div class="hv-review-rich">${hvStudentReviewRich(optionText,assignment)}</div></div>`;
        }).join('');
        const selectedRow=`<div class="hv-review-block"><b>Thí sinh chọn:</b> ${hvStudentReviewRich(selected.length?selected.join(', '):'Không chọn',assignment)}</div>`;
        const expectedRow=hvStudentReviewHas(q,'expectedAnswer')?`<div class="hv-review-block" style="background:#e9f8ef;color:#08765f"><b>Đáp án đúng:</b> ${hvStudentReviewRich(q.expectedAnswer,assignment)}</div>`:'';
        // Four compact A-D boxes provide the at-a-glance Azota-style answer strip.
        // When the key is hidden, only the learner's selected box is highlighted;
        // no correct/wrong state is inferred from a missing key.
        const choiceStrip=`<div class="hv-review-choice-strip" role="group" aria-label="Đối chiếu bốn phương án A đến D">${['A','B','C','D'].map(letter=>{const isSelected=selected.includes(letter),isCorrect=expected.includes(letter)||(correct===true&&isSelected),isWrong=isSelected&&(expected.length>0?!expected.includes(letter):(correct===false&&!Array.isArray(q.studentAnswer)));const cls=isCorrect?'correct':isWrong?'wrong':isSelected?'selected':'';return `<span class="hv-review-choice-box ${cls}" aria-label="${letter}${isCorrect?' đáp án đúng':isWrong?' thí sinh chọn sai':isSelected?' thí sinh đã chọn':''}">${letter}</span>`;}).join('')}</div>`;
        const hasChoice=options.length>0?`<div class="hv-review-options">${optionHtml}</div>`:'<p class="hv-review-muted">Không có dữ liệu phương án an toàn trong bản đề đang tải.</p>';
        content=`<div class="hv-review-rich">${hvStudentReviewRich(stem,assignment)}</div>${hasChoice}${choiceStrip}${selectedRow}${expectedRow}`;
    } else if(kind==='tf_group'){
        const statements=Array.isArray(q.statements)?q.statements:[];
        const firstIndex=statements.length?statements[0].index:null;
        const sourceTF=firstIndex!=null?(assignment.tfs||[])[Number(firstIndex)]||{}:{};
        const context=sourceTF.sharedContext||sourceTF.shared_context||'';
        const stem=q.questionText||sourceTF.parentText||sourceTF.parent_text||'Nhóm câu Đúng/Sai';
        const expectedItems=[],studentItems=[],wrongItems=[];
        const statementHtml=statements.map((st,si)=>{
            const label=String(st.label||String.fromCharCode(97+si)).replace(/[.)]$/,'');
            const student=st.studentAnswer===true?'Đúng':st.studentAnswer===false?'Sai':'Không chọn';
            const expectedValue=hvStudentReviewHas(st,'expectedAnswer')?String(st.expectedAnswer):'';
            const status=typeof st.correct==='boolean'?st.correct:(expectedValue?student===expectedValue:null);
            const cls=status===true?'ok':status===false?'bad':'';
            if(hvStudentReviewHas(st,'expectedAnswer'))expectedItems.push(label+') '+String(st.expectedAnswer));
            studentItems.push(label+') '+student);
            if(status===false)wrongItems.push(label+')');
            return `<div class="hv-review-line ${cls}"><b style="flex:0 0 27px">${hvStudentReviewEscape(label)})</b><div class="hv-review-rich">${hvStudentReviewRich(st.text||'',assignment)}</div><span style="margin-left:auto;font-weight:800;color:${status===true?'#08765f':status===false?'#b42318':'#627989'}">${hvStudentReviewRich(student,assignment)}</span></div>`;
        }).join('');
        const expectedRow=expectedItems.length?`<div class="hv-review-block" style="background:#e9f8ef;color:#08765f"><b>Đáp án đúng:</b> ${hvStudentReviewRich(expectedItems.join('　'),assignment)}</div>`:'';
        const studentRow=`<div class="hv-review-block"><b>Thí sinh chọn:</b> ${statements.map((st,si)=>{const label=String(st.label||String.fromCharCode(97+si)).replace(/[.)]$/,'');const answer=st.studentAnswer===true?'Đúng':st.studentAnswer===false?'Sai':'Không chọn';const expected=hvStudentReviewHas(st,'expectedAnswer')?String(st.expectedAnswer):'';const ok=typeof st.correct==='boolean'?st.correct:(expected?answer===expected:null);return `<span style="display:inline-block;margin-right:10px;color:${ok===true?'#08765f':ok===false?'#b42318':'#526b79'}">${hvStudentReviewRich(label+') '+answer,assignment)}</span>`;}).join('')||'Không có dữ liệu trả lời'}</div>`;
        const hasTFComparisons=statements.some(st=>typeof st.correct==='boolean'||hvStudentReviewHas(st,'expectedAnswer'));
        const wrongRow=hasTFComparisons?`<div class="hv-review-block" style="background:${wrongItems.length?'#fff0ee':'#e9f8ef'};color:${wrongItems.length?'#a72b22':'#08765f'}"><b>Câu làm sai:</b> ${hvStudentReviewEscape(wrongItems.length?wrongItems.join(' '):'Không có ý sai')}</div>`:'<div class="hv-review-block"><b>Câu làm sai:</b> Kết quả từng ý đang được giáo viên ẩn.</div>';
        content=`${context?`<div class="hv-review-block hv-review-rich">${hvStudentReviewRich(context,assignment)}</div>`:''}<div class="hv-review-rich">${hvStudentReviewRich(stem,assignment)}</div><div class="hv-review-lines">${statementHtml}</div>${expectedRow}${studentRow}${wrongRow}`;
    } else if(kind==='short'){
        const source=hvStudentReviewQuestionSource(assignment,'short',q.index)||{};
        const stem=source.text||source.stem||q.questionText||('Câu '+(index+1));
        const raw=String(q.studentAnswer==null?'':q.studentAnswer).trim().replace(/\./g,',');
        const cells=(typeof window.hvShortGridCellLayout==='function'?window.hvShortGridCellLayout(raw):raw.padEnd(4,' ').slice(0,4).split(''));
        const grid=cells.map(ch=>`<span class="hv-review-short-cell">${hvStudentReviewRich(ch===' '?'':ch,assignment)}</span>`).join('');
        const expected=hvStudentReviewHas(q,'expectedAnswer')?`<div class="hv-review-block" style="background:#e9f8ef;color:#08765f"><b>Đáp án đúng:</b> ${hvStudentReviewRich(q.expectedAnswer,assignment)}</div>`:'';
        content=`<div class="hv-review-rich">${hvStudentReviewRich(stem,assignment)}</div><div class="hv-review-block"><b>Thí sinh nhập:</b><div class="hv-review-short-grid">${grid}</div><div class="hv-review-muted" style="margin-top:5px">Căn lề trái · 4 ô trả lời</div></div>${expected}`;
    } else {
        const essay= q && q.studentAnswer!=null ? String(q.studentAnswer) : '';
        const essayContext=q.sharedContext||q.shared_context||q.context||'';
        // The current grading RPC stores one aggregate 0..10 essay component for
        // the whole paper, not a separate score per essay item. Show it once only.
        const isFirstEssay=Number(q.index)===0;
        const teacherScore=data.score_visible===true&&isFirstEssay&&q.teacherScore!=null?`<div class="hv-review-block" style="background:#e9f8ef;color:#08765f"><b>Điểm phần tự luận:</b> ${Number(q.teacherScore).toFixed(2)}/10</div>`:'';
        const feedback=data.score_visible===true&&isFirstEssay&&q.teacherComment?`<div class="hv-review-block"><b>Lời phê của giáo viên:</b><div class="hv-review-rich">${hvStudentReviewRich(q.teacherComment,assignment)}</div></div>`:'';
        content=`${essayContext?`<div class="hv-review-block hv-review-rich">${hvStudentReviewRich(essayContext,assignment)}</div>`:''}<div class="hv-review-rich">${hvStudentReviewRich(q.questionText||'Câu tự luận',assignment)}</div><div class="hv-review-block"><b>Bài làm của em:</b><div class="hv-review-rich" style="margin-top:7px;white-space:pre-wrap">${hvStudentReviewRich(essay||'Chưa có nội dung bài làm.',assignment)}</div></div>${teacherScore}${feedback}`;
    }
    const typeLabel=kind==='mcq'?'Phần I · Trắc nghiệm':kind==='tf_group'?'Phần II · Đúng/Sai':kind==='short'?'Phần III · Trả lời ngắn':'Phần IV · Tự luận';
    return `<article class="hv-review-card" data-review-card data-review-kind="${hvStudentReviewEscape(kind)}" data-review-wrong="${wrong?'true':correct===null?'unknown':'false'}"><div class="hv-review-card-head"><div style="min-width:0;flex:1"><div class="hv-review-muted" style="font-weight:900;color:#0b8195;margin-bottom:4px">${typeLabel}</div><div class="hv-review-qtitle">${kind==='tf_group'?'Câu '+(index+1):'Câu '+(index+1)}</div></div>${kind==='essay'?'<span class="hv-review-result">Tự luận</span>':resultBadge}</div>${content}${points}</article>`;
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
    const cards=items.map((q,i)=>hvStudentReviewCard(q,i,assignment,data,reviewSubmission));
    essays.forEach((q,i)=>cards.push(hvStudentReviewCard(Object.assign({type:'essay'},q),items.length+i,assignment,data,reviewSubmission)));
    const incorrect=items.reduce((n,q)=>n+(Array.isArray(q.statements)?q.statements.filter(st=>st.correct===false).length:(q.correct===false?1:0)),0);
    const summaryScore=scoreVisible?`<div><div style="font-size:28px;font-weight:950;color:#08765f">${Number(data.score).toFixed(2)}<span style="font-size:13px;color:#6a8290"> / 10</span></div><div class="hv-review-muted">Điểm đã được giáo viên công bố</div></div>`:`<div><div style="font-size:17px;font-weight:900;color:#8a5a11">Giáo viên đang ẩn điểm</div><div class="hv-review-muted">${data.status==='PENDING_ESSAY'?'Đã chấm phần khách quan; đang chờ giáo viên chấm tự luận.':'Điểm sẽ hiển thị khi chính sách công bố cho phép.'}</div></div>`;
    const answerNote=data.answers_visible===true?'Đáp án đúng và lời giải được mở theo cấu hình đề.':'Đáp án đúng đang được ẩn theo cấu hình đề.';
    const statLine=data.answers_visible===true?`<div class="hv-review-muted">${incorrect} câu/ý chưa đúng được công bố · ${items.length+essays.length} nhóm câu</div>`:`<div class="hv-review-muted">${items.length+essays.length} nhóm câu · ${answerNote}</div>`;
    body.innerHTML=`<div class="hv-review-inner"><section class="hv-review-summary">${summaryScore}<div style="text-align:right"><div style="font-size:12px;font-weight:900;color:#33586a">${hvStudentReviewEscape(data.status||'')}</div>${statLine}<div class="hv-review-muted">${hvStudentReviewEscape(reviewSubmission&&(reviewSubmission.time||reviewSubmission.createdAt)||local&&(local.time||local.createdAt)||'')}</div></div></section><nav class="hv-review-tabs" aria-label="Lọc câu hỏi"><button type="button" class="hv-review-tab" data-review-filter="all" aria-pressed="true">Tất cả</button><button type="button" class="hv-review-tab" data-review-filter="mcq" aria-pressed="false">Trắc nghiệm</button><button type="button" class="hv-review-tab" data-review-filter="tf_group" aria-pressed="false">Đúng/Sai</button><button type="button" class="hv-review-tab" data-review-filter="short" aria-pressed="false">Trả lời ngắn</button><button type="button" class="hv-review-tab" data-review-filter="wrong" aria-pressed="false">Câu làm sai</button></nav><div id="hvStudentReviewCards">${cards.join('')||'<div class="hv-review-card">Bài thi đã được lưu. Chưa có câu hỏi tự động để hiển thị chi tiết.</div>'}</div><div id="hvStudentReviewFilterEmpty" class="hv-review-card hv-review-muted" hidden></div><div class="hv-review-actions"><button type="button" class="hv-review-back" data-review-back>← Quay lại danh sách bài nộp</button></div></div>`;
    hvStudentReviewCurrentAssignment=assignment||null;hvStudentReviewSetFilter('all');
    // Render inline image tokens and KaTeX immediately after the result DOM is attached.
    if(typeof window.hvStudentRenderRichMedia==='function'){
        try{window.hvStudentRenderRichMedia(body,assignment||{});}catch(mediaError){console.warn('[PhysicsHub] Review rich-media render failed',mediaError);}
    }else if(typeof window.hvRenderExamMath==='function'){
        try{window.hvRenderExamMath(body);}catch(_){}
    }
    return true;
}
async function hvStudentLoadExamResult(submissionId){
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
window.hvStudentLoadExamResult=hvStudentLoadExamResult;window.hvStudentCloseExamReview=hvStudentCloseExamReview;window.hvStudentReviewSetFilter=hvStudentReviewSetFilter;
function hvClearStudentAssignmentContext(){try{if(typeof currentAssignmentContext!=='undefined')currentAssignmentContext=null;}catch(_){}window.currentAssignmentContext=null;}
function cancelAssignmentContext(){document.getElementById('currentAssignmentBanner').classList.add('hidden');document.getElementById('submitTopic').value='';if(document.getElementById('submitContent'))document.getElementById('submitContent').value='';if(document.getElementById('submitContentNormal'))document.getElementById('submitContentNormal').value='';pendingAttachments=[];renderAttachmentList();updateWordCount();updateWordCount2();if (typeof resetAntiCheatLog==='function') resetAntiCheatLog();}
function discardAssignmentContext(){cancelAssignmentContext();hvClearStudentAssignmentContext();}
window.hvClearStudentAssignmentContext=hvClearStudentAssignmentContext;window.discardAssignmentContext=discardAssignmentContext;
function startSubmitFromAssignment(id){const a=assignmentsData.find(x=>x.id===id);if(!a)return;if (typeof resetAntiCheatLog==='function') resetAntiCheatLog();currentAssignmentContext=id;document.getElementById('submitTypeText').value=a.type;document.getElementById('submitTopic').value=a.topic;if(document.getElementById('submitContent'))document.getElementById('submitContent').value='';if(document.getElementById('submitContentNormal'))document.getElementById('submitContentNormal').value='';document.getElementById('currentAssignmentBanner').classList.remove('hidden');document.getElementById('bannerAssignmentTitle').innerText=a.title;document.getElementById('bannerAssignmentDeadline').innerText=`Hạn: ${formatDeadline(a.deadline)}`;switchTab('submit');showToast('Đã mở trang giấy!','success');}
function renderStudentAssignmentsFiltered(){ const clsId=currentClassIdForUser; const hero=document.getElementById('studentHomeHero'); if(hero){hero.classList.toggle('hidden',!isStudentRole());if(isStudentRole()){const st=studentsData.find(s=>s.id===currentUser.studentId);const cl=getClassById(currentClassIdForUser);const subs=submissionsData.filter(s=>s.studentName===currentUser.name);const pending=assignmentsData.filter(a=>a.classId===currentClassIdForUser&&!subs.some(sub=>sub.assignmentId===a.id)).length;const tbm=st?.tbm||0;document.getElementById('studentHeroName').innerText=currentUser.name;document.getElementById('studentHeroMeta').innerText=`Lớp ${cl?.name||'—'} • ${pending} bài chưa làm.`;document.getElementById('studentProgressScore').innerText=tbm.toFixed(1);document.getElementById('studentProgressRing').style.strokeDashoffset=(364.4*(1-Math.min(tbm/10,1))).toFixed(1);}} if(!clsId){document.getElementById('assignmentsGrid').innerHTML='<div class="col-span-full glass-card rounded-3xl p-12 text-center"><h3 class="font-bold">Chưa vào lớp.</h3></div>';return;} const cls=getClassById(clsId); document.getElementById('assignmentsSubtitleText').innerText=`Bài tập lớp ${cls?.name||''} — GV ${getTeacherName(cls?.teacherCode||'')}`; document.getElementById('assignmentsTitleText').innerText='Bài tập lớp em'; document.getElementById('teacherAssignmentActions').style.display='none'; document.getElementById('assignmentStatsRow').style.display='none'; document.getElementById('teacherAssignmentsView').classList.add('hidden'); const filtered=assignmentsData.filter(a=>a.classId===clsId).sort((a,b)=>new Date(b.createdAt||0)-new Date(a.createdAt||0)); const grid=document.getElementById('assignmentsGrid'); if(!filtered.length){grid.innerHTML='<div class="col-span-full glass-card rounded-3xl p-12 text-center"><h3 class="font-bold">Lớp em chưa có bài tập.</h3></div>';return;} grid.innerHTML=filtered.map(a=>{const st=computeDeadlineStatus(a.deadline);const mine=submissionsData.find(s=>s.assignmentId===a.id&&s.studentName===currentUser.name);return `<div class="profile-card p-5 space-y-3 flex flex-col ${st.code==='URGENT'?'urgent-deadline':''}"><div class="flex justify-between items-start gap-2"><span class="bg-red-50 text-cyan-800 border border-cyan-200 text-[10px] font-extrabold px-2 py-0.5 rounded-lg uppercase">${a.type}</span><span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${st.code==='EXPIRED'?'bg-paper-100 text-ink-500 border-ink-100':st.code==='URGENT'?'bg-rose-100 text-rose-700 border-rose-200':'bg-emerald-100 text-emerald-700 border-emerald-200'}">${st.label}</span></div><h3 class="font-black text-base leading-tight">${escapeHtml(a.title)}</h3><p class="text-xs text-ink-600 italic">${escapeHtml(a.topic)}</p>${a.answerKey?'<p class="text-[10px] font-bold text-emerald-700 bg-emerald-50 inline-block px-2 py-0.5 rounded-full"><i class="fa-solid fa-key mr-1"></i>GV đã đưa đáp án</p>':''}<div class="space-y-1 pt-2 border-t border-ink-100 text-[11px]"><div><i class="fa-solid fa-calendar-day text-cyan-600 w-4"></i> ${formatDeadline(a.deadline)}</div><div><i class="fa-solid fa-hourglass-half text-amber-500 w-4"></i> ${formatCountdown(a.deadline)}</div><div><i class="fa-solid fa-paper-plane text-blue-500 w-4"></i> Giao lúc ${formatCreated(a.createdAt)} <span class="hv-ago" data-ts="${hvParseDate(a.createdAt)||''}">(${hvAgo(a.createdAt)})</span></div></div>${hvAsgBadges(a)}${mine?`<div class="bg-emerald-50 border border-emerald-200 rounded-lg p-2 flex items-center gap-2 mt-2"><i class="fa-solid fa-check-circle text-emerald-600"></i><div class="text-[11px] font-bold text-emerald-700">Đã nộp — ${mine.status==='GRADED'?(mine.examScoreVisible===true&&mine.score!=null?'Điểm: '+mine.score:'Đã chấm'):mine.status==='PENDING_ESSAY'?'Chờ chấm tự luận':'Đã nộp'}</div></div>`:`<button onclick="startSubmitFromAssignment('${a.id}')" class="btn-primary text-xs font-bold py-2 rounded-lg mt-2"><i class="fa-solid fa-calculator mr-1"></i>${a.timeLimit>0?'Bắt đầu làm bài':'Làm bài'}</button>`}</div>`;}).join(''); }

