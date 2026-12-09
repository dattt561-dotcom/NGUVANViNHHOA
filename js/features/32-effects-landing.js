/* =====================================================================
   v5.3 · KHTN HUB · HIỆU ỨNG · TRANG CHỦ · INTRO · TỐC ĐỘ CLOUD
   ===================================================================== */
const HV_TU=[
['Định luật II Newton','Hợp lực tác dụng lên vật bằng khối lượng nhân gia tốc.','ΣF = ma · Vật lí'],
['Định luật Ôm','Với dây dẫn ở nhiệt độ không đổi, cường độ dòng điện tỉ lệ thuận với hiệu điện thế.','U = IR · Vật lí'],
['Động năng','Năng lượng của vật gắn với chuyển động của vật.','Wđ = ½mv² · Vật lí'],
['Số hiệu nguyên tử','Số hiệu nguyên tử Z bằng số proton trong hạt nhân.','Z = p · Hóa học'],
['Bảo toàn khối lượng','Trong phản ứng hóa học, tổng khối lượng các chất được bảo toàn.','m(chất tham gia) = m(sản phẩm) · Hóa học'],
['Mol','Lượng chất chứa số hạt bằng hằng số Avogadro.','N = n × NA · Hóa học'],
['Quang hợp','Thực vật sử dụng năng lượng ánh sáng để tổng hợp chất hữu cơ từ CO₂ và nước.','6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂ · Sinh học'],
['DNA','DNA lưu trữ và truyền đạt thông tin di truyền ở sinh vật.','Cặp base A–T và G–C · Sinh học'],
['Tế bào','Tế bào là đơn vị cấu trúc và chức năng cơ bản của sự sống.','Màng sinh chất · Tế bào chất · Nhân/vùng nhân · Sinh học']
];
const HV_MARQ=['🤖 AI chấm theo đáp án giáo viên','📝 Giao bài từ file Word &amp; ảnh','🛡️ Phòng thi chống gian lận','☁️ Đồng bộ Cloud thời gian thực','💬 Diễn đàn học sinh','📹 Học online qua Google Meet','📚 Giáo án KHBD','🏆 Đấu trường &amp; Huy chương','👨‍👩‍👧 Cổng phụ huynh','🌙 Chế độ sáng / tối','📲 Cài như ứng dụng','⭐ Đánh giá &amp; báo lỗi','⚖️ Lịch sử điểm minh bạch'];
const HV_QUIZ=[
{q:'Đơn vị đo lực trong hệ SI là gì?',o:['Jun (J)','Niutơn (N)','Oát (W)','Pascal (Pa)'],a:1,e:'Lực được đo bằng niutơn (N). — Vật lí'},
{q:'Một vật có khối lượng 2 kg, gia tốc 3 m/s². Hợp lực tác dụng lên vật là?',o:['1,5 N','5 N','6 N','9 N'],a:2,e:'Theo định luật II Newton: F = ma = 2 × 3 = 6 N. — Vật lí'},
{q:'Theo định luật Ôm, khi điện trở không đổi, nếu hiệu điện thế tăng gấp đôi thì cường độ dòng điện thay đổi thế nào?',o:['Giảm một nửa','Tăng gấp đôi','Không đổi','Tăng gấp bốn'],a:1,e:'I = U/R nên khi R không đổi, I tỉ lệ thuận với U. — Vật lí'},
{q:'Số hiệu nguyên tử Z cho biết số hạt nào trong hạt nhân?',o:['Neutron','Proton','Electron lớp ngoài cùng','Proton và neutron'],a:1,e:'Số hiệu nguyên tử bằng số proton trong hạt nhân. — Hóa học'},
{q:'Dung dịch có pH = 3 thuộc môi trường nào ở điều kiện thông thường?',o:['Acid','Trung tính','Base','Không xác định được'],a:0,e:'Ở điều kiện thông thường, pH nhỏ hơn 7 là môi trường acid. — Hóa học'},
{q:'Trong phản ứng hóa học xảy ra trong hệ kín, đại lượng nào được bảo toàn?',o:['Thể tích mọi chất','Khối lượng toàn hệ','Nhiệt độ','Màu sắc'],a:1,e:'Định luật bảo toàn khối lượng: tổng khối lượng chất tham gia bằng tổng khối lượng sản phẩm. — Hóa học'},
{q:'Bào quan nào là nơi diễn ra phần lớn quá trình quang hợp ở tế bào thực vật?',o:['Ti thể','Lục lạp','Ribosome','Không bào'],a:1,e:'Lục lạp chứa diệp lục và là nơi diễn ra quang hợp. — Sinh học'},
{q:'Đơn vị cấu trúc và chức năng cơ bản của cơ thể sống là gì?',o:['Mô','Cơ quan','Tế bào','Hệ cơ quan'],a:2,e:'Tế bào là đơn vị cấu trúc và chức năng cơ bản của sự sống. — Sinh học'},
{q:'Trong DNA, adenine (A) liên kết bổ sung với base nào?',o:['Guanine (G)','Cytosine (C)','Thymine (T)','Uracil (U)'],a:2,e:'Trong DNA, A bắt cặp bổ sung với T; G bắt cặp với C. — Sinh học'}
];
let hvQi=0,hvQs=0,hvQlock=false,hvSyncN=0;
function hvSyncBar(on){const b=document.getElementById('hvSyncBar');if(!b)return;hvSyncN=Math.max(0,hvSyncN+(on?1:-1));b.classList.toggle('run',hvSyncN>0);}
function hvQuizRender(){
    const box=document.getElementById('hvQuiz');if(!box)return;
    if(hvQi>=HV_QUIZ.length){
        const pct=Math.round(hvQs/HV_QUIZ.length*100);const msg=pct===100?'Xuất sắc! Em là “cao thủ KHTN” rồi 🏆':pct>=60?'Giỏi lắm! Ôn thêm chút nữa là hoàn hảo 💪':'Đừng lo, xem phần Tham khảo rồi thử lại nhé 📚';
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
    const ic=['fa-microscope','fa-bolt','fa-gauge-high','fa-magnet','fa-wave-square','fa-flask','fa-temperature-half','fa-ruler-combined'];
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
