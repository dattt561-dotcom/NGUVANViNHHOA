/* ========== TEACHER ASSIGNMENTS ========== */
var hvAssignmentSourceRaw='';
function renderAssignments(){ if(!isTeacherRole())return; const vis=getVisibleClassIds(); let filtered=assignmentsData.filter(a=>vis.includes(a.classId)); filtered.sort((a,b)=>new Date(b.createdAt||0)-new Date(a.createdAt||0)); let open=0,urg=0,exp=0; const all=assignmentsData.filter(a=>vis.includes(a.classId)); all.forEach(a=>{const s=computeDeadlineStatus(a.deadline).code;if(s==='OPEN')open++;else if(s==='URGENT')urg++;else exp++;}); document.getElementById('stat-assign-total').innerText=all.length;document.getElementById('stat-assign-open').innerText=open;document.getElementById('stat-assign-urgent').innerText=urg;document.getElementById('stat-assign-expired').innerText=exp; renderTeacherStudentStatus(); const grid=document.getElementById('assignmentsGrid'); if(!filtered.length){grid.innerHTML='<div class="col-span-full glass-card rounded-3xl p-12 text-center"><h3 class="font-bold">Chưa có bài.</h3></div>';return;} grid.innerHTML=filtered.map(a=>{const st=computeDeadlineStatus(a.deadline);const subm=submissionsData.filter(s=>s.assignmentId===a.id).length;const total=getStudentsByClass(a.classId).length;const pct=total?Math.round((subm/total)*100):0;return `<div class="profile-card p-5 space-y-3 flex flex-col ${st.code==='URGENT'?'urgent-deadline':''}"><div class="flex justify-between items-start gap-2"><span class="bg-red-50 text-cyan-800 border border-cyan-200 text-[10px] font-extrabold px-2 py-0.5 rounded-lg uppercase">${a.type}</span><span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${st.code==='EXPIRED'?'bg-paper-100 text-ink-500':st.code==='URGENT'?'bg-rose-100 text-rose-700':'bg-emerald-100 text-emerald-700'}">${st.label}</span></div><h3 class="font-black text-base leading-tight">${escapeHtml(a.title)}</h3><p class="text-xs text-ink-600 italic">${escapeHtml(a.topic)}</p>${a.answerKey?'<p class="text-[10px] font-bold text-emerald-700 bg-emerald-50 inline-block px-2 py-0.5 rounded-full"><i class="fa-solid fa-key mr-1"></i>Đã có đáp án GV</p>':''}<div class="space-y-1 pt-2 border-t border-ink-100 text-[11px]"><div><i class="fa-solid fa-calendar-day text-cyan-600 w-4"></i> ${formatDeadline(a.deadline)}</div><div><i class="fa-solid fa-school text-blue-500 w-4"></i> ${getClassLabel(a.classId)}</div><div><i class="fa-solid fa-paper-plane text-blue-500 w-4"></i> Giao lúc ${formatCreated(a.createdAt)} <span class="hv-ago" data-ts="${hvParseDate(a.createdAt)||''}">(${hvAgo(a.createdAt)})</span></div></div><div class="space-y-1.5 pt-2 border-t border-ink-100"><div class="flex justify-between text-[10px] font-bold"><span>Tiến độ</span><span class="text-cyan-700">${subm}/${total} (${pct}%)</span></div><div class="w-full h-1.5 bg-paper-100 rounded-full overflow-hidden"><div class="h-full bg-gradient-to-r from-red-500 to-emerald-500" style="width:${pct}%"></div></div></div><div class="flex gap-1.5 pt-1"><button onclick="openEditAssignmentModal('${a.id}')" class="flex-1 btn-ghost text-cyan-800 text-[11px] font-bold py-1.5 rounded-lg"><i class="fa-solid fa-pen mr-1"></i>Sửa</button><button onclick="deleteAssignment('${a.id}')" class="bg-rose-50 text-rose-700 text-[11px] font-bold py-1.5 px-2.5 rounded-lg"><i class="fa-solid fa-trash"></i></button></div></div>`;}).join(''); }
function renderTeacherStudentStatus(){const c=document.getElementById('teacherStudentStatusGrid');if(!c)return;const vis=getVisibleClassIds();const list=studentsData.filter(s=>vis.includes(s.classId));if(!list.length){c.innerHTML='<p class="text-xs italic text-ink-400 col-span-full text-center">Chưa có HS.</p>';return;}const onlineCount=list.filter(s=>onlineStudents.has(s.id)).length;const badge=document.getElementById('onlineCountBadge');if(badge)badge.innerText=`${onlineCount}/${list.length} online`;c.innerHTML=list.map(s=>{const isOn=onlineStudents.has(s.id);const cls=getClassById(s.classId);const init=(s.name||'').split(' ').map(n=>n[0]).slice(-2).join('').toUpperCase();return `<div class="flex items-center gap-2.5 p-2.5 rounded-xl border transition ${isOn?'bg-emerald-50 border-emerald-200':'bg-paper-50 border-ink-100'}"><div class="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-[11px] shrink-0" style="background:${isOn?'linear-gradient(135deg,#10b981,#059669)':'linear-gradient(135deg,#94a3b8,#64748b)'}">${init}</div><div class="flex-1 min-w-0"><p class="text-xs font-bold truncate">${escapeHtml(s.name)}</p><p class="text-[10px] text-ink-500 truncate">${cls?.name||''} • ${s.id}</p></div><span class="status-badge ${isOn?'online':'offline'}">${isOn?'<span class="online-dot"></span> Online':'<span class="offline-dot"></span> Offline'}</span></div>`;}).join('');}
function onAssignTypeChange(){const t=document.getElementById('assignmentType').value;document.getElementById('mcqBuilder').classList.toggle('hidden',!(t==='Trắc nghiệm'||t==='Hỗn hợp'));document.getElementById('tfBuilder').classList.toggle('hidden',!(t==='Đúng/Sai'||t==='Hỗn hợp'));}
function addMCQ(){mcqList.push({text:'',options:['','','',''],correct:-1,points:1});renderMCQBuilder();}
function addTF(){tfList.push({text:'',correct:null,points:1});renderTFBuilder();}
function hvMCQHasCorrect(q){return Array.isArray(q.correct)?q.correct.length>0:Number.isInteger(q.correct)&&q.correct>=0;}
function addMCQOption(index){const q=mcqList[index];if(!q)return;if(q.options.length>=8){showToast('Mỗi câu tối đa 8 phương án.','info');return;}q.options.push('');renderMCQBuilder();}
function removeMCQOption(index,optionIndex){const q=mcqList[index];if(!q)return;if(q.options.length<=2){showToast('Câu trắc nghiệm cần ít nhất 2 phương án.','info');return;}q.options.splice(optionIndex,1);if(Array.isArray(q.correct))q.correct=q.correct.filter(x=>x!==optionIndex).map(x=>x>optionIndex?x-1:x);else if(q.correct===optionIndex)q.correct=-1;else if(q.correct>optionIndex)q.correct--;q.parserNeedsReview=true;renderMCQBuilder();}
function renderMCQBuilder(){
    const c=document.getElementById('mcqList');if(!c)return;
    c.innerHTML=mcqList.map((q,i)=>{
      const correct=hvMCQHasCorrect(q);
      const selected=(j)=>Array.isArray(q.correct)?q.correct.includes(j):q.correct===j;
      return `<article class="bg-white p-3 sm:p-4 rounded-xl border ${correct?'border-emerald-200':'border-amber-300'} mb-3 space-y-3 shadow-sm">
        <div class="flex items-start gap-2"><span class="rounded-lg bg-cyan-100 text-cyan-900 px-2 py-1 text-[10px] font-black shrink-0">CÂU ${i+1}</span><input type="text" value="${escapeHtml(q.text)}" oninput="mcqList[${i}].text=this.value" placeholder="Nhập nội dung câu hỏi…" class="input-editorial flex-1 min-w-0 px-3 py-2 rounded-lg text-xs"><label class="text-[10px] text-ink-500 shrink-0">Điểm<input type="number" min="0.25" max="10" step="0.25" value="${Number(q.points)||1}" oninput="mcqList[${i}].points=Number(this.value)" class="input-editorial w-16 px-2 py-2 rounded-lg text-xs"></label><button type="button" onclick="mcqList.splice(${i},1);renderMCQBuilder()" class="text-rose-600 p-2" aria-label="Xóa câu ${i+1}"><i class="fa-solid fa-trash"></i></button></div>
        <div class="rounded-lg ${correct?'bg-emerald-50':'bg-amber-50'} px-3 py-2"><b class="text-[11px] ${correct?'text-emerald-800':'text-amber-800'}"><i class="fa-solid ${correct?'fa-circle-check':'fa-circle-exclamation'} mr-1"></i>${correct?'Đã đánh dấu đáp án đúng':'Chưa đánh dấu đáp án đúng'}</b><p class="text-[10px] text-ink-600 mt-0.5">Chọn nút tròn/ô vuông ở đầu phương án đúng bên dưới. ${q.multipleCorrect?'Có thể chọn nhiều đáp án.':'Chọn một đáp án duy nhất.'}</p></div>
        ${q.parserNeedsReview?'<p class="text-[10px] font-bold text-amber-700">Parser chưa chắc chắn hoặc thiếu dấu hiệu đáp án · giáo viên cần kiểm tra.</p>':''}
        ${q.parserWarnings?.length?`<p class="text-[10px] text-ink-500">Ghi chú parser: ${escapeHtml(q.parserWarnings.join(', '))}</p>`:''}
        <label class="text-[10px] flex items-center gap-2"><input type="checkbox" ${q.multipleCorrect?'checked':''} onchange="mcqList[${i}].multipleCorrect=this.checked;mcqList[${i}].correct=this.checked?(Array.isArray(mcqList[${i}].correct)?mcqList[${i}].correct:(mcqList[${i}].correct>=0?[mcqList[${i}].correct]:[])):(Array.isArray(mcqList[${i}].correct)?(mcqList[${i}].correct[0]??-1):mcqList[${i}].correct);renderMCQBuilder()"> Cho phép chọn nhiều đáp án đúng</label>
        <div class="space-y-2"><div class="text-[10px] font-black text-ink-600 uppercase tracking-wide">Các phương án — đánh dấu đáp án đúng tại đây</div>
        ${q.options.map((o,j)=>`<div class="flex items-center gap-2 rounded-lg border ${selected(j)?'border-emerald-400 bg-emerald-50':'border-ink-100 bg-slate-50'} p-2"><label class="flex items-center gap-1.5 shrink-0 cursor-pointer" title="Đánh dấu phương án ${String.fromCharCode(65+j)} là đáp án đúng"><input type="${q.multipleCorrect?'checkbox':'radio'}" name="mcq-correct-${i}" ${selected(j)?'checked':''} onchange="if(mcqList[${i}].multipleCorrect){const a=Array.isArray(mcqList[${i}].correct)?mcqList[${i}].correct:[];mcqList[${i}].correct=this.checked?[...new Set(a.concat(${j}))]:a.filter(x=>x!==${j});}else mcqList[${i}].correct=${j};mcqList[${i}].parserNeedsReview=false;renderMCQBuilder()" class="accent-emerald-600 w-4 h-4" aria-label="Đánh dấu phương án ${String.fromCharCode(65+j)} là đáp án đúng"><b class="text-xs ${selected(j)?'text-emerald-800':'text-ink-500'}">${String.fromCharCode(65+j)}.</b></label><input type="text" value="${escapeHtml(o)}" oninput="mcqList[${i}].options[${j}]=this.value" placeholder="Nội dung phương án ${String.fromCharCode(65+j)}" class="input-editorial flex-1 min-w-0 px-3 py-2 rounded-lg text-xs"><button type="button" onclick="removeMCQOption(${i},${j})" class="text-rose-500 px-2" aria-label="Xóa phương án ${String.fromCharCode(65+j)}"><i class="fa-solid fa-xmark"></i></button>${selected(j)?'<span class="text-[9px] font-black text-emerald-700">ĐÚNG</span>':''}</div>`).join('')}
        <button type="button" onclick="addMCQOption(${i})" class="btn-ghost text-[10px] font-bold px-3 py-2 rounded-lg" ${q.options.length>=8?'disabled':''}><i class="fa-solid fa-plus mr-1"></i>Thêm phương án</button></div>
      </article>`;
    }).join('');
}
function renderTFBuilder(){
    const c=document.getElementById('tfList');if(!c)return;
    c.innerHTML=tfList.map((q,i)=>`<div class="flex gap-2 items-start bg-white p-3 rounded-xl border border-ink-100 mb-2">
        <div class="flex-1 min-w-0 space-y-1"><input type="text" value="${escapeHtml(q.text)}" oninput="tfList[${i}].text=this.value" placeholder="Mệnh đề ${i+1}" class="input-editorial w-full px-3 py-2 rounded-lg text-xs"><label class="text-[10px] text-ink-500 inline-flex items-center gap-1">Điểm<input type="number" min="0.25" max="10" step="0.25" value="${Number(q.points)||1}" oninput="tfList[${i}].points=Number(this.value)" class="input-editorial w-16 px-2 py-1 rounded-lg text-xs"></label>
        ${q.parserNeedsReview?'<p class="text-[10px] font-bold text-amber-700">Parser chưa đủ căn cứ · giáo viên cần kiểm tra đáp án.</p>':''}${q.parserWarnings?.length?`<p class="text-[10px] text-ink-500">${escapeHtml(q.parserWarnings.join(', '))}</p>`:''}</div>
        <div class="flex flex-col gap-1"><select onchange="tfList[${i}].correct=this.value===''?null:(this.value==='true');tfList[${i}].parserNeedsReview=this.value===''" class="input-editorial px-2 py-2 rounded-lg text-xs font-bold"><option value="" ${q.correct===null?'selected':''}>Chưa chọn</option><option value="true" ${q.correct===true?'selected':''}>Đúng</option><option value="false" ${q.correct===false?'selected':''}>Sai</option></select><button type="button" onclick="tfList.splice(${i},1);renderTFBuilder()" class="text-rose-600 p-1" aria-label="Xóa mệnh đề"><i class="fa-solid fa-trash"></i></button></div>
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
function hvOMMLToText(fragment){
    try{
        const doc=new DOMParser().parseFromString('<root xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math">'+String(fragment||'')+'</root>','application/xml');
        if(doc.querySelector('parsererror'))return '';
        const direct=(node,name)=>Array.from(node.children||[]).find(x=>x.localName===name)||null;
        const val=(node)=>node?(node.getAttribute('m:val')||node.getAttribute('val')||node.textContent||''):'';
        const walk=(node)=>{
            if(!node)return '';
            const n=node.localName||'';
            const kids=Array.from(node.children||[]);
            if(n==='t')return node.textContent||'';
            if(n==='r')return kids.filter(x=>x.localName==='t').map(x=>x.textContent||'').join('')||node.textContent||'';
            if(n==='f')return '('+walk(direct(node,'num'))+')/('+walk(direct(node,'den'))+')';
            if(n==='sSup')return walk(direct(node,'e'))+'^('+walk(direct(node,'sup'))+')';
            if(n==='sSub')return walk(direct(node,'e'))+'_('+walk(direct(node,'sub'))+')';
            if(n==='sSubSup')return walk(direct(node,'e'))+'_('+walk(direct(node,'sub'))+')^('+walk(direct(node,'sup'))+')';
            if(n==='rad'){const d=direct(node,'deg'),e=direct(node,'e');return (d&&walk(d).trim()?'√['+walk(d)+']':'√')+'('+walk(e)+')';}
            if(n==='nary'){
                const pr=direct(node,'naryPr'),chr=pr?direct(pr,'chr'):null,sym=val(chr)||'∑';
                const low=direct(node,'sub'),high=direct(node,'sup'),body=direct(node,'e');
                return sym+(low?'_('+walk(low)+')':'')+(high?'^('+walk(high)+')':'')+' '+walk(body);
            }
            if(n==='d'){
                const pr=direct(node,'dPr'),beg=pr?direct(pr,'begChr'):null,end=pr?direct(pr,'endChr'):null;
                const left=val(beg)||'(',right=val(end)||')';return left+kids.filter(x=>x.localName==='e').map(walk).join(', ')+right;
            }
            if(n==='bar')return 'overline('+walk(direct(node,'e'))+')';
            if(n==='acc')return 'accent('+walk(direct(node,'e'))+')';
            if(n==='func')return kids.map(walk).join('');
            if(n==='limLow')return walk(direct(node,'e'))+'_('+walk(direct(node,'lim'))+')';
            if(n==='limUpp')return walk(direct(node,'e'))+'^('+walk(direct(node,'lim'))+')';
            if(n==='m')return '['+kids.filter(x=>x.localName==='mr').map(row=>Array.from(row.children||[]).filter(x=>x.localName==='e').map(walk).join(' | ')).join('; ')+']';
            return kids.map(walk).join('');
        };
        const roots=Array.from(doc.documentElement.children||[]);return roots.map(walk).join('').replace(/\s+/g,' ').trim();
    }catch(_){return String(fragment||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();}
}
function hvDocxXmlToText(xml){
    const decoded=hvDecodeEntities(String(xml||''));
    const paragraphText=function(p){
        let out='',m;const runRe=/<m:oMathPara(?:\s[^>]*)?>[\s\S]*?<\/m:oMathPara>|<m:oMath(?:\s[^>]*)?>[\s\S]*?<\/m:oMath>|<(?:w|m):r(?:\s[^>]*)?>([\s\S]*?)<\/(?:w|m):r>|<w:tab\s*\/>|<w:br[^>]*\/>/g;
        while((m=runRe.exec(p))){
            if(/^<m:oMath/.test(m[0])){out+=hvOMMLToText(m[0]);continue;}
            if(m[1]===undefined){out+=m[0].indexOf('<w:tab')===0?'\t':'\n';continue;}
            const run=m[1],rp=(run.match(/<(?:w|m):rPr\b[\s\S]*?<\/(?:w|m):rPr>/)||[''])[0],styles=[];
            if(/<w:b(?:\s|\/>|>)/.test(rp)&&!/<w:b[^>]*w:val=["'](?:0|false|off|none)["']/i.test(rp))styles.push('bold');
            if(/<w:u(?:\s|\/>|>)/.test(rp)&&!/<w:u[^>]*w:val=["'](?:0|false|off|none)["']/i.test(rp))styles.push('underline');
            const color=(rp.match(/<w:color[^>]*w:val=["']([^"']+)["']/)||[])[1];if(color&&color.toLowerCase()!=='auto')styles.push('color='+color.toLowerCase());
            const hi=(rp.match(/<w:highlight[^>]*w:val=["']([^"']+)["']/)||[])[1];if(hi&&!/^(?:none|0|false)$/i.test(hi))styles.push('highlight='+hi.toLowerCase());
            const shd=(rp.match(/<w:shd[^>]*w:fill=["']([^"']+)["']/)||[])[1];if(shd&&shd.toLowerCase()!=='auto'&&!/^(?:none|0|ffffff)$/i.test(shd))styles.push('fill='+shd.toLowerCase());
            if(styles.length)out+='⟦HVSTYLE:'+styles.join(',')+'⟧';
            const textRe=/<(?:w|m):t(?:\s[^>]*)?>([\s\S]*?)<\/(?:w|m):t>/g;let t;while((t=textRe.exec(run)))out+=hvDecodeEntities(t[1]);
        }
        const descr=(p.match(/<wp:docPr[^>]*descr=["']([^"']+)["']/i)||[])[1];if(descr)out+=' [Hình: '+hvDecodeEntities(descr)+']';
        return out.trim();
    };
    const tableText=function(tbl){
        const rows=tbl.match(/<w:tr\b[\s\S]*?<\/w:tr>/g)||[];
        return rows.map(row=>{
            const cells=row.match(/<w:tc\b[\s\S]*?<\/w:tc>/g)||[];
            return cells.map(cell=>(cell.match(/<w:p\b[\s\S]*?<\/w:p>/g)||[]).map(paragraphText).filter(Boolean).join(' ')).join('\t');
        }).filter(x=>x.trim()).join('\n');
    };
    const out=[],body=(String(xml||'').match(/<w:body\b[\s\S]*?<\/w:body>/)||[String(xml||'')])[0];
    const blockRe=/<w:p\b[\s\S]*?<\/w:p>|<w:tbl\b[\s\S]*?<\/w:tbl>/g;let m;
    while((m=blockRe.exec(body))){const block=m[0];if(block.startsWith('<w:tbl'))out.push(tableText(block));else out.push(paragraphText(block));}
    return out.filter(Boolean).join('\n').replace(/\n{3,}/g,'\n\n').trim();
}
function hvExamStripStyle(s){
    return String(s||'')
        .replace(/[⟦\[]+\s*HVSTYLE\s*:[^⟧\]]*[⟧\]]+/gi,'')
        .replace(/\[\[?HVSTYLE:[^\]]+\]\]?/gi,'')
        .replace(/\[!b:\$([\s\S]*?)\$\]/gi,'$1')
        .replace(/\[!i:\$([\s\S]*?)\$\]/gi,'$1')
        .replace(/\[!u:\$([\s\S]*?)\$\]/gi,'$1')
        .replace(/\[!m:\$((?:math_?type|mathtype)_?\d+)\$\]/gi,'〔công thức〕')
        .replace(/\[!m:\$([\s\S]*?)\$\]/gi,'$1')
        .replace(/\[(?:img|image)_?\d+\]/gi,'〔hình minh họa〕')
        .replace(/\s+/g,' ').trim();
}
function hvExamStyles(s){const text=String(s||''),a=text.match(/⟦HVSTYLE:([^⟧]+)⟧/gi)||[],b=text.match(/\[HVSTYLE:([^\]]+)\]/gi)||[];return a.concat(b).flatMap(x=>{const m=x.match(/HVSTYLE:([^⟧\]]+)/i);return m?m[1].split(','):[];}).filter(Boolean);}
function hvExamNormalize(s){return hvExamStripStyle(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').replace(/[^a-z0-9]+/g,' ').trim();}
function hvExamParseAnswerKey(source){
    const text=String(source||''),map={},orderedTF={},orderedShort={};
    const headingRe=/(?:^|\n)\s*(?:BẢNG\s+ĐÁP\s+ÁN|ĐÁP\s+ÁN(?:\s+THAM\s+KHẢO)?|ANSWER\s+KEY|HẾT)\s*(?=\n|$)/ig;let hm,tailStart=-1;while((hm=headingRe.exec(text)))tailStart=hm.index+hm[0].indexOf(hm[0].trim());
    if(tailStart<0)return map;
    const tail=text.slice(tailStart),lines=tail.split(/\r?\n/).map(x=>hvExamStripStyle(x)).filter(Boolean);
    // Explicit per-question notation has the highest priority.
    let m;const mcq=/(?:Câu\s*)?(\d+)\s*[-.:)]\s*([A-H](?:\s*[,;/]\s*[A-H])*)\b/gi;
    while((m=mcq.exec(tail))){const answers=m[2].toUpperCase().split(/\s*[,;]\s*/).filter(Boolean);map[Number(m[1])]={type:'mcq',answer:answers.length>1?answers:answers[0]};}
    const compact=/(?:^|[ \t,;])(?:Câu[ \t]*)?(\d{1,3})[ \t]+([A-H])(?=[ \t,;|]|$)/gim;while((m=compact.exec(tail)))if(!map[Number(m[1])])map[Number(m[1])]={type:'mcq',answer:m[2].toUpperCase()};
    const tf=/(?:Câu\s*)?(\d+)\s*[:.]\s*((?:[a-h]\s*[-:=]\s*[đdsf]|[đdsf])(?:\s*[,;]\s*(?:[a-h]\s*[-:=]\s*[đdsf]|[đdsf])){1,7})/gi;
    while((m=tf.exec(tail))){const bits={},re=/([a-h])\s*[-:=]\s*([đdsf])/gi;let b;while((b=re.exec(m[2])))bits[b[1].toLowerCase()]=/[đd]/i.test(b[2]);if(Object.keys(bits).length)map[Number(m[1])]={type:'tf',answers:bits};}
    const shortInline=/(?:Câu\s*)(\d+)\s*[-.:)]\s*(-?\d+(?:[,.]\d+)?)/gi;while((m=shortInline.exec(tail)))if(!map[Number(m[1])])map[Number(m[1])]={type:'short',answer:m[2].replace(',','.').trim()};
    // Parse table-like answer keys emitted by PDF.js: a horizontal row of question numbers
    // followed by a horizontal row of answers (the common school-exam layout).
    const splitDelimited=(line,delimiter)=>{const out=[];let cur='',quoted=false;for(let i=0;i<line.length;i++){const ch=line[i];if(ch==='"'){if(quoted&&line[i+1]==='"'){cur+='"';i++;}else quoted=!quoted;}else if(ch===delimiter&&!quoted){out.push(cur.trim());cur='';}else cur+=ch;}out.push(cur.trim());return out.filter(Boolean);};
    const cells=line=>{const value=String(line||'');if(value.includes('\t'))return splitDelimited(value,'\t');if(value.includes('|'))return splitDelimited(value,'|');if(value.includes(';'))return splitDelimited(value,';');if(value.includes(',')&&(value.includes('\",\"')||/^\s*\"/.test(value)||/^\s*\d{1,3}(?:\s*,\s*\d{1,3}){3,}\s*$/.test(value)))return splitDelimited(value,',');return value.split(/\s{2,}/).map(x=>x.trim()).filter(Boolean);};
    const tokens=line=>{const c=cells(line);return c.length>1?c:line.trim().split(/\s+/).filter(Boolean);};
    const numericRows=[];
    for(let i=0;i<lines.length;i++){
        const tableCells=cells(lines[i]),t=tableCells.length>=4?tableCells:tokens(lines[i]);
        if(t.length>=1&&t.length<=120&&t.every(x=>/^\d{1,3}$/.test(x))){
            // Numeric row may be space-separated, tabular, or CSV from an Excel source.
            numericRows.push({line:i,nums:t.map(Number)});
        }
    }
    const isTFChar=x=>/^[ĐđDSsfF]$/.test(String(x||''));
    const isTFToken=x=>/^(?:[ĐđDđSsFf](?:[ĐđDđSsfF]){1,7}|[ĐđDđSsfF](?:\s*[/,-]\s*[ĐđDđSsfF]){1,7})$/.test(String(x||''));
    const toTF=x=>{const chars=String(x||'').replace(/[\s,;/|-]/g,'').toUpperCase().replace(/D/g,'Đ').replace(/F/g,'S');if(!/^[ĐS]{2,8}$/.test(chars))return null;const ans={};[...chars].forEach((v,i)=>ans[String.fromCharCode(97+i)]=v==='Đ');return ans;};
    for(const row of numericRows){
        let answerLine=-1,answerTokens=[];
        for(let j=row.line+1;j<Math.min(lines.length,row.line+5);j++){
            const t=tokens(lines[j]),norm=hvExamNormalize(lines[j]);
            if(!t.length||/^dap an$/.test(norm)||/^het$/.test(norm)||t.every(x=>/^\d{1,3}$/.test(x)))continue;
            answerLine=j;answerTokens=t;break;
        }
        if(answerLine<0)continue;
        // A simple numbered header 1..N plus N answer letters.
        const seq=row.nums.every((n,i)=>n===i+1);
        if(seq&&answerTokens.length===row.nums.length&&answerTokens.every(x=>/^[A-H](?:\s*[,;/]\s*[A-H])*$/i.test(x))){
            answerTokens.forEach((a,i)=>{if(!map[i+1]){const answers=a.toUpperCase().split(/\s*[,;/]\s*/).filter(Boolean);map[i+1]={type:'mcq',answer:answers.length>1?answers:answers[0]};}});continue;
        }
        // Merged answer cells: e.g. SĐĐS | ĐSĐS | 9,63 | 2,4 ...
        const groups=[];let cur=[];
        row.nums.forEach((n,i)=>{if(n===1&&cur.length){groups.push(cur);cur=[];}cur.push(n);});if(cur.length)groups.push(cur);
        const cellValues=cells(lines[answerLine]);const merged=cellValues.length>1?cellValues:answerTokens;
        // Numeric short-answer results may share the same row with compact Đ/S strings.
        // Parse this sequence even when the table has only one numeric header group.
        const shortValues=merged.filter(x=>/^-?\d+(?:[,.]\d+)?$/.test(String(x||'')));
        if(shortValues.length>=1)shortValues.forEach((v,i)=>{orderedShort[i+1]={type:'short',answer:String(v).replace(',','.').trim()};});
        if(merged.length>=2&&groups.length>=2){
            let gi=0;
            for(let k=0;k<groups.length&&gi<merged.length;k++){
                const token=merged[gi];
                if(groups[k].length>=2&&isTFToken(token)){
                    const ans=toTF(token);if(ans)orderedTF[k+1]={type:'tf',answers:ans};gi++;
                }else if(groups[k].length>=4&&merged.slice(gi,gi+4).length===4&&merged.slice(gi,gi+4).every(isTFChar)){
                    const ans=toTF(merged.slice(gi,gi+4).join(''));if(ans)orderedTF[k+1]={type:'tf',answers:ans};gi+=4;
                }else if(groups[k].length>=1&&/^-?\d+(?:[,.]\d+)?$/.test(token)){
                    orderedShort[k+1]={type:'short',answer:token.replace(',','.').trim()};gi++;
                }
            }
        }
        // A compact true/false answer row may have no repeated header groups.
        if(merged.length>=1&&groups.length>=1){
            merged.forEach((token,i)=>{if(isTFToken(token)){const ans=toTF(token);if(ans&&!orderedTF[i+1])orderedTF[i+1]={type:'tf',answers:ans};}else if(i<groups.length&&groups[i].length===4&&merged.slice(i*4,i*4+4).length===4&&merged.slice(i*4,i*4+4).every(isTFChar)){const ans=toTF(merged.slice(i*4,i*4+4).join(''));if(ans&&!orderedTF[i+1])orderedTF[i+1]={type:'tf',answers:ans};}});
        }
    }
    map.__tf=orderedTF;map.__short=orderedShort;
    return map;
}
function hvExamOutlierOption(options){
    const signatures=options.map(o=>({label:o.label,style:hvExamStyles(o.raw).sort().join('|')}));
    const counts=new Map();signatures.forEach(x=>counts.set(x.style,(counts.get(x.style)||0)+1));
    const ranked=Array.from(counts.entries()).sort((a,b)=>b[1]-a[1]);
    if(ranked.length<2||ranked[0][1]<2||ranked[0][1]!==options.length-1)return null;
    const outlier=signatures.filter(x=>x.style!==ranked[0][0]);
    return outlier.length===1?outlier[0].label:null;
}
function hvExamDeterministicParse(source){
    const original=String(source||'');let lines=original.replace(/\r/g,'').split('\n').map(x=>x.trim()).filter(Boolean);
    // Separate answer table from exam body. Flatten horizontally laid-out choices.
    const answerMap=hvExamParseAnswerKey(original);
    const keyIndex=lines.findIndex(x=>/^(?:BẢNG\s+ĐÁP\s+ÁN|ĐÁP\s+ÁN(?:\s+THAM\s+KHẢO)?|ANSWER\s+KEY|HẾT\s*$)/i.test(hvExamStripStyle(x)));
    if(keyIndex>=0)lines=lines.slice(0,keyIndex);
    lines=lines.flatMap(line=>line.replace(/(\[[xX]\]|\*|[✓✔])\s+(?=[A-H][.)]\s)/g,'$1\u0001').replace(/\s+(?=(?:⟦HVSTYLE:[^⟧]*⟧)*(?:[A-H][.)])\s+)/g,'\n').split('\n').map(x=>x.replace(/\u0001/g,' ').trim()).filter(Boolean));
    const questionStart=/^(?:(?:Câu|Bài|Question)\s*(\d+)\s*[.:)]?|(\d{1,3})[.)]\s+)/i;
    const blocks=[];let current=null,activeSection='',inExplanation=false;
    for(const raw of lines){
        const line=hvExamStripStyle(raw);if(!line)continue;
        if(/^(?:PHẦN|PART)\s*(?:[IVX]+|\d+)?[.:)]?/i.test(line)||/^[IVX]+[.:)]\s*$/i.test(line)||/^(?:Câu hỏi chùm|Nhóm câu hỏi)\s*\d*/i.test(line)){activeSection=line;continue;}
        const qm=line.match(questionStart);
        if(qm){if(current)blocks.push(current);const n=Number(qm[1]||qm[2]);current={index:n,section:activeSection,raw:[raw],stem:line.replace(questionStart,'').trim()};inExplanation=false;continue;}
        if(current){current.raw.push(raw);if(/^(?:Lời giải|Hướng dẫn(?:\s+giải)?|Giải thích(?:\s+chi tiết)?)[.:]?/i.test(line)){inExplanation=true;const detail=line.replace(/^(?:Lời giải|Hướng dẫn(?:\s+giải)?|Giải thích(?:\s+chi tiết)?)[.:]?\s*/i,'');if(detail)current.explanation=(current.explanation?current.explanation+' ':'')+detail;}else if(inExplanation){current.explanation=(current.explanation?current.explanation+' ':'')+line;}}
    }
    if(current)blocks.push(current);
    const questions=[],fallback=[];
    for(const block of blocks){
        const rawText=block.raw.join('\n');
        const optionLines=[];const tfLines=[];const other=[];let explanationMode=false;
        for(const raw of block.raw){
            const cleanRaw=hvExamStripStyle(raw);if(/^(?:Lời giải|Hướng dẫn(?:\s+giải)?|Giải thích(?:\s+chi tiết)?)[.:]?/i.test(cleanRaw)){explanationMode=true;continue;}if(explanationMode)continue;
            const explicitlyMarked=/^\s*(?:\*|\[x\]|[✓✔])/i.test(raw.replace(/^(?:\s*⟦HVSTYLE:[^⟧]*⟧)+/,''));let labelLine=raw.replace(/^(?:\s*⟦HVSTYLE:[^⟧]*⟧)+/,'').replace(/^\s*(?:\*\s*|[✓✔]\s*|\[x\]\s*)/i,'');let m=labelLine.match(/^\s*([A-H])[.)]\s*(.*)$/);if(m)optionLines.push({label:m[1].toUpperCase(),text:hvExamStripStyle(m[2]),raw,explicitlyMarked});
            else {labelLine=raw.replace(/^(?:\s*⟦HVSTYLE:[^⟧]*⟧)+/,'');m=labelLine.match(/^\s*([a-h])[).]\s*(.*)$/);if(m)tfLines.push({label:m[1].toLowerCase(),text:hvExamStripStyle(m[2]),raw});else other.push(hvExamStripStyle(raw));}
        }
        const sectionText=hvExamNormalize(block.section||'');const answer=/(?:^|\s)phan ii(?:\s|$)|(?:^|\s)phan 2(?:\s|$)|(?:^|\s)part ii(?:\s|$)/.test(sectionText)?(answerMap.__tf?.[block.index]||answerMap[block.index]):(/(?:^|\s)phan iii(?:\s|$)|(?:^|\s)phan 3(?:\s|$)|(?:^|\s)part iii(?:\s|$)/.test(sectionText)?(answerMap.__short?.[block.index]||answerMap[block.index]):answerMap[block.index]);
        if(optionLines.length>=2){
            let correct=-1,correctLabels=[],confidence=.66,warnings=[];
            const explicit=optionLines.filter(o=>o.explicitlyMarked);
            if(answer&&answer.type==='mcq'){correctLabels=Array.isArray(answer.answer)?answer.answer:[answer.answer];correct=correctLabels[0]?correctLabels[0].charCodeAt(0)-65:-1;confidence=correct>=0&&optionLines.some(o=>o.label===correctLabels[0])?.96:.52;if(correct<0)warnings.push('ANSWER_KEY_LABEL_NOT_FOUND');}
            else if(explicit.length){correctLabels=explicit.map(o=>o.label);correct=correctLabels[0]?correctLabels[0].charCodeAt(0)-65:-1;confidence=.94;warnings.push('ANSWER_INFERRED_FROM_EXPLICIT_MARKER');}
            else {const expMatch=String(block.explanation||'').match(/(?:chọn(?:\s+đáp\s+án)?\s*(?::|là)?\s*|đáp\s+án\s+đúng\s*(?::|là)\s*|kết\s+luận\s*(?::|là)\s*)([A-H](?:\s*[,;]\s*[A-H])?)(?=$|[\s.,;])/i);if(expMatch){correctLabels=expMatch[1].toUpperCase().split(/\s*[,;]\s*/);correct=optionLines.findIndex(o=>o.label===correctLabels[0]);confidence=.90;warnings.push('ANSWER_INFERRED_FROM_EXPLANATION');}}
            if(!correctLabels.length){const marked=hvExamOutlierOption(optionLines);if(marked){correct=marked.charCodeAt(0)-65;correctLabels=[marked];confidence=.88;warnings.push('ANSWER_INFERRED_FROM_STYLE_OUTLIER');}else warnings.push('MISSING_ANSWER_KEY');}
            if(new Set(optionLines.map(o=>o.label)).size!==optionLines.length)warnings.push('DUPLICATE_OPTION_LABEL');
            if(optionLines.some(o=>!o.text))warnings.push('EMPTY_OPTION');
            const stem=other.filter(x=>!/^⟦/.test(x)&&! /^(?:Lời giải|Hướng dẫn|Giải thích)/i.test(x)).join(' ').replace(/^(?:Câu|Bài|Question)\s*\d+\s*[.:)]?\s*/i,'').trim();
            const correctIndices=correctLabels.map(label=>String(label).charCodeAt(0)-65).filter(i=>i>=0&&i<8&&optionLines.some(o=>o.label===String.fromCharCode(65+i)));const maxOption=Math.max(3,...optionLines.map(o=>o.label.charCodeAt(0)-65));const optionArray=Array.from({length:Math.min(8,maxOption+1)},(_,i)=>{const found=optionLines.find(o=>o.label.charCodeAt(0)-65===i);return found?found.text:'';});const q={type:'mcq',text:stem||block.stem,options:optionArray,answer:correctIndices.length>1?correctLabels.join(','):(correctLabels[0]||''),multipleCorrect:correctIndices.length>1,explanation:block.explanation||'',confidence,needsReview:true,warnings,sourceIndex:block.index,section:block.section};
            questions.push(q);if(confidence<.85)fallback.push({index:block.index,text:hvExamStripStyle(rawText),reason:warnings.join(',')});
        }else if(tfLines.length>=2){
            const tfAnswers=answer&&answer.type==='tf'?answer.answers:{};
            const sharedStem=other.filter(x=>x&&!/^(?:Lời giải|Hướng dẫn|Giải thích)/i.test(x)).join(' ').trim();
            tfLines.forEach(item=>{const has=Object.prototype.hasOwnProperty.call(tfAnswers,item.label);const conf=has?.96:.55;const fullText=[sharedStem,item.text].filter(Boolean).join(' — ');const q={type:'tf',text:fullText||item.text,answer:has?(tfAnswers[item.label]?'true':'false'):'',explanation:block.explanation||'',confidence:conf,needsReview:true,warnings:has?[]:['MISSING_TRUE_FALSE_KEY'],sourceIndex:block.index,section:block.section};questions.push(q);if(conf<.85)fallback.push({index:block.index,text:hvExamStripStyle(rawText),reason:'MISSING_TRUE_FALSE_KEY'});});
        }else{
            const stem=other.join(' ').replace(/^(?:Câu|Bài|Question)\s*\d+\s*[.:)]?\s*/i,'').trim();
            const ans=answer&&answer.type==='short'?answer.answer:'';
            const fill=/điền|khuyết|trả lời ngắn|kết quả là/i.test(stem)||!!ans;
            const q={type:fill?'fill':'essay',text:stem||block.stem,answer:ans,explanation:block.explanation||'',confidence:ans?.91:.58,needsReview:true,warnings:ans?[]:['ANSWER_NOT_RESOLVED'],sourceIndex:block.index,section:block.section};
            if(q.text)questions.push(q);if(q.confidence<.85)fallback.push({index:block.index,text:hvExamStripStyle(rawText),reason:q.warnings.join(',')});
        }
    }
    const valid=questions.filter(q=>q.text&&q.text.length>2);
    const keyQuestionCount=Object.keys(answerMap).filter(k=>/^\d+$/.test(k)).length,parsedMCQCount=valid.filter(q=>q.type==='mcq').length;
    if(keyQuestionCount&&keyQuestionCount!==parsedMCQCount){valid.filter(q=>q.type==='mcq').forEach(q=>{q.warnings=(q.warnings||[]).concat('ANSWER_KEY_COUNT_MISMATCH');if(q.confidence>.84)q.confidence=.84;});valid.filter(q=>q.type==='mcq').forEach(q=>fallback.push({index:q.sourceIndex,text:hvExamStripStyle((blocks.find(b=>b.index===q.sourceIndex)||{raw:[]}).raw.join('\n')),reason:'ANSWER_KEY_COUNT_MISMATCH'}));}
    return {title:'',topic:'',questions:valid,blocks:blocks.length,answerMap,fallback,confidence:valid.length?valid.reduce((a,q)=>a+q.confidence,0)/valid.length:0,warnings:keyQuestionCount&&keyQuestionCount!==parsedMCQCount?['ANSWER_KEY_COUNT_MISMATCH']:[],sourceTail:original.length>42000?original.slice(42000):''};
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
function hvPdfItemsToStyledText(items){
    const rows=[];
    (items||[]).filter(x=>String(x.str||'').trim()).forEach(item=>{
        const tr=item.transform||[1,0,0,1,0,0],x=Number(tr[4]||0),y=Number(tr[5]||0);
        let row=rows.find(r=>Math.abs(r.y-y)<3);if(!row){row={y,items:[]};rows.push(row);}
        row.items.push({x,text:String(item.str||''),font:String(item.fontName||'')});
    });
    rows.sort((a,b)=>b.y-a.y);
    return rows.map(row=>{
        const items=row.items.sort((a,b)=>a.x-b.x);
        return items.map((item,i)=>{
            const bold=/bold|black|semibold|demi/i.test(item.font),marker=bold?'⟦HVSTYLE:bold⟧':'';
            const gap=i&&item.x-(items[i-1].x+items[i-1].text.length*4)>18?'    ':' ';
            return marker+gap+item.text;
        }).join('').trim();
    }).join('\n');
}

async function hvReadPDFTextForHub(file){
    if(typeof hvEnsure==='function')await hvEnsure('pdfjs');
    if(!window.pdfjsLib)throw new Error('Không tải được bộ đọc PDF.');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const pdf=await window.pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;const all=[];const maxPages=Math.min(pdf.numPages,120);window.hvPdfReadWarning=pdf.numPages>maxPages?'PDF có '+pdf.numPages+' trang; phiên hiện xử lý '+maxPages+' trang đầu. Hãy chia tệp nếu cần đọc phần còn lại.':'';
    const needsOCR=[];
    for(let i=1;i<=maxPages;i++){
        const page=await pdf.getPage(i),tc=await page.getTextContent(),text=hvPdfItemsToStyledText(tc.items).trim();
        if(text.replace(/\s/g,'').length>=35)all.push(text);else{all.push('');needsOCR.push({page,index:i-1});}
    }
    if(needsOCR.length){if(typeof hvEnsure==='function')await hvEnsure('tesseract');if(!window.Tesseract)throw new Error('PDF có trang scan nhưng chưa tải được OCR cục bộ.');
        for(let i=0;i<needsOCR.length;i++){const item=needsOCR[i],viewport=item.page.getViewport({scale:1.7}),canvas=document.createElement('canvas');canvas.width=viewport.width;canvas.height=viewport.height;await item.page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;const result=await window.Tesseract.recognize(canvas,'vie+eng');all[item.index]=result.data.text||'';if(i%3===0){const st=document.getElementById('assignmentParserStatus');if(st)st.textContent='OCR cục bộ: đã xử lý '+(i+1)+'/'+needsOCR.length+' trang scan…';}}
    }
    return all.join('\n').trim();
}
function hvXmlTextContent(xml,tagNames){
    const out=[];const doc=new DOMParser().parseFromString(String(xml||''),'application/xml');if(doc.querySelector('parsererror'))return '';
    const selectors=tagNames||['p','h'];selectors.forEach(tag=>{const nodes=Array.from(doc.getElementsByTagNameNS('*',tag));nodes.forEach(n=>{const t=(n.textContent||'').replace(/\s+/g,' ').trim();if(t)out.push(t);});});return out.join('\n');
}
function hvExtractPptxText(zip){
    const names=zip.names.filter(n=>/^ppt\/slides\/slide\d+\.xml$/i.test(n)).sort((a,b)=>Number((a.match(/slide(\d+)/i)||[])[1])-Number((b.match(/slide(\d+)/i)||[])[1]));return (async()=>{const out=[];for(let i=0;i<names.length;i++){const bytes=await zip.get(names[i]);if(!bytes)continue;const xml=new TextDecoder().decode(bytes),doc=new DOMParser().parseFromString(xml,'application/xml');const paras=Array.from(doc.getElementsByTagName('a:p'));const lines=paras.map(p=>Array.from(p.getElementsByTagName('a:t')).map(t=>t.textContent||'').join('')).filter(Boolean);if(lines.length)out.push('[TRANG '+(i+1)+']\n'+lines.join('\n'));}return out.join('\n\n');})();
}
function hvRtfToText(raw){
    let s=String(raw||'').replace(/\\\\'[0-9a-f]{2}/gi,m=>String.fromCharCode(parseInt(m.slice(2),16))).replace(/\\par[d]?\b/g,'\n').replace(/\\tab\b/g,'\t').replace(/\\line\b/g,'\n').replace(/\\'[0-9a-f]{2}/gi,m=>String.fromCharCode(parseInt(m.slice(2),16))).replace(/\\u(-?\d+)\??/g,(_,n)=>String.fromCharCode((Number(n)+65536)%65536)).replace(/\\[a-zA-Z]+-?\d* ?/g,'').replace(/[{}]/g,'');
    return s.replace(/\n{3,}/g,'\n\n').trim();
}
async function hvExtractAssignmentText(file){
    const name=(file.name||'').toLowerCase(),ext=(name.match(/\.([a-z0-9]+)$/)||[])[1]||'';
    if(['docx','docm'].includes(ext)){if(typeof DecompressionStream==='undefined')throw new Error('Trình duyệt không hỗ trợ đọc Word OpenXML.');const zip=await hvReadZip(await file.arrayBuffer()),xml=await zip.get('word/document.xml');if(!xml)throw new Error('Không đọc được nội dung Word.');return hvDocxXmlToText(new TextDecoder().decode(xml));}
    if(ext==='doc'){
        if(typeof hvEnsure==='function')await hvEnsure('doc');if(typeof window.docToText!=='function')throw new Error('Không tải được bộ đọc Word .doc cũ. Hãy lưu lại thành .docx hoặc thử DOCX.');
        const text=window.docToText(await file.arrayBuffer());if(!text)throw new Error('Tệp DOC cũ được mã hóa hoặc hỏng, không thể đọc trực tiếp.');return String(text);
    }
    if(['xlsx','xls','xlsm','csv'].includes(ext)){if(typeof hvEnsure==='function')await hvEnsure('xlsx');if(!window.XLSX)throw new Error('Không tải được bộ đọc bảng tính.');const wb=window.XLSX.read(await file.arrayBuffer(),{type:'array',cellText:true,cellDates:true});return wb.SheetNames.map(n=>'[BẢNG '+n+']\n'+window.XLSX.utils.sheet_to_csv(wb.Sheets[n],{FS:'\t',RS:'\n'})).join('\n\n');}
    if(ext==='pdf')return hvReadPDFTextForHub(file);
    if(ext==='pptx'){const zip=await hvReadZip(await file.arrayBuffer());const text=await hvExtractPptxText(zip);if(!text)throw new Error('Không tìm thấy văn bản trong PowerPoint.');return text;}
    if(ext==='odt'){const zip=await hvReadZip(await file.arrayBuffer()),xml=await zip.get('content.xml');if(!xml)throw new Error('Không đọc được ODT.');return hvXmlTextContent(new TextDecoder().decode(xml),['h','p']);}
    if(ext==='rtf')return hvRtfToText(await file.text());
    if(['txt','md','html','htm','xml','json'].includes(ext)||/^text\//.test(file.type||'')){const raw=await file.text();if(['html','htm','xml'].includes(ext)){const doc=new DOMParser().parseFromString(raw,'text/html');return (doc.body?.textContent||doc.documentElement?.textContent||'').replace(/\s+/g,' ').trim();}return raw;}
    if(/^image\//.test(file.type||'')||/\.(png|jpe?g|webp|bmp|tif{1,2})$/i.test(name)){if(typeof hvEnsure==='function')await hvEnsure('tesseract');if(!window.Tesseract)throw new Error('Không tải được OCR cục bộ.');const r=await window.Tesseract.recognize(file,'vie+eng');return r.data.text||'';}
    throw new Error('Định dạng chưa hỗ trợ. Hỗ trợ PDF, DOC/DOCX, XLS/XLSX/CSV, PPTX, ODT, RTF, TXT/MD và ảnh PNG/JPG/WEBP/BMP/TIFF.');
}
async function handleAssignmentSourceSelect(e){
    const files=Array.from(e.target.files||[]);e.target.value='';if(!files.length)return;hvAssignmentSourceRaw='';
    const status=document.getElementById('assignmentSourceFileList'),progress=document.getElementById('assignmentParserStatus');
    if(files.length>8){showToast('Mỗi lần chọn tối đa 8 tệp nguồn.','error');return;}
    const firstTitle=document.getElementById('assignmentTitle');if(firstTitle&&!firstTitle.value.trim()){firstTitle.value=String(files[0].name||'Đề từ tài liệu').replace(/\.[^.]+$/,'').slice(0,160);}
    let extracted=0,failed=[];const names=[];
    if(progress)progress.textContent='Đang đọc cấu trúc tệp bằng parser cục bộ, không gọi AI…';
    for(const f of files){try{if(f.size>40*1024*1024)throw new Error('Tệp vượt quá 40 MB.');const text=await hvExtractAssignmentText(f);if(!text||!text.trim())throw new Error('Không trích xuất được văn bản.');hvAssignmentSourceRaw+=(hvAssignmentSourceRaw?'\n\n':'')+'--- NGUỒN: '+f.name+' ---\n'+text.trim();extracted++;names.push(f.name);}catch(err){failed.push(f.name+': '+(err.message||err));}}
    if(status)status.textContent=(names.length?'Đã đọc nguồn: '+names.join(', ')+'. ':'')+(failed.length?'Chưa đọc được: '+failed.join(' · '):'Đang tách câu hỏi, phương án và bảng đáp án bằng JavaScript/Regex.');
    if(extracted){if(progress)progress.textContent='Đã trích xuất '+extracted+' tệp. Parser thuần đang phân loại câu hỏi và đối chiếu bảng đáp án…';const ok=hvAnalyzeAssignmentSource({auto:true});if(!ok&&progress)progress.textContent='Đã đọc nội dung nhưng chưa nhận diện đủ cấu trúc câu. Hãy kiểm tra định dạng câu/đáp án hoặc bổ sung trong builder; bộ phân tích không dùng AI.';}
    if(failed.length)showToast('Một số tệp chưa đọc được: '+failed.map(x=>x.split(':')[0]).join(', '),'error');
    if(!extracted&&progress)progress.textContent='Chưa đọc được tệp. Kiểm tra định dạng, dung lượng và thử lưu lại tệp nguồn; chức năng này không cần AI/API.';
}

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
function hvAnalyzeAssignmentSource(options){
    options=options||{};const visibleSource=String(document.getElementById('assignmentDescription')?.value||'').trim();const source=String(hvAssignmentSourceRaw||visibleSource||'').trim();
    if(!source){showToast('Hãy chọn tệp đề hoặc nhập nội dung văn bản trước khi phân tích.','error');return false;}
    const button=document.getElementById('analyzeAssignmentBtn'),progress=document.getElementById('assignmentParserStatus');if(button){button.disabled=true;button.dataset.oldText=button.textContent;button.textContent='Đang phân tích bằng code…';}
    try{
        const parsed=hvExamDeterministicParse(source);if(!parsed.questions.length){if(progress)progress.textContent='Parser chưa nhận diện được ranh giới câu hỏi. Nội dung nguồn vẫn được giữ trong bộ nhớ; hãy kiểm tra định dạng đánh số (Câu 1, 1., A., B.) hoặc bổ sung thủ công.';return false;}
        hvApplyParsedQuestions(parsed);
        const mcq=parsed.questions.filter(q=>q.type==='mcq').length,tf=parsed.questions.filter(q=>q.type==='tf').length,short=parsed.questions.filter(q=>q.type==='fill').length,essay=parsed.questions.filter(q=>q.type==='essay').length;
        const needsReview=parsed.questions.filter(q=>(q.warnings||[]).length||Number(q.confidence)<.85).length;
        const keySummary=Object.keys(parsed.answerMap||{}).filter(k=>/^\d+$/.test(k)).length;
        if(progress)progress.textContent='Phân tích thuần JavaScript/Regex hoàn tất: '+parsed.questions.length+' câu · '+mcq+' trắc nghiệm · '+tf+' đúng/sai · '+short+' trả lời ngắn · '+essay+' tự luận. '+(keySummary?'Đã đọc '+keySummary+' mục bảng đáp án. ':'')+(needsReview?needsReview+' câu cần giáo viên rà soát vì thiếu dấu hiệu/độ chắc chắn. ':'')+(window.hvPdfReadWarning||'');
        showToast('Đã phân tích bằng code: '+parsed.questions.length+' câu hỏi. Không cần cấu hình AI.', 'success');return true;
    }catch(err){if(progress)progress.textContent='Phân tích chưa hoàn tất: '+(err.message||err);showToast('Không phân tích được tài liệu: '+(err.message||err),'error');return false;}
    finally{if(button){button.disabled=false;button.textContent=button.dataset.oldText||'Phân tích lại tệp';}}
}
function hvApplyParsedQuestions(parsed){
    const qs=Array.isArray(parsed)?parsed:(parsed&&Array.isArray(parsed.questions)?parsed.questions:[]);if(!qs.length)throw new Error('Không nhận diện được câu hỏi có cấu trúc.');
    const mcq=[],tf=[],other=[],answerNotes=[],rubrics=[];
    qs.forEach((q,i)=>{
        const type=String(q.type||'').toLowerCase(),text=hvExamStripStyle(q.text||q.question||'');if(!text)return;
        const answer=String(q.answer??'').trim(),warnings=Array.isArray(q.warnings)?q.warnings:[],confidence=Number(q.confidence)||0,points=Math.max(.25,Math.min(10,Number(q.points)||1));
        if(type==='mcq'){
            const opts=(q.options||[]).map(x=>hvExamStripStyle(x));while(opts.length<2)opts.push('');
            const labels=answer.toUpperCase().split(/\s*[,;/]\s*/).filter(Boolean),indices=labels.map(v=>/^[A-H]$/.test(v)?v.charCodeAt(0)-65:-1).filter(n=>n>=0&&n<opts.length);
            mcq.push({text,options:opts.slice(0,8),correct:indices.length>1?indices:(indices[0]??-1),multipleCorrect:indices.length>1,points,parserNeedsReview:confidence<.85||warnings.length>0,parserConfidence:confidence,parserWarnings:warnings,parserSourceIndex:q.sourceIndex});
            if(indices.length)answerNotes.push('Câu '+(q.sourceIndex||i+1)+': '+labels.join(', '));
        }else if(type==='tf'){
            const value=/^(true|đúng|dung)$/i.test(answer)?true:(/^(false|sai)$/i.test(answer)?false:null);
            tf.push({text,correct:value,points,parserNeedsReview:value===null||confidence<.85||warnings.length>0,parserConfidence:confidence,parserWarnings:warnings,parserSourceIndex:q.sourceIndex});
        }else{
            const kind=type==='fill'?'Trả lời ngắn':'Tự luận';other.push('Câu '+(q.sourceIndex||i+1)+' · '+kind+'\n'+text+(answer?'\nĐáp án tham khảo: '+answer:''));if(answer)answerNotes.push('Câu '+(q.sourceIndex||i+1)+': '+answer);if(q.explanation)rubrics.push('Câu '+(q.sourceIndex||i+1)+': '+q.explanation);
        }
    });
    if(!mcq.length&&!tf.length&&!other.length)throw new Error('Không có câu hỏi hợp lệ.');
    // The classic-script builder uses lexical let bindings; update those bindings directly.
    mcqList=mcq;tfList=tf;
    const typeEl=document.getElementById('assignmentType');if(typeEl){if(mcq.length&&tf.length)typeEl.value='Hỗn hợp';else if(mcq.length)typeEl.value='Trắc nghiệm';else if(tf.length)typeEl.value='Đúng/Sai';else typeEl.value='Tự luận KHTN';}
    onAssignTypeChange();renderMCQBuilder();renderTFBuilder();
    if(other.length)appendAssignmentContent('\n\n'+other.join('\n\n'),'assignmentDescription');
    const key=document.getElementById('assignmentAnswerKey');if(key&&answerNotes.length)key.value=(key.value?key.value+'\n':'')+'ĐÁP ÁN TRÍCH TỪ TÀI LIỆU — GIÁO VIÊN KIỂM TRA:\n'+answerNotes.join('\n');
    const rubric=document.getElementById('assignmentRubricGuide');if(rubric&&rubrics.length)rubric.value=(rubric.value?rubric.value+'\n':'')+rubrics.join('\n');
    const topic=document.getElementById('assignmentTopic');if(topic&&!topic.value.trim())topic.value=String(parsed.topic||'Đề trích xuất từ tài liệu').slice(0,180);
}


function openAddAssignmentModal(){hvAssignmentSourceRaw='';document.getElementById('assignmentModalTitle').innerHTML='<i class="fa-solid fa-clipboard-list text-cyan-700 mr-1"></i>Giao bài';document.getElementById('assignmentEditId').value='-1';document.getElementById('assignmentForm').reset();document.getElementById('assignmentSaveBtnText').innerText='Giao';mcqList=[];tfList=[];pendingAssignmentAttachments=[];{const sf=document.getElementById('assignmentSourceFileList');if(sf)sf.textContent='Chưa chọn file nguồn. Sau khi chọn, Physics Hub dùng JavaScript/Regex để tách câu hỏi và bảng đáp án.';const si=document.getElementById('assignmentSourceFiles');if(si)si.value='';}document.getElementById('mcqList').innerHTML='';document.getElementById('tfList').innerHTML='';document.getElementById('assignmentAttachList').innerHTML='';document.getElementById('mcqBuilder').classList.add('hidden');document.getElementById('tfBuilder').classList.add('hidden');document.getElementById('assignmentDate').value=hvVNParts(hvNow()+7*86400000).date;{const _tl=document.getElementById('assignmentTimeLimit');if(_tl)_tl.value=0;}document.getElementById('assignmentTime').value='23:59';populateClassDropdowns();const vis=getVisibleClasses();if(vis.length)document.getElementById('assignmentClass').value=vis[0].id;openModalShell('assignmentModal');}
function openEditAssignmentModal(id){hvAssignmentSourceRaw='';const a=assignmentsData.find(x=>x.id===id);if(!a)return;document.getElementById('assignmentModalTitle').innerHTML='<i class="fa-solid fa-pen text-cyan-700 mr-1"></i>Sửa';document.getElementById('assignmentEditId').value=id;document.getElementById('assignmentTitle').value=a.title||'';document.getElementById('assignmentType').value=a.type||'Bài tập định lượng';populateClassDropdowns();document.getElementById('assignmentClass').value=a.classId||'';document.getElementById('assignmentTopic').value=a.topic||'';document.getElementById('assignmentDescription').value=a.description||'';document.getElementById('assignmentAnswerKey').value=a.answerKey||'';document.getElementById('assignmentRubricGuide').value=a.rubricGuide||'';document.getElementById('assignmentReadingPassage').value=a.readingPassage||'';if(a.deadline){const p=hvVNParts(a.deadline);document.getElementById('assignmentDate').value=p.date;document.getElementById('assignmentTime').value=p.time;}{const _tl=document.getElementById('assignmentTimeLimit');if(_tl)_tl.value=a.timeLimit||0;}document.getElementById('assignmentSaveBtnText').innerText='Cập nhật';mcqList=(a.mcqs||[]).map(q=>({...q,options:[...q.options]}));tfList=(a.tfs||[]).map(q=>({...q}));pendingAssignmentAttachments=(a.attachments||[]).slice();{const sf=document.getElementById('assignmentSourceFileList');if(sf)sf.textContent='Chọn tệp nguồn riêng nếu muốn parser đọc và dựng câu hỏi.';const si=document.getElementById('assignmentSourceFiles');if(si)si.value='';}onAssignTypeChange();renderMCQBuilder();renderTFBuilder();renderAssignmentAttachList();openModalShell('assignmentModal');}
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
    if(!title||!topic||!date||!classId){showToast('Điền đủ!','error');return;}
    if(type==='Trắc nghiệm'||type==='Hỗn hợp'){
        const invalid=mcqList.filter(q=>q.text&&((Array.isArray(q.correct)?!q.correct.length:!Number.isInteger(q.correct)||q.correct<0)||!Number.isFinite(Number(q.points||1))||Number(q.points||1)<=0));
        if(invalid.length){showToast('Mỗi câu trắc nghiệm cần có ít nhất một đáp án đúng và điểm lớn hơn 0.','error');return;}
    }
    if(type==='Đúng/Sai'||type==='Hỗn hợp'){
        const invalid=tfList.filter(q=>q.text&&(q.correct===null||q.correct===undefined||!Number.isFinite(Number(q.points||1))||Number(q.points||1)<=0));
        if(invalid.length){showToast('Mỗi mệnh đề Đúng/Sai cần có đáp án và điểm lớn hơn 0.','error');return;}
    }
    if(!getVisibleClassIds().includes(classId)){showToast('Bạn không có quyền giao bài ở lớp này.','error');return;}
    const existing=id==='-1'?null:assignmentsData.find(x=>x.id===id);
    if(id!=='-1'&&(!existing||(!isSuperAdmin()&&existing.teacherCode!==currentUser.teacherCode))){showToast('Bạn chỉ sửa được bài do chính mình tạo hoặc được cấp quyền quản trị.','error');return;}
    const assignmentId=id==='-1'?'ASG_'+Date.now():id;
    const ownerClass=getClassById(classId);
    const newAttachments=await hvPersistAssignmentAttachments(pendingAssignmentAttachments,classId,assignmentId).catch(err=>{showToast('Không tải được tệp lên kho riêng tư: '+err.message,'error');return null;});
    if(newAttachments===null)return;
    const obj={title,type,classId,topic,description,answerKey,rubricGuide,readingPassage,deadline:hvToInstant(date,time),dlv:2,timeLimit:Math.max(0,Math.min(300,parseInt((document.getElementById('assignmentTimeLimit')||{}).value)||0)),allowLate,mcqs:(type==='Trắc nghiệm'||type==='Hỗn hợp')?mcqList.filter(q=>q.text).map(q=>({...q,points:Math.max(.25,Math.min(10,Number(q.points)||1))})):[],tfs:(type==='Đúng/Sai'||type==='Hỗn hợp')?tfList.filter(q=>q.text).map(q=>({...q,points:Math.max(.25,Math.min(10,Number(q.points)||1))})):[],attachments:newAttachments};
    let full;
    if(id==='-1'){obj.id=assignmentId;obj.createdAt=new Date(hvNow()).toISOString();obj.createdBy=currentUser.name;obj.teacherCode=String(currentUser.teacherCode||'').trim();if(!obj.teacherCode){showToast('Không xác định được mã giáo viên tạo bài.','error');return;}full=obj;}
    else full={...existing,...obj,teacherCode:existing.teacherCode,createdBy:existing.createdBy};
    const ok=await SupabaseDB.commit(()=>SupabaseDB.upsert('assignments',SupabaseDB.row.assignments(full)));
    if(!ok)return;
    if(id==='-1')assignmentsData.unshift(full);else{const i=assignmentsData.findIndex(x=>x.id===id);if(i!==-1)assignmentsData[i]=full;}
    pendingAssignmentAttachments=full.attachments.slice();saveLocalData();broadcastRT('submission_new',{});closeAssignmentModal();
    if(isTeacherRole())renderAssignments();else renderStudentAssignmentsFiltered();
    showToast('Đã lưu bài và tệp trong kho riêng tư!','success');
}

function deleteAssignment(id){showConfirm('Xóa bài tập?','Bài tập sẽ bị xóa.',async()=>{const ok=await SupabaseDB.commit(()=>SupabaseDB.remove('assignments','id',id));if(!ok)return;assignmentsData=assignmentsData.filter(x=>x.id!==id);saveLocalData();renderAssignments();showToast('Đã xóa!','success');});}

