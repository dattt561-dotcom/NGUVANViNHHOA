/* ========== KAHOOT ========== */
const KAHOOT_QUESTIONS=[
{q:'Đơn vị đo công suất trong hệ SI là?',options:['Jun (J)','Oát (W)','Niutơn (N)','Vôn (V)'],correct:1},
{q:'Một vật có khối lượng 2 kg chuyển động với gia tốc 3 m/s². Hợp lực tác dụng lên vật có độ lớn là?',options:['3 N','5 N','6 N','9 N'],correct:2},
{q:'Công thức tính động năng của vật khối lượng m, tốc độ v là?',options:['½mv²','mgh','F = ma','A = Fs'],correct:0},
{q:'Định luật Ôm cho đoạn mạch chỉ chứa điện trở được viết là?',options:['U = IR','P = UI','Q = mcΔt','v = s/t'],correct:0},
{q:'Một vật rơi tự do từ trạng thái nghỉ. Bỏ qua lực cản không khí, tốc độ của vật sau thời gian t là?',options:['v = gt','v = g/t','v = t/g','v = ½gt²'],correct:0},
{q:'Trong hệ SI, đơn vị của cường độ dòng điện là?',options:['Vôn (V)','Ampe (A)','Ôm (Ω)','Oát (W)'],correct:1},
{q:'Khi bỏ qua ma sát và lực cản, đại lượng nào được bảo toàn trong quá trình chuyển động của vật chỉ chịu tác dụng của trọng lực?',options:['Động năng riêng lẻ','Thế năng riêng lẻ','Cơ năng','Công suất'],correct:2},
{q:'Đồ thị vận tốc – thời gian của chuyển động thẳng biến đổi đều có dạng nào?',options:['Đường thẳng','Đường tròn','Đường parabol luôn luôn','Đường nằm ngang trong mọi trường hợp'],correct:0}
];
let kahootState={active:false,questions:[],currentIdx:0,score:0,currentPlayer:'',perQTimer:null,timeLeft:0};
function startKahoot(){kahootState={active:true,questions:[...KAHOOT_QUESTIONS].sort(()=>Math.random()-0.5).slice(0,4),currentIdx:0,score:0,currentPlayer:currentUser?.name||'Ẩn danh',perQTimer:null,timeLeft:0};openModalShell('kahootModal');renderKahootQuestion();}
function renderKahootQuestion(){const body=document.getElementById('kahootBody');if(!body)return;if(kahootState.currentIdx>=kahootState.questions.length)return renderKahootFinal();const q=kahootState.questions[kahootState.currentIdx];const colors=['#06b6d4','#3b82f6','#f59e0b','#10b981'];kahootState.timeLeft=20;body.innerHTML=`<div style="text-align:center; margin-bottom:16px;"><p style="font-size:11px; color:#9ba1b8;">Câu ${kahootState.currentIdx+1}/${kahootState.questions.length} • Điểm: ${kahootState.score}</p><p style="font-size:32px; font-weight:900;" id="kahootCountdown">20</p></div><h2 style="font-size:22px; font-weight:900; text-align:center; margin-bottom:24px;">${escapeHtml(q.q)}</h2><div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">${q.options.map((o,i)=>`<button class="kahoot-answer" style="background:linear-gradient(135deg,${colors[i]},${colors[i]}dd);" onclick="answerKahoot(${i})">${escapeHtml(o)}</button>`).join('')}</div>`;if(kahootState.perQTimer)clearInterval(kahootState.perQTimer);kahootState.perQTimer=setInterval(()=>{kahootState.timeLeft--;const cd=document.getElementById('kahootCountdown');if(cd)cd.innerText=kahootState.timeLeft;if(kahootState.timeLeft<=0){clearInterval(kahootState.perQTimer);answerKahoot(-1);}},1000);}
function answerKahoot(idx){if(kahootState.perQTimer)clearInterval(kahootState.perQTimer);const q=kahootState.questions[kahootState.currentIdx];const correct=idx===q.correct;if(correct){kahootState.score+=100+kahootState.timeLeft*5;SoundEngine.play('correct');}else SoundEngine.play('wrong');setTimeout(()=>{kahootState.currentIdx++;renderKahootQuestion();},1000);}
function renderKahootFinal(){const body=document.getElementById('kahootBody');if(!body)return;if(window.confetti)confetti({particleCount:200,spread:100,origin:{y:0.6}});const lb=JSON.parse(safeGetItem('hv_kahoot_lb')||'[]');lb.push({name:kahootState.currentPlayer,score:kahootState.score,ts:Date.now()});lb.sort((a,b)=>b.score-a.score);safeSetItem('hv_kahoot_lb',JSON.stringify(lb.slice(0,50)));body.innerHTML=`<div style="text-align:center; padding:24px;"><div style="font-size:64px;">🏆</div><h2 style="font-size:32px; font-weight:900; margin:16px 0;">${kahootState.score} điểm</h2><button onclick="endKahoot()" style="background:rgba(255,255,255,.1); color:white; padding:14px 32px; border-radius:14px; font-weight:900; border:none; cursor:pointer;">Đóng</button></div>`;SoundEngine.play('achievement');}
function endKahoot(){kahootState.active=false;if(kahootState.perQTimer)clearInterval(kahootState.perQTimer);closeModalShell('kahootModal');renderKahootLeaderboard();}
function renderKahootLeaderboard(){const el=document.getElementById('kahootLeaderboardHome');if(!el)return;const lb=JSON.parse(safeGetItem('hv_kahoot_lb')||'[]');if(!lb.length){el.innerHTML='<p class="text-xs italic text-ink-400 text-center py-4">Chưa có ai chơi.</p>';return;}el.innerHTML=lb.slice(0,10).map((p,i)=>{const rank=i+1;const medal=rank===1?'🥇':rank===2?'🥈':rank===3?'🥉':rank;return `<div class="flex items-center gap-3 bg-paper-50 p-3 rounded-xl border border-ink-100"><span class="w-8 h-8 rounded-full bg-gradient-to-tr from-red-500 to-emerald-500 text-white flex items-center justify-center text-xs font-black">${medal}</span><span class="flex-1 font-bold text-sm">${escapeHtml(p.name)}</span><span class="font-black text-cyan-800">${p.score}</span></div>`;}).join('');}


