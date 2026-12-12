/* ========== TEACHER ASSIGNMENTS ========== */
var hvAIDraftRequiresReview=false;
function hvSetAIDraftReviewRequired(value){hvAIDraftRequiresReview=!!value;const gate=document.getElementById('assignmentAIReviewGate'),check=document.getElementById('assignmentAIReviewed');if(gate)gate.classList.toggle('hidden',!hvAIDraftRequiresReview);if(check)check.checked=false;}
function renderAssignments(){ if(!isTeacherRole())return; const vis=getVisibleClassIds(); let filtered=assignmentsData.filter(a=>vis.includes(a.classId)); filtered.sort((a,b)=>new Date(b.createdAt||0)-new Date(a.createdAt||0)); let open=0,urg=0,exp=0; const all=assignmentsData.filter(a=>vis.includes(a.classId)); all.forEach(a=>{const s=computeDeadlineStatus(a.deadline).code;if(s==='OPEN')open++;else if(s==='URGENT')urg++;else exp++;}); document.getElementById('stat-assign-total').innerText=all.length;document.getElementById('stat-assign-open').innerText=open;document.getElementById('stat-assign-urgent').innerText=urg;document.getElementById('stat-assign-expired').innerText=exp; renderTeacherStudentStatus(); const grid=document.getElementById('assignmentsGrid'); if(!filtered.length){grid.innerHTML='<div class="col-span-full glass-card rounded-3xl p-12 text-center"><h3 class="font-bold">Chưa có bài.</h3></div>';return;} grid.innerHTML=filtered.map(a=>{const st=computeDeadlineStatus(a.deadline);const subm=submissionsData.filter(s=>s.assignmentId===a.id).length;const total=getStudentsByClass(a.classId).length;const pct=total?Math.round((subm/total)*100):0;return `<div class="profile-card p-5 space-y-3 flex flex-col ${st.code==='URGENT'?'urgent-deadline':''}"><div class="flex justify-between items-start gap-2"><span class="bg-red-50 text-cyan-800 border border-cyan-200 text-[10px] font-extrabold px-2 py-0.5 rounded-lg uppercase">${a.type}</span><span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${st.code==='EXPIRED'?'bg-paper-100 text-ink-500':st.code==='URGENT'?'bg-rose-100 text-rose-700':'bg-emerald-100 text-emerald-700'}">${st.label}</span></div><h3 class="font-black text-base leading-tight">${escapeHtml(a.title)}</h3><p class="text-xs text-ink-600 italic">${escapeHtml(a.topic)}</p>${a.answerKey?'<p class="text-[10px] font-bold text-emerald-700 bg-emerald-50 inline-block px-2 py-0.5 rounded-full"><i class="fa-solid fa-key mr-1"></i>Đã có đáp án GV</p>':''}<div class="space-y-1 pt-2 border-t border-ink-100 text-[11px]"><div><i class="fa-solid fa-calendar-day text-cyan-600 w-4"></i> ${formatDeadline(a.deadline)}</div><div><i class="fa-solid fa-school text-blue-500 w-4"></i> ${getClassLabel(a.classId)}</div><div><i class="fa-solid fa-paper-plane text-blue-500 w-4"></i> Giao lúc ${formatCreated(a.createdAt)} <span class="hv-ago" data-ts="${hvParseDate(a.createdAt)||''}">(${hvAgo(a.createdAt)})</span></div></div><div class="space-y-1.5 pt-2 border-t border-ink-100"><div class="flex justify-between text-[10px] font-bold"><span>Tiến độ</span><span class="text-cyan-700">${subm}/${total} (${pct}%)</span></div><div class="w-full h-1.5 bg-paper-100 rounded-full overflow-hidden"><div class="h-full bg-gradient-to-r from-red-500 to-emerald-500" style="width:${pct}%"></div></div></div><div class="flex gap-1.5 pt-1"><button onclick="openEditAssignmentModal('${a.id}')" class="flex-1 btn-ghost text-cyan-800 text-[11px] font-bold py-1.5 rounded-lg"><i class="fa-solid fa-pen mr-1"></i>Sửa</button><button onclick="deleteAssignment('${a.id}')" class="bg-rose-50 text-rose-700 text-[11px] font-bold py-1.5 px-2.5 rounded-lg"><i class="fa-solid fa-trash"></i></button></div></div>`;}).join(''); }
function renderTeacherStudentStatus(){const c=document.getElementById('teacherStudentStatusGrid');if(!c)return;const vis=getVisibleClassIds();const list=studentsData.filter(s=>vis.includes(s.classId));if(!list.length){c.innerHTML='<p class="text-xs italic text-ink-400 col-span-full text-center">Chưa có HS.</p>';return;}const onlineCount=list.filter(s=>onlineStudents.has(s.id)).length;const badge=document.getElementById('onlineCountBadge');if(badge)badge.innerText=`${onlineCount}/${list.length} online`;c.innerHTML=list.map(s=>{const isOn=onlineStudents.has(s.id);const cls=getClassById(s.classId);const init=(s.name||'').split(' ').map(n=>n[0]).slice(-2).join('').toUpperCase();return `<div class="flex items-center gap-2.5 p-2.5 rounded-xl border transition ${isOn?'bg-emerald-50 border-emerald-200':'bg-paper-50 border-ink-100'}"><div class="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-[11px] shrink-0" style="background:${isOn?'linear-gradient(135deg,#10b981,#059669)':'linear-gradient(135deg,#94a3b8,#64748b)'}">${init}</div><div class="flex-1 min-w-0"><p class="text-xs font-bold truncate">${escapeHtml(s.name)}</p><p class="text-[10px] text-ink-500 truncate">${cls?.name||''} • ${s.id}</p></div><span class="status-badge ${isOn?'online':'offline'}">${isOn?'<span class="online-dot"></span> Online':'<span class="offline-dot"></span> Offline'}</span></div>`;}).join('');}
function onAssignTypeChange(){const t=document.getElementById('assignmentType').value;document.getElementById('mcqBuilder').classList.toggle('hidden',!(t==='Trắc nghiệm'||t==='Hỗn hợp'));document.getElementById('tfBuilder').classList.toggle('hidden',!(t==='Đúng/Sai'||t==='Hỗn hợp'));}
function addMCQ(){mcqList.push({text:'',options:['','','',''],correct:0});renderMCQBuilder();}
function addTF(){tfList.push({text:'',correct:true});renderTFBuilder();}
function renderMCQBuilder(){
    const c=document.getElementById('mcqList');if(!c)return;
    c.innerHTML=mcqList.map((q,i)=>`<div class="bg-white p-3 rounded-xl border border-ink-100 mb-2 space-y-2">
        <div class="flex items-start gap-2"><input type="text" value="${escapeHtml(q.text)}" oninput="mcqList[${i}].text=this.value" placeholder="Câu ${i+1}" class="input-editorial flex-1 px-3 py-2 rounded-lg text-xs">
        <button type="button" onclick="mcqList.splice(${i},1);renderMCQBuilder()" class="text-rose-600 p-2" aria-label="Xóa câu ${i+1}"><i class="fa-solid fa-trash"></i></button></div>
        ${q.aiNeedsReview?'<p class="text-[10px] font-bold text-amber-700">AI đề xuất · cần giáo viên xác minh đáp án trước khi giao.</p>':''}
        ${q.aiExplanation?`<p class="text-[10px] text-ink-500">Giải thích tham khảo: ${escapeHtml(q.aiExplanation)}</p>`:''}
        ${q.options.map((o,j)=>`<div class="flex gap-2 items-center"><input type="radio" name="mcq-correct-${i}" ${q.correct===j?'checked':''} onchange="mcqList[${i}].correct=${j};mcqList[${i}].aiNeedsReview=false;renderMCQBuilder()" class="accent-emerald-600" aria-label="Chọn đáp án đúng"><input type="text" value="${escapeHtml(o)}" oninput="mcqList[${i}].options[${j}]=this.value" placeholder="Phương án ${String.fromCharCode(65+j)}" class="input-editorial flex-1 px-3 py-1.5 rounded-lg text-xs"></div>`).join('')}
        ${q.correct<0?'<p class="text-[10px] font-bold text-rose-700">Chưa có đáp án được xác minh. Hãy chọn đáp án đúng hoặc để trống nếu đề không có đáp án khách quan.</p>':''}
    </div>`).join('');
}
function renderTFBuilder(){
    const c=document.getElementById('tfList');if(!c)return;
    c.innerHTML=tfList.map((q,i)=>`<div class="flex gap-2 items-start bg-white p-3 rounded-xl border border-ink-100 mb-2">
        <div class="flex-1 min-w-0 space-y-1"><input type="text" value="${escapeHtml(q.text)}" oninput="tfList[${i}].text=this.value" placeholder="Mệnh đề ${i+1}" class="input-editorial w-full px-3 py-2 rounded-lg text-xs">
        ${q.aiNeedsReview?'<p class="text-[10px] font-bold text-amber-700">AI đề xuất · cần giáo viên xác minh.</p>':''}${q.aiExplanation?`<p class="text-[10px] text-ink-500">${escapeHtml(q.aiExplanation)}</p>`:''}</div>
        <div class="flex flex-col gap-1"><select onchange="tfList[${i}].correct=this.value===''?null:(this.value==='true');tfList[${i}].aiNeedsReview=this.value===''" class="input-editorial px-2 py-2 rounded-lg text-xs font-bold"><option value="" ${q.correct===null?'selected':''}>Chưa chọn</option><option value="true" ${q.correct===true?'selected':''}>Đúng</option><option value="false" ${q.correct===false?'selected':''}>Sai</option></select><button type="button" onclick="tfList.splice(${i},1);renderTFBuilder()" class="text-rose-600 p-1" aria-label="Xóa mệnh đề"><i class="fa-solid fa-trash"></i></button></div>
    </div>`).join('');
}

