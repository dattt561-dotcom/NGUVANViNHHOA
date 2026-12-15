/* =====================================================================
   v5.3 · Physics Hub · HIỆU ỨNG · TRANG CHỦ · INTRO · TỐC ĐỘ CLOUD
   ===================================================================== */
const HV_TU=[
['Định luật II Newton','Hợp lực tác dụng lên vật bằng khối lượng nhân gia tốc.','ΣF = ma · Cơ học'],
['Định luật Ôm','Ở nhiệt độ gần như không đổi, cường độ dòng điện qua điện trở tỉ lệ thuận với hiệu điện thế.','U = IR · Điện học'],
['Động năng','Động năng của vật khối lượng m chuyển động với tốc độ v.','Wđ = ½mv² · Cơ học'],
['Thế năng trọng trường','Thế năng trọng trường gần mặt đất phụ thuộc khối lượng, gia tốc trọng trường và độ cao.','Wt = mgh · Cơ học'],
['Công suất','Công suất là tốc độ thực hiện công hoặc truyền năng lượng.','P = A/t · Năng lượng'],
['Thấu kính hội tụ','Với vật thật đặt ngoài tiêu cự, thấu kính hội tụ có thể tạo ảnh thật ngược chiều.','1/f = 1/d + 1/d’ · Quang học'],
['Dao động điều hòa','Li độ biến thiên theo hàm sin hoặc cos theo thời gian.','x = A cos(ωt + φ) · Dao động'],
['Sóng cơ','Sóng cơ truyền dao động và năng lượng trong môi trường vật chất, không truyền vật chất theo sóng.','v = λf · Sóng'],
['Định luật bảo toàn cơ năng','Trong hệ chỉ có lực thế tác dụng, tổng động năng và thế năng được bảo toàn.','Wđ + Wt = const · Cơ học']
];
const HV_MARQ=['🤖 AI chấm theo đáp án giáo viên','📝 Giao bài từ file Word &amp; ảnh','🛡️ Phòng thi chống gian lận','☁️ Đồng bộ Cloud thời gian thực','💬 Diễn đàn học sinh','📹 Học online qua Google Meet','📚 Giáo án KHBD','🏆 Đấu trường &amp; Huy chương','👨‍👩‍👧 Cổng phụ huynh','🌙 Chế độ sáng / tối','📲 Cài như ứng dụng','⭐ Đánh giá &amp; báo lỗi','⚖️ Lịch sử điểm minh bạch'];
const HV_QUIZ=[
{q:'Một vật có khối lượng 2 kg chuyển động với gia tốc 3 m/s². Hợp lực tác dụng lên vật là?',o:['1,5 N','5 N','6 N','9 N'],a:2,e:'Theo định luật II Newton: F = ma = 2 × 3 = 6 N. — Cơ học'},
{q:'Điện trở 6 Ω được mắc vào hiệu điện thế 12 V. Cường độ dòng điện là?',o:['0,5 A','2 A','6 A','72 A'],a:1,e:'Theo định luật Ôm: I = U/R = 12/6 = 2 A. — Điện học'},
{q:'Một vật khối lượng 4 kg ở độ cao 5 m. Lấy g = 10 m/s². Thế năng trọng trường là?',o:['20 J','50 J','100 J','200 J'],a:3,e:'Wt = mgh = 4 × 10 × 5 = 200 J. — Cơ học'},
{q:'Đơn vị công suất trong hệ SI là gì?',o:['Jun (J)','Niutơn (N)','Oát (W)','Pascal (Pa)'],a:2,e:'Công suất có đơn vị SI là oát (W). — Năng lượng'},
{q:'Một sóng có bước sóng 2 m và tần số 5 Hz. Tốc độ truyền sóng là?',o:['2,5 m/s','7 m/s','10 m/s','20 m/s'],a:2,e:'v = λf = 2 × 5 = 10 m/s. — Sóng'},
{q:'Trong mạch nối tiếp gồm các điện trở, đại lượng nào có cùng giá trị qua mọi điện trở?',o:['Hiệu điện thế','Cường độ dòng điện','Công suất','Điện trở'],a:1,e:'Mạch nối tiếp có cường độ dòng điện như nhau tại mọi vị trí. — Điện học'},
{q:'Ảnh thật qua thấu kính hội tụ có đặc điểm nào?',o:['Luôn cùng chiều với vật','Không hứng được trên màn','Có thể hứng được trên màn','Luôn lớn hơn vật'],a:2,e:'Ảnh thật có thể hứng được trên màn và thường ngược chiều với vật. — Quang học'},
{q:'Một vật dao động điều hòa có biên độ 4 cm. Li độ cực đại về độ lớn là?',o:['0 cm','2 cm','4 cm','8 cm'],a:2,e:'Li độ cực đại về độ lớn bằng biên độ A = 4 cm. — Dao động'},
{q:'Khi bỏ qua lực cản, vật rơi tự do gần mặt đất có đại lượng nào tăng?',o:['Thế năng','Động năng','Cơ năng','Khối lượng'],a:1,e:'Thế năng chuyển hóa thành động năng; cơ năng được bảo toàn nếu bỏ qua lực cản. — Cơ học'}
];
let hvQi=0,hvQs=0,hvQlock=false,hvSyncN=0;
function hvSyncBar(on){const b=document.getElementById('hvSyncBar');if(!b)return;hvSyncN=Math.max(0,hvSyncN+(on?1:-1));b.classList.toggle('run',hvSyncN>0);}
function hvQuizRender(){
    const box=document.getElementById('hvQuiz');if(!box)return;
    if(hvQi>=HV_QUIZ.length){
        const pct=Math.round(hvQs/HV_QUIZ.length*100);const msg=pct===100?'Xuất sắc! Em là “cao thủ Vật lí” rồi 🏆':pct>=60?'Giỏi lắm! Ôn thêm chút nữa là hoàn hảo 💪':'Đừng lo, xem phần Tham khảo rồi thử lại nhé 📚';
        box.innerHTML='<div class="hv-qbar"><span style="width:100%"></span></div><div class="hv-score"><b>'+hvQs+'/'+HV_QUIZ.length+'</b><p style="font-weight:800;margin-top:6px">'+msg+'</p></div><div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center"><button class="cm-go" onclick="hvQuizReset()">🔄 Chơi lại</button><button class="cm-btn" onclick="showCommunityPage(\'ref\')">📚 Xem tham khảo</button></div>';
        if(pct>=60){try{confetti({particleCount:90,spread:80,origin:{y:.6}});}catch(_){}}
        return;
    }
    const q=HV_QUIZ[hvQi];
    box.innerHTML='<div class="hv-qbar"><span style="width:'+(hvQi/HV_QUIZ.length*100)+'%"></span></div><p class="hv-qn">Câu '+(hvQi+1)+' / '+HV_QUIZ.length+'</p><h3 class="hv-qq">'+q.q+'</h3><div class="hv-qopts">'+q.o.map(function(o,i){return '<button class="hv-qo" onclick="hvQuizPick('+i+')">'+o+'</button>';}).join('')+'</div><p class="hv-qe" id="hvQe"></p>';
}
function hvQuizPick(i){
    if(hvQlock)return;hvQlock=true;const q=HV_QUIZ[hvQi];
    document.querySelectorAll('#hvQuiz .hv-qo').forEach(function(b,j){b.disabled=true;if(j===q.a)b.classList.add('ok');else if(j===i)b.classList.add('bad');});
    if(i===q.a){hvQs++;try{confetti({particleCount:30,spread:50,origin:{y:.7}});}catch(_){}}
    const e=document.getElementById('hvQe');if(e)e.textContent=(i===q.a?'✅ Chính xác! ':'❌ Chưa đúng. ')+q.e;
    setTimeout(function(){hvQi++;hvQlock=false;hvQuizRender();},2000);
}
function hvQuizReset(){hvQi=0;hvQs=0;hvQlock=false;hvQuizRender();}
function hvRenderTu(){
    const g=document.getElementById('hvTuGrid');if(!g)return;
    const pal=[['#0891b2','#2563eb'],['#06b6d4','#0e7490'],['#3b82f6','#164e63'],['#0e7490','#22d3ee'],['#2563eb','#38bdf8'],['#0f766e','#0891b2'],['#1d4ed8','#67e8f9'],['#164e63','#0ea5e9']];
    const ic=['fa-atom','fa-bolt','fa-gauge-high','fa-magnet','fa-wave-square','fa-compass-drafting','fa-temperature-half','fa-ruler-combined'];
    g.innerHTML=HV_TU.map(function(t,i){const c=pal[i%pal.length];return '<div class="hv-flip" onclick="this.classList.toggle(\'flip\')" tabindex="0" onkeydown="if(event.key===\'Enter\')this.classList.toggle(\'flip\')"><div class="hv-flip-in"><div class="hv-face hv-front" style="--c1:'+c[0]+';--c2:'+c[1]+'"><i class="fa-solid '+ic[i%ic.length]+'"></i>'+t[0]+'</div><div class="hv-face hv-back"><b>'+t[0]+'</b>'+t[1]+'<i class="ex">'+t[2]+'</i></div></div></div>';}).join('');
}
function hvRenderMarquee(){const t=document.getElementById('hvTrack');if(!t)return;const html=HV_MARQ.map(function(x){return '<span class="hv-chip">'+x+'</span>';}).join('');t.innerHTML=html+html;}