const VOICE_SAMPLES={
  motion:'Thí nghiệm khảo sát định luật II Newton: thay đổi lực kéo tác dụng lên xe trong khi giữ khối lượng gần như không đổi, đo gia tốc tương ứng. So sánh lực và gia tốc để kiểm tra mối quan hệ ΣF = ma.',
  ohm:'Thí nghiệm khảo sát định luật Ôm: đo hiệu điện thế U giữa hai đầu điện trở và cường độ dòng điện I chạy qua điện trở ở nhiều mức điện áp. Lập bảng số liệu, vẽ đồ thị U theo I và xác định điện trở R từ tỉ số U/I.',
  energy:'Khảo sát sự chuyển hóa cơ năng khi vật rơi: trong mô hình bỏ qua lực cản không khí, thế năng trọng trường giảm trong khi động năng tăng. Tổng cơ năng của vật được giữ không đổi.'
};
function updateVoiceSample(){const sel=document.getElementById('voiceTextSelect');const box=document.getElementById('voiceSampleText');if(sel&&box)box.textContent=VOICE_SAMPLES[sel.value]||VOICE_SAMPLES.motion;}

/* ========== VOICE STUDIO ========== */
const VoiceStudio={ recorder:null,chunks:[],stream:null,audioCtx:null,analyser:null,animFrame:null,audioBlob:null,audioUrl:null,timerInterval:null,startTime:0,
    async startRecording(){ const btn=document.getElementById('voiceRecordBtn'); const stopBtn=document.getElementById('voiceStopBtn'); const playBtn=document.getElementById('voicePlayBtn'); const dlBtn=document.getElementById('voiceDownloadBtn'); const result=document.getElementById('voiceResult'); try{ this.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}}); this.audioCtx=new (window.AudioContext||window.webkitAudioContext)(); const source=this.audioCtx.createMediaStreamSource(this.stream); this.analyser=this.audioCtx.createAnalyser();this.analyser.fftSize=2048; source.connect(this.analyser); this.recorder=new MediaRecorder(this.stream,{mimeType:this.pickMime()}); this.chunks=[]; this.recorder.ondataavailable=e=>{if(e.data&&e.data.size>0)this.chunks.push(e.data);}; this.recorder.onstop=()=>this.onStop(); this.recorder.start(100); this.startTime=Date.now(); btn.classList.remove('idle');btn.classList.add('recording'); btn.innerHTML='<i class="fa-solid fa-stop"></i>'; if(stopBtn)stopBtn.classList.remove('hidden'); if(playBtn)playBtn.classList.add('hidden'); if(dlBtn)dlBtn.classList.add('hidden'); result.innerHTML='<p class="text-sm font-bold text-rose-600"><i class="fa-solid fa-circle text-xs animate-pulse"></i> Đang ghi âm... <span id="voiceTimer">00:00</span></p>'; this.drawWave();this.startTimer();SoundEngine.play('notify'); setTimeout(()=>{if(this.recorder&&this.recorder.state==='recording')this.stopRecording();},5*60*1000); }catch(e){showToast('Không truy cập được micro: '+e.message,'error');SoundEngine.play('error');} },
    pickMime(){const opts=['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg'];for(const m of opts)if(MediaRecorder.isTypeSupported(m))return m;return'';},
    stopRecording(){if(this.recorder&&this.recorder.state==='recording')this.recorder.stop();if(this.stream){this.stream.getTracks().forEach(t=>t.stop());this.stream=null;}cancelAnimationFrame(this.animFrame);clearInterval(this.timerInterval);if(this.audioCtx){this.audioCtx.close().catch(()=>{});this.audioCtx=null;}},
    onStop(){ const btn=document.getElementById('voiceRecordBtn');const stopBtn=document.getElementById('voiceStopBtn');const playBtn=document.getElementById('voicePlayBtn');const dlBtn=document.getElementById('voiceDownloadBtn');const result=document.getElementById('voiceResult'); const mime=this.recorder.mimeType||'audio/webm'; this.audioBlob=new Blob(this.chunks,{type:mime}); this.audioUrl=hvObjUrl(this.audioBlob); const duration=Math.floor((Date.now()-this.startTime)/1000); const sizeKB=(this.audioBlob.size/1024).toFixed(1); if(btn){btn.classList.remove('recording');btn.classList.add('idle');btn.innerHTML='<i class="fa-solid fa-microphone"></i>';} if(stopBtn)stopBtn.classList.add('hidden'); if(playBtn)playBtn.classList.remove('hidden'); if(dlBtn)dlBtn.classList.remove('hidden'); if(result)result.innerHTML=`<div class="inline-flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5"><i class="fa-solid fa-check-circle text-emerald-600 text-lg"></i><div class="text-left"><p class="text-xs font-bold text-emerald-800">Đã ghi âm xong!</p><p class="text-[10px] text-emerald-600">${duration}s • ${sizeKB} KB • ${mime.split(';')[0]}</p></div></div><audio id="voicePreviewAudio" controls src="${this.audioUrl}" class="mt-3 w-full max-w-md mx-auto" style="height:40px;"></audio>`; SoundEngine.play('achievement'); if(window.confetti)confetti({particleCount:40,spread:60,origin:{y:0.8}}); },
    play(){const audio=document.getElementById('voicePreviewAudio');if(audio){audio.play();SoundEngine.play('click');}},
    download(){ if(!this.audioBlob){showToast('Chưa có bản ghi âm!','error');return;} const url=hvObjUrl(this.audioBlob); const a=document.createElement('a'); a.href=url; const name=(currentUser?.name||'HS').replace(/\s+/g,'_'); const ext=(this.audioBlob.type.includes('mp4'))?'m4a':'webm'; a.download=`ThuyetMinhThiNghiem_${name}_${Date.now()}.${ext}`; document.body.appendChild(a);a.click();a.remove(); setTimeout(()=>URL.revokeObjectURL(url),5000); showToast('Đã tải file ghi âm!','success'); SoundEngine.play('success'); },
    startTimer(){clearInterval(this.timerInterval);this.timerInterval=setInterval(()=>{const sec=Math.floor((Date.now()-this.startTime)/1000);const m=String(Math.floor(sec/60)).padStart(2,'0');const s=String(sec%60).padStart(2,'0');const el=document.getElementById('voiceTimer');if(el)el.innerText=`${m}:${s}`;},250);},
    drawWave(){ const canvas=document.getElementById('voiceWave');if(!canvas||!this.analyser)return; const ctx=canvas.getContext('2d');const dpr=window.devicePixelRatio||1; const w=canvas.width=canvas.clientWidth*dpr;const h=canvas.height=canvas.clientHeight*dpr; const data=new Uint8Array(this.analyser.frequencyBinCount); const draw=()=>{this.animFrame=requestAnimationFrame(draw);this.analyser.getByteTimeDomainData(data);ctx.fillStyle='#0a0e1a';ctx.fillRect(0,0,w,h);ctx.strokeStyle='rgba(8,145,178,.1)';ctx.lineWidth=1;for(let i=1;i<4;i++){ctx.beginPath();ctx.moveTo(0,h*i/4);ctx.lineTo(w,h*i/4);ctx.stroke();}ctx.lineWidth=3*dpr;const grad=ctx.createLinearGradient(0,0,w,0);grad.addColorStop(0,'#0891b2');grad.addColorStop(0.5,'#10b981');grad.addColorStop(1,'#2563eb');ctx.strokeStyle=grad;ctx.beginPath();const sliceW=w/data.length;for(let i=0;i<data.length;i++){const v=data[i]/128.0;const y=(v*h)/2;if(i===0)ctx.moveTo(0,y);else ctx.lineTo(i*sliceW,y);}ctx.stroke();};draw(); }
};
function toggleVoiceRecording(){if(VoiceStudio.recorder&&VoiceStudio.recorder.state==='recording')VoiceStudio.stopRecording();else VoiceStudio.startRecording();}
function playVoiceRecording(){VoiceStudio.play();}
function stopVoicePlayback(){const audio=document.getElementById('voicePreviewAudio');if(audio){audio.pause();audio.currentTime=0;}}
function downloadVoiceRecording(){VoiceStudio.download();}
function startSpeechRecognition(){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){showToast('Browser không hỗ trợ!','error');return;}const rec=new SR();rec.lang='vi-VN';rec.continuous=true;rec.interimResults=true;const out=document.getElementById('speechOutput');out.innerHTML='';let finalText='';rec.onresult=e=>{let interim='';for(let i=e.resultIndex;i<e.results.length;i++){const t=e.results[i][0].transcript;if(e.results[i].isFinal)finalText+=t+' ';else interim+=t;}out.innerHTML=`<span>${escapeHtml(finalText)}</span><span class="text-ink-400">${escapeHtml(interim)}</span>`;};rec.onerror=e=>showToast('Lỗi: '+e.error,'error');rec.start();document.getElementById('speechBtn').innerHTML='<i class="fa-solid fa-stop mr-1"></i> Dừng';document.getElementById('speechBtn').onclick=()=>{rec.stop();document.getElementById('speechBtn').innerHTML='<i class="fa-solid fa-keyboard mr-1"></i> Bắt đầu';document.getElementById('speechBtn').onclick=startSpeechRecognition;};SoundEngine.play('notify');}