/* ===== Word / Ảnh -> nội dung đề (không dùng thư viện ngoài) ===== */
async function hvInflateRaw(u8){const ds=new DecompressionStream('deflate-raw');const st=new Blob([u8]).stream().pipeThrough(ds);return new Uint8Array(await new Response(st).arrayBuffer());}
async function hvReadZip(buf){
    const dv=new DataView(buf),u8=new Uint8Array(buf);let e=-1;
    for(let i=u8.length-22;i>=Math.max(0,u8.length-65557);i--){if(dv.getUint32(i,true)===0x06054b50){e=i;break;}}
    if(e<0)throw new Error('File không phải .docx hợp lệ');
    const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const files={};const dec=new TextDecoder();
    for(let k=0;k<n;k++){
        if(dv.getUint32(p,true)!==0x02014b50)break;
        const method=dv.getUint16(p+10,true),csize=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),el=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),off=dv.getUint32(p+42,true);
        files[dec.decode(u8.subarray(p+46,p+46+nl))]={method,csize,off};p+=46+nl+el+cl;
    }
    const get=async function(name){const f=files[name];if(!f)return null;const nl=dv.getUint16(f.off+26,true),el=dv.getUint16(f.off+28,true);const st=f.off+30+nl+el;const data=u8.subarray(st,st+f.csize);if(f.method===0)return data;if(f.method===8)return hvInflateRaw(data);throw new Error('Kiểu nén không hỗ trợ');};
    return {names:Object.keys(files),get};
}
function hvDecodeEntities(t){return t.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,function(_,d){return String.fromCharCode(+d);}).replace(/&#x([0-9a-f]+);/gi,function(_,h){return String.fromCharCode(parseInt(h,16));}).replace(/&amp;/g,'&');}
function hvDocxXmlToText(xml){
    const paras=xml.match(/<w:p[ >][\s\S]*?<\/w:p>/g)||[];
    return paras.map(function(p){let out='';const re=/<w:t(?: [^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\/>|<w:br[^>]*\/>/g;let m;while((m=re.exec(p))){if(m[1]!==undefined)out+=m[1];else if(m[0].indexOf('<w:tab')===0)out+='\t';else out+='\n';}return hvDecodeEntities(out);}).join('\n').replace(/\n{3,}/g,'\n\n').trim();
}
function hvCompressImage(dataUrl,maxW){
    return new Promise(function(res){const im=new Image();im.onload=function(){try{const r=Math.min(1,(maxW||1280)/im.width);const c=document.createElement('canvas');c.width=Math.round(im.width*r);c.height=Math.round(im.height*r);c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',0.82));}catch(_){res(dataUrl);}};im.onerror=function(){res(dataUrl);};im.src=dataUrl;});
}
function hvReadAsDataUrl(f){return new Promise(function(res,rej){const r=new FileReader();r.onload=function(){res(r.result);};r.onerror=rej;r.readAsDataURL(f);});}
function appendAssignmentContent(text,targetId){
    if(!text)return;const ta=document.getElementById(targetId||'assignmentDescription');if(!ta)return;
    ta.value=(ta.value.trim()?ta.value.trim()+'\n\n':'')+text;
    ta.rows=Math.min(24,Math.max(10,ta.value.split('\n').length+1));ta.scrollTop=ta.scrollHeight;
}
function questionsToText(list){const L='ABCD';return list.map(function(q,i){return 'Câu '+(i+1)+'. '+q.text+'\n'+(q.options||[]).map(function(o,j){return (L[j]||(j+1))+'. '+o;}).join('\n');}).join('\n\n');}
function questionsAnswerText(list){const L='ABCD';return list.map(function(q,i){return 'Câu '+(i+1)+': '+(L[q.correct]||'?');}).join(' | ');}
async function hvReadPDFTextForHub(file){
    if(typeof hvEnsure==='function')await hvEnsure('pdfjs');
    if(!window.pdfjsLib)throw new Error('Không tải được bộ đọc PDF.');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const pdf=await window.pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;const all=[];let needsOCR=[];
    for(let i=1;i<=Math.min(pdf.numPages,20);i++){
        const page=await pdf.getPage(i);const tc=await page.getTextContent();const text=tc.items.map(x=>x.str||'').join(' ').trim();
        if(text.replace(/\s/g,'').length>=80)all.push(text);
        else{all.push('');needsOCR.push({page,index:i-1});}
    }
    if(needsOCR.length&&typeof hvEnsure==='function')await hvEnsure('tesseract');
    if(needsOCR.length&&window.Tesseract){
        for(const item of needsOCR.slice(0,20)){
            const viewport=item.page.getViewport({scale:1.5}),canvas=document.createElement('canvas');canvas.width=viewport.width;canvas.height=viewport.height;
            await item.page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
            const result=await window.Tesseract.recognize(canvas,'vie+eng');all[item.index]=result.data.text||'';
        }
    }
    return all.join('\n').trim();
}

async function hvExtractAssignmentText(file){
    const name=(file.name||'').toLowerCase();
    if(/\.docx$/.test(name)){if(typeof DecompressionStream==='undefined')throw new Error('Trình duyệt không hỗ trợ đọc DOCX.');const zip=await hvReadZip(await file.arrayBuffer()),xml=await zip.get('word/document.xml');if(!xml)throw new Error('Không đọc được nội dung Word.');return hvDocxXmlToText(new TextDecoder().decode(xml));}
    if(/\.(xlsx|xls|csv)$/.test(name)){if(typeof hvEnsure==='function')await hvEnsure('xlsx');if(!window.XLSX)throw new Error('Không tải được bộ đọc Excel.');const wb=window.XLSX.read(await file.arrayBuffer(),{type:'array'});return wb.SheetNames.map(n=>'[Sheet '+n+']\n'+window.XLSX.utils.sheet_to_csv(wb.Sheets[n])).join('\n\n');}
    if(/\.pdf$/.test(name))return hvReadPDFTextForHub(file);
    if(/\.txt$/i.test(name)||/text\//.test(file.type||''))return file.text();
    if(/^image\//.test(file.type||'')||/\.(png|jpe?g|webp)$/i.test(name)){if(typeof hvEnsure==='function')await hvEnsure('tesseract');if(!window.Tesseract)throw new Error('Không tải được OCR.');const r=await window.Tesseract.recognize(file,'vie+eng');return r.data.text||'';}
    throw new Error('Định dạng chưa hỗ trợ. Chọn PDF, DOCX, XLSX, XLS, CSV, TXT hoặc ảnh.');
}
async function handleAssignmentFileSelect(e){
    const files=Array.from(e.target.files||[]);e.target.value='';if(!files.length)return;
    const progress=document.getElementById('assignmentAIStatus');if(progress)progress.textContent='Đang đọc '+files.length+' tệp…';
    let extracted=0,failed=0;
    for(const f of files){
        try{
            const text=await hvExtractAssignmentText(f);
            if(text&&text.trim()){appendAssignmentContent('--- '+f.name+' ---\n'+text.trim());extracted++;}
            pendingAssignmentAttachments.push({name:f.name,type:f.type||'application/octet-stream',size:f.size,rawFile:f});
            showToast((text&&text.trim()?'Đã đọc nội dung và đính kèm ':'Đã đính kèm ')+f.name,'success');
        }catch(err){failed++;showToast('Không đọc được '+f.name+': '+(err.message||err),'error');}
    }
    renderAssignmentAttachList();
    if(extracted){
        if(progress)progress.textContent='Đã đọc '+extracted+' tệp. AI đang phân tích nội dung và tạo bản nháp…';
        await hvAnalyzeAssignmentSource({auto:true});
    }else if(progress)progress.textContent='Tệp đã đính kèm nhưng chưa trích xuất được văn bản. Hãy kiểm tra định dạng hoặc nhập nội dung thủ công.';
    if(failed&&progress)progress.textContent+=' Có '+failed+' tệp chưa đọc được.';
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
        if(item.bucket==='assessment-files'&&item.path){out.push({bucket:item.bucket,path:item.path,name:item.name,type:item.type||'',size:item.size||0});continue;}
        let blob=item.rawFile instanceof Blob?item.rawFile:null;
        if(!blob&&item.dataUrl){const parts=item.dataUrl.split(',');const mime=(parts[0].match(/data:([^;]+)/)||[])[1]||item.type||'application/octet-stream';const bin=atob(parts[1]||'');const bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);blob=new Blob([bytes],{type:mime});}
        if(!blob)throw new Error('Tệp '+(item.name||'đính kèm')+' không còn dữ liệu để tải lên. Hãy chọn lại tệp.');
        const safeName=String(item.name||'file').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9._-]+/g,'_').slice(-100)||'file';
        const path=String(classId)+'/'+String(assignmentId)+'/'+Date.now()+'-'+Math.random().toString(36).slice(2,8)+'-'+safeName;
        const {error}=await client.storage.from('assessment-files').upload(path,blob,{contentType:item.type||blob.type||'application/octet-stream',upsert:false});
        if(error)throw error;
        out.push({bucket:'assessment-files',path,name:item.name||safeName,type:item.type||blob.type||'',size:blob.size});
    }
    return out;
}
async function hvOpenAssessmentAttachment(path){
    if(!path||!SupabaseDB.client){showToast('Không tìm thấy tệp hoặc kết nối.','error');return;}
    const {data,error}=await SupabaseDB.client.storage.from('assessment-files').createSignedUrl(path,300);
    if(error||!data?.signedUrl){showToast(error?.message||'Không tạo được liên kết tệp riêng tư.','error');return;}
    window.open(data.signedUrl,'_blank','noopener,noreferrer');
}
function hvAssessmentParseJSON(raw){
    const clean=String(raw||'').replace(/^```(?:json)?\s*/i,'').replace(/```\s*$/,'').trim();
    const a=clean.indexOf('{'),b=clean.lastIndexOf('}');if(a<0||b<a)throw new Error('AI không trả về JSON hợp lệ.');
    return JSON.parse(clean.slice(a,b+1));
}
async function hvAnalyzeAssignmentSource(options){
    options=options||{};
    const source=String(document.getElementById('assignmentDescription')?.value||'').trim();
    if(!source){showToast('Hãy tải tài liệu hoặc nhập nội dung đề trước khi phân tích.','error');return false;}
    if(!window.HVAIRouter||!window.HVAIRouter.available()){showToast('AI Router chưa sẵn sàng. Hãy đăng nhập và kiểm tra ai-orchestrator.','error');return false;}
    const button=document.getElementById('analyzeAssignmentBtn'),progress=document.getElementById('assignmentAIStatus');
    if(button){button.disabled=true;button.dataset.oldText=button.textContent;button.textContent='AI đang phân tích…';}
    if(progress)progress.textContent='Đang nhận diện đề, phân loại câu hỏi và kiểm tra mức độ chắc chắn…';
    const system='Bạn là hệ thống biên tập đề kiểm tra Khoa học Tự nhiên. Trả về DUY NHẤT JSON: {"title":"...","topic":"...","subject":"Vật lí|Hóa học|Sinh học|KHTN","questions":[{"type":"mcq|tf|essay|fill","text":"...","options":["A","B","C","D"],"answer":"A|B|C|D|true|false|...","explanation":"...","rubric":"...","difficulty":"Nhận biết|Thông hiểu|Vận dụng|Vận dụng cao","confidence":0.0,"needsReview":true}]}. Trích xuất nguyên văn câu hỏi nếu có; không sửa nghĩa. Có thể chuẩn hóa chính tả, đánh số và phương án. Chỉ đề xuất câu mới nếu người dùng yêu cầu rõ. Không tự suy diễn đáp án không có trong tài liệu; để answer rỗng, confidence thấp và needsReview=true. Mọi đáp án AI đều cần giáo viên duyệt. Với tự luận/điền khuyết, đề xuất rubric/thang điểm nếu nguồn hỗ trợ, nếu không ghi rõ chưa đủ căn cứ.';
    try{
        const raw=await window.HVAIRouter.generate({prompt:'Đọc toàn bộ nội dung nguồn sau. Hãy trích xuất thành bộ đề có cấu trúc; giữ thứ tự câu, nhận diện đủ trắc nghiệm 4 đáp án, đúng/sai, tự luận và điền khuyết. Tạo title và topic ngắn. Không tự giao bài.\n\n'+source.slice(0,42000),systemPrompt:system,temperature:0.15,maxTokens:7000,task:'quiz'});
        const parsed=hvAssessmentParseJSON(raw);if(!Array.isArray(parsed.questions)||!parsed.questions.length)throw new Error('Không tìm thấy câu hỏi có thể cấu trúc hóa.');
        if(parsed.title&&!document.getElementById('assignmentTitle').value.trim())document.getElementById('assignmentTitle').value=String(parsed.title).slice(0,180);
        if(parsed.topic&&!document.getElementById('assignmentTopic').value.trim())document.getElementById('assignmentTopic').value=String(parsed.topic).slice(0,180);
        if(parsed.subject&&document.getElementById('autoGenTopic')&&!document.getElementById('autoGenTopic').value.trim())document.getElementById('autoGenTopic').value=String(parsed.subject);
        hvApplyAIDraftQuestions(parsed);
        if(progress)progress.textContent='Đã tạo bản nháp từ tài liệu. Kiểm tra từng câu, đáp án và thang điểm trước khi giao.';
        return true;
    }catch(err){if(progress)progress.textContent='Phân tích chưa hoàn tất: '+(err.message||err);showToast('Không phân tích được tài liệu: '+(err.message||err),'error');return false;}
    finally{if(button){button.disabled=false;button.textContent=button.dataset.oldText||'Phân tích tài liệu bằng AI';}}
}
async function autoGenerateQuestions(){
    const topic=document.getElementById('autoGenTopic').value.trim();
    const count=Math.max(1,Math.min(30,parseInt(document.getElementById('autoGenCount').value)||10));
    if(!topic){showToast('Nhập chủ đề!','error');return;}
    if(!window.HVAIRouter||!window.HVAIRouter.available()){showToast('AI Router chưa sẵn sàng. Hãy đăng nhập và kiểm tra Edge Function ai-orchestrator.','error');return;}
    const progress=document.getElementById('assignmentAIStatus');if(progress)progress.textContent='AI đang soạn đề theo chủ đề…';
    try{
        const system='Trả về DUY NHẤT JSON {"title":"...","topic":"...","questions":[{type:"mcq|tf|essay|fill",text,options:[A,B,C,D],answer,explanation,rubric,difficulty,confidence,needsReview:true}]}. Nội dung phải đúng kiến thức KHTN; không bịa nguồn/số liệu. Nếu đáp án cần xác minh, để trống hoặc đánh dấu cần duyệt. Tất cả gợi ý đáp án đều phải giáo viên kiểm tra.';
        const raw=await window.HVAIRouter.generate({prompt:'Tạo '+count+' câu hỏi KHTN về: '+topic+'. Phân bổ hợp lý giữa nhận biết, thông hiểu và vận dụng; ưu tiên loại câu hỏi hỗn hợp.',systemPrompt:system,temperature:0.25,maxTokens:6000,task:'quiz'});
        const parsed=hvAssessmentParseJSON(raw);if(!Array.isArray(parsed.questions)||!parsed.questions.length)throw new Error('AI chưa tạo được câu hỏi.');
        if(parsed.title&&!document.getElementById('assignmentTitle').value.trim())document.getElementById('assignmentTitle').value=String(parsed.title).slice(0,180);
        hvApplyAIDraftQuestions(parsed);if(progress)progress.textContent='Đã tạo bản nháp theo chủ đề. Giáo viên cần duyệt trước khi giao.';
    }catch(err){if(progress)progress.textContent='Không tạo được bản nháp: '+(err.message||err);showToast('AI Router: '+(err.message||err),'error');}
}
function hvApplyAIDraftQuestions(input){
    hvSetAIDraftReviewRequired(true);
    const parsed=typeof input==='string'?hvAssessmentParseJSON(input):input;
    const qs=Array.isArray(parsed)?parsed:(parsed&&Array.isArray(parsed.questions)?parsed.questions:[]);
    if(!qs.length)throw new Error('Không nhận được câu hỏi.');
    const mcq=[],tf=[],other=[],suggested=[],rubrics=[];let unresolved=0;
    qs.forEach((q,i)=>{
        const type=String(q.type||'').toLowerCase().replace(/[ -]/g,'_');const text=String(q.text||q.question||'').trim();if(!text)return;
        const answer=String(q.answer??q.correct??'').trim();const explanation=String(q.explanation||'').trim();
        const conf=Number(q.confidence);const confidence=Number.isFinite(conf)?Math.max(0,Math.min(1,conf)):0;
        const needsReview=true;
        if(type==='mcq'||type==='multiple_choice'||type==='multiplechoice'||(Array.isArray(q.options)&&q.options.length>=2&&!['tf','true_false','truefalse','boolean'].includes(type))){
            const opts=(q.options||[]).slice(0,4).map(x=>String(x));while(opts.length<4)opts.push('');
            const up=answer.toUpperCase();const rawIdx=Number(q.correct);const idx=/^[A-D]$/.test(up)?up.charCodeAt(0)-65:(Number.isInteger(rawIdx)&&rawIdx>=0&&rawIdx<4?rawIdx:-1);
            mcq.push({text,options:opts,correct:idx,aiNeedsReview:needsReview,aiExplanation:explanation,aiConfidence:confidence,aiAnswer:answer});
            if(idx<0)unresolved++;suggested.push('Câu '+(i+1)+': '+(answer||'Chưa có đáp án')+' — '+(confidence?Math.round(confidence*100)+'%':'chưa rõ độ tin cậy')+' — BẮT BUỘC GV DUYỆT');
        }else if(type==='tf'||type==='true_false'||type==='truefalse'||type==='boolean'){
            const a=answer.toLowerCase();const value=['true','đúng','dung','1'].includes(a)?true:(['false','sai','0'].includes(a)?false:null);
            tf.push({text,correct:value,aiNeedsReview:true,aiExplanation:explanation,aiConfidence:confidence});if(value===null)unresolved++;
            suggested.push('Câu '+(i+1)+': '+(value===null?'Chưa có đáp án':(value?'Đúng':'Sai'))+' — BẮT BUỘC GV DUYỆT');
        }else{
            const kind=(type==='fill'||type==='fill_blank'||type==='blank')?'Điền khuyết':'Tự luận';
            other.push('Câu '+(i+1)+' ['+kind+']\n'+text+(answer?'\nĐáp án gợi ý AI (cần duyệt): '+answer:'\nĐáp án: Giáo viên bổ sung/kiểm tra')+'\nMức độ: '+String(q.difficulty||'Chưa xác định')+'\nĐộ tin cậy AI: '+(confidence?Math.round(confidence*100)+'%':'Chưa xác định'));
            if(q.rubric)rubrics.push('Câu '+(i+1)+': '+String(q.rubric));if(!answer)unresolved++;
            suggested.push('Câu '+(i+1)+': '+(answer?'Có đáp án tham khảo':'Chưa có đáp án')+' — BẮT BUỘC GV DUYỆT');
        }
    });
    if(!mcq.length&&!tf.length&&!other.length)throw new Error('Các câu hỏi AI trả về không có nội dung.');
    // These identifiers are the lexical let bindings used by the existing classic-script builder.
    mcqList=mcq;tfList=tf;
    const typeEl=document.getElementById('assignmentType');
    if(typeEl){if(mcq.length&&tf.length)typeEl.value='Hỗn hợp';else if(mcq.length)typeEl.value='Trắc nghiệm';else if(tf.length)typeEl.value='Đúng/Sai';else typeEl.value='Tự luận KHTN';}
    onAssignTypeChange();renderMCQBuilder();renderTFBuilder();
    if(other.length)appendAssignmentContent('\n\n'+other.join('\n\n'),'assignmentDescription');
    const key=document.getElementById('assignmentAnswerKey');if(key)key.value=(key.value?key.value+'\n\n':'')+'GỢI Ý AI — KHÔNG PHẢI ĐÁP ÁN ĐÃ XÁC MINH:\n'+suggested.join('\n');
    const rubric=document.getElementById('assignmentRubricGuide');if(rubric&&rubrics.length)rubric.value=(rubric.value?rubric.value+'\n\n':'')+rubrics.join('\n');
    const n=mcq.length+tf.length+other.length;showToast('Đã tạo bản nháp '+n+' câu ('+mcq.length+' trắc nghiệm, '+tf.length+' đúng/sai, '+other.length+' tự luận/điền khuyết). Tất cả đáp án phải được duyệt.','success');
}

function openAddAssignmentModal(){hvSetAIDraftReviewRequired(false);document.getElementById('assignmentModalTitle').innerHTML='<i class="fa-solid fa-clipboard-list text-cyan-700 mr-1"></i>Giao bài';document.getElementById('assignmentEditId').value='-1';document.getElementById('assignmentForm').reset();document.getElementById('assignmentSaveBtnText').innerText='Giao';mcqList=[];tfList=[];pendingAssignmentAttachments=[];document.getElementById('mcqList').innerHTML='';document.getElementById('tfList').innerHTML='';document.getElementById('assignmentAttachList').innerHTML='';document.getElementById('mcqBuilder').classList.add('hidden');document.getElementById('tfBuilder').classList.add('hidden');document.getElementById('assignmentDate').value=hvVNParts(hvNow()+7*86400000).date;{const _tl=document.getElementById('assignmentTimeLimit');if(_tl)_tl.value=0;}document.getElementById('assignmentTime').value='23:59';populateClassDropdowns();const vis=getVisibleClasses();if(vis.length)document.getElementById('assignmentClass').value=vis[0].id;openModalShell('assignmentModal');}
function openEditAssignmentModal(id){hvSetAIDraftReviewRequired(false);const a=assignmentsData.find(x=>x.id===id);if(!a)return;document.getElementById('assignmentModalTitle').innerHTML='<i class="fa-solid fa-pen text-cyan-700 mr-1"></i>Sửa';document.getElementById('assignmentEditId').value=id;document.getElementById('assignmentTitle').value=a.title||'';document.getElementById('assignmentType').value=a.type||'Bài tập định lượng';populateClassDropdowns();document.getElementById('assignmentClass').value=a.classId||'';document.getElementById('assignmentTopic').value=a.topic||'';document.getElementById('assignmentDescription').value=a.description||'';document.getElementById('assignmentAnswerKey').value=a.answerKey||'';document.getElementById('assignmentRubricGuide').value=a.rubricGuide||'';document.getElementById('assignmentReadingPassage').value=a.readingPassage||'';if(a.deadline){const p=hvVNParts(a.deadline);document.getElementById('assignmentDate').value=p.date;document.getElementById('assignmentTime').value=p.time;}{const _tl=document.getElementById('assignmentTimeLimit');if(_tl)_tl.value=a.timeLimit||0;}document.getElementById('assignmentSaveBtnText').innerText='Cập nhật';mcqList=(a.mcqs||[]).map(q=>({...q,options:[...q.options]}));tfList=(a.tfs||[]).map(q=>({...q}));pendingAssignmentAttachments=(a.attachments||[]).slice();onAssignTypeChange();renderMCQBuilder();renderTFBuilder();renderAssignmentAttachList();openModalShell('assignmentModal');}
function closeAssignmentModal(){closeModalShell('assignmentModal');}
async function handleSaveAssignment(e){
    if(e)e.preventDefault();
    const id=document.getElementById('assignmentEditId').value;
    const title=document.getElementById('assignmentTitle').value.trim();
    const type=document.getElementById('assignmentType').value;
    const classId=document.getElementById('assignmentClass').value;
    const topic=document.getElementById('assignmentTopic').value.trim();
    const answerKey=document.getElementById('assignmentAnswerKey').value.trim();
    const rubricGuide=document.getElementById('assignmentRubricGuide').value.trim();
    const readingPassage=document.getElementById('assignmentReadingPassage').value.trim();
    const date=document.getElementById('assignmentDate').value;
    const time=document.getElementById('assignmentTime').value||'23:59';
    const description=document.getElementById('assignmentDescription').value.trim();
    const allowLate=document.getElementById('assignmentNotify').checked;
    if(hvAIDraftRequiresReview&&!document.getElementById('assignmentAIReviewed')?.checked){showToast('Cần xác nhận đã rà soát toàn bộ câu hỏi, đáp án và rubric AI trước khi giao bài.','error');document.getElementById('assignmentAIReviewGate')?.scrollIntoView({behavior:'smooth',block:'center'});return;}
    if(hvAIDraftRequiresReview){mcqList=mcqList.map(q=>({...q,aiNeedsReview:false}));tfList=tfList.map(q=>({...q,aiNeedsReview:false}));}
    if(!title||!topic||!date||!classId){showToast('Điền đủ!','error');return;}
    if(!getVisibleClassIds().includes(classId)){showToast('Bạn không có quyền giao bài ở lớp này.','error');return;}
    const existing=id==='-1'?null:assignmentsData.find(x=>x.id===id);
    if(id!=='-1'&&(!existing||(!isSuperAdmin()&&existing.teacherCode!==currentUser.teacherCode))){showToast('Bạn chỉ sửa được bài do chính mình tạo hoặc được cấp quyền quản trị.','error');return;}
    const assignmentId=id==='-1'?'ASG_'+Date.now():id;
    const ownerClass=getClassById(classId);
    const newAttachments=await hvPersistAssignmentAttachments(pendingAssignmentAttachments,classId,assignmentId).catch(err=>{showToast('Không tải được tệp lên kho riêng tư: '+err.message,'error');return null;});
    if(newAttachments===null)return;
    const obj={title,type,classId,topic,description,answerKey,rubricGuide,readingPassage,deadline:hvToInstant(date,time),dlv:2,timeLimit:Math.max(0,Math.min(300,parseInt((document.getElementById('assignmentTimeLimit')||{}).value)||0)),allowLate,mcqs:(type==='Trắc nghiệm'||type==='Hỗn hợp')?mcqList.filter(q=>q.text):[],tfs:(type==='Đúng/Sai'||type==='Hỗn hợp')?tfList.filter(q=>q.text):[],attachments:newAttachments};
    let full;
    if(id==='-1'){obj.id=assignmentId;obj.createdAt=new Date(hvNow()).toISOString();obj.createdBy=currentUser.name;obj.teacherCode=String(currentUser.teacherCode||'').trim();if(!obj.teacherCode){showToast('Không xác định được mã giáo viên tạo bài.','error');return;}full=obj;}
    else full={...existing,...obj,teacherCode:existing.teacherCode,createdBy:existing.createdBy};
    const ok=await SupabaseDB.commit(()=>SupabaseDB.upsert('assignments',SupabaseDB.row.assignments(full)));
    if(!ok)return;
    if(id==='-1')assignmentsData.unshift(full);else{const i=assignmentsData.findIndex(x=>x.id===id);if(i!==-1)assignmentsData[i]=full;}
    pendingAssignmentAttachments=full.attachments.slice();hvSetAIDraftReviewRequired(false);saveLocalData();broadcastRT('submission_new',{});closeAssignmentModal();
    if(isTeacherRole())renderAssignments();else renderStudentAssignmentsFiltered();
    showToast('Đã lưu bài và tệp trong kho riêng tư!','success');
}

function deleteAssignment(id){showConfirm('Xóa bài tập?','Bài tập sẽ bị xóa.',async()=>{const ok=await SupabaseDB.commit(()=>SupabaseDB.remove('assignments','id',id));if(!ok)return;assignmentsData=assignmentsData.filter(x=>x.id!==id);saveLocalData();renderAssignments();showToast('Đã xóa!','success');});}

