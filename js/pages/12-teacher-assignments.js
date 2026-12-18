/* ========== TEACHER ASSIGNMENTS ========== */
// Defensive declaration for assignment/realtime handlers that also run in isolated tabs.
var classTeachersData = (typeof window !== 'undefined' && Array.isArray(window.classTeachersData)) ? window.classTeachersData : [];
if (typeof window !== 'undefined') window.classTeachersData = classTeachersData;
var hvAssignmentSourceRaw='';
var hvAssignmentInlineImages=[];
var hvAssignmentSourceAST={type:'exam-document',format:'mixed',blocks:[],metadata:{}};
window.HV_ASSIGNMENT_PARSER_BUILD='6.2.5.56-pure-js-ast-parser';
function renderAssignments(){ if(!isTeacherRole())return; const vis=getVisibleClassIds(); let filtered=assignmentsData.filter(a=>vis.includes(a.classId)); filtered.sort((a,b)=>new Date(b.createdAt||0)-new Date(a.createdAt||0)); let open=0,urg=0,exp=0; const all=assignmentsData.filter(a=>vis.includes(a.classId)); all.forEach(a=>{const s=computeDeadlineStatus(a.deadline).code;if(s==='OPEN')open++;else if(s==='URGENT')urg++;else exp++;}); document.getElementById('stat-assign-total').innerText=all.length;document.getElementById('stat-assign-open').innerText=open;document.getElementById('stat-assign-urgent').innerText=urg;document.getElementById('stat-assign-expired').innerText=exp; renderTeacherStudentStatus(); const grid=document.getElementById('assignmentsGrid'); if(!filtered.length){grid.innerHTML='<div class="col-span-full glass-card rounded-3xl p-12 text-center"><h3 class="font-bold">Chưa có bài.</h3></div>';return;} grid.innerHTML=filtered.map(a=>{const st=computeDeadlineStatus(a.deadline);const subm=submissionsData.filter(s=>s.assignmentId===a.id).length;const total=getStudentsByClass(a.classId).length;const pct=total?Math.round((subm/total)*100):0;return `<div class="profile-card p-5 space-y-3 flex flex-col ${st.code==='URGENT'?'urgent-deadline':''}"><div class="flex justify-between items-start gap-2"><span class="bg-red-50 text-cyan-800 border border-cyan-200 text-[10px] font-extrabold px-2 py-0.5 rounded-lg uppercase">${a.type}</span><span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${st.code==='EXPIRED'?'bg-paper-100 text-ink-500':st.code==='URGENT'?'bg-rose-100 text-rose-700':'bg-emerald-100 text-emerald-700'}">${st.label}</span></div><h3 class="font-black text-base leading-tight">${escapeHtml(a.title)}</h3><p class="text-xs text-ink-600 italic">${escapeHtml(a.topic)}</p>${a.answerKey?'<p class="text-[10px] font-bold text-emerald-700 bg-emerald-50 inline-block px-2 py-0.5 rounded-full"><i class="fa-solid fa-key mr-1"></i>Đã có đáp án GV</p>':''}<div class="space-y-1 pt-2 border-t border-ink-100 text-[11px]"><div><i class="fa-solid fa-calendar-day text-cyan-600 w-4"></i> ${formatDeadline(a.deadline)}</div><div><i class="fa-solid fa-school text-blue-500 w-4"></i> ${getClassLabel(a.classId)}</div><div><i class="fa-solid fa-paper-plane text-blue-500 w-4"></i> Giao lúc ${formatCreated(a.createdAt)} <span class="hv-ago" data-ts="${hvParseDate(a.createdAt)||''}">(${hvAgo(a.createdAt)})</span></div></div><div class="space-y-1.5 pt-2 border-t border-ink-100"><div class="flex justify-between text-[10px] font-bold"><span>Tiến độ</span><span class="text-cyan-700">${subm}/${total} (${pct}%)</span></div><div class="w-full h-1.5 bg-paper-100 rounded-full overflow-hidden"><div class="h-full bg-gradient-to-r from-red-500 to-emerald-500" style="width:${pct}%"></div></div></div><div class="flex gap-1.5 pt-1"><button onclick="openEditAssignmentModal('${a.id}')" class="flex-1 btn-ghost text-cyan-800 text-[11px] font-bold py-1.5 rounded-lg"><i class="fa-solid fa-pen mr-1"></i>Sửa</button><button onclick="deleteAssignment('${a.id}')" class="bg-rose-50 text-rose-700 text-[11px] font-bold py-1.5 px-2.5 rounded-lg"><i class="fa-solid fa-trash"></i></button></div></div>`;}).join(''); }
function hvSetStudentStatusClassFilter(cid){window.hvStudentStatusClassFilter=String(cid||'ALL');renderTeacherStudentStatus();}
function renderTeacherStudentStatus(){const c=document.getElementById('teacherStudentStatusGrid');if(!c)return;const vis=getVisibleClassIds();const allList=studentsData.filter(s=>vis.includes(s.classId));let activeCid=String(window.hvStudentStatusClassFilter||'ALL');if(activeCid!=='ALL'&&!vis.map(String).includes(activeCid)){activeCid='ALL';window.hvStudentStatusClassFilter='ALL';}const pillsEl=document.getElementById('teacherStudentStatusClassPills');if(pillsEl){const visClasses=(typeof getVisibleClasses==='function'?getVisibleClasses():classesData.filter(x=>vis.includes(x.id)));const pillCls=(cid,label,cnt,onCnt)=>{const act=String(activeCid)===String(cid);return `<button type="button" onclick="hvSetStudentStatusClassFilter('${escapeHtml(String(cid))}')" class="text-[11px] font-bold px-2.5 py-1 rounded-full border transition ${act?'bg-cyan-700 text-white border-cyan-700 shadow-sm':'bg-paper-50 text-ink-600 border-ink-200 hover:border-cyan-400'}">${escapeHtml(label)} <span class="opacity-80">(${onCnt}/${cnt})</span></button>`;};const totalOn=allList.filter(s=>onlineStudents.has(s.id)).length;let pHtml=pillCls('ALL','Tất cả',allList.length,totalOn);visClasses.forEach(cl=>{const sub=allList.filter(s=>String(s.classId)===String(cl.id));const on=sub.filter(s=>onlineStudents.has(s.id)).length;pHtml+=pillCls(cl.id,cl.name||cl.id,sub.length,on);});pillsEl.innerHTML=pHtml;}const list=(activeCid==='ALL'?allList:allList.filter(s=>String(s.classId)===activeCid)).slice().sort((a,b)=>Number(onlineStudents.has(b.id))-Number(onlineStudents.has(a.id)));const onlineCount=list.filter(s=>onlineStudents.has(s.id)).length;const badge=document.getElementById('onlineCountBadge');if(badge)badge.innerText=`${onlineCount}/${list.length} online`;if(!list.length){c.innerHTML='<p class="text-xs italic text-ink-400 col-span-full text-center py-4">Chưa có HS trong lớp này.</p>';return;}c.innerHTML=list.map(s=>{const isOn=onlineStudents.has(s.id);const cls=getClassById(s.classId);const init=(s.name||'').split(' ').map(n=>n[0]).slice(-2).join('').toUpperCase();return `<div class="flex items-center gap-2.5 p-2.5 rounded-xl border transition ${isOn?'bg-emerald-50 border-emerald-200':'bg-paper-50 border-ink-100'}"><div class="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-[11px] shrink-0" style="background:${isOn?'linear-gradient(135deg,#10b981,#059669)':'linear-gradient(135deg,#94a3b8,#64748b)'}">${init}</div><div class="flex-1 min-w-0"><p class="text-xs font-bold truncate">${escapeHtml(s.name)}</p><p class="text-[10px] text-ink-500 truncate">${cls?.name||''} • ${s.id}</p></div><span class="status-badge ${isOn?'online':'offline'}">${isOn?'<span class="online-dot"></span> Online':'<span class="offline-dot"></span> Offline'}</span></div>`;}).join('');}
function onAssignTypeChange(event){
    const typeEl=document.getElementById('assignmentType');if(!typeEl)return;
    const info=hvAssignmentTypeInfo(typeEl.value),mcq=document.getElementById('mcqBuilder'),tf=document.getElementById('tfBuilder'),short=document.getElementById('shortAnswerBuilder');
    if(mcq)mcq.classList.toggle('hidden',!info.mcq);if(tf)tf.classList.toggle('hidden',!info.tf);if(short)short.classList.toggle('hidden',!info.short);
    if(info.mixed&&event&&event.isTrusted&&!window.__hvMixedAutoAnalysis){
      window.__hvMixedAutoAnalysis=true;
      const raw=String(hvAssignmentSourceRaw||document.getElementById('assignmentDescription')?.value||'').trim();
      if(raw){Promise.resolve().then(()=>hvAnalyzeAssignmentSource({auto:true,openWorkspace:true,tables:hvAssignmentSourceTables,images:hvAssignmentSourceImages,warnings:hvAssignmentSourceWarnings})).finally(()=>{window.__hvMixedAutoAnalysis=false;});}
      else{const picker=document.getElementById('assignmentSourceFiles');if(picker){picker.click();setTimeout(()=>{window.__hvMixedAutoAnalysis=false;},1500);}else window.__hvMixedAutoAnalysis=false;}
    }
}
function addMCQ(){mcqList.push({text:'',options:['','','',''],correct:-1,points:1});renderMCQBuilder();}
function addTF(){tfList.push({text:'',correct:null,points:1});renderTFBuilder();}
function hvMCQHasCorrect(q){return Array.isArray(q.correct)?q.correct.length>0:Number.isInteger(q.correct)&&q.correct>=0;}
function addMCQOption(index){const q=mcqList[index];if(!q)return;if(q.options.length>=8){showToast('Mỗi câu tối đa 8 phương án.','info');return;}q.options.push('');renderMCQBuilder();}
function removeMCQOption(index,optionIndex){const q=mcqList[index];if(!q)return;if(q.options.length<=2){showToast('Câu trắc nghiệm cần ít nhất 2 phương án.','info');return;}q.options.splice(optionIndex,1);if(Array.isArray(q.correct))q.correct=q.correct.filter(x=>x!==optionIndex).map(x=>x>optionIndex?x-1:x);else if(q.correct===optionIndex)q.correct=-1;else if(q.correct>optionIndex)q.correct--;q.parserNeedsReview=true;renderMCQBuilder();}
function hvExamConflictPick(mcqIndex,label){
    const q=mcqList[mcqIndex];if(!q||!/^[A-H]$/.test(String(label||'')))return false;
    const index=String(label).charCodeAt(0)-65;if(index<0||index>=q.options.length)return false;
    if(q.multipleCorrect){const set=Array.isArray(q.correct)?q.correct.slice():[];q.correct=set.includes(index)?set.filter(x=>x!==index):set.concat(index);}
    else q.correct=index;
    q.parserNeedsReview=false;q.parserConflicts=[];q.parserWarnings=(q.parserWarnings||[]).filter(x=>x!=='CONFLICT_DETECTED'&&x!=='ANSWER_SOURCE_CONFLICT');
    const parsedQuestion=(window.hvLastParsedExam?.questions||[]).find(x=>x._parserSeq===q.parserSeq);
    if(parsedQuestion){const chosen=Array.isArray(q.correct)?q.correct:[q.correct];parsedQuestion.correct_answers=chosen.filter(Number.isInteger).map(x=>String.fromCharCode(65+x));parsedQuestion.options?.forEach(o=>o.is_correct=parsedQuestion.correct_answers.includes(o.label));parsedQuestion.conflicts=[];parsedQuestion.warnings=(parsedQuestion.warnings||[]).filter(x=>x!=='CONFLICT_DETECTED'&&x!=='ANSWER_SOURCE_CONFLICT');parsedQuestion.answer_status='TEACHER_CONFIRMED';parsedQuestion.answer_source='teacher-override';parsedQuestion.confidence_score=1;parsedQuestion.confidence=1;}
    renderMCQBuilder();showToast('Đã chọn phương án '+label+'. Giáo viên chịu trách nhiệm xác nhận khóa đáp án.','success');return true;
}
window.hvExamConflictPick=hvExamConflictPick;

function renderMCQBuilder(){
    const c=document.getElementById('mcqList');if(!c)return;
    c.innerHTML=mcqList.map((q,i)=>{
      const correct=hvMCQHasCorrect(q);
      const selected=(j)=>Array.isArray(q.correct)?q.correct.includes(j):q.correct===j;
      return `<article class="bg-white p-3 sm:p-4 rounded-xl border ${correct?'border-emerald-200':'border-amber-300'} mb-3 space-y-3 shadow-sm">
        ${q.sharedContext?`<div class="rounded-lg bg-slate-50 p-2 text-[11px] text-ink-600">${hvExamRichHTML(q.sharedContext,hvAssignmentSourceImages)}</div>`:''}
        ${hvExamTableHTML(q.tables,hvAssignmentSourceImages)}
        <div class="flex items-start gap-2"><span class="rounded-lg bg-cyan-100 text-cyan-900 px-2 py-1 text-[10px] font-black shrink-0">CÂU ${i+1}</span><input type="text" value="${escapeHtml(hvExamDisplayText(q.text))}" oninput="mcqList[${i}].text=this.value" placeholder="Nhập nội dung câu hỏi…" class="input-editorial flex-1 min-w-0 px-3 py-2 rounded-lg text-xs"><label class="text-[10px] text-ink-500 shrink-0">Điểm<input type="number" min="0.25" max="10" step="0.25" value="${Number(q.points)||1}" oninput="mcqList[${i}].points=Number(this.value);hvRefreshAssignmentPointsSummary&&hvRefreshAssignmentPointsSummary()" class="input-editorial w-16 px-2 py-2 rounded-lg text-xs"></label><div class="flex items-center gap-1 flex-wrap"><button type="button" onclick="hvInsertBuilderTable('mcq',${i})" title="Chèn bảng số liệu" class="text-cyan-700 p-1.5">▦</button><button type="button" onclick="hvInsertBuilderImage('mcq',${i})" title="Chèn ảnh" class="text-cyan-700 p-1.5">▧</button><button type="button" onclick="hvDuplicateExamBuilder('mcq',${i})" class="text-cyan-700 p-1.5" title="Nhân bản câu">⧉</button><button type="button" onclick="hvMoveExamBuilder('mcq',${i},-1)" class="text-slate-600 p-1.5" title="Di chuyển lên">↑</button><button type="button" onclick="hvMoveExamBuilder('mcq',${i},1)" class="text-slate-600 p-1.5" title="Di chuyển xuống">↓</button><select onchange="hvConvertExamBuilder('mcq',${i},this.value);this.value=''" class="input-editorial text-[9px] px-1 py-1 rounded-md" aria-label="Đổi dạng câu"><option value="">Đổi dạng</option><option value="SHORT_ANSWER">TL ngắn</option><option value="ESSAY">Tự luận</option></select><button type="button" onclick="hvRemoveExamBuilder('mcq',${i})" class="text-rose-600 p-1.5" aria-label="Xóa câu ${i+1}"><i class="fa-solid fa-trash"></i></button></div></div>
        ${/(?:\[img:\$[^$]+\$\]|\$[^$]+\$)/i.test(q.text||'')?`<div class="rounded-lg bg-slate-50 p-2">${hvExamRichHTML(q.text,hvAssignmentSourceImages)}</div>`:''}
        <div class="rounded-lg ${correct?'bg-emerald-50':'bg-amber-50'} px-3 py-2"><b class="text-[11px] ${correct?'text-emerald-800':'text-amber-800'}"><i class="fa-solid ${correct?'fa-circle-check':'fa-circle-exclamation'} mr-1"></i>${correct?'Đã đánh dấu đáp án đúng':'Chưa đánh dấu đáp án đúng'}</b><p class="text-[10px] text-ink-600 mt-0.5">Chọn nút tròn/ô vuông ở đầu phương án đúng bên dưới. ${q.multipleCorrect?'Có thể chọn nhiều đáp án.':'Chọn một đáp án duy nhất.'}</p></div>
        ${q.parserNeedsReview?'<p class="text-[10px] font-bold text-amber-700">Parser chưa chắc chắn hoặc thiếu dấu hiệu đáp án · giáo viên cần kiểm tra.</p>':''}
        ${q.parserWarnings?.length?`<p class="text-[10px] text-ink-500">Ghi chú parser: ${escapeHtml(q.parserWarnings.join(', '))}</p>`:''}
        ${q.parserConflicts?.length?`<div class="rounded-lg border border-rose-200 bg-rose-50 p-2 space-y-2"><b class="text-[10px] text-rose-800">XUNG ĐỘT NGUỒN ĐÁP ÁN</b><p class="text-[10px] text-rose-700">Bảng đáp án và dấu hiệu định dạng không thống nhất. Chọn phương án sau khi đối chiếu tài liệu gốc:</p><div class="flex flex-wrap gap-1">${[...new Set(q.parserConflicts.flatMap(c=>(c.candidates||[]).map(x=>x.label)).filter(x=>/^[A-H]$/.test(x)))].map(label=>`<button type="button" onclick="hvExamConflictPick(${i},'${label}')" class="px-2 py-1 rounded-md border border-rose-200 bg-white text-[10px] font-black text-rose-800">Chọn ${label}</button>`).join('')}</div></div>`:''}
        <label class="text-[10px] flex items-center gap-2"><input type="checkbox" ${q.multipleCorrect?'checked':''} onchange="mcqList[${i}].multipleCorrect=this.checked;mcqList[${i}].correct=this.checked?(Array.isArray(mcqList[${i}].correct)?mcqList[${i}].correct:(mcqList[${i}].correct>=0?[mcqList[${i}].correct]:[])):(Array.isArray(mcqList[${i}].correct)?(mcqList[${i}].correct[0]??-1):mcqList[${i}].correct);renderMCQBuilder()"> Cho phép chọn nhiều đáp án đúng</label>
        <div class="space-y-2"><div class="text-[10px] font-black text-ink-600 uppercase tracking-wide">Các phương án — đánh dấu đáp án đúng tại đây</div>
        ${q.options.map((o,j)=>`<div class="flex items-center gap-2 rounded-lg border ${selected(j)?'border-emerald-400 bg-emerald-50':'border-ink-100 bg-slate-50'} p-2"><label class="flex items-center gap-1.5 shrink-0 cursor-pointer" title="Đánh dấu phương án ${String.fromCharCode(65+j)} là đáp án đúng"><input type="${q.multipleCorrect?'checkbox':'radio'}" name="mcq-correct-${i}" ${selected(j)?'checked':''} onchange="if(mcqList[${i}].multipleCorrect){const a=Array.isArray(mcqList[${i}].correct)?mcqList[${i}].correct:[];mcqList[${i}].correct=this.checked?[...new Set(a.concat(${j}))]:a.filter(x=>x!==${j});}else mcqList[${i}].correct=${j};mcqList[${i}].parserNeedsReview=false;renderMCQBuilder()" class="accent-emerald-600 w-4 h-4" aria-label="Đánh dấu phương án ${String.fromCharCode(65+j)} là đáp án đúng"><b class="text-xs ${selected(j)?'text-emerald-800':'text-ink-500'}">${String.fromCharCode(65+j)}.</b></label><input type="text" value="${escapeHtml(hvExamDisplayText(o))}" oninput="mcqList[${i}].options[${j}]=this.value" placeholder="Nội dung phương án ${String.fromCharCode(65+j)}" class="input-editorial flex-1 min-w-0 px-3 py-2 rounded-lg text-xs">${/(?:\[img:\$[^$]+\$\]|\$[^$]+\$)/i.test(o)?`<div class="w-full basis-full rounded-lg bg-white p-2">${hvExamRichHTML(o,hvAssignmentSourceImages)}</div>`:''}<button type="button" onclick="removeMCQOption(${i},${j})" class="text-rose-500 px-2" aria-label="Xóa phương án ${String.fromCharCode(65+j)}"><i class="fa-solid fa-xmark"></i></button>${selected(j)?'<span class="text-[9px] font-black text-emerald-700">ĐÚNG</span>':''}</div>`).join('')}
        <button type="button" onclick="addMCQOption(${i})" class="btn-ghost text-[10px] font-bold px-3 py-2 rounded-lg" ${q.options.length>=8?'disabled':''}><i class="fa-solid fa-plus mr-1"></i>Thêm phương án</button></div>
      </article>`;
    }).join('');hvRenderExamMath(c);
}
function renderTFBuilder(){
    const c=document.getElementById('tfList');if(!c)return;
    const groups=hvExamGroupTFBuilderCards(tfList);
    c.innerHTML=groups.map((group,gi)=>{
        const parent=group.parentText||'',shared=group.sharedContext||'',warnings=[...new Set(group.items.flatMap(x=>x.item.parserWarnings||[]))],needsReview=group.items.some(x=>x.item.parserNeedsReview);
        return `<article class="bg-white p-3 sm:p-4 rounded-xl border ${needsReview?'border-amber-300':'border-ink-100'} mb-3 space-y-3">
            <div class="flex items-start justify-between gap-2"><div class="min-w-0"><b class="text-[11px] font-black text-ink-800">${(group.items.length>=2&&group.items.length<=8)?'CÂU ĐÚNG / SAI':'NHÓM MỆNH ĐỀ'}</b>${shared?`<div class="text-[11px] text-ink-600 mt-1 rounded-lg bg-slate-50 p-2">${hvExamRichHTML(shared,hvAssignmentSourceImages)}</div>`:''}${parent?`<div class="text-xs font-semibold mt-1">${hvExamRichHTML(parent,hvAssignmentSourceImages)}</div>`:''}${group.items[0]?.item?.parentTables?.length?hvExamTableHTML(group.items[0].item.parentTables,hvAssignmentSourceImages):''}</div><div class="flex items-center gap-1 flex-wrap"><span class="text-[10px] text-ink-500">${group.items.length} ý</span><button type="button" onclick="hvDuplicateExamBuilder('tf',${group.items[0].index})" title="Nhân bản nhóm" class="text-cyan-700 p-1.5">⧉</button><button type="button" onclick="hvMoveExamBuilder('tf',${group.items[0].index},-1)" title="Di chuyển nhóm lên" class="text-slate-600 p-1.5">↑</button><button type="button" onclick="hvMoveExamBuilder('tf',${group.items[0].index},1)" title="Di chuyển nhóm xuống" class="text-slate-600 p-1.5">↓</button><select onchange="hvConvertExamBuilder('tf',${group.items[0].index},this.value);this.value=''" class="input-editorial text-[9px] px-1 py-1 rounded-md"><option value="">Đổi dạng</option><option value="SINGLE_CHOICE">TN</option><option value="SHORT_ANSWER">TL ngắn</option><option value="ESSAY">Tự luận</option></select></div></div>
            ${warnings.length?`<p class="text-[10px] text-amber-700">${escapeHtml(warnings.join(', '))}</p>`:''}
            <div class="space-y-2">${group.items.map(({item:q,index:i})=>`<div class="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-2 items-start rounded-lg border border-ink-100 bg-slate-50 p-2">
                <b class="text-xs text-ink-600 pt-2">${escapeHtml(String(q.statementLabel||String.fromCharCode(97+i))+')')}</b>
                <div class="min-w-0 space-y-1"><input type="text" value="${escapeHtml(hvExamDisplayText(q.text))}" oninput="tfList[${i}].text=this.value" placeholder="Nội dung mệnh đề ${escapeHtml(q.statementLabel||i+1)}" class="input-editorial w-full px-3 py-2 rounded-lg text-xs"><div class="flex gap-1"><button type="button" onclick="hvInsertBuilderImage('tf',${i})" class="text-cyan-700 text-[9px] px-2 py-1 border rounded-md">▧ Ảnh</button><button type="button" onclick="hvInsertBuilderTable('tf',${i})" class="text-cyan-700 text-[9px] px-2 py-1 border rounded-md">▦ Bảng</button></div>${/(?:\[img:\$[^$]+\$\]|\$[^$]+\$)/i.test(q.text||'')?`<div class="rounded-lg bg-slate-50 p-2">${hvExamRichHTML(q.text,hvAssignmentSourceImages)}</div>`:''}<label class="text-[10px] text-ink-500 inline-flex items-center gap-1">Điểm<input type="number" min="0.25" max="10" step="0.25" value="${Number(q.points)||1}" oninput="tfList[${i}].points=Number(this.value)" class="input-editorial w-16 px-2 py-1 rounded-lg text-xs"></label></div>
                <div class="flex flex-col gap-1"><select aria-label="Đáp án ${escapeHtml(q.statementLabel||i+1)}" onchange="tfList[${i}].correct=this.value===''?null:(this.value==='true');tfList[${i}].parserNeedsReview=this.value==='';renderTFBuilder()" class="input-editorial px-2 py-2 rounded-lg text-xs font-bold"><option value="" ${q.correct===null?'selected':''}>Chưa chọn</option><option value="true" ${q.correct===true?'selected':''}>Đúng</option><option value="false" ${q.correct===false?'selected':''}>Sai</option></select><button type="button" onclick="hvRemoveExamBuilder('tf',${i})" class="text-rose-600 p-1" aria-label="Xóa ý ${escapeHtml(q.statementLabel||i+1)}"><i class="fa-solid fa-trash"></i></button></div>
            </div>`).join('')}</div>
        </article>`;
    }).join('');
    hvRenderExamMath(c);
}

/* ===== Word / Ảnh -> nội dung đề (không dùng thư viện ngoài) ===== */
/* ===== PHYSICS HUB EXAM PARSER 6.2.5.56 — AST-BASED SELF-HEALING EXAM ENGINE ===== */
var hvAssignmentSourceTables=[];
var hvAssignmentSourceImages=[];
var hvAssignmentSourceWarnings=[];
window.HV_ASSIGNMENT_PARSER_BUILD='6.2.5.56-pure-js-ast-parser';

async function hvInflateRaw(u8){
    if(typeof DecompressionStream==='undefined')throw new Error('Trình duyệt chưa hỗ trợ giải nén ZIP/OOXML.');
    const ds=new DecompressionStream('deflate-raw'),st=new Blob([u8]).stream().pipeThrough(ds);
    return new Uint8Array(await new Response(st).arrayBuffer());
}
async function hvReadZip(buf){
    const dv=new DataView(buf),u8=new Uint8Array(buf);let e=-1;
    for(let i=u8.length-22;i>=Math.max(0,u8.length-65557);i--){if(dv.getUint32(i,true)===0x06054b50){e=i;break;}}
    if(e<0)throw new Error('Tệp không phải ZIP/OOXML hợp lệ hoặc ZIP64 chưa được hỗ trợ.');
    const count=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const files={};const dec=new TextDecoder();
    for(let k=0;k<count;k++){
        if(dv.getUint32(p,true)!==0x02014b50)throw new Error('Central directory ZIP không hợp lệ.');
        const method=dv.getUint16(p+10,true),csize=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),el=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),off=dv.getUint32(p+42,true),name=dec.decode(u8.subarray(p+46,p+46+nl));
        files[name]={method,csize,off};p+=46+nl+el+cl;
    }
    const get=async function(name){const f=files[name];if(!f)return null;const nl=dv.getUint16(f.off+26,true),el=dv.getUint16(f.off+28,true),start=f.off+30+nl+el,data=u8.subarray(start,start+f.csize);if(f.method===0)return data;if(f.method===8)return hvInflateRaw(data);throw new Error('ZIP compression method '+f.method+' chưa được hỗ trợ.');};
    return {names:Object.keys(files),get};
}
function hvXmlDecode(s){return String(s||'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(_,d)=>String.fromCodePoint(Number(d))).replace(/&#x([0-9a-f]+);/gi,(_,h)=>String.fromCodePoint(parseInt(h,16))).replace(/&amp;/g,'&');}
function hvXmlLocal(n){return String(n||'').split(':').pop();}
function hvXmlTree(xml){
    const root={name:'#document',localName:'#document',attrs:{},children:[],text:''},stack=[root];
    const tokens=String(xml||'').replace(/^\uFEFF/,'').match(/<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[[\s\S]*?\]\]>|<!DOCTYPE[\s\S]*?>|<[^>]+>|[^<]+/gi)||[];
    for(const token of tokens){
        if(token.startsWith('<!--')||token.startsWith('<?')||/^<!DOCTYPE/i.test(token))continue;
        if(token.startsWith('<![CDATA[')){stack[stack.length-1].children.push({name:'#text',localName:'#text',value:token.slice(9,-3),attrs:{},children:[]});continue;}
        if(token.startsWith('</')){if(stack.length>1)stack.pop();continue;}
        if(token.startsWith('<')){
            const m=token.match(/^<\s*([^\s/>]+)/);if(!m)continue;const name=m[1],attrs={};
            const rest=token.slice(m[0].length,token.length-(token.endsWith('/>')?2:1));
            const ar=/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;let a;while((a=ar.exec(rest)))attrs[a[1]]=hvXmlDecode(a[2]!==undefined?a[2]:a[3]);
            const node={name,localName:hvXmlLocal(name),attrs,children:[],parent:stack[stack.length-1]};stack[stack.length-1].children.push(node);
            if(!token.endsWith('/>'))stack.push(node);
        }else if(token){stack[stack.length-1].children.push({name:'#text',localName:'#text',value:hvXmlDecode(token),attrs:{},children:[],parent:stack[stack.length-1]});}
    }
    return root;
}
function hvXmlChildren(node,name){return (node?.children||[]).filter(n=>name? n.localName===name : n.localName!=='#text');}
function hvXmlFind(node,name){if(!node)return null;const todo=[node];while(todo.length){const n=todo.shift();if(n.localName===name)return n;todo.unshift(...hvXmlChildren(n));}return null;}
function hvXmlText(node){if(!node)return '';if(node.localName==='#text')return node.value||'';return (node.children||[]).map(hvXmlText).join('');}
function hvXmlAttr(node,qualifiedOrLocal){if(!node)return '';if(node.attrs[qualifiedOrLocal]!==undefined)return node.attrs[qualifiedOrLocal];const key=Object.keys(node.attrs||{}).find(k=>hvXmlLocal(k)===qualifiedOrLocal);return key?node.attrs[key]:'';}
function hvXmlDescendants(node,name,out){out=out||[];if(!node)return out;for(const c of hvXmlChildren(node)){if(c.localName===name)out.push(c);hvXmlDescendants(c,name,out);}return out;}

function hvOMMLSymbol(s){
    const map={'α':'\\alpha ','β':'\\beta ','γ':'\\gamma ','δ':'\\delta ','ε':'\\epsilon ','θ':'\\theta ','λ':'\\lambda ','μ':'\\mu ','π':'\\pi ','ρ':'\\rho ','σ':'\\sigma ','φ':'\\phi ','ω':'\\omega ','Δ':'\\Delta ','Ω':'\\Omega ','Σ':'\\Sigma ','∞':'\\infty ','≤':'\\leq ','≥':'\\geq ','≠':'\\ne ','≈':'\\approx ','×':'\\times ','÷':'\\div ','·':'\\cdot ','±':'\\pm ','→':'\\to ','⇒':'\\Rightarrow ','∠':'\\angle ','°':'^{\\circ} ','√':'\\sqrt{}','\\':'\\setminus ','{':'\\{','}':'\\}'};
    // Printable ASCII math operators and punctuation remain literal TeX tokens.
    return [...String(s||'')].map(ch=>map[ch]!==undefined?map[ch]:(/[\x20-\x7e]/.test(ch)?ch:'\\text{'+ch.replace(/[{}]/g,'')+'}')).join('');
}
function hvOMMLNodeToLatex(node){
    if(!node)return '';const n=node.localName||'';const kids=hvXmlChildren(node);const one=(name)=>kids.find(x=>x.localName===name)||null;const walk=x=>hvOMMLNodeToLatex(x);const text=()=>hvOMMLSymbol(hvXmlText(node));
    if(n==='#text')return hvOMMLSymbol(node.value);
    if(n==='t')return hvOMMLSymbol(hvXmlText(node));
    if(n==='r')return kids.filter(x=>x.localName==='t').map(walk).join('')||text();
    if(/^(?:rPr|ctrlPr|oMathParaPr|oMathParaPr|fPr|radPr|sSupPr|sSubPr|sSubSupPr|naryPr|dPr|accPr|barPr|mPr|mrPr|funcPr|limLowPr|limUppPr|sPrePr)$/.test(n))return '';
    if(n==='f')return '\\frac{'+walk(one('num'))+'}{'+walk(one('den'))+'}';
    if(n==='sSup')return '{'+walk(one('e'))+'}^{'+walk(one('sup'))+'}';
    if(n==='sSub')return '{'+walk(one('e'))+'}_{'+walk(one('sub'))+'}';
    if(n==='sSubSup')return '{'+walk(one('e'))+'}_{'+walk(one('sub'))+'}^{'+walk(one('sup'))+'}';
    if(n==='sPre')return '{}_{'+walk(one('sub'))+'}^{'+walk(one('sup'))+'}{'+walk(one('e'))+'}';
    if(n==='scr'){
        const pr=one('scrPr'),styleNode=pr&&hvXmlFind(pr,'val'),style=(hvXmlAttr(styleNode,'val')||hvXmlAttr(pr,'val')||'').toLowerCase();
        const bodyNode=one('e'),body=walk(bodyNode),plain=hvXmlText(bodyNode).trim();
        if(/double[- ]?struck/.test(style))return /^[A-Z]$/.test(plain)?'\\mathbb{'+plain+'}':'\\mathbb{'+body+'}';
        if(/fraktur/.test(style))return '\\mathfrak{'+body+'}';
        if(/script/.test(style))return '\\mathcal{'+body+'}';
        return body;
    }
    if(n==='rad'){const degree=walk(one('deg')),body=walk(one('e'));return degree?'\\sqrt['+degree+']{'+body+'}':'\\sqrt{'+body+'}';}
    if(n==='nary'){const pr=one('naryPr'),chr=pr&&hvXmlFind(pr,'chr'),sym=hvXmlAttr(chr,'val')||'∑',latex=hvOMMLSymbol(sym).trim()||'\\sum';return latex+(one('sub')?'_{'+walk(one('sub'))+'}':'')+(one('sup')?'^{'+walk(one('sup'))+'}':'')+' '+walk(one('e'));}
    if(n==='d'){const pr=one('dPr'),beg=pr&&hvXmlFind(pr,'begChr'),end=pr&&hvXmlFind(pr,'endChr'),left=hvOMMLSymbol(hvXmlAttr(beg,'val')||'(').trim(),right=hvOMMLSymbol(hvXmlAttr(end,'val')||')').trim(),els=kids.filter(x=>x.localName==='e').map(walk);return '\\left'+left+els.join(',')+'\\right'+right;}
    if(n==='bar')return '\\overline{'+walk(one('e'))+'}';
    if(n==='acc'){const pr=one('accPr'),ch=pr&&hvXmlFind(pr,'chr'),sym=hvXmlAttr(ch,'val')||'̂',cmd=sym==='⃗'?'\\vec':sym==='̃'?'\\tilde':sym==='̇'?'\\dot':'\\hat';return cmd+'{'+walk(one('e'))+'}';}
    if(n==='func'){const fn=walk(one('fName')),arg=walk(one('e'));return (fn||'')+'\\left('+arg+'\\right)';}
    if(n==='limLow')return '{'+walk(one('e'))+'}_{'+walk(one('lim'))+'}';
    if(n==='limUpp')return '{'+walk(one('e'))+'}^{'+walk(one('lim'))+'}';
    if(n==='m'){const rows=kids.filter(x=>x.localName==='mr').map(row=>hvXmlChildren(row,'e').map(walk).join(' & '));return '\\begin{matrix}'+rows.join(' \\\\ ')+'\\end{matrix}';}
    if(n==='box'||n==='borderBox'||n==='groupChr'||n==='phant')return walk(one('e'));
    return kids.map(walk).join('');
}
function hvOMMLToLatex(node){const value=hvOMMLNodeToLatex(node).trim();return value?'$'+value+'$':'';}
function hvExamStyleMarker(styles){const unique=[...new Set(styles.filter(Boolean))];return unique.length?'⟦HVSTYLE:'+unique.join(',')+'⟧':'';}
function hvDocxFontFromProperties(properties){const fonts=properties&&hvXmlChildren(properties,'rFonts')[0];return fonts?(hvXmlAttr(fonts,'ascii')||hvXmlAttr(fonts,'hAnsi')||hvXmlAttr(fonts,'eastAsia')||hvXmlAttr(fonts,'cs')||''):'';}
function hvDocxBuildFontMap(stylesXml){
    const map={styles:Object.create(null),defaultFont:''};if(!stylesXml)return map;
    try{
        const tree=hvXmlTree(stylesXml),defaults=hvXmlFind(tree,'rPrDefault');
        map.defaultFont=hvDocxFontFromProperties(defaults&&hvXmlChildren(defaults,'rPr')[0]);
        hvXmlDescendants(tree,'style').forEach(style=>{
            const id=hvXmlAttr(style,'styleId');if(!id)return;
            const rPr=hvXmlChildren(style,'rPr')[0],basedOn=hvXmlAttr(hvXmlChildren(style,'basedOn')[0],'val');
            map.styles[id]={font:hvDocxFontFromProperties(rPr),basedOn:basedOn||''};
        });
    }catch(err){console.warn('[PhysicsHub] DOCX style font map skipped',err);}
    return map;
}
function hvDocxResolveStyleFont(styleId,fontMap,depth){
    if(!fontMap||!styleId||depth>12)return '';const entry=fontMap.styles&&fontMap.styles[styleId];
    if(!entry)return '';return entry.font||hvDocxResolveStyleFont(entry.basedOn,fontMap,(depth||0)+1);
}
function hvDocxParagraphFontContext(paragraph,fontMap){
    const pPr=hvXmlChildren(paragraph,'pPr')[0],pStyle=hvXmlAttr(hvXmlChildren(pPr||{},'pStyle')[0],'val')||'';
    return {fontMap:fontMap||null,paragraphStyle:pStyle,defaultFont:fontMap&&fontMap.defaultFont||''};
}
function hvDocxRunFontName(run,context){
    const rp=hvXmlChildren(run,'rPr')[0],direct=hvDocxFontFromProperties(rp);if(direct)return direct;
    const runStyle=hvXmlAttr(hvXmlChildren(rp||{},'rStyle')[0],'val')||'';
    const map=context&&context.fontMap;
    return hvDocxResolveStyleFont(runStyle,map,0)||hvDocxResolveStyleFont(context&&context.paragraphStyle,map,0)||(context&&context.defaultFont)||'';
}
function hvDocxRunStyles(run){
    const rp=hvXmlChildren(run,'rPr')[0],styles=[];if(!rp)return styles;
    for(const nm of ['b','bCs']){const x=hvXmlChildren(rp,nm)[0];if(x&& !/^(?:0|false|off|none)$/i.test(hvXmlAttr(x,'val')||'1')){styles.push('bold');break;}}
    for(const nm of ['i','iCs']){const x=hvXmlChildren(rp,nm)[0];if(x&&!/^(?:0|false|off|none)$/i.test(hvXmlAttr(x,'val')||'1')){styles.push('italic');break;}}
    const u=hvXmlChildren(rp,'u')[0];if(u&&!/^(?:0|false|off|none|none)$/i.test(hvXmlAttr(u,'val')||'single'))styles.push('underline');
    const color=hvXmlAttr(hvXmlChildren(rp,'color')[0],'val');if(color&&color.toLowerCase()!=='auto')styles.push('color='+color.toLowerCase());
    const hi=hvXmlAttr(hvXmlChildren(rp,'highlight')[0],'val');if(hi&&!/^(?:none|0|false)$/i.test(hi))styles.push('highlight='+hi.toLowerCase());
    const shd=hvXmlChildren(rp,'shd')[0],fill=hvXmlAttr(shd,'fill');if(fill&&!/^(?:auto|none|0|ffffff)$/i.test(fill))styles.push('fill='+fill.toLowerCase());
    const va=hvXmlAttr(hvXmlChildren(rp,'vertAlign')[0],'val');
    if(va==='superscript'||va==='subscript')styles.push('vert='+va);
    return styles;
}
function hvDocxCellText(cell,imageRefs,fontMap){
    const out=[];
    const visit=(node)=>{
        for(const child of hvXmlChildren(node)){
            if(child.localName==='p'){
                const fontContext=hvDocxParagraphFontContext(child,fontMap);
                // Keep tabs and repeated spaces: in borderless DOCX tables they
                // are structural column separators for inline A–H options.
                const line=hvXmlChildren(child).map(c=>hvDocxInlineText(c,imageRefs,fontContext)).join('').replace(/[\r\n]+/g,' ').replace(/^[ \t]+|[ \t]+$/g,'');
                if(line)out.push(line);
            }else if(child.localName==='tbl'){
                const rows=hvXmlChildren(child,'tr').map(row=>hvXmlChildren(row,'tc').map(tc=>hvDocxCellText(tc,imageRefs,fontMap)));
                rows.forEach(row=>out.push(row.filter(Boolean).join(' | ')));
            }else if(['sdt','sdtContent','customXml','ins','smartTag','dir','bdo'].includes(child.localName))visit(child);
        }
    };
    visit(cell);return out.join('\n');
}
function hvDocxTableGrid(tbl,imageRefs,fontMap){
    const rowNodes=hvXmlChildren(tbl,'tr'),gridRows=[],cellMeta=[];let carry=[];
    rowNodes.forEach(rowNode=>{
        const trPr=hvXmlChildren(rowNode,'trPr')[0],before=Number(hvXmlAttr(hvXmlChildren(trPr||{},'gridBefore')[0],'val'))||0,after=Number(hvXmlAttr(hvXmlChildren(trPr||{},'gridAfter')[0],'val'))||0;
        const out=new Array(before).fill(''),meta=[];let col=before;
        hvXmlChildren(rowNode,'tc').forEach(cell=>{
            const tcPr=hvXmlChildren(cell,'tcPr')[0],span=Math.max(1,Math.min(64,Number(hvXmlAttr(hvXmlChildren(tcPr||{},'gridSpan')[0],'val'))||1));
            const mergeNode=hvXmlChildren(tcPr||{},'vMerge')[0],mergeValue=String(hvXmlAttr(mergeNode,'val')||'').toLowerCase(),isMerge=!!mergeNode,isContinue=isMerge&&mergeValue!=='restart';
            const raw=hvDocxCellText(cell,imageRefs,fontMap),value=isContinue?(carry[col]||raw):raw;
            for(let k=0;k<span;k++){out[col+k]=value;if(isMerge)carry[col+k]=value;else delete carry[col+k];}
            meta.push({column:col,span,verticalMerge:isMerge?(isContinue?'continue':'restart'):null});col+=span;
        });
        if(after)for(let k=0;k<after;k++)out[col+k]='';
        gridRows.push(out);cellMeta.push(meta);
    });
    const width=Math.max(0,...gridRows.map(r=>r.length));
    gridRows.forEach(row=>{while(row.length<width)row.push('');});
    return {gridRows,cellMeta,rowCount:rowNodes.length,columnCount:width};
}
function hvResolveZipPath(base,target){const raw=String(target||'').replace(/\\/g,'/');const joined=raw.startsWith('/')?raw.replace(/^\/+/, ''):(base.substring(0,base.lastIndexOf('/')+1)+raw);const parts=joined.split('/'),out=[];for(const p of parts){if(!p||p==='.')continue;if(p==='..')out.pop();else out.push(p);}return out.join('/');}
function hvMimeFromName(name){const ext=(String(name||'').split('.').pop()||'').toLowerCase();return ({png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',bmp:'image/bmp',webp:'image/webp',tif:'image/tiff',tiff:'image/tiff',svg:'image/svg+xml',emf:'image/emf',wmf:'image/wmf'}[ext]||'application/octet-stream');}
function hvBytesToDataUrl(bytes,mime){let binary='';const chunk=0x8000;for(let i=0;i<bytes.length;i+=chunk)binary+=String.fromCharCode.apply(null,bytes.subarray(i,Math.min(i+chunk,bytes.length)));return 'data:'+(mime||'application/octet-stream')+';base64,'+btoa(binary);}

/* ===== OLE2 / MathType MTEF v5 + WMF/EMF rendering =====
 * Bounded parsers: reject malformed or oversized input instead of guessing.
 * Older MTEF v3/v4 streams remain eligible for their embedded WMF/EMF preview.
 */
function hvConcatBytes(parts,total){const out=new Uint8Array(total);let at=0;for(const part of parts){const n=Math.min(part.length,total-at);out.set(part.subarray(0,n),at);at+=n;if(at>=total)break;}return out;}
function hvCfbReadStream(input,targetName){
    try{
        const b=input instanceof Uint8Array?input:new Uint8Array(input),sig=[0xd0,0xcf,0x11,0xe0,0xa1,0xb1,0x1a,0xe1];
        if(b.length<512||!sig.every((v,i)=>b[i]===v))return null;
        const dv=new DataView(b.buffer,b.byteOffset,b.byteLength),u16=o=>dv.getUint16(o,true),u32=o=>dv.getUint32(o,true),EOC=0xfffffffe,FREE=0xffffffff;
        const sectorSize=1<<u16(30),miniSectorSize=1<<u16(32),miniCutoff=u32(56),fatCount=Math.min(u32(44),4096),firstDir=u32(48),firstMiniFat=u32(60),miniFatCount=Math.min(u32(64),4096),firstDifat=u32(68),difatCount=Math.min(u32(72),4096);
        if(![512,4096].includes(sectorSize)||![64,128].includes(miniSectorSize)||b.length>128*1024*1024)return null;
        const sector=id=>{const off=(id+1)*sectorSize;return id>=0xfffffffa||off+sectorSize>b.length?null:b.subarray(off,off+sectorSize);};
        const difat=[];for(let i=0;i<109;i++){const id=u32(76+i*4);if(id!==FREE&&id<0xfffffffa)difat.push(id);}
        let nextDifat=firstDifat;const seenDifat=new Set();for(let k=0;k<difatCount&&nextDifat!==EOC&&nextDifat!==FREE;k++){
            if(seenDifat.has(nextDifat))return null;seenDifat.add(nextDifat);const sec=sector(nextDifat);if(!sec)return null;const sdv=new DataView(sec.buffer,sec.byteOffset,sec.byteLength);
            for(let o=0;o<sectorSize-4;o+=4){const id=sdv.getUint32(o,true);if(id!==FREE&&id<0xfffffffa)difat.push(id);}nextDifat=sdv.getUint32(sectorSize-4,true);
        }
        if(difat.length<fatCount)return null;
        const fat=[];for(const id of difat.slice(0,fatCount)){const sec=sector(id);if(!sec)return null;const sdv=new DataView(sec.buffer,sec.byteOffset,sec.byteLength);for(let o=0;o<sectorSize;o+=4)fat.push(sdv.getUint32(o,true));}
        const readRegular=(start,limit=64*1024*1024)=>{
            if(start===EOC||start===FREE)return new Uint8Array();const parts=[],seen=new Set();let sid=start,total=0;
            while(sid!==EOC&&sid!==FREE&&sid<0xfffffffa){if(seen.has(sid)||seen.size>65536)return null;seen.add(sid);const sec=sector(sid);if(!sec)return null;parts.push(sec);total+=sec.length;if(total>limit)return null;sid=fat[sid];if(sid===undefined)return null;}
            return hvConcatBytes(parts,total);
        };
        const directory=readRegular(firstDir,16*1024*1024);if(!directory)return null;const entries=[];
        for(let off=0;off+128<=directory.length;off+=128){const nameBytes=directory.subarray(off,off+64),nameLen=new DataView(directory.buffer,directory.byteOffset+off+64,2).getUint16(0,true),type=directory[off+66];if(type===0||nameLen<2||nameLen>64)continue;
            const name=new TextDecoder('utf-16le').decode(nameBytes.subarray(0,nameLen-2)),start=new DataView(directory.buffer,directory.byteOffset+off+116,4).getUint32(0,true),lo=new DataView(directory.buffer,directory.byteOffset+off+120,4).getUint32(0,true),hi=new DataView(directory.buffer,directory.byteOffset+off+124,4).getUint32(0,true);
            entries.push({name,type,start,size:lo+hi*4294967296});}
        const root=entries.find(x=>x.type===5);if(!root)return null;
        const rootMini=readRegular(root.start,64*1024*1024);if(!rootMini)return null;
        let miniFat=[];if(miniFatCount&&firstMiniFat!==EOC&&firstMiniFat!==FREE){const mf=readRegular(firstMiniFat,miniFatCount*sectorSize);if(!mf)return null;const mdv=new DataView(mf.buffer,mf.byteOffset,mf.byteLength);for(let o=0;o+4<=mf.length;o+=4)miniFat.push(mdv.getUint32(o,true));}
        const readMini=(start,size)=>{const parts=[],seen=new Set();let sid=start,total=0;while(total<size&&sid!==EOC&&sid!==FREE&&sid<0xfffffffa){if(seen.has(sid)||seen.size>65536)return null;seen.add(sid);const off=sid*miniSectorSize;if(off+miniSectorSize>rootMini.length)return null;const n=Math.min(miniSectorSize,size-total);parts.push(rootMini.subarray(off,off+n));total+=n;sid=miniFat[sid];if(sid===undefined)return null;}return total===size?hvConcatBytes(parts,total):null;};
        const target=entries.find(x=>x.type===2&&x.name.toLowerCase()===String(targetName||'').toLowerCase());if(!target||target.size>32*1024*1024)return null;
        if(target.size<miniCutoff){const out=readMini(target.start,target.size);return out&&out.length===target.size?out:null;}
        const regular=readRegular(target.start,32*1024*1024);return regular?regular.subarray(0,target.size):null;
    }catch(_){return null;}
}
function hvMtefMapChar(code){
    const greek={0x0391:'A',0x0392:'B',0x0393:'\\Gamma',0x0394:'\\Delta',0x0398:'\\Theta',0x039B:'\\Lambda',0x039E:'\\Xi',0x03A0:'\\Pi',0x03A3:'\\Sigma',0x03A6:'\\Phi',0x03A8:'\\Psi',0x03A9:'\\Omega',0x03B1:'\\alpha',0x03B2:'\\beta',0x03B3:'\\gamma',0x03B4:'\\delta',0x03B5:'\\varepsilon',0x03B6:'\\zeta',0x03B7:'\\eta',0x03B8:'\\theta',0x03B9:'\\iota',0x03BA:'\\kappa',0x03BB:'\\lambda',0x03BC:'\\mu',0x03BD:'\\nu',0x03BE:'\\xi',0x03C0:'\\pi',0x03C1:'\\rho',0x03C2:'\\varsigma',0x03C3:'\\sigma',0x03C4:'\\tau',0x03C5:'\\upsilon',0x03C6:'\\varphi',0x03C7:'\\chi',0x03C8:'\\psi',0x03C9:'\\omega',0x03D1:'\\vartheta',0x03D5:'\\phi',0x03F5:'\\epsilon'};
    const symbols={0x00B0:'^{\\circ}',0x00B1:'\\pm',0x00B7:'\\cdot',0x00D7:'\\times',0x00F7:'\\div',0x2016:'\\Vert',0x2026:'\\ldots',0x2190:'\\leftarrow',0x2192:'\\to',0x2194:'\\leftrightarrow',0x21D2:'\\Rightarrow',0x21D4:'\\Leftrightarrow',0x2200:'\\forall',0x2202:'\\partial',0x2203:'\\exists',0x2207:'\\nabla',0x2208:'\\in',0x2209:'\\notin',0x220F:'\\prod',0x2211:'\\sum',0x2212:'-',0x221A:'\\sqrt{}',0x221D:'\\propto',0x221E:'\\infty',0x2220:'\\angle',0x2225:'\\parallel',0x2227:'\\wedge',0x2228:'\\vee',0x2229:'\\cap',0x222A:'\\cup',0x222B:'\\int',0x2234:'\\therefore',0x2235:'\\because',0x223C:'\\sim',0x2248:'\\approx',0x2260:'\\ne',0x2261:'\\equiv',0x2264:'\\le',0x2265:'\\ge',0x2282:'\\subset',0x2283:'\\supset',0x2286:'\\subseteq',0x2287:'\\supseteq',0x22A5:'\\perp'};
    if(greek[code])return greek[code];if(symbols[code])return symbols[code];
    // MathType uses private-use characters U+EF00..U+EF0F for spacing/control marks.
    // Never leak unknown PUA/control code points into LaTeX; replace them with plain spaces.
    if(code>=0xEF00&&code<=0xEF0F)return ' ';
    if((code>=0xE000&&code<=0xF8FF)||(code>=0x0000&&code<=0x001F)||code===0x007F||code===0xFFFD)return ' ';
    if(code>=0x20&&code<=0x10ffff&&!(code>=0xd800&&code<=0xdfff)){const ch=String.fromCodePoint(code);return ({'{':'\\{','}':'\\}','%':'\\%','#':'\\#','&':'\\&','_':'\\_'}[ch]||ch);}
    throw new Error('MTEF_CHAR_UNSUPPORTED_'+String(code));
}
function hvMtefLegacyToLatex(payload){
    try{
        const b=payload instanceof Uint8Array?payload:new Uint8Array(payload);
        if(b.length<8||b.length>20*1024*1024||![3,4].includes(b[0]))return null;
        let p=0,count=0;const need=n=>{if(n<0||p+n>b.length)throw new Error('MTEF_LEGACY_TRUNCATED');};
        const u8=()=>{need(1);return b[p++];},u16=()=>{need(2);const n=b[p]|(b[p+1]<<8);p+=2;return n;};
        const nudge=()=>{const x=u8(),y=u8();if(x===128&&y===128){u16();u16();}};
        const ruler=()=>{const n=u8();if(n>128)throw new Error('MTEF_LEGACY_RULER');need(n*3);p+=n*3;};
        const cstr=()=>{let n=0;while(p<b.length&&b[p++]!==0){if(++n>4096)throw new Error('MTEF_LEGACY_FONT');}if(p>b.length||b[p-1]!==0)throw new Error('MTEF_LEGACY_FONT');};
        const readList=depth=>{if(depth>64)throw new Error('MTEF_LEGACY_DEPTH');const out=[];while(true){need(1);const tag=u8(),type=tag&15,flags=tag&240;if(type===0)return out;out.push(readRecord(type,flags,depth+1));if(++count>100000)throw new Error('MTEF_LEGACY_LIMIT');}};
        const readEmbells=()=>{const out=[];while(true){need(1);const tag=u8(),type=tag&15,flags=tag&240;if(type===0)return out;if(type!==6)throw new Error('MTEF_LEGACY_EMBELL');if(flags&128)nudge();out.push(u8());}};
        const readRecord=(type,flags,depth)=>{
            if(type===1){if(flags&16)return {kind:'line',nil:true,children:[]};if(flags&128)nudge();if(flags&64)u8();if(flags&32){if((u8()&15)!==7)throw new Error('MTEF_LEGACY_RULER_TAG');ruler();}return {kind:'line',children:readList(depth)};}
            if(type===2){if(flags&128)nudge();const face=u8(),code=u16(),embell=flags&32?readEmbells():[];return {kind:'char',face,code,embell};}
            if(type===3){if(flags&128)nudge();const selector=u8(),variation=u8(),templateOptions=u8();return {kind:'template',selector,variation,templateOptions,children:readList(depth)};}
            if(type===4){if(flags&128)nudge();u8();u8();if(flags&32){if((u8()&15)!==7)throw new Error('MTEF_LEGACY_RULER_TAG');ruler();}return {kind:'pile',children:readList(depth)};}
            if(type===5){if(flags&128)nudge();u8();u8();u8();const rows=u8(),cols=u8();if(!rows||!cols||rows*cols>4096)throw new Error('MTEF_LEGACY_MATRIX_SIZE');const dim=Math.ceil((2*(rows+1))/8)+Math.ceil((2*(cols+1))/8);need(dim);p+=dim;const children=[];let guard=0;while(children.length<rows*cols){need(1);const tag=u8(),kind=tag&15;if(!kind){if(++guard>4096)throw new Error('MTEF_LEGACY_MATRIX_EMPTY');continue;}children.push(readRecord(kind,tag&240,depth+1));}need(1);if((b[p]&15)===0)p++;return {kind:'matrix',rows,cols,children};}
            if(type===6){if(flags&128)nudge();return {kind:'embell',value:u8()};}
            if(type===7){ruler();return {kind:'meta'};}
            if(type===8){need(2);p+=2;cstr();return {kind:'meta'};}
            if(type===9){const x=u8();need(x===100?3:x===101?2:1);p+=x===100?3:x===101?2:1;return {kind:'meta'};}
            if(type>=10&&type<=14)return {kind:'meta'};
            throw new Error('MTEF_LEGACY_RECORD_'+type);
        };
        if(u8()!==b[0])return null;need(4);p+=4;const nodes=readList(0);
        const visible=node=>(node.children||[]).filter(x=>x.kind!=='meta'),slot=(children,i)=>children[i]?render(children[i]):'';
        const renderChar=node=>{let value=hvMtefMapChar(node.code);for(const e of node.embell||[]){if(e===2)value='\\dot{'+value+'}';else if(e===3)value='\\ddot{'+value+'}';else if(e===4)value='\\overset{\\dots}{'+value+'}';else if(e===5)value+="'";else if(e===6)value+="''";else if(e===8)value='\\widetilde{'+value+'}';else if(e===9)value='\\widehat{'+value+'}';else if(e===10)value='\\not{'+value+'}';else if(e===11)value='\\overrightarrow{'+value+'}';else if(e===12)value='\\overleftarrow{'+value+'}';else if(e===13)value='\\overleftrightarrow{'+value+'}';else if(e===17)value='\\overline{'+value+'}';else if(e===18)value+="'"+"'"+"'";else if(e===29)value='\\underline{'+value+'}';else throw new Error('MTEF_LEGACY_EMBELL_UNSUPPORTED');}return value;};
        const sequence=children=>children.map(render).join('');
        const renderTemplate=node=>{const ch=visible(node),s=node.selector,v=node.variation;
            if(s>=0&&s<=7){const fences=[['\\langle','\\rangle'],['(',')'],['\\{','\\}'],['[',']'],['|','|'],['\\Vert','\\Vert'],['\\lfloor','\\rfloor'],['\\lceil','\\rceil']];let [l,r]=fences[s];if(v===1)r='.';else if(v===2)l='.';else if(v!==0)throw new Error('MTEF_LEGACY_FENCE');return '\\left'+l+slot(ch,0)+'\\right'+r;}
            if(s===13){const deg=slot(ch,1);return v===1&&deg?'\\sqrt['+deg+']{'+slot(ch,0)+'}':'\\sqrt{'+slot(ch,0)+'}';}
            if(s===14)return '\\frac{'+slot(ch,0)+'}{'+slot(ch,1)+'}';
            if(s===15||s===44)return (slot(ch,0)?'_{'+slot(ch,0)+'}':'')+(slot(ch,1)?'^{'+slot(ch,1)+'}':'');
            if(s===16||s===17)return (s===16?'\\underline':'\\overline')+'{'+slot(ch,0)+'}';
            if(s>=18&&s<=20){const arrows=['\\leftarrow','\\rightarrow','\\leftrightarrow'];return (v===0?'\\overset':'\\underset')+'{'+slot(ch,0)+'}{'+arrows[s-18]+'}';}
            if(s===27)return '\\overbrace{'+slot(ch,0)+'}^{'+slot(ch,1)+'}';
            if(s===28)return '\\underbrace{'+slot(ch,0)+'}_{'+slot(ch,1)+'}';
            if((s>=21&&s<=26)||(s>=29&&s<=38)){const map={21:'\\int',22:'\\iint',23:'\\iiint',24:'\\int',25:'\\iint',26:'\\iiint',29:'\\sum',30:'\\sum',31:'\\prod',32:'\\prod',33:'\\coprod',34:'\\coprod',35:'\\bigcup',36:'\\bigcup',37:'\\bigcap',38:'\\bigcap'};return map[s]+'_{'+slot(ch,2)+'}^{'+slot(ch,1)+'}{'+slot(ch,0)+'}';}
            if(s===39)return '\\lim_{'+slot(ch,1)+'}^{'+slot(ch,2)+'}{'+slot(ch,0)+'}';
            if(s===41)return '{'+slot(ch,0)+'}/'+'{'+slot(ch,1)+'}';
            throw new Error('MTEF_LEGACY_TEMPLATE_'+s);
        };
        const render=node=>{if(node.kind==='char')return renderChar(node);if(node.kind==='line')return node.nil?'':sequence(visible(node));if(node.kind==='template')return renderTemplate(node);if(node.kind==='pile')return '\\begin{gathered}'+visible(node).map(render).join(' \\\\ ')+'\\end{gathered}';if(node.kind==='matrix'){const cells=visible(node).map(render),rows=[];if(cells.length<node.rows*node.cols)throw new Error('MTEF_LEGACY_MATRIX_CELLS');for(let r=0;r<node.rows;r++)rows.push(cells.slice(r*node.cols,(r+1)*node.cols).join(' & '));return '\\begin{matrix}'+rows.join(' \\\\ ')+'\\end{matrix}';}return '';};
        const latex=sequence(nodes).trim();let depth=0,escape=false;for(const ch of latex){if(escape){escape=false;continue;}if(ch==='\\'){escape=true;continue;}if(ch==='{')depth++;if(ch==='}'&&--depth<0)return null;}if(depth!==0||!latex||latex.length>20000)return null;return latex;
    }catch(_){return null;}
}

function hvMtefToLatex(payload){
    try{
        const b=payload instanceof Uint8Array?payload:new Uint8Array(payload);if(b.length<8||b.length>20*1024*1024)return null;if(b[0]===3||b[0]===4)return hvMtefLegacyToLatex(b);if(b[0]!==5)return null;
        let p=0,records=0;const need=n=>{if(p+n>b.length)throw new Error('MTEF_TRUNCATED');};
        const u8=()=>{need(1);return b[p++];},u16=()=>{need(2);const v=b[p]|(b[p+1]<<8);p+=2;return v;};
        const unsigned=()=>{const v=u8();return v===255?u16():v;},signed=()=>{const v=u8();return v===255?u16()-32768:v-128;};
        const cstr=()=>{const start=p,lim=Math.min(b.length,p+4096);while(p<lim&&b[p]!==0)p++;if(p>=lim)throw new Error('MTEF_STRING');const value=Array.from(b.subarray(start,p)).map(x=>String.fromCharCode(x)).join('');p++;return value;};
        const variation=()=>{const v=u8();return v&0x80?(v&0x7f)|(u8()<<8):v;};
        const nudge=()=>{const x=u8(),y=u8();if(x===128&&y===128){u16();u16();}};
        const ruler=()=>{const n=u8();if(n>128)throw new Error('MTEF_RULER');for(let i=0;i<n;i++){const t=u8();if(t>4)throw new Error('MTEF_RULER_TYPE');u16();}};
        // MTEF v5 application header: platform, product, version, subversion, NUL-terminated key, equation options.
        if(u8()!==5) return null;const platform=u8(),product=u8(),productVersion=u8();u8();if(platform>1||product>1||productVersion<4||productVersion>20)return null;cstr();u8();
        const readList=depth=>{if(depth>64)throw new Error('MTEF_DEPTH');const out=[];while(true){need(1);if(b[p]===0){p++;return out;}out.push(readRecord(depth+1));if(++records>100000)throw new Error('MTEF_RECORD_LIMIT');}};
        const readRecord=depth=>{
            const type=u8();if(type===0)throw new Error('MTEF_END');
            if(type===1){const opt=u8();if(opt&8)nudge();if(opt&4)u16();if(opt&2)ruler();return {kind:'line',nil:!!(opt&1),children:(opt&1)?[]:readList(depth)};}
            if(type===2){const opt=u8();if(opt&8)nudge();const face=signed(),mtcode=(opt&0x20)?null:u16(),char8=(opt&4)?u8():null,char16=(opt&0x10)?u16():null;let embell=[];if(opt&1){embell=readList(depth);if(embell.some(x=>x.kind!=='embell'&&x.kind!=='style'))throw new Error('MTEF_EMBELL');embell=embell.filter(x=>x.kind==='embell').map(x=>x.value);}return {kind:'char',face,code:mtcode,char8,char16,functionStart:!!(opt&2),embell};}
            if(type===3){const opt=u8();if(opt&8)nudge();const selector=u8(),variationValue=variation(),templateOptions=u8();return {kind:'template',selector,variation:variationValue,templateOptions,children:readList(depth)};}
            if(type===4){const opt=u8();if(opt&8)nudge();const h=u8(),v=u8();if(opt&2)ruler();return {kind:'pile',h,v,children:readList(depth)};}
            if(type===5){const opt=u8();if(opt&8)nudge();const valign=u8(),hjust=u8(),vjust=u8(),rows=u8(),cols=u8();if(!rows||!cols||rows*cols>1000)throw new Error('MTEF_MATRIX_SIZE');need(Math.ceil((rows+1)/4)+Math.ceil((cols+1)/4));p+=Math.ceil((rows+1)/4)+Math.ceil((cols+1)/4);return {kind:'matrix',rows,cols,children:readList(depth)};}
            if(type===6){const opt=u8();if(opt&8)nudge();return {kind:'embell',value:u8()};}
            if(type===7){ruler();return {kind:'meta'};}
            if(type===8){unsigned();u8();return {kind:'style'};}
            if(type===9){const first=u8();if(first===101)u16();else if(first===100){u8();u16();}else u8();return {kind:'style'};}
            if(type>=10&&type<=14)return {kind:'style'};
            if(type===15){unsigned();return {kind:'style'};}
            if(type===16){const opt=u8();for(let i=0;i<(opt&1?4:3);i++)u16();if(opt&4)cstr();return {kind:'style'};}
            if(type===17){unsigned();cstr();return {kind:'style'};}
            if(type===18){u8();for(let a=0;a<2;a++){const count=u8();let done=0;for(let k=0;k<1024&&done<count;k++){const v=u8();if(v>>4===15)done++;if((v&15)===15)done++;}}const styles=u8();for(let i=0;i<styles;i++){if(unsigned())u8();}return {kind:'style'};}
            if(type===19){cstr();return {kind:'style'};}
            if(type>=100){const n=unsigned();need(n);p+=n;return {kind:'style'};}
            throw new Error('MTEF_RECORD_'+type);
        };
        const nodes=readList(0);if(b.subarray(p).some(x=>x!==0))return null;
        const visible=node=>(node.children||[]).filter(x=>!['style','meta'].includes(x.kind));
        const slot=(children,i)=>children[i]?render(children[i]):'';
        const renderChar=node=>{if(node.code==null)throw new Error('MTEF_CHAR_NO_MTCODE');let value=hvMtefMapChar(node.code);for(const e of node.embell||[]){if(e===2)value='\\dot{'+value+'}';else if(e===3)value='\\ddot{'+value+'}';else if(e===8)value='\\widetilde{'+value+'}';else if(e===9)value='\\widehat{'+value+'}';else if(e===10)value='\\not{'+value+'}';else if(e===11)value='\\overrightarrow{'+value+'}';else if(e===12)value='\\overleftarrow{'+value+'}';else if(e===13)value='\\overleftrightarrow{'+value+'}';else if(e===17)value='\\overline{'+value+'}';else if(e===29)value='\\underline{'+value+'}';else if(e===5)value+="'";else if(e===6)value+="''";else if(e===18)value+=String.fromCharCode(39,39,39);else if(e!==4)throw new Error('MTEF_EMBELL_UNSUPPORTED');}return value;};
        const seq=children=>{let out='';for(const node of children){const piece=render(node);if(out&&/\\[A-Za-z]+$/.test(out)&&/^[A-Za-z]/.test(piece))out+=' ';out+=piece;}return out;};
        const renderTemplate=node=>{const ch=visible(node),s=node.selector,v=node.variation;
            if(s>=0&&s<=8){const pairs=[['\\langle','\\rangle'],['(',')'],['\\{','\\}'],['[',']'],['|','|'],['\\Vert','\\Vert'],['\\lfloor','\\rfloor'],['\\lceil','\\rceil'],['\\llbracket','\\rrbracket']];let [l,r]=pairs[s];if(ch[1])l=slot(ch,1);if(ch[2])r=slot(ch,2);if(!(v&1))l='.';if(!(v&2))r='.';return '\\left'+l+slot(ch,0)+'\\right'+r;}
            if(s===9){const fs=['(',')','[',']'];return '\\left'+fs[v&3]+slot(ch,0)+'\\right'+fs[(v>>4)&3];}
            if(s===10){const body=slot(ch,0),degree=slot(ch,1);if(!body)throw new Error('MTEF_RADICAL');return v===1&&degree?'\\sqrt['+degree+']{'+body+'}':'\\sqrt{'+body+'}';}
            if(s===11){const a=slot(ch,0),d=slot(ch,1);if(!a||!d)throw new Error('MTEF_FRACTION');return v&2?'{'+a+'}/'+'{'+d+'}':'\\dfrac{'+a+'}{'+d+'}';}
            if(s===12||s===13){const cmd=s===12?'underline':'overline';return (v&1?'\\'+cmd+'{\\'+cmd+'{'+slot(ch,0)+'}}':'\\'+cmd+'{'+slot(ch,0)+'}');}
            if(s>=15&&s<=22){const main=slot(ch,0),upper=slot(ch,1),lower=slot(ch,2),cmd={15:'\\int',16:'\\sum',17:'\\prod',18:'\\coprod',19:'\\bigcup',20:'\\bigcap',21:'\\mathop',22:'\\mathop'}[s];return cmd+(lower?'_{'+lower+'}':'')+(upper?'^{'+upper+'}':'')+(main?'{'+main+'}':'');}
            if(s===23){const main=slot(ch,0),sub=slot(ch,1),sup=slot(ch,2);return main+(sub?'_{'+sub+'}':'')+(sup?'^{'+sup+'}':'');}
            if(s===24||s===25){const main=slot(ch,0),annot=slot(ch,1),cmd=s===24?(v&1?'overbrace':'underbrace'):(v&1?'overline':'underline');return '\\'+cmd+'{'+main+'}'+(annot?((v&1?'^':'_')+'{'+annot+'}'):'');}
            if(s>=27&&s<=29){const sub=slot(ch,0),sup=slot(ch,1);return (v&1?'{}':'')+((s===27||s===29)&&sub?'_{'+sub+'}':'')+((s===28||s===29)&&sup?'^{'+sup+'}':'');}
            if(s===31){const main=slot(ch,0);return v&4?'\\underrightarrow{'+main+'}':v&1?'\\overleftarrow{'+main+'}':'\\vec{'+main+'}';}
            if(s===32||s===33||s===35){const cmd={32:'widetilde',33:'widehat',35:'overline'}[s];return '\\'+cmd+'{'+slot(ch,0)+'}';}
            if(s===37)return '\\boxed{'+slot(ch,0)+'}';
            throw new Error('MTEF_TEMPLATE_UNSUPPORTED_'+s);
        };
        const render=node=>{if(node.kind==='char')return renderChar(node);if(node.kind==='line')return node.nil?'':seq(visible(node));if(node.kind==='template')return renderTemplate(node);if(node.kind==='pile')return '\\begin{gathered}'+visible(node).map(render).join(' \\\\ ')+'\\end{gathered}';if(node.kind==='matrix'){const ch=visible(node),cells=ch.map(render);if(cells.length<node.rows*node.cols)throw new Error('MTEF_MATRIX_CELLS');const rows=[];for(let r=0;r<node.rows;r++)rows.push(cells.slice(r*node.cols,(r+1)*node.cols).join(' & '));return '\\begin{matrix}'+rows.join(' \\\\ ')+'\\end{matrix}';}if(['style','meta'].includes(node.kind))return '';throw new Error('MTEF_NODE_UNSUPPORTED');};
        const latex=seq(nodes).trim();let depth=0,escape=false;for(const ch of latex){if(escape){escape=false;continue;}if(ch==='\\'){escape=true;continue;}if(ch==='{')depth++;if(ch==='}'&&--depth<0)return null;}if(depth!==0||!latex||latex.length>20000)return null;return latex;
    }catch(_){return null;}
}
function hvExtractMtefLatex(oleBytes){
    const native=hvCfbReadStream(oleBytes,'Equation Native')||new Uint8Array(oleBytes);if(!native)return null;let payload=native;
    if(native.length>=28){const dv=new DataView(native.buffer,native.byteOffset,native.byteLength),header=dv.getUint16(0,true),version=dv.getUint32(2,true),size=dv.getUint32(8,true);if(header>=28&&header<=native.length&&version===0x00020000&&size>0&&header+size<=native.length)payload=native.subarray(header,header+size);}
    return hvMtefToLatex(payload);
}
var hvMetafileConverterPromise=null;
async function hvConvertMetafile(bytes){
    try{if(!hvMetafileConverterPromise)hvMetafileConverterPromise=import('https://cdn.jsdelivr.net/npm/emf-converter@5.0.15/+esm');const mod=await hvMetafileConverterPromise,fn=mod.convertMetafileToDataUrl||mod.default?.convertMetafileToDataUrl;if(typeof fn!=='function')return null;const buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);return await fn(buffer,{maxWidth:2400,maxHeight:1800});}catch(_){return null;}
}
async function hvExtractDocxFile(file){
    const zip=await hvReadZip(await file.arrayBuffer()),docXml=await zip.get('word/document.xml');if(!docXml)throw new Error('Không tìm thấy word/document.xml.');
    const stylesBytes=await zip.get('word/styles.xml'),stylesXml=stylesBytes?new TextDecoder().decode(stylesBytes):'';
    const relBytes=await zip.get('word/_rels/document.xml.rels'),relTree=relBytes?hvXmlTree(new TextDecoder().decode(relBytes)):null,rels={};
    if(relTree)hvXmlDescendants(relTree,'Relationship').forEach(r=>{const id=hvXmlAttr(r,'Id'),target=hvXmlAttr(r,'Target'),mode=hvXmlAttr(r,'TargetMode');if(id&&target&&mode!=='External')rels[id]=target;});
    const parsed=hvDocxXmlToBlocks(new TextDecoder().decode(docXml),stylesXml),images=[],imageById=new Map(),warnings=[];
    const imageIds=[...new Set(parsed.imageRefs||[])],oleIds=[...new Set(parsed.oleIds||[])];
    for(const rid of imageIds){
        const target=rels[rid];if(!target){const item={id:rid,missing:true,name:rid};images.push(item);imageById.set(rid,item);continue;}
        const path=hvResolveZipPath('word/document.xml',target),bytes=await zip.get(path);if(!bytes){const item={id:rid,missing:true,name:path};images.push(item);imageById.set(rid,item);continue;}
        const mime=hvMimeFromName(path),name=path.split('/').pop(),metafile=/\.(?:wmf|emf)$/i.test(path);let dataUrl=hvBytesToDataUrl(bytes,mime);
        if(metafile){const converted=await hvConvertMetafile(bytes);if(converted)dataUrl=converted;else warnings.push('Không chuyển đổi được '+name+'; bản gốc vẫn nằm trong DOCX và cần đối chiếu.');}
        const item={id:rid,name,mime:metafile&&dataUrl.startsWith('data:image/png')?'image/png':mime,size:bytes.length,dataUrl,renderedMetafile:metafile&&dataUrl.startsWith('data:image/png'),sourcePath:path};images.push(item);imageById.set(rid,item);
    }
    for(const rid of oleIds){
        const target=rels[rid];if(!target){warnings.push('OLE relationship '+rid+' không có Target trong document.xml.rels.');continue;}
        const path=hvResolveZipPath('word/document.xml',target),bytes=await zip.get(path);if(!bytes){warnings.push('Thiếu dữ liệu OLE '+path+'.');continue;}
        const latex=hvExtractMtefLatex(bytes),pairs=(parsed.olePairs||[]).filter(x=>x.oleId===rid),previewId=pairs.find(x=>x.previewId)?.previewId;
        if(latex){const targetImage=previewId?imageById.get(previewId):null;if(targetImage)targetImage.mathLatex=latex;else{const item={id:rid,name:path.split('/').pop(),mime:'application/x-mathtype',mathLatex:latex,sourcePath:path};images.push(item);imageById.set(rid,item);}}
        else warnings.push('Không giải mã cấu trúc Equation Native của '+path+'; nếu DOCX có WMF/EMF preview, parser sẽ hiển thị preview thay vì tự đoán LaTeX.');
    }
    parsed.images=images;parsed.warnings=warnings;
    if(images.some(x=>x.missing))parsed.warnings.push('Có hình thiếu relationship hoặc tệp media; không chèn placeholder giả vào nội dung câu hỏi.');
    return parsed;
}
function hvExamStripStyle(s){
    return String(s||'').replace(/[⟦\[]+\s*HVSTYLE\s*:[^⟧\]]*[⟧\]]+/gi,'').replace(/\[\[?HVSTYLE:[^\]]+\]\]?/gi,'').replace(/\[!b:\$([\s\S]*?)\$\]/gi,'$1').replace(/\[!i:\$([\s\S]*?)\$\]/gi,'$1').replace(/\[!u:\$([\s\S]*?)\$\]/gi,'$1').replace(/\[!m:\$((?:math_?type|mathtype)_?\d+)\$\]/gi,(_,id)=>'[img:$'+id+'$]').replace(/\[!m:\$([\s\S]*?)\$\]/gi,'$1').replace(/\[(?:img|image)_?(\d+)\]/gi,(_,id)=>'[img:$'+id+'$]').replace(/\u00a0/g,' ').replace(/[\t ]+/g,' ').trim();
}
function hvExamCleanRichText(value){
    const ids=[];const protectedText=String(value||'').replace(/\[img:\$([^$]+)\$\]/gi,(_,id)=>{ids.push(id);return '__PHUB_IMAGE_'+(ids.length-1)+'__';});
    let clean=hvExamStripStyle(protectedText);
    clean=clean.replace(/__PHUB_IMAGE_(\d+)__/g,(_,n)=>'[img:$'+(ids[Number(n)]||'')+'$]');
    return clean;
}
function hvExamDisplayText(value){return hvExamCleanRichText(value).replace(/\[img:\$[^$]+\$\]/gi,'').replace(/\$\$?([\s\S]+?)\$\$?/g,'$1').replace(/\\left\s*/g,'').replace(/\\right\s*/g,'').replace(/\s{2,}/g,' ').trim();}
var hvKatexLoadPromise=null, hvMathJaxLoadPromise=null;
function hvLoadScriptOnce(src, marker) {
    return new Promise((resolve,reject)=>{
        const existing=document.querySelector('script[data-hv-lib="'+marker+'"]');
        if(existing){if(existing.dataset.loaded==='1')resolve(true);else{existing.addEventListener('load',()=>resolve(true),{once:true});existing.addEventListener('error',reject,{once:true});}return;}
        const script=document.createElement('script');script.src=src;script.async=true;script.dataset.hvLib=marker;script.onload=()=>{script.dataset.loaded='1';resolve(true);};script.onerror=()=>{script.remove();reject(new Error('Không tải được '+marker));};document.head.appendChild(script);
    });
}
function hvLoadKatex() {
    if(window.katex&&typeof window.katex.renderToString==='function')return Promise.resolve(true);
    if(!hvKatexLoadPromise){
        hvKatexLoadPromise=(async()=>{
            if(!document.querySelector('link[data-hv-katex-css]')){const css=document.createElement('link');css.rel='stylesheet';css.href='https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css';css.dataset.hvKatexCss='1';document.head.appendChild(css);}
            await hvLoadScriptOnce('https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js','katex-core');
            if(!window.renderMathInElement){try{await hvLoadScriptOnce('https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js','katex-auto-render');}catch(_){}}
            return !!(window.katex&&typeof window.katex.renderToString==='function');
        })().catch(err=>{hvKatexLoadPromise=null;throw err;});
    }
    return hvKatexLoadPromise;
}
function hvLoadMathJaxFallback() {
    if(window.MathJax&&typeof window.MathJax.typesetPromise==='function')return Promise.resolve(true);
    if(!hvMathJaxLoadPromise){
        window.MathJax={tex:{inlineMath:[['$','$'],['\\\\(','\\\\)']],displayMath:[['$$','$$'],['\\\\[','\\\\]']]},options:{skipHtmlTags:['script','noscript','style','textarea','pre','code']},startup:{typeset:false}};
        hvMathJaxLoadPromise=hvLoadScriptOnce('https://cdn.jsdelivr.net/npm/mathjax@3.2.2/es5/tex-mml-chtml.js','mathjax').then(()=>window.MathJax.startup?.promise).catch(err=>{hvMathJaxLoadPromise=null;throw err;});
    }
    return hvMathJaxLoadPromise;
}
function sanitizeLatexForKatex(latex){
    let tex=String(latex==null?'':latex).replace(/[\u0000-\u001F\u007F\uE000-\uF8FF\uFFFD]/g,' ');
    try{if(window.HVDocumentIntelligence?.sanitizeLatex)tex=window.HVDocumentIntelligence.sanitizeLatex(tex);}catch(_){}
    tex=tex.replace(/\\text\s*\{\s*-\s*\}/g,'-').replace(/\\text\s*\{\s*;\s*\}/g,';').replace(/\\text\s*\{\s*=\s*\}/g,'=')
      .replace(/\\left\s*/g,'').replace(/\\right\s*/g,'');
    // MathType sometimes drops the command slash after the "BS" magnetic-field prefix.
    tex=tex.replace(/\b(BS)(arcsin|arccos|arctan|sin|cos|tan|cot|ln|log|lg)\b/gi,(_,base,fn)=>base+'\\'+fn);
    // A MathType spacing glyph may leave a blank between a numeric coefficient and its operator.
    tex=tex.replace(/(\d)\s+((?:\\)?(?:arcsin|arccos|arctan|sin|cos|tan|cot|ln|log|lg))(?![A-Za-z])/gi,'$1$2');
    tex=tex.replace(/\\(arcsin|arccos|arctan|sin|cos|tan|cot|ln|log|lg)\s*\[\s*\]/gi,'\\$1');
    // Recover a missing command slash where a math token starts at a boundary or after digits.
    tex=tex.replace(/(?<![A-Za-z\\])(arcsin|arccos|arctan|sin|cos|tan|cot|ln|log|lg)(?![A-Za-z])/gi,'\\$1');
    // KaTeX needs a real separator between every named operator and its argument.
    tex=tex.replace(/\\(arcsin|arccos|arctan|sin|cos|tan|cot|ln|log|lg)(?![A-Za-z])\s*/gi,'\\$1 ');
    return tex.trim();
}
function hvExamNormalizeLatex(value){return sanitizeLatexForKatex(value);}
function hvExamMathSourceHTML(latex,display){
    const tex=sanitizeLatexForKatex(latex).trim();if(!tex)return '';
    return '<span class="hv-exam-math hv-exam-math-source" data-hv-display="'+(display?'1':'0')+'">'+(display?'$$':'$')+escapeHtml(tex)+(display?'$$':'$')+'</span>';
}
function hvExamTextRichHTML(value){
    const source=String(value||''),re=/\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|(?<!\\)\$((?:\\.|[^$\\\n])+?)\$/g;
    const renderPlain=part=>{let html='',last=0,m;re.lastIndex=0;while((m=re.exec(part))){html+=escapeHtml(part.slice(last,m.index));const display=m[1]!==undefined||m[2]!==undefined,tex=m[1]??m[2]??m[3]??m[4]??'';html+=hvExamMathSourceHTML(tex,display);last=re.lastIndex;}html+=escapeHtml(part.slice(last));return html;};
    let out='',last=0,underlined=false,tokenRe=/⟦HVU⟧|⟦\/HVU⟧/g,m;
    while((m=tokenRe.exec(source))){const html=renderPlain(source.slice(last,m.index)).replace(/\n/g,'<br>');out+=underlined?'<u class="hv-exam-preserved-underline">'+html+'</u>':html;underlined=m[0]==='⟦HVU⟧';last=tokenRe.lastIndex;}
    const tail=renderPlain(source.slice(last)).replace(/\n/g,'<br>');out+=underlined?'<u class="hv-exam-preserved-underline">'+tail+'</u>':tail;return out;
}
function hvRenderExamMath(root){
    if(!root)return Promise.resolve(false);
    const hasSource=!!root.querySelector?.('.hv-exam-math-source');
    const hasRaw=!!(root.textContent&&/(?:\\(?:frac|dfrac|tfrac|sqrt|sum|int|vec|alpha|beta|gamma|Delta|Phi|pi|theta|cdot|times)|\$)/.test(root.textContent));
    if(!hasSource&&!hasRaw)return Promise.resolve(false);
    return hvLoadKatex().then(()=>{
        const nodes=[...(root.querySelectorAll?.('.hv-exam-math-source')||[])];let rendered=0;
        nodes.forEach(node=>{
            if(node.dataset?.hvRendered==='1')return;
            const raw=String(node.textContent||'').trim();let tex=sanitizeLatexForKatex(raw),display=node.dataset?.hvDisplay==='1';
            if(raw.startsWith('$$')&&raw.endsWith('$$')){tex=sanitizeLatexForKatex(raw.slice(2,-2));display=true;}
            else if(raw.startsWith('$')&&raw.endsWith('$'))tex=sanitizeLatexForKatex(raw.slice(1,-1));
            else if(raw.startsWith('\\[')&&raw.endsWith('\\]')){tex=sanitizeLatexForKatex(raw.slice(2,-2));display=true;}
            else if(raw.startsWith('\\(')&&raw.endsWith('\\)'))tex=sanitizeLatexForKatex(raw.slice(2,-2));
            try{
                const html=window.katex.renderToString(tex,{displayMode:display,throwOnError:true,strict:'ignore',trust:false});
                if(/katex-error/.test(String(html)))throw new Error('KATEX_PARSE_ERROR');
                node.innerHTML=html;node.dataset.hvRendered='1';node.classList?.remove('hv-exam-math-source','hv-exam-math-error');node.classList?.add('hv-exam-math-rendered');rendered++;
            }catch(_){
                // Fail closed: a rare unsupported formula is shown as clean plain text, never red KaTeX markup.
                node.textContent=tex;node.dataset.hvRendered='1';node.classList?.remove('hv-exam-math-source','hv-exam-math-error');node.classList?.add('hv-exam-math-fallback');
            }
        });
        if(typeof window.renderMathInElement==='function'){
            try{window.renderMathInElement(root,{delimiters:[{left:'$$',right:'$$',display:true},{left:'\\[',right:'\\]',display:true},{left:'$',right:'$',display:false},{left:'\\(',right:'\\)',display:false}],throwOnError:true,strict:'ignore'});}catch(_){/* Leave unmatched raw text readable. */}
        }
        return rendered>0||hasRaw;
    }).catch(()=>hvLoadMathJaxFallback().then(()=>window.MathJax.typesetPromise([root])).then(()=>true).catch(()=>false));
}
function hvExamRichHTML(value,images){
    const source=hvExamCleanRichText(value),list=Array.isArray(images)?images:[];let out='',last=0,re=/\[img:\$([^$]+)\$\]/gi,m;
    while((m=re.exec(source))){out+=hvExamTextRichHTML(source.slice(last,m.index));const image=list.find(x=>String(x.id||x.parserImageId||x.sourceId||'')===m[1]);
        if(image?.mathLatex)out+=hvExamMathSourceHTML(image.mathLatex,false);
        else {
            const src=image?.dataUrl&&/^data:image\/(?:png|jpe?g|gif|webp|bmp|tiff?|svg\+xml);base64,/i.test(image.dataUrl)?image.dataUrl:(/^https?:\/\//i.test(String(image?.url||image?.src||''))?String(image.url||image.src):'');
            if(src)out+='<img src="'+escapeHtml(src)+'" alt="Hình/công thức trong đề" class="max-w-full rounded-lg my-2" loading="lazy" style="display:block;max-width:100%;max-height:480px;object-fit:contain;margin:8px auto;border-radius:8px">';
        }
        last=re.lastIndex;
    }
    out+=hvExamTextRichHTML(source.slice(last));return out;
}
function hvExamTableHTML(tables,images){
    const list=Array.isArray(tables)?tables:[];
    return list.map((table,ti)=>{const rows=Array.isArray(table?.rows)?table.rows:[];if(!rows.length)return '';
        const cell=(value,header)=>'<'+(header?'th':'td')+' style=\"border:1px solid #cbd5e1;padding:7px 10px;text-align:center;vertical-align:middle;white-space:pre-wrap;min-width:54px;'+(header?'background:#eef5f8;color:#173548;font-weight:800;':'background:#fff;color:#263b49;')+'\">'+hvExamRichHTML(String(value??''),images)+'</'+(header?'th':'td')+'>';
        const first=rows[0]||[];return '<div class=\"hv-exam-table-scroll\" role=\"region\" aria-label=\"Bảng số liệu '+(ti+1)+'\" tabindex=\"0\" style=\"max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch;margin:10px 0 14px;border:1px solid #cbd5e1;border-radius:10px;background:#fff\"><table class=\"hv-exam-data-table\" style=\"border-collapse:collapse;width:max-content;min-width:100%;font-size:12px;line-height:1.55\"><thead><tr>'+first.map(x=>cell(x,true)).join('')+'</tr></thead><tbody>'+rows.slice(1).map(row=>'<tr>'+(Array.isArray(row)?row: [row]).map(x=>cell(x,false)).join('')+'</tr>').join('')+'</tbody></table></div>';
    }).join('');
}
function hvExamPreviewStemHTML(question,images){
    const context=String(question?.shared_context||question?.group_context||question?.sharedContext||'').trim();
    const stem=String(question?.text||'');
    return (context?'<div class=\"hv-import-context\" style=\"font-size:11px;line-height:1.65;background:#f1f7fa;border-left:3px solid #6aa6b5;border-radius:8px;padding:9px 11px;margin:5px 0 9px\">'+hvExamRichHTML(context,images)+'</div>':'')+
        '<div class=\"hv-import-stem\">'+hvExamRichHTML(stem,images)+'</div>'+hvExamTableHTML(question?.tables,images);
}
function hvExamStyles(s){const m=String(s||'').match(/⟦HVSTYLE:([^⟧]+)⟧/gi)||[];return m.flatMap(x=>{const a=x.match(/HVSTYLE:([^⟧]+)/i);return a?a[1].split(',').map(z=>z.trim().toLowerCase()):[];}).filter(Boolean);}
function hvExamNormalize(s){return hvExamStripStyle(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').replace(/[^a-z0-9]+/g,' ').trim();}
function hvExamValueType(token){
    const s=String(token||'').replace(/[\u00a0\s]/g,'').replace(/[|]/g,'').trim();
    if(/^[A-H]$/i.test(s)||/^[A-H](?:[,;/][A-H])+$/i.test(s)||/^[A-H]{2,8}$/i.test(s))return 'mcq';
    const tf=s.toUpperCase().replace(/D/g,'Đ').replace(/T/g,'Đ').replace(/F/g,'S');
    if(/^[ĐS]{2,8}$/.test(tf))return 'tf';
    if(/^-?\d+(?:[,.]\d+)?$/.test(s))return 'short';
    return '';
}
function hvExamTableHasAcademicSignals(rows){
    if(!Array.isArray(rows)||!rows.length)return false;
    const grid=rows.map(row=>(Array.isArray(row)?row:[row]).map(x=>hvExamStripStyle(String(x??'')).trim()));
    const flat=grid.flat(),raw=flat.join(' '),normalized=hvExamNormalize(raw);
    const explicitTitle=flat.some(x=>/^(?:ĐÁP\s*ÁN|BẢNG\s+ĐÁP\s*ÁN|ANSWER\s+KEY)(?:\s|[:：-]|$)/i.test(x));
    if(explicitTitle)return false;
    // These are question content, not answer-key rows, even when cells contain A/B/C/D.
    if(flat.some(x=>/^\s*(?:\*\s*|\[x\]\s*|[✓✔]\s*)?[A-D][.)]\s+\S/i.test(x)||/^\s*[a-d][)]\s+\S/.test(x)))return true;
    if(/[\[(]\s*-?\d+(?:[,.]\d+)?\s*[;,]\s*-?\d+(?:[,.]\d+)?\s*[\])]/.test(raw))return true;
    const academicTerms=/\b(?:diem so|so hoc sinh|so ngay|so thanh vien|tan so|tan suat|chieu cao|can nang|khoi luong|the tich|quang duong|van toc|gia toc|thoi gian|nhiet do|ap suat|dien ap|hieu dien the|cuong do|dien tro|nong do|so mol|phan ung|sinh truong|dan so|san luong|doanh thu|kim ngach|giai doan|nam|ty le|ti le|chi tieu|don vi|experiment|measurement|frequency|population|production|revenue|year|stage|period|temperature|pressure|voltage|current|resistance|concentration|volume|mass|distance|velocity|acceleration|growth)\b/;
    if(academicTerms.test(normalized))return true;
    if(/\(\s*(?:m\s*\/\s*s|km\s*\/\s*h|kg|g|mol|%|°\s*c|v|a|ω|cm\s*³|m\s*³|triệu|tỷ)\s*\)/i.test(raw))return true;
    return false;
}
function hvExamTableLooksLikeAnswer(rows){
    // Statistical data tables are never answer keys unless explicitly titled or structurally keyed.
    if(!Array.isArray(rows)||!rows.length)return false;
    const grid=rows.map(row=>(Array.isArray(row)?row:[row]).map(x=>hvExamStripStyle(String(x??'')).replace(/[\u00a0]/g,' ').trim()));
    const flat=grid.flat(),joined=flat.join(' ');
    const explicitTitle=flat.some(x=>/^(?:ĐÁP\s*ÁN|BẢNG\s+ĐÁP\s*ÁN|ANSWER\s+KEY)(?:\s|[:：-]|$)/i.test(x));
    if(explicitTitle)return true;
    if(hvExamTableHasAcademicSignals(grid))return false;
    const numberCell=x=>/^(?:Câu\s*)?\d{1,3}$/i.test(String(x||'').trim());
    const valueCell=x=>!!hvExamValueType(String(x||'').trim());
    const keyHeader=flat.some(x=>/^(?:câu(?:\s*hỏi)?|số\s*câu|so\s*cau|đáp\s*án(?:\s*đúng)?|dap\s*an|answer|question)$/i.test(hvExamNormalize(x)));
    const codeHeaders=[];
    grid.forEach((row,ri)=>row.forEach((cell,ci)=>{const m=String(cell).match(/(?:Mã\s*đề|Ma\s*de|Exam\s*code)\s*[:#-]?\s*([A-Z0-9_-]+)/i);if(m)codeHeaders.push({row:ri,col:ci,code:m[1].toUpperCase()});}));
    const uniqueCodes=[...new Set(codeHeaders.map(x=>x.code))];
    if(uniqueCodes.length>=2){
        for(const header of grid){
            const positions=[];header.forEach((cell,ci)=>{const m=String(cell).match(/(?:Mã\s*đề|Ma\s*de|Exam\s*code)\s*[:#-]?\s*([A-Z0-9_-]+)/i);if(m)positions.push(ci);});
            if(positions.length<2)continue;
            if(grid.slice(grid.indexOf(header)+1).some(row=>numberCell(row[0])&&positions.every(ci=>valueCell(row[ci]))))return true;
            // Repeated number/answer pairs may appear under grouped code columns.
            if(grid.slice(grid.indexOf(header)+1).some(row=>positions.every(ci=>ci>0&&numberCell(row[ci-1])&&valueCell(row[ci]))))return true;
        }
    }
    for(let r=0;r<grid.length-1;r++){
        const a=grid[r],b=grid[r+1];
        if(a.length>=2&&a.length===b.length&&a.every(numberCell)&&b.every(valueCell)){
            const numericAnswers=b.every(x=>hvExamValueType(x)==='short');
            if(!numericAnswers||keyHeader)return true;
        }
    }
    for(const row of grid){
        if(row.length>=4&&row.length%2===0&&row.every((x,i)=>i%2===0?numberCell(x):valueCell(x))){
            if(row.some((x,i)=>i%2===1&&hvExamValueType(x)!=='short')||keyHeader)return true;
        }
        if(row.length===2&&numberCell(row[0])&&valueCell(row[1])){
            if(hvExamValueType(row[1])!=='short'||keyHeader)return true;
        }
        if(row.length>=3&&numberCell(row[0])&&hvExamValueType(row.slice(1).join(''))==='tf')return true;
    }
    if(grid.length>=2&&grid.every(row=>row.length===1)&&numberCell(grid[0][0])&&valueCell(grid[1][0])){
        if(hvExamValueType(grid[1][0])!=='short'||keyHeader)return true;
    }
    if(keyHeader&&grid.some(row=>row.length>=2&&row.some(numberCell)&&row.some(valueCell)))return true;
    return false;
}
function hvExamToTF(token){
    const chars=String(token||'').replace(/[\s,;/|\-]/g,'').toUpperCase().replace(/D/g,'Đ').replace(/T/g,'Đ').replace(/F/g,'S');
    if(!/^[ĐS]{2,8}$/.test(chars))return null;
    const out={};[...chars].forEach((v,i)=>out[String.fromCharCode(97+i)]=v==='Đ');return out;
}
function hvExamTableLooksLikeAnswerVector(rows){
    if(!Array.isArray(rows)||!rows.length)return false;
    const cells=rows.flatMap(row=>Array.isArray(row)?row:[row]).map(x=>hvExamStripStyle(String(x??'')).trim()).filter(Boolean);
    if(cells.length<2||cells.some(x=>/(?:Mã\s*đề|Ma\s*de|Exam\s*code)/i.test(x)))return false;
    const headers=/^(?:câu|câu hỏi|số câu|đáp án|answer|question)$/i;
    if(cells.some(x=>headers.test(x)))return false;
    // A positional vector is accepted only after a standalone terminal answer
    // heading; it is mapped against the parsed question types and actual lengths.
    return cells.every(x=>/^[A-H]$/i.test(x)||/^[ĐDSđdsFfTt]{2,8}$/.test(x)||/^-?\d+(?:[,.]\d+)?$/.test(x)||/^[\p{L}\p{N}_+\-./^{}()%]+$/u.test(x));
}
function parseAnswerTables(tablesAfterDapAn){
    const list=Array.isArray(tablesAfterDapAn)?tablesAfterDapAn:[],records=[],seen=new Set(),structured=hvExamParseAnswerKey('',list);
    (structured.records||[]).forEach(record=>{const key=[record.code||'',record.sectionIndex??'',record.type,record.number,record.token].join('|');if(!seen.has(key)){seen.add(key);records.push({...record});}});
    const slots={mcq:0,tf:0,short:0};
    list.forEach((table,index)=>{
        const rows=table?.gridRows||table?.rows||[],flat=Array.isArray(rows)?rows.flatMap(row=>Array.isArray(row)?row:[row]).map(x=>hvExamStripStyle(String(x??'')).trim()).filter(Boolean):[];
        if(!hvExamTableLooksLikeAnswerVector(rows)||!flat.length)return;
        // Structured number/value tables were already parsed above. Positional
        // vectors retain legacy compatibility without any fixed question count.
        const tableHasStructuredPair=(structured.records||[]).some(r=>String(r.origin||'').includes('tbl'+(table.source||'table')+'-'+(table.id??index)));
        if(tableHasStructuredPair)return;
        flat.forEach(token=>{
            let type='short';if(/^[A-H]$/i.test(token))type='mcq';else if(/^[ĐDSđdsFfTt]{2,8}$/.test(token))type='tf';
            const normalized=type==='tf'?token.toUpperCase().replace(/D/g,'Đ').replace(/F/g,'S').replace(/T/g,'Đ'):(type==='short'?token.replace(/(\d),(\d)/g,'$1.$2'):token.toUpperCase());
            records.push({slot:slots[type]++,type,token:normalized,code:null,sectionIndex:null,origin:'answer-table-positional-vector',sourceTableId:table.id??index});
        });
    });
    return {...structured,records,mcqTable:records.some(x=>x.type==='mcq'),mixedTable:records.some(x=>x.type==='tf'||x.type==='short'),mcqGridCount:slots.mcq,mixedGridCount:slots.tf+slots.short};
}
function hvExamMapAnswerTableRecords(parsedTables,questions){
    const source=parsedTables||{records:[]},qs=Array.isArray(questions)?questions:[];
    const byType={mcq:qs.filter(q=>['SINGLE_CHOICE','MULTIPLE_CHOICE'].includes(q.type)),tf:qs.filter(q=>q.type==='TRUE_FALSE'),short:qs.filter(q=>q.type==='SHORT_ANSWER'||(q.type==='ESSAY'&&/trả\s*lời\s*ngắn|short\s*answer|đáp\s*số/i.test(String(q.section_title||''))))};
    Object.values(byType).forEach(list=>list.sort((a,b)=>(a.section_index-b.section_index)||(a.sourceOrder-b.sourceOrder)));
    const records=[];let mcqCount=0,tfCount=0,shortCount=0;
    (source.records||[]).forEach(record=>{
        let q=null;
        if(Number.isInteger(record.slot))q=byType[record.type]?.[record.slot]||null;
        else if(Number.isFinite(Number(record.number))){const candidates=(byType[record.type]||[]).filter(item=>Number(item.questionIndex)===Number(record.number));if(Number.isInteger(record.sectionIndex)){q=candidates.find(item=>Number(item.section_index)===Number(record.sectionIndex))||null;}else if(candidates.length===1)q=candidates[0];}
        if(!q)return;
        records.push({...record,number:Number(q.questionIndex)||Number(record.number)||record.slot+1,sectionIndex:q.section_index,questionId:q.id});
        if(record.type==='mcq')mcqCount++;else if(record.type==='tf')tfCount++;else if(record.type==='short')shortCount++;
    });
    return {...source,records,mcqCount,tfCount,shortCount};
}

function hvExamParseAnswerKey(source,tables){
    const text=String(source||'').replace(/\r\n?/g,'\n'),records=[],codes=new Set(),tableList=Array.isArray(tables)?tables:[];
    const add=(number,token,code,sectionIndex,origin)=>{
        const type=hvExamValueType(token);if(!type)return;
        records.push({number:Number(number)||null,type,token:String(token).replace(/[\u00a0]/g,' ').trim(),code:code||null,sectionIndex:Number.isInteger(sectionIndex)?sectionIndex:null,origin:origin||'text'});
    };
    const isNumberCell=x=>/^(?:Câu\s*)?\d{1,3}$/i.test(String(x||'').trim());
    const addPair=(n,v,code,origin)=>{
        if(!isNumberCell(n))return false;
        const token=String(v||'').trim();if(!hvExamValueType(token))return false;
        add(String(n).replace(/^Câu\s*/i,''),token,code,null,origin);return true;
    };
    const scanRows=(inputRows,origin)=>{
        if(!Array.isArray(inputRows)||!inputRows.length)return;
        const rows=inputRows.map(r=>(Array.isArray(r)?r:[r]).map(c=>String(c??'').replace(/[\u00a0]/g,' ').trim()));let hasMultiCodeHeader=false;
        rows.flat().forEach(cell=>{
            const cm=cell.match(/(?:Mã\s*đề|Ma\s*de|Exam\s*code)\s*[:#-]?\s*([A-Z0-9_-]+)/i);if(cm)codes.add(cm[1].toUpperCase());
            const pair=cell.match(/^(?:Câu\s*)?(\d{1,3})\s*[-.:)]\s*(.+)$/i);if(pair)addPair(pair[1],pair[2],null,origin+'-cell-pair');
        });
        // Multi-exam-code header: preserve a separate answer stream for each code.
        for(let ri=0;ri<rows.length;ri++){
            const header=rows[ri],codeCols=[];
            header.forEach((cell,ci)=>{const m=cell.match(/(?:Mã\s*đề|Ma\s*de|Exam\s*code)\s*[:#-]?\s*([A-Z0-9_-]+)/i);if(m)codeCols.push({col:ci,code:m[1].toUpperCase()});});
            if(codeCols.length>=2){
                hasMultiCodeHeader=true;codeCols.forEach(x=>codes.add(x.code));
                for(let r=ri+1;r<rows.length;r++){
                    const row=rows[r];
                    // Long layout: question number in first cell, one answer per code column.
                    if(isNumberCell(row[0]))codeCols.forEach(c=>addPair(row[0],row[c.col],c.code,origin+'-exam-code'));
                    // Wide layout: number/answer pairs are repeated under each code block.
                    for(let c=0;c+1<row.length;c+=2){const m=row[c].match(/^(?:Câu\s*)?(\d{1,3})$/i);if(m&&codeCols.some(x=>x.col===c+1))add(m[1],row[c+1],codeCols.find(x=>x.col===c+1).code,null,origin+'-exam-code');}
                }
            }
        }
        if(hasMultiCodeHeader)return;
        // Horizontal 2-row keys, with optional leading Câu / Đáp án header cells.
        for(let ri=0;ri<rows.length-1;ri++){
            const nums=rows[ri],answers=rows[ri+1];if(nums.length<2||nums.length!==answers.length)continue;
            const numberStart=/^(?:câu|cau|question|số câu|so cau)$/i.test(nums[0]||'')?1:0;
            const answerStart=/^(?:đáp án|dap an|answer|đáp án đúng)$/i.test(answers[0]||'')?1:0;
            if(nums.length-numberStart!==answers.length-answerStart)continue;
            const values=nums.slice(numberStart).map((n,i)=>({n:String(n).replace(/^Câu\s*/i,''),v:answers.slice(answerStart)[i]}));
            if(!values.every(x=>isNumberCell(x.n)))continue;
            const ids=values.map(x=>Number(x.n)),ascending=ids.every((n,i)=>i===0||n===ids[i-1]+1);
            if(ascending)values.forEach(x=>addPair(x.n,x.v,null,origin+'-horizontal-header'));
        }
        // Vertical two-column key: each row is [question number, answer].
        if(rows.length>=2&&rows.every(row=>row.length===2&&isNumberCell(row[0])&&hvExamValueType(row[1]))){const ids=rows.map(row=>Number(String(row[0]).replace(/^Câu\s*/i,'')));const sequential=ids.every((n,i)=>i===0||n===ids[i-1]+1);if(sequential)rows.forEach(row=>addPair(row[0],row[1],null,origin+'-vertical-row'));}
        // Single-column vertical key: alternating question number / answer rows.
        if(rows.length>=2&&rows.every(row=>row.length===1)&&rows.length%2===0){
            for(let i=0;i+1<rows.length;i+=2)addPair(rows[i][0],rows[i+1][0],null,origin+'-vertical-column');
        }
        // Vertical parallel pairs across a wide row: 1 | A | 11 | B | 21 | C.
        rows.forEach(row=>{
            if(row.length<4)return;
            for(let c=0;c+1<row.length;c+=2){
                const m=row[c].match(/^(?:Câu\s*)?(\d{1,3})$/i);if(m)addPair(m[1],row[c+1],null,origin+'-vertical');
            }
        });
        // A row with question number followed by four separate Đ/S cells.
        rows.forEach(row=>{
            if(row.length>=3&&isNumberCell(row[0])){
                const seq=row.slice(1).join('');if(hvExamValueType(seq)==='tf')add(String(row[0]).replace(/^Câu\s*/i,''),seq,null,origin+'-tf-cells');
            }
        });
        // Compact pairs in one row: 1 | A | 2 | C | 3 | B.
        rows.forEach(row=>{if(row.length<4)return;const allSequentialIntegers=row.every(x=>/^\d+$/.test(x))&&row.every((x,i)=>i===0||Number(x)===Number(row[i-1])+1);if(allSequentialIntegers)return;for(let c=0;c+1<row.length;c+=2)addPair(row[c],row[c+1],null,origin+'-compact');});
    };
    tableList.filter(t=>t&&(t.answerArea===true||t.answerArea===undefined||t.looksLikeAnswer||t.afterDapAn===true)).forEach((t,i)=>scanRows(t.gridRows||t.rows||t,(t.source||'table')+'-tbl'+(t.id??i))); 

    // Hand-typed answer key: caller supplies only the answer-key tail, never the whole exam body.
    const pairRe=/(?:^|\n|\s)(?:Câu\s*)?(\d{1,3})\s*[-.:)]\s*([A-H](?:\s*[,;/]\s*[A-H])?)(?=\s|$|[,;])/gi;let m;
    while((m=pairRe.exec(text)))add(m[1],m[2].replace(/\s/g,''),null,null,'inline-mcq');
    const tfRe=/(?:^|\n|\s)(?:Câu\s*)?(\d{1,3})\s*[:.)-]\s*((?:[ĐđDSsFf](?:\s*[,;/\-|]\s*[ĐđDSsFf]){1,7})|[ĐđDSsFf]{2,8})(?=\s|$|[,;])/gi;
    while((m=tfRe.exec(text)))if(hvExamValueType(m[2])==='tf')add(m[1],m[2],null,null,'inline-tf');
    const shortRe=/(?:^|\n|\s)(?:Câu\s*)?(\d{1,3})\s*[:.)-]\s*(-?\d+(?:[,.]\d+)?)(?=\s|$|[,;])/gi;
    while((m=shortRe.exec(text)))add(m[1],m[2],null,null,'inline-short');
    const compact=/(?:^|[\s,;|])(?:Câu\s*)?(\d{1,3})\s+([A-H])(?=$|[\s,;|])/gim;
    while((m=compact.exec(text)))add(m[1],m[2],null,null,'compact-text');
    const noSpace=/(?:^|[\s,;|])(?:Câu\s*)?(\d{1,3})([A-H])(?=$|[\s,;|])/gim;
    while((m=noSpace.exec(text)))add(m[1],m[2],null,null,'compact-text-nospace');

    // Deduplicate identical records, but keep values belonging to different exam codes or sections.
    const dedup=new Map();records.forEach((r,i)=>{r.sequence=i;const tableGroup=String(r.origin||'').replace(/-(?:horizontal|vertical|compact|tf-cells|exam-code|cell-pair)$/,'');const key=[r.code||'',r.sectionIndex??'',r.type,r.number||'',r.token,tableGroup].join('|');if(!dedup.has(key))dedup.set(key,r);});
    const all=[...dedup.values()],byCode={};all.forEach(r=>{const key=r.code||'__default';(byCode[key]||(byCode[key]=[])).push(r);});
    return {records:all,available_exam_codes:[...codes].sort(),byCode,mcq:all.filter(x=>x.type==='mcq'),tf:all.filter(x=>x.type==='tf'),short:all.filter(x=>x.type==='short')};
}
function hvExamOutlierOption(options,question){
    const context=[question&&question.text||'',question&&question.section_title||'',(question&&question.raw||[]).join(' ')].join(' '),suppressUnderline=/underlined\s+part|marked\s+[A-H]|pronunciation|different\s+sound|needs\s+correction|find\s+the\s+error|error\s+identification|phần\s+gạch\s+chân|tìm\s+lỗi\s+sai|phát\s+âm|trọng\s+âm/i.test(context);
    const signatures=options.map(o=>({label:o.label,style:(o.styles||hvExamStyles(o.raw)).filter(s=>(s==='bold'||s==='italic'||s==='underline'&&!suppressUnderline||s.startsWith('color=')||s.startsWith('highlight=')||s.startsWith('fill='))).sort().join('|')}));
    const counts=new Map();signatures.forEach(x=>counts.set(x.style,(counts.get(x.style)||0)+1));const ranked=[...counts.entries()].sort((a,b)=>b[1]-a[1]);
    if(ranked.length<2||ranked[0][1]<2||ranked[0][1]!==options.length-1)return null;const out=signatures.filter(x=>x.style!==ranked[0][0]);return out.length===1?out[0].label:null;
}
function hvExamNormalizeSplitLabelLine(value){
    // Word may split a visible label across runs: `c` + style marker + `)`.
    // Strip only markers embedded inside the label token; keep the original
    // fragment untouched so hvExamStyles(fragment) still sees color/bold data.
    return String(value||'')
        .replace(/^(?:\s*⟦HVSTYLE:[^⟧]*⟧\s*)+/,'')
        .replace(/^⟦HVU⟧/,'')
        .replace(/^(\s*(?:(?:\*\s*|\[\s*[xX]\s*\]\s*|[✓✔]\s*)?[A-Ha-h]))(?:\s*⟦HVSTYLE:[^⟧]*⟧|\s*⟦HVU⟧)+\s*([.)])/,'$1$2');
}
function hvExamSplitInlineOptions(line,allowLowerSequence){
    const source=String(line||'').replace(/\u00a0/g,' '),restore=value=>String(value||'').replace(/\u0000/g,' ');
    // Labels are recognized even when Word inserts formatting runs between the
    // letter and punctuation. Boundaries remain conservative to protect prose,
    // abbreviations (Mr., Dr., U.S., a.m., p.m.) and decimal numbers.
    const markerAfterLabel='(?:⟦HVSTYLE:[^⟧]*⟧|⟦HVU⟧)*';
    const splitLabels=(pattern,lower)=>{
        const matches=[];let m,previousLabel='',previousEnd=0;
        const re=new RegExp(pattern,'g');
        const isAbbreviation=text=>/(?:\b(?:mr|mrs|ms|dr|prof|st|rev|no|fig|eq|vs|etc|inc|jr|sr|u\.s|a\.m|p\.m)\.|\b\d+\.)$/i.test(String(text||'').trim());
        while((m=re.exec(source))){
            const index=m.index,markerPrefix=(m[0].match(/^(?:(?:⟦HVSTYLE:[^⟧]*⟧|⟦HVU⟧)\s*)*/)||[''])[0];
            const label=String(m[1]||'').toUpperCase(),prefix=source.slice(previousEnd,index),before=source.slice(0,index);
            const atStart=!before.trim();
            const visualBoundary=/(?:\t+| {2,})$/.test(prefix);
            const sentenceBoundary=/[.!?;:]\s+$/.test(prefix)&&(!previousLabel?label==='A':label===String.fromCharCode(previousLabel.charCodeAt(0)+1))&&!isAbbreviation(prefix.replace(/[.!?;:]\s+$/,'' )+'.');
            const orderedLowerSequence=lower&&allowLowerSequence===true&&previousLabel&&label===String.fromCharCode(previousLabel.charCodeAt(0)+1);
            const explicit=/^(?:\*\s*|\[\s*[xX]\s*\]\s*|[✓✔]\s*)/.test(m[0].slice(markerPrefix.length));
            if(!(atStart||visualBoundary||sentenceBoundary||orderedLowerSequence||explicit))continue;
            matches.push({index,end:re.lastIndex,label});previousLabel=label;previousEnd=re.lastIndex;
        }
        if(!matches.length)return [];
        const parts=[],leading=source.slice(0,matches[0].index).trim();if(leading)parts.push(restore(leading));
        for(let i=0;i<matches.length;i++){const start=matches[i].index,end=i+1<matches.length?matches[i+1].index:source.length;const piece=source.slice(start,end).trim();if(piece)parts.push(restore(piece));}
        return parts;
    };
    const upper=splitLabels('(?:(?:⟦HVSTYLE:[^⟧]*⟧|⟦HVU⟧)\\s*)*(?:\\*\\s*|\\[\\s*[xX]\\s*\\]\\s*|[✓✔]\\s*)?([A-H])'+markerAfterLabel+'[.)]\\s+',false);
    if(upper.length)return upper;
    const lower=splitLabels('(?:(?:⟦HVSTYLE:[^⟧]*⟧|⟦HVU⟧)\\s*)*([a-h])'+markerAfterLabel+'[).]\\s+',true);
    return lower.length?lower:[restore(source.trim())].filter(Boolean);
}
function hvExamQuestionStart(line){
    const s=String(line||'').replace(/^(?:\[img:\$[^$]+\$\]\s*)+/,'');
    return s.match(/^(?:Câu|Bài|Question)\s+\d+\s*[:.]/)||s.match(/^(\d{1,3})[.)]\s+/);
}
function hvExamCleanLines(source){
    let text=String(source||'');try{if(window.HVDocumentIntelligence?.cleanExtractedText)text=window.HVDocumentIntelligence.cleanExtractedText(text,{preserveLayout:true});}catch(_){}
    // Tabs and repeated spaces are meaningful layout separators in pasted/PDF
    // two-column option rows. Preserve them until the shared option splitter.
    const lines=text.replace(/\r\n?/g,'\n').replace(/\u00a0/g,' ').replace(/[\f\v]+/g,' ').split('\n').map(x=>x.replace(/^[ \t]+|[ \t]+$/g,'')).filter(Boolean),out=[];
    lines.forEach(line=>{if(out.length&&/-$/.test(out[out.length-1])&&/^[a-zà-ỹ]/iu.test(line)&&!hvExamQuestionStartMatch(line)){out[out.length-1]=out[out.length-1].slice(0,-1)+line;}else out.push(line);});return out;
}
function hvExamTakeTruthMarker(value){
    const text=String(value||''),patterns=[/\s*(?:->|→|=>|➜|⇒)\s*(Đúng|Sai|True|False|Đ|S|T|F)\s*$/i,/\s*-\s*(Đúng|Sai|True|False)\s*$/i,/\s*\((Đúng|Sai|True|False|Đ|S)\)\s*$/i,/\s*\[(Đúng|Sai|True|False|Đ|S|T|F)\]\s*$/i,/\s*([✓✔✗✘])\s*$/u];
    for(const re of patterns){const m=text.match(re);if(m){const v=String(m[1]).toLowerCase();return {content:text.slice(0,m.index).trim(),is_correct:['đúng','true','đ','t','✓','✔'].includes(v)};}}
    return {content:text.trim(),is_correct:null};
}
function hvExamTFStyleMarked(styles){
    const list=Array.isArray(styles)?styles:[];
    if(list.includes('underline'))return true;
    return list.some(item=>{const v=String(item||'').toLowerCase().trim();if(/^highlight=|^fill=/.test(v)){const c=v.split('=').slice(1).join('=').replace(/^#/,'');return !/^(?:none|transparent|auto|ffffff|fff|white|default|00000000)$/i.test(c);}
        if(v.startsWith('color=')){const c=v.slice(6).replace(/^#/,'');return !/^(?:default|auto|black|000000|000|1f1f1f|222222|333333)$/i.test(c);}
        return false;});
}
function hvPdfColorHex(value,mode){
    if(typeof value==='string'){
        const m=value.match(/#?([0-9a-f]{6})/i);if(m)return m[1].toLowerCase();
        const rgb=value.match(/rgb\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/i);if(rgb)return rgb.slice(1).map(x=>Math.max(0,Math.min(255,Number(x))).toString(16).padStart(2,'0')).join('');
    }
    if(Array.isArray(value)||ArrayBuffer.isView(value)){
        const a=Array.from(value).map(Number);if(mode==='gray'&&a.length){const n=Math.round(Math.max(0,Math.min(1,a[0]))*255).toString(16).padStart(2,'0');return n+n+n;}
        if(mode==='cmyk'&&a.length>=4){const [c,m,y,k]=a;return [1-c*(1-k)-k,1-m*(1-k)-k,1-y*(1-k)-k].map(x=>Math.round(Math.max(0,Math.min(1,x))*255).toString(16).padStart(2,'0')).join('');}
        if(a.length>=3)return a.slice(0,3).map(x=>Math.round(Math.max(0,Math.min(1,x))*255).toString(16).padStart(2,'0')).join('');
    }
    return null;
}
async function hvPdfGetTextColorHints(page,operatorList){
    try{
        const list=operatorList||await page.getOperatorList(),OPS=window.pdfjsLib?.OPS||{};let fill='000000';const hints=[];
        const textOps=new Set([OPS.showText,OPS.showSpacedText,OPS.nextLineShowText,OPS.nextLineSetSpacingShowText].filter(x=>x!==undefined));
        for(let i=0;i<list.fnArray.length;i++){
            const op=list.fnArray[i],args=list.argsArray[i]||[];let color=null;
            if(op===OPS.setFillRGBColor||op===OPS.setFillColor){color=hvPdfColorHex(args[0]);if(!color&&args.length>=3)color=hvPdfColorHex(args.slice(0,3));}
            else if(op===OPS.setFillGray)color=hvPdfColorHex(args,'gray');
            else if(op===OPS.setFillCMYKColor)color=hvPdfColorHex(args,'cmyk');
            if(color)fill=color;
            if(textOps.has(op))hints.push(fill);
        }
        return hints;
    }catch(_){return [];}
}
async function hvPdfGetVectorLines(page,operatorList){
    const out=[];
    try{
        const list=operatorList||await page.getOperatorList(),OPS=window.pdfjsLib?.OPS||{},move=OPS.moveTo,line=OPS.lineTo,rect=OPS.rectangle,construct=OPS.constructPath;
        for(let i=0;i<list.fnArray.length;i++)if(list.fnArray[i]===construct){
            const a=list.argsArray[i]||[],ops=a[0]||[],args=a[1]||[];let p=0,x=0,y=0,startX=0,startY=0;
            for(const op of ops){
                if(op===move){x=Number(args[p++]);y=Number(args[p++]);startX=x;startY=y;}
                else if(op===line){const nx=Number(args[p++]),ny=Number(args[p++]);if(Math.abs(ny-y)<.8&&Math.abs(nx-x)>8)out.push({x0:Math.min(x,nx),x1:Math.max(x,nx),y:(y+ny)/2,kind:'horizontal'});if(Math.abs(nx-x)<.8&&Math.abs(ny-y)>8)out.push({x:(x+nx)/2,y0:Math.min(y,ny),y1:Math.max(y,ny),kind:'vertical'});x=nx;y=ny;}
                else if(op===rect){const rx=Number(args[p++]),ry=Number(args[p++]),w=Number(args[p++]),h=Number(args[p++]);if(Math.abs(h)<1.2&&Math.abs(w)>8)out.push({x0:rx,x1:rx+w,y:ry,kind:'horizontal'});if(Math.abs(w)<1.2&&Math.abs(h)>8)out.push({x:(rx+rx+w)/2,y0:ry,y1:ry+h,kind:'vertical'});x=rx;y=ry;startX=x;startY=y;}
                else if(op===OPS.closePath){x=startX;y=startY;}
                else{const n=op===OPS.curveTo?6:op===OPS.curveTo2?4:op===OPS.curveTo3?4:0;p+=n;}
            }
        }
    }catch(_){}
    return out;
}
function hvPdfMultiplyMatrix(a,b){
    return [a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
}
function hvPdfGetPageObject(page,id){
    return new Promise(resolve=>{
        let done=false;const finish=value=>{if(done)return;done=true;resolve(value||null);};
        try{const current=page.objs?.get?.(id);if(current){finish(current);return;}}catch(_){}
        try{const result=page.objs?.get?.(id,value=>finish(value));if(result)finish(result);}catch(_){finish(null);}
        if(!done)setTimeout(()=>finish(null),5000);
    });
}
function hvPdfImageDataUrl(image){
    try{
        if(!image)return null;const width=Number(image.width||image.bitmap?.width),height=Number(image.height||image.bitmap?.height);if(!width||!height||width*height>16000000)return null;
        const maxDim=2400,scale=Math.min(1,maxDim/Math.max(width,height)),w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale));
        const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)return null;
        if(image.bitmap||typeof ImageBitmap!=='undefined'&&image instanceof ImageBitmap){ctx.drawImage(image.bitmap||image,0,0,w,h);return canvas.toDataURL('image/png');}
        const data=image.data;if(!data)return null;const src=ArrayBuffer.isView(data)?data:new Uint8Array(data),rgba=new Uint8ClampedArray(width*height*4);
        if(src.length===width*height*4)rgba.set(src);
        else if(src.length===width*height*3){for(let i=0,j=0;i<src.length;i+=3,j+=4){rgba[j]=src[i];rgba[j+1]=src[i+1];rgba[j+2]=src[i+2];rgba[j+3]=255;}}
        else if(src.length===width*height){for(let i=0,j=0;i<src.length;i++,j+=4){rgba[j]=rgba[j+1]=rgba[j+2]=src[i];rgba[j+3]=255;}}
        else return null;
        if(w===width&&h===height){const id=ctx.createImageData(width,height);id.data.set(rgba);ctx.putImageData(id,0,0);}
        else{const temp=document.createElement('canvas');temp.width=width;temp.height=height;const tctx=temp.getContext('2d');const id=tctx.createImageData(width,height);id.data.set(rgba);tctx.putImageData(id,0,0);ctx.drawImage(temp,0,0,w,h);}
        return canvas.toDataURL('image/png');
    }catch(_){return null;}
}
async function hvPdfExtractImages(page,operatorList,pageNumber){
    const list=operatorList||await page.getOperatorList(),OPS=window.pdfjsLib?.OPS||{},images=[],items=[],warnings=[],stack=[];let matrix=[1,0,0,1,0,0],index=0;
    const imageOps=new Set([OPS.paintImageXObject,OPS.paintInlineImageXObject,OPS.paintJpegXObject].filter(x=>x!==undefined));
    const mapPoint=(x,y)=>[matrix[0]*x+matrix[2]*y+matrix[4],matrix[1]*x+matrix[3]*y+matrix[5]];
    for(let i=0;i<list.fnArray.length;i++){
        const op=list.fnArray[i],args=list.argsArray[i]||[];
        if(op===OPS.save){stack.push(matrix.slice());continue;}
        if(op===OPS.restore){matrix=stack.pop()||[1,0,0,1,0,0];continue;}
        if(op===OPS.transform&&args.length>=6){matrix=hvPdfMultiplyMatrix(matrix,Array.from(args).slice(0,6).map(Number));continue;}
        if(!imageOps.has(op))continue;
        const raw=args[0];let object=raw;
        if(typeof raw==='string')object=await hvPdfGetPageObject(page,raw);
        if(!object){warnings.push('Không giải mã được một ảnh PDF trên trang '+pageNumber+'.');continue;}
        const dataUrl=hvPdfImageDataUrl(object);if(!dataUrl){warnings.push('Ảnh PDF trên trang '+pageNumber+' có kiểu mã hóa chưa hỗ trợ; đã bỏ qua ảnh này.');continue;}
        const id='pdf'+pageNumber+'_img'+(++index),corners=[mapPoint(0,0),mapPoint(1,0),mapPoint(0,1),mapPoint(1,1)],xs=corners.map(x=>x[0]),ys=corners.map(x=>x[1]);
        const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
        const image={id,name:'Trang '+pageNumber+' · hình '+index,mime:'image/png',size:Math.round(dataUrl.length*.75),dataUrl,source:'pdf-xobject'};images.push(image);
        items.push({text:'[img:$'+id+'$]',x0,x1,width:x1-x0,y:(y0+y1)/2,height:Math.max(8,y1-y0),fontName:'PDFImage',isImage:true});
    }
    return {images,items,warnings};
}
function hvPdfFindColumns(items,pageWidth){
    const xs=items.map(x=>x.x0).filter(Number.isFinite).sort((a,b)=>a-b);if(xs.length<12||!pageWidth)return null;
    const candidates=[];for(let i=1;i<xs.length;i++){const gap=xs[i]-xs[i-1],mid=(xs[i]+xs[i-1])/2;if(gap>Math.max(34,pageWidth*.065)&&mid>pageWidth*.28&&mid<pageWidth*.72)candidates.push({gap,mid});}
    candidates.sort((a,b)=>b.gap-a.gap);if(!candidates.length)return null;const c=candidates[0],left=items.filter(x=>x.x0<c.mid),right=items.filter(x=>x.x0>=c.mid);return left.length>=5&&right.length>=5?{split:c.mid,left,right}:null;
}
function hvPdfRows(items,vectorLines){
    const sorted=items.slice().sort((a,b)=>b.y-a.y||a.x0-b.x0),rows=[];
    sorted.forEach(it=>{const tol=Math.max(2.2,Math.min(4.2,Number(it.height||10)*.22));let row=rows.find(r=>Math.abs(r.y-it.y)<=tol);if(!row){row={y:it.y,items:[]};rows.push(row);}row.items.push(it);});
    rows.sort((a,b)=>b.y-a.y);rows.forEach(row=>row.items.sort((a,b)=>a.x0-b.x0));return rows;
}
function hvPdfDetectGridTables(rows,vectorLines){
    const hs=[...new Set((vectorLines||[]).filter(x=>x.kind==='horizontal').map(x=>Math.round(x.y*10)/10))].sort((a,b)=>b-a),vs=[...new Set((vectorLines||[]).filter(x=>x.kind==='vertical').map(x=>Math.round(x.x*10)/10))].sort((a,b)=>a-b);
    const tables=[];
    if(hs.length>=3&&vs.length>=3){
        const grid=[];
        for(let r=0;r<hs.length-1;r++){
            const row=[];
            for(let c=0;c<vs.length-1;c++){
                const cells=(rows||[]).flatMap(row=>row.items||[]).filter(it=>it.x0+it.width/2>vs[c]&&it.x0+it.width/2<vs[c+1]&&it.y<hs[r]&&it.y>hs[r+1]).sort((a,b)=>a.x0-b.x0);
                row.push(cells.map(it=>{
                    const styles=[];if(/bold|black|semibold|demi/i.test(it.fontName||''))styles.push('bold');if(/italic|oblique/i.test(it.fontName||''))styles.push('italic');
                    if(it.color)styles.push('color='+String(it.color));
                    if((vectorLines||[]).some(v=>v.kind==='horizontal'&&it.x0<v.x1&&it.x0+it.width>v.x0&&Math.abs(v.y-(it.y-1.5))<2.2))styles.push('underline');
                    return hvExamStyleMarker(styles)+(it.text||'');
                }).join(' ').trim());
            }
            if(row.some(Boolean))grid.push(row);
        }
        if(grid.length>=2&&grid.some(r=>r.filter(Boolean).length>=2))tables.push({rows:grid,box:{x0:vs[0],x1:vs[vs.length-1],y0:Math.min(...hs),y1:Math.max(...hs)},source:'pdf-vector-grid',answerArea:false});
    }
    if(!tables.length){
        const denseRows=(rows||[]).map(r=>({row:r,cells:(()=>{const cells=[];let cur=[],last=-Infinity;for(const it of r.items||[]){if(cur.length&&it.x0-last>Math.max(26,it.height*2.2)){cells.push(cur);cur=[];}cur.push(it);last=it.x0+it.width;}if(cur.length)cells.push(cur);return cells;})()})).filter(x=>x.cells.length>=3);
        if(denseRows.length>=2&&denseRows.slice(1).every(r=>r.cells.length===denseRows[0].cells.length||Math.abs(r.cells.length-denseRows[0].cells.length)<=1)){
            const grid=denseRows.map(x=>x.cells.map(cell=>cell.map(it=>it.text).join(' ').trim()));
            const all=denseRows.flatMap(r=>r.row.items||[]);
            if(all.length)tables.push({rows:grid,box:{x0:Math.min(...all.map(x=>x.x0)),x1:Math.max(...all.map(x=>x.x1)),y0:Math.min(...all.map(x=>x.y)),y1:Math.max(...all.map(x=>x.y+(x.height||0)))},source:'pdf-layout-grid',answerArea:false});
        }
    }
    return tables;
}
function hvPdfRowsToText(rows,vectorLines){
    return rows.map(row=>{let previous=null;const parts=[];row.items.forEach(it=>{
        const styles=[];if(/bold|black|semibold|demi/i.test(it.fontName||''))styles.push('bold');if(/italic|oblique/i.test(it.fontName||''))styles.push('italic');if(it.color){const color=Array.isArray(it.color)?it.color.map(x=>Math.round(x*255).toString(16).padStart(2,'0')).join('') : String(it.color);styles.push('color='+color);}
        const under=vectorLines.some(v=>v.kind==='horizontal'&&it.x0<v.x1&&it.x0+it.width>v.x0&&Math.abs(v.y-(it.y-1.5))<2.2);if(under)styles.push('underline');
        const marker=hvExamStyleMarker(styles),gap=previous&&it.x0-previous.x1>Math.max(12,it.height*1.3)?'  ':' ';parts.push(marker+gap+it.text);previous=it;
    });return parts.join('').trim();}).filter(Boolean).join('\n');
}
async function hvReadPDFTextForHub(file){
    if(typeof hvEnsure==='function')await hvEnsure('pdfjs');if(!window.pdfjsLib)throw new Error('Không tải được PDF.js để đọc cấu trúc trang PDF.');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const pdf=await window.pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise,all=[],tables=[],warnings=[],allImages=[],pages=[],maxPages=Math.min(pdf.numPages,200);let answerPage=null;
    window.hvPdfReadWarning=pdf.numPages>maxPages?'PDF có '+pdf.numPages+' trang; hiện xử lý tối đa '+maxPages+' trang mỗi lần.':'';
    for(let pi=1;pi<=maxPages;pi++){
        const page=await pdf.getPage(pi),tc=await page.getTextContent(),viewport=page.getViewport({scale:1}),items=[];
        let operatorList=null;try{operatorList=await page.getOperatorList();}catch(_){}
        const colorHints=await hvPdfGetTextColorHints(page,operatorList);
        (tc.items||[]).filter(x=>String(x.str||'').trim()).forEach((it,index)=>{
            const tr=it.transform||[1,0,0,1,0,0],fontHeight=Math.hypot(tr[2]||0,tr[3]||0)||Number(it.height)||10;
            const pdfFont=tc.styles&&tc.styles[it.fontName]||{},fontName=String(pdfFont.fontFamily||it.fontName||'');
            const raw=String(it.str),text=window.HVDocumentIntelligence?.convertLegacyVietnamese?window.HVDocumentIntelligence.convertLegacyVietnamese(raw,fontName):raw;
            items.push({text,x0:Number(tr[4]||0),x1:Number(tr[4]||0)+Number(it.width||0),width:Number(it.width||0),y:Number(tr[5]||0),height:fontHeight,fontName,color:it.color||colorHints[index]||null});
        });
        let vector=[];try{vector=await hvPdfGetVectorLines(page,operatorList);}catch(_){}
        const composedItems=hvPdfComposeScriptRuns(items);items.splice(0,items.length,...composedItems);
        let pageImages={images:[],items:[]};try{if(operatorList)pageImages=await hvPdfExtractImages(page,operatorList,pi);}catch(_){}
        if(pageImages.items.length)items.push(...pageImages.items);allImages.push(...pageImages.images);warnings.push(...(pageImages.warnings||[]));
        const columns=hvPdfFindColumns(items,viewport.width),pageTables=hvPdfDetectGridTables(hvPdfRows(items,vector),vector);pageTables.forEach(t=>{t.page=pi;t.looksLikeAnswer=hvExamTableLooksLikeAnswer(t.rows);tables.push(t);});
        let pageText='';if(columns){pageText=hvPdfRowsToText(hvPdfRows(columns.left,vector),vector)+'\n'+hvPdfRowsToText(hvPdfRows(columns.right,vector),vector);}else pageText=hvPdfRowsToText(hvPdfRows(items,vector),vector);
        const pageRows=columns?[...hvPdfRows(columns.left,vector),...hvPdfRows(columns.right,vector)]:hvPdfRows(items,vector);
        let pageBlocks=pageRows.map((row,ri)=>({text:row.items.map(it=>{const styles=[];if(/bold|black|semibold|demi/i.test(it.fontName||''))styles.push('bold');if(/italic|oblique/i.test(it.fontName||''))styles.push('italic');if(it.color)styles.push('color='+String(it.color));if(vector.some(v=>v.kind==='horizontal'&&it.x0<v.x1&&it.x0+it.width>v.x0&&Math.abs(v.y-(it.y-1.5))<2.2))styles.push('underline');return hvExamStyleMarker(styles)+(it.text||'');}).join(' ').trim(),box:{x0:Math.min(...row.items.map(x=>x.x0)),y0:Math.min(...row.items.map(x=>x.y)),x1:Math.max(...row.items.map(x=>x.x1)),y1:Math.max(...row.items.map(x=>x.y+(x.height||0)))},row:ri})).filter(x=>x.text);
        if(!pageText.replace(/\s/g,'')||pageText.replace(/\s/g,'').length<25){
            if(typeof hvEnsure==='function')await hvEnsure('tesseract');if(!window.Tesseract)throw new Error('PDF scan không có lớp text; cần tải được Tesseract OCR cục bộ.');
            const vp=page.getViewport({scale:2}),canvas=document.createElement('canvas');canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);await page.render({canvasContext:canvas.getContext('2d'),viewport:vp}).promise;
            const ocr=await window.Tesseract.recognize(canvas,'vie+eng');pageText=ocr.data.text||'';if(pageImages.items.length)pageText+='\n'+pageImages.items.map(x=>x.text).join('\n');pageBlocks=hvExamCleanLines(pageText).map((text,i)=>({text,box:null,row:i,ocr:true}));warnings.push('Trang '+pi+' được OCR trong trình duyệt; bố cục/công thức có thể cần đối chiếu.');
        }
        if(answerPage===null&&/(?:^|\n)\s*(?:[-–—\s]*HẾT[-–—\s]*|ĐÁP\s*ÁN\b|BẢNG\s+ĐÁP\s+ÁN\b)/i.test(pageText))answerPage=pi;
        pages.push({page:pi,layout:columns?'two-column':'single-column',columns:columns?{split:columns.split}:null,items:items.map(x=>({...x})),rows:pageRows,vectorLines:vector,tables:pageTables,images:pageImages.images||[],blocks:pageBlocks});
        all.push(pageText);
        const st=document.getElementById('assignmentParserStatus');if(st&&pi%5===0)st.textContent='PDF layout-aware: đã đọc '+pi+'/'+maxPages+' trang…';
    }
    if(answerPage!==null)tables.forEach(t=>{if(Number(t.page)>=answerPage)t.answerArea=true;});
    const repeatedHeaders=hvExamPdfRunningHeaderFilter(pages);if(repeatedHeaders.length)warnings.push('Đã lọc header/footer lặp lại: '+repeatedHeaders.join(' · '));
    const ast=hvExamBuildPdfAST(pages,tables,allImages,warnings);
    return {text:all.join('\n\n').trim(),tables,warnings,images:allImages,ast};
}
function hvXmlTextContent(xml,tagNames){const tree=hvXmlTree(xml),wanted=tagNames||['p','h'],out=[];const visit=n=>{if(wanted.includes(n.localName)){const t=hvXmlText(n).replace(/\s+/g,' ').trim();if(t)out.push(t);}else hvXmlChildren(n).forEach(visit);};visit(tree);return out.join('\n');}
function hvExtractPptxText(zip){
    return (async()=>{const names=zip.names.filter(n=>/^ppt\/slides\/slide\d+\.xml$/i.test(n)).sort((a,b)=>Number((a.match(/slide(\d+)/i)||[])[1])-Number((b.match(/slide(\d+)/i)||[])[1]));const out=[];for(let i=0;i<names.length;i++){const bytes=await zip.get(names[i]);if(!bytes)continue;const tree=hvXmlTree(new TextDecoder().decode(bytes)),paras=[];const visit=n=>{if(n.localName==='p'){const t=hvXmlDescendants(n,'t').map(hvXmlText).join('');if(t.trim())paras.push(t);}else hvXmlChildren(n).forEach(visit);};visit(tree);if(paras.length)out.push('[TRANG '+(i+1)+']\n'+paras.join('\n'));}return out.join('\n\n');})();
}
function hvRtfToText(raw){
    let s=String(raw||'');
    s=s.replace(/\\'[0-9a-f]{2}/gi,m=>String.fromCharCode(parseInt(m.slice(2),16)));
    s=s.replace(/\\par[d]?\b/g,'\n').replace(/\\tab\b/g,'\t').replace(/\\line\b/g,'\n');
    s=s.replace(/\\u(-?\d+)\??/g,(_,n)=>String.fromCharCode((Number(n)+65536)%65536));
    s=s.replace(/\\[a-zA-Z]+-?\d* ?/g,'').replace(/[{}]/g,'');
    return s.replace(/\n{3,}/g,'\n\n').trim();
}
async function hvExtractAssignmentText(file){
    const name=(file.name||'').toLowerCase(),ext=(name.match(/\.([a-z0-9]+)$/)||[])[1]||'';let result={text:'',tables:[],images:[],warnings:[]};
    if(['docx','docm'].includes(ext)){result=await hvExtractDocxFile(file);}
    else if(ext==='doc'){if(typeof hvEnsure==='function')await hvEnsure('doc');if(typeof window.docToText!=='function')throw new Error('DOC nhị phân cũ chưa có bộ giải mã cục bộ an toàn. Hãy lưu lại thành DOCX.');result.text=String(window.docToText(await file.arrayBuffer())||'');}
    else if(['xlsx','xls','xlsm','csv'].includes(ext)){if(ext==='csv'){const raw=await file.text(),delim=(raw.split(/\r?\n/)[0]||'').includes(';')?';':(raw.split(/\r?\n/)[0]||'').includes('\t')?'\t':',';result.tables=[{rows:hvCsvRows(raw,delim),source:'csv',answerArea:/ĐÁP ÁN/i.test(raw)}];result.text=result.tables[0].rows.map(r=>r.join('\t')).join('\n');}else{if(typeof hvEnsure==='function')await hvEnsure('xlsx');if(!window.XLSX)throw new Error('Không tải được bộ đọc XLS/XLSX.');const wb=window.XLSX.read(await file.arrayBuffer(),{type:'array',cellText:true,cellDates:true}),sheets=[];wb.SheetNames.forEach(n=>{const rows=window.XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:false,defval:''});result.tables.push({rows,source:'spreadsheet',name:n,answerArea:/đáp án/i.test(n)});sheets.push('[BẢNG '+n+']\n'+rows.map(r=>r.join('\t')).join('\n'));});result.text=sheets.join('\n\n');}}
    else if(ext==='pdf')result=await hvReadPDFTextForHub(file);
    else if(ext==='pptx'){const zip=await hvReadZip(await file.arrayBuffer());result.text=await hvExtractPptxText(zip);}
    else if(ext==='odt'){const zip=await hvReadZip(await file.arrayBuffer()),xml=await zip.get('content.xml');if(!xml)throw new Error('Không đọc được ODT.');result.text=hvXmlTextContent(new TextDecoder().decode(xml),['h','p']);}
    else if(ext==='rtf')result.text=hvRtfToText(await file.text());
    else if(['txt','md','html','htm','xml','json'].includes(ext)||/^text\//.test(file.type||'')){const raw=await file.text();result.text=['html','htm','xml'].includes(ext)?raw.replace(/<\/(?:p|div|tr|h[1-6]|li)>/gi,'\n').replace(/<br\s*\/?\s*>/gi,'\n').replace(/<[^>]+>/g,' ').replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&'):raw;}
    else if(/^image\//.test(file.type||'')||/\.(png|jpe?g|webp|bmp|tif{1,2})$/i.test(name)){if(typeof hvEnsure==='function')await hvEnsure('tesseract');if(!window.Tesseract)throw new Error('Không tải được Tesseract OCR cục bộ.');const o=await window.Tesseract.recognize(file,'vie+eng');result.text=o.data.text||'';result.warnings.push('Ảnh được OCR; công thức/hình phức tạp cần đối chiếu bằng mắt.');}
    else throw new Error('Định dạng chưa có bộ giải mã: .'+ext+'. Hỗ trợ DOCX/DOCM, PDF, XLSX/XLSM/XLS/CSV, PPTX, ODT, RTF, TXT/MD/HTML/XML/JSON và ảnh.');
    if(!result.text||!String(result.text).trim())throw new Error('Tệp không có nội dung văn bản đọc được; nếu là PDF scan, kiểm tra OCR và thử xuất lại độ phân giải cao.');
    result.text=String(result.text).replace(/\r\n?/g,'\n').replace(/\u00a0/g,' ').trim();return result;
}
async function handleAssignmentSourceSelect(e){
    const files=Array.from(e.target.files||[]);e.target.value='';if(!files.length)return;hvAssignmentSourceRaw='';hvAssignmentSourceTables=[];hvAssignmentSourceImages=[];hvAssignmentSourceWarnings=[];
    const status=document.getElementById('assignmentSourceFileList'),progress=document.getElementById('assignmentParserStatus');if(files.length>8){showToast('Mỗi lần chọn tối đa 8 tệp nguồn.','error');return;}
    const title=document.getElementById('assignmentTitle');if(title&&!title.value.trim())title.value=String(files[0].name||'Đề từ tài liệu').replace(/\.[^.]+$/,'').slice(0,160);
    let extracted=0,failed=[],names=[];if(progress)progress.textContent='Parser 6.2.5.56 · đang dựng AST XML/layout · không gọi AI/LLM…';
    for(let fileIndex=0;fileIndex<files.length;fileIndex++){const f=files[fileIndex];try{
        if(f.size>50*1024*1024)throw new Error('Tệp vượt quá 50 MB.');
        const result=await hvExtractAssignmentText(f),imageIdMap=new Map();
        (result.images||[]).forEach((im,index)=>{const old=String(im.id||('image_'+index)),next='src'+(fileIndex+1)+'_'+old;imageIdMap.set(old,next);im.id=next;});
        const remapRefs=value=>String(value??'').replace(/\[img:\$([^$]+)\$\]/gi,(_,id)=>'[img:$'+(imageIdMap.get(String(id))||id)+'$]');
        result.text=remapRefs(result.text);
        (result.tables||[]).forEach(t=>{if(Array.isArray(t.rows))t.rows=t.rows.map(row=>(Array.isArray(row)?row:[row]).map(remapRefs));});
        hvAssignmentSourceRaw+=(hvAssignmentSourceRaw?'\n\n':'')+'--- NGUỒN: '+f.name+' ---\n'+result.text;
        result.tables.forEach(t=>hvAssignmentSourceTables.push({...t,sourceFile:f.name}));
        result.images.forEach(im=>hvAssignmentSourceImages.push(im));hvAssignmentSourceWarnings.push(...(result.warnings||[]));extracted++;names.push(f.name);
    }catch(err){failed.push(f.name+': '+(err?.message||String(err)));}}
    if(status)status.textContent=(names.length?'Đã đọc: '+names.join(', ')+'. ':'')+(failed.length?'Lỗi: '+failed.join(' · '):'Đã trích xuất XML/layout. Đang phân đoạn câu hỏi và đối chiếu bảng đáp án.');
    if(extracted){if(progress)progress.textContent='Đã đọc '+extracted+' tệp. Đang chạy state machine + Answer Key Resolver…';const ok=hvAnalyzeAssignmentSource({auto:true,openWorkspace:true,tables:hvAssignmentSourceTables,images:hvAssignmentSourceImages,warnings:hvAssignmentSourceWarnings});if(!ok&&progress)progress.textContent='Đã trích xuất được nội dung nhưng chưa đủ cấu trúc câu hỏi để dựng builder. Hãy xem đề gốc ở khung bên phải; có thể thêm câu thủ công. Không cần API key hoặc AI.';}
    if(failed.length)showToast('Một số tệp chưa đọc được: '+failed.map(x=>x.split(':')[0]).join(', '),'error');if(!extracted&&progress)progress.textContent='Không đọc được tệp. Kiểm tra định dạng, tệp có mật khẩu, hoặc quyền tải thư viện OCR cục bộ.';
}

function hvCompressImage(dataUrl,maxW){
    return new Promise(function(res){const im=new Image();im.onload=function(){try{const r=Math.min(1,(maxW||1280)/im.width);const c=document.createElement('canvas');c.width=Math.round(im.width*r);c.height=Math.round(im.height*r);c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',0.82));}catch(_){res(dataUrl);}};im.onerror=function(){res(dataUrl);};im.src=dataUrl;});
}
function hvReadAsDataUrl(f){return new Promise(function(res,rej){const r=new FileReader();r.onload=function(){res(r.result);};r.onerror=rej;r.readAsDataURL(f);});}
function appendAssignmentContent(text,targetId){
    if(!text)return;const ta=document.getElementById(targetId||'assignmentDescription');if(!ta)return;
    const visible=String(text).replace(/[⟦\[]+\s*HVSTYLE\s*:[^⟧\]]*[⟧\]]+/gi,'').replace(/\[\[?HVSTYLE:[^\]]+\]\]?/gi,'');
    ta.value=(ta.value.trim()?ta.value.trim()+'\n\n':'')+visible;
    ta.rows=Math.min(24,Math.max(10,ta.value.split('\n').length+1));ta.scrollTop=ta.scrollHeight;
}
function questionsToText(list){const L='ABCD';return list.map(function(q,i){return 'Câu '+(i+1)+'. '+q.text+'\n'+(q.options||[]).map(function(o,j){return (L[j]||(j+1))+'. '+o;}).join('\n');}).join('\n\n');}
function questionsAnswerText(list){const L='ABCDEFGH';return list.map(function(q,i){const a=Array.isArray(q.correct)?q.correct.map(n=>L[n]||'?').join(','):L[q.correct]||'?';return 'Câu '+(i+1)+': '+a;}).join(' | ');}
async function handleAssignmentFileSelect(e){
    const files=Array.from(e.target.files||[]);e.target.value='';if(!files.length)return;
    for(const f of files){
        if(f.size>25*1024*1024){showToast(f.name+' vượt quá 25 MB.','error');continue;}
        pendingAssignmentAttachments.push({name:f.name,type:f.type||'application/octet-stream',size:f.size,rawFile:f});
        showToast('Đã thêm tệp hiển thị cho học sinh: '+f.name,'success');
    }
    renderAssignmentAttachList();
}

function renderAssignmentAttachList(){
    const c=document.getElementById('assignmentAttachList');
    const pv=document.getElementById('assignmentContentPreview');
    if(pv){pv.innerHTML=pendingAssignmentAttachments.map((a,i)=>/^image\//.test(a.type||'')&&a.dataUrl?`<div style="position:relative;width:96px;height:96px;border-radius:12px;overflow:hidden;border:1px solid #dbeafe;background:#fff"><img src="${a.dataUrl}" alt="${escapeHtml(a.name)}" style="width:100%;height:100%;object-fit:cover"><button type="button" onclick="pendingAssignmentAttachments.splice(${i},1);renderAssignmentAttachList()" style="position:absolute;top:2px;right:2px;width:20px;height:20px;border-radius:50%;background:rgba(0,0,0,.6);color:#fff;border:0;font-size:10px;cursor:pointer"><i class="fa-solid fa-xmark"></i></button></div>`:'').join('');}
    if(!c)return;
    if(!pendingAssignmentAttachments.length){c.innerHTML='<p class="text-[10px] text-ink-400 italic">Chưa có file.</p>';return;}
    c.innerHTML=pendingAssignmentAttachments.map((a,i)=>`<div style="display:flex;align-items:center;gap:8px;padding:8px;background:white;border-radius:10px;border:1px solid #dbeafe;font-size:11px;"><i class="fa-solid ${/^image\//.test(a.type||'')?'fa-image':'fa-file'} text-blue-500"></i><span style="flex:1;font-weight:700;word-break:break-all">${escapeHtml(a.name)}</span><span style="font-size:10px;color:#999;">${((a.size||0)/1024).toFixed(1)}KB</span>${a.bucket==='assessment-files'&&a.path?`<button type="button" onclick="hvOpenAssessmentAttachment('${String(a.path).replace(/'/g,'%27')}')" class="text-cyan-700" title="Mở tệp"><i class="fa-solid fa-arrow-up-right-from-square"></i></button>`:''}<button type="button" onclick="pendingAssignmentAttachments.splice(${i},1);renderAssignmentAttachList()" style="color:#999;background:none;border:none;cursor:pointer;"><i class="fa-solid fa-xmark"></i></button></div>`).join('');
}
async function hvPersistAssignmentAttachments(items,classId,assignmentId){
    const client=SupabaseDB.client;if(!client)throw new Error('Chưa kết nối Supabase.');
    const out=[];
    for(const item of (items||[])){
        if(item.bucket==='assessment-files'&&item.path){out.push({bucket:item.bucket,path:item.path,name:item.name,type:item.type||'',size:item.size||0,parserImageId:item.parserImageId||null,isParserInlineImage:!!item.isParserInlineImage});continue;}
        let blob=item.rawFile instanceof Blob?item.rawFile:null;
        if(!blob&&item.dataUrl){const parts=item.dataUrl.split(',');const mime=(parts[0].match(/data:([^;]+)/)||[])[1]||item.type||'application/octet-stream';const bin=atob(parts[1]||'');const bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);blob=new Blob([bytes],{type:mime});}
        if(!blob)throw new Error('Tệp '+(item.name||'đính kèm')+' không còn dữ liệu để tải lên. Hãy chọn lại tệp.');
        const safeName=String(item.name||'file').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9._-]+/g,'_').slice(-100)||'file';
        const path=String(classId)+'/'+String(assignmentId)+'/'+Date.now()+'-'+Math.random().toString(36).slice(2,8)+'-'+safeName;
        const {error}=await client.storage.from('assessment-files').upload(path,blob,{contentType:item.type||blob.type||'application/octet-stream',upsert:false});
        if(error)throw error;
        out.push({bucket:'assessment-files',path,name:item.name||safeName,type:item.type||blob.type||'',size:blob.size,parserImageId:item.parserImageId||null,isParserInlineImage:!!item.isParserInlineImage});
    }
    return out;
}
async function hvOpenAssessmentAttachment(path){
    if(!path||!SupabaseDB.client){showToast('Không tìm thấy tệp hoặc kết nối.','error');return;}
    const {data,error}=await SupabaseDB.client.storage.from('assessment-files').createSignedUrl(path,300);
    if(error||!data?.signedUrl){showToast(error?.message||'Không tạo được liên kết tệp riêng tư.','error');return;}
    window.open(data.signedUrl,'_blank','noopener,noreferrer');
}
function hvExamWorkspaceEnsure(){
    let root=document.getElementById('hvExamImportWorkspace');if(root)return root;
    root=document.createElement('div');root.id='hvExamImportWorkspace';root.className='hidden';
    root.innerHTML=`
      <div class="hv-import-shell" role="dialog" aria-modal="true" aria-label="Biên tập đề đã phân tích">
        <header class="hv-import-head">
          <div class="min-w-0"><div class="hv-import-kicker">PHYSICS HUB · AST PRODUCTION PARSER 6.2.5.56</div><h2 id="hvImportTitle">Biên tập đề từ tài liệu</h2><p id="hvImportStats">Đang chuẩn bị câu hỏi…</p></div>
          <button type="button" id="hvImportClose" class="hv-import-iconbtn" aria-label="Đóng"><i class="fa-solid fa-xmark"></i></button>
        </header>
        <nav class="hv-import-mobile-tabs" aria-label="Chuyển vùng xem"><button type="button" data-hv-pane="questions" class="active">Câu hỏi & đáp án</button><button type="button" data-hv-pane="source">Đề gốc đã đọc</button></nav>
        <div id="hvImportExamCodeWrap" class="hv-import-code-wrap" hidden><label for="hvImportExamCodeSelect">Tài liệu có nhiều mã đề — chọn mã cần áp dụng:</label><select id="hvImportExamCodeSelect"><option value="">Chọn mã đề…</option></select><small>Parser sẽ chỉ ghép khóa đáp án của mã đề đã chọn.</small></div>
        <div class="hv-import-columns">
          <section id="hvImportQuestionsPane" class="hv-import-pane active">
            <div class="hv-import-panehead"><b><i class="fa-solid fa-list-check"></i> CÂU HỎI ĐÃ TÁCH</b><span id="hvImportReviewCount"></span><button type="button" id="hvImportJumpReview" hidden style="border:1px solid #e2bd69;background:#fff7df;color:#8a5a0a;border-radius:8px;padding:5px 8px;font-size:9px;font-weight:900">Nhảy tới câu cần rà soát</button></div>
            <div class="hv-import-tools"><label><input type="checkbox" id="hvImportOnlyReview"> Chỉ xem cần rà soát</label><div id="hvImportDistribution">A: 0 · B: 0 · C: 0 · D: 0</div><div class="hv-import-quick"><input id="hvImportQuickKey" type="text" placeholder="Dán nhanh: 1A 2B 3:ĐSĐS 4:1,79"><button type="button" id="hvImportQuickApply">Áp dụng</button></div></div>
            <div id="hvImportQuestionList" class="hv-import-list"></div>
          </section>
          <aside id="hvImportSourcePane" class="hv-import-source">
            <div class="hv-import-panehead"><b><i class="fa-solid fa-file-lines"></i> NỘI DUNG TÀI LIỆU GỐC</b><span>Chỉ giáo viên xem</span></div>
            <pre id="hvImportSourceText"></pre>
          </aside>
        </div>
        <footer class="hv-import-foot"><p>Đáp án được tìm từ bảng đáp án / dấu hiệu định dạng. Mục màu vàng cần giáo viên xác minh; parser không tự đoán đáp án và không gọi AI.</p><div><button type="button" id="hvImportBack" class="hv-import-secondary">Quay lại thông tin giao bài</button><button type="button" id="hvImportEdit" class="hv-import-primary"><i class="fa-solid fa-pen-to-square"></i> Mở trình soạn đầy đủ</button></div></footer>
      </div>`;
    const style=document.createElement('style');style.id='hvImportWorkspaceStyle';style.textContent=`
      #hvExamImportWorkspace{position:fixed;inset:0;z-index:100090;background:rgba(5,20,32,.76);backdrop-filter:blur(7px);padding:clamp(6px,1.5vw,18px);display:flex;align-items:center;justify-content:center}
      #hvExamImportWorkspace.hidden{display:none!important}.hv-import-shell{width:min(1500px,100%);height:min(96dvh,100%);background:#f8fbfd;border-radius:18px;box-shadow:0 24px 80px rgba(0,0,0,.3);display:flex;flex-direction:column;overflow:hidden;color:#173548}
      .hv-import-head{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 18px;background:#fff;border-bottom:1px solid #d9e7ed;flex:none}.hv-import-head h2{font-size:clamp(16px,2vw,22px);font-weight:900;margin:3px 0}.hv-import-head p{font-size:11px;color:#647b88;margin:0}.hv-import-kicker{font-size:9px;font-weight:900;letter-spacing:.12em;color:#07829a}.hv-import-iconbtn{width:38px;height:38px;border:1px solid #d8e6eb;border-radius:12px;background:white;font-size:18px;color:#47616d}
      .hv-import-columns{display:grid;grid-template-columns:minmax(0,1.22fr) minmax(280px,.78fr);gap:0;flex:1;min-height:0}.hv-import-pane,.hv-import-source{min-width:0;min-height:0;overflow:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}.hv-import-pane{border-right:1px solid #dce8ed}.hv-import-source{background:#eef4f7}.hv-import-panehead{position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:11px 14px;background:#fff;border-bottom:1px solid #dce8ed;font-size:10px;color:#285365}.hv-import-panehead span{font-size:9px;color:#718894;font-weight:700}.hv-import-list{padding:12px;display:grid;gap:10px}.hv-import-card{background:#fff;border:1px solid #dce8ed;border-radius:13px;padding:12px;box-shadow:0 2px 7px rgba(21,58,73,.04)}.hv-import-card.review{border-color:#e8c779;background:#fffdf6}.hv-import-qhead{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}.hv-import-qnum{font-size:10px;font-weight:900;color:#087f95;background:#e3f6f8;border-radius:7px;padding:5px 8px}.hv-import-badge{font-size:9px;font-weight:800;color:#526976}.hv-import-stem{font-size:12px;line-height:1.75;font-weight:700;white-space:pre-wrap;overflow-wrap:anywhere;margin:5px 0 10px}.hv-import-option{display:flex;align-items:flex-start;gap:8px;padding:8px;border:1px solid #e4edf1;border-radius:9px;margin-top:6px;font-size:11px;line-height:1.55;background:#fbfdfe}.hv-import-option.correct{border-color:#5fbd9a;background:#eaf9f2}.hv-import-option input{margin-top:2px;accent-color:#0a9a6c}.hv-import-tools{position:sticky;top:38px;z-index:1;display:grid;grid-template-columns:auto 1fr;gap:7px 12px;align-items:center;padding:9px 13px;background:#f3f8fa;border-bottom:1px solid #dce8ed;font-size:10px;color:#45616e}.hv-import-tools label{display:flex;align-items:center;gap:6px;font-weight:850}.hv-import-tools input[type=checkbox]{accent-color:#07869a}.hv-import-tools #hvImportDistribution{text-align:right;font-weight:900;color:#087f65}.hv-import-quick{grid-column:1/-1;display:flex;gap:6px}.hv-import-quick input{flex:1;min-width:0;border:1px solid #d5e3e9;border-radius:8px;padding:8px;font-size:10px}.hv-import-quick button{border:0;border-radius:8px;background:#087f95;color:#fff;padding:8px 11px;font-size:10px;font-weight:900}@media(max-width:760px){.hv-import-tools{top:38px}.hv-import-quick{display:grid;grid-template-columns:1fr auto}}
      .hv-import-card table{border-collapse:collapse;min-width:max-content;width:100%;font-size:10px}.hv-import-card .hv-exam-table-wrap{max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid #dce7ec;border-radius:9px;margin:8px 0}.hv-import-card th,.hv-import-card td{border:1px solid #dce7ec;padding:7px 9px;text-align:center}
      .hv-import-code-wrap{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:9px 14px;background:#fff8e7;border-bottom:1px solid #eed79d;font-size:10px;color:#7b5a12}.hv-import-code-wrap[hidden]{display:none}.hv-import-code-wrap select{border:1px solid #dec47d;border-radius:8px;padding:7px;background:#fff;font-weight:800}.hv-import-code-wrap small{color:#896e31}.hv-import-answer-status{font-size:10px;font-weight:800;margin-top:8px;color:#0b8563}.hv-import-answer-status.review{color:#a46b0a}.hv-import-card input[type=text],.hv-import-card select{font:inherit;font-size:11px;max-width:100%;border:1px solid #d8e4e9;border-radius:8px;padding:7px;background:#fff}.hv-import-source pre{margin:0;padding:14px;white-space:pre-wrap;overflow-wrap:anywhere;font:11px/1.7 ui-monospace,SFMono-Regular,Consolas,monospace;color:#354c58;user-select:text}.hv-import-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;background:#fff;border-top:1px solid #d9e7ed;flex:none}.hv-import-foot p{margin:0;max-width:58%;font-size:10px;line-height:1.5;color:#647b88}.hv-import-foot>div{display:flex;gap:8px}.hv-import-secondary,.hv-import-primary{border-radius:10px;padding:10px 13px;font-size:11px;font-weight:900}.hv-import-secondary{border:1px solid #d6e3e9;background:#fff;color:#49616d}.hv-import-primary{border:0;background:#087f95;color:#fff}.hv-import-mobile-tabs{display:none}
      @media(max-width:760px){#hvExamImportWorkspace{padding:0}.hv-import-shell{height:100dvh;width:100%;border-radius:0}.hv-import-head{padding:10px 12px}.hv-import-mobile-tabs{display:flex;gap:6px;padding:8px;background:#edf5f7}.hv-import-mobile-tabs button{flex:1;border:1px solid #d2e2e7;background:white;color:#42616e;border-radius:8px;padding:9px 5px;font-size:10px;font-weight:900}.hv-import-mobile-tabs button.active{background:#087f95;color:white;border-color:#087f95}.hv-import-columns{display:block;position:relative}.hv-import-pane,.hv-import-source{display:none;height:100%;max-height:100%;border:0}.hv-import-pane.active,.hv-import-source.active{display:block}.hv-import-foot{display:block;padding:9px 10px}.hv-import-foot p{max-width:none;margin-bottom:8px}.hv-import-foot>div{display:grid;grid-template-columns:1fr 1fr}.hv-import-secondary,.hv-import-primary{padding:10px 6px;font-size:10px}}
    `;
    document.head.appendChild(style);document.body.appendChild(root);
    root.addEventListener('click',function(event){
        const pane=event.target.closest('[data-hv-pane]');if(pane){hvExamImportSetPane(pane.dataset.hvPane);return;}
        const conflict=event.target.closest('[data-hv-conflict-pick]');if(conflict){hvExamConflictPick(Number(conflict.dataset.mi),conflict.dataset.label);hvRenderExamImportWorkspace(window.hvLastParsedExam||{questions:[]});return;}
        const close=event.target.closest('#hvImportClose,#hvImportBack');if(close){hvCloseExamImportWorkspace();return;}
        if(event.target.closest('#hvImportEdit')){hvCloseExamImportWorkspace();const target=document.getElementById(mcqList.length?'mcqBuilder':(tfList.length?'tfBuilder':'assignmentDescription'));if(target){target.classList.remove('hidden');const sc=document.querySelector('#assignmentModal .overflow-y-auto');if(sc)sc.scrollTo({top:Math.max(0,target.offsetTop-100),behavior:'smooth'});else target.scrollIntoView({behavior:'smooth',block:'center'});}return;}
        if(event.target.closest('#hvImportQuickApply')){hvExamImportQuickPaste();return;}
        if(event.target.closest('#hvImportJumpReview')){const first=root.querySelector('.hv-import-card[data-hv-review="1"]:not([hidden])');if(first){first.scrollIntoView({behavior:'smooth',block:'center'});first.style.outline='2px solid #d69a27';setTimeout(()=>{first.style.outline='';},1400);}return;}
    });
    root.addEventListener('change',function(event){
        const el=event.target;
        if(el&&el.id==='hvImportExamCodeSelect'){const code=el.value||null;if(code)hvAnalyzeAssignmentSource({auto:true,openWorkspace:true,examCode:code,tables:hvAssignmentSourceTables,images:hvAssignmentSourceImages,warnings:hvAssignmentSourceWarnings});return;}
        if(el&&el.id==='hvImportOnlyReview'){root.querySelectorAll('.hv-import-card[data-hv-review]').forEach(card=>{card.hidden=!!el.checked&&card.dataset.hvReview!=='1';});return;}
        if(el.matches('[data-hv-import-mcq]')){const mi=Number(el.dataset.mi),oi=Number(el.dataset.oi),q=mcqList[mi];if(!q)return;if(q.multipleCorrect){const selected=Array.isArray(q.correct)?q.correct.slice():[];q.correct=el.checked?[...new Set(selected.concat(oi))]:selected.filter(x=>x!==oi);}else q.correct=oi;q.parserNeedsReview=false;hvRenderExamImportWorkspace(window.hvLastParsedExam||{questions:[]});}
        else if(el.matches('[data-hv-import-tf]')){const ti=Number(el.dataset.ti);if(!tfList[ti])return;tfList[ti].correct=el.value===''?null:el.value==='true';tfList[ti].parserNeedsReview=el.value==='';hvRenderExamImportWorkspace(window.hvLastParsedExam||{questions:[]});}
        else if(el.matches('[data-hv-import-fill]')){const qi=Number(el.dataset.qi),q=(window.hvLastParsedExam?.questions||[])[qi];if(q)q.answer=el.value;}
        else if(el.matches('[data-hv-import-short]')){const si=Number(el.dataset.si),q=(window.hvShortAnswerList||[])[si];if(q){q.correctAnswer=String(el.value||'').trim();q.answer=q.correctAnswer;q.parserNeedsReview=!q.correctAnswer;q.parserConfidence=q.correctAnswer?0.95:(q.parserConfidence||0);const sourceQ=(window.hvLastParsedExam?.questions||[]).find(x=>Number.isInteger(q.parserSeq)&&x._parserSeq===q.parserSeq);if(sourceQ){sourceQ.correct_answer=q.correctAnswer;sourceQ.answer=q.correctAnswer;sourceQ.confidence=q.correctAnswer?0.95:(sourceQ.confidence||0);sourceQ.warnings=(sourceQ.warnings||[]).filter(w=>!String(w).includes('ANSWER'));}}hvRenderExamImportWorkspace(window.hvLastParsedExam||{questions:[]});}
    });
    return root;
}
function hvExamImportQuickPaste(){
    const input=document.getElementById('hvImportQuickKey'),raw=String(input&&input.value||'').trim();if(!raw){showToast('Hãy dán chuỗi đáp án trước.','info');return 0;}
    const parsed=window.hvLastParsedExam||{questions:[]},questions=parsed.questions||[];let applied=0;
    const findByNumber=(rows,n)=>rows.find(x=>Number(x.questionIndex)===n)||rows[n-1]||null;
    const tokenRe=/(\d{1,3})\s*[:.)\-]?\s*(ĐSĐS|[ĐđDSs✓✔✗✘]{2,8}|[A-H](?:\s*[,;/]\s*[A-H])*|-?\d+(?:[,.]\d+)?)/gi;let match;
    while((match=tokenRe.exec(raw))){const n=Number(match[1]),value=String(match[2]).trim();
        if(/^[ĐđDSs✓✔✗✘]{2,8}$/i.test(value)){
            const group=hvExamGroupTFBuilderCards(tfList).find(g=>g.items.some(x=>Number(x.item.questionIndex)===n))||hvExamGroupTFBuilderCards(tfList)[n-1];if(!group)continue;
            const chars=Array.from(value);group.items.forEach((entry,i)=>{if(i>=chars.length)return;const c=chars[i],truth=/[Đđ✓✔]/.test(c);entry.item.correct=truth;entry.item.parserNeedsReview=false;const src=questions.find(q=>q._parserSeq===entry.item.parserSeq);if(src&&src.subitems){const st=src.subitems.find(x=>(x.label||'').toLowerCase()===(entry.item.statementLabel||'').toLowerCase())||src.subitems[i];if(st)st.is_correct=truth;}applied++;});
        }else if(/^[A-H](?:\s*[,;/]\s*[A-H])*$/.test(value)){
            const q=findByNumber(mcqList,n);if(!q)continue;const letters=value.toUpperCase().split(/\s*[,;/]\s*/);const indices=letters.map(x=>x.charCodeAt(0)-65).filter(i=>i>=0&&i<(q.options||[]).length);q.correct=q.multipleCorrect?indices:(indices[0]??-1);q.parserNeedsReview=false;const src=questions.find(x=>x._parserSeq===q.parserSeq);if(src){src.correct_options=letters;src.correct_answer=letters[0];src.confidence=.95;src.warnings=(src.warnings||[]).filter(x=>!String(x).includes('ANSWER'));}applied++;
        }else{
            const q=findByNumber(window.hvShortAnswerList||[],n);if(!q)continue;q.correctAnswer=value;q.answer=value;q.parserNeedsReview=false;q.parserConfidence=.95;const src=questions.find(x=>x._parserSeq===q.parserSeq);if(src){src.correct_answer=value;src.answer=value;src.confidence=.95;src.warnings=(src.warnings||[]).filter(x=>!String(x).includes('ANSWER'));}applied++;
        }
    }
    if(applied){renderMCQBuilder();renderTFBuilder();if(typeof window.renderShortAnswerBuilder==='function')window.renderShortAnswerBuilder();hvRenderExamImportWorkspace(parsed);showToast('Đã áp dụng '+applied+' đáp án. Hãy kiểm tra lại trước khi giao.','success');}else showToast('Không nhận diện được đáp án phù hợp. Dùng mẫu 1A 2B 3:ĐSĐS 4:1,79.','warning');return applied;
}
window.hvExamImportQuickPaste=hvExamImportQuickPaste;
function hvRenderExamImportWorkspace(parsed){return hvOpenExamImportWorkspace(parsed||window.hvLastParsedExam||{questions:[]});}
function hvExamImportSetPane(name){
    const root=document.getElementById('hvExamImportWorkspace');if(!root)return;
    const questions=name!=='source';root.querySelector('#hvImportQuestionsPane')?.classList.toggle('active',questions);root.querySelector('#hvImportSourcePane')?.classList.toggle('active',!questions);
    root.querySelectorAll('[data-hv-pane]').forEach(b=>b.classList.toggle('active',b.dataset.hvPane===(questions?'questions':'source')));
}
function hvCloseExamImportWorkspace(){document.getElementById('hvExamImportWorkspace')?.classList.add('hidden');}
function hvOpenExamImportWorkspace(parsed){
    parsed=parsed||{questions:[]};hvExamNormalizeParserQuestionKeys(parsed);window.hvLastParsedExam=parsed;
    const root=hvExamWorkspaceEnsure();hvExamImportSetPane('questions');
    const questions=Array.isArray(parsed.questions)?parsed.questions:[];
    const count=(types)=>questions.filter(q=>types.includes(q?.type)||types.includes(q?.legacyType)).length;
    const mcq=count(['SINGLE_CHOICE','MULTIPLE_CHOICE','mcq']),tfQuestions=count(['TRUE_FALSE','tf']),tfStatements=questions.filter(q=>['TRUE_FALSE','tf'].includes(q?.type)||q?.legacyType==='tf').reduce((n,q)=>n+(Array.isArray(q.subitems)?q.subitems.length:0),0),fill=count(['SHORT_ANSWER','fill']),essay=count(['ESSAY','essay']);
    const title=root.querySelector('#hvImportTitle');if(title)title.textContent=document.getElementById('assignmentTitle')?.value||parsed.exam_title||'Biên tập đề từ tài liệu';
    const stats=root.querySelector('#hvImportStats');if(stats){const totalPoints=questions.reduce((sum,q)=>sum+Math.max(0,Number(q&&q.points)||0),0);stats.textContent=questions.length+' câu · '+mcq+' trắc nghiệm · '+tfStatements+' mệnh đề đúng/sai · '+fill+' trả lời ngắn · '+essay+' tự luận · '+totalPoints.toFixed(2)+'/10 điểm · Parser XML/PDF thuần code';}
    const needsReview=questions.filter(q=>{const confScore=Number(q?.confidence_score??q?.confidence)||0;return (q?.warnings||[]).length>0||(q?.conflicts||[]).length>0||confScore<.85;}).length;
    const reviewCount=root.querySelector('#hvImportReviewCount');if(reviewCount)reviewCount.textContent=needsReview?needsReview+' mục cần rà soát':'Đã sẵn sàng kiểm tra';
    const codes=Array.isArray(parsed.available_exam_codes)?parsed.available_exam_codes:[],wrap=root.querySelector('#hvImportExamCodeWrap'),select=root.querySelector('#hvImportExamCodeSelect');
    if(wrap&&select){wrap.hidden=codes.length<2;select.innerHTML='<option value="">Chọn mã đề…</option>'+codes.map(c=>'<option value="'+escapeHtml(c)+'">Mã đề '+escapeHtml(c)+'</option>').join('');select.value=parsed.selected_exam_code||'';}
    const source=root.querySelector('#hvImportSourceText');if(source)source.innerHTML=hvExamRichHTML(hvAssignmentSourceRaw||document.getElementById('assignmentDescription')?.value||'',hvAssignmentSourceImages);
    const list=root.querySelector('#hvImportQuestionList');if(!list)throw new Error('Thiếu vùng danh sách câu hỏi trong Import Workspace.');
    if(!questions.length){list.innerHTML='<div class="hv-import-card review"><b>Chưa nhận diện được câu hỏi.</b><p class="text-xs mt-2">Đề gốc đã giữ ở khung bên phải. Parser không gọi AI. Kiểm tra cách đánh số, bảng trong file hoặc chất lượng OCR.</p></div>';}
    else list.innerHTML=questions.map((q,qi)=>{
        try{
            if(!q||typeof q!=='object')throw new TypeError('Question card không phải object.');
            const seq=Number.isInteger(q._parserSeq)?q._parserSeq:qi,legacy=q.legacyType||'',type=String(q.type||'').toUpperCase();
            const isMCQ=['SINGLE_CHOICE','MULTIPLE_CHOICE','MCQ'].includes(type)||legacy==='mcq',isTF=['TRUE_FALSE','TF'].includes(type)||legacy==='tf',isShort=['SHORT_ANSWER','FILL'].includes(type)||legacy==='fill';
            const mi=isMCQ?mcqList.findIndex(x=>x.parserSeq===seq):-1,m=mi>=0?mcqList[mi]:null;
            const shortIndex=isShort?hvShortAnswerList.findIndex(x=>x.parserSeq===seq):-1,shortItem=shortIndex>=0?hvShortAnswerList[shortIndex]:null;
            const confScore=Number(q.confidence_score??q.confidence)||0;
            const missingKey=isMCQ?!(mi>=0&&hvMCQHasCorrect(m)):isTF?tfList.filter(x=>x.parserSeq===seq).some(x=>typeof x.correct!=='boolean'):isShort?!(shortItem&&String(shortItem.correctAnswer||shortItem.answer||'').trim()):false;
            const review=!!((q.warnings||[]).length||(q.conflicts||[]).length||confScore<.85||missingKey);let body='';
            if(isMCQ){
                const correct=m?m.correct:-1,selected=j=>Array.isArray(correct)?correct.includes(j):correct===j;
                body=(q.options||[]).map((option,j)=>{const content=typeof option==='string'?option:(option?.content||'');return `<label class="hv-import-option ${selected(j)?'correct':''}"><input type="${m?.multipleCorrect?'checkbox':'radio'}" name="hvImportMCQ_${qi}" data-hv-import-mcq="1" data-mi="${mi}" data-oi="${j}" ${selected(j)?'checked':''}><b>${escapeHtml(String(option?.label||String.fromCharCode(65+j)))}.</b><span>${hvExamRichHTML(content,hvAssignmentSourceImages)}</span>${selected(j)?'<strong style="color:#087d60;font-size:9px;margin-left:auto">ĐÚNG</strong>':''}</label>`;}).join('')+(mi<0?'<p>Không ánh xạ được câu hỏi sang builder. Cần kiểm tra lại.</p>':'');
                const status=m&&hvMCQHasCorrect(m)?'Đã nhận/đánh dấu đáp án đúng':'Chưa xác định được đáp án · chọn đáp án tại đây';body+=`<div class="hv-import-answer-status ${m&&hvMCQHasCorrect(m)?'':'review'}">${status}</div>`;
                if((q.conflicts||[]).length&&mi>=0){const labels=[...new Set(q.conflicts.flatMap(c=>(c.candidates||[]).map(x=>x.label)).filter(x=>/^[A-H]$/.test(x)))];body+=`<div class="rounded-lg border border-rose-200 bg-rose-50 p-2 mt-2"><b style="font-size:10px;color:#9f2734">XUNG ĐỘT NGUỒN ĐÁP ÁN</b><p style="font-size:9px;color:#8d3941">Đối chiếu đề gốc rồi chọn nguồn đúng:</p>${labels.map(label=>`<button type="button" data-hv-conflict-pick="1" data-mi="${mi}" data-label="${label}" class="hv-import-secondary" style="margin:2px;padding:5px 8px">Chọn ${label}</button>`).join('')}</div>`;}
            }else if(isTF){
                const items=tfList.filter(x=>x.parserSeq===seq).sort((a,b)=>(a.parserStatementIndex||0)-(b.parserStatementIndex||0));
                body=items.map((t,si)=>`<div style="display:flex;gap:8px;align-items:center;margin-top:8px"><b>${escapeHtml(String(t.statementLabel||String.fromCharCode(97+si)))})</b><span style="flex:1;font-size:10px">${hvExamRichHTML(t.text||'',hvAssignmentSourceImages)}</span><select data-hv-import-tf="1" data-ti="${tfList.indexOf(t)}"><option value="" ${t.correct===null?'selected':''}>Chưa xác định</option><option value="true" ${t.correct===true?'selected':''}>Đúng</option><option value="false" ${t.correct===false?'selected':''}>Sai</option></select></div>`).join('');
                if(!items.length)body='<p class="hv-import-answer-status review">Không ánh xạ được mệnh đề sang builder.</p>';
            }else{
                const answer=(shortItem&&(shortItem.correctAnswer||shortItem.answer))||q.correct_answer||q.answer||'';body=isShort?`<label style="display:grid;gap:4px;margin-top:8px;font-size:10px;font-weight:800;color:#45616e">Đáp án trả lời ngắn<input type="text" data-hv-import-short="1" data-si="${shortIndex}" value="${escapeHtml(answer)}" placeholder="Nhập đáp án"></label>`:`<p style="font-size:10px;color:#617985">Câu tự luận: ${escapeHtml(hvExamStripStyle(answer||'Chưa có đáp án trong nguồn'))}</p>`;
            }
            const badge=isMCQ?'TRẮC NGHIỆM':isTF?'ĐÚNG / SAI':isShort?'TRẢ LỜI NGẮN':'TỰ LUẬN';
            return `<article class="hv-import-card ${review?'review':''}" data-hv-review="${review?'1':'0'}" data-parser-seq="${seq}" data-parser-card-key="${escapeHtml(q.parserCardKey||q.id||'')}"><div class="hv-import-qhead"><span class="hv-import-qnum">PHẦN ${escapeHtml(String(q.section_index??0))} · CÂU ${escapeHtml(String(q.questionIndex??qi+1))}</span><span class="hv-import-badge">${badge} · ${Math.round(confScore*100)}% · ${Number(q.points||0).toFixed(2)} điểm</span></div>${hvExamPreviewStemHTML(q,hvAssignmentSourceImages)}${body}${review?'<p style="font-size:9px;color:#9a690e;font-weight:800;margin-top:8px">Cần đối chiếu với tài liệu gốc trước khi giao.</p>':''}</article>`;
        }catch(cardErr){
            console.warn('[PhysicsHub][workspace-card]',cardErr);
            const safeText=String(q?.text||q?.source?.raw||'Không thể dựng nội dung câu hỏi này.');
            return `<article class="hv-import-card review" data-hv-review="1" data-parser-seq="${qi}"><div class="hv-import-qhead"><b>Câu ${qi+1} · Cần rà soát thủ công</b><span class="hv-import-badge">CARD LỖI</span></div><p>${escapeHtml(safeText.slice(0,4000))}</p><p class="hv-import-answer-status review">Lỗi hiển thị card; dữ liệu câu hỏi gốc vẫn được giữ.</p></article>`;
        }
    }).join('');
    const visibleReview=root.querySelectorAll('.hv-import-card[data-hv-review="1"]').length,reviewNode=root.querySelector('#hvImportReviewCount');if(reviewNode)reviewNode.textContent=visibleReview?visibleReview+' câu cần rà soát':'Không còn mục cần rà soát';
    const jumpReview=root.querySelector('#hvImportJumpReview');if(jumpReview)jumpReview.hidden=visibleReview===0;
    const dist={A:0,B:0,C:0,D:0};mcqList.forEach(q=>{const keys=Array.isArray(q.correct)?q.correct:[q.correct];keys.forEach(k=>{const letter=String.fromCharCode(65+Number(k));if(Object.prototype.hasOwnProperty.call(dist,letter))dist[letter]++;});});
    const tfTrue=tfList.filter(x=>x.correct===true).length,tfFalse=tfList.filter(x=>x.correct===false).length,distribution=root.querySelector('#hvImportDistribution');if(distribution)distribution.textContent='A: '+dist.A+' · B: '+dist.B+' · C: '+dist.C+' · D: '+dist.D+'  |  Đúng: '+tfTrue+' · Sai: '+tfFalse;
    const reviewToggle=root.querySelector('#hvImportOnlyReview');if(reviewToggle&&reviewToggle.checked)root.querySelectorAll('.hv-import-card[data-hv-review]').forEach(card=>{card.hidden=card.dataset.hvReview!=='1';});
    root.classList.remove('hidden');hvRenderExamMath(root);return root;
}


/* ======================================================================
 * PHYSICS HUB 6.2.5.56 — PRODUCTION EXAM PARSER ENGINE
 * Deterministic only: XML / PDF layout / Regex / local OCR. No LLM calls.
 * ====================================================================== */
window.HV_ASSIGNMENT_PARSER_BUILD = '6.2.5.56-pure-js-ast-parser';

function hvExamAstNode(type, fields) {
    return Object.assign({ type, children: [], warnings: [], source: { kind: 'unknown' } }, fields || {});
}
function hvExamGroupTFBuilderCards(items) {
    const groups=new Map();
    (Array.isArray(items)?items:[]).forEach((item,index)=>{
        const key=item?.parserCardKey?'question:'+item.parserCardKey:'manual:'+index;
        if(!groups.has(key))groups.set(key,{key,parentText:item?.parentText||'',sharedContext:item?.sharedContext||'',items:[]});
        const group=groups.get(key);if(!group.parentText&&item?.parentText)group.parentText=item.parentText;if(!group.sharedContext&&item?.sharedContext)group.sharedContext=item.sharedContext;
        group.items.push({item,index});
    });
    return [...groups.values()];
}
function hvExamSplitDocxParagraph(value) {
    let source=String(value||'').replace(/\r/g,'');
    // A floating picture can be immediately followed by a question label in the same w:p.
    source=source.replace(/(\[img:\$[^$]+\$\])(?=(?:Câu|Bài|Question)\s+\d+\s*[:.]|Sử\s+dụng\s+thông\s+tin|Dựa\s+vào|Đọc\s+đoạn)/g,'$1\n');
    const out=source.split(/\n+/).map(x=>x.trim()).filter(Boolean);
    const starts=/^(?:(?:\[img:\$[^$]+\$\]\s*)*)(?:Câu|Bài|Question)\s+\d+\s*[:.]|^(?:(?:\[img:\$[^$]+\$\]\s*)*)(?:Sử\s+dụng\s+thông\s+tin|Dựa\s+vào|Đọc\s+đoạn)/;
    // Image-only paragraph directly above a question/context belongs to that target node.
    for(let i=0;i<out.length;i++){
        if(!/^(?:\[img:\$[^$]+\$\]\s*)+$/.test(out[i]))continue;
        if(i+1<out.length&&starts.test(out[i+1])){out[i+1]=(out[i]+' '+out[i+1]).trim();out[i]='';}
    }
    // If a drawing preceded a heading on the same paragraph line, move only the image marker.
    for(let i=0;i<out.length;i++){
        // A previous pass may already have moved an image onto its own target heading.
        // Never move that image again to the next question in the same paragraph.
        if(/^(?:\[img:\$[^$]+\$\]\s*)+(?:Câu|Bài|Question)\s+\d+\s*[:.]/.test(out[i]))continue;
        const ids=out[i].match(/\[img:\$[^$]+\$\]/gi);if(!ids?.length)continue;
        let target=-1;for(let j=i+1;j<out.length;j++){if(starts.test(out[j])){target=j;break;}}
        if(target<0)continue;
        let remaining=out[i];ids.forEach(id=>{remaining=remaining.replace(id,' ');});out[i]=remaining.replace(/\s{2,}/g,' ').trim();
        out[target]=(ids.join(' ')+' '+out[target]).trim();
    }
    return out.filter(Boolean);
}
function hvDocxInlineText(node, imageRefs, fontContext) {
    if (!node) return '';
    const n=node.localName||'', qname=String(node.name||'');
    // Never read free XML text nodes: wp:posOffset and other DrawingML values
    // are geometry, not document text. Ordinary prose comes exclusively from w:t.
    if(n==='#text')return '';
    if(n==='t')return /^(?:w:)?t$/i.test(qname)?hvXmlText(node):'';
    if(n==='delText'||n==='instrText')return '';
    if(n==='tab')return '\t';
    if(n==='br'||n==='cr')return '\n';
    if(n==='oMath'||n==='oMathPara')return hvOMMLToLatex(node);
    if(n==='r'){
        const styles=hvDocxRunStyles(node),marker=hvExamStyleMarker(styles.filter(x=>!x.startsWith('vert='))),fontName=hvDocxRunFontName(node,fontContext);
        let content=hvXmlChildren(node).filter(c=>!['rPr','lastRenderedPageBreak'].includes(c.localName)).map(c=>{if(c.localName==='t'){const raw=hvXmlText(c);return window.HVDocumentIntelligence?.convertLegacyVietnamese?window.HVDocumentIntelligence.convertLegacyVietnamese(raw,fontName):raw;}return hvDocxInlineText(c,imageRefs,fontContext);}).join('');
        if(styles.includes('vert=superscript'))content=content?'^{'+content+'}':'';
        else if(styles.includes('vert=subscript'))content=content?'_{'+content+'}':'';
        if(styles.includes('underline')){
            const hasTextRun=hvXmlChildren(node).some(c=>c.localName==='t'||c.localName==='tab');
            if(hasTextRun&&/^[\s\u00a0]*$/u.test(content))return marker+'______';
            if(content)return marker+'⟦HVU⟧'+content+'⟦/HVU⟧';
        }
        return marker+content;
    }
    if(n==='sym'){
        const code=hvXmlAttr(node,'char');if(/^[0-9a-f]{4}$/i.test(code))return String.fromCharCode(parseInt(code,16));
    }
    if(n==='drawing'||n==='pict'||n==='object'){
        const previewIds=[],oleIds=[];
        hvXmlDescendants(node,'blip').forEach(x=>{const id=hvXmlAttr(x,'embed')||hvXmlAttr(x,'link');if(id&&!previewIds.includes(id))previewIds.push(id);});
        hvXmlDescendants(node,'imagedata').forEach(x=>{const id=hvXmlAttr(x,'id')||hvXmlAttr(x,'embed')||hvXmlAttr(x,'link');if(id&&!previewIds.includes(id))previewIds.push(id);});
        hvXmlDescendants(node,'OLEObject').forEach(x=>{const id=hvXmlAttr(x,'id')||hvXmlAttr(x,'embed')||hvXmlAttr(x,'link');if(id&&!oleIds.includes(id))oleIds.push(id);});
        imageRefs.oleIds=imageRefs.oleIds||[];imageRefs.olePairs=imageRefs.olePairs||[];
        oleIds.forEach(id=>{if(!imageRefs.oleIds.includes(id))imageRefs.oleIds.push(id);imageRefs.olePairs.push({previewId:previewIds[0]||null,oleId:id});});
        previewIds.forEach(id=>{if(!imageRefs.includes(id))imageRefs.push(id);});
        const textBoxes=hvXmlDescendants(node,'txbxContent').flatMap(tb=>hvXmlDescendants(tb,'p').map(par=>hvXmlChildren(par).map(c=>hvDocxInlineText(c,imageRefs,hvDocxParagraphFontContext(par,fontContext&&fontContext.fontMap))).join('')).filter(Boolean));
        const markers=previewIds.length?previewIds:oleIds;return markers.map(id=>'[img:$'+id+'$]').join('')+(textBoxes.length?'\n'+textBoxes.join('\n'):'');
    }
    if(['rPr','pPr','sectPr','proofErr','bookmarkStart','bookmarkEnd','commentRangeStart','commentRangeEnd','lastRenderedPageBreak'].includes(n))return '';
    return hvXmlChildren(node).map(c=>hvDocxInlineText(c,imageRefs,fontContext)).join('');
}
function hvDocxXmlToBlocks(xml, stylesXml) {
    const tree = hvXmlTree(xml), body = hvXmlFind(tree, 'body'), fontMap=hvDocxBuildFontMap(stylesXml);
    if (!body) throw new Error('DOCX không có word/document.xml/body.');
    const text = [], tables = [], tablesAfterDapAn = [], imageRefs = [], astBlocks = [];
    let position = 0, inAnswer = false, answerMarkerOrder = -1, lastQuestionBlock = -1;
    const wrappers = new Set(['sdt','sdtContent','customXml','ins','smartTag','dir','bdo','AlternateContent','Choice','Fallback','moveTo']);
    // Pre-scan document order. Only an independent terminal heading followed by
    // an actual answer-key structure may open the answer-table region. Inline
    // "Đáp án: 15" paragraphs are deliberately not terminal headings.
    const answerTableNodes=new Set(),validAnswerHeadingNodes=new Set(),documentNodes=[];
    const collectDocumentNodes=container=>{
        for(const child of hvXmlChildren(container)){
            if(child.localName==='p')documentNodes.push({type:'paragraph',node:child,text:hvExamStripStyle(hvXmlChildren(child).map(c=>hvDocxInlineText(c,[],hvDocxParagraphFontContext(child,fontMap))).join('')).trim()});
            else if(child.localName==='tbl')documentNodes.push({type:'table',node:child});
            else if(wrappers.has(child.localName)||child.localName==='txbxContent')collectDocumentNodes(child);
        }
    };
    const isAnswerInlineRecord=value=>/^(?:(?:Câu\s*)?\d{1,3}\s*[:.)-]\s*)?(?:[A-H](?:\s*[,;/]\s*[A-H])*|[ĐDSđds]{4}|-?\d+(?:[,.]\d+)?)$/i.test(String(value||'').trim());
    const looksLikeQuestionStructure=value=>{
        const x=hvExamStripStyle(value||'').trim();if(!x)return false;
        if(/^(?:PHẦN|PART)\s+(?:[IVXLCDM]+|\d+)/i.test(x))return true;
        if(/^(?:Đáp\s*án\s*[:：]|Tính\b|Tìm\b|Hãy\b|Xác\s*định\b)/i.test(x))return true;
        if(/^(?:[A-D][.)]\s+\S|[a-d][)]\s+\S)/i.test(x))return true;
        const qm=hvExamQuestionStartMatch(x);if(qm&&!isAnswerInlineRecord(String(qm[2]||'')))return true;
        const numbered=x.match(/^\d{1,3}[.)]\s*(.*)$/);if(numbered&&!isAnswerInlineRecord(numbered[1]))return true;
        return false;
    };
    collectDocumentNodes(body);
    for(let i=0;i<documentNodes.length;i++){
        const item=documentNodes[i];if(item.type!=='paragraph'||!hvExamIsExplicitAnswerHeading(item.text))continue;
        let sawAnswerTable=false,blocked=false;
        for(let j=i+1;j<documentNodes.length;j++){
            const next=documentNodes[j];
            if(next.type==='table'){
                const grid=hvDocxTableGrid(next.node,[],fontMap).gridRows;
                if(hvExamTableLooksLikeAnswer(grid)||hvExamTableLooksLikeAnswerVector(grid)){answerTableNodes.add(next.node);sawAnswerTable=true;continue;}
                if(sawAnswerTable)break;
                // An academic/data table is not promoted merely because it follows a title.
                break;
            }
            if(looksLikeQuestionStructure(next.text)){blocked=true;break;}
        }
        if(!blocked)validAnswerHeadingNodes.add(item.node);
    }
    const emitParagraph = p => {
        const fontContext=hvDocxParagraphFontContext(p,fontMap);
        const raw = hvXmlChildren(p).map(c => hvDocxInlineText(c, imageRefs,fontContext)).join('');
        const runMetadata = hvXmlDescendants(p,'r').map(run=>{
            const styles=hvDocxRunStyles(run),content=hvXmlChildren(run).filter(c=>!['rPr','lastRenderedPageBreak'].includes(c.localName)).map(c=>hvDocxInlineText(c,[],fontContext)).join('');
            return {text:hvExamStripStyle(content),styles,verticalAlign:styles.find(x=>x==='vert=superscript'||x==='vert=subscript')?.split('=')[1]||null};
        }).filter(x=>x.text||x.styles.length);
        const formulas = hvXmlDescendants(p,'oMath').map(math=>({latex:hvOMMLToLatex(math),source:'omml'})).filter(x=>x.latex);
        const lines = hvExamSplitDocxParagraph(raw);
        lines.forEach((line, lineIndex) => {
            if (!line) return;
            const block = hvExamAstNode('paragraph', { id:'docx-p-'+position, order:position++, text:line,
                runs: runMetadata, formulas, source:{kind:'docx', paragraph:true, lineIndex}, page:null });
            astBlocks.push(block); text.push(line);
            if (hvExamQuestionStart(hvExamStripStyle(line))) lastQuestionBlock = astBlocks.length - 1;
            if ((validAnswerHeadingNodes.has(p)&&hvExamIsExplicitAnswerHeading(line)) || /^HẾT$/i.test(hvExamStripStyle(line).trim())) { inAnswer = true; if(answerMarkerOrder<0)answerMarkerOrder=block.order; }
        });
        // Shape/text-box contents are included by hvDocxInlineText in XML order.
    };
    const emitTable = tbl => {
        const rows=hvXmlChildren(tbl,'tr').map(row=>hvXmlChildren(row,'tc').map(cell=>hvDocxCellText(cell,imageRefs,fontMap)));
        if(!rows.length)return;
        const mergedGrid=hvDocxTableGrid(tbl,imageRefs,fontMap),gridRows=mergedGrid.gridRows;
        const plainRows=gridRows.map(row=>row.map(x=>hvExamStripStyle(x))),flat=plainRows.flat();
        const looksLikeChoice=flat.some(cell=>/(?:^|\s)(?:\*?\s*[A-H][.)]|\[x\]\s*[A-H][.)]|[a-h][)]\s)/i.test(cell));
        const explicitAnswerTitle=flat.some(x=>/^(?:ĐÁP\s*ÁN|BẢNG\s+ĐÁP\s*ÁN|ANSWER\s+KEY)(?:\s|[:：-]|$)/i.test(x));
        const academicTable=hvExamTableHasAcademicSignals(plainRows),structuralAnswer=hvExamTableLooksLikeAnswer(plainRows),positionalAnswer=(answerTableNodes.has(tbl)||inAnswer)&&hvExamTableLooksLikeAnswerVector(plainRows);
        const looksLikeAnswer=explicitAnswerTitle||(!academicTable&&(structuralAnswer||positionalAnswer));
        const afterDapAn=(answerTableNodes.has(tbl)||inAnswer)&&looksLikeAnswer&&!academicTable;
        const answerArea=afterDapAn||explicitAnswerTitle||(!looksLikeChoice&&looksLikeAnswer&&astBlocks.length-1>=lastQuestionBlock);
        const table={id:tables.length,rows,gridRows,cellMeta:mergedGrid.cellMeta,answerArea,afterDapAn,position,source:'docx',looksLikeChoice,looksLikeAnswer,
            grid:{rowCount:rows.length,columnCount:Math.max(0,...rows.map(r=>r.length)),logicalColumnCount:mergedGrid.columnCount}};
        tables.push(table);
        if(afterDapAn)tablesAfterDapAn.push(table);
        astBlocks.push(hvExamAstNode('table', { id:'docx-t-'+position, order:position++, table, rows,
            source:{kind:'docx', grid:true} }));
        if (looksLikeChoice && !answerArea) rows.forEach(row => row.forEach(cell => String(cell||'').split(/\n+/).map(x=>x.trim()).filter(Boolean).forEach(x=>text.push(x))));
        else if (!answerArea) rows.forEach(row => text.push(row.filter(Boolean).join(' | ')));
    };
    const walk = container => {
        for (const child of hvXmlChildren(container)) {
            if (child.localName === 'p') emitParagraph(child);
            else if (child.localName === 'tbl') emitTable(child);
            else if (wrappers.has(child.localName)) walk(child);
            // txbxContent can occur under drawing/shape. Extract its paragraphs in-place.
            else if (child.localName === 'txbxContent') walk(child);
        }
    };
    walk(body);
    // Recompute answer-table classification after all question blocks are known.
    const lastQ = astBlocks.reduce((m,b,i)=>b.type==='paragraph'&&hvExamQuestionStart(hvExamStripStyle(b.text))?i:m,-1);
    tables.forEach(t=>{ const bi=astBlocks.findIndex(b=>b.type==='table'&&b.table===t);const academic=hvExamTableHasAcademicSignals(t.gridRows||t.rows||[]);if(answerTableNodes.has(astBlocks[bi]?.table)&&t.looksLikeAnswer&&!academic){t.answerArea=true;t.afterDapAn=true;}else if(t.answerArea&&academic&&!String((t.gridRows||t.rows||[]).flat().join(' ')).match(/(?:BẢNG\s+)?ĐÁP\s*ÁN|ANSWER\s+KEY/i)){t.answerArea=false;t.afterDapAn=false;} });
    // STEP B — tables remain in the XML-derived array; only the text/AST parser
    // treats HẾT and answer-marker paragraphs as the end of question content.
    // Keep the dedicated post-marker table list independent from this cutoff.
    const answerTablesSnapshot=tablesAfterDapAn.map(t=>({...t,answerArea:true,afterDapAn:true}));
    // STEP A: parse the isolated post-ĐÁP ÁN table list while the complete XML
    // sequence is still intact. The question-text cutoff runs only downstream.
    const parsedAnswerTables=parseAnswerTables(answerTablesSnapshot);
    return { text:text.join('\n').replace(/\n{3,}/g,'\n\n').trim(), tables, tablesAfterDapAn:answerTablesSnapshot, parsedAnswerTables, imageRefs, oleIds:imageRefs.oleIds||[], olePairs:imageRefs.olePairs||[],
        ast:{type:'exam-document',format:'docx',blocks:astBlocks,tablesAfterDapAn:answerTablesSnapshot,parsedAnswerTables,metadata:{blockCount:astBlocks.length,tableCount:tables.length,answerMarkerOrder,tablesAfterDapAn:answerTablesSnapshot.length}} };
}

function hvExamBuildTextAST(source, options) {
    const lines = hvExamCleanLines(source), blocks = [];
    lines.forEach((line,i)=>blocks.push(hvExamAstNode('paragraph',{id:'text-'+i,order:i,text:line,source:{kind:'text',line:i}})));
    (options?.tables||[]).forEach((table,i)=>blocks.push(hvExamAstNode('table',{id:'table-'+i,order:blocks.length,table,rows:table.rows||[],source:{kind:table.source||'table'}})));
    return {type:'exam-document',format:options?.format||'text',blocks,metadata:{blockCount:blocks.length}};
}
function hvExamPdfRunningHeaderFilter(pages) {
    const norm = s => hvExamNormalize(s).replace(/\b(?:trang|page)\s*\d+(?:\s*\/\s*\d+)?\b/g,'').trim();
    const seen = new Map();
    pages.forEach(p => (p.blocks||[]).forEach((b,i)=>{
        const txt=norm(b.text); if(!txt||txt.length>100)return;
        const edge=(i<2||i>=(p.blocks.length-2));if(!edge)return;
        seen.set(txt,(seen.get(txt)||0)+1);
    }));
    const threshold=Math.max(2,Math.ceil(pages.length*.35));
    const repeated=new Set([...seen].filter(([,n])=>n>=threshold).map(([t])=>t));
    pages.forEach(p=>{p.blocks=(p.blocks||[]).filter(b=>{const raw=hvExamNormalize(b.text).trim();if(/^(?:trang|page)\s*\d+(?:\s*\/\s*\d+)?$/.test(raw))return false;return !repeated.has(norm(b.text));});});
    return [...repeated];
}
function hvExamBuildPdfAST(pages, tables, images, warnings) {
    const allTables=Array.isArray(tables)?tables:[];
    const pageNodes=(pages||[]).map((p,pi)=>{
        const pageNo=Number(p.page||pi+1),pageTables=[...new Set([...(p.tables||[]),...allTables.filter(t=>Number(t.page||0)===pageNo)])];
        const rawParagraphs=(p.blocks||[]).map((b,i)=>({kind:'paragraph',id:'pdf-'+pageNo+'-'+i,order:i,text:b.text,box:b.box||null,styles:b.styles||[],source:{kind:'pdf',page:pageNo}}));
        const tableEntries=pageTables.map((t,i)=>({kind:'table',id:'pdf-table-'+pageNo+'-'+i,order:rawParagraphs.length+i,rows:t.rows||[],table:t,box:t.box||null,source:{kind:'pdf',page:pageNo}}));
        // Text extracted inside a detected grid is represented by the table cells,
        // not emitted a second time as prose. This also prevents table rows after
        // HẾT from drifting to the end of the entire PDF and becoming ambiguous.
        const paragraphs=rawParagraphs.filter(b=>{
            if(!b.box)return true;
            const cx=(b.box.x0+b.box.x1)/2,cy=(b.box.y0+b.box.y1)/2;
            return !tableEntries.some(t=>t.box&&cx>=t.box.x0-1&&cx<=t.box.x1+1&&cy>=t.box.y0-1&&cy<=t.box.y1+1);
        });
        const located=[...paragraphs.filter(x=>x.box),...tableEntries.filter(x=>x.box)].sort((a,b)=>{
            const ay=a.box.y1,by=b.box.y1;return Math.abs(by-ay)>2?by-ay:(a.box.x0-b.box.x0)||(a.order-b.order);
        });
        const unlocated=[...paragraphs.filter(x=>!x.box),...tableEntries.filter(x=>!x.box)].sort((a,b)=>a.order-b.order);
        let ordered;
        if(p.layout==='two-column'&&p.columns?.split&&located.length){
            const split=Number(p.columns.split),left=[],right=[],spanning=[];
            located.forEach(entry=>{if(entry.kind==='table'&&entry.box.x0<split&&entry.box.x1>split)spanning.push(entry);else if((entry.box.x0+entry.box.x1)/2<split)left.push(entry);else right.push(entry);});
            // Preserve conventional left-column then right-column reading order.
            // A full-width grid is a separator: finish text above it in both columns,
            // emit the grid, then continue with content below it.
            let remainingLeft=left.slice(),remainingRight=right.slice(),flow=[];
            spanning.sort((a,b)=>b.box.y1-a.box.y1).forEach(table=>{
                const above=(entry)=>entry.box&&entry.box.y0>=table.box.y1-2;
                flow.push(...remainingLeft.filter(above),...remainingRight.filter(above));
                remainingLeft=remainingLeft.filter(entry=>!above(entry));
                remainingRight=remainingRight.filter(entry=>!above(entry));
                flow.push(table);
            });
            ordered=[...flow,...remainingLeft,...remainingRight,...unlocated];
        }else ordered=[...located,...unlocated];
        const blocks=ordered.map((entry,i)=>entry.kind==='table'
            ?hvExamAstNode('table',{id:entry.id,order:i,rows:entry.rows,table:entry.table,box:entry.box,source:entry.source})
            :hvExamAstNode('paragraph',{id:entry.id,order:i,text:entry.text,box:entry.box,styles:entry.styles,source:entry.source}));
        return hvExamAstNode('page',{id:'pdf-page-'+pageNo,page:pageNo,layout:p.layout||'single-column',columns:p.columns||null,
            items:p.items||[],rows:p.rows||[],vectorLines:p.vectorLines||[],blocks,tables:pageTables,images:p.images||[],source:{kind:'pdf',page:pageNo}});
    });
    const blocks=pageNodes.flatMap(p=>p.blocks);
    return {type:'exam-document',format:'pdf',blocks,pages:pageNodes,tables:allTables,images:images||[],warnings:warnings||[],metadata:{pageCount:pageNodes.length,blockCount:blocks.length}};
}
function hvPdfComposeScriptRuns(items) {
    const sorted=(items||[]).slice().sort((a,b)=>a.y-b.y||a.x0-b.x0),out=[],removed=new Set();
    for(let i=0;i<sorted.length;i++){
        const cur=sorted[i];if(removed.has(i))continue;
        if(cur.isImage){out.push(cur);continue;}
        let prev=null,prevIndex=-1;
        for(let j=i-1;j>=0;j--){if(removed.has(j)||sorted[j].isImage)continue;const p=sorted[j];if(p.x1<=cur.x0+2&&cur.x0-p.x1<16){prev=p;prevIndex=j;break;}}
        if(prev&&Number(cur.height||10)<Number(prev.height||10)*.78&&Math.abs(cur.x0-prev.x1)<16){
            const delta=Number(cur.y)-Number(prev.y);if(Math.abs(delta)>1.3){prev.text+=(delta>0?'^{':'_{')+cur.text+'}';prev.x1=Math.max(prev.x1,cur.x1);removed.add(i);continue;}
        }
        out.push(cur);
    }
    return out;
}
function hvExamMapSectionOrdinal(sectionTitle) {
    const m=String(sectionTitle||'').match(/(?:PHẦN|PART)\s*(I|II|III|IV|V|VI|VII|VIII|IX|X|\d+)/i);
    if(!m)return 0;const x=m[1].toUpperCase();const map={I:1,II:2,III:3,IV:4,V:5,VI:6,VII:7,VIII:8,IX:9,X:10};return Number(map[x]||x)||0;
}
function hvExamQuestionStartMatch(line) {
    const s=String(line||'').trim(),imagePrefix=(s.match(/^(?:\[img:\$[^$]+\$\]\s*)+/)||[''])[0],body=s.slice(imagePrefix.length);
    const match=body.match(/^(?:Câu(?:\s+hỏi)?|Bài(?:\s+tập)?|Question(?:\s+No\.?)?)\s*(\d{1,3})\s*[:.)-]?\s*(.*)$/i);
    if(match){match[2]=(imagePrefix+String(match[2]||'').trim()).trim();return match;}
    const numbered=body.match(/^(\d{1,3})[.)]\s*(.+)$/);
    if(numbered){numbered[2]=(imagePrefix+numbered[2]).trim();return numbered;}
    return null;
}
function hvExamParseInlineAnswerLine(value){
    const text=hvExamStripStyle(value||'').trim();
    const match=text.match(/^(?:Đáp\s*án(?:\s+đúng)?|Kết\s*quả|KQ|Trả\s*lời)\s*[:：]\s*(.+?)\s*$/i);
    if(!match)return null;
    const raw=String(match[1]||'').trim().replace(/[。;；]+$/,'').trim();
    if(!raw)return null;
    const compact=raw.replace(/[\s,;/]+/g,'');
    const normalized=raw.replace(/(\d),(\d)/g,'$1.$2');
    const mcq=/^[A-H](?:\s*[,;/]\s*[A-H])*$/i.test(raw);
    const tf=/^(?:[ĐDS]{2,8}|[TFS]{2,8})$/i.test(compact.replace(/D/g,'Đ').replace(/F/g,'S').replace(/T/g,'Đ')); 
    return {raw,token:normalized,compact,kind:mcq?'mcq':(tf?'tf':'short')};
}
function hvExamIsExplicitAnswerHeading(value){
    const text=hvExamStripStyle(value||'').replace(/[–—]/g,'-').trim();
    return /^(?:ĐÁP\s*ÁN(?:\s+THAM\s*KHẢO)?|BẢNG\s+ĐÁP\s*ÁN(?:\s+THAM\s*KHẢO)?|(?:BẢNG\s+)?ĐÁP\s*ÁN\s*[-:]\s*HƯỚNG\s*DẪN\s*CHẤM|HƯỚNG\s*DẪN\s*CHẤM|ANSWER\s+KEY)\s*[:：]?\s*$/i.test(text);
}
function hvExamIsTerminalAnswerHeading(value){
    const text=hvExamStripStyle(value||'').trim();
    return /^[-–—\s]*HẾT[-–—\s]*$/i.test(text)||hvExamIsExplicitAnswerHeading(text);
}
function hvExamParseExplanationAnswer(text) {
    const s=hvExamStripStyle(text||'');
    const m=s.match(/(?:chọn|đáp\s*án\s*(?:đúng)?|kết\s*luận)\s*[:：]?\s*([A-H](?:\s*[,;/]\s*[A-H])*)\b/i);
    return m?m[1].toUpperCase().replace(/\s/g,'').split(/[,;/]/).filter(Boolean):[];
}
function hvExamAllowsTrueFalse(question,answerKeyTables){
    const q=question||{},section=String(q.section_title||q.sectionTitle||'');
    if(/\bPHẦN\s*(?:II|2)\b/i.test(section))return true;
    const hasTFKey=(Array.isArray(answerKeyTables)?answerKeyTables:[]).some(t=>(t&& (t.gridRows||t.rows)||[]).flat().some(cell=>/^(?:[ĐđDSs]{4,8}|[TtFf]{2,8})$/.test(String(cell||'').trim())));
    if(hasTFKey)return true;
    const context=[section,q.text||'',(q.raw||[]).join(' '),(q._bodyLines||[]).join(' '),q.inlineTFAnswer||''].join(' ');
    return /(?:đúng\s*(?:\/|hay|hoặc)\s*sai|chọn\s+đúng\s+(?:hoặc|hay)\s+sai|đúng\s+hay\s+sai|true\s*\/\s*false|true\s+or\s+false|\bT\s*\/\s*F\b|ĐSĐS)/i.test(context);
}
function hvExamUnderlineSafeForAnswer(option,options,question){
    const context=[question&&question.text||'',question&&question.section_title||'',(question&&question.raw||[]).join(' ')].join(' ');
    if(/underlined\s+part|marked\s+[A-H](?:\s*,?\s*[A-H])*|pronunciation|different\s+sound|needs\s+correction|find\s+the\s+error|error\s+identification|phần\s+gạch\s+chân|tìm\s+lỗi\s+sai|phát\s+âm|trọng\s+âm/i.test(context))return false;
    const raw=String(option&&option.raw||'');
    // Strongest case: the underline covers the option label itself.
    if(/^\s*⟦HVSTYLE:[^⟧]*underline[^⟧]*⟧\s*(?:\*\s*|\[x\]\s*|[✓✔]\s*)?[A-H][.)]/i.test(raw))return true;
    // Otherwise require virtually all visible option text to be underlined;
    // an underlined word/phrase is not sufficient evidence of a correct key.
    let covered=0,total=0,inside=false;
    const tokens=raw.split(/(⟦HVU⟧|⟦\/HVU⟧|⟦HVSTYLE:[^⟧]*⟧)/g);
    tokens.forEach(token=>{if(token==='⟦HVU⟧'){inside=true;return;}if(token==='⟦/HVU⟧'){inside=false;return;}if(/^⟦HVSTYLE:/.test(token))return;const n=(token.match(/[^\s]/g)||[]).length;total+=n;if(inside)covered+=n;});
    return total>0&&covered/total>=.95;
}
function hvExamOptionSignals(option, options, question) {
    const styles=option.styles||hvExamStyles(option.raw||''), votes=[];
    if(option.explicit)votes.push({label:option.label,source:'explicit-marker',weight:6});
    if(styles.includes('underline')&&hvExamUnderlineSafeForAnswer(option,options,question))votes.push({label:option.label,source:'underline',weight:5});
    const all=(options||[]).map(o=>o.styles||hvExamStyles(o.raw||''));
    // Keep default color in the frequency table: three uncolored options establish
    // the baseline, so a single red/blue answer becomes the outlier.
    const colors=all.map(s=>s.find(x=>x.startsWith('color='))||'color=default');
    const colorFreq=new Map();colors.forEach(x=>colorFreq.set(x,(colorFreq.get(x)||0)+1));
    const rankedColors=[...colorFreq].sort((a,b)=>b[1]-a[1]);
    const commonColor=rankedColors[0]?.[0],commonColorCount=rankedColors[0]?.[1]||0;
    const ownColor=styles.find(x=>x.startsWith('color='))||'color=default';
    if(commonColor&&ownColor!==commonColor&&(colorFreq.get(ownColor)||0)===1&&commonColorCount>=2)
        votes.push({label:option.label,source:'color-outlier',weight:10});
    const fills=all.map(s=>s.find(x=>x.startsWith('highlight=')||x.startsWith('fill='))||'fill=default');
    const commonFill=[...new Map(fills.map(x=>[x,(fills.filter(y=>y===x).length)])).entries()].sort((a,b)=>b[1]-a[1])[0]?.[0];
    const ownFill=styles.find(x=>x.startsWith('highlight=')||x.startsWith('fill='));
    if(ownFill&&commonFill&&ownFill!==commonFill)votes.push({label:option.label,source:'highlight-outlier',weight:3});
    const bold=styles.includes('bold'),bolds=all.map(s=>s.includes('bold')),boldCount=bolds.filter(Boolean).length;
    if((bold&&boldCount===1)||(!bold&&boldCount===all.length-1))votes.push({label:option.label,source:'bold-outlier',weight:2});
    const italic=styles.includes('italic'),italics=all.map(s=>s.includes('italic')),italicCount=italics.filter(Boolean).length;
    if((italic&&italicCount===1)||(!italic&&italicCount===all.length-1))votes.push({label:option.label,source:'italic-outlier',weight:2});
    return votes;
}
function hvExamVoteMCQ(question, keyRecords) {
    const votes=[],conflicts=[];
    (question.options||[]).forEach(option=>votes.push(...hvExamOptionSignals(option,question.options,question)));
    const styleOutlier=hvExamOutlierOption(question.options||[],question);if(styleOutlier)votes.push({label:styleOutlier,source:'style-outlier',weight:4});
    hvExamParseExplanationAnswer(question.explanation).forEach(label=>votes.push({label,source:'explanation',weight:3}));
    if(Array.isArray(question.inlineCorrectAnswers))question.inlineCorrectAnswers.forEach(label=>votes.push({label,source:'inline-answer',weight:10}));
    (keyRecords||[]).forEach(r=>{
        const raw=String(r.token||'').toUpperCase().replace(/\s/g,'');
        const labels=/^[A-H]{2,8}$/.test(raw)?[...raw]:raw.split(/[,;/]/).filter(Boolean);
        labels.forEach(label=>votes.push({label,source:'answer-table',weight:8}));
    });
    const scores={};votes.forEach(v=>{scores[v.label]=(scores[v.label]||0)+v.weight;});
    const sorted=Object.entries(scores).sort((a,b)=>b[1]-a[1]);
    const strongSources=new Map();votes.filter(v=>v.weight>=5).forEach(v=>{if(!strongSources.has(v.source))strongSources.set(v.source,new Set());strongSources.get(v.source).add(v.label);});
    const signatures=[...strongSources.entries()].map(([source,set])=>({source,labels:[...set].sort()}));
    const uniqueSignatures=[...new Set(signatures.map(x=>x.labels.join(',')))];
    if(uniqueSignatures.length>1){
        conflicts.push({code:'CONFLICT_DETECTED',kind:'answer-source',candidates:signatures.flatMap(x=>x.labels.map(label=>({source:x.source,label})))});
    }
    // A single source may intentionally declare multiple correct options (e.g. A,C).
    // Only equal-score ties without an agreed multi-answer source are considered ambiguous.
    if(!signatures.length&&sorted.length>1&&sorted[0][1]===sorted[1][1])
        conflicts.push({code:'CONFLICT_DETECTED',kind:'vote-tie',candidates:sorted.filter(x=>x[1]===sorted[0][1]).map(([label,score])=>({label,score}))});
    let selected=[];
    if(!conflicts.length&&signatures.length){selected=signatures[0].labels.slice();}
    else if(!conflicts.length&&sorted.length&&sorted[0][1]>=3)selected=[sorted[0][0]];
    const confidence=selected.length?Math.min(.99,.55+Math.max(...selected.map(x=>scores[x]||0))/30):.35;
    return {votes,scores,correct_answers:selected,conflicts,confidence};
}
function hvExamFindKeyRecords(question, records, type, allQuestions) {
    const candidates=(records||[]).filter(r=>r.type===type&&Number(r.number)===Number(question.questionIndex));
    const repeated=(allQuestions||[]).filter(q=>q.type===question.type&&Number(q.questionIndex)===Number(question.questionIndex)&&q.section_index!==question.section_index);
    if(repeated.length && candidates.some(r=>r.sectionIndex==null) && !candidates.some(r=>r.sectionIndex===question.section_index)) return {records:[],ambiguous:true};
    if(!candidates.length)return {records:[],ambiguous:false};
    const sectionMatches=candidates.filter(r=>r.sectionIndex===question.section_index);
    if(sectionMatches.length)return {records:sectionMatches,ambiguous:false};
    const unscoped=candidates.filter(r=>r.sectionIndex==null);
    return unscoped.length===1?{records:unscoped,ambiguous:false}:{records:[],ambiguous:unscoped.length>1||candidates.length>1};
}
function hvExamResplitBrokenMCQ(q) {
    const raw=String(q.source?.raw||'');const lines=raw.split(/\r?\n/);let found=[];
    lines.forEach(line=>hvExamSplitInlineOptions(line).forEach(part=>{
        const clean=hvExamNormalizeSplitLabelLine(part);
        const m=clean.match(/^\s*(?:\*\s*|\[\s*[xX]\s*\]\s*|[✓✔]\s*)?([A-H])[.)]\s*(.*)$/i);
        if(m)found.push({label:m[1].toUpperCase(),content:hvExamCleanRichText(m[2]),raw:part,styles:hvExamStyles(part),explicit:/^\s*(?:\*|\[x\]|[✓✔])/i.test(clean)});
    }));
    // Keep the first continuous A..H run. Any repeated label starts a second accidental card.
    const out=[];let expected='A';for(const item of found){if(item.label===expected){out.push(item);expected=String.fromCharCode(expected.charCodeAt(0)+1);}else if(out.length&&item.label==='A')break;}
    return out.length>=2&&out.length<=8?out:null;
}
function hvExamLooksLikeAnswerKeyLine(value, previousLine){
    const s=hvExamStripStyle(value||'').trim();if(!s||s.length>240)return false;
    if(/[\[(]\s*-?\d+(?:[,.]\d+)?\s*[;,]\s*-?\d+(?:[,.]\d+)?\s*[\])]/.test(s))return false;
    const previousRaw=hvExamStripStyle(previousLine||'');const prev=hvExamNormalize(previousRaw);
    const academic=/\b(?:diem so|so hoc sinh|so ngay|so thanh vien|tan so|tan suat|chieu cao|can nang|khoi luong|the tich|quang duong|van toc|gia toc|thoi gian|nhiet do|ap suat|dien ap|hieu dien the|cuong do|dien tro|nong do|so mol|phan ung|sinh truong|dan so|san luong|doanh thu|kim ngach|giai doan|nam|ty le|ti le|chi tieu|don vi)\b/.test(prev);
    const isNumericFrequencyRow=/^-?\d+(?:[,.]\d+)?(?:[\s,;|]+-?\d+(?:[,.]\d+)?)*$/.test(s);
    if(isNumericFrequencyRow&&(academic||/[\[(]\s*-?\d+(?:[,.]\d+)?\s*[;,]\s*-?\d+(?:[,.]\d+)?\s*[\])]/.test(previousRaw)))return false;
    if(/^(?:Đáp\s*án\s*[:：]|Tính\b|Tìm\b|Hãy\b|Xác\s*định\b)/i.test(s))return false;
    if(/^(?:PHẦN|PART)\s+(?:[IVXLCDM]+|\d+)/i.test(s)||/^(?:[A-D][.)]\s+|[a-d][)]\s+)/i.test(s))return false;
    const pairs=[...s.matchAll(/(?:^|[\s,;|])(?:Câu\s*)?\d{1,3}\s*[-.:]?\s*[A-H](?=$|[\s,;|])/gi)];
    if(pairs.length>=1&&pairs.map(x=>x[0]).join('').length>=s.length*.95)return true;
    if(/^[ĐDSđds]{4}(?:[\s,;|]+[ĐDSđds]{4})*$/.test(s))return true;
    const shortPairs=[...s.matchAll(/(?:^|[\s,;|])(?:Câu\s*)?\d{1,3}\s*[:.)-]\s*-?\d+(?:[,.]\d+)?(?=$|[\s,;|])/gi)];
    if(shortPairs.length&&shortPairs.map(x=>x[0]).join('').length>=s.length*.9)return true;
    const numbers=s.match(/-?\d+(?:[,.]\d+)?/g)||[];
    if(numbers.length>=3&&s.replace(/-?\d+(?:[,.]\d+)?/g,'').replace(/[\s,;|]/g,'')==='')return true;
    return false;
}

function hvExamPostFlattenBlocks(inputBlocks) {
    const out=[];
    (Array.isArray(inputBlocks)?inputBlocks:[]).forEach((block,index)=>{
        if(block?.type==='paragraph'||block?.type==='text'){
            const pieces=hvExamSplitDocxParagraph(block.text||'');
            pieces.forEach((text,part)=>out.push({...block,id:part?String(block.id||('line-'+index))+'-split-'+part:block.id,order:out.length,text}));
        }else out.push({...block,order:out.length});
    });
    // Word may put a wp:anchor drawing in its own w:p directly above Câu 12/Câu 13.
    for(let i=0;i<out.length;i++){
        const block=out[i];if(block?.type!=='paragraph'&&block?.type!=='text')continue;
        const value=String(block.text||'').trim();if(!/^(?:\[img:\$[^$]+\$\]\s*)+$/.test(value))continue;
        for(let j=i+1;j<out.length;j++){
            const target=out[j];if(target.type!=='paragraph'&&target.type!=='text')break;
            const clean=hvExamStripStyle(target.text||'').replace(/^(?:\[img:\$[^$]+\$\]\s*)+/, '');
            if(hvExamQuestionStartMatch(target.text||'')||/^(?:Sử\s+dụng\s+thông\s+tin|Dựa\s+vào|Đọc\s+đoạn)/.test(clean)){
                target.text=(value+' '+String(target.text||'')).trim();block.text='';break;
            }
            if(String(target.text||'').trim())break;
        }
    }
    return out.filter(b=>!(b?.type==='paragraph'||b?.type==='text')||String(b.text||'').trim());
}
function hvExamBuildHierarchicalAST(astOrSource, options) {
    options=options||{};
    const ast=typeof astOrSource==='string'?hvExamBuildTextAST(astOrSource,options):(astOrSource?.blocks?astOrSource:hvExamBuildTextAST('',options));
    const blocks=hvExamPostFlattenBlocks(ast.blocks||[]),bodyLines=[],tables=[],answerTail=[],embeddedTables=new Map();let embeddedTableSeq=0,inAnswer=false,lastQuestionSeen=false;
    const hasLaterQuestionOrSection=(from)=>blocks.slice(from+1).some(candidate=>{
        if(candidate?.type==='table')return false;
        const value=hvExamStripStyle(candidate?.text||'').trim();
        if(/^(?:PHẦN|PART)\s+(?:[IVXLCDM]+|\d+)/i.test(value)||/^(?:Đáp\s*án\s*[:：]|Tính\b|Tìm\b|Hãy\b|Xác\s*định\b)/i.test(value))return true;
        const qm=hvExamQuestionStartMatch(value);if(qm){const tail=String(qm[2]||'').trim();if(!/^(?:[A-H](?:\s*[,;/]\s*[A-H])*|[ĐDS]{4}|-?\d+(?:[,.]\d+)?)$/i.test(tail))return true;}
        if(/^(?:[A-D][.)]\s+\S|[a-d][)]\s+\S)/i.test(value))return true;
        return false;
    });
    blocks.forEach((block,index)=>{
        if(block.type==='table'){
            const t=block.table||block,tableRows=t.gridRows||t.rows||block.gridRows||block.rows||[],explicitAnswerTitle=tableRows.flat().some(x=>/^(?:ĐÁP\s*ÁN|BẢNG\s+ĐÁP\s*ÁN|ANSWER\s+KEY)(?:\s|[:：-]|$)/i.test(hvExamStripStyle(String(x||'')).trim())),academicTable=hvExamTableHasAcademicSignals(tableRows),isAnswer=explicitAnswerTitle||(!academicTable&&(t.answerArea===true||t.looksLikeAnswer===true||hvExamTableLooksLikeAnswer(tableRows)));
            if(isAnswer){inAnswer=true;tables.push({...t,answerArea:true});}
            else if(!inAnswer){
                const rows=t.rows||block.rows||[];const choice=rows.flat().some(x=>/(?:^|\s)[A-H][.)]\s/i.test(hvExamStripStyle(x)));
                if(choice)rows.forEach(r=>r.forEach(cell=>String(cell||'').split(/\n+/).forEach(line=>bodyLines.push(line))));
                else {const marker='[[HV_EXAM_TABLE:'+embeddedTableSeq+++']]';embeddedTables.set(marker,{...t,rows:rows.map(r=>(Array.isArray(r)?r:[r]).map(x=>String(x??'')))});bodyLines.push(marker);}
            } else tables.push({...t,answerArea:true});
            return;
        }
        const text=String(block.text||''),cleanText=hvExamStripStyle(text);
        if((hvExamIsExplicitAnswerHeading(cleanText)||/^HẾT$/i.test(cleanText.trim()))&&!hasLaterQuestionOrSection(index))inAnswer=true;
        // A compact answer-key stream may delimit the tail only if no later question/part exists.
        // An answer value attached to a live question is retained as part of that question.
        else if(!inAnswer&&lastQuestionSeen&&!hasLaterQuestionOrSection(index)&&hvExamLooksLikeAnswerKeyLine(cleanText,blocks[index-1]?.text||''))inAnswer=true;
        if(inAnswer)answerTail.push(text);else{bodyLines.push(text);if(hvExamQuestionStartMatch(cleanText))lastQuestionSeen=true;}
    });
    // If there was no explicit tail marker, preserve tables identified structurally as answer keys.
    const inputTables=Array.isArray(options.tables)?options.tables:[];
    const answerTableCandidates=[...inputTables.filter(t=>{if(!t)return false;const rows=t.gridRows||t.rows||[];const cells=Array.isArray(rows)?rows.flatMap(r=>Array.isArray(r)?r:[r]):[];const explicit=cells.some(x=>/^(?:ĐÁP\s*ÁN|BẢNG\s+ĐÁP\s*ÁN|ANSWER\s+KEY)(?:\s|[:：-]|$)/i.test(hvExamStripStyle(String(x??'')).trim()));return explicit||(!hvExamTableHasAcademicSignals(rows)&&(t.answerArea===true||t.looksLikeAnswer===true));}),...tables];
    // The caller passes both DOCX extraction tables and AST-discovered tables; merge the same
    // underlying w:tbl by source/id/position so records and UI diagnostics count it once.
    const answerTableMap=new Map();
    answerTableCandidates.forEach((t,index)=>{
        const stable=t.id!=null||t.position!=null;
        const key=stable?[t.source||'',t.id??'',t.position??'',t.page??'',t.sourceFile||'',t.rows?.length??''].join('|'):'unkeyed-table-'+index;
        if(!answerTableMap.has(key))answerTableMap.set(key,t);
    });
    const answerTablePool=[...answerTableMap.values()];
    const answerMap=hvExamParseAnswerKey(answerTail.join('\n'),answerTablePool);
    const rawAfterDapAn=Array.isArray(options.tablesAfterDapAn)?options.tablesAfterDapAn:(Array.isArray(ast.tablesAfterDapAn)?ast.tablesAfterDapAn:inputTables.filter(t=>t&&t.afterDapAn===true));
    const tablesAfterDapAn=(rawAfterDapAn||[]).filter(t=>{const rows=t?.gridRows||t?.rows||[];const cells=Array.isArray(rows)?rows.flatMap(r=>Array.isArray(r)?r:[r]):[];const explicit=cells.some(x=>/^(?:ĐÁP\s*ÁN|BẢNG\s+ĐÁP\s*ÁN|ANSWER\s+KEY)(?:\s|[:：-]|$)/i.test(hvExamStripStyle(String(x??'')).trim()));return !!t&&(explicit||(!hvExamTableHasAcademicSignals(rows)&&(t.afterDapAn===true||t.answerArea===true||hvExamTableLooksLikeAnswer(rows))));});
    const finalTablesAfterDapAn=tablesAfterDapAn.length?tablesAfterDapAn:answerTablePool.filter(t=>t&&t.answerArea===true&&!hvExamTableHasAcademicSignals(t.gridRows||t.rows||[]));
    const sections=[];let sectionIndex=0,sectionTitle='Phần chung',current=null,group=null,sourceOrder=0;
    const close=()=>{if(current){current.source=current.source||{kind:'question-lines',raw:(current.raw||[]).join('\n')};sections[sections.length-1]?.questions.push(current);current=null;}};
    const ensureSection=()=>{if(!sections.length)sections.push({section_index:sectionIndex,title:sectionTitle,groups:[],questions:[]});};ensureSection();
    const setGroupLine=line=>{
        if(current)close();
        if(!group)group={id:'group-'+sectionIndex+'-'+(sourceOrder+1),context:'',range:null,questions:[]};
        const range=line.match(/(?:Từ\s+)?(?:Câu|Question)\s*(\d+)\s*(?:đến|tới|và|,|–|—|-)+\s*(?:(?:Câu|Question)\s*)?(\d+)/i);if(range)group.range={from:Number(range[1]),to:Number(range[2])};
        group.context=[group.context,line].filter(Boolean).join('\n');
    };
    const flushGroup=()=>{if(group){const target=sections[sections.length-1];target.groups.push(group);group=null;}};
    const pendingTables=[];
    bodyLines.forEach((raw,index)=>{
        const line=String(raw||'').trim();if(!line)return;
        if(embeddedTables.has(line)){const table=embeddedTables.get(line);if(current){current.tables=current.tables||[];current.tables.push(table);}else if(group){group.tables=group.tables||[];group.tables.push(table);}else pendingTables.push(table);return;}
        const clean=hvExamStripStyle(line);
        const sec=clean.match(/^(?:PHẦN|PART)\s+([IVXLCDM]+|\d+)\s*[:.)-]?\s*(.*)$/i);
        if(sec){close();flushGroup();sectionIndex++;sectionTitle=('PHẦN '+sec[1]+' '+(sec[2]||'')).trim();sections.push({section_index:sectionIndex,title:sectionTitle,groups:[],questions:[]});return;}
        const leadingImages=(clean.match(/^(?:\[img:\$[^$]+\$\]\s*)+/)||[''])[0];
        const lineWithoutImages=clean.slice(leadingImages.length).trim();
        if(/^(?:Từ\s+Câu\s+\d+\s+đến\s+Câu\s+\d+|Câu hỏi chùm|Nhóm câu hỏi|Đọc đoạn(?:\s+văn)?(?:\s+sau)?|Đọc hiểu|Read(?:ing)?\s+(?:the\s+)?(?:passage|text)|Use the following|Based on the following|For questions?\s+\d+|Sử dụng thông tin(?:\s+sau)?|Dựa vào(?:\s+(?:thông tin|đoạn|hình|bảng|dữ liệu))?(?:\s+sau)?|Cho thông tin(?:\s+sau)?)/i.test(lineWithoutImages)){setGroupLine((leadingImages+' '+lineWithoutImages).trim());return;}
        const qmatch=hvExamQuestionStartMatch(String(line).replace(/⟦HVSTYLE:[^⟧]*⟧/g,''));
        if(qmatch){close();const n=Number(qmatch[1]),tail=String(qmatch[2]||'').trim();current={id:'q-'+sectionIndex+'-'+n+'-'+sourceOrder,section_index:sectionIndex,section_title:sectionTitle,questionIndex:n,tables:[...pendingTables,...(group?.tables||[])],
            sourceIndex:n,sourceOrder:sourceOrder++,source_key:sectionIndex+':'+n,type:'',text:'',raw:[line],_bodyLines:tail?[tail]:[],subitems:[],options:[],correct_answers:[],explanation:'',warnings:[],conflicts:[],confidence_score:.55,group_context:group&&(!group.range||(n>=group.range.from&&n<=group.range.to))?group.context:''};
            if(group&&current.group_context){current.shared_context=current.group_context;group.shared_context=group.context;group.questions.push(current.id);}pendingTables.length=0;return;}
        if(current){
            current.raw.push(line);
            if(/^(?:Lời giải|Hướng dẫn(?:\s+giải)?|Giải thích(?:\s+chi tiết)?)[.:]?/i.test(clean)){
                current._explanationMode=true;const d=clean.replace(/^(?:Lời giải|Hướng dẫn(?:\s+giải)?|Giải thích(?:\s+chi tiết)?)[.:]?\s*/i,'');if(d)current.explanation=[current.explanation,d].filter(Boolean).join(' ');
            }else if(current._explanationMode)current.explanation+=[current.explanation,clean].filter(Boolean).join(' ');
            else current._bodyLines=(current._bodyLines||[]).concat(line);
        }else if(group){group.context+='\n'+line;}
    });
    close();flushGroup();
    if(sections.length>1 && sections[0].section_index===0 && !sections[0].questions.length && !sections[0].groups.length) sections.shift();
    const questions=sections.flatMap(s=>s.questions);
    sections.forEach(section=>section.groups.forEach(g=>{g.question_ids=(g.questions||[]).slice();g.questions=questions.filter(q=>g.question_ids.includes(q.id));}));
    questions.forEach(q=>{
        const mcq=[],tf=[],stem=[];let explanationMode=false;const tfContext=hvExamAllowsTrueFalse(q,finalTablesAfterDapAn);
        (q._bodyLines||[]).forEach(raw=>{
            const inlineAnswer=hvExamParseInlineAnswerLine(raw);
            if(inlineAnswer){
                if(inlineAnswer.kind==='mcq')q.inlineCorrectAnswers=inlineAnswer.raw.toUpperCase().split(/[,;/]/).map(x=>x.trim()).filter(Boolean);
                else if(inlineAnswer.kind==='tf')q.inlineTFAnswer=inlineAnswer.compact.toUpperCase().replace(/D/g,'Đ').replace(/F/g,'S');
                else q.inlineAnswerValue=inlineAnswer.token;
                return;
            }
            const fragments=hvExamSplitInlineOptions(raw,tfContext);
            fragments.forEach(fragment=>{
                const leadingUnderline=/^(?:⟦HVSTYLE:[^⟧]*⟧\s*)*⟦HVU⟧/.test(String(fragment));
                let labelLine=hvExamNormalizeSplitLabelLine(fragment);const explicit=/^\s*(?:\*|\[\s*[xX]\s*\]|[✓✔])/i.test(labelLine);labelLine=labelLine.replace(/^\s*(?:\*\s*|\[\s*[xX]\s*\]\s*|[✓✔]\s*)/i,'');
                const upper=labelLine.match(/^\s*([A-H])[.)]\s*(.*)$/);if(upper){mcq.push({label:upper[1].toUpperCase(),content:hvExamCleanRichText((leadingUnderline?'⟦HVU⟧':'')+upper[2]),raw:fragment,explicit,styles:hvExamStyles(fragment)});return;}
                const lower=labelLine.match(/^\s*([a-h])[).]\s*(.*)$/);if(lower&&tfContext){const truth=hvExamTakeTruthMarker(lower[2]);tf.push({label:lower[1].toLowerCase(),content:hvExamCleanRichText((leadingUnderline?'⟦HVU⟧':'')+truth.content),raw:fragment,styles:hvExamStyles(fragment),is_correct:truth.is_correct});return;}
                stem.push(hvExamCleanRichText(fragment));
            });
        });
        q.text=hvExamCleanRichText([q.text,...stem].filter(Boolean).join(' ').trim());
        if(mcq.length){
            mcq.sort((a,b)=>a.label.localeCompare(b.label));
            q.type=mcq.length>0?'SINGLE_CHOICE':'ESSAY';q.options=mcq;q.legacyType='mcq';
            const labels=mcq.map(o=>o.label),expected=labels.map((_,i)=>String.fromCharCode(65+i));
            if(mcq.length<2||mcq.length>8||new Set(labels).size!==labels.length||labels.join(',')!==expected.join(','))q.warnings.push('OPTION_COUNT_MISMATCH');
        }else if(tf.length){
            q.type='TRUE_FALSE';q.legacyType='tf';q.subitems=tf.map((x,i)=>({...x,styles:x.styles||[],index:i,is_correct:typeof x.is_correct==='boolean'?x.is_correct:null,correct_answers:typeof x.is_correct==='boolean'?[x.is_correct?'Đúng':'Sai']:[]}));
            const expected=Array.from({length:q.subitems.length},(_,i)=>String.fromCharCode(97+i));if(q.subitems.length<2||q.subitems.length>8||q.subitems.some((x,i)=>String(x.label||'').toLowerCase()!==expected[i]))q.warnings.push('TF_SUBITEM_COUNT_MISMATCH');
        }else if(q.inlineAnswerValue!==undefined||/trả\s*lời\s*ngắn|short\s*answer|short\s*response|đáp\s*số|điền\s*kết\s*quả/i.test(String(q.section_title||''))){
            q.type='SHORT_ANSWER';q.legacyType='fill';q.correct_answer=q.inlineAnswerValue||'';
            if(q.inlineAnswerValue!==undefined){q.answer=q.inlineAnswerValue;q.answer_source='inline-answer';q.answer_status='RESOLVED';q.confidence_score=.95;}
        }else{q.type='ESSAY';q.legacyType='essay';q.correct_answer='';if((q._bodyLines||[]).length)q.warnings.push('PARSER_STRUCTURE_UNCERTAIN_REVIEW_REQUIRED');}
        delete q._bodyLines;delete q._explanationMode;
    });
    // The two fixed answer tables are parsed as a dedicated stage, not inferred
    // from the question-text tail. Their records are scoped to the matching AST question.
    const fixedAnswerTables=hvExamMapAnswerTableRecords(ast.parsedAnswerTables||parseAnswerTables(finalTablesAfterDapAn),questions);
    if(fixedAnswerTables.records.length){
        const replaced=new Set(fixedAnswerTables.records.map(r=>[r.type,Number(r.number)].join('|')));
        answerMap.records=(answerMap.records||[]).filter(r=>!replaced.has([r.type,Number(r.number)].join('|'))).concat(fixedAnswerTables.records);
        answerMap.mcq=answerMap.records.filter(r=>r.type==='mcq');answerMap.tf=answerMap.records.filter(r=>r.type==='tf');answerMap.short=answerMap.records.filter(r=>r.type==='short');
    }
    const keyResult=hvExamResolveVotes(questions,answerMap,options);
    const flatSections=sections.map(s=>({...s,questionIds:s.questions.map(q=>q.id)}));
    const valid=questions.filter(q=>q.text||q.options.length||q.subitems.length);
    const conflicts=valid.flatMap(q=>(q.conflicts||[]).map(c=>({...c,questionId:q.id,section_index:q.section_index,questionIndex:q.questionIndex})));
    const audit=hvExamInvariantAudit(valid,answerMap,options);
    const warnings=[...(options.warnings||[]),...(audit.warnings||[])];
    return {schema_version:'physics-hub-exam-ast/1.0',exam_title:options.title||'',ast,sections:flatSections,groups:sections.flatMap(s=>s.groups),questions:valid,
        answerMap,answer_key_records:answerMap.records||[],available_exam_codes:answerMap.available_exam_codes||[],selected_exam_code:options.examCode||null,
        conflicts,warnings:[...new Set(warnings)],confidence_score:valid.length?valid.reduce((a,q)=>a+(Number(q.confidence_score)||0),0)/valid.length:0,
        confidence:valid.length?valid.reduce((a,q)=>a+(Number(q.confidence_score)||0),0)/valid.length:0,audit,
        timings:{parse_ms:0},tables:options.tables||[],tablesAfterDapAn:finalTablesAfterDapAn,
        tableDiagnostics:{answerTableCount:finalTablesAfterDapAn.length,answerRows:finalTablesAfterDapAn.reduce((n,t)=>n+(t.rows?.length||0),0),answerCells:finalTablesAfterDapAn.reduce((n,t)=>n+(t.rows||[]).reduce((m,r)=>m+(Array.isArray(r)?r.length:1),0),0),answerRecords:answerMap.records.length,fixedGrid:fixedAnswerTables},
        images:options.images||[],sourceTail:answerTail.join('\n'),exporters:['exam-runner','google-forms-quiz','variant-mixer']};
}
function hvExamResolveVotes(questions, answerMap, options) {
    const allRecords=answerMap.records||[],codes=answerMap.available_exam_codes||[],selectedCode=options.examCode||null;
    const records=allRecords.filter(r=>!r.code||(selectedCode&&r.code===selectedCode));
    const unresolved=[];
    if(codes.length>1&&!selectedCode){questions.forEach(q=>q.warnings.push('EXAM_CODE_SELECTION_REQUIRED'));return {unresolved:records.length,requires_exam_code:true};}
    questions.forEach(q=>{
        if(q.type==='SINGLE_CHOICE'||q.type==='MULTIPLE_CHOICE'){
            const found=hvExamFindKeyRecords(q,records,'mcq',questions);
            if(found.ambiguous)q.warnings.push('AMBIGUOUS_ANSWER_KEY');
            const vote=hvExamVoteMCQ(q,found.records);
            q.answer_votes=vote.votes;q.answer_vote_scores=vote.scores;q.conflicts=vote.conflicts;
            if(vote.conflicts.length){q.answer_status='CONFLICT_DETECTED';q.confidence_score=.4;}
            else{q.correct_answers=vote.correct_answers;if(q.correct_answers.length>1)q.type='MULTIPLE_CHOICE';else if(q.correct_answers.length===1)q.type='SINGLE_CHOICE';q.options.forEach(o=>o.is_correct=q.correct_answers.includes(o.label));q.answer_status=q.correct_answers.length?'RESOLVED':'UNRESOLVED';q.confidence_score=vote.confidence;}
            if(!q.correct_answers.length&&!vote.conflicts.length)q.warnings.push('MISSING_ANSWER_KEY');
        }else if(q.type==='TRUE_FALSE'){
            const inlineTF=q.inlineTFAnswer?hvExamToTF(q.inlineTFAnswer):null;
            const found=hvExamFindKeyRecords(q,records,'tf',questions);if(found.ambiguous)q.warnings.push('AMBIGUOUS_ANSWER_KEY');
            const tf=inlineTF||(found.records.length?hvExamToTF(found.records[0].token):null);
            if(tf){q.subitems.forEach(s=>{s.is_correct=tf[s.label]??null;s.correct_answers=s.is_correct===null?[]:[s.is_correct?'Đúng':'Sai'];});q.answer_source=inlineTF?'inline-answer':found.records[0].origin;}
            else {const marked=q.subitems.filter(st=>hvExamTFStyleMarked(st.styles)).length;if(marked>0&&marked<q.subitems.length){q.subitems.forEach(st=>{st.is_correct=hvExamTFStyleMarked(st.styles);st.correct_answers=[st.is_correct?'Đúng':'Sai'];});q.answer_source='style-tf';q.answer_status='RESOLVED';q.confidence_score=.90;}}
            const missing=q.subitems.some(s=>s.is_correct===null);if(q.answer_source==='style-tf'){q.answer_status='RESOLVED';q.confidence_score=.90;}else{if(missing)q.warnings.push('MISSING_ANSWER_KEY');q.answer_status=missing?'UNRESOLVED':'RESOLVED';q.confidence_score=missing?.45:(inlineTF?.95:.92);}
        }else if(q.type==='ESSAY'||q.type==='SHORT_ANSWER'){
            const found=hvExamFindKeyRecords(q,records,'short',questions);if(found.ambiguous)q.warnings.push('AMBIGUOUS_ANSWER_KEY');
            if(q.inlineAnswerValue!==undefined){
                if(found.records.length&&String(found.records[0].token).replace(/(\d),(\d)/g,'$1.$2')!==q.inlineAnswerValue){q.conflicts.push({code:'CONFLICT_DETECTED',kind:'inline-vs-answer-key',inline:q.inlineAnswerValue,key:found.records[0].token});q.answer_status='CONFLICT_DETECTED';q.confidence_score=.5;}
                else{q.type='SHORT_ANSWER';q.legacyType='fill';q.correct_answer=q.inlineAnswerValue;q.answer=q.correct_answer;q.answer_source='inline-answer';q.answer_status='RESOLVED';q.confidence_score=.95;}
            }else if(found.records.length){
                if(q.type==='ESSAY'){q.type='SHORT_ANSWER';q.legacyType='fill';}
                q.correct_answer=String(found.records[0].token).replace(/(\d),(\d)/g,'$1.$2');q.answer=q.correct_answer;q.answer_source=found.records[0].origin;q.answer_status='RESOLVED';q.confidence_score=.92;
            }else if(q.type==='SHORT_ANSWER'){
                q.warnings.push('MISSING_ANSWER_KEY');q.answer_status='UNRESOLVED';q.confidence_score=.45;
            }else q.confidence_score=.58;
        }
        q.confidence=q.confidence_score;q.warnings=[...new Set(q.warnings||[])];
    });
    return {requires_exam_code:false,unresolved:questions.filter(q=>q.warnings.includes('MISSING_ANSWER_KEY')).length};
}
function hvExamInvariantAudit(questions,answerMap,options) {
    options=options||{};answerMap=answerMap||{};
    const warnings=[],report={question_count:questions.length,sections:{},answer_counts:{},healed:[],conflicts:[]};
    questions.forEach(q=>{
        const key=String(q.section_index);report.sections[key]=(report.sections[key]||0)+1;
        if(q.type==='SINGLE_CHOICE'||q.type==='MULTIPLE_CHOICE'){
            const labels=(q.options||[]).map(x=>x.label),valid=labels.length>=2&&labels.length<=8&&new Set(labels).size===labels.length&&labels.every((x,i)=>x===String.fromCharCode(65+i));
            if(!valid){const fixed=hvExamResplitBrokenMCQ(q);if(fixed){q.options=fixed;q.warnings=(q.warnings||[]).filter(x=>x!=='OPTION_COUNT_MISMATCH');q.warnings.push('SURGICAL_RESPLIT_APPLIED');report.healed.push(q.id);}else{q.warnings=q.warnings||[];q.warnings.push('OPTION_COUNT_MISMATCH');warnings.push('OPTION_COUNT_MISMATCH');if(typeof options.onSurgicalHeal==='function'){try{options.onSurgicalHeal({kind:'mcq-options',question:q,reason:'OPTION_COUNT_MISMATCH'});}catch(_){}}}}
        }
        if(q.type==='TRUE_FALSE'){const items=Array.isArray(q.subitems)?q.subitems:[],expected=Array.from({length:items.length},(_,i)=>String.fromCharCode(97+i));if(items.length<2||items.length>8||items.some((x,i)=>String(x.label||'').toLowerCase()!==expected[i])){q.warnings=q.warnings||[];q.warnings.push('TF_SUBITEM_COUNT_MISMATCH');warnings.push('TF_SUBITEM_COUNT_MISMATCH');}}
        if(q.conflicts?.length){report.conflicts.push(q.id);q.warnings=q.warnings||[];q.warnings.push('CONFLICT_DETECTED');warnings.push('CONFLICT_DETECTED');}
    });
    const isShortSection=q=>/trả\s*lời\s*ngắn|short\s*answer/i.test(String(q.section_title||''));
    const typeCounts={
        mcq:questions.filter(q=>['SINGLE_CHOICE','MULTIPLE_CHOICE'].includes(q.type)).length,
        tf:questions.filter(q=>q.type==='TRUE_FALSE').length,
        short:questions.filter(q=>q.type==='SHORT_ANSWER'||(q.type==='ESSAY'&&isShortSection(q))).length
    };
    const allRecords=Array.isArray(answerMap.records)?answerMap.records:[...(answerMap.mcq||[]),...(answerMap.tf||[]),...(answerMap.short||[])];
    const availableCodes=answerMap.available_exam_codes||[];
    const selectionRequired=availableCodes.length>1&&!options.examCode;
    const selectedRecords=allRecords.filter(r=>!r.code||(options.examCode&&r.code===options.examCode));
    const recordsByKind={mcq:selectedRecords.filter(r=>r.type==='mcq'),tf:selectedRecords.filter(r=>r.type==='tf'),short:selectedRecords.filter(r=>r.type==='short')};
    report.answer_counts={mcq:recordsByKind.mcq.length,tf:recordsByKind.tf.length,short:recordsByKind.short.length};
    if(selectionRequired)warnings.push('EXAM_CODE_SELECTION_REQUIRED');
    const compare=(kind,questionType)=>{
        const expected=typeCounts[kind],records=recordsByKind[kind],actual=records.length;
        const matches=q=>kind==='mcq'?['SINGLE_CHOICE','MULTIPLE_CHOICE'].includes(q.type):kind==='short'?(q.type==='SHORT_ANSWER'||(q.type==='ESSAY'&&isShortSection(q))):q.type===questionType;
        const targets=questions.filter(matches);
        if(!selectionRequired&&expected!==actual&&targets.some(q=>q.answer_status!=='RESOLVED')){warnings.push('ANSWER_COUNT_MISMATCH');targets.filter(q=>q.answer_status!=='RESOLVED').forEach(q=>{q.warnings=q.warnings||[];if(!q.warnings.includes('ANSWER_COUNT_MISMATCH'))q.warnings.push('ANSWER_COUNT_MISMATCH');});}
        if(!selectionRequired){
            const sectionIds=[...new Set(questions.map(q=>q.section_index))];
            sectionIds.forEach(section=>{
                const scoped=records.filter(r=>r.sectionIndex===section),localTargets=targets.filter(q=>q.section_index===section);
                if(scoped.length&&scoped.length!==localTargets.length&&localTargets.some(q=>q.answer_status!=='RESOLVED')){warnings.push('ANSWER_COUNT_MISMATCH');localTargets.filter(q=>q.answer_status!=='RESOLVED').forEach(q=>{q.warnings=q.warnings||[];if(!q.warnings.includes('ANSWER_COUNT_MISMATCH'))q.warnings.push('ANSWER_COUNT_MISMATCH');});}
            });
        }
    };
    compare('mcq','SINGLE_CHOICE');compare('tf','TRUE_FALSE');compare('short','SHORT_ANSWER');
    questions.forEach(q=>{q.warnings=[...new Set(q.warnings||[])];});
    report.warnings=[...new Set(warnings)];return report;
}
function hvExamExportGoogleFormsQuiz(parsed) {
    const items=[];(parsed?.questions||[]).forEach(q=>{
        if(q.type==='SINGLE_CHOICE'||q.type==='MULTIPLE_CHOICE')items.push({title:q.text,questionItem:{question:{required:true,choiceQuestion:{type:q.correct_answers?.length>1?'CHECKBOX':'RADIO',options:q.options.map(o=>({value:hvExamStripStyle(o.content)}))},grading:{pointValue:1,correctAnswers:{answers:(q.correct_answers||[]).map(label=>({value:hvExamStripStyle(q.options.find(o=>o.label===label)?.content||'')}))}}}}});
        else if(q.type==='TRUE_FALSE')q.subitems.forEach(s=>items.push({title:q.text+' · '+s.label+') '+s.content,questionItem:{question:{required:true,choiceQuestion:{type:'RADIO',options:[{value:'Đúng'},{value:'Sai'}]},grading:{pointValue:1,correctAnswers:{answers:[{value:s.is_correct?'Đúng':'Sai'}]}}}}}));
        else items.push({title:q.text,questionItem:{question:{required:true,textQuestion:{paragraph:q.type==='ESSAY'}}}});
    });
    return {info:{title:parsed?.exam_title||'Physics Hub Quiz'},settings:{quizSettings:{isQuiz:true}},items};
}
function hvExamMixVariants(parsed,count) {
    const total=Math.max(1,Math.min(20,Number(count)||2)),variants=[];
    for(let v=0;v<total;v++){
        const questions=(parsed?.questions||[]).map(q=>{
            const copy=JSON.parse(JSON.stringify(q));if(copy.type==='SINGLE_CHOICE'||copy.type==='MULTIPLE_CHOICE'){
                const correct=new Set(copy.correct_answers||[]),shuffled=(copy.options||[]).map(o=>({...o,__sourceLabel:o.label}));
                for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}
                copy.correct_answers=[];copy.options=shuffled.map((o,i)=>{const label=String.fromCharCode(65+i);if(correct.has(o.__sourceLabel))copy.correct_answers.push(label);const clean={...o,label};delete clean.__sourceLabel;return clean;});
                copy.options.forEach(o=>o.is_correct=copy.correct_answers.includes(o.label));
                if(copy.correct_answers.length>1)copy.type='MULTIPLE_CHOICE';
            }return copy;
        });variants.push({code:String(101+v),questions});
    }return variants;
}
function hvExamExportRunner(parsed) { return {schema_version:parsed?.schema_version||'physics-hub-exam-ast/1.0',title:parsed?.exam_title||'',sections:parsed?.sections||[],questions:parsed?.questions||[],warnings:parsed?.warnings||[],conflicts:parsed?.conflicts||[]}; }
window.HVExamExportGoogleFormsQuiz=hvExamExportGoogleFormsQuiz;
window.HVExamMixVariants=hvExamMixVariants;
window.HVExamExportRunner=hvExamExportRunner;
window.HVExamBuildAST=hvExamBuildTextAST;
window.parseAnswerTables=parseAnswerTables;
window.hvExamMapAnswerTableRecords=hvExamMapAnswerTableRecords;
window.hvExamNormalizeLatex=hvExamNormalizeLatex;
window.hvExamQuestionStartMatch=hvExamQuestionStartMatch;
window.hvExamTakeTruthMarker=hvExamTakeTruthMarker;

function hvExamDeterministicParse(source, options) {
    options=options||{};const t0=(typeof performance!=='undefined'&&performance.now)?performance.now():Date.now();
    const ast=options.ast?.blocks?options.ast:hvExamBuildTextAST(source,options);
    const parsed=hvExamBuildHierarchicalAST(ast,{...options,tables:options.tables||ast.tables||[]});
    parsed.sourceTail=parsed.sourceTail||'';parsed.answer_tail=parsed.sourceTail;
    parsed.blocks=ast.blocks?.length||0;parsed.tables=options.tables||ast.tables||[];parsed.images=options.images||ast.images||[];
    parsed.fallback=[];parsed.confidence=parsed.confidence_score;parsed.answerMap=parsed.answerMap||{records:[],mcq:[],tf:[],short:[],available_exam_codes:[]};
    parsed.answerMap.mcq=parsed.answerMap.mcq||parsed.answerMap.records.filter(x=>x.type==='mcq');
    parsed.answerMap.tf=parsed.answerMap.tf||parsed.answerMap.records.filter(x=>x.type==='tf');
    parsed.answerMap.short=parsed.answerMap.short||parsed.answerMap.records.filter(x=>x.type==='short');
    parsed.timings.parse_ms=Math.round(((typeof performance!=='undefined'&&performance.now)?performance.now():Date.now())-t0);
    if(parsed.timings.parse_ms>300)parsed.warnings.push('SLOW_PARSE_OVER_300MS');
    parsed.warnings=[...new Set(parsed.warnings)];
    return parsed;
}

const HV_EXAM_SHORT_KEY_PREFIX='[[HV_EXAM_SHORT_KEYS_V1]]';
function hvExamPackShortAnswerKeys(answerKey, questions){
    const text=String(answerKey==null?'':answerKey),list=(questions||[]).filter(q=>q&&String(q.text||'').trim());
    if(!list.length)return text;
    return HV_EXAM_SHORT_KEY_PREFIX+JSON.stringify({version:1,text,answers:list.map(q=>String(q.correctAnswer||q.answer||'').trim())});
}
function hvExamUnpackShortAnswerKeys(value){
    const raw=String(value==null?'':value);if(!raw.startsWith(HV_EXAM_SHORT_KEY_PREFIX))return {text:raw,answers:[],packed:false};
    try{const payload=JSON.parse(raw.slice(HV_EXAM_SHORT_KEY_PREFIX.length));if(payload&&payload.version===1&&Array.isArray(payload.answers))return {text:String(payload.text||''),answers:payload.answers.map(x=>String(x==null?'':x)),packed:true};}catch(_){}
    return {text:raw,answers:[],packed:false,invalid:true};
}
function hvExamHydrateShortAnswerKeys(assignment){
    if(!assignment||!Array.isArray(assignment.shortAnswers))return [];
    return assignment.shortAnswers.map((q,i)=>Object.assign({},q,{correctAnswer:String(q&&(q.correctAnswer||q.answer)||'').trim()||hvExamExpectedShortAnswer(assignment,i)}));
}
function hvExamExpectedShortAnswer(assignment,index){
    const q=assignment&&assignment.shortAnswers&&assignment.shortAnswers[index],direct=String(q&&(q.correctAnswer||q.answer)||'').trim();if(direct)return direct;
    const unpacked=hvExamUnpackShortAnswerKeys(assignment&&assignment.answerKey);return String(unpacked.answers[index]||'').trim();
}
function hvExamInlineMathTypeMarkers(value, images){
    const map=new Map((Array.isArray(images)?images:[]).filter(x=>x&&x.id&&x.mathLatex).map(x=>[String(x.id),String(x.mathLatex)]));
    return String(value==null?'':value).replace(/\[img:\$([^$]+)\$\]/gi,(all,id)=>map.has(String(id))?'$'+map.get(String(id))+'$':all);
}

/* Runtime adapters: AST -> exam builder / split-screen import workspace. */
var hvOpenExamImportWorkspace_62510 = hvOpenExamImportWorkspace;
var hvExtractAssignmentText_62510 = hvExtractAssignmentText;
var openAddAssignmentModal_62510 = openAddAssignmentModal;

hvExtractAssignmentText = async function(file) {
    const result = await hvExtractAssignmentText_62510(file);
    if (!result.ast || !Array.isArray(result.ast.blocks)) {
        result.ast = hvExamBuildTextAST(result.text, { tables: result.tables || [], format: 'text' });
        result.ast.images = result.images || [];
    }
    return result;
};

openAddAssignmentModal = function() {
    hvAssignmentSourceAST = { type:'exam-document', format:'mixed', blocks:[], metadata:{} };
    return openAddAssignmentModal_62510();
};

handleAssignmentSourceSelect = async function(e) {
    const files = Array.from(e.target.files || []); e.target.value = '';
    if (!files.length) return;
    hvAssignmentSourceRaw=''; hvAssignmentSourceTables=[]; hvAssignmentSourceImages=[]; hvAssignmentInlineImages=[]; hvAssignmentSourceWarnings=[];
    hvAssignmentSourceAST={type:'exam-document',format:'mixed',blocks:[],metadata:{files:[]}};
    const status=document.getElementById('assignmentSourceFileList'),progress=document.getElementById('assignmentParserStatus');
    if(files.length>8){showToast('Mỗi lần chọn tối đa 8 tệp nguồn.','error');return;}
    const title=document.getElementById('assignmentTitle');if(title&&!title.value.trim())title.value=String(files[0].name||'Đề từ tài liệu').replace(/\.[^.]+$/,'').slice(0,160);
    let extracted=0,failed=[],names=[];
    if(progress)progress.textContent='Parser 6.2.5.56 · đang dựng Document AST và phân tích cấu trúc…';
    for(let fileIndex=0;fileIndex<files.length;fileIndex++){
        const f=files[fileIndex];
        try{
            if(f.size>50*1024*1024)throw new Error('Tệp vượt quá 50 MB.');
            const result=await hvExtractAssignmentText(f),imageIdMap=new Map();
            (result.images||[]).forEach((im,index)=>{const old=String(im.id||('image_'+index)),next='src'+(fileIndex+1)+'_'+old;imageIdMap.set(old,next);im.id=next;});
            const remapRefs=value=>String(value??'').replace(/\[img:\$([^$]+)\$\]/gi,(_,id)=>'[img:$'+(imageIdMap.get(String(id))||id)+'$]');
            result.text=remapRefs(result.text);
            (result.tables||[]).forEach(t=>{if(Array.isArray(t.rows))t.rows=t.rows.map(row=>(Array.isArray(row)?row:[row]).map(remapRefs));});
            const blocks=(result.ast?.blocks||hvExamBuildTextAST(result.text,{tables:result.tables||[],format:'text'}).blocks).map((b,i)=>{
                const copy=JSON.parse(JSON.stringify(b));copy.order=hvAssignmentSourceAST.blocks.length+i;copy.sourceFile=f.name;
                if(copy.text)copy.text=remapRefs(copy.text);
                if(copy.table?.rows)copy.table.rows=copy.table.rows.map(row=>row.map(remapRefs));
                if(copy.rows)copy.rows=copy.rows.map(row=>row.map(remapRefs));
                return copy;
            });
            if(fileIndex&&hvAssignmentSourceAST.blocks.length)hvAssignmentSourceAST.blocks.push(hvExamAstNode('paragraph',{id:'file-separator-'+fileIndex,order:hvAssignmentSourceAST.blocks.length,text:'',source:{kind:'file-separator'}}));
            hvAssignmentSourceAST.blocks.push(...blocks);hvAssignmentSourceAST.metadata.files.push(f.name);
            hvAssignmentSourceRaw+=(hvAssignmentSourceRaw?'\n\n':'')+'--- NGUỒN: '+f.name+' ---\n'+result.text;
            (result.tables||[]).forEach(t=>hvAssignmentSourceTables.push({...t,sourceFile:f.name}));
            (result.images||[]).forEach(im=>hvAssignmentSourceImages.push(im));
            hvAssignmentSourceWarnings.push(...(result.warnings||[]));extracted++;names.push(f.name);
        }catch(err){failed.push(f.name+': '+(err?.message||String(err)));}
    }
    if(status)status.textContent=(names.length?'Đã dựng AST từ: '+names.join(', ')+'. ':'')+(failed.length?'Lỗi: '+failed.join(' · '):'Đang phân tầng Exam → Section → QuestionGroup → Question.');
    if(extracted){
        if(progress)progress.textContent='Đã dựng '+hvAssignmentSourceAST.blocks.length+' block AST. Đang đối chiếu đáp án đa tín hiệu và kiểm toán invariant…';
        const ok=hvAnalyzeAssignmentSource({auto:true,openWorkspace:true,ast:hvAssignmentSourceAST,tables:hvAssignmentSourceTables,images:hvAssignmentSourceImages,warnings:hvAssignmentSourceWarnings});
        if(!ok&&progress)progress.textContent='Đã trích xuất được cấu trúc AST nhưng chưa đủ dữ kiện để dựng câu hỏi. Nội dung gốc vẫn được giữ để biên tập thủ công; parser không cần API key.';
    }
    if(failed.length)showToast('Một số tệp chưa đọc được: '+failed.map(x=>x.split(':')[0]).join(', '),'error');
    if(!extracted&&progress)progress.textContent='Không đọc được tệp. Kiểm tra định dạng, tệp có mật khẩu hoặc engine OCR cục bộ.';
};

hvAnalyzeAssignmentSource = function(options) {
    options=options||{};
    const visibleSource=String(document.getElementById('assignmentDescription')?.value||'').trim();
    const source=String(hvAssignmentSourceRaw||visibleSource||'').trim();
    if(!source){showToast('Hãy chọn tệp đề hoặc nhập nội dung văn bản trước khi phân tích.','error');return false;}
    const button=document.getElementById('analyzeAssignmentBtn'),progress=document.getElementById('assignmentParserStatus');
    if(button){button.disabled=true;button.dataset.oldText=button.textContent;button.textContent='Đang dựng AST và đối chiếu…';}
    let parsed=null,stage='parse',parseError=null,applyError=null,workspaceError=null;
    const makeFallback=(err)=>{
        const detail=String(err?.message||err||'Lỗi không xác định'),fallbackText=source.trim();
        const fallbackQuestion={id:'fallback-parser-error-'+Date.now(),parserCardKey:'fallback-parser-error-'+Date.now(),_parserSeq:0,parserSeq:0,type:'ESSAY',legacyType:'essay',section_index:1,section_title:'Nội dung cần rà soát',questionIndex:1,sourceOrder:0,text:fallbackText,options:[],subitems:[],correct_answer:'',shared_context:'',warnings:['PARSER_UNRESOLVED_REVIEW_REQUIRED','PARSER_STAGE_ERROR'],confidence_score:.1,confidence:.1,answer_status:'UNRESOLVED'};
        return {schema_version:'physics-hub-exam-ast/1.0',exam_title:'Nội dung cần rà soát',questions:[fallbackQuestion],sections:[{section_index:1,title:'Nội dung cần rà soát thủ công',questions:[fallbackQuestion],questionIds:[fallbackQuestion.id],groups:[]}],groups:[],answerMap:{records:[],available_exam_codes:[]},conflicts:[],warnings:['PARSER_UNRESOLVED_REVIEW_REQUIRED','[stage=parse] '+detail],timings:{parse_ms:0},source_error:{stage:'parse',message:detail}};
    };
    const renderMinimalSafe=(data,err)=>{
        const detail=String(err?.message||err||'Lỗi không xác định');
        try{
            window.hvLastParsedExam=data;
            const root=document.getElementById('hvExamImportWorkspace')||hvExamWorkspaceEnsure(),list=root.querySelector('#hvImportQuestionList');
            if(list){list.innerHTML=(data.questions||[]).map((q,i)=>'<article class="hv-import-card review"><b>Câu '+(i+1)+' · '+escapeHtml(String(q.type||'Câu hỏi'))+'</b><p>'+escapeHtml(String(q.text||'').slice(0,4000))+'</p><small>Hiển thị tối giản do workspace gặp lỗi: '+escapeHtml(detail)+'</small></article>').join('');root.classList.remove('hidden');}
        }catch(minimalErr){console.error('[PhysicsHub][workspace]',minimalErr);}
    };
    try{
        // Stage 1: parse only. Failures here alone may use raw-text ESSAY fallback.
        stage='parse';
        try{
            const ast=options.ast||((hvAssignmentSourceAST?.blocks?.length)?hvAssignmentSourceAST:null);
            parsed=hvExamDeterministicParse(source,{ast,tables:options.tables||hvAssignmentSourceTables,images:options.images||hvAssignmentSourceImages,warnings:options.warnings||hvAssignmentSourceWarnings,examCode:options.examCode||null,onSurgicalHeal:window.HV_EXAM_ON_SURGICAL_HEAL});
            if(!parsed||!Array.isArray(parsed.questions)||!parsed.questions.length)throw new Error('Parser không dựng được bất kỳ Question node nào từ AST/Text.');
            hvExamNormalizeParserQuestionKeys(parsed);
        }catch(err){parseError=err;console.error('[PhysicsHub][parse]',err);parsed=makeFallback(err);}

        // Stage 2: apply. A failure must never replace parsed.questions.
        stage='apply';
        try{hvApplyParsedQuestions(parsed);}
        catch(err){applyError=err;console.error('[PhysicsHub][apply]',err);parsed.warnings=[...(parsed.warnings||[]),'[stage=apply] '+String(err?.message||err)];}

        const questions=Array.isArray(parsed.questions)?parsed.questions:[];
        const mcq=questions.filter(q=>['SINGLE_CHOICE','MULTIPLE_CHOICE'].includes(q?.type)||q?.legacyType==='mcq').length;
        const tfStatements=questions.filter(q=>q?.type==='TRUE_FALSE'||q?.legacyType==='tf').reduce((n,q)=>n+(q.subitems?.length||0),0);
        const short=questions.filter(q=>q?.type==='SHORT_ANSWER'||q?.legacyType==='fill').length,essay=questions.filter(q=>q?.type==='ESSAY'||q?.legacyType==='essay').length;
        const needsReview=questions.filter(q=>{const confScore=Number(q?.confidence_score??q?.confidence)||0;return (q?.warnings||[]).length||(q?.conflicts||[]).length||confScore<.85;}).length;
        const keySummary=parsed.answerMap?.records?.length||0,codeNote=parsed.available_exam_codes?.length>1?(parsed.selected_exam_code?'Đã áp dụng mã đề '+parsed.selected_exam_code+'. ':'Có '+parsed.available_exam_codes.length+' mã đề; bắt buộc chọn mã trước khi áp dụng khóa. '):'';
        const tableDiag=parsed.tableDiagnostics||{};
        if(progress)progress.textContent='AST hoàn tất: '+questions.length+' câu · '+mcq+' trắc nghiệm · '+tfStatements+' mệnh đề đúng/sai · '+short+' trả lời ngắn · '+essay+' tự luận. '+(keySummary?'Đã đọc '+keySummary+' bản ghi đáp án. ':'')+(tableDiag.answerTableCount?'Đã đọc '+tableDiag.answerTableCount+' bảng đáp án ('+tableDiag.answerCells+' ô dữ liệu). ':'')+codeNote+(parsed.conflicts?.length?parsed.conflicts.length+' xung đột đáp án. ':'')+(needsReview?needsReview+' câu cần rà soát. ':'')+(parseError?' Parse fallback: '+String(parseError.message||parseError):'')+(applyError?' Cảnh báo Apply: '+String(applyError.message||applyError):'')+' '+(parsed.timings?.parse_ms||0)+' ms.';

        // Stage 3: workspace. Keep the complete parsed question array on any render failure.
        if(options.openWorkspace!==false){
            stage='workspace';
            try{hvOpenExamImportWorkspace(parsed);}
            catch(err){workspaceError=err;console.error('[PhysicsHub][workspace]',err);parsed.warnings=[...(parsed.warnings||[]),'[stage=workspace] '+String(err?.message||err)];renderMinimalSafe(parsed,err);if(progress)progress.textContent+=' Workspace cảnh báo: '+String(err?.message||err)+'. Các câu đã parse được giữ nguyên.';}
        }
        if(parseError){showToast('Parser lỗi tại stage=parse ('+String(parseError.message||parseError)+'); đã giữ nguyên văn bản vào câu Tự luận cần rà soát.','warning');}
        else if(applyError||workspaceError){showToast('Đã tách '+questions.length+' câu; có lỗi '+(applyError?'apply':'workspace')+'. Không xóa hoặc thay thế các câu đã parse.','warning');}
        else showToast('Đã dựng '+questions.length+' câu hỏi từ Document AST bằng engine thuần code.','success');
        return true;
    }finally{
        if(button){button.disabled=false;button.textContent=button.dataset.oldText||'Phân tích lại tệp';}
    }
};

function hvExamNormalizeParserQuestionKeys(parsed){
    const questions=Array.isArray(parsed)?parsed:(parsed&&Array.isArray(parsed.questions)?parsed.questions:[]),used=new Set();let next=0;
    questions.forEach((q,index)=>{
        if(!q||typeof q!=='object')return;
        let seq=Number.isInteger(q._parserSeq)&&q._parserSeq>=0&&!used.has(q._parserSeq)?q._parserSeq:index;
        while(used.has(seq))seq=++next;used.add(seq);next=Math.max(next,seq+1);
        q._parserSeq=seq;q.parserSeq=seq;
        const cardKey=String(q.parserCardKey||q.id||('parser-card-'+seq));q.parserCardKey=cardKey;if(!q.id)q.id=cardKey;
    });
    return questions;
}

function hvExamAllocatePoints10(questions){
    const list=(Array.isArray(questions)?questions:[]).filter(q=>q&&typeof q==='object');
    const kind=q=>{
        const t=String(q.type||q.legacyType||'').toUpperCase();
        if(/SINGLE_CHOICE|MULTIPLE_CHOICE|MCQ/.test(t))return 'mcq';
        if(/TRUE_FALSE|TF/.test(t))return 'tf';
        if(/SHORT_ANSWER|FILL|SHORT/.test(t))return 'short';
        return 'essay';
    };
    const weight={mcq:.25,tf:1,short:.5,essay:1};
    const parseSectionPoints=title=>{
        const m=String(title||'').match(/(?:\(|\b)(\d+(?:[,.]\d+)?)\s*(?:điểm|đ)\s*\)?/i);
        if(!m)return null;const n=Number(String(m[1]).replace(',','.'));return Number.isFinite(n)&&n>0?n:null;
    };
    if(!list.length)return new Map();
    const kinds=new Set(list.map(kind));
    const raw=new Map();
    if(kinds.size===1){const each=10/list.length;list.forEach(q=>raw.set(q,each));}
    else{
        const sections=new Map();
        list.forEach(q=>{const id=String(q.section_index??q.sectionIndex??0)+'|'+String(q.section_title||q.sectionTitle||'');if(!sections.has(id))sections.set(id,{title:q.section_title||q.sectionTitle||'',items:[]});sections.get(id).items.push(q);});
        const rows=[...sections.values()].map(section=>({
            ...section,
            quota:parseSectionPoints(section.title),
            base:section.items.reduce((sum,q)=>sum+weight[kind(q)],0)
        }));
        const fixed=rows.filter(x=>x.quota!=null),free=rows.filter(x=>x.quota==null);
        const fixedSum=fixed.reduce((sum,x)=>sum+x.quota,0);
        if(!fixed.length){
            const base=rows.reduce((sum,x)=>sum+x.base,0)||1;
            rows.forEach(section=>section.items.forEach(q=>raw.set(q,10*weight[kind(q)]/base)));
        }else{
            const fixedScale=fixedSum>10?10/fixedSum:1;
            fixed.forEach(section=>{
                const quota=section.quota*fixedScale,base=section.base||section.items.length||1;
                section.items.forEach(q=>raw.set(q,quota*(weight[kind(q)]/base)));
            });
            const remaining=Math.max(0,10-Math.min(10,fixedSum));
            const freeBase=free.reduce((sum,x)=>sum+x.base,0);
            if(free.length&&remaining>0){
                free.forEach(section=>{
                    const quota=remaining*(section.base/(freeBase||1)),base=section.base||section.items.length||1;
                    section.items.forEach(q=>raw.set(q,quota*(weight[kind(q)]/base)));
                });
            }else if(!free.length&&fixedSum>0&&fixedSum<10){
                // All parts carry explicit marks: normalize their combined total to 10.
                fixed.forEach(section=>section.items.forEach(q=>raw.set(q,(raw.get(q)||0)*10/fixedSum)));
            }
        }
    }
    const rounded=list.map(q=>Math.round((Number(raw.get(q)||0)+Number.EPSILON)*100)/100);
    if(rounded.length){const previous=rounded.slice(0,-1).reduce((a,b)=>a+b,0);rounded[rounded.length-1]=Math.round((10-previous+Number.EPSILON)*100)/100;}
    const out=new Map();list.forEach((q,i)=>{q.points=rounded[i];q._hvPointsScale='TEN_POINT';out.set(q,rounded[i]);});
    return out;
}

hvApplyParsedQuestions = function(parsed) {
    const qs=hvExamNormalizeParserQuestionKeys(parsed);
    if(!qs.length)throw new Error('Không nhận diện được câu hỏi có cấu trúc.');
    const mcq=[],tf=[],shortAnswers=[],essays=[],answerNotes=[],rubrics=[];
    hvExamAllocatePoints10(qs);
    qs.forEach((q,i)=>{
        if(!q||typeof q!=='object')return;const seq=Number.isInteger(q._parserSeq)?q._parserSeq:i,cardKey=String(q.parserCardKey||q.id||('parser-card-'+seq)),type=String(q.type||'').toUpperCase(),text=hvExamInlineMathTypeMarkers(hvExamCleanRichText(q.text||''),hvAssignmentSourceImages);if(!text&&type!=='TRUE_FALSE')return;
        const warnings=Array.isArray(q.warnings)?q.warnings:[],confScore=Number(q.confidence_score??q.confidence)||0,confidence=confScore,points=Number(q.points)||0;
        if(type==='SINGLE_CHOICE'||type==='MULTIPLE_CHOICE'){
            const optionObjects=Array.isArray(q.options)?q.options:[],opts=optionObjects.map(x=>hvExamCleanRichText(x.content||'')).slice(0,8);while(opts.length<2)opts.push('');
            const labels=Array.isArray(q.correct_answers)?q.correct_answers.map(x=>String(x).toUpperCase()):[];
            const indices=labels.map(v=>/^[A-H]$/.test(v)?v.charCodeAt(0)-65:-1).filter(n=>n>=0&&n<opts.length);
            const item={text,sharedContext:hvExamCleanRichText(q.shared_context||q.group_context||''),tables:q.tables||[],options:opts,correct:indices.length>1?indices:(indices[0]??-1),multipleCorrect:type==='MULTIPLE_CHOICE'||indices.length>1,
                points,parserNeedsReview:confidence<.85||warnings.length>0||(q.conflicts||[]).length>0,parserConfidence:confidence,parserWarnings:warnings,
                parserConflicts:q.conflicts||[],parserSeq:seq,parserCardKey:cardKey,parserSourceKey:q.source_key,parserSectionIndex:q.section_index,
                sourceImageRefs:(text.match(/\[img:\$([^$]+)\$\]/g)||[]).map(x=>x.slice(6,-2))};
            mcq.push(item);if(indices.length)answerNotes.push('Phần '+q.section_index+' · Câu '+q.questionIndex+': '+indices.map(n=>String.fromCharCode(65+n)).join(', '));
        }else if(type==='TRUE_FALSE'){
            (q.subitems||[]).forEach((st,si)=>tf.push({text:hvExamInlineMathTypeMarkers(hvExamCleanRichText(st.content||''),hvAssignmentSourceImages),parentText:text,parentTables:si===0?(q.tables||[]):[],sharedContext:hvExamInlineMathTypeMarkers(hvExamCleanRichText(q.shared_context||q.group_context||''),hvAssignmentSourceImages),statementLabel:st.label||String.fromCharCode(97+si),correct:typeof st.is_correct==='boolean'?st.is_correct:null,points,
                parserNeedsReview:typeof st.is_correct!=='boolean'||confidence<.85||warnings.length>0,parserConfidence:confidence,parserWarnings:warnings,parserConflicts:q.conflicts||[],
                parserSeq:seq,parserStatementIndex:si,parserCardKey:cardKey,parserSectionIndex:q.section_index,sourceImageRefs:(text.match(/\[img:\$([^$]+)\$\]/g)||[]).map(x=>x.slice(6,-2))}));
        }else if(type==='SHORT_ANSWER'||type==='FILL'){
            const answer=String(q.correct_answer||q.answer||'').trim();
            shortAnswers.push({text,correctAnswer:answer,points,tables:q.tables||[],sharedContext:hvExamInlineMathTypeMarkers(hvExamCleanRichText(q.shared_context||q.group_context||''),hvAssignmentSourceImages),parserNeedsReview:!answer||confidence<.85||warnings.length>0,parserConfidence:confidence,parserWarnings:warnings,parserConflicts:q.conflicts||[],parserSeq:seq,parserCardKey:cardKey,parserSectionIndex:q.section_index,questionIndex:q.questionIndex,sourceImageRefs:(text.match(/\[img:\$([^$]+)\$\]/g)||[]).map(x=>x.slice(6,-2))});
            if(answer)answerNotes.push('Phần '+q.section_index+' · Câu '+q.questionIndex+': '+answer);
        }else{
            essays.push({...q,tables:q.tables||[],id:String(q.id||('essay-'+seq)),type:'ESSAY',legacyType:'essay',text,points,shared_context:hvExamCleanRichText(q.shared_context||q.group_context||''),correct_answer:String(q.correct_answer||''),parserSeq:seq,parserCardKey:cardKey,parserNeedsReview:confidence<.85||warnings.length>0,parserConfidence:confidence,parserWarnings:warnings});
            const answer=String(q.correct_answer||'').trim();if(answer)answerNotes.push('Phần '+q.section_index+' · Câu '+q.questionIndex+': '+answer);
        }
        if(q.explanation)rubrics.push('Câu '+q.questionIndex+': '+q.explanation);
    });
    if(!mcq.length&&!tf.length&&!shortAnswers.length&&!essays.length)throw new Error('Không có câu hỏi hợp lệ.');
    mcqList=mcq;tfList=tf;hvShortAnswerList=shortAnswers;window.hvShortAnswerList=hvShortAnswerList;
    hvAssignmentInlineImages=(parsed.images||hvAssignmentSourceImages||[]).filter(im=>im&&im.id&&im.dataUrl&&!im.mathLatex);
    const typeEl=document.getElementById('assignmentType');if(typeEl){const kinds=[mcq.length,tf.length,shortAnswers.length,essays.length].filter(Boolean).length;if(kinds>=2)typeEl.value='Hỗn hợp';else if(mcq.length)typeEl.value='Trắc nghiệm';else if(tf.length)typeEl.value='Đúng/Sai';else if(shortAnswers.length)typeEl.value='Trả lời ngắn';else typeEl.value='Tự luận KHTN';}
    onAssignTypeChange();renderMCQBuilder();renderTFBuilder();window.renderShortAnswerBuilder?.();renderAssignmentAttachList();
    const key=document.getElementById('assignmentAnswerKey');if(key&&answerNotes.length)key.value=(key.value?key.value+'\n':'')+'ĐÁP ÁN TRÍCH TỪ AST — GIÁO VIÊN KIỂM TRA:\n'+answerNotes.join('\n');
    const rubric=document.getElementById('assignmentRubricGuide');if(rubric&&rubrics.length)rubric.value=(rubric.value?rubric.value+'\n':'')+rubrics.join('\n');
    const topic=document.getElementById('assignmentTopic');if(topic&&!topic.value.trim())topic.value=String(parsed.exam_title||'Đề trích xuất từ tài liệu').slice(0,180);
};



var hvOpenExamImportWorkspace_62511 = hvOpenExamImportWorkspace;
hvOpenExamImportWorkspace = function(parsed) {
    hvOpenExamImportWorkspace_62511(parsed);
    try{window.hvPhysicsEssayEditorRefresh?.();}catch(_){}
    const root=document.getElementById('hvExamImportWorkspace');if(!root)return;
    const list=root.querySelector('#hvImportQuestionList'),cards=list?.querySelectorAll('.hv-import-card');if(!cards)return;
    const questions=parsed?.questions||[];
    questions.forEach((q,qi)=>{
        try{
            if(q?.type!=='TRUE_FALSE'||!Array.isArray(q.subitems))return;
            const card=cards[qi];if(!card)return;const seq=Number.isInteger(q._parserSeq)?q._parserSeq:qi;
            const confScore=Number(q.confidence_score??q.confidence)||0;
            const subHtml=q.subitems.map((st,si)=>{
                const ti=tfList.findIndex(x=>x.parserSeq===seq&&x.parserStatementIndex===si),t=ti>=0?tfList[ti]:null;
                return `<div class="flex items-start gap-2 border-t border-ink-100 pt-2 mt-2"><b class="text-xs text-cyan-800">${escapeHtml(st.label||String.fromCharCode(97+si))})</b><div class="flex-1 text-xs">${hvExamRichHTML(st.content||'',hvAssignmentSourceImages)}</div><select data-hv-import-tf="1" data-ti="${ti}" class="input-editorial text-xs px-2 py-2"><option value="" ${t?.correct===null||!t?'selected':''}>Chưa rõ</option><option value="true" ${t?.correct===true?'selected':''}>Đúng</option><option value="false" ${t?.correct===false?'selected':''}>Sai</option></select></div>`;
            }).join('');
            card.innerHTML=`<div class="hv-import-qhead"><span class="hv-import-qnum">PHẦN ${escapeHtml(String(q.section_index))} · CÂU ${escapeHtml(String(q.questionIndex))}</span><span class="hv-import-badge">ĐÚNG / SAI · ${Math.round(confScore*100)}% · ${Number(q.points||0).toFixed(2)} điểm</span></div>${hvExamPreviewStemHTML(q,hvAssignmentSourceImages)}${subHtml}${q.conflicts?.length?'<p class="hv-import-answer-status review">Có xung đột đáp án. Chọn lại Đúng/Sai ở từng mệnh đề.</p>':''}`;
        }catch(cardErr){console.warn('[PhysicsHub][workspace-card]',cardErr);}
    });
    hvRenderExamMath(root);
};

window.hvInsertBuilderTable=function(kind,index){
  var sample='Giá trị 1\tGiá trị 2\n4\t8\n14\t14';
  var raw=window.prompt('Dán dữ liệu bảng (mỗi dòng một hàng, các cột cách nhau bằng Tab hoặc |):',sample);
  if(raw==null)return false;
  var rows=String(raw).split(/\r?\n/).map(function(line){return line.split(/\t|\s*\|\s*/).map(function(cell){return String(cell||'').trim();});}).filter(function(row){return row.some(Boolean);});
  if(rows.length<2||!rows[0].length){window.showToast&&window.showToast('Bảng cần ít nhất hai hàng.','warning');return false;}
  var ast=hvEnsureBuilderParsedAST(),seq=null,target=null;
  if(kind==='mcq')target=(window.mcqList||[])[Number(index)];else if(kind==='short')target=(window.hvShortAnswerList||[])[Number(index)];else if(kind==='tf')target=(window.tfList||[])[Number(index)];
  if(!target)return false;seq=target.parserSeq;
  if(kind==='tf')target.parentTables=(target.parentTables||[]).concat([{rows:rows,kind:'data'}]);else target.tables=(target.tables||[]).concat([{rows:rows,kind:'data'}]);
  var q=(ast.questions||[]).find(function(item){return Number(item._parserSeq)===Number(seq);});if(q)q.tables=(q.tables||[]).concat([{rows:rows,kind:'data'}]);
  if(kind==='mcq')renderMCQBuilder();else if(kind==='tf')renderTFBuilder();else if(window.renderShortAnswerBuilder)window.renderShortAnswerBuilder();
  window.hvExamEditorRefresh&&window.hvExamEditorRefresh();window.hvScheduleAssignmentDraftSave&&window.hvScheduleAssignmentDraftSave();return true;
};
window.hvInsertBuilderImage=function(kind,index){
  var target=kind==='mcq'?(window.mcqList||[])[Number(index)]:kind==='tf'?(window.tfList||[])[Number(index)]:(window.hvShortAnswerList||[])[Number(index)];
  if(!target)return false;
  var picker=document.createElement('input');picker.type='file';picker.accept='image/png,image/jpeg,image/webp,image/gif';picker.style.display='none';document.body.appendChild(picker);
  picker.onchange=function(){var file=picker.files&&picker.files[0];picker.remove();if(!file)return;if(file.size>5*1024*1024){window.showToast&&window.showToast('Ảnh tối đa 5 MB.','warning');return;}function saveImage(dataUrl,mime){var id='builder-img-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),image={id:id,parserImageId:id,name:file.name||'question-image',mime:mime||'image/jpeg',type:mime||'image/jpeg',size:file.size,dataUrl:String(dataUrl||'')};window.hvAssignmentSourceImages=window.hvAssignmentSourceImages||[];window.hvAssignmentInlineImages=window.hvAssignmentInlineImages||[];window.hvAssignmentSourceImages.push(image);window.hvAssignmentInlineImages.push(image);target.text=String(target.text||'')+(String(target.text||'').trim()?' ':'')+'[img:$'+id+'$]';if(kind==='mcq')renderMCQBuilder();else if(kind==='tf')renderTFBuilder();else if(window.renderShortAnswerBuilder)window.renderShortAnswerBuilder();window.hvExamEditorRefresh&&window.hvExamEditorRefresh();window.hvScheduleAssignmentDraftSave&&window.hvScheduleAssignmentDraftSave();}var reader=new FileReader();reader.onerror=function(){window.showToast&&window.showToast('Không đọc được ảnh.','error');};reader.onload=function(){var original=String(reader.result||'');if(!window.Image||!document.createElement('canvas').toDataURL){saveImage(original,file.type);return;}var img=new Image();img.onload=function(){try{var scale=Math.min(1,1800/Math.max(img.width,img.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));var ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);var out=canvas.toDataURL('image/webp',.78),mime='image/webp';if(!/^data:image\/webp/i.test(out)){out=canvas.toDataURL('image/jpeg',.82);mime='image/jpeg';}if(out.length>700000){out=canvas.toDataURL('image/jpeg',.68);mime='image/jpeg';}saveImage(out,mime);}catch(_){saveImage(original,file.type);}};img.onerror=function(){saveImage(original,file.type);};img.src=original;};reader.readAsDataURL(file);};picker.click();return true;
};
function hvExamBuilderQuestionKind(q){
  var type=String(q&& (q.type||q.legacyType)||'').toUpperCase();
  if(type==='TRUE_FALSE'||type==='TF')return 'tf';
  if(type==='SHORT_ANSWER'||type==='FILL')return 'short';
  if(type==='SINGLE_CHOICE'||type==='MULTIPLE_CHOICE'||type==='MCQ')return 'mcq';
  return 'other';
}
function hvExamBuilderNextSeq(ast){return (ast.questions||[]).reduce(function(max,q){return Math.max(max,Number.isInteger(q._parserSeq)?q._parserSeq:-1);},-1)+1;}
function hvExamBuilderSyncAstOrder(kind, orderedSeqs){
  var ast=window.hvLastParsedExam;if(!ast||!Array.isArray(ast.questions)||!orderedSeqs.length)return;
  var slots=[];ast.questions.forEach(function(q,i){if(hvExamBuilderQuestionKind(q)===kind)slots.push(i);});
  var bySeq=new Map(ast.questions.filter(function(q){return hvExamBuilderQuestionKind(q)===kind;}).map(function(q){return [Number(q._parserSeq),q];}));
  var ordered=orderedSeqs.map(function(seq){return bySeq.get(Number(seq));}).filter(Boolean);
  if(ordered.length!==slots.length)return;
  slots.forEach(function(slot,i){ast.questions[slot]=ordered[i];});
}
window.hvRemoveExamBuilder=function(kind,index){
  index=Number(index);var ast=hvEnsureBuilderParsedAST(),seq=null;
  if(kind==='mcq'){var q=mcqList[index];if(!q)return false;seq=q.parserSeq;mcqList.splice(index,1);renderMCQBuilder();}
  else if(kind==='short'){var list=window.hvShortAnswerList||[],q=list[index];if(!q)return false;seq=q.parserSeq;list.splice(index,1);window.hvShortAnswerList=list;if(window.renderShortAnswerBuilder)window.renderShortAnswerBuilder();}
  else if(kind==='tf'){var item=tfList[index];if(!item)return false;seq=item.parserSeq;tfList.splice(index,1);window.tfList=tfList;var remaining=tfList.filter(function(x){return Number(x.parserSeq)===Number(seq);});var source=(ast.questions||[]).find(function(q){return Number(q._parserSeq)===Number(seq);});if(source){source.subitems=(source.subitems||[]).filter(function(st){return remaining.some(function(x){return String(x.statementLabel||'').toLowerCase()===String(st.label||'').toLowerCase();});});if(!source.subitems.length)ast.questions=ast.questions.filter(function(q){return q!==source;});}renderTFBuilder();}
  else return false;
  if(kind!=='tf'&&Number.isInteger(seq))ast.questions=ast.questions.filter(function(q){return Number(q._parserSeq)!==Number(seq);});
  window.hvExamEditorRefresh&&window.hvExamEditorRefresh();window.hvRefreshAssignmentPointsSummary&&window.hvRefreshAssignmentPointsSummary();window.hvScheduleAssignmentDraftSave&&window.hvScheduleAssignmentDraftSave();return true;
};
window.hvDuplicateExamBuilder=function(kind,index){
  var ast=hvEnsureBuilderParsedAST(),questions=ast.questions||[],seq=null,copy=null,insertAt=-1,newSeq=hvExamBuilderNextSeq(ast),key='copy-'+kind+'-'+Date.now()+'-'+Math.random().toString(36).slice(2,6);
  if(kind==='mcq'){var q=mcqList[Number(index)];if(!q)return false;seq=q.parserSeq;copy=JSON.parse(JSON.stringify(q));copy.parserSeq=newSeq;copy.parserCardKey=key;copy.correct=-1;copy.parserNeedsReview=true;mcqList.splice(Number(index)+1,0,copy);renderMCQBuilder();}
  else if(kind==='tf'){var groups=hvExamGroupTFBuilderCards(tfList),group=groups.find(function(g){return g.items.some(function(x){return x.index===Number(index);});});if(!group)return false;var first=group.items[0].item;seq=first.parserSeq;var insert=group.items[group.items.length-1].index+1;var clone=group.items.map(function(entry){var x=JSON.parse(JSON.stringify(entry.item));x.parserSeq=newSeq;x.parserCardKey=key;x.correct=null;x.parserNeedsReview=true;return x;});tfList.splice.apply(tfList,[insert,0].concat(clone));window.tfList=tfList;renderTFBuilder();}
  else if(kind==='short'){var q=window.hvShortAnswerList&&window.hvShortAnswerList[Number(index)];if(!q)return false;seq=q.parserSeq;copy=JSON.parse(JSON.stringify(q));copy.parserSeq=newSeq;copy.parserCardKey=key;copy.correctAnswer='';copy.answer='';copy.parserNeedsReview=true;window.hvShortAnswerList.splice(Number(index)+1,0,copy);if(window.renderShortAnswerBuilder)window.renderShortAnswerBuilder();}
  if(Number.isInteger(seq)){insertAt=questions.findIndex(function(q){return Number(q._parserSeq)===Number(seq);});var source=insertAt>=0?questions[insertAt]:null;if(source){var cloneQ=JSON.parse(JSON.stringify(source));cloneQ.id=key;cloneQ._parserSeq=newSeq;cloneQ.answer_status='UNRESOLVED';cloneQ.answer_source='';cloneQ.confidence_score=.2;cloneQ.correct_answers=[];cloneQ.warnings=(cloneQ.warnings||[]).filter(function(w){return !/MISSING_ANSWER_KEY/.test(String(w));}).concat(['MISSING_ANSWER_KEY']);if(kind==='mcq'){cloneQ.correct_answer='';cloneQ.correct_options=[];cloneQ.options=(cloneQ.options||[]).map(function(o){var z=Object.assign({},o);delete z.is_correct;return z;});}else if(kind==='tf'){cloneQ.subitems=(cloneQ.subitems||[]).map(function(st){return Object.assign({},st,{is_correct:null,correct_answers:[]});});}else{cloneQ.correct_answer='';delete cloneQ.inlineAnswerValue;}questions.splice(insertAt+1,0,cloneQ);}}
  if(kind==='mcq')hvExamBuilderSyncAstOrder('mcq',mcqList.map(function(x){return x.parserSeq;}));else if(kind==='short')hvExamBuilderSyncAstOrder('short',(window.hvShortAnswerList||[]).map(function(x){return x.parserSeq;}));else if(kind==='tf')hvExamBuilderSyncAstOrder('tf',hvExamGroupTFBuilderCards(tfList).map(function(g){return g.items[0].item.parserSeq;}));
  window.hvExamEditorRefresh&&window.hvExamEditorRefresh();window.hvRefreshAssignmentPointsSummary&&window.hvRefreshAssignmentPointsSummary();window.hvScheduleAssignmentDraftSave&&window.hvScheduleAssignmentDraftSave();return true;
};
window.hvMoveExamBuilder=function(kind,index,delta){
  if(kind==='mcq'){var from=Number(index),to=from+Number(delta);if(to<0||to>=mcqList.length)return false;var item=mcqList.splice(from,1)[0];mcqList.splice(to,0,item);renderMCQBuilder();hvExamBuilderSyncAstOrder('mcq',mcqList.map(function(x){return x.parserSeq;}));}
  else if(kind==='short'){var list=window.hvShortAnswerList||[],from=Number(index),to=from+Number(delta);if(to<0||to>=list.length)return false;var item=list.splice(from,1)[0];list.splice(to,0,item);window.hvShortAnswerList=list;if(window.renderShortAnswerBuilder)window.renderShortAnswerBuilder();hvExamBuilderSyncAstOrder('short',list.map(function(x){return x.parserSeq;}));}
  else if(kind==='tf'){var groups=hvExamGroupTFBuilderCards(tfList),gi=groups.findIndex(function(g){return g.items.some(function(x){return x.index===Number(index);});}),to=gi+Number(delta);if(gi<0||to<0||to>=groups.length)return false;var ordered=groups.map(function(g){return g.items.map(function(x){return x.item;});}),chunk=ordered.splice(gi,1)[0];ordered.splice(to,0,chunk);tfList=ordered.flat();window.tfList=tfList;renderTFBuilder();hvExamBuilderSyncAstOrder('tf',hvExamGroupTFBuilderCards(tfList).map(function(g){return g.items[0].item.parserSeq;}));}
  else return false;
  window.hvExamEditorRefresh&&window.hvExamEditorRefresh();window.hvRefreshAssignmentPointsSummary&&window.hvRefreshAssignmentPointsSummary();window.hvScheduleAssignmentDraftSave&&window.hvScheduleAssignmentDraftSave();return true;
};
function hvEnsureBuilderParsedAST(){
  if(String(hvAssignmentSourceRaw||'').trim()&&window.hvLastParsedExam&&Array.isArray(window.hvLastParsedExam.questions)&&window.hvLastParsedExam.questions.length)return window.hvLastParsedExam;
  var questions=[],seq=0;
  (mcqList||[]).forEach(function(item,i){item.parserSeq=seq;item.parserCardKey=item.parserCardKey||('builder-mcq-'+seq);questions.push({id:item.parserCardKey,_parserSeq:seq++,type:item.multipleCorrect?'MULTIPLE_CHOICE':'SINGLE_CHOICE',legacyType:'mcq',text:item.text||'',options:(item.options||[]).map(function(content,j){return {label:String.fromCharCode(65+j),content:content};}),tables:item.tables||[],points:item.points||1});});
  hvExamGroupTFBuilderCards(tfList||[]).forEach(function(group){var thisSeq=seq,key=group.items[0].item.parserCardKey||('builder-tf-'+thisSeq);group.items.forEach(function(entry,i){entry.item.parserSeq=thisSeq;entry.item.parserCardKey=key;});questions.push({id:key,_parserSeq:seq++,type:'TRUE_FALSE',legacyType:'tf',text:group.parentText||group.items[0].item.parentText||'',tables:group.items[0].item.parentTables||[],subitems:group.items.map(function(entry,i){return {label:entry.item.statementLabel||String.fromCharCode(97+i),content:entry.item.text||'',is_correct:typeof entry.item.correct==='boolean'?entry.item.correct:null};}),points:group.items[0].item.points||1});});
  (window.hvShortAnswerList||[]).forEach(function(item){item.parserSeq=seq;item.parserCardKey=item.parserCardKey||('builder-short-'+seq);questions.push({id:item.parserCardKey,_parserSeq:seq++,type:'SHORT_ANSWER',legacyType:'fill',text:item.text||'',tables:item.tables||[],correct_answer:item.correctAnswer||'',points:item.points||1});});
  window.hvLastParsedExam={questions:questions};hvAssignmentSourceRaw=hvAssignmentSourceRaw||'Builder source';return window.hvLastParsedExam;
}
window.hvConvertExamBuilder=function(kind,index,target){
  target=String(target||'').toUpperCase();if(!['SINGLE_CHOICE','SHORT_ANSWER','ESSAY'].includes(target))return false;
  var ast=hvEnsureBuilderParsedAST(),questions=ast.questions||[],seq=null,source=null,sourceText='',points=1,tables=[],context='';
  if(kind==='mcq'){source=mcqList[Number(index)];if(!source)return false;seq=source.parserSeq;sourceText=source.text||'';points=Number(source.points)||1;tables=source.tables||[];mcqList.splice(Number(index),1);}
  else if(kind==='short'){source=window.hvShortAnswerList[Number(index)];if(!source)return false;seq=source.parserSeq;sourceText=source.text||'';points=Number(source.points)||1;tables=source.tables||[];context=source.sharedContext||'';window.hvShortAnswerList.splice(Number(index),1);}
  else if(kind==='tf'){var group=hvExamGroupTFBuilderCards(tfList).find(g=>g.items.some(x=>x.index===Number(index)));if(!group)return false;var first=group.items[0].item;seq=first.parserSeq;sourceText=(group.parentText||first.parentText||'')+' '+group.items.map(x=>x.item.text||'').join(' ');points=Number(first.points)||1;tables=first.parentTables||[];context=first.sharedContext||'';var remove=new Set(group.items.map(x=>x.index));tfList=tfList.filter((x,i)=>!remove.has(i));window.tfList=tfList;}
  else return false;
  var q=questions.find(x=>Number(x._parserSeq)===Number(seq));if(!q){q={id:'converted-'+Date.now(),_parserSeq:seq,type:target,text:sourceText,points:points,tables:tables,shared_context:context};questions.push(q);}q.text=String(sourceText||q.text||'');q.points=points;q.tables=tables;q.shared_context=context||q.shared_context||'';q.type=target;q.legacyType=target==='SINGLE_CHOICE'?'mcq':target==='SHORT_ANSWER'?'fill':'essay';q.subitems=[];q.options=[];q.correct_answer='';delete q.inlineAnswerValue;
  if(target==='SINGLE_CHOICE'){var mcq={text:q.text,options:['','','',''],correct:-1,points:points,tables:tables,parserSeq:seq,parserCardKey:q.id,parserNeedsReview:true};mcqList.push(mcq);}
  else if(target==='SHORT_ANSWER'){window.hvShortAnswerList.push({text:q.text,correctAnswer:'',points:points,tables:tables,sharedContext:context,parserSeq:seq,parserCardKey:q.id,parserNeedsReview:true});}
  var type=document.getElementById('assignmentType');if(type)type.value='Hỗn hợp';if(typeof onAssignTypeChange==='function')onAssignTypeChange();renderMCQBuilder();renderTFBuilder();if(window.renderShortAnswerBuilder)window.renderShortAnswerBuilder();window.hvExamEditorRefresh&&window.hvExamEditorRefresh();window.hvRefreshAssignmentPointsSummary&&window.hvRefreshAssignmentPointsSummary();window.hvScheduleAssignmentDraftSave&&window.hvScheduleAssignmentDraftSave();showToast('Đã đổi dạng câu sang '+(target==='SINGLE_CHOICE'?'Trắc nghiệm':target==='SHORT_ANSWER'?'Trả lời ngắn':'Tự luận')+'. Hãy bổ sung đáp án nếu cần.','success');return true;
};

function openAddAssignmentModal(){hvAssignmentSourceRaw='';document.getElementById('assignmentModalTitle').innerHTML='<i class="fa-solid fa-clipboard-list text-cyan-700 mr-1"></i>Giao bài';document.getElementById('assignmentEditId').value='-1';document.getElementById('assignmentForm').reset();document.getElementById('assignmentSaveBtnText').innerText='Giao';mcqList=[];tfList=[];pendingAssignmentAttachments=[];{const sf=document.getElementById('assignmentSourceFileList');if(sf)sf.textContent='Chưa chọn file nguồn. Sau khi chọn, Physics Hub dùng JavaScript/Regex để tách câu hỏi và bảng đáp án.';const si=document.getElementById('assignmentSourceFiles');if(si)si.value='';}document.getElementById('mcqList').innerHTML='';document.getElementById('tfList').innerHTML='';document.getElementById('assignmentAttachList').innerHTML='';document.getElementById('mcqBuilder').classList.add('hidden');document.getElementById('tfBuilder').classList.add('hidden');document.getElementById('assignmentDate').value=hvVNParts(hvNow()+7*86400000).date;{const _tl=document.getElementById('assignmentTimeLimit');if(_tl)_tl.value=0;}document.getElementById('assignmentTime').value='23:59';populateClassDropdowns();const vis=getVisibleClasses();if(vis.length)document.getElementById('assignmentClass').value=vis[0].id;openModalShell('assignmentModal');}
function openEditAssignmentModal(id){hvAssignmentSourceRaw='';const a=assignmentsData.find(x=>x.id===id);if(!a)return;document.getElementById('assignmentModalTitle').innerHTML='<i class="fa-solid fa-pen text-cyan-700 mr-1"></i>Sửa';document.getElementById('assignmentEditId').value=id;document.getElementById('assignmentTitle').value=a.title||'';document.getElementById('assignmentType').value=hvAssignmentTypeInfo(a.type||'Bài tập định lượng').canonical;populateClassDropdowns();document.getElementById('assignmentClass').value=a.classId||'';document.getElementById('assignmentTopic').value=a.topic||'';document.getElementById('assignmentDescription').value=a.description||'';document.getElementById('assignmentAnswerKey').value=a.answerKey||'';document.getElementById('assignmentRubricGuide').value=a.rubricGuide||'';document.getElementById('assignmentReadingPassage').value=a.readingPassage||'';if(a.deadline){const p=hvVNParts(a.deadline);document.getElementById('assignmentDate').value=p.date;document.getElementById('assignmentTime').value=p.time;}{const _tl=document.getElementById('assignmentTimeLimit');if(_tl)_tl.value=a.timeLimit||0;}document.getElementById('assignmentSaveBtnText').innerText='Cập nhật';mcqList=(a.mcqs||[]).map(q=>({...q,options:[...q.options]}));tfList=(a.tfs||[]).map(q=>({...q}));pendingAssignmentAttachments=(a.attachments||[]).slice();{const sf=document.getElementById('assignmentSourceFileList');if(sf)sf.textContent='Chọn tệp nguồn riêng nếu muốn parser đọc và dựng câu hỏi.';const si=document.getElementById('assignmentSourceFiles');if(si)si.value='';}onAssignTypeChange();renderMCQBuilder();renderTFBuilder();renderAssignmentAttachList();openModalShell('assignmentModal');}
function closeAssignmentModal(){closeModalShell('assignmentModal');}
function hvAssignmentTypeInfo(value){
    const raw=String(value||'').trim();
    const key=raw.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/Đ/g,'D').replace(/[^A-Z0-9]+/g,'_').replace(/^_+|_+$/g,'');
    const mixed=['HON_HOP','MIXED','EXAM_3_PART','EXAM3PART','EXAM_3_PARTS','EXAM_3PART'].includes(key);
    const mcq=mixed||['TRAC_NGHIEM','SINGLE_CHOICE','MULTIPLE_CHOICE','MCQ'].includes(key);
    const tf=mixed||['DUNG_SAI','TRUE_FALSE','TRUEFALSE','TF'].includes(key);
    const short=mixed||['TRA_LOI_NGAN','SHORT_ANSWER','SHORTANSWER'].includes(key);
    const essay=mixed||['TU_LUAN','TU_LUAN_KHTN','ESSAY','ESSAY_QUESTION'].includes(key);
    return {raw,key,mixed,mcq,tf,short,essay,canonical:mixed?'Hỗn hợp':raw};
}
function hvResolveAssignmentClassId(value){
    const raw=String(value==null?'':value).trim();if(!raw)return '';
    const classes=Array.isArray(classesData)?classesData:[];
    const direct=classes.find(c=>String(c.id)===raw);if(direct)return String(direct.id);
    let visible=[];try{visible=(getVisibleClassIds()||[]).map(String);}catch(_){}
    let matches=classes.filter(c=>{
        if(visible.length&&!visible.includes(String(c.id)))return false;
        const name=String(c.name||'').trim(),code=String(c.code||'').trim();
        let label='';try{label=String(getClassLabel(c.id)||'').trim();}catch(_){}
        return raw===name||raw===code||raw===label;
    });
    if(matches.length>1&&currentUser&&currentUser.teacherCode){
        const owned=matches.filter(c=>String(c.teacherCode||c.teacher_code||'')===String(currentUser.teacherCode));
        if(owned.length)matches=owned;
    }
    return matches.length===1?String(matches[0].id):'';
}
function hvExamStripStudentAnswerKeys(value){
    if(Array.isArray(value))return value.map(hvExamStripStudentAnswerKeys);
    if(!value||typeof value!=='object')return value;
    const blocked=/^(?:correct|correct_answers|correct_answer|is_correct|isCorrect|answer|answer_key|answerKey|grading|solution|teacherFeedback|explanation|raw|rawText|rawXml|documentXml|sourceBlocks|sourceText|sourceAST|binary|dataUrl|base64|oleData|mtef)$/i;
    const out={};Object.keys(value).forEach(k=>{if(blocked.test(k))return;const v=hvExamStripStudentAnswerKeys(value[k]);if(v!==undefined)out[k]=v;});return out;
}
function hvExamBuildAssignmentQuestions(){
    const parsed=window.hvLastParsedExam&&Array.isArray(window.hvLastParsedExam.questions)?window.hvLastParsedExam.questions:[];
    // A non-empty raw source marks a fresh parser import; an old AST may remain in memory
    // while editing a different assignment, so never let that stale tree replace builder data.
    const hasSource=!!String(hvAssignmentSourceRaw||'').trim();
    let questions=[];
    if(parsed.length&&hasSource){
        try{questions=JSON.parse(JSON.stringify(parsed));}catch(_){questions=[];}
        questions.forEach((q,qi)=>{
            if(!q||typeof q!=='object')return;
            const seq=Number.isInteger(q._parserSeq)?q._parserSeq:qi;
            const key=String(q.id||'');
            const match=list=>list.find(x=>(Number.isInteger(x.parserSeq)&&x.parserSeq===seq)||(key&&String(x.parserCardKey||'')===key));
            const type=String(q.type||q.legacyType||'').toUpperCase();
            if(type==='SINGLE_CHOICE'||type==='MULTIPLE_CHOICE'||type==='MCQ'){
                const b=match(mcqList);if(b){q.text=String(b.text||q.text||'');q.points=Number(b.points)||1;q.tables=b.tables||q.tables||[];q.options=(b.options||[]).map((content,j)=>({label:String.fromCharCode(65+j),content:String(content||'')}));}
            }else if(type==='TRUE_FALSE'||type==='TF'){
                const items=(tfList||[]).filter(x=>(Number.isInteger(x.parserSeq)&&x.parserSeq===seq)||(key&&String(x.parserCardKey||'')===key)).sort((a,b)=>(a.parserStatementIndex||0)-(b.parserStatementIndex||0));
                if(items.length){q.tables=items.find(x=>Array.isArray(x.parentTables)&&x.parentTables.length)?.parentTables||q.tables||[];q.subitems=items.map((x,i)=>({label:String(x.statementLabel||String.fromCharCode(97+i)),content:String(x.text||''),is_correct:x.correct===true?true:x.correct===false?false:null}));}
            }else if(type==='SHORT_ANSWER'||type==='FILL'){
                const b=match(window.hvShortAnswerList||[]);if(b){q.text=String(b.text||q.text||'');q.points=Number(b.points)||1;q.tables=b.tables||q.tables||[];q.correct_answer=String(b.correctAnswer||b.answer||'');q.shared_context=b.sharedContext||q.shared_context||q.group_context||'';}
            }
        });
    }
    if(!questions.length){
        (mcqList||[]).filter(q=>q&&q.text).forEach((q,i)=>questions.push({id:q.parserCardKey||('manual-mcq-'+i),_parserSeq:Number.isInteger(q.parserSeq)?q.parserSeq:i,type:q.multipleCorrect?'MULTIPLE_CHOICE':'SINGLE_CHOICE',text:String(q.text),options:(q.options||[]).map((content,j)=>({label:String.fromCharCode(65+j),content:String(content||'')})),tables:q.tables||[],points:Number(q.points)||1}));
        const groups=new Map();(tfList||[]).filter(q=>q&&q.text).forEach((q,i)=>{const key=Number.isInteger(q.parserSeq)?'seq:'+q.parserSeq:(q.parentText?'parent:'+q.parentText:'single:'+i);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(q);});
        groups.forEach((items,key)=>questions.push({id:'manual-'+key,_parserSeq:Number.isInteger(items[0].parserSeq)?items[0].parserSeq:questions.length,type:'TRUE_FALSE',text:String(items[0].parentText||items[0].text||''),tables:items.find(x=>Array.isArray(x.parentTables)&&x.parentTables.length)?.parentTables||[],subitems:items.map((q,i)=>({label:String(q.statementLabel||String.fromCharCode(97+i)),content:String(q.text||''),is_correct:q.correct===true?true:q.correct===false?false:null})),points:Number(items[0].points)||1}));
        (window.hvShortAnswerList||[]).filter(q=>q&&q.text).forEach((q,i)=>questions.push({id:q.parserCardKey||('manual-short-'+i),_parserSeq:Number.isInteger(q.parserSeq)?q.parserSeq:questions.length,type:'SHORT_ANSWER',text:String(q.text),tables:q.tables||[],shared_context:String(q.sharedContext||''),correct_answer:String(q.correctAnswer||q.answer||''),points:Number(q.points)||1}));
    }
    return hvExamStripStudentAnswerKeys(questions);
}


function hvAssignmentMathImageMap(sourceImages){
    const map=new Map();
    (Array.isArray(sourceImages)?sourceImages:[]).forEach(im=>{
        const id=String(im&&(im.id||im.parserImageId||im.sourceId)||''),latex=String(im&&im.mathLatex||'').trim();
        if(id&&latex)map.set(id,latex.replace(/^\$+|\$+$/g,''));
    });
    return map;
}
function hvAssignmentReplaceMathImageTokens(value,mathMap){
    if(typeof value==='string'){
        return value.replace(/\[img:\$([^$]+)\$\]/gi,(token,id,offset,full)=>{
            const latex=mathMap&&mathMap.get(String(id));
            if(!latex)return token;
            const left=offset>0&&!/\s/.test(full[offset-1])?' ':'';
            const end=offset+token.length,right=end<full.length&&!/\s/.test(full[end])?' ':'';
            return left+'$'+latex+'$'+right;
        });
    }
    if(Array.isArray(value))return value.map(item=>hvAssignmentReplaceMathImageTokens(item,mathMap));
    if(value&&typeof value==='object'){
        const out={};Object.keys(value).forEach(key=>{out[key]=hvAssignmentReplaceMathImageTokens(value[key],mathMap);});return out;
    }
    return value;
}

function hvSanitizeAssignmentCloudPayload(value){
    const blocked=/^(?:dataUrl|data_url|rawFile|raw_file|fileBytes|file_bytes|binary|binaryData|oleData|oleBuffer|sourceRaw|sourceText|sourceBlocks|sourceTables|sourceAST|rawDocument|rawText|originalText|originalSource|originalDocument|documentXml|rawXml|base64|imageBase64|imageData|fileContent|blob)$/i;
    const walk=(v)=>{
        if(v==null||typeof v==='number'||typeof v==='boolean')return v;
        if(typeof v==='string')return /^data:[^,]*;base64,/i.test(v.trim())?undefined:v;
        if(Array.isArray(v))return v.map(walk).filter(x=>x!==undefined);
        if(typeof v==='object'){
            const out={};Object.keys(v).forEach(k=>{if(blocked.test(k))return;const x=walk(v[k]);if(x!==undefined)out[k]=x;});return out;
        }
        return undefined;
    };
    const clean=walk(value)||{};
    if(Array.isArray(clean.attachments))clean.attachments=clean.attachments.filter(a=>a&&!a.isParserInlineImage&&!a.parserImageId&&!/\.wmf(?:$|[?#])/i.test(String(a.name||a.path||''))&&!/wmf/i.test(String(a.type||'')));
    if(clean.sourceImageRefs&&typeof clean.sourceImageRefs==='object'){
        Object.keys(clean.sourceImageRefs).forEach(k=>{
            const entry=clean.sourceImageRefs[k],raw=typeof entry==='string'?entry:String(entry&& (entry.url||entry.path||entry.src)||''),hasMath=!!(entry&&typeof entry==='object'&&String(entry.mathLatex||'').trim());
            if(/\.wmf(?:$|[?#])/i.test(raw)&&!hasMath&&!/^https?:\/\//i.test(raw))delete clean.sourceImageRefs[k];
        });
    }
    if(Array.isArray(clean.sourceImages))clean.sourceImages=clean.sourceImages.filter(im=>{
        if(!im)return false;
        const name=String(im.name||im.path||''),type=String(im.type||im.mime||''),isWmf=/\.wmf(?:$|[?#])/i.test(name)||/wmf/i.test(type),math=String(im.mathLatex||'').trim(),url=String(im.url||im.src||''),data=String(im.dataUrl||'');
        const hasUrl=/^https?:\/\//i.test(url),hasData=/^data:image\//i.test(data),hasPath=!!String(im.path||'');
        if(isWmf&&!math&&!hasUrl&&!hasData)return false;
        return !!(math||hasUrl||hasData||hasPath);
    }).map(im=>({id:String(im.id||im.parserImageId||''),parserImageId:String(im.parserImageId||im.id||''),bucket:String(im.bucket||'assessment-files'),path:im.path?String(im.path):undefined,url:/^https?:\/\//i.test(String(im.url||''))?String(im.url):undefined,src:/^https?:\/\//i.test(String(im.src||''))?String(im.src):undefined,name:String(im.name||''),type:String(im.type||im.mime||''),size:Number(im.size)||0,mathLatex:im.mathLatex?String(im.mathLatex):undefined})).filter(im=>im.id&&(im.mathLatex||im.path||im.url||im.src));
    return clean;
}

async function handleSaveAssignment(e){
    if(e)e.preventDefault();
    const id=document.getElementById('assignmentEditId').value;
    const title=document.getElementById('assignmentTitle').value.trim();
    const typeInfo=hvAssignmentTypeInfo(document.getElementById('assignmentType').value);
    const type=typeInfo.canonical;
    const classSelect=document.getElementById('assignmentClass');
    const classRaw=classSelect?classSelect.value:'';
    const classId=hvResolveAssignmentClassId(classRaw);
    if(classSelect&&classId)classSelect.value=classId;
    const topic=document.getElementById('assignmentTopic').value.trim();
    const answerKey=document.getElementById('assignmentAnswerKey').value.trim();
    const rubricGuide=document.getElementById('assignmentRubricGuide').value.trim();
    const readingPassage=document.getElementById('assignmentReadingPassage').value.trim();
    const date=document.getElementById('assignmentDate').value;
    const time=document.getElementById('assignmentTime').value||'23:59';
    const description=document.getElementById('assignmentDescription').value.trim();
    const allowLate=document.getElementById('assignmentNotify').checked;
    if(!title||!topic||!date||!classId){showToast(!classId?'Không xác định được lớp đích. Hãy chọn lớp trong danh sách, không nhập nhãn hiển thị.':'Điền đủ!','error');return;}
    if(typeInfo.mcq){
        const invalid=mcqList.filter(q=>q.text&&((Array.isArray(q.correct)?!q.correct.length:!Number.isInteger(q.correct)||q.correct<0)||!Number.isFinite(Number(q.points||1))||Number(q.points||1)<=0));
        if(invalid.length){showToast('Mỗi câu trắc nghiệm cần có ít nhất một đáp án đúng và điểm lớn hơn 0.','error');return;}
    }
    if(typeInfo.tf){
        const invalid=tfList.filter(q=>q.text&&(q.correct===null||q.correct===undefined||!Number.isFinite(Number(q.points||1))||Number(q.points||1)<=0));
        if(invalid.length){showToast('Mỗi mệnh đề Đúng/Sai cần có đáp án và điểm lớn hơn 0.','error');return;}
    }
    if(!getVisibleClassIds().includes(classId)){showToast('Bạn không có quyền giao bài ở lớp này.','error');return;}
    const existing=id==='-1'?null:assignmentsData.find(x=>x.id===id);
    if(id!=='-1'&&(!existing||(!isSuperAdmin()&&existing.teacherCode!==currentUser.teacherCode))){showToast('Bạn chỉ sửa được bài do chính mình tạo hoặc được cấp quyền quản trị.','error');return;}
    const assignmentId=id==='-1'?'ASG_'+Date.now():id;
    const ownerClass=getClassById(classId);
    if(typeInfo.short){
        const invalid=(window.hvShortAnswerList||[]).filter(q=>q.text&&(!Number.isFinite(Number(q.points||1))||Number(q.points||1)<=0));
        if(invalid.length){showToast('Mỗi câu trả lời ngắn cần có điểm lớn hơn 0.','error');return;}
    }
    const newAttachments=await hvPersistAssignmentAttachments(pendingAssignmentAttachments,classId,assignmentId).catch(err=>{showToast('Không tải được tệp lên kho riêng tư: '+err.message,'error');return null;});
    if(newAttachments===null)return;
    // Inline images live in private source storage and are referenced by ID; they are
    // deliberately never appended to attachments / the student attachment gallery.
    const refsInQuestions=new Set();
    const scanInlineRefs=v=>{const re=/\[img:\$([^$]+)\$\]/gi;let m;while((m=re.exec(String(v||'')))!==null)refsInQuestions.add(String(m[1]));};
    const mcqImageText=(mcqList||[]).flatMap(q=>[q.text,q.sharedContext,q.shared_context,...(q.options||[]).map(o=>typeof o==='string'?o:(o&&((o.content||o.text||o.value)||'')))]);
    const tfImageText=(tfList||[]).flatMap(q=>[q.text,q.parentText,q.sharedContext,q.shared_context]);
    const shortImageText=(window.hvShortAnswerList||[]).flatMap(q=>[q.text,q.sharedContext,q.shared_context]);
    [...mcqImageText,...tfImageText,...shortImageText,readingPassage,description].forEach(scanInlineRefs);
    const inlineItems=(hvAssignmentInlineImages||[]).filter(im=>refsInQuestions.has(String(im.id))&&!/\.wmf$/i.test(String(im.name||''))&&!/wmf/i.test(String(im.mime||''))).map(im=>({name:im.name||('Hình '+im.id),type:im.mime||'image/png',size:im.size||0,dataUrl:im.dataUrl,parserImageId:im.id,isParserInlineImage:true}));
    const savedInline=await hvPersistAssignmentAttachments(inlineItems,classId,assignmentId).catch(err=>{showToast('Không lưu được ảnh nội tuyến của đề: '+err.message,'error');return null;});
    if(savedInline===null)return;
    const existingConfig=existing&&(existing.examConfig||existing.exam_config)||{};
    const existingSourceImages=[...(Array.isArray(existing&&existing.sourceImages)?existing.sourceImages:[]),...(Array.isArray(existingConfig.sourceImages)?existingConfig.sourceImages:[])];
    const parserSourceImages=(Array.isArray(hvAssignmentSourceImages)?hvAssignmentSourceImages:[]).filter(im=>im&&im.id);
    const sourceImageRefs=Object.assign({},existingConfig.sourceImageRefs||{},existing&&existing.sourceImageRefs||{});
    existingSourceImages.concat(parserSourceImages).forEach(im=>{const imageId=String(im&& (im.id||im.parserImageId||im.sourceId)||'');if(imageId&&(im.path||im.url||im.src))sourceImageRefs[imageId]=im.path?String(im.path):{bucket:String(im.bucket||'assessment-files'),url:String(im.url||im.src||'')};});
    savedInline.filter(a=>a.parserImageId&&(a.path||a.url)).forEach(a=>{sourceImageRefs[String(a.parserImageId)]=a.path?String(a.path):{bucket:String(a.bucket||'assessment-files'),url:String(a.url||'')};});
    const savedInlineSources=savedInline.filter(a=>a.parserImageId&&(a.path||a.url)).map(a=>({id:String(a.parserImageId),parserImageId:String(a.parserImageId),bucket:String(a.bucket||'assessment-files'),path:a.path?String(a.path):undefined,url:a.url?String(a.url):undefined,name:String(a.name||''),type:String(a.type||''),size:Number(a.size)||0}));
    const sourceImagesById=new Map();
    existingSourceImages.concat(parserSourceImages,savedInlineSources).forEach(im=>{
        const imageId=String(im&& (im.id||im.parserImageId||im.sourceId)||'');if(!imageId)return;
        const name=String(im.name||im.path||''),type=String(im.type||im.mime||''),isWmf=/\.wmf(?:$|[?#])/i.test(name)||/wmf/i.test(type),mathLatex=String(im.mathLatex||'').trim(),url=String(im.url||im.src||''),data=String(im.dataUrl||'');
        const hasUrl=/^https?:\/\//i.test(url),hasData=/^data:image\//i.test(data),hasPath=!!String(im.path||'');
        if(isWmf&&!mathLatex&&!hasUrl&&!hasData)return;
        if(!mathLatex&&!hasUrl&&!hasData&&!hasPath)return;
        sourceImagesById.set(imageId,Object.assign({},sourceImagesById.get(imageId)||{},im,{id:imageId,parserImageId:String(im.parserImageId||imageId),bucket:String(im.bucket||'assessment-files'),type:type,mathLatex:mathLatex||undefined}));
    });
    const sourceImages=Array.from(sourceImagesById.values());
    const mathLatexById=hvAssignmentMathImageMap(sourceImages);
    const shortList=(window.hvShortAnswerList||[]).filter(q=>q.text).map(q=>{const {correctAnswer,answer,...publicQuestion}=q;return {...publicQuestion,points:Math.max(.25,Math.min(10,Number(q.points)||1))};});
    const savedQuestions=hvAssignmentReplaceMathImageTokens(hvExamBuildAssignmentQuestions(),mathLatexById);
    const savedMcqs=hvAssignmentReplaceMathImageTokens(typeInfo.mcq?mcqList.filter(q=>q.text).map(q=>({...q,points:Math.max(.25,Math.min(10,Number(q.points)||1))})):[],mathLatexById);
    const savedTfs=hvAssignmentReplaceMathImageTokens(typeInfo.tf?tfList.filter(q=>q.text).map(q=>({...q,points:Math.max(.25,Math.min(10,Number(q.points)||1))})):[],mathLatexById);
    const savedShortAnswers=hvAssignmentReplaceMathImageTokens(typeInfo.short?shortList:[],mathLatexById);
    const obj={title,type,classId,topic,description,questions:savedQuestions,answerKey:hvExamPackShortAnswerKeys(answerKey,window.hvShortAnswerList||[]),rubricGuide,readingPassage,deadline:hvToInstant(date,time),dlv:2,timeLimit:Math.max(0,Math.min(300,parseInt((document.getElementById('assignmentTimeLimit')||{}).value)||0)),allowLate,mcqs:savedMcqs,tfs:savedTfs,shortAnswers:savedShortAnswers,attachments:newAttachments,sourceImageRefs,sourceImages,examConfig:{timeLimit:Math.max(0,Math.min(300,parseInt((document.getElementById('assignmentTimeLimit')||{}).value)||0)),allowLate:!!allowLate,sourceImages:sourceImages,sourceImageRefs:sourceImageRefs,...(typeof window.hvExamWorkflowReadForm==='function'?window.hvExamWorkflowReadForm():{})}};
    let full;
    if(id==='-1'){obj.id=assignmentId;obj.createdAt=new Date(hvNow()).toISOString();obj.createdBy=currentUser.name;obj.teacherCode=String(currentUser.teacherCode||'').trim();if(!obj.teacherCode){showToast('Không xác định được mã giáo viên tạo bài.','error');return;}full=obj;}
    else full={...existing,...obj,teacherCode:existing.teacherCode,createdBy:existing.createdBy};
    const cloudFull=hvSanitizeAssignmentCloudPayload(full);
    const cloudRow=SupabaseDB.row.assignments(cloudFull);
    const payloadText=JSON.stringify(cloudRow);
    const payloadBytes=typeof TextEncoder!=='undefined'?new TextEncoder().encode(payloadText).length:payloadText.length;
    if(payloadBytes>850000){console.error('[PhysicsHub] Assignment payload rejected: too large',{id:assignmentId,classId,type,bytes:payloadBytes});showToast('Bài giao quá lớn ('+Math.ceil(payloadBytes/1024)+' KB). Hãy bỏ dữ liệu thô/ảnh nguồn khỏi nội dung trước khi giao.','error');return;}
    if(!SupabaseDB.ready())return;
    try{
        await SupabaseDB.upsert('assignments',cloudRow);
        console.info('[PhysicsHub] Assignment upserted to Supabase',{id:assignmentId,classId,type,bytes:payloadBytes,mcqCount:cloudFull.mcqs.length,tfCount:cloudFull.tfs.length,shortCount:cloudFull.shortAnswers.length,questionCount:(cloudFull.questions||[]).length,attachmentCount:cloudFull.attachments.length});
    }catch(err){
        console.error('[PhysicsHub] Assignment publish failed',{id:assignmentId,classId,type,bytes:payloadBytes},err);
        showToast('Giao bài thất bại — Supabase không ghi được: '+String(err&&err.message||err).slice(0,220),'error');
        try{showCloudStatus('Không thể xuất bản bài giao lên Supabase.','error');}catch(_){}
        return;
    }
    if(id==='-1')assignmentsData.unshift(cloudFull);else{const i=assignmentsData.findIndex(x=>x.id===id);if(i!==-1)assignmentsData[i]=cloudFull;}
    pendingAssignmentAttachments=cloudFull.attachments.slice();try{saveLocalData();}catch(cacheError){console.warn('[PhysicsHub] Assignment saved remotely but local cache update failed',cacheError);}
    try{broadcastRT('assignment_new',{id:assignmentId,classId});}catch(rtError){console.warn('[PhysicsHub] Assignment broadcast fallback',rtError);}
    try{Promise.resolve(window.hvSendAssignmentRealtime&&window.hvSendAssignmentRealtime('assignment-published',{id:assignmentId,classId,type,createdAt:cloudFull.createdAt})).catch(rtError=>console.warn('[PhysicsHub] Assignment Realtime broadcast failed; student view polling remains active',rtError));}catch(rtError){console.warn('[PhysicsHub] Assignment Realtime broadcast failed',rtError);}
    try{window.hvClearAssignmentDraft&&window.hvClearAssignmentDraft(id==='-1'?'new':id);}catch(_){}
    closeAssignmentModal();
    if(isTeacherRole())renderAssignments();else renderStudentAssignmentsFiltered();
    showToast('Đã giao bài lên Supabase thành công cho lớp '+(getClassById(classId)?.name||classId)+'!','success');
}

function deleteAssignment(id){showConfirm('Xóa bài tập?','Bài tập sẽ bị xóa.',async()=>{const ok=await SupabaseDB.commit(()=>SupabaseDB.remove('assignments','id',id));if(!ok)return;assignmentsData=assignmentsData.filter(x=>x.id!==id);saveLocalData();renderAssignments();showToast('Đã xóa!','success');});}


/* 6.2.5.58 — Student assignment refresh fallback. Postgres Changes may be unavailable
   to a learner session because row-level access is granted through the sanitized view.
   Always refresh from that same safe view; never query the teacher-only assignments table. */
var hvStudentAssignmentRefreshBusy=false,hvStudentAssignmentRefreshError='',hvStudentAssignmentRefreshErrorAt=0;
var hvStudentAssignmentAccessIssue='',hvStudentAssignmentAccessCache={userId:'',checkedAt:0,issue:''};
// Student list state is populated only by SELECT from the sanitized Supabase view.
// Local assignmentsData is never used to render a student list after a cloud read fails.
var hvStudentAssignmentCloudRows=[],hvStudentAssignmentCloudClassId='',hvStudentAssignmentCloudStatus='idle',hvStudentAssignmentCloudError='';
// Shared state bridge used by the multi-class auth/runtime after a class join or cloud pull.
// Keep the student feed sourced only from the answer-sanitized Supabase view.
window.hvSetStudentAssignmentCloudState=function(classId,status,rows,err){
    hvStudentAssignmentCloudClassId=String(classId||'');
    hvStudentAssignmentCloudStatus=String(status||'loaded');
    if(Array.isArray(rows))hvStudentAssignmentCloudRows=rows;
    hvStudentAssignmentCloudError=String(err||'');
    if(status==='loaded')hvStudentAssignmentAccessIssue='';
};
async function hvCheckStudentAssignmentAccess(force){
    if(!currentUser||currentUser.role!=='student')return '';
    const authId=String(currentUser.authId||'').trim();
    if(!authId)return 'Phiên học sinh hiện tại chưa liên kết với Supabase Auth. Hãy đăng xuất rồi đăng nhập lại.';
    const expectedClassId=String(currentClassIdForUser||currentUser.classId||'').trim();
    const userId=authId+'|'+expectedClassId;
    if(!SupabaseDB||!SupabaseDB.client||!SupabaseDB.client.auth||typeof SupabaseDB.client.auth.getSession!=='function')return 'Không xác minh được phiên Supabase Auth. Hãy tải lại trang và đăng nhập lại nếu thông báo còn xuất hiện.';
    if(!force&&hvStudentAssignmentAccessCache.userId===userId&&Date.now()-hvStudentAssignmentAccessCache.checkedAt<45000)return hvStudentAssignmentAccessCache.issue;
    let issue='';
    try{
        const sessionResult=await SupabaseDB.client.auth.getSession();
        if(sessionResult&&sessionResult.error)throw sessionResult.error;
        const authUser=sessionResult&&sessionResult.data&&sessionResult.data.session&&sessionResult.data.session.user;
        if(!authUser||String(authUser.id)!==authId)issue='Phiên Supabase Auth trên thiết bị đã hết hạn hoặc không khớp tài khoản đang mở. Hãy đăng xuất rồi đăng nhập lại.';
        else{
            const profileResult=await SupabaseDB.client.from('profiles').select('id,role,class_id').eq('id',authId).maybeSingle();
            if(profileResult.error)throw profileResult.error;
            const profile=profileResult.data;
            if(!profile||String(profile.role||'').toLowerCase()!=='student')issue='Không tìm thấy hồ sơ học sinh hợp lệ trên Cloud. Hãy đăng nhập lại hoặc báo quản trị viên kiểm tra tài khoản.';
            else if(expectedClassId){
                // A profile has only one legacy class_id. Active class_memberships is authoritative
                // for additional classes and must not be rejected merely because the legacy pointer differs.
                const membershipResult=await SupabaseDB.client.from('class_memberships')
                    .select('class_id').eq('auth_id',authId).eq('class_id',expectedClassId).eq('status','active').limit(1);
                if(membershipResult.error)throw membershipResult.error;
                const hasMembership=Array.isArray(membershipResult.data)&&membershipResult.data.some(function(row){return String(row.class_id||'')===expectedClassId;});
                const legacyMatch=String(profile.class_id||'')===expectedClassId;
                if(!hasMembership&&!legacyMatch)issue='Tài khoản chưa tham gia lớp đang chọn hoặc membership trên Cloud không còn hiệu lực. Hãy quay lại mục Các lớp để tham gia lớp, hoặc chọn lớp khác.';
            }
        }
    }catch(err){
        issue='Không xác minh được membership lớp trên Supabase: '+String(err&&err.message||err).slice(0,150);
        console.warn('[PhysicsHub] Student assignment access check failed',err);
    }
    hvStudentAssignmentAccessCache={userId,checkedAt:Date.now(),issue};
    return issue;
}
function hvRenderStudentAssignmentAccessNotice(){
    const grid=document.getElementById('assignmentsGrid');if(!grid||!hvStudentAssignmentAccessIssue)return;
    grid.innerHTML='<div class="col-span-full glass-card rounded-3xl p-7 text-center border border-amber-300"><i class="fa-solid fa-user-lock text-amber-600 text-2xl"></i><h3 class="font-black mt-3">Tài khoản chưa đọc được bài tập của lớp</h3><p class="text-sm text-ink-600 mt-2">'+escapeHtml(hvStudentAssignmentAccessIssue)+'</p><button type="button" class="btn-primary mt-4 px-4 py-2 rounded-xl" onclick="hvRefreshStudentAssignmentsFromCloud(true)">Kiểm tra lại kết nối</button></div>';
}
(function hvWrapStudentAssignmentRenderer(){
    if(window.__hvStudentAssignmentRenderWrapped)return;
    const original=window.renderStudentAssignmentsFiltered;
    if(typeof original!=='function')return;
    window.renderStudentAssignmentsFiltered=function(){
        if(currentUser&&currentUser.role==='student'){
            const classId=String(currentClassIdForUser||currentUser.classId||'');
            const grid=document.getElementById('assignmentsGrid');
            if(!grid)return;
            const memberships=Array.isArray(currentUser.classMemberships)?currentUser.classMemberships:[];
            if(!memberships.length||!classId){
                grid.innerHTML='<div class="col-span-full glass-card rounded-3xl p-8 text-center border border-cyan-100"><i class="fa-solid fa-school text-cyan-600 text-2xl"></i><h3 class="font-black mt-3">Em chưa tham gia lớp nào — vào mục Các lớp để nhập mã lớp</h3><p class="text-xs text-ink-500 mt-2">Nhập mã lớp do giáo viên cung cấp để xem bài tập.</p><button type="button" class="btn-primary mt-4 px-4 py-2 rounded-xl" onclick="switchTab(\'my-classes\')">Các lớp</button></div>';
                return;
            }
            if(hvStudentAssignmentAccessIssue){
                hvRenderStudentAssignmentAccessNotice();
                return;
            }
            if(!window.__hvMultiClassStudentSyncActive && (hvStudentAssignmentCloudClassId!==classId || hvStudentAssignmentCloudStatus==='idle' || hvStudentAssignmentCloudStatus==='loading')){
                grid.innerHTML='<div class="col-span-full glass-card rounded-3xl p-10 text-center"><i class="fa-solid fa-circle-notch fa-spin text-cyan-600 text-2xl"></i><h3 class="font-bold mt-3">Đang tải bài tập từ Supabase…</h3><p class="text-xs text-ink-500 mt-1">Danh sách được truy vấn trực tiếp theo lớp của em.</p></div>';
                return;
            }
            if(hvStudentAssignmentCloudStatus==='error'){
                grid.innerHTML='<div class="col-span-full glass-card rounded-3xl p-8 text-center border border-rose-200"><i class="fa-solid fa-cloud-circle-exclamation text-rose-600 text-2xl"></i><h3 class="font-bold mt-3">Không tải được bài tập trên Cloud</h3><p class="text-xs text-rose-700 mt-2">'+escapeHtml(hvStudentAssignmentCloudError||'Truy vấn Supabase thất bại.')+'</p><button type="button" class="btn-primary mt-4 px-4 py-2 rounded-xl" onclick="hvRefreshStudentAssignmentsFromCloud(true)">Thử tải lại</button></div>';
                return;
            }
            if(hvStudentAssignmentCloudStatus==='refreshing' && !hvStudentAssignmentCloudRows.length){
                grid.innerHTML='<div class="col-span-full glass-card rounded-3xl p-10 text-center"><i class="fa-solid fa-circle-notch fa-spin text-cyan-600 text-2xl"></i><h3 class="font-bold mt-3">Đang cập nhật bài tập từ Supabase…</h3></div>';
                return;
            }
            // Replace the shared in-memory student slice only after a successful cloud SELECT.
            assignmentsData=assignmentsData.filter(function(a){return String(a.classId||'')!==classId;}).concat(hvStudentAssignmentCloudRows);
        }
        const result=original.apply(this,arguments);
        if(currentUser&&currentUser.role==='student'&&hvStudentAssignmentCloudStatus==='refreshing'){
            const grid=document.getElementById('assignmentsGrid');
            if(grid){const note=document.createElement('p');note.className='col-span-full text-[10px] text-cyan-700 text-right';note.textContent='Đang kiểm tra dữ liệu mới nhất trên Supabase…';grid.prepend(note);}
        }
        hvRenderStudentAssignmentAccessNotice();
        return result;
    };
    window.__hvStudentAssignmentRenderWrapped=true;
})();
async function hvRefreshStudentAssignmentsFromCloud(force){
    if(!currentUser||currentUser.role!=='student'||!SupabaseDB||typeof SupabaseDB.syncTable!=='function')return false;
    const panel=document.getElementById('tab-assignments');
    if(!force&&panel&&panel.classList.contains('hidden'))return false;
    if(hvStudentAssignmentRefreshBusy)return false;
    if(typeof navigator!=='undefined'&&navigator.onLine===false){
        hvStudentAssignmentCloudClassId=String(currentClassIdForUser||currentUser.classId||'');
        hvStudentAssignmentCloudStatus='error';
        hvStudentAssignmentCloudError='Thiết bị đang ngoại tuyến. Danh sách bài tập không được thay bằng dữ liệu local; hãy kết nối Internet và tải lại.';
        if(typeof renderStudentAssignmentsFiltered==='function')renderStudentAssignmentsFiltered();
        if(typeof showToast==='function')showToast(hvStudentAssignmentCloudError,'error');
        return false;
    }
    hvStudentAssignmentRefreshBusy=true;
    try{
        const accessIssue=await hvCheckStudentAssignmentAccess(!!force);
        if(accessIssue){
            hvStudentAssignmentAccessIssue=accessIssue;
            hvStudentAssignmentCloudClassId=String(currentClassIdForUser||currentUser.classId||'');
            hvStudentAssignmentCloudStatus='error';
            hvStudentAssignmentCloudError=accessIssue;
            hvRenderStudentAssignmentAccessNotice();
            const signature='ACCESS:'+accessIssue;
            if(signature!==hvStudentAssignmentRefreshError||Date.now()-hvStudentAssignmentRefreshErrorAt>60000){hvStudentAssignmentRefreshError=signature;hvStudentAssignmentRefreshErrorAt=Date.now();if(typeof showToast==='function')showToast(accessIssue.slice(0,210),'error');}
            return false;
        }
        hvStudentAssignmentAccessIssue='';
        const classId=String(currentClassIdForUser||currentUser.classId||'').trim();
        if(!classId)throw new Error('Học sinh chưa chọn lớp để tải bài tập.');
        if(typeof SupabaseDB.loadStudentAssignments!=='function')throw new Error('Core chưa có hàm SELECT bài tập trực tiếp từ Supabase.');
        hvStudentAssignmentCloudClassId=classId;
        hvStudentAssignmentCloudStatus=hvStudentAssignmentCloudRows.length?'refreshing':'loading';
        hvStudentAssignmentCloudError='';
        if(typeof renderStudentAssignmentsFiltered==='function')renderStudentAssignmentsFiltered();
        const rawRows=await SupabaseDB.loadStudentAssignments(classId);
        const cloudRows=rawRows.map(function(row){
            return Object.assign({},row.data||{},{
                id:row.id,title:row.title,topic:row.topic,type:row.type,assignmentType:row.assignment_type||row.type,
                classId:row.class_id,teacherCode:row.teacher_code,deadline:row.deadline,
                attachments:row.attachments||[],createdBy:row.created_by,createdAt:row.created_at,
                questions:Array.isArray(row.questions)?row.questions:((row.data&&Array.isArray(row.data.questions))?row.data.questions:[]),
                examConfig:row.exam_config||(row.data&&row.data.examConfig)||{},
                sourceImages:(row.exam_config&&Array.isArray(row.exam_config.sourceImages)?row.exam_config.sourceImages:(row.data&&Array.isArray(row.data.sourceImages)?row.data.sourceImages:[])),
                sourceImageRefs:(row.exam_config&&row.exam_config.sourceImageRefs)||(row.data&&row.data.sourceImageRefs)||{}
            });
        });
        hvStudentAssignmentCloudRows=cloudRows;
        hvStudentAssignmentCloudClassId=classId;
        hvStudentAssignmentCloudStatus='loaded';
        hvStudentAssignmentCloudError='';
        hvStudentAssignmentRefreshError='';
        assignmentsData=assignmentsData.filter(function(a){return String(a.classId||'')!==classId;}).concat(cloudRows);
        if(typeof renderStudentAssignmentsFiltered==='function')renderStudentAssignmentsFiltered();
        return true;
    }catch(err){
        console.error('[PhysicsHub] Student assignment refresh exception',err);
        hvStudentAssignmentCloudClassId=String(currentClassIdForUser||currentUser&&currentUser.classId||'');
        hvStudentAssignmentCloudStatus='error';
        hvStudentAssignmentCloudError=String(err&&err.message||err);
        if(typeof renderStudentAssignmentsFiltered==='function')renderStudentAssignmentsFiltered();
        if(Date.now()-hvStudentAssignmentRefreshErrorAt>60000){hvStudentAssignmentRefreshErrorAt=Date.now();if(typeof showToast==='function')showToast('Lỗi tải bài tập từ Supabase: '+String(err&&err.message||err).slice(0,180),'error');}
        return false;
    }finally{hvStudentAssignmentRefreshBusy=false;}
}
(function hvInstallStudentAssignmentRefresh(){
    if(window.__hvStudentAssignmentRefreshInstalled)return;
    window.__hvStudentAssignmentRefreshInstalled=true;
    setInterval(function(){
        if(document.hidden||!currentUser||currentUser.role!=='student')return;
        hvRefreshStudentAssignmentsFromCloud(false);
    },10000);
    document.addEventListener('visibilitychange',function(){if(!document.hidden)hvRefreshStudentAssignmentsFromCloud(true);});
    window.addEventListener('focus',function(){hvRefreshStudentAssignmentsFromCloud(true);},{passive:true});
    window.addEventListener('online',function(){hvRefreshStudentAssignmentsFromCloud(true);},{passive:true});
    if(window.currentUser&&window.currentUser.role==='student'){
        setTimeout(function(){hvRefreshStudentAssignmentsFromCloud(true);},0);
    }
})();


/* 6.2.5.15 — Restore the 6.2.5.13 two-column parser workspace in its own tab. */
var hvExamImportTabParams = new URLSearchParams(window.location.search || '');
var hvExamImportTabChild = hvExamImportTabParams.get('hvExamImportTab') === '1';
var hvExamImportTabToken = hvExamImportTabParams.get('hvExamImportToken') || '';
var hvExamImportTabWindow = null;
var hvExamImportTabReady = false;
var hvExamImportTabPending = null;
var hvExamImportTabLaunchAttempted = false;
function hvExamImportApplyFullscreen(root){
    if(!root)return;
    let style=document.getElementById('hvExamImportFullscreenStyle');
    if(!style){style=document.createElement('style');style.id='hvExamImportFullscreenStyle';document.head.appendChild(style);}
    style.textContent=`
      #hvExamImportWorkspace{position:fixed!important;inset:0!important;z-index:2147483000!important;padding:0!important;margin:0!important;background:#f8fbfd!important;display:flex!important;align-items:stretch!important;justify-content:stretch!important;backdrop-filter:none!important}
      #hvExamImportWorkspace.hidden{display:none!important}
      #hvExamImportWorkspace .hv-import-shell{width:100vw!important;max-width:none!important;height:100vh!important;height:100dvh!important;max-height:none!important;border-radius:0!important;box-shadow:none!important}
      #hvExamImportWorkspace .hv-import-mobile-tabs{display:none!important}
      #hvExamImportWorkspace .hv-import-columns{display:grid!important;grid-template-columns:minmax(280px,1.22fr) minmax(280px,.78fr)!important;grid-auto-flow:column!important;gap:0!important;flex:1 1 auto!important;min-height:0!important;overflow:auto!important;position:relative!important}
      #hvExamImportWorkspace .hv-import-pane,#hvExamImportWorkspace .hv-import-source{display:block!important;position:relative!important;min-width:280px!important;min-height:0!important;height:auto!important;max-height:none!important;overflow:auto!important;border:0!important}
      #hvExamImportWorkspace .hv-import-pane{border-right:1px solid #dce8ed!important}
      #hvExamImportWorkspace .hv-import-source{background:#eef4f7!important}
      #hvExamImportWorkspace .hv-import-head{padding:12px 18px!important;flex:none!important}
      #hvExamImportWorkspace .hv-import-foot{display:flex!important;flex:none!important;padding:10px 14px!important}
      #hvExamImportWorkspace .hv-import-foot p{max-width:58%!important;margin:0!important}
      #hvExamImportWorkspace .hv-import-foot>div{display:flex!important;grid-template-columns:none!important}
      @media(max-width:760px){
        #hvExamImportWorkspace .hv-import-columns{display:grid!important;grid-template-columns:minmax(280px,1.22fr) minmax(280px,.78fr)!important;overflow-x:auto!important;overflow-y:hidden!important}
        #hvExamImportWorkspace .hv-import-pane,#hvExamImportWorkspace .hv-import-source{display:block!important;height:100%!important;min-width:280px!important;max-height:none!important}
        #hvExamImportWorkspace .hv-import-foot{display:flex!important;padding:8px!important}
        #hvExamImportWorkspace .hv-import-foot p{max-width:48%!important;font-size:9px!important}
        #hvExamImportWorkspace .hv-import-foot>div{display:flex!important;gap:5px!important}
        #hvExamImportWorkspace .hv-import-secondary,#hvExamImportWorkspace .hv-import-primary{padding:8px 7px!important;font-size:9px!important}
      }
    `;
    root.classList.remove('hidden');
}
function hvExamImportMakeTransfer(parsed){
    return {parsed:parsed||window.hvLastParsedExam||null,source:hvAssignmentSourceRaw||'',tables:hvAssignmentSourceTables||[],images:hvAssignmentSourceImages||[],warnings:hvAssignmentSourceWarnings||[],ast:hvAssignmentSourceAST||null};
}
function hvExamImportSendPending(){
    if(!hvExamImportTabWindow||hvExamImportTabWindow.closed||!hvExamImportTabReady||!hvExamImportTabPending)return false;
    try{hvExamImportTabWindow.postMessage({type:'HV_EXAM_IMPORT_TRANSFER',token:hvExamImportTabToken,payload:hvExamImportTabPending},window.location.origin);return true;}catch(_){return false;}
}
function hvExamImportLaunchTab(){
    if(hvExamImportTabChild||hvExamImportTabLaunchAttempted)return hvExamImportTabWindow;
    hvExamImportTabLaunchAttempted=true;
    try{
        const url=new URL(window.location.href);hvExamImportTabToken='hv'+Date.now().toString(36)+Math.random().toString(36).slice(2,10);
        url.searchParams.set('hvExamImportTab','1');url.searchParams.set('hvExamImportToken',hvExamImportTabToken);
        hvExamImportTabWindow=window.open(url.toString(),'_blank');
        if(hvExamImportTabWindow)try{hvExamImportTabWindow.focus();}catch(_){}
    }catch(_){hvExamImportTabWindow=null;}
    return hvExamImportTabWindow;
}
window.addEventListener('message',function(event){
    if(event.origin!==window.location.origin||!event.data)return;
    if(!hvExamImportTabChild&&event.data.type==='HV_EXAM_IMPORT_READY'&&event.source===hvExamImportTabWindow&&event.data.token===hvExamImportTabToken){
        hvExamImportTabReady=true;hvExamImportSendPending();return;
    }
    if(hvExamImportTabChild&&event.source===window.opener&&event.data.type==='HV_EXAM_IMPORT_TRANSFER'&&event.data.token===hvExamImportTabToken){
        const payload=event.data.payload;if(!payload||!payload.parsed)return;
        let tries=0;const boot=()=>{
            tries++;
            if(typeof openAddAssignmentModal!=='function'||typeof hvApplyParsedQuestions!=='function'||typeof isTeacherRole!=='function'||!window.currentUser||!isTeacherRole()){
                if(tries<80)return setTimeout(boot,250);
                showToast('Tab biên tập chưa nhận được phiên giáo viên. Hãy đăng nhập lại rồi mở lại đề.','error');return;
            }
            try{
                openAddAssignmentModal();
                hvAssignmentSourceRaw=String(payload.source||'');hvAssignmentSourceTables=Array.isArray(payload.tables)?payload.tables:[];hvAssignmentSourceImages=Array.isArray(payload.images)?payload.images:[];hvAssignmentInlineImages=hvAssignmentSourceImages.filter(im=>im&&im.id&&im.dataUrl&&!im.mathLatex);hvAssignmentSourceWarnings=Array.isArray(payload.warnings)?payload.warnings:[];
                hvAssignmentSourceAST=payload.ast||payload.parsed.ast||{type:'exam-document',format:'mixed',blocks:[],metadata:{}};
                hvApplyParsedQuestions(payload.parsed);
                hvOpenExamImportWorkspace(payload.parsed);
                showToast('Đã khôi phục đề và đáp án vào Split-Screen 2 cột.','success');
                try{const clean=new URL(window.location.href);clean.searchParams.delete('hvExamImportTab');clean.searchParams.delete('hvExamImportToken');history.replaceState({},'',clean);}catch(_){}
            }catch(err){showToast('Không nạp được đề vào tab biên tập: '+(err&&err.message||err),'error');}
        };
        boot();
    }
});
if(hvExamImportTabChild){
    const announce=()=>{try{if(window.opener&&!window.opener.closed)window.opener.postMessage({type:'HV_EXAM_IMPORT_READY',token:hvExamImportTabToken},window.location.origin);}catch(_){};};
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',announce,{once:true});else setTimeout(announce,0);
}

// Open the tab synchronously from the file-input change gesture, before extraction awaits.
var hvExamImportOriginalSelect=handleAssignmentSourceSelect;
handleAssignmentSourceSelect=function(event){
    if(!hvExamImportTabChild)hvExamImportLaunchTab();
    return hvExamImportOriginalSelect.apply(this,arguments);
};
var hvExamImportOriginalOpen=hvOpenExamImportWorkspace;
hvOpenExamImportWorkspace=function(parsed){
    if(!hvExamImportTabChild&&hvExamImportTabWindow&&!hvExamImportTabWindow.closed){
        hvExamImportTabPending=hvExamImportMakeTransfer(parsed);
        hvExamImportSendPending();
        try{closeAssignmentModal();}catch(_){}
        showToast('Đã chuyển đề sang tab riêng với Split-Screen 2 cột.','success');
        // If the browser opened the tab but it never announces readiness, show the
        // exact same two-column workspace in this tab rather than leaving a dead end.
        const token=hvExamImportTabToken;
        setTimeout(()=>{
            if(token===hvExamImportTabToken&&!hvExamImportTabReady&&hvExamImportTabPending){
                const root=hvExamImportOriginalOpen(parsed);hvExamImportApplyFullscreen(root||document.getElementById('hvExamImportWorkspace'));
                hvExamImportTabPending=null;showToast('Tab mới chưa sẵn sàng; đã mở Split-Screen 2 cột ngay tại trang này.','warning');
            }
        },18000);
        return null;
    }
    const result=hvExamImportOriginalOpen.apply(this,arguments);
    hvExamImportApplyFullscreen(document.getElementById('hvExamImportWorkspace'));
    return result;
};

/* 6.2.5.56 — Auth-scoped teacher draft recovery and 10-point balance helper. */
(function hvInstallTeacherDraftAndPointsTools(){
    if(window.__HV_TEACHER_DRAFT_TOOLS_6255)return;window.__HV_TEACHER_DRAFT_TOOLS_6255=true;
    var draftTimer=null,draftInstalled=false;
    function authId(){var u=window.currentUser||{};return String(u.authId||u.auth_id||u.id||'').trim();}
    function draftKey(target){var uid=authId();return uid?'hv_assignment_draft_'+uid+'_'+String(target||'new') : '';}
    function currentTarget(){var el=document.getElementById('assignmentEditId');var id=el?String(el.value||'-1'):'-1';return id==='-1'?'new':id;}
    function safeClone(value){try{return JSON.parse(JSON.stringify(value));}catch(_){return null;}}
    function getFields(){var out={};['assignmentTitle','assignmentType','assignmentClass','assignmentTopic','assignmentDescription','assignmentAnswerKey','assignmentRubricGuide','assignmentReadingPassage','assignmentDate','assignmentTime','assignmentTimeLimit','assignmentStartTime','assignmentEndTime','assignmentMaxAttempts','assignmentAutoSubmitViolations','assignmentAttemptScoreMode','assignmentShowScoreMode','assignmentShowAnswerMode','assignmentAnswerThreshold','assignmentMcqScoringMode','assignmentTfScoringMode'].forEach(function(id){var el=document.getElementById(id);if(el)out[id]=el.value;});['assignmentNotify','assignmentHideWrongAnswerKey','assignmentShuffleQuestions','assignmentShuffleOptions'].forEach(function(id){var el=document.getElementById(id);if(el)out[id]=!!el.checked;});return out;}
    function draftImageRefs(data){var text=JSON.stringify([data.mcqs,data.tfs,data.shorts,data.parsedQuestions,data.sourceRaw||'']);return new Set(Array.from(text.matchAll(/\[img:\$([^$]+)\$\]/gi),m=>m[1]));}
    function draftImages(data){var refs=draftImageRefs(data),all=[].concat(window.hvAssignmentSourceImages||[],window.hvAssignmentInlineImages||[]),seen=new Set(),out=[];all.forEach(function(im){var id=String(im&&(im.id||im.parserImageId)||'');if(!id||!refs.has(id)||seen.has(id))return;seen.add(id);out.push({id:id,parserImageId:id,name:String(im.name||'image'),mime:String(im.mime||im.type||'image/webp'),type:String(im.type||im.mime||'image/webp'),size:Number(im.size)||0,dataUrl:String(im.dataUrl||'')});});return out;}
    window.hvScheduleAssignmentDraftSave=function(){if(draftTimer)clearTimeout(draftTimer);draftTimer=setTimeout(function(){try{var key=draftKey(currentTarget());if(!key)return;var data={version:2,savedAt:Date.now(),target:currentTarget(),fields:getFields(),mcqs:safeClone(typeof mcqList!=='undefined'?mcqList:[])||[],tfs:safeClone(typeof tfList!=='undefined'?tfList:[])||[],shorts:safeClone(window.hvShortAnswerList||[])||[],sourceRaw:String(hvAssignmentSourceRaw||'').slice(0,260000),parsedQuestions:safeClone((window.hvLastParsedExam&&window.hvLastParsedExam.questions)||[])||[],examConfig:window.hvExamWorkflowReadForm?window.hvExamWorkflowReadForm():{}};data.images=draftImages(data);var json=JSON.stringify(data);if(json.length>1900000){data.sourceRaw=data.sourceRaw.slice(0,90000);json=JSON.stringify(data);}if(json.length>3500000){data.images=(data.images||[]).map(function(im){return Object.assign({},im,{dataUrl:''});});json=JSON.stringify(data);var status=document.getElementById('hvDraftTeacherStatus');if(status)status.textContent='Đã lưu nội dung nháp; ảnh vượt giới hạn bộ nhớ trình duyệt nên cần chèn lại khi khôi phục.';}localStorage.setItem(key,json);var badge=document.getElementById('hvDraftTeacherStatus');if(badge&&json.length<=3500000)badge.textContent='Đã tự lưu nháp '+new Date().toLocaleTimeString('vi-VN')+' (kèm '+(data.images||[]).filter(x=>x.dataUrl).length+' ảnh)';}catch(error){console.warn('[PhysicsHub] Teacher draft could not be stored',error);var badge=document.getElementById('hvDraftTeacherStatus');if(badge)badge.textContent='Không đủ dung lượng lưu nháp. Hãy xuất bản sao đề.';}},420);};
    window.hvClearAssignmentDraft=function(target){try{var key=draftKey(target||currentTarget());if(key)localStorage.removeItem(key);}catch(_){} };
    window.hvOfferAssignmentDraftRestore=function(target){var key=draftKey(target||currentTarget());if(!key)return false;var raw='';try{raw=localStorage.getItem(key)||'';}catch(_){}if(!raw)return false;var data;try{data=JSON.parse(raw);}catch(_){return false;}if(!data||!data.fields||Date.now()-Number(data.savedAt||0)>30*86400000)return false;var yes=window.confirm('Tìm thấy bản nháp đề được tự lưu lúc '+new Date(data.savedAt).toLocaleString('vi-VN')+'. Bạn có muốn khôi phục không?');if(!yes)return false;
      Object.keys(data.fields).forEach(function(id){var el=document.getElementById(id);if(!el)return;if(['assignmentNotify','assignmentHideWrongAnswerKey','assignmentShuffleQuestions','assignmentShuffleOptions'].includes(id))el.checked=!!data.fields[id];else el.value=data.fields[id]==null?'':String(data.fields[id]);});
      try{mcqList=Array.isArray(data.mcqs)?data.mcqs:[];tfList=Array.isArray(data.tfs)?data.tfs:[];window.mcqList=mcqList;window.tfList=tfList;window.hvShortAnswerList=Array.isArray(data.shorts)?data.shorts:[];hvShortAnswerList=window.hvShortAnswerList;hvAssignmentSourceRaw=String(data.sourceRaw||'');window.hvLastParsedExam={questions:Array.isArray(data.parsedQuestions)?data.parsedQuestions:[]};window.hvAssignmentSourceImages=Array.isArray(data.images)?data.images.filter(function(im){return im&&im.id&&im.dataUrl;}):[];window.hvAssignmentInlineImages=window.hvAssignmentSourceImages.slice();hvAssignmentSourceImages=window.hvAssignmentSourceImages;hvAssignmentInlineImages=window.hvAssignmentInlineImages;}catch(error){console.warn('[PhysicsHub] Draft restore arrays failed',error);}
      var desc=document.getElementById('assignmentDescription');if(desc&&desc.value){};var sourceStatus=document.getElementById('assignmentSourceFileList');if(sourceStatus&&hvAssignmentSourceRaw)sourceStatus.textContent='Đã khôi phục nội dung nguồn đã lưu trong bản nháp.';
      if(typeof renderMCQBuilder==='function')renderMCQBuilder();if(typeof renderTFBuilder==='function')renderTFBuilder();if(typeof window.renderShortAnswerBuilder==='function')window.renderShortAnswerBuilder();if(typeof onAssignTypeChange==='function')onAssignTypeChange();if(typeof renderAssignmentAttachList==='function')renderAssignmentAttachList();if(window.hvExamWorkflowApplyForm)window.hvExamWorkflowApplyForm(data.examConfig||{});if(window.hvExamEditorRefresh)window.hvExamEditorRefresh();window.hvRefreshAssignmentPointsSummary&&window.hvRefreshAssignmentPointsSummary();if(window.hvScheduleAssignmentDraftSave)window.hvScheduleAssignmentDraftSave();showToast('Đã khôi phục bản nháp đề trên thiết bị này.','success');return true;};
    function pointGroups(items){var groups=new Map();(Array.isArray(items)?items:[]).forEach(function(item,index){var key=item&&item.parserCardKey?'card:'+item.parserCardKey:item&&Number.isInteger(item.parserSeq)?'seq:'+item.parserSeq:item&&String(item.parentText||'').trim()?'parent:'+String(item.parentText).trim():'chunk:'+Math.floor(index/4);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(item);});return Array.from(groups.values());}
    function pointSnapshot(){var mcqs=typeof mcqList!=='undefined'&&Array.isArray(mcqList)?mcqList:[],tfs=typeof tfList!=='undefined'&&Array.isArray(tfList)?tfList:[],shorts=window.hvShortAnswerList||[],parsed=window.hvLastParsedExam&&window.hvLastParsedExam.questions||[],essays=parsed.filter(function(q){return /ESSAY|LONG_ANSWER/i.test(String(q.type||q.legacyType||''));});var m=mcqs.reduce(function(a,q){return a+(Number(q.points)||1);},0),groups=pointGroups(tfs),t=groups.reduce(function(a,g){return a+Math.max.apply(null,g.map(function(q){return Number(q.points)||1;}));},0),sh=shorts.reduce(function(a,q){return a+(Number(q.points)||1);},0),e=essays.reduce(function(a,q){return a+(Number(q.points)||1);},0);return {mcq:m,tf:t,short:sh,essay:e,total:m+t+sh+e,counts:{mcq:mcqs.length,tf:groups.length,short:shorts.length,essay:essays.length},groups:groups};}
    window.hvRefreshAssignmentPointsSummary=function(){var root=document.getElementById('hvAssignmentPointsSummary');if(!root)return;var p=pointSnapshot();root.querySelector('[data-hv-points-total]').textContent=p.total.toFixed(2)+'/10 điểm';root.querySelector('[data-hv-points-detail]').textContent='TN '+p.mcq.toFixed(2)+' · Đ/S '+p.tf.toFixed(2)+' · TLN '+p.short.toFixed(2)+' · Tự luận '+p.essay.toFixed(2);root.classList.toggle('is-over',p.total>10.0001);return p;};
    window.hvBalanceAssignmentPoints10=function(){var p=pointSnapshot(),base=p.counts.mcq*.25+p.counts.tf*1+p.counts.short*.5+p.counts.essay*1;if(base<=0){showToast('Chưa có câu hỏi để cân bằng điểm.','info');return false;}var scale=10/base;var mcqs=typeof mcqList!=='undefined'?mcqList:[];mcqs.forEach(function(q){q.points=Number((.25*scale).toFixed(4));});p.groups.forEach(function(g){g.forEach(function(q){q.points=Number((1*scale).toFixed(4));});});(window.hvShortAnswerList||[]).forEach(function(q){q.points=Number((.5*scale).toFixed(4));});var parsed=window.hvLastParsedExam&&window.hvLastParsedExam.questions||[];parsed.forEach(function(q){if(/ESSAY|LONG_ANSWER/i.test(String(q.type||q.legacyType||'')))q.points=Number((scale).toFixed(4));});if(typeof renderMCQBuilder==='function')renderMCQBuilder();if(typeof renderTFBuilder==='function')renderTFBuilder();if(window.renderShortAnswerBuilder)window.renderShortAnswerBuilder();if(window.hvExamEditorRefresh)window.hvExamEditorRefresh();window.hvRefreshAssignmentPointsSummary();window.hvScheduleAssignmentDraftSave&&window.hvScheduleAssignmentDraftSave();showToast('Đã cân bằng về 10 điểm theo tỉ trọng chuẩn.','success');return true;};
    function cleanExamHTML(){
      var mcqs=typeof mcqList!=='undefined'&&Array.isArray(mcqList)?mcqList:[],tfs=typeof tfList!=='undefined'&&Array.isArray(tfList)?tfList:[],shorts=window.hvShortAnswerList||[],parsed=window.hvLastParsedExam&&window.hvLastParsedExam.questions||[],images=window.hvAssignmentSourceImages||[];
      var title=(document.getElementById('assignmentTitle')||{}).value||'Đề kiểm tra',classEl=document.getElementById('assignmentClass'),className=classEl&&classEl.selectedOptions&&classEl.selectedOptions[0]?classEl.selectedOptions[0].textContent:'',topic=(document.getElementById('assignmentTopic')||{}).value||'',out='<header><h1>'+escapeHtml(title)+'</h1><p>'+escapeHtml(className)+' '+(topic?' · '+escapeHtml(topic):'')+'</p><hr></header>',number=0;
      function rich(q){var c=String(q.sharedContext||q.shared_context||'').trim();return (c?'<div class="context">'+hvExamRichHTML(c,images)+'</div>':'')+hvExamRichHTML(q.text||q.content||'',images)+hvExamTableHTML(q.tables||q.parentTables||[],images);}
      mcqs.forEach(function(q){number++;out+='<article class="question"><b>Câu '+number+'.</b> '+rich(q)+'<div class="options">'+(q.options||[]).map(function(o,i){var v=typeof o==='string'?o:(o&&o.content)||'';return '<p>'+String.fromCharCode(65+i)+'. '+hvExamRichHTML(v,images)+'</p>';}).join('')+'</div></article>';});
      pointGroups(tfs).forEach(function(group){number++;var first=group[0]||{},q=first||{};out+='<article class="question"><b>Câu '+number+'.</b> '+rich({text:q.parentText||q.sharedContext||q.text,sharedContext:q.sharedContext,tables:q.parentTables||[]})+'<div class="tf-items">'+group.map(function(st,i){return '<p><b>'+escapeHtml(st.statementLabel||String.fromCharCode(97+i))+')</b> '+hvExamRichHTML(st.text||'',images)+'</p>';}).join('')+'</div></article>';});
      shorts.forEach(function(q){number++;out+='<article class="question"><b>Câu '+number+'.</b> '+rich(q)+'<div class="answer-lines">........................................................................................................................</div></article>';});
      parsed.filter(function(q){return /ESSAY|LONG_ANSWER/i.test(String(q.type||q.legacyType||''));}).forEach(function(q){number++;out+='<article class="question"><b>Câu '+number+'.</b> '+rich({text:q.text,sharedContext:q.shared_context,tables:q.tables})+'<div class="answer-lines">........................................................................................................................</div></article>';});
      if(!number)return '';
      return '<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>'+escapeHtml(title)+'</title><style>body{font-family:Arial,"Times New Roman",serif;color:#111;padding:22px;line-height:1.6;max-width:900px;margin:auto}h1{text-align:center;font-size:20px;margin:4px 0}header>p{text-align:center;font-size:12px}.question{margin:16px 0 22px;page-break-inside:avoid}.question> b{font-weight:800}.context{background:#f4f7f8;border-left:3px solid #87aeb7;padding:8px 11px;margin:7px 0}.options{margin:8px 0 0 20px}.options p,.tf-items p{margin:4px 0}.answer-lines{margin-top:18px;color:#999;white-space:nowrap;overflow:hidden}.hv-exam-table-scroll{max-width:100%;overflow-x:auto;margin:10px 0}.hv-exam-data-table{border-collapse:collapse;width:100%;font-size:12px}.hv-exam-data-table th,.hv-exam-data-table td{border:1px solid #64748b;padding:7px;text-align:center}.hv-exam-data-table th{background:#eaf0f3}.hv-exam-math-source{font-family:"Cambria Math",serif}.katex-display{overflow-x:auto;overflow-y:hidden}@page{size:A4;margin:18mm}@media print{body{padding:0}.question{break-inside:avoid}.hv-exam-table-scroll{overflow:visible}}</style></head><body>'+out+'<script src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js"><\/script><script src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js"><\/script><script>document.addEventListener("DOMContentLoaded",function(){try{if(window.renderMathInElement)renderMathInElement(document.body,{delimiters:[{left:"$$",right:"$$",display:true},{left:"\\[",right:"\\]",display:true},{left:"$",right:"$",display:false},{left:"\\(",right:"\\)",display:false}],throwOnError:false});}catch(e){} });<\/script></body></html>';
    }
    window.hvPrintCleanAssignment=function(){var html=cleanExamHTML();if(!html){showToast('Chưa có câu hỏi để in.','warning');return false;}var w=window.open('','_blank');if(!w){showToast('Trình duyệt đang chặn cửa sổ in. Hãy cho phép cửa sổ bật lên rồi thử lại.','warning');return false;}w.document.open();w.document.write(html);w.document.close();var printed=false,printOnce=function(){if(printed)return;printed=true;try{w.focus();w.print();}catch(_){}};w.onload=function(){setTimeout(printOnce,700);};setTimeout(printOnce,1800);return true;};
    window.hvExportCleanAssignmentWord=function(){var html=cleanExamHTML();if(!html){showToast('Chưa có câu hỏi để xuất.','warning');return false;}var title=(document.getElementById('assignmentTitle')||{}).value||'De_kiem_tra',blob=new Blob(['\ufeff',html],{type:'application/msword;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=String(title).replace(/[^\p{L}\p{N}_-]+/gu,'_')+'.doc';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},30000);return true;};
    window.hvInstallAssignmentPointsTools=function(){var stage=document.querySelector('#assignmentModal .hv-editor-stage[data-hv-editor-stage="1"]');if(!stage)return false;var intro=stage.querySelector('.hv-editor-stage-intro');if(!intro)return false;var old=document.getElementById('hvAssignmentPointsSummary');if(old&&old.parentNode)old.remove();var bar=document.createElement('div');bar.id='hvAssignmentPointsSummary';bar.className='hv-assignment-points-summary';bar.innerHTML='<div><b>Tổng điểm đề: <span data-hv-points-total>0.00/10 điểm</span></b><small data-hv-points-detail>TN 0 · Đ/S 0 · TLN 0 · Tự luận 0</small></div><button type="button" onclick="hvBalanceAssignmentPoints10()">⚖ Tự cân bằng 10 điểm</button><button type="button" onclick="hvPrintCleanAssignment()">▤ In / Lưu PDF</button><button type="button" onclick="hvExportCleanAssignmentWord()">⇩ Xuất Word</button><small id="hvDraftTeacherStatus" aria-live="polite">Nháp tự lưu theo tài khoản giáo viên</small>';intro.insertAdjacentElement('afterend',bar);if(!document.getElementById('hvAssignmentPointsStyle')){var style=document.createElement('style');style.id='hvAssignmentPointsStyle';style.textContent='.hv-assignment-points-summary{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:12px 0;padding:11px 13px;border:1px solid #b9ded5;border-radius:12px;background:#effaf6;color:#155e50;font-size:11px}.hv-assignment-points-summary>div{display:grid;gap:3px}.hv-assignment-points-summary small{font-size:9px;color:#52776f}.hv-assignment-points-summary button{border:0;border-radius:9px;background:#087f68;color:white;padding:9px 12px;font-weight:900;font-size:10px}.hv-assignment-points-summary.is-over{border-color:#e7b06a;background:#fff7e9;color:#92540d}';document.head.appendChild(style);}if(!draftInstalled){draftInstalled=true;['input','change'].forEach(function(type){document.addEventListener(type,function(event){if(event.target&&event.target.closest&&event.target.closest('#assignmentModal')){window.hvScheduleAssignmentDraftSave();window.hvRefreshAssignmentPointsSummary();}});});}window.hvRefreshAssignmentPointsSummary();return true;};
})();
