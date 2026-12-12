/* ========== STUDENT SUBMIT ========== */
function hvIsQuizAssignment(a){if(!a)return false;const hasQuestions=(Array.isArray(a.mcqs)&&a.mcqs.some(q=>q&&String(q.text||'').trim()))||(Array.isArray(a.tfs)&&a.tfs.some(q=>q&&String(q.text||'').trim()));return !!hasQuestions;}
function hvQuizCleanText(v){
    let s=String(v==null?'':v);
    s=s.replace(/[⟦\[]+\s*HVSTYLE\s*:[^⟧\]]*[⟧\]]+/gi,'').replace(/\[\[?HVSTYLE:[^\]]+\]\]?/gi,'');
    s=s.replace(/\[!b:\$([\s\S]*?)\$\]/gi,'$1').replace(/\[!i:\$([\s\S]*?)\$\]/gi,'$1').replace(/\[!u:\$([\s\S]*?)\$\]/gi,'$1');
    s=s.replace(/\[!m:\$((?:math_?type|mathtype)_?\d+)\$\]/gi,'〔công thức〕').replace(/\[!m:\$([\s\S]*?)\$\]/gi,'$1');
    s=s.replace(/\[(?:img|image)_?\d+\]/gi,'〔hình minh họa〕');
    return s.replace(/\[HVSTYLE:[^\]]+\]/gi,'').replace(/[ \t]{2,}/g,' ').replace(/\s+\n/g,'\n').trim();
}
var hvQuizSignedSourceImages=Object.create(null);
async function hvQuizLoadSourceImages(a){
    const refs=a&&a.sourceImageRefs&&typeof a.sourceImageRefs==='object'?a.sourceImageRefs:{};
    if(!SupabaseDB.client)return;
    for(const [id,path] of Object.entries(refs)){
        const key=String(a.id)+'|'+String(id),cached=hvQuizSignedSourceImages[key];
        if(cached&&cached.expires>Date.now()+15000)continue;
        try{const {data,error}=await SupabaseDB.client.storage.from('assessment-files').createSignedUrl(String(path),300);if(!error&&data?.signedUrl)hvQuizSignedSourceImages[key]={url:data.signedUrl,expires:Date.now()+270000};}catch(_){}
    }
}
function hvQuizRichHTML(value,a){
    const raw=String(value==null?'':value),clean=hvQuizCleanText(raw),refs=a&&a.sourceImageRefs||{};let out='',last=0,m;const re=/\[img:\$([^$]+)\$\]/gi;
    while((m=re.exec(clean))){out+=escapeHtml(clean.slice(last,m.index)).replace(/\n/g,'<br>');const key=String(a&&a.id||'')+'|'+m[1],signed=hvQuizSignedSourceImages[key];
        if(signed?.url)out+='<img src="'+escapeHtml(signed.url)+'" alt="Hình trong đề" loading="lazy" style="display:block;max-width:100%;max-height:420px;object-fit:contain;margin:8px auto;border-radius:9px">';
        else out+='<span class="text-xs text-amber-700">〔Hình minh họa không tải được〕</span>';last=re.lastIndex;
    }
    out+=escapeHtml(clean.slice(last)).replace(/\n/g,'<br>');return out;
}
var hvQuizTimerInterval=null,hvQuizTimerDeadline=0;
function hvQuizStopTimer(){if(hvQuizTimerInterval){clearInterval(hvQuizTimerInterval);hvQuizTimerInterval=null;}hvQuizTimerDeadline=0;}
function hvQuizStartTimer(a){
    hvQuizStopTimer();const el=document.getElementById('hvQuizTimer');
    const minutes=Math.max(0,Number(a&&a.timeLimit)||0);
    if(!el)return;if(!minutes){el.classList.add('hidden');el.textContent='';return;}
    el.classList.remove('hidden');const key='hv_quiz_deadline_'+String(a.id)+'_'+String(currentUser&&currentUser.studentId||'student');
    let deadline=0;try{deadline=Number(sessionStorage.getItem(key)||0);}catch(_){}
    if(!deadline||!Number.isFinite(deadline)){deadline=Date.now()+minutes*60000;try{sessionStorage.setItem(key,String(deadline));}catch(_){}}
    hvQuizTimerDeadline=deadline;
    const tick=()=>{const left=Math.max(0,hvQuizTimerDeadline-Date.now()),sec=Math.ceil(left/1000),m=Math.floor(sec/60),r=sec%60;el.textContent=String(m).padStart(2,'0')+':'+String(r).padStart(2,'0');el.classList.toggle('is-urgent',left<=60000);if(left<=0){hvQuizStopTimer();showToast('Đã hết thời gian. Hệ thống đang tự nộp bài.','warning');handleStudentSubmitHomework({preventDefault(){}});}};
    tick();if(hvQuizTimerDeadline>Date.now())hvQuizTimerInterval=setInterval(tick,1000);
}
function prepareStudentSubmit(){
    if(!isStudentRole())return;
    const cls=getClassById(currentClassIdForUser),a=currentAssignmentContext?assignmentsData.find(x=>x.id===currentAssignmentContext):null;
    document.getElementById('submitStudentName').value=currentUser.name||'';
    document.getElementById('submitStudentClassText').value=cls?cls.name:'—';
    document.getElementById('submitTypeText').value=a?(hvIsQuizAssignment(a)?'Bài kiểm tra trắc nghiệm':(a.type||'Tự luận')):'Tự luận';
    const pageTitle=document.getElementById('submitHeaderTitle');if(pageTitle)pageTitle.innerHTML=hvIsQuizAssignment(a)?'<i class="fa-solid fa-list-check text-cyan-600"></i> Phòng làm bài kiểm tra':'<i class="fa-solid fa-calculator text-emerald-500"></i> Nộp lời giải';
    const quiz=document.getElementById('hvQuizAttempt');
    const isQuiz=hvIsQuizAssignment(a);
    if(quiz)quiz.classList.toggle('hidden',!isQuiz);
    document.getElementById('mcqArea').classList.add('hidden');document.getElementById('tfArea').classList.add('hidden');
    if(isQuiz){
        const objectiveCount=hvQuizQuestionRefs(a).length;if(!objectiveCount){if(quiz)quiz.classList.add('hidden');showToast('Bài kiểm tra chưa có câu hỏi trắc nghiệm hợp lệ. Hãy báo giáo viên kiểm tra đề.', 'error');document.getElementById('normalView').classList.remove('hidden');document.getElementById('splitView').classList.add('hidden');return;}
        document.getElementById('normalView').classList.add('hidden');document.getElementById('splitView').classList.add('hidden');
        document.getElementById('hvFocusBar')?.classList.add('hidden');document.getElementById('hvWorkBar')?.classList.add('hidden');
        const banner=document.getElementById('currentAssignmentBanner');if(banner)banner.classList.remove('hidden');
        renderHVQuizAttempt(a);hvQuizLoadSourceImages(a).then(()=>{if(hvQuizCurrentAssignmentId===a.id)renderHVQuizAttempt(a);});hvQuizStartTimer(a);renderMySubmissionsList();return;
    }
    if(quiz)quiz.classList.add('hidden');hvQuizStopTimer();const timer=document.getElementById('hvQuizTimer');if(timer){timer.classList.add('hidden');timer.classList.remove('is-urgent');}
    document.getElementById('hvFocusBar')?.classList.remove('hidden');
    if(currentAssignmentContext){
        if(a?.readingPassage&&a.readingPassage.trim()){
            document.getElementById('splitView').classList.remove('hidden');document.getElementById('normalView').classList.add('hidden');
            document.getElementById('readingPassageContent').textContent=a.readingPassage;
            const oldVal=document.getElementById('submitContentNormal')?.value||'';const newTA=document.getElementById('submitContent');if(newTA&&oldVal)newTA.value=oldVal;
        }else{document.getElementById('splitView').classList.add('hidden');document.getElementById('normalView').classList.remove('hidden');}
    }else{document.getElementById('splitView').classList.add('hidden');document.getElementById('normalView').classList.remove('hidden');}
    renderMySubmissionsList();renderAttachmentList();
}
var hvQuizCurrentAssignmentId=null;
function hvQuizQuestionRefs(a){return [...(a.mcqs||[]).map((q,i)=>({kind:'mcq',index:i,label:'Câu '+(i+1),text:q.text||''})),...(a.tfs||[]).map((q,i)=>({kind:'tf',index:i,label:'Đ/S '+(i+1),text:q.text||''}))];}
function hvQuizInputName(kind,index){return kind==='mcq'?'mcq-'+index:'tf-'+index;}
function hvQuizIsAnswered(ref){return !!document.querySelector(`input[name="${hvQuizInputName(ref.kind,ref.index)}"]:checked`);}
function hvQuizUpdateSheet(){
    const a=assignmentsData.find(x=>x.id===hvQuizCurrentAssignmentId);if(!a)return;const refs=hvQuizQuestionRefs(a),answered=refs.filter(hvQuizIsAnswered).length;
    const count=document.getElementById('hvQuizAnsweredCount'),remaining=document.getElementById('hvQuizRemainingText');if(count)count.textContent=answered+'/'+refs.length;if(remaining)remaining.textContent='Còn '+(refs.length-answered)+' câu chưa trả lời';
    const sheet=document.getElementById('hvQuizAnswerSheet');if(sheet){sheet.innerHTML=refs.map((ref,i)=>`<button type="button" class="hv-quiz-answer-chip ${hvQuizIsAnswered(ref)?'is-answered':''}" onclick="hvQuizGoToQuestion(${i})" aria-label="Đi tới ${ref.label}">${i+1}</button>`).join('');}
}
function hvQuizGoToQuestion(i){const el=document.getElementById('hvQuizQuestion-'+i);if(el)el.scrollIntoView({behavior:'smooth',block:'center'});document.querySelectorAll('.hv-quiz-answer-chip').forEach((b,n)=>b.classList.toggle('is-current',n===i));}
function hvRenderQuizQuestion(ref,displayIndex){
    const a=assignmentsData.find(x=>x.id===hvQuizCurrentAssignmentId);if(!a)return '';const q=ref.kind==='mcq'?a.mcqs[ref.index]:a.tfs[ref.index],name=hvQuizInputName(ref.kind,ref.index);if(!q)return '';
    if(ref.kind==='mcq'){
        const opts=(q.options||[]).map((x,j)=>({text:String(x||''),index:j})).filter(x=>x.text.trim());
        return `<article id="hvQuizQuestion-${displayIndex}" class="hv-quiz-question-card"><div class="hv-quiz-question-top"><span class="hv-quiz-question-number">Câu ${displayIndex+1}</span><span class="hv-quiz-points">${Number(q.points)||1} điểm</span></div><div class="hv-quiz-question-text">${hvQuizRichHTML(q.text||'',a)}</div><div class="hv-quiz-options">${opts.map((o,j)=>`<label class="hv-quiz-option"><input type="${q.multipleCorrect?'checkbox':'radio'}" name="${name}" value="${o.index}" onchange="hvQuizUpdateSheet()"><span class="hv-quiz-option-letter">${String.fromCharCode(65+o.index)}</span><span class="hv-quiz-option-content">${hvQuizRichHTML(o.text,a)}</span><i class="fa-solid fa-check hv-quiz-option-check"></i></label>`).join('')}</div>${q.multipleCorrect?'<p class="hv-quiz-question-hint">Câu này có thể chọn nhiều phương án.</p>':''}</article>`;
    }
    return `<article id="hvQuizQuestion-${displayIndex}" class="hv-quiz-question-card"><div class="hv-quiz-question-top"><span class="hv-quiz-question-number">Câu ${displayIndex+1} · Đúng/Sai</span><span class="hv-quiz-points">${Number(q.points)||1} điểm</span></div><div class="hv-quiz-question-text">${hvQuizRichHTML(q.text||'',a)}</div><div class="hv-quiz-options hv-quiz-tf-options"><label class="hv-quiz-option"><input type="radio" name="${name}" value="true" onchange="hvQuizUpdateSheet()"><span class="hv-quiz-option-letter">Đ</span><span class="hv-quiz-option-content">Đúng</span><i class="fa-solid fa-check hv-quiz-option-check"></i></label><label class="hv-quiz-option"><input type="radio" name="${name}" value="false" onchange="hvQuizUpdateSheet()"><span class="hv-quiz-option-letter">S</span><span class="hv-quiz-option-content">Sai</span><i class="fa-solid fa-check hv-quiz-option-check"></i></label></div></article>`;
}
function renderHVQuizAttempt(a){
    if(!a)return;hvQuizCurrentAssignmentId=a.id;const box=document.getElementById('hvQuizQuestionList'),title=document.getElementById('hvQuizAttemptTitle'),meta=document.getElementById('hvQuizAttemptMeta');if(!box)return;
    if(title)title.textContent=a.title||'Bài kiểm tra';if(meta)meta.textContent=(getClassLabel(a.classId)||'')+' · Hạn nộp '+formatDeadline(a.deadline)+' · '+(a.timeLimit>0?a.timeLimit+' phút':'Không giới hạn thời gian');
    const refs=hvQuizQuestionRefs(a);box.innerHTML=refs.map((ref,i)=>hvRenderQuizQuestion(ref,i)).join('')||'<p class="p-6 text-center text-sm text-ink-500">Đề này chưa có câu hỏi trắc nghiệm.</p>';
    hvQuizUpdateSheet();if(typeof hvRenderExamMath==='function')hvRenderExamMath(box);
}
function hvConfirmQuizSubmit(){const a=assignmentsData.find(x=>x.id===hvQuizCurrentAssignmentId);if(!a)return;const refs=hvQuizQuestionRefs(a),missing=refs.filter(r=>!hvQuizIsAnswered(r)).length;const msg=missing?'Còn '+missing+' câu chưa trả lời. Em vẫn muốn nộp bài?':'Em đã trả lời tất cả câu hỏi. Xác nhận nộp bài?';const submit=()=>handleStudentSubmitHomework({preventDefault(){}});if(typeof showConfirm==='function')showConfirm('Nộp bài kiểm tra',msg,submit);else if(confirm(msg))submit();}
function renderMCQForStudent(mcqs){const a=document.getElementById('mcqArea');a.classList.remove('hidden');a.innerHTML=`<h3 class="font-bold text-sm flex items-center gap-2"><i class="fa-solid fa-list-check text-cyan-700"></i> Trắc nghiệm</h3>`+mcqs.map((q,i)=>`<div class="bg-paper-50 rounded-xl p-4 border border-ink-100 space-y-2"><p class="font-bold text-sm">Câu ${i+1}: ${escapeHtml(q.text)}</p><div class="grid grid-cols-1 md:grid-cols-2 gap-2">${q.options.map((o,j)=>`<label class="flex items-center gap-2 p-2 bg-white border border-ink-100 rounded-lg cursor-pointer"><input type="radio" name="mcq-${i}" value="${j}" class="accent-red-600"><span class="text-xs">${String.fromCharCode(65+j)}. ${escapeHtml(hvQuizCleanText(o))}</span></label>`).join('')}</div></div>`).join('');}
function renderTFForStudent(tfs){const a=document.getElementById('tfArea');a.classList.remove('hidden');a.innerHTML=`<h3 class="font-bold text-sm flex items-center gap-2"><i class="fa-solid fa-circle-check text-amber-600"></i> Đúng / Sai</h3>`+tfs.map((q,i)=>`<div class="bg-amber-50/60 rounded-xl p-4 border border-amber-100 space-y-2"><p class="font-bold text-sm">Câu ${i+1}: ${escapeHtml(q.text)}</p><div class="flex gap-3"><label class="flex items-center gap-2 p-2 bg-white border border-ink-100 rounded-lg cursor-pointer"><input type="radio" name="tf-${i}" value="true" class="accent-emerald-600"><span class="text-xs font-bold text-emerald-700">Đúng</span></label><label class="flex items-center gap-2 p-2 bg-white border border-ink-100 rounded-lg cursor-pointer"><input type="radio" name="tf-${i}" value="false" class="accent-rose-600"><span class="text-xs font-bold text-rose-700">Sai</span></label></div></div>`).join('');}
function handleAttachmentSelect(e){Array.from(e.target.files||[]).forEach(f=>{const r=new FileReader();r.onload=()=>{pendingAttachments.push({name:f.name,type:f.type||'application/octet-stream',size:f.size,dataUrl:r.result});renderAttachmentList();};r.readAsDataURL(f);});e.target.value='';}
function renderAttachmentList(){const c=document.getElementById('attachmentList');if(!c)return;if(!pendingAttachments.length){c.innerHTML='<p class="text-[10px] text-ink-400 italic">Chưa có tệp.</p>';return;}c.innerHTML=pendingAttachments.map((a,i)=>{const img=(a.type||'').startsWith('image/');return `<div style="display:flex;align-items:center;gap:8px;padding:8px;background:rgba(255,255,255,.8);border:1px solid rgba(31,29,26,.08);border-radius:10px;font-size:11px;"><img src="${img?a.dataUrl:''}" style="width:40px;height:40px;border-radius:8px;object-fit:cover;${img?'':'display:none'}"><div style="${img?'display:none':''};width:40px;height:40px;border-radius:8px;background:#fee2e2;display:flex;align-items:center;justify-content:center;color:#0891b2;"><i class="fa-solid fa-file"></i></div><div style="flex:1;min-width:0;"><p style="font-weight:700;" class="truncate">${escapeHtml(a.name)}</p><p style="font-size:10px;color:#b8b3ab;">${(a.size/1024).toFixed(1)} KB</p></div><button onclick="removeAttachment(${i})" style="color:#b8b3ab;padding:4px;background:none;border:none;cursor:pointer;"><i class="fa-solid fa-xmark"></i></button></div>`;}).join('');}
function removeAttachment(i){pendingAttachments.splice(i,1);renderAttachmentList();}
function updateWordCount(){const ta=document.getElementById('submitContent');if(!ta)return;const c=ta.value;const w=c.trim()?c.trim().split(/\s+/).length:0;const el=document.getElementById('wordCountLabel');if(el)el.innerText=`${w} từ • ${c.length} ký tự`;}
function updateWordCount2(){const ta=document.getElementById('submitContentNormal');if(!ta)return;const c=ta.value;const w=c.trim()?c.trim().split(/\s+/).length:0;const el=document.getElementById('wordCountLabel2');if(el)el.innerText=`${w} từ • ${c.length} ký tự`;}
function renderMCQForStudent(mcqs){const a=document.getElementById('mcqArea');a.classList.remove('hidden');a.innerHTML=`<h3 class="font-bold text-sm flex items-center gap-2"><i class="fa-solid fa-list-check text-cyan-700"></i> Trắc nghiệm</h3>`+mcqs.map((q,i)=>`<div class="bg-paper-50 rounded-xl p-4 border border-ink-100 space-y-2"><p class="font-bold text-sm">Câu ${i+1}: ${escapeHtml(q.text)}</p><div class="grid grid-cols-1 md:grid-cols-2 gap-2">${q.options.map((o,j)=>`<label class="flex items-center gap-2 p-2 bg-white border border-ink-100 rounded-lg cursor-pointer"><input type="radio" name="mcq-${i}" value="${j}" class="accent-red-600"><span class="text-xs">${String.fromCharCode(65+j)}. ${escapeHtml(hvQuizCleanText(o))}</span></label>`).join('')}</div></div>`).join('');}
function renderTFForStudent(tfs){const a=document.getElementById('tfArea');a.classList.remove('hidden');a.innerHTML=`<h3 class="font-bold text-sm flex items-center gap-2"><i class="fa-solid fa-circle-check text-amber-600"></i> Đúng / Sai</h3>`+tfs.map((q,i)=>`<div class="bg-amber-50/60 rounded-xl p-4 border border-amber-100 space-y-2"><p class="font-bold text-sm">Câu ${i+1}: ${escapeHtml(q.text)}</p><div class="flex gap-3"><label class="flex items-center gap-2 p-2 bg-white border border-ink-100 rounded-lg cursor-pointer"><input type="radio" name="tf-${i}" value="true" class="accent-emerald-600"><span class="text-xs font-bold text-emerald-700">Đúng</span></label><label class="flex items-center gap-2 p-2 bg-white border border-ink-100 rounded-lg cursor-pointer"><input type="radio" name="tf-${i}" value="false" class="accent-rose-600"><span class="text-xs font-bold text-rose-700">Sai</span></label></div></div>`).join('');}
async function handleStudentSubmitHomework(e){
    e.preventDefault();
    if(!isStudentRole())return;
    const name=currentUser.name,classId=currentClassIdForUser;
    const type=document.getElementById('submitTypeText').value;
    const topic=document.getElementById('submitTopic').value.trim();
    const splitActive = !document.getElementById('splitView').classList.contains('hidden');
    const content = splitActive ? (document.getElementById('submitContent')?.value||'').trim() : (document.getElementById('submitContentNormal')?.value||'').trim();
    const activeAssignment=currentAssignmentContext?assignmentsData.find(x=>x.id===currentAssignmentContext):null;
    const quizMode=hvIsQuizAssignment(activeAssignment);
    const needText=!currentAssignmentContext||(!quizMode&&['Tự luận KHTN','Bài tập định lượng','Tự luận','Phân tích hiện tượng'].includes(type));
    if(needText&&content.length<30&&pendingAttachments.length===0&&!window.__hvForceSubmit){showToast('Bài quá ngắn!','error');return;}
    const mcqAnswers={};
    if(currentAssignmentContext){
        const a=assignmentsData.find(x=>x.id===currentAssignmentContext);
        if(a?.mcqs)a.mcqs.forEach((q,i)=>{const els=Array.from(document.querySelectorAll(`input[name="mcq-${i}"]:checked`));const vals=els.map(el=>parseInt(el.value,10)).filter(Number.isInteger);mcqAnswers[i]=q.multipleCorrect?vals:(vals.length?vals[0]:null);});
        if(a?.tfs)a.tfs.forEach((q,i)=>{const el=document.querySelector(`input[name="tf-${i}"]:checked`);mcqAnswers['tf_'+i]=el?(el.value==='true'):null;});
    }
    const assignmentTeacherCode=activeAssignment&&(activeAssignment.teacherCode||activeAssignment.teacher_code)||getClassById(classId)?.teacherCode||null;
    const newSub={id:'SUB_'+Date.now(),studentId:currentUser.studentId||null,studentName:name,classId,teacherCode:assignmentTeacherCode,type,topic,content,attachments:pendingAttachments.slice(),mcqAnswers,time:nowStr(),status:'UNGRADED',score:null,comment:'',assignmentId:currentAssignmentContext,isLate:false,parentViewScore:false};
    if (typeof submitActivityLog!=='undefined') { submitActivityLog.endTime=Date.now(); newSub.antiCheatLog=JSON.parse(JSON.stringify(submitActivityLog)); newSub.plagiarism=checkPlagiarism(newSub); }
    const okSub = await SupabaseDB.commit(async function(){
        if(currentUser?.sessionToken&&!currentUser?.authId){
            const { error } = await SupabaseDB.client.rpc('hv_student_submit', {
                p_token: currentUser.sessionToken,
                p_payload: {
                    id: newSub.id, assignment_id: newSub.assignmentId,
                    content: newSub.content, type: newSub.type,
                    topic: newSub.topic, attachments: newSub.attachments,
                    student_id: newSub.studentId, student_name: currentUser.name,
                    teacher_code:newSub.teacherCode, mcqAnswers:newSub.mcqAnswers,
                    class_id: currentClassIdForUser
                }
            });
            if(error) throw error;
        } else {
            await SupabaseDB.upsert('submissions', SupabaseDB.row.submissions(newSub));
        }
    });
    if(!okSub) return;
    hvQuizStopTimer();try{sessionStorage.removeItem('hv_quiz_deadline_'+String(currentAssignmentContext)+'_'+String(currentUser&&currentUser.studentId||'student'));}catch(_){}
    submissionsData.unshift(newSub);saveLocalData();
    broadcastRT('submission_new',{id:newSub.id});
    try{hvDraftClear(currentAssignmentContext);hvWLEnd(true);}catch(_){}
    pendingAttachments=[];
    if(document.getElementById('submitContent'))document.getElementById('submitContent').value='';
    if(document.getElementById('submitContentNormal'))document.getElementById('submitContentNormal').value='';
    document.getElementById('submitTopic').value='';
    renderAttachmentList();updateWordCount();updateWordCount2();
    if(currentAssignmentContext)cancelAssignmentContext();
    renderMySubmissionsList();
    showToast('Nộp thành công!','success');
    if(window.confetti)confetti({particleCount:80,spread:80,origin:{y:.7}});
}
function renderMySubmissionsList(){const c=document.getElementById('mySubmissionsList');if(!c||!isStudentRole())return;const mine=submissionsData.filter(s=>s.studentId?String(s.studentId)===String(currentUser.studentId):s.studentName===currentUser.name&&s.classId===currentClassIdForUser);document.getElementById('mySubmissionCount').innerText=`${mine.length} bài`;if(!mine.length){c.innerHTML='<p class="text-xs text-ink-400 italic py-4 text-center">Chưa có bài nộp.</p>';return;}c.innerHTML=mine.map(s=>{const b=s.status==='GRADED'?`<span class="bg-emerald-100 text-emerald-800 text-[10px] font-extrabold px-2 py-0.5 rounded">Đã chấm: ${s.score}/10</span>`:`<span class="bg-amber-100 text-amber-800 text-[10px] font-extrabold px-2 py-0.5 rounded">Chờ chấm</span>`;return `<div class="p-3 bg-paper-50 rounded-xl border border-ink-100 space-y-1.5"><div class="flex justify-between"><span class="text-[10px] font-bold text-cyan-700">${s.type}</span>${b}</div><h5 class="font-bold text-xs truncate">${escapeHtml(s.topic)}</h5><p class="text-[10px] text-ink-400">${s.time}</p>${s.comment?`<p class="text-[11px] text-emerald-700 italic bg-emerald-50 p-2 rounded">"${escapeHtml(s.comment)}"</p>`:''}</div>`;}).join('');}
function cancelAssignmentContext(){hvQuizStopTimer();try{if(currentAssignmentContext)sessionStorage.removeItem('hv_quiz_deadline_'+String(currentAssignmentContext)+'_'+String(currentUser&&currentUser.studentId||'student'));}catch(_){}currentAssignmentContext=null;hvQuizCurrentAssignmentId=null;const h=document.getElementById('submitHeaderTitle');if(h)h.innerHTML='<i class="fa-solid fa-calculator text-emerald-500"></i> Nộp lời giải';document.getElementById('currentAssignmentBanner').classList.add('hidden');document.getElementById('hvQuizAttempt')?.classList.add('hidden');document.getElementById('submitTopic').value='';if(document.getElementById('submitContent'))document.getElementById('submitContent').value='';if(document.getElementById('submitContentNormal'))document.getElementById('submitContentNormal').value='';pendingAttachments=[];renderAttachmentList();updateWordCount();updateWordCount2();if(typeof resetAntiCheatLog==='function')resetAntiCheatLog();}
function startSubmitFromAssignment(id){const a=assignmentsData.find(x=>x.id===id);if(!a)return;if(typeof resetAntiCheatLog==='function')resetAntiCheatLog();currentAssignmentContext=id;document.getElementById('submitTypeText').value=hvIsQuizAssignment(a)?'Bài kiểm tra trắc nghiệm':(a.type||'Tự luận');document.getElementById('submitTopic').value=a.topic||a.title||'Bài tập';if(document.getElementById('submitContent'))document.getElementById('submitContent').value='';if(document.getElementById('submitContentNormal'))document.getElementById('submitContentNormal').value='';document.getElementById('currentAssignmentBanner').classList.remove('hidden');document.getElementById('bannerAssignmentTitle').innerText=a.title||'Bài tập';document.getElementById('bannerAssignmentDeadline').innerText=`Hạn: ${formatDeadline(a.deadline)}`;switchTab('submit');showToast(hvIsQuizAssignment(a)?'Đã mở phòng làm bài trắc nghiệm!':'Đã mở bài tập!','success');}
function renderStudentAssignmentsFiltered(){ const clsId=currentClassIdForUser; const hero=document.getElementById('studentHomeHero'); if(hero){hero.classList.toggle('hidden',!isStudentRole());if(isStudentRole()){const st=studentsData.find(s=>s.id===currentUser.studentId);const cl=getClassById(currentClassIdForUser);const subs=submissionsData.filter(s=>s.studentId?String(s.studentId)===String(currentUser.studentId):s.studentName===currentUser.name&&s.classId===currentClassIdForUser);const pending=assignmentsData.filter(a=>a.classId===currentClassIdForUser&&!subs.some(sub=>sub.assignmentId===a.id)).length;const tbm=st?.tbm||0;document.getElementById('studentHeroName').innerText=currentUser.name;document.getElementById('studentHeroMeta').innerText=`Lớp ${cl?.name||'—'} • ${pending} bài chưa làm.`;document.getElementById('studentProgressScore').innerText=tbm.toFixed(1);document.getElementById('studentProgressRing').style.strokeDashoffset=(364.4*(1-Math.min(tbm/10,1))).toFixed(1);}} if(!clsId){document.getElementById('assignmentsGrid').innerHTML='<div class="col-span-full glass-card rounded-3xl p-12 text-center"><h3 class="font-bold">Chưa vào lớp.</h3></div>';return;} const cls=getClassById(clsId); document.getElementById('assignmentsSubtitleText').innerText=`Bài tập lớp ${cls?.name||''} — GV ${getTeacherName(cls?.teacherCode||'')}`; document.getElementById('assignmentsTitleText').innerText='Bài tập lớp em'; document.getElementById('teacherAssignmentActions').style.display='none'; document.getElementById('assignmentStatsRow').style.display='none'; document.getElementById('teacherAssignmentsView').classList.add('hidden'); const filtered=assignmentsData.filter(a=>a.classId===clsId).sort((a,b)=>new Date(b.createdAt||0)-new Date(a.createdAt||0)); const grid=document.getElementById('assignmentsGrid'); if(!filtered.length){grid.innerHTML='<div class="col-span-full glass-card rounded-3xl p-12 text-center"><h3 class="font-bold">Lớp em chưa có bài tập.</h3></div>';return;} grid.innerHTML=filtered.map(a=>{const st=computeDeadlineStatus(a.deadline);const mine=submissionsData.find(s=>s.assignmentId===a.id&&(s.studentId?String(s.studentId)===String(currentUser.studentId):s.studentName===currentUser.name&&s.classId===currentClassIdForUser));return `<div class="profile-card p-5 space-y-3 flex flex-col ${st.code==='URGENT'?'urgent-deadline':''}"><div class="flex justify-between items-start gap-2"><span class="bg-red-50 text-cyan-800 border border-cyan-200 text-[10px] font-extrabold px-2 py-0.5 rounded-lg uppercase">${a.type}</span><span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${st.code==='EXPIRED'?'bg-paper-100 text-ink-500 border-ink-100':st.code==='URGENT'?'bg-rose-100 text-rose-700 border-rose-200':'bg-emerald-100 text-emerald-700 border-emerald-200'}">${st.label}</span></div><h3 class="font-black text-base leading-tight">${escapeHtml(a.title)}</h3><p class="text-xs text-ink-600 italic">${escapeHtml(a.topic)}</p>${hvIsQuizAssignment(a)?'<p class="text-[10px] font-bold text-cyan-700 bg-cyan-50 inline-block px-2 py-0.5 rounded-full"><i class="fa-solid fa-list-check mr-1"></i>Phòng làm bài trắc nghiệm</p>':''}<div class="space-y-1 pt-2 border-t border-ink-100 text-[11px]"><div><i class="fa-solid fa-calendar-day text-cyan-600 w-4"></i> ${formatDeadline(a.deadline)}</div><div><i class="fa-solid fa-hourglass-half text-amber-500 w-4"></i> ${formatCountdown(a.deadline)}</div><div><i class="fa-solid fa-paper-plane text-blue-500 w-4"></i> Giao lúc ${formatCreated(a.createdAt)} <span class="hv-ago" data-ts="${hvParseDate(a.createdAt)||''}">(${hvAgo(a.createdAt)})</span></div></div>${hvAsgBadges(a)}${mine?`<div class="bg-emerald-50 border border-emerald-200 rounded-lg p-2 flex items-center gap-2 mt-2"><i class="fa-solid fa-check-circle text-emerald-600"></i><div class="text-[11px] font-bold text-emerald-700">Đã nộp — ${mine.status==='GRADED'?'Điểm: '+mine.score:'Chờ chấm'}</div></div>`:`<button onclick="startSubmitFromAssignment('${a.id}')" class="btn-primary text-xs font-bold py-2 rounded-lg mt-2"><i class="fa-solid fa-calculator mr-1"></i>${hvIsQuizAssignment(a)?'Bắt đầu làm bài':(a.timeLimit>0?'Bắt đầu làm bài':'Làm bài')}</button>`}</div>`;}).join(''); }