/* ----- Hiệu ứng toàn cục ----- */
(function(){
    const bar=document.createElement('div');bar.id='hvSyncBar';document.body.appendChild(bar);
    const fine=window.matchMedia&&matchMedia('(hover:hover) and (pointer:fine)').matches;
    let raf=0,last=null;
    document.addEventListener('pointermove',function(e){
        last=e;if(raf)return;
        raf=requestAnimationFrame(function(){
            raf=0;const ev=last;const t=ev.target;if(!t||!t.closest)return;
            const card=t.closest('.glass-card,.cm-card,.feature-card-v2,.cm-acc');
            if(card){const r=card.getBoundingClientRect();card.style.setProperty('--mx',(ev.clientX-r.left)+'px');card.style.setProperty('--my',(ev.clientY-r.top)+'px');}
            if(fine){const tl=t.closest('.feature-card-v2,.hv-trust-card');if(tl){const r=tl.getBoundingClientRect();const px=(ev.clientX-r.left)/r.width-.5,py=(ev.clientY-r.top)/r.height-.5;tl.style.transform='translateY(-8px) scale(1.02) perspective(900px) rotateX('+(-py*8).toFixed(2)+'deg) rotateY('+(px*10).toFixed(2)+'deg)';hvTilted.add(tl);}}
        });
    },{passive:true});
    document.addEventListener('pointerout',function(e){const t=e.target&&e.target.closest?e.target.closest('.feature-card-v2,.hv-trust-card'):null;if(t&&hvTilted.has(t)&&!t.contains(e.relatedTarget)){t.style.transform='';hvTilted.delete(t);}},true);
    document.addEventListener('click',function(e){
        const b=e.target.closest&&e.target.closest('.btn-neon,.btn-ghost,.cm-go,.cm-btn,.cm-tab,.cm-chip,.hv-cm-btn');if(!b)return;
        const cs=getComputedStyle(b);if(cs.position==='static')b.style.position='relative';b.style.overflow='hidden';
        const r=b.getBoundingClientRect();const s=Math.max(r.width,r.height)*2;
        const d=hvPool('hv-ripple');d.style.width=d.style.height=s+'px';d.style.left=(e.clientX-r.left-s/2)+'px';d.style.top=(e.clientY-r.top-s/2)+'px';b.appendChild(d);setTimeout(function(){hvPoolRel(d);},700);
    },true);
    // cuộn hiện dần cho các mục mới
    if('IntersectionObserver' in window){
        const io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){en.target.classList.add('hv-in');io.unobserve(en.target);}});},{threshold:.12,rootMargin:'0px 0px -6% 0px'});
        document.querySelectorAll('.hv-reveal').forEach(function(el,i){el.classList.add('hv-pre');el.style.setProperty('--d',((i%4)*0.08)+'s');io.observe(el);});
    }
    // từ khóa đổi liên tục ở hero
    const W=['khám phá hiện tượng','nộp bài','luyện đề','phân tích đồ thị','giải bài tập','trò chuyện cùng bạn'];let wi=0;
    setInterval(function(){const el=document.getElementById('hvRotWord');if(!el)return;el.classList.add('out');setTimeout(function(){wi=(wi+1)%W.length;el.textContent=W[wi];el.classList.remove('out');},320);},2400);
    hvRenderMarquee();hvRenderTu();hvQuizReset();
    try{cmUpdateStats();const f=document.getElementById('hvCmFaq');if(f)f.textContent=CM_FAQ.length;}catch(_){}
})();