/* ========== MINDMAP / FLASHCARD / CREATIVE ========== */
const MINDMAP_DATA={
  'taytien':{name:'Định luật II Newton',code:`mindmap
  root((Định luật II Newton))
    Hợp lực
      Tổng vectơ các lực
      ΣF = ma
    Gia tốc
      Cùng hướng hợp lực
      Tỉ lệ thuận với hợp lực
    Khối lượng
      Đặc trưng mức quán tính
      Đơn vị kg
    Áp dụng
      Chọn hệ quy chiếu
      Biểu diễn lực
      Chiếu phương trình`},
  'vietbac':{name:'Định luật Ôm',code:`mindmap
  root((Định luật Ôm))
    Biểu thức
      U = I.R
      I = U/R
    Đại lượng
      U: hiệu điện thế (V)
      I: cường độ dòng điện (A)
      R: điện trở (Ω)
    Đồ thị
      U theo I là đường thẳng
      Độ dốc bằng R
    Điều kiện
      Nhiệt độ không đổi`},
  'datnuoc':{name:'Bảo toàn cơ năng',code:`mindmap
  root((Bảo toàn cơ năng))
    Cơ năng
      W = Wđ + Wt
      Động năng
      Thế năng
    Điều kiện
      Chỉ có lực thế sinh công
      Bỏ qua ma sát và lực cản
    Chuyển hóa
      Thế năng giảm
      Động năng tăng
    Kết luận
      Tổng cơ năng không đổi`}
};
function renderMindmap(){const sel=document.getElementById('mindmapSelect');if(!sel)return;if(!sel.dataset.ready){sel.innerHTML=Object.keys(MINDMAP_DATA).map(k=>`<option value="${k}">${MINDMAP_DATA[k].name}</option>`).join('');sel.dataset.ready='1';}const el=document.getElementById('mindmapRender');if(!el)return;el.textContent=MINDMAP_DATA[sel.value||'taytien'].code;el.removeAttribute('data-processed');try{if(typeof mermaid!=='undefined')mermaid.run({nodes:[el]});}catch(e){}}
function zoomMindmap(factor){const el=document.getElementById('mindmapRender');if(el){el.style.transform=`scale(${factor>1?1.2:0.8})`;el.style.transformOrigin='top left';}}
function exportMindmapPDF(){showToast('Đang xuất PDF...','info');}
const FLASHCARD_DATA=[
{id:'vly-fc1',cat:'quote',front:'Định luật II Newton',back:'ΣF = ma. Gia tốc cùng hướng với hợp lực, tỉ lệ thuận với hợp lực và tỉ lệ nghịch với khối lượng.'},
{id:'vly-fc2',cat:'quote',front:'Định luật Ôm',back:'I = U/R hoặc U = IR. Với điện trở thuần ở nhiệt độ không đổi, cường độ dòng điện tỉ lệ thuận với hiệu điện thế.'},
{id:'vly-fc3',cat:'context',front:'Động năng',back:'Wđ = ½mv². Đơn vị trong hệ SI là jun (J); động năng phụ thuộc vào khối lượng và bình phương tốc độ.'},
{id:'vly-fc4',cat:'theory',front:'Bảo toàn cơ năng',back:'Khi vật chỉ chịu tác dụng của lực thế và bỏ qua lực cản, tổng động năng và thế năng được bảo toàn.'},
{id:'vly-fc5',cat:'context',front:'Công suất',back:'P = A/t. Công suất đặc trưng cho tốc độ thực hiện công; đơn vị SI là oát (W).'},
{id:'vly-fc6',cat:'theory',front:'Rơi tự do từ trạng thái nghỉ',back:'Bỏ qua lực cản không khí: v = gt và h = ½gt², với g là gia tốc rơi tự do.'}
];
function getFlashcardState(){try{return JSON.parse(safeGetItem('hv_fc_state')||'{}');}catch(e){return {};}}
function saveFlashcardState(s){safeSetItem('hv_fc_state',JSON.stringify(s));}
let flashcardOrder=FLASHCARD_DATA.map(f=>f.id);
function renderFlashcards(){const grid=document.getElementById('flashcardGrid');if(!grid)return;const filter=document.getElementById('flashcardCategory')?.value||'all';const state=getFlashcardState();const sorted=flashcardOrder.map(id=>FLASHCARD_DATA.find(f=>f.id===id)).filter(Boolean).filter(f=>filter==='all'||f.cat===filter);const catColors={quote:'background:#ecfeff;color:#0e7490;',context:'background:#eff6ff;color:#1e40af;',theory:'background:#ecfdf5;color:#047857;'};const catLabels={quote:'Công thức',context:'Đại lượng',theory:'Định luật'};grid.innerHTML=sorted.map(f=>{const st=state[f.id]||'new';const badge=st==='learned'?'<span class="flashcard-status" style="background:#d1fae5;color:#065f46;">✓</span>':'';return `<div class="flashcard" onclick="this.classList.toggle('flipped')"><div class="flashcard-inner"><div class="flashcard-face"><span class="flashcard-cat" style="${catColors[f.cat]}">${catLabels[f.cat]||'Vật lí'}</span><p class="italic text-sm">${escapeHtml(f.front)}</p>${badge}</div><div class="flashcard-face flashcard-back"><p class="text-xs">${escapeHtml(f.back)}</p><div class="flex gap-2 mt-3"><button onclick="event.stopPropagation();markFlashcard('${f.id}','learned')" class="text-[10px] font-bold px-3 py-1.5 rounded-lg" style="background:#d1fae5;color:#065f46;">✓ Đã thuộc</button><button onclick="event.stopPropagation();markFlashcard('${f.id}','review')" class="text-[10px] font-bold px-3 py-1.5 rounded-lg" style="background:#fee2e2;color:#991b1b;">↻ Cần ôn</button></div></div></div></div>`;}).join('');updateFlashcardStats();}
function markFlashcard(id,status){const s=getFlashcardState();s[id]=status;saveFlashcardState(s);if(status==='learned'&&window.confetti)confetti({particleCount:60,spread:70,origin:{y:0.7}});setTimeout(renderFlashcards,300);}
function shuffleFlashcards(){flashcardOrder=flashcardOrder.slice().sort(()=>Math.random()-0.5);renderFlashcards();showToast('Đã xáo trộn!','success');}
function updateFlashcardStats(){const state=getFlashcardState();let learned=0,review=0;Object.values(state).forEach(v=>{if(v==='learned')learned++;else if(v==='review')review++;});const total=FLASHCARD_DATA.length;const set=(id,v)=>{const el=document.getElementById(id);if(el)el.innerText=v;};set('fcTotal',total);set('fcLearned',learned);set('fcReview',review);set('fcProgress',Math.round((learned/total)*100)+'%');}
const CREATIVE_DATA={
opening:[
{title:'Giả thuyết khảo sát định luật Ôm',tag:'GIẢ THUYẾT',text:'Khi giữ nhiệt độ của dây dẫn gần như không đổi, nếu tăng hiệu điện thế đặt vào hai đầu điện trở thì cường độ dòng điện qua điện trở sẽ tăng tỉ lệ thuận. Có thể kiểm tra dự đoán này bằng cách đo U và I ở nhiều mức điện áp rồi đối chiếu tỉ số U/I.'},
{title:'Câu hỏi nghiên cứu về rơi tự do',tag:'CÂU HỎI',text:'Trong điều kiện bỏ qua lực cản không khí, quãng đường vật rơi được phụ thuộc vào thời gian như thế nào? Dữ liệu đo hoặc mô phỏng có phù hợp với biểu thức h = ½gt² hay không?'}
],
closing:[
{title:'Mẫu kết luận thí nghiệm',tag:'KẾT LUẬN',text:'Từ bảng số liệu và đồ thị thu được, có thể nhận thấy các đại lượng biến thiên theo xu hướng dự đoán. Kết quả thực nghiệm phù hợp với mô hình trong giới hạn sai số đo. Sai lệch có thể đến từ độ chia dụng cụ, thao tác đọc số và điều kiện thí nghiệm chưa lí tưởng.'},
{title:'Mẫu đánh giá kết quả',tag:'ĐÁNH GIÁ',text:'Kết quả tính toán có đơn vị SI phù hợp và giá trị nằm trong phạm vi hợp lí. Để tăng độ tin cậy, cần lặp lại phép đo, lấy giá trị trung bình và kiểm tra các nguồn sai số hệ thống.'}
],
theory:[
{title:'Quy trình giải bài tập định lượng',tag:'PHƯƠNG PHÁP',text:'Bước 1: Tóm tắt dữ kiện và đổi về đơn vị SI. Bước 2: Xác định đại lượng cần tìm. Bước 3: Chọn định luật hoặc mô hình phù hợp. Bước 4: Thiết lập và biến đổi công thức. Bước 5: Thay số, kiểm tra đơn vị và đánh giá kết quả.'},
{title:'Quy trình thiết kế thí nghiệm',tag:'THỰC NGHIỆM',text:'Nêu câu hỏi nghiên cứu; xây dựng giả thuyết; xác định biến độc lập, biến phụ thuộc và biến kiểm soát; chọn dụng cụ; lập phương án đo; thu thập số liệu; xử lí dữ liệu; rút ra kết luận và nêu hạn chế.'}
],
quote:[
{title:'Nguyên tắc kiểm chứng',tag:'TƯ DUY KHOA HỌC',text:'Một giả thuyết chỉ trở nên đáng tin khi có thể được kiểm tra bằng quan sát, phép đo hoặc thí nghiệm có thể lặp lại.'},
{title:'Ghi nhớ khi trình bày lời giải',tag:'MẸO HỌC TẬP',text:'Nêu rõ dữ kiện, viết công thức trước khi thay số, thống nhất đơn vị và không bỏ qua bước kết luận.'}
]};
let creativeTab='opening';
function switchCreativeTab(t){creativeTab=t;['opening','closing','theory','quote'].forEach(x=>{const b=document.getElementById('creativeTab-'+x);if(!b)return;b.classList.remove('bg-cyan-700','text-white');b.classList.add('btn-ghost','text-ink-700');});const ab=document.getElementById('creativeTab-'+t);if(ab){ab.classList.add('bg-cyan-700','text-white');ab.classList.remove('btn-ghost','text-ink-700');}renderCreative();}
function renderCreative(){const c=document.getElementById('creativeContent');if(!c)return;const q=(document.getElementById('creativeSearch')?.value||'').toLowerCase();let items=CREATIVE_DATA[creativeTab]||[];if(q)items=items.filter(i=>(i.title||'').toLowerCase().includes(q)||(i.text||'').toLowerCase().includes(q));c.innerHTML=items.length?items.map(i=>`<div class="profile-card p-5 space-y-3"><div class="flex justify-between items-start gap-2"><h3 class="font-black text-base">${escapeHtml(i.title)}</h3>${i.tag?`<span class="badge-pill">${i.tag}</span>`:''}</div><p class="text-sm text-ink-700 leading-relaxed">"${escapeHtml(i.text)}"</p><button onclick="copyCreative(this)" data-text="${escapeHtml(i.text)}" class="btn-primary text-[11px] font-bold px-3 py-1.5 rounded-lg"><i class="fa-solid fa-copy mr-1"></i> Sao chép</button></div>`).join(''):'<p class="text-xs italic text-center col-span-2 py-8 text-ink-400">Không có.</p>';}
function copyCreative(btn){navigator.clipboard.writeText(btn.dataset.text||'');showToast('Đã sao chép!','success');}

