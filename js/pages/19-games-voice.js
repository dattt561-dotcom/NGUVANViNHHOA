/* ========== KAHOOT ========== */
const KAHOOT_QUESTIONS=[
{q:'Đơn vị đo công suất trong hệ SI là?',options:['Jun (J)','Oát (W)','Niutơn (N)','Vôn (V)'],correct:1},
{q:'Một vật có khối lượng 2 kg chuyển động với gia tốc 3 m/s². Hợp lực tác dụng lên vật là?',options:['3 N','5 N','6 N','9 N'],correct:2},
{q:'Theo định luật Ôm, biểu thức đúng cho đoạn mạch chỉ có điện trở là?',options:['U = IR','P = UI','Q = mcΔt','v = s/t'],correct:0},
{q:'Số hiệu nguyên tử của một nguyên tố bằng số hạt nào?',options:['Proton','Neutron','Proton + neutron','Electron hóa trị'],correct:0},
{q:'Dung dịch có pH = 9 thường có môi trường nào?',options:['Acid','Base','Trung tính','Không có ion'],correct:1},
{q:'Trong phản ứng hóa học ở hệ kín, điều gì được bảo toàn?',options:['Số phân tử từng chất','Khối lượng toàn hệ','Màu sắc','Trạng thái tập hợp'],correct:1},
{q:'Bào quan nào thực hiện quang hợp ở tế bào thực vật?',options:['Ti thể','Lục lạp','Ribosome','Lưới nội chất'],correct:1},
{q:'Cặp base bổ sung trong DNA là?',options:['A–G và C–T','A–T và G–C','A–C và G–T','A–U và G–C'],correct:1},
{q:'Đơn vị cấu trúc và chức năng cơ bản của cơ thể sống là?',options:['Mô','Cơ quan','Tế bào','Hệ cơ quan'],correct:2}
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
  ohm:'Thí nghiệm khảo sát định luật Ôm: đo hiệu điện thế U và cường độ dòng điện I qua điện trở ở nhiều mức điện áp. Lập bảng số liệu, vẽ đồ thị U theo I và xác định điện trở từ tỉ số U/I.',
  energy:'Khảo sát sự chuyển hóa cơ năng khi vật rơi: trong mô hình bỏ qua lực cản không khí, thế năng giảm trong khi động năng tăng.',
  acid:'Khảo sát pH của một số dung dịch quen thuộc bằng giấy chỉ thị pH hoặc thiết bị đo phù hợp. Ghi màu/giá trị pH, phân loại môi trường acid, trung tính hoặc base; tuân thủ hướng dẫn an toàn và không nếm hay tiếp xúc trực tiếp với hóa chất.',
  reaction:'Khảo sát ảnh hưởng của nhiệt độ đến tốc độ phản ứng bằng một thí nghiệm được giáo viên hướng dẫn. Giữ các yếu tố khác phù hợp, đo thời gian phản ứng và so sánh kết quả; nêu rõ biến độc lập, biến phụ thuộc và yếu tố kiểm soát.',
  bio:'Quan sát quá trình quang hợp qua thí nghiệm phù hợp dưới sự hướng dẫn của giáo viên. Nêu vai trò của ánh sáng, nước, carbon dioxide và diệp lục; phân tích bằng chứng thu được thay vì chỉ ghi lại hiện tượng.',
  cell:'Quan sát tế bào biểu bì thực vật dưới kính hiển vi. Chuẩn bị tiêu bản theo hướng dẫn, điều chỉnh ánh sáng và độ phóng đại, nhận diện thành tế bào, tế bào chất và nhân nếu quan sát được.'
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
  'taytien':{name:'Vật lí — Định luật II Newton',code:`mindmap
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
  'vietbac':{name:'Vật lí — Định luật Ôm',code:`mindmap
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
  'datnuoc':{name:'Vật lí — Bảo toàn cơ năng',code:`mindmap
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
      Tổng cơ năng không đổi`},
  'hoahoc':{name:'Cấu tạo nguyên tử và bảng tuần hoàn',code:`mindmap
  root((Nguyên tử))
    Hạt nhân
      Proton mang điện dương
      Neutron không mang điện
    Vỏ nguyên tử
      Electron mang điện âm
      Phân bố theo lớp / phân lớp
    Số hiệu nguyên tử
      Z = số proton
      Nguyên tử trung hòa: p = e
    Bảng tuần hoàn
      Chu kì
      Nhóm
      Tính chất tuần hoàn`},
  'sinhhoc':{name:'Tế bào và quang hợp',code:`mindmap
  root((Sinh học tế bào))
    Tế bào
      Màng sinh chất
      Tế bào chất
      Nhân / vùng nhân
    Tế bào thực vật
      Thành tế bào
      Lục lạp
      Không bào
    Quang hợp
      Ánh sáng
      Nước và CO₂
      Tạo chất hữu cơ và O₂
    Vai trò
      Tích lũy năng lượng
      Duy trì chuỗi thức ăn`}
};
function renderMindmap(){const sel=document.getElementById('mindmapSelect');if(!sel)return;if(!sel.dataset.ready){sel.innerHTML=Object.keys(MINDMAP_DATA).map(k=>`<option value="${k}">${MINDMAP_DATA[k].name}</option>`).join('');sel.dataset.ready='1';}const el=document.getElementById('mindmapRender');if(!el)return;el.textContent=MINDMAP_DATA[sel.value||'taytien'].code;el.removeAttribute('data-processed');try{if(typeof mermaid!=='undefined')mermaid.run({nodes:[el]});}catch(e){}}
function zoomMindmap(factor){const el=document.getElementById('mindmapRender');if(el){el.style.transform=`scale(${factor>1?1.2:0.8})`;el.style.transformOrigin='top left';}}
function exportMindmapPDF(){showToast('Đang xuất PDF...','info');}
const FLASHCARD_DATA=[
{id:'vly-fc1',cat:'theory',domain:'Vật lí',front:'Định luật II Newton',back:'Hợp lực tác dụng lên vật bằng khối lượng nhân gia tốc: ΣF = ma.'},
{id:'vly-fc2',cat:'quote',domain:'Vật lí',front:'Định luật Ôm',back:'Với dây dẫn ở nhiệt độ không đổi: U = IR; I = U/R.'},
{id:'vly-fc3',cat:'context',domain:'Vật lí',front:'Động năng',back:'Wđ = ½mv². Đơn vị trong hệ SI là jun (J).'},
{id:'vly-fc4',cat:'theory',domain:'Vật lí',front:'Bảo toàn cơ năng',back:'Khi chỉ có lực thế sinh công và bỏ qua lực cản, tổng động năng và thế năng được bảo toàn.'},
{id:'chem-fc1',cat:'context',domain:'Hóa học',front:'Số hiệu nguyên tử',back:'Kí hiệu Z, bằng số proton trong hạt nhân nguyên tử.'},
{id:'chem-fc2',cat:'theory',domain:'Hóa học',front:'Định luật bảo toàn khối lượng',back:'Trong phản ứng hóa học xảy ra trong hệ kín, tổng khối lượng chất tham gia bằng tổng khối lượng sản phẩm.'},
{id:'chem-fc3',cat:'context',domain:'Hóa học',front:'Thang pH',back:'Ở điều kiện thông thường: pH < 7 là acid; pH = 7 trung tính; pH > 7 là base.'},
{id:'chem-fc4',cat:'quote',domain:'Hóa học',front:'Lượng chất',back:'Số hạt N = n × NA, trong đó NA là hằng số Avogadro.'},
{id:'bio-fc1',cat:'theory',domain:'Sinh học',front:'Tế bào',back:'Tế bào là đơn vị cấu trúc và chức năng cơ bản của cơ thể sống.'},
{id:'bio-fc2',cat:'context',domain:'Sinh học',front:'Quang hợp',back:'Thực vật sử dụng năng lượng ánh sáng để tổng hợp chất hữu cơ từ CO₂ và nước, giải phóng O₂.'},
{id:'bio-fc3',cat:'theory',domain:'Sinh học',front:'DNA',back:'DNA lưu trữ thông tin di truyền; trong DNA, A bắt cặp với T và G bắt cặp với C.'}
];
function getFlashcardState(){try{return JSON.parse(safeGetItem('hv_fc_state')||'{}');}catch(e){return {};}}
function saveFlashcardState(s){safeSetItem('hv_fc_state',JSON.stringify(s));}
let flashcardOrder=FLASHCARD_DATA.map(f=>f.id);
function renderFlashcards(){const grid=document.getElementById('flashcardGrid');if(!grid)return;const filter=document.getElementById('flashcardCategory')?.value||'all';const state=getFlashcardState();const sorted=flashcardOrder.map(id=>FLASHCARD_DATA.find(f=>f.id===id)).filter(Boolean).filter(f=>filter==='all'||f.cat===filter);const catColors={quote:'background:#ecfeff;color:#0e7490;',context:'background:#eff6ff;color:#1e40af;',theory:'background:#ecfdf5;color:#047857;'};const catLabels={quote:'Công thức',context:'Đại lượng',theory:'Định luật'};grid.innerHTML=sorted.map(f=>{const st=state[f.id]||'new';const badge=st==='learned'?'<span class="flashcard-status" style="background:#d1fae5;color:#065f46;">✓</span>':'';return `<div class="flashcard" onclick="this.classList.toggle('flipped')"><div class="flashcard-inner"><div class="flashcard-face"><span class="flashcard-cat" style="${catColors[f.cat]}">${escapeHtml(f.domain||catLabels[f.cat]||'KHTN')}</span><p class="italic text-sm">${escapeHtml(f.front)}</p>${badge}</div><div class="flashcard-face flashcard-back"><p class="text-xs">${escapeHtml(f.back)}</p><div class="flex gap-2 mt-3"><button onclick="event.stopPropagation();markFlashcard('${f.id}','learned')" class="text-[10px] font-bold px-3 py-1.5 rounded-lg" style="background:#d1fae5;color:#065f46;">✓ Đã thuộc</button><button onclick="event.stopPropagation();markFlashcard('${f.id}','review')" class="text-[10px] font-bold px-3 py-1.5 rounded-lg" style="background:#fee2e2;color:#991b1b;">↻ Cần ôn</button></div></div></div></div>`;}).join('');updateFlashcardStats();}
function markFlashcard(id,status){const s=getFlashcardState();s[id]=status;saveFlashcardState(s);if(status==='learned'&&window.confetti)confetti({particleCount:60,spread:70,origin:{y:0.7}});setTimeout(renderFlashcards,300);}
function shuffleFlashcards(){flashcardOrder=flashcardOrder.slice().sort(()=>Math.random()-0.5);renderFlashcards();showToast('Đã xáo trộn!','success');}
function updateFlashcardStats(){const state=getFlashcardState();let learned=0,review=0;Object.values(state).forEach(v=>{if(v==='learned')learned++;else if(v==='review')review++;});const total=FLASHCARD_DATA.length;const set=(id,v)=>{const el=document.getElementById(id);if(el)el.innerText=v;};set('fcTotal',total);set('fcLearned',learned);set('fcReview',review);set('fcProgress',Math.round((learned/total)*100)+'%');}
const CREATIVE_DATA={
opening:[
{title:'Giả thuyết khảo sát định luật Ôm',tag:'GIẢ THUYẾT',text:'Khi giữ nhiệt độ của dây dẫn gần như không đổi, nếu tăng hiệu điện thế đặt vào hai đầu điện trở thì cường độ dòng điện qua điện trở sẽ tăng tỉ lệ thuận. Có thể kiểm tra dự đoán này bằng cách đo U và I ở nhiều mức điện áp rồi đối chiếu tỉ số U/I.'},
{title:'Câu hỏi nghiên cứu về rơi tự do',tag:'VẬT LÍ',text:'Trong điều kiện bỏ qua lực cản không khí, quãng đường vật rơi được phụ thuộc vào thời gian như thế nào? Dữ liệu đo hoặc mô phỏng có phù hợp với biểu thức h = ½gt² hay không?'},
{title:'Giả thuyết về pH dung dịch',tag:'HÓA HỌC',text:'Nếu thay đổi nồng độ dung dịch acid trong cùng điều kiện đo, giá trị pH sẽ thay đổi theo xu hướng nào? Cần dùng dụng cụ đo phù hợp, lặp lại phép đo và kiểm soát lượng mẫu.'},
{title:'Câu hỏi nghiên cứu về quang hợp',tag:'SINH HỌC',text:'Cường độ ánh sáng ảnh hưởng như thế nào đến tốc độ quang hợp trong điều kiện các yếu tố khác được giữ phù hợp? Có thể thu thập bằng chứng từ lượng khí oxygen hoặc chỉ thị sinh học được giáo viên hướng dẫn.'}
],
closing:[
{title:'Mẫu kết luận thí nghiệm',tag:'KẾT LUẬN',text:'Từ bảng số liệu và đồ thị thu được, có thể nhận thấy các đại lượng biến thiên theo xu hướng dự đoán. Kết quả thực nghiệm phù hợp với mô hình trong giới hạn sai số đo. Sai lệch có thể đến từ độ chia dụng cụ, thao tác đọc số và điều kiện thí nghiệm chưa lí tưởng.'},
{title:'Mẫu đánh giá kết quả',tag:'ĐÁNH GIÁ',text:'Kết quả tính toán có đơn vị SI phù hợp hoặc số liệu quan sát được ghi bằng quy ước rõ ràng. Để tăng độ tin cậy, cần lặp lại phép đo, đối chiếu bằng chứng, kiểm tra nguồn sai số và nêu giới hạn của kết luận.'}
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

