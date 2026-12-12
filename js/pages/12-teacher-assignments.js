/* ========== TEACHER ASSIGNMENTS ========== */
var hvAssignmentSourceRaw='';
window.HV_ASSIGNMENT_PARSER_BUILD='6.2.5.10-deterministic-parser';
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
        <div class="flex items-start gap-2"><span class="rounded-lg bg-cyan-100 text-cyan-900 px-2 py-1 text-[10px] font-black shrink-0">CÂU ${i+1}</span><input type="text" value="${escapeHtml(hvExamDisplayText(q.text))}" oninput="mcqList[${i}].text=this.value" placeholder="Nhập nội dung câu hỏi…" class="input-editorial flex-1 min-w-0 px-3 py-2 rounded-lg text-xs"><label class="text-[10px] text-ink-500 shrink-0">Điểm<input type="number" min="0.25" max="10" step="0.25" value="${Number(q.points)||1}" oninput="mcqList[${i}].points=Number(this.value)" class="input-editorial w-16 px-2 py-2 rounded-lg text-xs"></label><button type="button" onclick="mcqList.splice(${i},1);renderMCQBuilder()" class="text-rose-600 p-2" aria-label="Xóa câu ${i+1}"><i class="fa-solid fa-trash"></i></button></div>
        ${/\[img:\$[^$]+\$\]/i.test(q.text||'')?`<div class="rounded-lg bg-slate-50 p-2">${hvExamRichHTML(q.text,hvAssignmentSourceImages)}</div>`:''}
        <div class="rounded-lg ${correct?'bg-emerald-50':'bg-amber-50'} px-3 py-2"><b class="text-[11px] ${correct?'text-emerald-800':'text-amber-800'}"><i class="fa-solid ${correct?'fa-circle-check':'fa-circle-exclamation'} mr-1"></i>${correct?'Đã đánh dấu đáp án đúng':'Chưa đánh dấu đáp án đúng'}</b><p class="text-[10px] text-ink-600 mt-0.5">Chọn nút tròn/ô vuông ở đầu phương án đúng bên dưới. ${q.multipleCorrect?'Có thể chọn nhiều đáp án.':'Chọn một đáp án duy nhất.'}</p></div>
        ${q.parserNeedsReview?'<p class="text-[10px] font-bold text-amber-700">Parser chưa chắc chắn hoặc thiếu dấu hiệu đáp án · giáo viên cần kiểm tra.</p>':''}
        ${q.parserWarnings?.length?`<p class="text-[10px] text-ink-500">Ghi chú parser: ${escapeHtml(q.parserWarnings.join(', '))}</p>`:''}
        <label class="text-[10px] flex items-center gap-2"><input type="checkbox" ${q.multipleCorrect?'checked':''} onchange="mcqList[${i}].multipleCorrect=this.checked;mcqList[${i}].correct=this.checked?(Array.isArray(mcqList[${i}].correct)?mcqList[${i}].correct:(mcqList[${i}].correct>=0?[mcqList[${i}].correct]:[])):(Array.isArray(mcqList[${i}].correct)?(mcqList[${i}].correct[0]??-1):mcqList[${i}].correct);renderMCQBuilder()"> Cho phép chọn nhiều đáp án đúng</label>
        <div class="space-y-2"><div class="text-[10px] font-black text-ink-600 uppercase tracking-wide">Các phương án — đánh dấu đáp án đúng tại đây</div>
        ${q.options.map((o,j)=>`<div class="flex items-center gap-2 rounded-lg border ${selected(j)?'border-emerald-400 bg-emerald-50':'border-ink-100 bg-slate-50'} p-2"><label class="flex items-center gap-1.5 shrink-0 cursor-pointer" title="Đánh dấu phương án ${String.fromCharCode(65+j)} là đáp án đúng"><input type="${q.multipleCorrect?'checkbox':'radio'}" name="mcq-correct-${i}" ${selected(j)?'checked':''} onchange="if(mcqList[${i}].multipleCorrect){const a=Array.isArray(mcqList[${i}].correct)?mcqList[${i}].correct:[];mcqList[${i}].correct=this.checked?[...new Set(a.concat(${j}))]:a.filter(x=>x!==${j});}else mcqList[${i}].correct=${j};mcqList[${i}].parserNeedsReview=false;renderMCQBuilder()" class="accent-emerald-600 w-4 h-4" aria-label="Đánh dấu phương án ${String.fromCharCode(65+j)} là đáp án đúng"><b class="text-xs ${selected(j)?'text-emerald-800':'text-ink-500'}">${String.fromCharCode(65+j)}.</b></label><input type="text" value="${escapeHtml(o)}" oninput="mcqList[${i}].options[${j}]=this.value" placeholder="Nội dung phương án ${String.fromCharCode(65+j)}" class="input-editorial flex-1 min-w-0 px-3 py-2 rounded-lg text-xs"><button type="button" onclick="removeMCQOption(${i},${j})" class="text-rose-500 px-2" aria-label="Xóa phương án ${String.fromCharCode(65+j)}"><i class="fa-solid fa-xmark"></i></button>${selected(j)?'<span class="text-[9px] font-black text-emerald-700">ĐÚNG</span>':''}</div>`).join('')}
        <button type="button" onclick="addMCQOption(${i})" class="btn-ghost text-[10px] font-bold px-3 py-2 rounded-lg" ${q.options.length>=8?'disabled':''}><i class="fa-solid fa-plus mr-1"></i>Thêm phương án</button></div>
      </article>`;
    }).join('');hvRenderExamMath(c);
}
function renderTFBuilder(){
    const c=document.getElementById('tfList');if(!c)return;
    c.innerHTML=tfList.map((q,i)=>`<div class="flex gap-2 items-start bg-white p-3 rounded-xl border border-ink-100 mb-2">
        <div class="flex-1 min-w-0 space-y-1"><input type="text" value="${escapeHtml(q.text)}" oninput="tfList[${i}].text=this.value" placeholder="Mệnh đề ${i+1}" class="input-editorial w-full px-3 py-2 rounded-lg text-xs"><label class="text-[10px] text-ink-500 inline-flex items-center gap-1">Điểm<input type="number" min="0.25" max="10" step="0.25" value="${Number(q.points)||1}" oninput="tfList[${i}].points=Number(this.value)" class="input-editorial w-16 px-2 py-1 rounded-lg text-xs"></label>
        ${q.parserNeedsReview?'<p class="text-[10px] font-bold text-amber-700">Parser chưa đủ căn cứ · giáo viên cần kiểm tra đáp án.</p>':''}${q.parserWarnings?.length?`<p class="text-[10px] text-ink-500">${escapeHtml(q.parserWarnings.join(', '))}</p>`:''}</div>
        <div class="flex flex-col gap-1"><select onchange="tfList[${i}].correct=this.value===''?null:(this.value==='true');tfList[${i}].parserNeedsReview=this.value===''" class="input-editorial px-2 py-2 rounded-lg text-xs font-bold"><option value="" ${q.correct===null?'selected':''}>Chưa chọn</option><option value="true" ${q.correct===true?'selected':''}>Đúng</option><option value="false" ${q.correct===false?'selected':''}>Sai</option></select><button type="button" onclick="tfList.splice(${i},1);renderTFBuilder()" class="text-rose-600 p-1" aria-label="Xóa mệnh đề"><i class="fa-solid fa-trash"></i></button></div>
    </div>`).join('');
    hvRenderExamMath(c);
}

/* ===== Word / Ảnh -> nội dung đề (không dùng thư viện ngoài) ===== */
/* ===== PHYSICS HUB EXAM PARSER 6.2.5.10 — DETERMINISTIC XML / PDF LAYOUT ENGINE ===== */
var hvAssignmentSourceTables=[];
var hvAssignmentSourceImages=[];
var hvAssignmentSourceWarnings=[];
window.HV_ASSIGNMENT_PARSER_BUILD='6.2.5.10-deterministic-parser';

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
    const map={'α':'\\alpha ','β':'\\beta ','γ':'\\gamma ','δ':'\\delta ','ε':'\\epsilon ','θ':'\\theta ','λ':'\\lambda ','μ':'\\mu ','π':'\\pi ','ρ':'\\rho ','σ':'\\sigma ','φ':'\\phi ','ω':'\\omega ','Δ':'\\Delta ','Ω':'\\Omega ','Σ':'\\Sigma ','∞':'\\infty ','≤':'\\leq ','≥':'\\geq ','≠':'\\ne ','≈':'\\approx ','×':'\\times ','÷':'\\div ','·':'\\cdot ','±':'\\pm ','→':'\\to ','⇒':'\\Rightarrow ','∠':'\\angle ','°':'^{\\circ} ','√':'\\sqrt{}'};
    return [...String(s||'')].map(ch=>map[ch]||(/^[A-Za-z0-9]$/.test(ch)?ch:(ch===' '?' ':'\\text{'+ch.replace(/[{}]/g,'')+'}'))).join('');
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
    if(n==='rad'){const degree=walk(one('deg')),body=walk(one('e'));return degree?'\\sqrt['+degree+']{'+body+'}':'\\sqrt{'+body+'}';}
    if(n==='nary'){const pr=one('naryPr'),chr=pr&&hvXmlFind(pr,'chr'),sym=hvXmlAttr(chr,'val')||'∑',latex=hvOMMLSymbol(sym).trim()||'\\sum';return latex+(one('sub')?'_{'+walk(one('sub'))+'}':'')+(one('sup')?'^{'+walk(one('sup'))+'}':'')+' '+walk(one('e'));}
    if(n==='d'){const pr=one('dPr'),beg=pr&&hvXmlFind(pr,'begChr'),end=pr&&hvXmlFind(pr,'endChr'),left=hvXmlAttr(beg,'val')||'(',right=hvXmlAttr(end,'val')||')',els=kids.filter(x=>x.localName==='e').map(walk);return '\\left'+left+els.join(',')+'\\right'+right;}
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
function hvDocxRunStyles(run){
    const rp=hvXmlChildren(run,'rPr')[0],styles=[];if(!rp)return styles;
    for(const nm of ['b','bCs']){const x=hvXmlChildren(rp,nm)[0];if(x&& !/^(?:0|false|off|none)$/i.test(hvXmlAttr(x,'val')||'1')){styles.push('bold');break;}}
    const u=hvXmlChildren(rp,'u')[0];if(u&&!/^(?:0|false|off|none|none)$/i.test(hvXmlAttr(u,'val')||'single'))styles.push('underline');
    const color=hvXmlAttr(hvXmlChildren(rp,'color')[0],'val');if(color&&color.toLowerCase()!=='auto')styles.push('color='+color.toLowerCase());
    const hi=hvXmlAttr(hvXmlChildren(rp,'highlight')[0],'val');if(hi&&!/^(?:none|0|false)$/i.test(hi))styles.push('highlight='+hi.toLowerCase());
    const shd=hvXmlChildren(rp,'shd')[0],fill=hvXmlAttr(shd,'fill');if(fill&&!/^(?:auto|none|0|ffffff)$/i.test(fill))styles.push('fill='+fill.toLowerCase());
    return styles;
}
function hvDocxInlineText(node,imageRefs){
    if(!node)return '';const n=node.localName||'';
    if(n==='#text')return node.value||'';
    if(n==='t'||n==='delText')return hvXmlText(node);
    if(n==='tab')return '\t';if(n==='br'||n==='cr')return '\n';
    if(n==='oMath'||n==='oMathPara')return hvOMMLToLatex(node);
    if(n==='r'){
        const marker=hvExamStyleMarker(hvDocxRunStyles(node));let content='';
        for(const c of hvXmlChildren(node)){if(['rPr','lastRenderedPageBreak'].includes(c.localName))continue;content+=hvDocxInlineText(c,imageRefs);}
        return marker+content;
    }
    if(n==='sym'){const code=hvXmlAttr(node,'char');if(/^[0-9a-f]{4}$/i.test(code))return String.fromCharCode(parseInt(code,16));}
    if(n==='drawing'||n==='pict'||n==='object'){
        const ids=[];for(const tag of ['blip','imagedata','OLEObject'])for(const x of hvXmlDescendants(node,tag)){const id=hvXmlAttr(x,'embed')||hvXmlAttr(x,'id')||hvXmlAttr(x,'link');if(id&&!ids.includes(id))ids.push(id);}
        const id=ids[0]||('ole_'+(imageRefs.length+1));imageRefs.push(id);return '[img:$'+id+'$]';
    }
    if(n==='rPr'||n==='pPr'||n==='sectPr'||n==='proofErr'||n==='bookmarkStart'||n==='bookmarkEnd'||n==='commentRangeStart'||n==='commentRangeEnd')return '';
    return hvXmlChildren(node).map(c=>hvDocxInlineText(c,imageRefs)).join('');
}
function hvDocxCellText(cell,imageRefs){
    const out=[];
    const visit=(node)=>{
        for(const child of hvXmlChildren(node)){
            if(child.localName==='p'){
                const line=hvXmlChildren(child).map(c=>hvDocxInlineText(c,imageRefs)).join('').replace(/[\t ]+/g,' ').trim();
                if(line)out.push(line);
            }else if(child.localName==='tbl'){
                const rows=hvXmlChildren(child,'tr').map(row=>hvXmlChildren(row,'tc').map(tc=>hvDocxCellText(tc,imageRefs)));
                rows.forEach(row=>out.push(row.filter(Boolean).join('\t')));
            }else if(['sdt','sdtContent','customXml','ins','smartTag','dir','bdo'].includes(child.localName))visit(child);
        }
    };
    visit(cell);return out.join('\n');
}
function hvDocxXmlToBlocks(xml){
    const tree=hvXmlTree(xml),body=hvXmlFind(tree,'body');if(!body)throw new Error('DOCX không có word/document.xml/body.');
    const text=[],tables=[],imageRefs=[];let inAnswer=false,blockIndex=0;
    const ordered=[];
    const wrappers=new Set(['sdt','sdtContent','customXml','ins','smartTag','dir','bdo']);
    const collect=(container)=>{
        for(const child of hvXmlChildren(container)){
            if(child.localName==='p'||child.localName==='tbl')ordered.push(child);
            else if(wrappers.has(child.localName))collect(child);
            // Tracked deletions/move-from are intentionally excluded from student-visible content.
        }
    };
    collect(body);
    const lastQuestionPosition=ordered.reduce((last,node,index)=>{if(node.localName==='p'){const value=hvXmlChildren(node).map(c=>hvDocxInlineText(c,[])).join('');if(hvExamQuestionStart(hvExamStripStyle(value)))return index;}return last;},-1);
    for(let orderedIndex=0;orderedIndex<ordered.length;orderedIndex++){const block=ordered[orderedIndex];
        if(block.localName==='p'){
            const line=hvXmlChildren(block).map(c=>hvDocxInlineText(c,imageRefs)).join('').trim();
            if(!line)continue;
            text.push(line);blockIndex++;
            if(/^(?:[-–—\s]*HẾT[-–—\s]*|ĐÁP\s*ÁN\b|BẢNG\s+ĐÁP\s+ÁN\b|ANSWER\s+KEY\b)/i.test(hvExamStripStyle(line)))inAnswer=true;
        }else if(block.localName==='tbl'){
            const rows=hvXmlChildren(block,'tr').map(row=>hvXmlChildren(row,'tc').map(cell=>hvDocxCellText(cell,imageRefs)));
            if(!rows.length)continue;
            const content=rows.flat().join(' '),flat=rows.flat().map(x=>hvExamStripStyle(x));
            const rowText=rows.map(row=>row.map(x=>hvExamStripStyle(x)));
            const looksLikeChoice=flat.some(cell=>/(?:^|\s)(?:\*?\s*[A-H][.)]|\[x\]\s*[A-H][.)]|[a-h][)]\s)/i.test(cell));
            const explicitAnswerTitle=flat.some(x=>/^(?:ĐÁP\s*ÁN|BẢNG\s+ĐÁP\s+ÁN|ANSWER\s+KEY)$/i.test(x));
            const looksLikeAnswer=explicitAnswerTitle||hvExamTableLooksLikeAnswer(rowText);
            const answerArea=inAnswer||explicitAnswerTitle||(!looksLikeChoice&&looksLikeAnswer&&orderedIndex>lastQuestionPosition);
            const table={id:tables.length,rows,answerArea,position:blockIndex,source:'docx',looksLikeChoice,looksLikeAnswer};tables.push(table);
            if(looksLikeChoice&&!table.answerArea){
                // Flatten a 2x2 option table in row-major order, preserving each cell's run-style markers.
                rows.forEach(row=>row.forEach(cell=>cell.split(/\n+/).map(x=>x.trim()).filter(Boolean).forEach(x=>text.push(x))));
            }else if(!table.answerArea){
                rows.forEach(row=>text.push(row.filter(Boolean).join('\t')));
            }
            blockIndex++;
        }
    }
    return {text:text.join('\n').replace(/\n{3,}/g,'\n\n').trim(),tables,imageRefs};
}
function hvResolveZipPath(base,target){const raw=String(target||'').replace(/\\/g,'/');const joined=raw.startsWith('/')?raw.replace(/^\/+/, ''):(base.substring(0,base.lastIndexOf('/')+1)+raw);const parts=joined.split('/'),out=[];for(const p of parts){if(!p||p==='.')continue;if(p==='..')out.pop();else out.push(p);}return out.join('/');}
function hvMimeFromName(name){const ext=(String(name||'').split('.').pop()||'').toLowerCase();return ({png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',bmp:'image/bmp',webp:'image/webp',tif:'image/tiff',tiff:'image/tiff',svg:'image/svg+xml',emf:'image/emf',wmf:'image/wmf'}[ext]||'application/octet-stream');}
function hvBytesToDataUrl(bytes,mime){let binary='';const chunk=0x8000;for(let i=0;i<bytes.length;i+=chunk)binary+=String.fromCharCode.apply(null,bytes.subarray(i,Math.min(i+chunk,bytes.length)));return 'data:'+(mime||'application/octet-stream')+';base64,'+btoa(binary);}
async function hvExtractDocxFile(file){
    const zip=await hvReadZip(await file.arrayBuffer()),docXml=await zip.get('word/document.xml');if(!docXml)throw new Error('Không tìm thấy word/document.xml.');
    const relBytes=await zip.get('word/_rels/document.xml.rels'),relTree=relBytes?hvXmlTree(new TextDecoder().decode(relBytes)):null,rels={};
    if(relTree)hvXmlDescendants(relTree,'Relationship').forEach(r=>{const id=hvXmlAttr(r,'Id'),target=hvXmlAttr(r,'Target'),mode=hvXmlAttr(r,'TargetMode');if(id&&target&&mode!=='External')rels[id]=target;});
    const parsed=hvDocxXmlToBlocks(new TextDecoder().decode(docXml)),images=[];
    for(const rid of [...new Set(parsed.imageRefs)]){
        const target=rels[rid];if(!target){images.push({id:rid,missing:true,name:rid});continue;}
        const path=hvResolveZipPath('word/document.xml',target),bytes=await zip.get(path);if(!bytes){images.push({id:rid,missing:true,name:path});continue;}
        const mime=hvMimeFromName(path),name=path.split('/').pop();images.push({id:rid,name,mime,size:bytes.length,dataUrl:hvBytesToDataUrl(bytes,mime),unsupportedMetafile:/\.(?:wmf|emf)$/i.test(path),path});
    }
    parsed.images=images;parsed.warnings=[];
    const unsupported=images.filter(x=>x.unsupportedMetafile);if(unsupported.length)parsed.warnings.push(unsupported.length+' hình WMF/EMF được trích xuất nguyên trạng nhưng trình duyệt có thể không hiển thị trực tiếp.');
    if(images.some(x=>x.missing))parsed.warnings.push('Có hình/đối tượng OLE thiếu relationship hoặc tệp media; đã giữ placeholder tại vị trí gốc.');
    return parsed;
}

function hvExamStripStyle(s){
    return String(s||'').replace(/[⟦\[]+\s*HVSTYLE\s*:[^⟧\]]*[⟧\]]+/gi,'').replace(/\[\[?HVSTYLE:[^\]]+\]\]?/gi,'').replace(/\[!b:\$([\s\S]*?)\$\]/gi,'$1').replace(/\[!i:\$([\s\S]*?)\$\]/gi,'$1').replace(/\[!u:\$([\s\S]*?)\$\]/gi,'$1').replace(/\[!m:\$((?:math_?type|mathtype)_?\d+)\$\]/gi,'〔công thức〕').replace(/\[!m:\$([\s\S]*?)\$\]/gi,'$1').replace(/\[(?:img|image)_?\d+\]/gi,'〔hình minh họa〕').replace(/\[img:\$([^$]+)\$\]/gi,'〔hình minh họa〕').replace(/\u00a0/g,' ').replace(/[\t ]+/g,' ').trim();
}
function hvExamCleanRichText(value){
    const ids=[];const protectedText=String(value||'').replace(/\[img:\$([^$]+)\$\]/gi,(_,id)=>{ids.push(id);return '__PHUB_IMAGE_'+(ids.length-1)+'__';});
    let clean=hvExamStripStyle(protectedText);
    clean=clean.replace(/__PHUB_IMAGE_(\d+)__/g,(_,n)=>'[img:$'+(ids[Number(n)]||'')+'$]');
    return clean;
}
function hvExamDisplayText(value){return hvExamCleanRichText(value).replace(/\[img:\$([^$]+)\$\]/gi,'〔hình minh họa〕');}
var hvMathJaxLoadPromise=null;
function hvRenderExamMath(root){
    if(!root||!root.textContent||!/(?:\\\\(?:frac|sqrt|sum|int|vec|alpha|beta|gamma|Delta|pi|theta|cdot|times)|\\$)/.test(root.textContent))return Promise.resolve(false);
    if(!window.MathJax||typeof window.MathJax.typesetPromise!=='function'){
        if(!hvMathJaxLoadPromise){
            window.MathJax={tex:{inlineMath:[['$','$'],['\\\\(','\\\\)']],displayMath:[['$$','$$'],['\\\\[','\\\\]']]},options:{skipHtmlTags:['script','noscript','style','textarea','pre','code']},startup:{typeset:false}};
            hvMathJaxLoadPromise=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/mathjax@3.2.2/es5/tex-mml-chtml.js';script.async=true;script.onload=()=>resolve(true);script.onerror=()=>{hvMathJaxLoadPromise=null;reject(new Error('Không tải được bộ hiển thị công thức.'));};document.head.appendChild(script);});
        }
        return hvMathJaxLoadPromise.then(()=>window.MathJax.startup?.promise).then(()=>window.MathJax.typesetPromise([root])).then(()=>true).catch(()=>false);
    }
    try{return window.MathJax.typesetPromise([root]).then(()=>true).catch(()=>false);}catch(_){return Promise.resolve(false);}
}
function hvExamRichHTML(value,images){
    const source=hvExamCleanRichText(value),list=Array.isArray(images)?images:[];let out='',last=0,re=/\[img:\$([^$]+)\$\]/gi,m;
    while((m=re.exec(source))){out+=escapeHtml(source.slice(last,m.index)).replace(/\n/g,'<br>');const image=list.find(x=>String(x.id)===m[1]);
        if(image?.dataUrl&&/^data:image\/(?:png|jpe?g|gif|webp|bmp|tiff?);base64,/i.test(image.dataUrl))out+='<img src="'+image.dataUrl+'" alt="Hình trong đề" loading="lazy" style="display:block;max-width:100%;max-height:360px;object-fit:contain;margin:8px auto;border-radius:8px">';
        else out+='<span class="text-xs text-amber-700">〔Thiếu hình minh họa〕</span>';
        last=re.lastIndex;
    }
    out+=escapeHtml(source.slice(last)).replace(/\n/g,'<br>');return out;
}
function hvExamStyles(s){const m=String(s||'').match(/⟦HVSTYLE:([^⟧]+)⟧/gi)||[];return m.flatMap(x=>{const a=x.match(/HVSTYLE:([^⟧]+)/i);return a?a[1].split(',').map(z=>z.trim().toLowerCase()):[];}).filter(Boolean);}
function hvExamNormalize(s){return hvExamStripStyle(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').replace(/[^a-z0-9]+/g,' ').trim();}
function hvExamValueType(token){
    const s=String(token||'').replace(/[\u00a0\s]/g,'').replace(/[|]/g,'').trim();
    if(/^[A-H]$/i.test(s)||/^[A-H](?:[,;/][A-H])+$/i.test(s)||/^[A-H]{2,8}$/i.test(s))return 'mcq';
    const tf=s.toUpperCase().replace(/D/g,'Đ').replace(/F/g,'S');
    if(/^[ĐS]{2,8}$/.test(tf))return 'tf';
    if(/^-?\d+(?:[,.]\d+)?$/.test(s))return 'short';
    return '';
}
function hvExamTableLooksLikeAnswer(rows){
    if(!Array.isArray(rows)||!rows.length)return false;
    const grid=rows.map(row=>(Array.isArray(row)?row:[row]).map(x=>hvExamStripStyle(String(x??'')).trim()));
    const flat=grid.flat(),numberCell=x=>/^(?:Câu\s*)?\d{1,3}$/i.test(String(x||'').trim()),valueCell=x=>!!hvExamValueType(String(x||'').trim());
    const codeCount=flat.filter(x=>/(?:Mã\s*đề|Ma\s*de|Exam\s*code)\s*[:#-]?\s*[A-Z0-9_-]+/i.test(x)).length;
    if(codeCount>=2)return true;
    for(let r=0;r<grid.length-1;r++){
        const a=grid[r],b=grid[r+1];
        if(a.length&&a.length===b.length&&a.every(numberCell)&&b.every(valueCell))return true;
    }
    if(grid.some(row=>row.length>=4&&row.every((x,i)=>i%2===0?numberCell(x):valueCell(x))))return true;
    if(grid.some(row=>row.length>=3&&numberCell(row[0])&&hvExamValueType(row.slice(1).join(''))==='tf'))return true;
    if(grid.length>=2&&grid.every(row=>row.length===1)&&numberCell(grid[0][0])&&valueCell(grid[1][0]))return true;
    return false;
}
function hvExamToTF(token){
    const chars=String(token||'').replace(/[\s,;/|\-]/g,'').toUpperCase().replace(/D/g,'Đ').replace(/F/g,'S');
    if(!/^[ĐS]{2,8}$/.test(chars))return null;
    const out={};[...chars].forEach((v,i)=>out[String.fromCharCode(97+i)]=v==='Đ');return out;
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
        rows.flat().forEach(cell=>{const cm=cell.match(/(?:Mã\s*đề|Ma\s*de|Exam\s*code)\s*[:#-]?\s*([A-Z0-9_-]+)/i);if(cm)codes.add(cm[1].toUpperCase());});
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
        // Horizontal 2-row key (and multiple successive number/answer row pairs).
        for(let ri=0;ri<rows.length-1;ri++){
            const nums=rows[ri],answers=rows[ri+1];
            if(nums.length<1||nums.length!==answers.length||!nums.every(isNumberCell))continue;
            const values=nums.map((n,i)=>({n:String(n).replace(/^Câu\s*/i,''),v:answers[i]}));
            const ids=values.map(x=>Number(x.n));
            const ascending=ids.every((n,i)=>i===0||n===ids[i-1]+1);
            if(ascending)values.forEach(x=>addPair(x.n,x.v,null,origin+'-horizontal'));
        }
        // Vertical parallel pairs: 1 | A | 11 | B | 21 | C.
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
    tableList.filter(t=>t&&(t.answerArea===true||t.answerArea===undefined||t.looksLikeAnswer)).forEach((t,i)=>scanRows(t.rows||t,(t.source||'table')+'-tbl'+(t.id??i))); 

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
    const dedup=new Map();records.forEach((r,i)=>{r.sequence=i;const tableGroup=String(r.origin||'').replace(/-(?:horizontal|vertical|compact|tf-cells|exam-code)$/,'');const key=[r.code||'',r.sectionIndex??'',r.type,r.number||'',r.token,tableGroup].join('|');if(!dedup.has(key))dedup.set(key,r);});
    const all=[...dedup.values()],byCode={};all.forEach(r=>{const key=r.code||'__default';(byCode[key]||(byCode[key]=[])).push(r);});
    return {records:all,available_exam_codes:[...codes].sort(),byCode,mcq:all.filter(x=>x.type==='mcq'),tf:all.filter(x=>x.type==='tf'),short:all.filter(x=>x.type==='short')};
}
function hvExamOutlierOption(options){
    const signatures=options.map(o=>({label:o.label,style:(o.styles||hvExamStyles(o.raw)).filter(s=>s==='bold'||s==='underline'||s.startsWith('color=')||s.startsWith('highlight=')||s.startsWith('fill=')).sort().join('|')}));
    const counts=new Map();signatures.forEach(x=>counts.set(x.style,(counts.get(x.style)||0)+1));const ranked=[...counts.entries()].sort((a,b)=>b[1]-a[1]);
    if(ranked.length<2||ranked[0][1]<2||ranked[0][1]!==options.length-1)return null;const out=signatures.filter(x=>x.style!==ranked[0][0]);return out.length===1?out[0].label:null;
}
function hvExamSplitInlineOptions(line){
    const source=String(line||'').replace(/\u00a0/g,' '),out=[];const re=/\s+(?=(?:⟦HVSTYLE:[^⟧]*⟧\s*)*(?:\*\s*|\[\s*[xX]\s*\]\s*|[✓✔]\s*)?[A-H][.)]\s+)/g;let start=0,m;
    while((m=re.exec(source))){const prefix=source.slice(start,m.index).trimEnd();if(/(?:\[x\]|\*|[✓✔])$/i.test(prefix))continue;const piece=source.slice(start,m.index).trim();if(piece)out.push(piece);start=m.index+m[0].length;}
    const hadUppercaseOptions=out.length>0;const last=source.slice(start).trim();
    if(hadUppercaseOptions){if(last)out.push(last);return out;}
    // Lower-case a)–h) denote true/false statements, not A)–H) multiple-choice options.
    const tf=[],tfRe=/\s+(?=(?:⟦HVSTYLE:[^⟧]*⟧\s*)*[a-h][)]\s+)/g;start=0;
    while((m=tfRe.exec(source))){const piece=source.slice(start,m.index).trim();if(piece)tf.push(piece);start=m.index+m[0].length;}
    const tfLast=source.slice(start).trim();if(tfLast)tf.push(tfLast);
    return tf.length?tf:[source.trim()].filter(Boolean);
}
function hvExamQuestionStart(line){
    return String(line||'').match(/^\[\s*Câu\s*(\d+)\s*\]/i)||String(line||'').match(/^(?:Câu|Bài|Question)\s*(\d+)\s*[.:/)]\s*/i)||String(line||'').match(/^(\d{1,3})[.)]\s+/);
}
function hvExamCleanLines(source){return String(source||'').replace(/\r\n?/g,'\n').replace(/\u00a0/g,' ').replace(/[\t\f\v]+/g,' ').split('\n').map(x=>x.replace(/[ ]{2,}/g,' ').trim()).filter(Boolean);}
function hvExamApplyAnswerRecords(questions,records,code){
    const codes=[...new Set((records||[]).map(r=>r.code).filter(Boolean))];
    const chosen=(records||[]).filter(r=>{
        if(!r.code)return true;
        if(code)return r.code===code;
        return codes.length<=1;
    }).slice().sort((a,b)=>(a.sequence??0)-(b.sequence??0));
    const assigned=new Set(),mcqQ=questions.filter(q=>['SINGLE_CHOICE','MULTIPLE_CHOICE'].includes(q.type)).sort((a,b)=>a.sourceOrder-b.sourceOrder),tfGroups=new Map(),shortQ=questions.filter(q=>q.type==='SHORT_ANSWER'||q.type==='ESSAY').sort((a,b)=>a.sourceOrder-b.sourceOrder);
    questions.filter(q=>q.type==='TRUE_FALSE').sort((a,b)=>a.sourceOrder-b.sourceOrder).forEach(q=>{if(!tfGroups.has(q.source_key))tfGroups.set(q.source_key,[]);tfGroups.get(q.source_key).push(q);});
    const setMCQ=(q,r)=>{const raw=String(r.token).toUpperCase().replace(/\s/g,'');const labels=(/[,;/]/.test(raw)?raw.split(/[,;/]/):raw.length>1?[...raw]:[raw]).filter(x=>/^[A-H]$/.test(x));const valid=labels.filter(L=>q.options.some(o=>o.label===L));if(!valid.length){q.warnings.push('ANSWER_LABEL_NOT_FOUND');assigned.add(r);return;}const resolved=[...new Set(valid)];if(q.correct_answers?.length&&q.correct_answers.slice().sort().join(',')!==resolved.slice().sort().join(','))q.warnings.push('ANSWER_SOURCE_CONFLICT');q.correct_answers=resolved;q.options.forEach(o=>o.is_correct=q.correct_answers.includes(o.label));q.answer_source=r.origin;q.confidence=Math.max(q.confidence||0,r.origin==='inline-mcq'?.95:.90);assigned.add(r);};
    const setTFGroup=(group,token,r)=>{const tf=hvExamToTF(token);if(!tf)return false;const statements=group.slice().sort((a,b)=>String(a.statementLabel).localeCompare(String(b.statementLabel)));const letters=Object.entries(tf);if(letters.length!==statements.length)return false;letters.forEach(([letter,value])=>{const q=statements.find(x=>x.statementLabel===letter)||statements[letters.findIndex(x=>x[0]===letter)];if(q){q.is_correct=value;q.correct_answers=[value?'Đúng':'Sai'];q.answer_source=r.origin;q.confidence=Math.max(q.confidence||0,.90);}});assigned.add(r);return true;};
    const setShort=(q,r)=>{q.type='SHORT_ANSWER';q.legacyType='fill';q.correct_answer=String(r.token).replace(',','.');q.answer=q.correct_answer;q.answer_source=r.origin;q.confidence=Math.max(q.confidence||0,.90);assigned.add(r);};
    chosen.filter(r=>r.type==='mcq').forEach(r=>{
        let candidates=mcqQ.filter(q=>q.questionIndex===r.number);
        if(r.sectionIndex!==null)candidates=candidates.filter(q=>q.section_index===r.sectionIndex);
        const q=candidates.find(x=>['explicit-marker','style-outlier'].includes(x.answer_source))||candidates.find(x=>!x.answer_source)||candidates[0]||mcqQ.find(x=>!x.answer_source);if(q)setMCQ(q,r);
    });
    chosen.filter(r=>r.type==='tf').forEach(r=>{
        const groups=[...tfGroups.values()].filter(g=>g.some(q=>q.questionIndex===r.number)&&g.every(q=>q.is_correct===null));
        const group=(groups[0]||[...tfGroups.values()].find(g=>g.every(q=>q.is_correct===null)));
        if(group)setTFGroup(group,r.token,r);
    });
    chosen.filter(r=>r.type==='short').forEach(r=>{
        let candidates=shortQ.filter(q=>q.questionIndex===r.number&&!q.correct_answer);
        if(r.sectionIndex!==null)candidates=candidates.filter(q=>q.section_index===r.sectionIndex);
        const q=candidates[0]||shortQ.find(x=>!x.correct_answer);if(q)setShort(q,r);
    });
    const hasCodeSelectionRequired=codes.length>1&&!code;
    return {assigned,unassigned:chosen.filter(r=>!assigned.has(r)),requires_exam_code:hasCodeSelectionRequired};
}
function hvExamDeterministicParse(source,options){
    options=options||{};const original=String(source||''),allLines=hvExamCleanLines(original);let bodyLines=[],tailLines=[],inTail=false;
    const endRE=/^(?:[-–—\s]*HẾT[-–—\s]*|ĐÁP\s*ÁN\b|BẢNG\s+ĐÁP\s+ÁN\b|ANSWER\s+KEY\b)/i;
    for(const line of allLines){if(!inTail&&endRE.test(hvExamStripStyle(line)))inTail=true;if(inTail)tailLines.push(line);else bodyLines.push(line);}
    const answerMap=hvExamParseAnswerKey(tailLines.join('\n'),options.tables||[]);
    const blocks=[];let current=null,sectionIndex=0,sectionTitle='Phần chung',sectionMap=[{section_index:0,title:sectionTitle,questions:[]}],groupContext='',groupRange=null,sourceOrder=0;
    const newSection=(title)=>{if(current){blocks.push(current);current=null;}sectionIndex++;sectionTitle=title;sectionMap.push({section_index:sectionIndex,title,questions:[]});};
    for(let li=0;li<bodyLines.length;li++){
        const raw=bodyLines[li],line=hvExamStripStyle(raw);if(!line)continue;
        const sec=line.match(/^PHẦN\s+([IVXLCDM]+|\d+)\s*[:.)-]?\s*(.*)$/i)||line.match(/^PART\s+([IVXLCDM]+|\d+)\s*[:.)-]?\s*(.*)$/i);
        if(sec){newSection(('PHẦN '+sec[1]+' '+(sec[2]||'')).trim());continue;}
        if(/^(?:Câu hỏi chùm|Nhóm câu hỏi|Đọc đoạn văn sau|Sử dụng thông tin sau)/i.test(line)){
            if(current){blocks.push(current);current=null;}
            groupContext=line;const range=line.match(/Câu\s*(\d+)\s*(?:đến|tới|và|,|–|-)+\s*(?:Câu\s*)?(\d+)/i);groupRange=range?{from:Number(range[1]),to:Number(range[2])}:null;continue;
        }
        const split=hvExamSplitInlineOptions(raw);for(let si=0;si<split.length;si++){
            const part=split[si],clean=hvExamStripStyle(part);const qmatch=clean.match(/^\[\s*Câu\s*(\d+)\s*\]\s*(.*)$/i)||clean.match(/^(?:Câu|Bài|Question)\s*(\d+)\s*[.:/)]\s*(.*)$/i)||clean.match(/^(\d{1,3})[.)]\s+(.+)$/);
            if(qmatch){if(current)blocks.push(current);const n=Number(qmatch[1]);current={sectionIndex,sectionTitle,questionIndex:n,sourceIndex:n,sourceOrder:sourceOrder++,raw:[part],stem:String(qmatch[2]||'').trim(),groupContext:groupContext&&(!groupRange||(n>=groupRange.from&&n<=groupRange.to))?groupContext:'',statements:[]};continue;}
            if(current){current.raw.push(part);if(/^(?:Lời giải|Hướng dẫn(?:\s+giải)?|Giải thích(?:\s+chi tiết)?)[.:]?/i.test(clean)){const d=clean.replace(/^(?:Lời giải|Hướng dẫn(?:\s+giải)?|Giải thích(?:\s+chi tiết)?)[.:]?\s*/i,'');current.explanation=[current.explanation,d].filter(Boolean).join(' ');}else if(current.explanation)current.explanation+=' '+clean;}
            else if(!current&&groupContext&&clean.length>25){groupContext+=' '+clean;}
        }
    }
    if(current)blocks.push(current);
    const questions=[];
    for(const b of blocks){
        const rawLines=b.raw.slice(),optionLines=[],tfLines=[],stemParts=[];let explanationMode=false;
        for(const raw of rawLines){
            const clean=hvExamCleanRichText(raw);if(/^(?:Lời giải|Hướng dẫn(?:\s+giải)?|Giải thích(?:\s+chi tiết)?)[.:]?/i.test(clean)){explanationMode=true;continue;}if(explanationMode)continue;
            let labelLine=String(raw).replace(/^(?:\s*⟦HVSTYLE:[^⟧]*⟧\s*)+/,'');const explicit=/^\s*(?:\*|\[x\]|[✓✔])/i.test(labelLine);labelLine=labelLine.replace(/^\s*(?:\*\s*|\[x\]\s*|[✓✔]\s*)/i,'');
            const m=labelLine.match(/^\s*([A-H])[.)]\s*(.*)$/);if(m){const styles=hvExamStyles(raw);optionLines.push({label:m[1].toUpperCase(),content:hvExamCleanRichText(m[2]),raw,explicit,styles});continue;}
            const tf=labelLine.match(/^\s*([a-h])[).]\s*(.*)$/);if(tf){tfLines.push({label:tf[1].toLowerCase(),content:hvExamCleanRichText(tf[2]),raw});continue;}
            if(clean)stemParts.push(clean);
        }
        const stem=(hvExamCleanRichText(stemParts.join(' ')).replace(/^(?:Câu|Bài|Question)\s*\d+\s*[.:/)]?\s*/i,'')||b.stem||'').trim();
        if(optionLines.length){
            const duplicate=optionLines.length!==new Set(optionLines.map(x=>x.label)).size,tooFew=optionLines.length<2;
            let q={section_index:b.sectionIndex,section_title:b.sectionTitle,questionIndex:b.questionIndex,sourceIndex:b.questionIndex,sourceOrder:b.sourceOrder,source_key:b.sectionIndex+':'+b.questionIndex,type:optionLines.length===1?'SINGLE_CHOICE':'SINGLE_CHOICE',legacyType:'mcq',text:stem,group_context:b.groupContext,options:optionLines.map(x=>({label:x.label,content:x.content,is_correct:false,styles:x.styles})),correct_answers:[],explanation:b.explanation||'',confidence:.58,warnings:[],source:{raw:b.raw.join('\n')}};
            if(tooFew||duplicate)q.warnings.push('OPTION_COUNT_MISMATCH');
            const marked=optionLines.filter(x=>x.explicit);if(marked.length){q.correct_answers=marked.map(x=>x.label);q.confidence=.96;q.answer_source='explicit-marker';}
            else {const outlier=hvExamOutlierOption(optionLines);if(outlier){q.correct_answers=[outlier];q.confidence=.88;q.answer_source='style-outlier';}}
            q.options.forEach(o=>o.is_correct=q.correct_answers.includes(o.label));
            questions.push(q);continue;
        }
        if(tfLines.length){
            tfLines.forEach((t,ti)=>questions.push({section_index:b.sectionIndex,section_title:b.sectionTitle,questionIndex:b.questionIndex,statementIndex:ti,statementLabel:t.label,sourceIndex:b.questionIndex,sourceOrder:b.sourceOrder+ti/100,source_key:b.sectionIndex+':'+b.questionIndex,type:'TRUE_FALSE',legacyType:'tf',text:[stem,t.content].filter(Boolean).join(' — '),group_context:b.groupContext,correct_answers:[],is_correct:null,explanation:b.explanation||'',confidence:.58,warnings:[],source:{raw:t.raw}}));
            continue;
        }
        if(stem){const isPartIII=/PHẦN\s*(?:III|3)|PART\s*(?:III|3)/i.test(b.sectionTitle);questions.push({section_index:b.sectionIndex,section_title:b.sectionTitle,questionIndex:b.questionIndex,sourceIndex:b.questionIndex,sourceOrder:b.sourceOrder,source_key:b.sectionIndex+':'+b.questionIndex,type:'ESSAY',legacyType:'essay',text:stem,group_context:b.groupContext,correct_answer:'',answer:'',correct_answers:[],explanation:b.explanation||'',confidence:.55,warnings:[],source:{raw:b.raw.join('\n')}});}
    }
    const apply=hvExamApplyAnswerRecords(questions,answerMap.records||[],options.examCode||null);
    questions.forEach(q=>{
        if(q.type==='SINGLE_CHOICE'||q.type==='MULTIPLE_CHOICE'){
            if(q.correct_answers.length>1)q.type='MULTIPLE_CHOICE';
            if(!q.correct_answers.length)q.warnings.push('MISSING_ANSWER_KEY');
            if(q.options.length<2||q.options.length!==new Set(q.options.map(x=>x.label)).size)q.warnings.push('OPTION_COUNT_MISMATCH');
            q.correct_answers=q.options.filter(x=>x.is_correct).map(x=>x.label);
        }else if(q.type==='TRUE_FALSE'){if(q.is_correct===null)q.warnings.push('MISSING_ANSWER_KEY');else q.correct_answers=[q.is_correct?'Đúng':'Sai'];}
        else if(q.type==='SHORT_ANSWER'&&!q.correct_answer)q.warnings.push('MISSING_ANSWER_KEY');
        q.warnings=[...new Set(q.warnings)];
    });
    apply.unassigned.forEach(record=>{
        const pool=record.type==='mcq'?questions.filter(q=>['SINGLE_CHOICE','MULTIPLE_CHOICE'].includes(q.type)):
            record.type==='tf'?questions.filter(q=>q.type==='TRUE_FALSE'):
            questions.filter(q=>q.type==='SHORT_ANSWER'||q.type==='ESSAY');
        const target=pool.find(q=>q.questionIndex===record.number&&!(q.correct_answers?.length||q.correct_answer||q.is_correct!==null&&q.is_correct!==undefined))||pool.find(q=>!(q.correct_answers?.length||q.correct_answer||q.is_correct!==null&&q.is_correct!==undefined));
        if(target)target.warnings.push('ANSWER_COUNT_MISMATCH');
    });
    const mismatchQuestions=[];
    if(answerMap.mcq.length)mismatchQuestions.push(...questions.filter(q=>['SINGLE_CHOICE','MULTIPLE_CHOICE'].includes(q.type)&&!q.correct_answers.length));
    if(answerMap.tf.length)mismatchQuestions.push(...questions.filter(q=>q.type==='TRUE_FALSE'&&q.is_correct===null));
    if(answerMap.short.length)mismatchQuestions.push(...questions.filter(q=>q.type==='SHORT_ANSWER'&&!q.correct_answer));
    mismatchQuestions.forEach(q=>q.warnings.push('ANSWER_COUNT_MISMATCH'));
    if(apply.requires_exam_code)questions.forEach(q=>q.warnings.push('EXAM_CODE_SELECTION_REQUIRED'));
    const valid=questions.filter(q=>q.text&&q.text.length>1);
    const sections=sectionMap.map(s=>({...s,questions:valid.filter(q=>q.section_index===s.section_index)})).filter(s=>s.questions.length);
    const warnings=[...(options.warnings||[])];if(apply.unassigned.length)warnings.push('ANSWER_COUNT_MISMATCH');
    return {exam_title:options.title||'',sections,questions:valid,answerMap,available_exam_codes:answerMap.available_exam_codes||[],selected_exam_code:options.examCode||null,confidence:valid.length?valid.reduce((a,q)=>a+(Number(q.confidence)||0),0)/valid.length:0,warnings:[...new Set(warnings)],blocks:blocks.length,answer_tail:tailLines.join('\n'),tables:options.tables||[],images:options.images||[],fallback:[],sourceTail:tailLines.join('\n')};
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
    const hs=[...new Set(vectorLines.filter(x=>x.kind==='horizontal').map(x=>Math.round(x.y*10)/10))].sort((a,b)=>b-a),vs=[...new Set(vectorLines.filter(x=>x.kind==='vertical').map(x=>Math.round(x.x*10)/10))].sort((a,b)=>a-b);
    const tables=[];if(hs.length>=3&&vs.length>=3){const grid=[];for(let r=0;r<hs.length-1;r++){const row=[];for(let c=0;c<vs.length-1;c++){const cells=rows.flatMap(row=>row.items).filter(it=>it.x0+it.width/2>vs[c]&&it.x0+it.width/2<vs[c+1]&&it.y<hs[r]&&it.y>hs[r+1]).sort((a,b)=>a.x0-b.x0);row.push(cells.map(x=>x.text).join(' ').trim());}if(row.some(Boolean))grid.push(row);}if(grid.length>=2&&grid.some(r=>r.filter(Boolean).length>=2))tables.push({rows:grid,source:'pdf-vector-grid',answerArea:false});}
    if(!tables.length){const grid=rows.filter(r=>r.items.length>=2).map(r=>{const cells=[];let cur=[],last=-Infinity;for(const it of r.items){if(cur.length&&it.x0-last>Math.max(26,it.height*2.2)){cells.push(cur.map(x=>x.text).join(' ').trim());cur=[];}cur.push(it);last=it.x0+it.width;}if(cur.length)cells.push(cur.map(x=>x.text).join(' ').trim());return cells;});const dense=grid.filter(r=>r.length>=3);if(dense.length>=2&&dense.slice(1).every(r=>r.length===dense[0].length||Math.abs(r.length-dense[0].length)<=1))tables.push({rows:dense,source:'pdf-layout-grid',answerArea:false});}
    return tables;
}
function hvPdfRowsToText(rows,vectorLines){
    return rows.map(row=>{let previous=null;const parts=[];row.items.forEach(it=>{
        const styles=[];if(/bold|black|semibold|demi/i.test(it.fontName||''))styles.push('bold');if(it.color){const color=Array.isArray(it.color)?it.color.map(x=>Math.round(x*255).toString(16).padStart(2,'0')).join('') : String(it.color);styles.push('color='+color);}
        const under=vectorLines.some(v=>v.kind==='horizontal'&&it.x0<v.x1&&it.x0+it.width>v.x0&&Math.abs(v.y-(it.y-1.5))<2.2);if(under)styles.push('underline');
        const marker=hvExamStyleMarker(styles),gap=previous&&it.x0-previous.x1>Math.max(12,it.height*1.3)?'  ':' ';parts.push(marker+gap+it.text);previous=it;
    });return parts.join('').trim();}).filter(Boolean).join('\n');
}
async function hvReadPDFTextForHub(file){
    if(typeof hvEnsure==='function')await hvEnsure('pdfjs');if(!window.pdfjsLib)throw new Error('Không tải được PDF.js để đọc cấu trúc trang PDF.');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const pdf=await window.pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise,all=[],tables=[],warnings=[],allImages=[],maxPages=Math.min(pdf.numPages,200);let answerPage=null;
    window.hvPdfReadWarning=pdf.numPages>maxPages?'PDF có '+pdf.numPages+' trang; hiện xử lý tối đa '+maxPages+' trang mỗi lần.':'';
    for(let pi=1;pi<=maxPages;pi++){
        const page=await pdf.getPage(pi),tc=await page.getTextContent(),viewport=page.getViewport({scale:1}),items=[];
        let operatorList=null;try{operatorList=await page.getOperatorList();}catch(_){}
        const colorHints=await hvPdfGetTextColorHints(page,operatorList);
        (tc.items||[]).filter(x=>String(x.str||'').trim()).forEach((it,index)=>{
            const tr=it.transform||[1,0,0,1,0,0],fontHeight=Math.hypot(tr[2]||0,tr[3]||0)||Number(it.height)||10;
            items.push({text:String(it.str),x0:Number(tr[4]||0),x1:Number(tr[4]||0)+Number(it.width||0),width:Number(it.width||0),y:Number(tr[5]||0),height:fontHeight,fontName:String(it.fontName||''),color:it.color||colorHints[index]||null});
        });
        let vector=[];try{vector=await hvPdfGetVectorLines(page,operatorList);}catch(_){}
        let pageImages={images:[],items:[]};try{if(operatorList)pageImages=await hvPdfExtractImages(page,operatorList,pi);}catch(_){}
        if(pageImages.items.length)items.push(...pageImages.items);allImages.push(...pageImages.images);warnings.push(...(pageImages.warnings||[]));
        const columns=hvPdfFindColumns(items,viewport.width),pageTables=hvPdfDetectGridTables(hvPdfRows(items,vector),vector);pageTables.forEach(t=>{t.page=pi;t.looksLikeAnswer=hvExamTableLooksLikeAnswer(t.rows);tables.push(t);});
        let pageText='';if(columns){pageText=hvPdfRowsToText(hvPdfRows(columns.left,vector),vector)+'\n'+hvPdfRowsToText(hvPdfRows(columns.right,vector),vector);}else pageText=hvPdfRowsToText(hvPdfRows(items,vector),vector);
        if(!pageText.replace(/\s/g,'')||pageText.replace(/\s/g,'').length<25){
            if(typeof hvEnsure==='function')await hvEnsure('tesseract');if(!window.Tesseract)throw new Error('PDF scan không có lớp text; cần tải được Tesseract OCR cục bộ.');
            const vp=page.getViewport({scale:2}),canvas=document.createElement('canvas');canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);await page.render({canvasContext:canvas.getContext('2d'),viewport:vp}).promise;
            const ocr=await window.Tesseract.recognize(canvas,'vie+eng');pageText=ocr.data.text||'';if(pageImages.items.length)pageText+='\n'+pageImages.items.map(x=>x.text).join('\n');warnings.push('Trang '+pi+' được OCR trong trình duyệt; bố cục/công thức có thể cần đối chiếu.');
        }
        if(answerPage===null&&/(?:^|\n)\s*(?:[-–—\s]*HẾT[-–—\s]*|ĐÁP\s*ÁN\b|BẢNG\s+ĐÁP\s+ÁN\b)/i.test(pageText))answerPage=pi;
        all.push(pageText);
        const st=document.getElementById('assignmentParserStatus');if(st&&pi%5===0)st.textContent='PDF layout-aware: đã đọc '+pi+'/'+maxPages+' trang…';
    }
    if(answerPage!==null)tables.forEach(t=>{if(Number(t.page)>=answerPage)t.answerArea=true;});
    return {text:all.join('\n\n').trim(),tables,warnings,images:allImages};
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
    let extracted=0,failed=[],names=[];if(progress)progress.textContent='Parser 6.2.5.10 · đang duyệt XML/layout · không gọi AI/LLM…';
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
function hvExamSafeSourceText(value){
    return String(value||'').split(/\r?\n/).map(line=>hvExamStripStyle(line)
        .replace(/\[!m:\$[^$]*\$\]/gi,'〔công thức〕')
        .replace(/\[(?:img|image)_?\d+\]/gi,'〔hình minh họa〕'))
        .filter(line=>line.trim()).join('\n');
}
function hvExamWorkspaceEnsure(){
    let root=document.getElementById('hvExamImportWorkspace');if(root)return root;
    root=document.createElement('div');root.id='hvExamImportWorkspace';root.className='hidden';
    root.innerHTML=`
      <div class="hv-import-shell" role="dialog" aria-modal="true" aria-label="Biên tập đề đã phân tích">
        <header class="hv-import-head">
          <div class="min-w-0"><div class="hv-import-kicker">PHYSICS HUB · CODE-ONLY PARSER 6.2.5.10</div><h2 id="hvImportTitle">Biên tập đề từ tài liệu</h2><p id="hvImportStats">Đang chuẩn bị câu hỏi…</p></div>
          <button type="button" id="hvImportClose" class="hv-import-iconbtn" aria-label="Đóng"><i class="fa-solid fa-xmark"></i></button>
        </header>
        <nav class="hv-import-mobile-tabs" aria-label="Chuyển vùng xem"><button type="button" data-hv-pane="questions" class="active">Câu hỏi & đáp án</button><button type="button" data-hv-pane="source">Đề gốc đã đọc</button></nav>
        <div id="hvImportExamCodeWrap" class="hv-import-code-wrap" hidden><label for="hvImportExamCodeSelect">Tài liệu có nhiều mã đề — chọn mã cần áp dụng:</label><select id="hvImportExamCodeSelect"><option value="">Chọn mã đề…</option></select><small>Parser sẽ chỉ ghép khóa đáp án của mã đề đã chọn.</small></div>
        <div class="hv-import-columns">
          <section id="hvImportQuestionsPane" class="hv-import-pane active">
            <div class="hv-import-panehead"><b><i class="fa-solid fa-list-check"></i> CÂU HỎI ĐÃ TÁCH</b><span id="hvImportReviewCount"></span></div>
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
      .hv-import-columns{display:grid;grid-template-columns:minmax(0,1.22fr) minmax(280px,.78fr);gap:0;flex:1;min-height:0}.hv-import-pane,.hv-import-source{min-width:0;min-height:0;overflow:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}.hv-import-pane{border-right:1px solid #dce8ed}.hv-import-source{background:#eef4f7}.hv-import-panehead{position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:11px 14px;background:#fff;border-bottom:1px solid #dce8ed;font-size:10px;color:#285365}.hv-import-panehead span{font-size:9px;color:#718894;font-weight:700}.hv-import-list{padding:12px;display:grid;gap:10px}.hv-import-card{background:#fff;border:1px solid #dce8ed;border-radius:13px;padding:12px;box-shadow:0 2px 7px rgba(21,58,73,.04)}.hv-import-card.review{border-color:#e8c779;background:#fffdf6}.hv-import-qhead{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}.hv-import-qnum{font-size:10px;font-weight:900;color:#087f95;background:#e3f6f8;border-radius:7px;padding:5px 8px}.hv-import-badge{font-size:9px;font-weight:800;color:#526976}.hv-import-stem{font-size:12px;line-height:1.75;font-weight:700;white-space:pre-wrap;overflow-wrap:anywhere;margin:5px 0 10px}.hv-import-option{display:flex;align-items:flex-start;gap:8px;padding:8px;border:1px solid #e4edf1;border-radius:9px;margin-top:6px;font-size:11px;line-height:1.55;background:#fbfdfe}.hv-import-option.correct{border-color:#5fbd9a;background:#eaf9f2}.hv-import-option input{margin-top:2px;accent-color:#0a9a6c}.hv-import-code-wrap{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:9px 14px;background:#fff8e7;border-bottom:1px solid #eed79d;font-size:10px;color:#7b5a12}.hv-import-code-wrap[hidden]{display:none}.hv-import-code-wrap select{border:1px solid #dec47d;border-radius:8px;padding:7px;background:#fff;font-weight:800}.hv-import-code-wrap small{color:#896e31}.hv-import-answer-status{font-size:10px;font-weight:800;margin-top:8px;color:#0b8563}.hv-import-answer-status.review{color:#a46b0a}.hv-import-card input[type=text],.hv-import-card select{font:inherit;font-size:11px;max-width:100%;border:1px solid #d8e4e9;border-radius:8px;padding:7px;background:#fff}.hv-import-source pre{margin:0;padding:14px;white-space:pre-wrap;overflow-wrap:anywhere;font:11px/1.7 ui-monospace,SFMono-Regular,Consolas,monospace;color:#354c58;user-select:text}.hv-import-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;background:#fff;border-top:1px solid #d9e7ed;flex:none}.hv-import-foot p{margin:0;max-width:58%;font-size:10px;line-height:1.5;color:#647b88}.hv-import-foot>div{display:flex;gap:8px}.hv-import-secondary,.hv-import-primary{border-radius:10px;padding:10px 13px;font-size:11px;font-weight:900}.hv-import-secondary{border:1px solid #d6e3e9;background:#fff;color:#49616d}.hv-import-primary{border:0;background:#087f95;color:#fff}.hv-import-mobile-tabs{display:none}
      @media(max-width:760px){#hvExamImportWorkspace{padding:0}.hv-import-shell{height:100dvh;width:100%;border-radius:0}.hv-import-head{padding:10px 12px}.hv-import-mobile-tabs{display:flex;gap:6px;padding:8px;background:#edf5f7}.hv-import-mobile-tabs button{flex:1;border:1px solid #d2e2e7;background:white;color:#42616e;border-radius:8px;padding:9px 5px;font-size:10px;font-weight:900}.hv-import-mobile-tabs button.active{background:#087f95;color:white;border-color:#087f95}.hv-import-columns{display:block;position:relative}.hv-import-pane,.hv-import-source{display:none;height:100%;max-height:100%;border:0}.hv-import-pane.active,.hv-import-source.active{display:block}.hv-import-foot{display:block;padding:9px 10px}.hv-import-foot p{max-width:none;margin-bottom:8px}.hv-import-foot>div{display:grid;grid-template-columns:1fr 1fr}.hv-import-secondary,.hv-import-primary{padding:10px 6px;font-size:10px}}
    `;
    document.head.appendChild(style);document.body.appendChild(root);
    root.addEventListener('click',function(event){
        const pane=event.target.closest('[data-hv-pane]');if(pane){hvExamImportSetPane(pane.dataset.hvPane);return;}
        const close=event.target.closest('#hvImportClose,#hvImportBack');if(close){hvCloseExamImportWorkspace();return;}
        if(event.target.closest('#hvImportEdit')){hvCloseExamImportWorkspace();const target=document.getElementById(mcqList.length?'mcqBuilder':(tfList.length?'tfBuilder':'assignmentDescription'));if(target){target.classList.remove('hidden');const sc=document.querySelector('#assignmentModal .overflow-y-auto');if(sc)sc.scrollTo({top:Math.max(0,target.offsetTop-100),behavior:'smooth'});else target.scrollIntoView({behavior:'smooth',block:'center'});}return;}
    });
    root.addEventListener('change',function(event){
        const el=event.target;
        if(el&&el.id==='hvImportExamCodeSelect'){const code=el.value||null;if(code)hvAnalyzeAssignmentSource({auto:true,openWorkspace:true,examCode:code,tables:hvAssignmentSourceTables,images:hvAssignmentSourceImages,warnings:hvAssignmentSourceWarnings});return;}
        if(el.matches('[data-hv-import-mcq]')){const mi=Number(el.dataset.mi),oi=Number(el.dataset.oi),q=mcqList[mi];if(!q)return;if(q.multipleCorrect){const selected=Array.isArray(q.correct)?q.correct.slice():[];q.correct=el.checked?[...new Set(selected.concat(oi))]:selected.filter(x=>x!==oi);}else q.correct=oi;q.parserNeedsReview=false;hvRenderExamImportWorkspace(window.hvLastParsedExam||{questions:[]});}
        else if(el.matches('[data-hv-import-tf]')){const ti=Number(el.dataset.ti);if(!tfList[ti])return;tfList[ti].correct=el.value===''?null:el.value==='true';tfList[ti].parserNeedsReview=el.value==='';hvRenderExamImportWorkspace(window.hvLastParsedExam||{questions:[]});}
        else if(el.matches('[data-hv-import-fill]')){const qi=Number(el.dataset.qi),q=(window.hvLastParsedExam?.questions||[])[qi];if(q)q.answer=el.value;}
    });
    return root;
}
function hvRenderExamImportWorkspace(parsed){return hvOpenExamImportWorkspace(parsed||window.hvLastParsedExam||{questions:[]});}
function hvExamImportSetPane(name){
    const root=document.getElementById('hvExamImportWorkspace');if(!root)return;
    const questions=name!=='source';root.querySelector('#hvImportQuestionsPane')?.classList.toggle('active',questions);root.querySelector('#hvImportSourcePane')?.classList.toggle('active',!questions);
    root.querySelectorAll('[data-hv-pane]').forEach(b=>b.classList.toggle('active',b.dataset.hvPane===(questions?'questions':'source')));
}
function hvCloseExamImportWorkspace(){document.getElementById('hvExamImportWorkspace')?.classList.add('hidden');}
function hvOpenExamImportWorkspace(parsed){
    window.hvLastParsedExam=parsed||{questions:[]};const root=hvExamWorkspaceEnsure();hvExamImportSetPane('questions');
    const questions=Array.isArray(parsed?.questions)?parsed.questions:[];
    const count=(types)=>questions.filter(q=>types.includes(q.type)||types.includes(q.legacyType)).length;
    const mcq=count(['SINGLE_CHOICE','MULTIPLE_CHOICE','mcq']),tf=count(['TRUE_FALSE','tf']),fill=count(['SHORT_ANSWER','fill']),essay=count(['ESSAY','essay']);
    root.querySelector('#hvImportTitle').textContent=document.getElementById('assignmentTitle')?.value||parsed?.exam_title||'Biên tập đề từ tài liệu';
    root.querySelector('#hvImportStats').textContent=questions.length+' câu · '+mcq+' trắc nghiệm · '+tf+' mệnh đề đúng/sai · '+fill+' trả lời ngắn · '+essay+' tự luận · Parser XML/PDF thuần code';
    const needsReview=questions.filter(q=>(q.warnings||[]).length||Number(q.confidence)<.85).length;root.querySelector('#hvImportReviewCount').textContent=needsReview?needsReview+' mục cần rà soát':'Đã sẵn sàng kiểm tra';
    const codes=Array.isArray(parsed?.available_exam_codes)?parsed.available_exam_codes:[],wrap=root.querySelector('#hvImportExamCodeWrap'),select=root.querySelector('#hvImportExamCodeSelect');
    if(wrap&&select){wrap.hidden=codes.length<2;select.innerHTML='<option value="">Chọn mã đề…</option>'+codes.map(c=>'<option value="'+escapeHtml(c)+'">Mã đề '+escapeHtml(c)+'</option>').join('');select.value=parsed?.selected_exam_code||'';}
    const source=root.querySelector('#hvImportSourceText');source.innerHTML=hvExamRichHTML(hvAssignmentSourceRaw||document.getElementById('assignmentDescription')?.value||'',hvAssignmentSourceImages);
    const list=root.querySelector('#hvImportQuestionList');
    if(!questions.length){list.innerHTML='<div class="hv-import-card review"><b>Chưa nhận diện được câu hỏi.</b><p class="text-xs mt-2">Đề gốc đã giữ ở khung bên phải. Parser không gọi AI. Kiểm tra cách đánh số, bảng trong file hoặc chất lượng OCR.</p></div>';}
    else list.innerHTML=questions.map((q,qi)=>{
        const seq=Number.isInteger(q._parserSeq)?q._parserSeq:qi,legacy=q.legacyType||'',isMCQ=['SINGLE_CHOICE','MULTIPLE_CHOICE','mcq'].includes(q.type)||legacy==='mcq',isTF=['TRUE_FALSE','tf'].includes(q.type)||legacy==='tf',isShort=['SHORT_ANSWER','fill'].includes(q.type)||legacy==='fill';
        const review=(q.warnings||[]).length||Number(q.confidence)<.85;let body='';
        if(isMCQ){
            const mi=mcqList.findIndex(x=>x.parserSeq===seq),m=mi>=0?mcqList[mi]:null,correct=m?m.correct:-1,selected=j=>Array.isArray(correct)?correct.includes(j):correct===j;
            body=(q.options||[]).map((option,j)=>{const content=typeof option==='string'?option:(option.content||'');return `<label class="hv-import-option ${selected(j)?'correct':''}"><input type="${m?.multipleCorrect?'checkbox':'radio'}" name="hvImportMCQ_${qi}" data-hv-import-mcq="1" data-mi="${mi}" data-oi="${j}" ${selected(j)?'checked':''}><b>${escapeHtml(String(option.label||String.fromCharCode(65+j)))}.</b><span>${hvExamRichHTML(content,hvAssignmentSourceImages)}</span>${selected(j)?'<strong style="color:#087d60;font-size:9px;margin-left:auto">ĐÚNG</strong>':''}</label>`;}).join('')+(mi<0?'<p>Không ánh xạ được câu hỏi sang builder. Cần kiểm tra lại.</p>':'');
            const status=m&&hvMCQHasCorrect(m)?'Đã nhận/đánh dấu đáp án đúng':'Chưa xác định được đáp án · chọn đáp án tại đây';body+=`<div class="hv-import-answer-status ${m&&hvMCQHasCorrect(m)?'':'review'}">${status}</div>`;
        }else if(isTF){
            const ti=tfList.findIndex(x=>x.parserSeq===seq),t=ti>=0?tfList[ti]:null;
            body=`<div style="font-size:10px;color:#617985;margin-top:6px">Đáp án mệnh đề</div><div style="display:flex;gap:8px;align-items:center;margin-top:8px"><select data-hv-import-tf="1" data-ti="${ti}"><option value="" ${t?.correct===null||!t?'selected':''}>Chưa xác định</option><option value="true" ${t?.correct===true?'selected':''}>Đúng</option><option value="false" ${t?.correct===false?'selected':''}>Sai</option></select></div><div class="hv-import-answer-status ${t&&t.correct!==null?'':'review'}">${t&&t.correct!==null?'Đã có đáp án':'Cần giáo viên xác minh'}</div>`;
        }else{
            const answer=q.correct_answer||q.answer||'';body=`<p style="font-size:10px;color:#617985">${isShort?'Đáp án trả lời ngắn':'Câu tự luận'}: ${escapeHtml(hvExamStripStyle(answer||'Chưa có đáp án trong nguồn'))}</p>`;
        }
        const badge=isMCQ?'TRẮC NGHIỆM':isTF?'ĐÚNG / SAI':isShort?'TRẢ LỜI NGẮN':'TỰ LUẬN';
        return `<article class="hv-import-card ${review?'review':''}"><div class="hv-import-qhead"><span class="hv-import-qnum">PHẦN ${escapeHtml(String(q.section_index??0))} · CÂU ${escapeHtml(String(q.questionIndex??qi+1))}</span><span class="hv-import-badge">${badge} · ${Math.round((Number(q.confidence)||0)*100)}%</span></div><div class="hv-import-stem">${hvExamRichHTML(q.text||'',hvAssignmentSourceImages)}</div>${body}${q.group_context?'<p style="font-size:9px;color:#617985;margin-top:7px">Ngữ cảnh chung: '+escapeHtml(q.group_context)+'</p>':''}${review?'<p style="font-size:9px;color:#9a690e;font-weight:800;margin-top:8px">Cần đối chiếu với tài liệu gốc trước khi giao.</p>':''}</article>`;
    }).join('');
    root.classList.remove('hidden');hvRenderExamMath(root);
}


function hvAnalyzeAssignmentSource(options){
    options=options||{};const visibleSource=String(document.getElementById('assignmentDescription')?.value||'').trim(),source=String(hvAssignmentSourceRaw||visibleSource||'').trim();
    if(!source){showToast('Hãy chọn tệp đề hoặc nhập nội dung văn bản trước khi phân tích.','error');return false;}
    const button=document.getElementById('analyzeAssignmentBtn'),progress=document.getElementById('assignmentParserStatus');if(button){button.disabled=true;button.dataset.oldText=button.textContent;button.textContent='Đang phân tích XML/Regex…';}
    try{
        const parsed=hvExamDeterministicParse(source,{tables:options.tables||hvAssignmentSourceTables,images:options.images||hvAssignmentSourceImages,warnings:options.warnings||hvAssignmentSourceWarnings,examCode:options.examCode||null});
        if(!parsed.questions.length){if(progress)progress.textContent='Không tìm được câu hỏi có cấu trúc. Không cần API key/AI; kiểm tra PDF scan/OCR, số thứ tự câu hoặc định dạng tài liệu.';if(options.openWorkspace!==false)hvOpenExamImportWorkspace(parsed);return false;}
        hvApplyParsedQuestions(parsed);
        const mcq=parsed.questions.filter(q=>q.legacyType==='mcq'||q.type==='SINGLE_CHOICE'||q.type==='MULTIPLE_CHOICE').length,tf=parsed.questions.filter(q=>q.legacyType==='tf'||q.type==='TRUE_FALSE').length,short=parsed.questions.filter(q=>q.legacyType==='fill'||q.type==='SHORT_ANSWER').length,essay=parsed.questions.filter(q=>q.type==='ESSAY').length;
        const needsReview=parsed.questions.filter(q=>(q.warnings||[]).length||Number(q.confidence)<.85).length,keySummary=parsed.answerMap?.records?.length||0;
        const codeNote=parsed.available_exam_codes?.length>1?(parsed.selected_exam_code?'Đã áp dụng mã đề '+parsed.selected_exam_code+'. ':'Tài liệu có '+parsed.available_exam_codes.length+' mã đề; chọn mã ở workspace để ghép đáp án. '):'';
        if(progress)progress.textContent='Phân tích thuần code hoàn tất: '+parsed.questions.length+' câu · '+mcq+' trắc nghiệm · '+tf+' mệnh đề đúng/sai · '+short+' trả lời ngắn · '+essay+' tự luận. '+(keySummary?'Đã đọc '+keySummary+' bản ghi khóa đáp án. ':'')+codeNote+(needsReview?needsReview+' câu cần giáo viên rà soát. ':'')+(window.hvPdfReadWarning||'');
        if(options.openWorkspace!==false)hvOpenExamImportWorkspace(parsed);showToast('Đã tách '+parsed.questions.length+' câu bằng bộ phân tích XML/Regex thuần code. Không gọi AI.', 'success');return true;
    }catch(err){const detail=String(err&&err.message||err||'Lỗi không xác định');if(progress)progress.textContent='Parser code-only: '+detail;showToast('Bộ đọc đề: '+detail,'error');return false;}
    finally{if(button){button.disabled=false;button.textContent=button.dataset.oldText||'Phân tích lại tệp';}}
}

function hvApplyParsedQuestions(parsed){
    const qs=Array.isArray(parsed)?parsed:(parsed&&Array.isArray(parsed.questions)?parsed.questions:[]);if(!qs.length)throw new Error('Không nhận diện được câu hỏi có cấu trúc.');
    const mcq=[],tf=[],other=[],answerNotes=[],rubrics=[];
    qs.forEach((q,i)=>{
        q._parserSeq=i;const type=String(q.type||q.legacyType||'').toUpperCase(),text=hvExamCleanRichText(q.text||q.question||'');if(!text)return;
        const warnings=Array.isArray(q.warnings)?q.warnings:[],confidence=Number(q.confidence)||0,points=Math.max(.25,Math.min(10,Number(q.points)||1));
        if(type==='MCQ'||type==='SINGLE_CHOICE'||type==='MULTIPLE_CHOICE'){
            const optionObjects=Array.isArray(q.options)?q.options:[],opts=optionObjects.map(x=>hvExamCleanRichText(typeof x==='string'?x:(x.content||''))).slice(0,8);while(opts.length<2)opts.push('');
            const labels=Array.isArray(q.correct_answers)?q.correct_answers.map(x=>String(x).toUpperCase()):optionObjects.filter(x=>x&&x.is_correct).map(x=>String(x.label||'').toUpperCase());
            const indices=labels.map(v=>/^[A-H]$/.test(v)?v.charCodeAt(0)-65:-1).filter(n=>n>=0&&n<opts.length);
            const answerText=String(q.answer||'').toUpperCase(),fromAnswer=answerText.split(/\s*[,;/]\s*/).filter(Boolean).map(v=>/^[A-H]$/.test(v)?v.charCodeAt(0)-65:-1).filter(n=>n>=0&&n<opts.length);
            const correct=[...new Set(indices.length?indices:fromAnswer)];
            const item={text,options:opts,correct:correct.length>1?correct:(correct[0]??-1),multipleCorrect:type==='MULTIPLE_CHOICE'||correct.length>1,points,parserNeedsReview:confidence<.85||warnings.length>0,parserConfidence:confidence,parserWarnings:warnings,parserSourceIndex:q.sourceIndex,parserSectionIndex:q.section_index,parserSeq:i,sourceImageRefs:(text.match(/\[img:\$([^$]+)\$\]/g)||[]).map(x=>x.slice(6,-2))};
            mcq.push(item);if(correct.length)answerNotes.push('Câu '+(q.sourceIndex||i+1)+': '+correct.map(n=>String.fromCharCode(65+n)).join(', '));
        }else if(type==='TF'||type==='TRUE_FALSE'){
            const value=typeof q.is_correct==='boolean'?q.is_correct:(q.correct_answers?.length?(/^(?:đúng|true)$/i.test(String(q.correct_answers[0]))?true:/^(?:sai|false)$/i.test(String(q.correct_answers[0]))?false:null):null);
            tf.push({text,correct:value,points,parserNeedsReview:value===null||confidence<.85||warnings.length>0,parserConfidence:confidence,parserWarnings:warnings,parserSourceIndex:q.sourceIndex,parserSectionIndex:q.section_index,parserStatementLabel:q.statementLabel,parserSeq:i,sourceImageRefs:(text.match(/\[img:\$([^$]+)\$\]/g)||[]).map(x=>x.slice(6,-2))});
        }else{
            const isShort=type==='SHORT_ANSWER'||type==='FILL';const answer=String(q.correct_answer||q.answer||'').trim(),kind=isShort?'Trả lời ngắn':'Tự luận';
            other.push('Câu '+(q.sourceIndex||i+1)+' · '+kind+'\n'+text+(answer?'\nĐáp án tham khảo: '+answer:''));
            if(answer)answerNotes.push('Câu '+(q.sourceIndex||i+1)+': '+answer);if(q.explanation)rubrics.push('Câu '+(q.sourceIndex||i+1)+': '+q.explanation);
        }
    });
    if(!mcq.length&&!tf.length&&!other.length)throw new Error('Không có câu hỏi hợp lệ.');
    mcqList=mcq;tfList=tf;
    const seen=new Set(pendingAssignmentAttachments.map(x=>x.parserImageId).filter(Boolean));
    (parsed.images||[]).forEach(im=>{if(im?.dataUrl&&im.id&&!seen.has(im.id)){pendingAssignmentAttachments.push({name:im.name||('Hình '+im.id),type:im.mime||'image/png',size:im.size||0,dataUrl:im.dataUrl,parserImageId:im.id,isParserInlineImage:true});seen.add(im.id);}});
    const typeEl=document.getElementById('assignmentType');if(typeEl){if(mcq.length&&tf.length)typeEl.value='Hỗn hợp';else if(mcq.length)typeEl.value='Trắc nghiệm';else if(tf.length)typeEl.value='Đúng/Sai';else typeEl.value='Tự luận KHTN';}
    onAssignTypeChange();renderMCQBuilder();renderTFBuilder();renderAssignmentAttachList();
    if(other.length)appendAssignmentContent('\n\n'+other.join('\n\n'),'assignmentDescription');
    const key=document.getElementById('assignmentAnswerKey');if(key&&answerNotes.length)key.value=(key.value?key.value+'\n':'')+'ĐÁP ÁN TRÍCH TỪ TÀI LIỆU — GIÁO VIÊN KIỂM TRA:\n'+answerNotes.join('\n');
    const rubric=document.getElementById('assignmentRubricGuide');if(rubric&&rubrics.length)rubric.value=(rubric.value?rubric.value+'\n':'')+rubrics.join('\n');
    const topic=document.getElementById('assignmentTopic');if(topic&&!topic.value.trim())topic.value=String(parsed.exam_title||'Đề trích xuất từ tài liệu').slice(0,180);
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
    const obj={title,type,classId,topic,description,answerKey,rubricGuide,readingPassage,deadline:hvToInstant(date,time),dlv:2,timeLimit:Math.max(0,Math.min(300,parseInt((document.getElementById('assignmentTimeLimit')||{}).value)||0)),allowLate,mcqs:(type==='Trắc nghiệm'||type==='Hỗn hợp')?mcqList.filter(q=>q.text).map(q=>({...q,points:Math.max(.25,Math.min(10,Number(q.points)||1))})):[],tfs:(type==='Đúng/Sai'||type==='Hỗn hợp')?tfList.filter(q=>q.text).map(q=>({...q,points:Math.max(.25,Math.min(10,Number(q.points)||1))})):[],attachments:newAttachments,sourceImageRefs:Object.fromEntries(newAttachments.filter(a=>a&&a.parserImageId&&a.path&&a.isParserInlineImage).map(a=>[String(a.parserImageId),String(a.path)]))};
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