/* ----- Đồng bộ Supabase nền: không khóa giao diện, không gắn nhầm lỗi DB thành Offline ----- */
(function(){
    try{
        if(typeof SupabaseDB==='undefined')return;
        if(!SupabaseDB.client)SupabaseDB.init();
        if(SupabaseDB.client&&SupabaseDB.online&&navigator.onLine!==false){
            try{hvIntroSetProgress(34,'Đang kết nối Supabase…');}catch(_){}
            window.__hvBootStart=performance.now();window.__hvBootDone=false;
            SupabaseDB._bootP=SupabaseDB.syncFromCloud().then(function(ok){
                window.__hvBootMs=Math.round(performance.now()-window.__hvBootStart);window.__hvBootDone=true;
                const msg=SupabaseDB.getSyncMessage();
                try{hvIntroSetProgress(ok?(SupabaseDB.connectionState==='online'?100:88):82,msg);}catch(_){}
                try{cmUpdateStats();}catch(_){}
                try{if(currentUser)SupabaseDB.renderAll();}catch(_){}
                return ok;
            }).catch(function(e){
                window.__hvBootDone=true;SupabaseDB.connectionState=navigator.onLine===false?'offline':'degraded';
                SupabaseDB.lastSyncResult={ok:false,errors:[{table:'Cloud',message:e&&e.message||String(e)}]};
                try{hvIntroSetProgress(82,SupabaseDB.getSyncMessage());}catch(_){}
                console.warn('Cloud boot sync',e);return false;
            });
        }else{
            window.__hvBootDone=true;
            if(navigator.onLine===false){SupabaseDB.connectionState='offline';try{hvIntroSetProgress(100,'Thiết bị mất Internet · Cloud sẽ đồng bộ khi mạng trở lại');}catch(_){}}
            else{try{hvIntroSetProgress(100,'Đang khởi tạo ứng dụng…');}catch(_){}}
        }
    }catch(e){window.__hvBootDone=true;console.warn('boot sync',e);}
})();
