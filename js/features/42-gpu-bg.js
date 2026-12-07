/* =====================================================================
   v5.0 · NỀN ĐỒ HOẠ CHẠY TRÊN GPU (WebGPU → WebGL2 → canvas 2D)
   Thay 4 lớp aurora (DOM) + 2 canvas 2D bằng MỘT canvas vẽ bằng shader trong Web Worker:
   - chạy theo đúng tần số quét màn hình (60 / 90 / 120 / 144Hz), không chiếm luồng chính
   - bộ điều tốc khung hình: tự hạ độ phân giải / số hạt khi máy yếu, tăng lại khi máy khoẻ
   - không có WebGPU/WebGL → tự quay về nền canvas 2D cũ, không mất hiệu ứng nào
   Gỡ lỗi: thêm ?gpu=off | webgl | webgpu vào địa chỉ, ?fps=1 để xem thông số.
   ===================================================================== */
const HV_GPU_WORKER = String.raw`
var KEEP={},cv=null,W=0,H=0,dpr=1,dark=false,run=true,be=null,backend='',P=[],mouse={x:-9999,y:-9999};
var LEVELS=[{s:1,n:64},{s:0.75,n:44},{s:0.5,n:28},{s:0.35,n:20}],lvl=0,t0=0,last=0;
var DOT_L=[[0.86,0.15,0.15,0.38],[0.02,0.59,0.41,0.34],[0.15,0.39,0.92,0.3]];
var DOT_D=[[0.94,0.27,0.27,0.5],[0.06,0.72,0.5,0.5],[0.15,0.39,0.92,0.42]];
var BCOL=[[0.937,0.267,0.267],[0.063,0.725,0.506],[0.231,0.51,0.965],[0.961,0.62,0.043]];
var G={win:[],wt:0,warm:0,fastMin:99,hz:0,bad:0,good:0,cool:0};
function snapHz(x){var c=[60,75,90,100,120,144,165,240],b=60,d=1e9;for(var i=0;i<c.length;i++){var e=Math.abs(c[i]-x);if(e<d){d=e;b=c[i];}}return b;}
function mkP(){var r=Math.random()*1.8+0.5;return {x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-0.5)*0.4,vy:(Math.random()-0.5)*0.4,r:r,k:Math.floor(r*3)%3};}
function setCount(n){while(P.length<n)P.push(mkP());if(P.length>n)P.length=n;}
function blobs(t){
  var b=new Float32Array(16),i,S=[600,700,550,480],T=[22,26,24,30],A=[[110,90],[130,90],[110,70],[70,60]],SC=[0.12,0.12,0.1,0.05];
  var cx=[150,W-150,0.25*W+275,0.55*W+240],cy=[150,0.35*H+350,H-125,0.15*H+240];
  for(i=0;i<4;i++){var w=6.2832*t/T[i]+i*1.7,sc=1+SC[i]*Math.sin(w*1.3+i);
    b[i*4]=cx[i]+A[i][0]*Math.sin(w);b[i*4+1]=cy[i]+A[i][1]*Math.cos(w*0.8+i);b[i*4+2]=0.495*S[i]*sc;b[i*4+3]=0.42;}
  return b;
}
var dotsBuf=new Float32Array(7*96),linesBuf=new Float32Array(3*2*700);
function step(dt){
  var n=P.length,i,j,p,q,dx,dy,d2,nl=0,col=dark?DOT_D:DOT_L,ld=dark?0.15:0.1;
  for(i=0;i<n;i++){p=P[i];p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.x<0||p.x>W)p.vx*=-1;if(p.y<0||p.y>H)p.vy*=-1;
    dx=mouse.x-p.x;dy=mouse.y-p.y;if(dx*dx+dy*dy<22500){p.x-=dx*0.003*dt;p.y-=dy*0.003*dt;}
    var c=col[p.k],o=i*7;dotsBuf[o]=p.x;dotsBuf[o+1]=p.y;dotsBuf[o+2]=p.r;dotsBuf[o+3]=c[0];dotsBuf[o+4]=c[1];dotsBuf[o+5]=c[2];dotsBuf[o+6]=c[3];}
  for(i=0;i<n;i++){p=P[i];for(j=i+1;j<n;j++){q=P[j];dx=p.x-q.x;dy=p.y-q.y;d2=dx*dx+dy*dy;if(d2>=14400||nl>=690)continue;
    var a=ld*(1-Math.sqrt(d2)/120),o2=nl*6;linesBuf[o2]=p.x;linesBuf[o2+1]=p.y;linesBuf[o2+2]=a;linesBuf[o2+3]=q.x;linesBuf[o2+4]=q.y;linesBuf[o2+5]=a;nl++;}}
  return nl;
}
function mkGL(canvas){
  var gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
  if(!gl)return null;
  function sh(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o;}
  function pg(v,f){var p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));return p;}
  var H3='#version 300 es\n';
  var aur=pg(H3+'void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.0-1.0,0.0,1.0);}',
    H3+'precision highp float;uniform vec2 uRes;uniform float uK;uniform vec4 uB[4];uniform vec3 uC[4];out vec4 o;void main(){vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uK;vec4 acc=vec4(0.0);for(int i=0;i<4;i++){float a=clamp(1.0-distance(p,uB[i].xy)/uB[i].z,0.0,1.0)*uB[i].w;acc.rgb=uC[i]*a+acc.rgb*(1.0-a);acc.a=a+acc.a*(1.0-a);}o=acc;}');
  var dot=pg(H3+'in vec2 aPos;in float aR;in vec4 aCol;uniform vec2 uView;uniform float uK;out vec4 vC;void main(){gl_Position=vec4(aPos.x/uView.x*2.0-1.0,1.0-aPos.y/uView.y*2.0,0.0,1.0);gl_PointSize=aR*uK*2.0+2.0;vC=aCol;}',
    H3+'precision mediump float;in vec4 vC;out vec4 o;void main(){float d=length(gl_PointCoord-0.5)*2.0;float a=smoothstep(1.0,0.55,d)*vC.a;o=vec4(vC.rgb*a,a);}');
  var lin=pg(H3+'in vec2 aPos;in float aA;uniform vec2 uView;out float vA;void main(){gl_Position=vec4(aPos.x/uView.x*2.0-1.0,1.0-aPos.y/uView.y*2.0,0.0,1.0);vA=aA;}',
    H3+'precision mediump float;in float vA;uniform vec3 uLC;out vec4 o;void main(){o=vec4(uLC*vA,vA);}');
  var vaoD=gl.createVertexArray(),vaoL=gl.createVertexArray(),bufD=gl.createBuffer(),bufL=gl.createBuffer();
  gl.bindVertexArray(vaoD);gl.bindBuffer(gl.ARRAY_BUFFER,bufD);
  var lp=gl.getAttribLocation(dot,'aPos'),lr=gl.getAttribLocation(dot,'aR'),lc=gl.getAttribLocation(dot,'aCol');
  gl.enableVertexAttribArray(lp);gl.vertexAttribPointer(lp,2,gl.FLOAT,false,28,0);gl.enableVertexAttribArray(lr);gl.vertexAttribPointer(lr,1,gl.FLOAT,false,28,8);gl.enableVertexAttribArray(lc);gl.vertexAttribPointer(lc,4,gl.FLOAT,false,28,12);
  gl.bindVertexArray(vaoL);gl.bindBuffer(gl.ARRAY_BUFFER,bufL);
  var la=gl.getAttribLocation(lin,'aPos'),lb=gl.getAttribLocation(lin,'aA');
  gl.enableVertexAttribArray(la);gl.vertexAttribPointer(la,2,gl.FLOAT,false,12,0);gl.enableVertexAttribArray(lb);gl.vertexAttribPointer(lb,1,gl.FLOAT,false,12,8);
  gl.bindVertexArray(null);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  var U=function(p,n){return gl.getUniformLocation(p,n);};
  var uA={res:U(aur,'uRes'),k:U(aur,'uK'),b:U(aur,'uB'),c:U(aur,'uC')},uD={v:U(dot,'uView'),k:U(dot,'uK')},uL={v:U(lin,'uView'),c:U(lin,'uLC')};
  var colArr=new Float32Array(12);for(var i=0;i<4;i++){colArr[i*3]=BCOL[i][0];colArr[i*3+1]=BCOL[i][1];colArr[i*3+2]=BCOL[i][2];}
  canvas.addEventListener&&canvas.addEventListener('webglcontextlost',function(e){e.preventDefault();postMessage({t:'err',why:'context lost'});});
  return {name:'webgl2',
    resize:function(w,h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);},
    draw:function(t,k,nd,nl,bl){
      gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(aur);gl.uniform2f(uA.res,canvas.width,canvas.height);gl.uniform1f(uA.k,k);gl.uniform4fv(uA.b,bl);gl.uniform3fv(uA.c,colArr);gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);
      if(nl){gl.useProgram(lin);gl.uniform2f(uL.v,W,H);gl.uniform3f(uL.c,dark?0.94:0.86,dark?0.27:0.15,dark?0.27:0.15);gl.bindVertexArray(vaoL);gl.bindBuffer(gl.ARRAY_BUFFER,bufL);gl.bufferData(gl.ARRAY_BUFFER,linesBuf.subarray(0,nl*6),gl.DYNAMIC_DRAW);gl.drawArrays(gl.LINES,0,nl*2);}
      gl.useProgram(dot);gl.uniform2f(uD.v,W,H);gl.uniform1f(uD.k,k);gl.bindVertexArray(vaoD);gl.bindBuffer(gl.ARRAY_BUFFER,bufD);gl.bufferData(gl.ARRAY_BUFFER,dotsBuf.subarray(0,nd*7),gl.DYNAMIC_DRAW);gl.drawArrays(gl.POINTS,0,nd);
    }};
}
async function mkGPU(canvas){
  if(!self.navigator||!navigator.gpu)return null;
  var ad=await navigator.gpu.requestAdapter({powerPreference:'low-power'});if(!ad)return null;KEEP.gpu=navigator.gpu;KEEP.ad=ad;
  var dev=await ad.requestDevice();KEEP.dev=dev;dev.pushErrorScope('validation');
  dev.addEventListener('uncapturederror',function(e){postMessage({t:'log',m:'webgpu: '+(e.error&&e.error.message)});});
  var ctx=canvas.getContext('webgpu');if(!ctx)return null;
  var fmt=navigator.gpu.getPreferredCanvasFormat();ctx.configure({device:dev,format:fmt,alphaMode:'premultiplied'});
  var common='struct U{res:vec4f,lc:vec4f,b:array<vec4f,4>,c:array<vec4f,4>};@group(0)@binding(0)var<uniform>u:U;';
  var wgsl=common+
   'struct VO{@builtin(position)pos:vec4f,@location(0)a:f32,@location(1)col:vec4f,@location(2)uv:vec2f};'+
   '@vertex fn vsA(@builtin(vertex_index)i:u32)->VO{var o:VO;let p=vec2f(f32((i<<1u)&2u),f32(i&2u));o.pos=vec4f(p*2.0-1.0,0.0,1.0);o.a=0.0;o.col=vec4f(0.0);o.uv=vec2f(0.0);return o;}'+
   '@fragment fn fsA(i:VO)->@location(0)vec4f{let p=i.pos.xy/u.res.z;var acc=vec4f(0.0);for(var k=0;k<4;k=k+1){let a=clamp(1.0-distance(p,u.b[k].xy)/u.b[k].z,0.0,1.0)*u.b[k].w;acc=vec4f(u.c[k].rgb*a+acc.rgb*(1.0-a),a+acc.a*(1.0-a));}return acc;}'+
   '@vertex fn vsL(@location(0)p:vec2f,@location(1)a:f32)->VO{var o:VO;let v=u.res.xy/u.res.z;o.pos=vec4f(p.x/v.x*2.0-1.0,1.0-p.y/v.y*2.0,0.0,1.0);o.a=a;o.col=vec4f(0.0);o.uv=vec2f(0.0);return o;}'+
   '@fragment fn fsL(i:VO)->@location(0)vec4f{return vec4f(u.lc.rgb*i.a,i.a);}'+
   '@vertex fn vsD(@builtin(vertex_index)vi:u32,@location(0)p:vec2f,@location(1)r:f32,@location(2)c:vec4f)->VO{var o:VO;var q=array<vec2f,6>(vec2f(-1.0,-1.0),vec2f(1.0,-1.0),vec2f(-1.0,1.0),vec2f(-1.0,1.0),vec2f(1.0,-1.0),vec2f(1.0,1.0));let k=u.res.z;let v=u.res.xy/k;let ctr=vec2f(p.x/v.x*2.0-1.0,1.0-p.y/v.y*2.0);let off=q[vi]*(r*k+1.0)*2.0/u.res.xy;o.pos=vec4f(ctr+off,0.0,1.0);o.a=0.0;o.col=c;o.uv=q[vi];return o;}'+
   '@fragment fn fsD(i:VO)->@location(0)vec4f{let d=length(i.uv);let a=smoothstep(1.0,0.5,d)*i.col.a;return vec4f(i.col.rgb*a,a);}';
  var mod=dev.createShaderModule({code:wgsl});
  var blend={color:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'},alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'}};
  var tgt=[{format:fmt,blend:blend}];
  var pA=dev.createRenderPipeline({layout:'auto',vertex:{module:mod,entryPoint:'vsA'},fragment:{module:mod,entryPoint:'fsA',targets:tgt},primitive:{topology:'triangle-list'}});
  var pL=dev.createRenderPipeline({layout:'auto',vertex:{module:mod,entryPoint:'vsL',buffers:[{arrayStride:12,attributes:[{shaderLocation:0,offset:0,format:'float32x2'},{shaderLocation:1,offset:8,format:'float32'}]}]},fragment:{module:mod,entryPoint:'fsL',targets:tgt},primitive:{topology:'line-list'}});
  var pD=dev.createRenderPipeline({layout:'auto',vertex:{module:mod,entryPoint:'vsD',buffers:[{arrayStride:28,stepMode:'instance',attributes:[{shaderLocation:0,offset:0,format:'float32x2'},{shaderLocation:1,offset:8,format:'float32'},{shaderLocation:2,offset:12,format:'float32x4'}]}]},fragment:{module:mod,entryPoint:'fsD',targets:tgt},primitive:{topology:'triangle-list'}});
  var ub=dev.createBuffer({size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
  var bgA=dev.createBindGroup({layout:pA.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:ub}}]});
  var bgL=dev.createBindGroup({layout:pL.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:ub}}]});
  var bgD=dev.createBindGroup({layout:pD.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:ub}}]});
  var vbL=dev.createBuffer({size:linesBuf.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});
  var vbD=dev.createBuffer({size:dotsBuf.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});
  var uni=new Float32Array(64);
  var verr=await dev.popErrorScope();if(verr)throw new Error('WebGPU validation: '+verr.message);
  dev.lost.then(function(info){var m=String(info&&info.message||'');if(/Instance reference no longer exists/i.test(m))return;postMessage({t:'err',gpu:1,why:'device lost: '+(info&&info.reason)+' '+m});});
  return {name:'webgpu',
    resize:function(w,h){canvas.width=w;canvas.height=h;},
    draw:function(t,k,nd,nl,bl){
      uni[0]=canvas.width;uni[1]=canvas.height;uni[2]=k;uni[3]=0;uni[4]=dark?0.94:0.86;uni[5]=dark?0.27:0.15;uni[6]=dark?0.27:0.15;uni[7]=1;
      for(var i=0;i<16;i++)uni[8+i]=bl[i];
      for(var j=0;j<4;j++){uni[24+j*4]=BCOL[j][0];uni[24+j*4+1]=BCOL[j][1];uni[24+j*4+2]=BCOL[j][2];uni[24+j*4+3]=1;}
      dev.queue.writeBuffer(ub,0,uni);
      if(nl)dev.queue.writeBuffer(vbL,0,linesBuf,0,nl*6);
      dev.queue.writeBuffer(vbD,0,dotsBuf,0,nd*7);
      var enc=dev.createCommandEncoder();
      var pass=enc.beginRenderPass({colorAttachments:[{view:ctx.getCurrentTexture().createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:'clear',storeOp:'store'}]});
      pass.setPipeline(pA);pass.setBindGroup(0,bgA);pass.draw(3);
      if(nl){pass.setPipeline(pL);pass.setBindGroup(0,bgL);pass.setVertexBuffer(0,vbL);pass.draw(nl*2);}
      pass.setPipeline(pD);pass.setBindGroup(0,bgD);pass.setVertexBuffer(0,vbD);pass.draw(6,nd);
      pass.end();dev.queue.submit([enc.finish()]);
    }};
}
function apply(){var L=LEVELS[lvl];setCount(L.n);be.resize(Math.max(2,Math.round(W*dpr*L.s)),Math.max(2,Math.round(H*dpr*L.s)));}
/* bộ điều tốc: cửa sổ đo theo THỜI GIAN (tối đa 30 khung hoặc 600ms) để máy rất yếu cũng thích nghi trong ~1 giây */
function gov(dtms){
  G.win.push(dtms);G.wt+=dtms;if(G.win.length<30&&G.wt<600)return;
  var a=G.win.slice().sort(function(x,y){return x-y;}),sum=0,i,len=a.length;for(i=0;i<len;i++)sum+=a[i];var avg=sum/len,fast=a[Math.min(3,len-1)];G.win=[];G.wt=0;
  var st=function(){postMessage({t:'stat',fps:Math.round(1000/avg),hz:G.hz,lvl:lvl,n:P.length,backend:backend});};
  if(avg>50&&lvl<LEVELS.length-1){lvl++;G.bad=0;G.good=0;G.cool=4;apply();st();return;}
  if(!G.hz&&len>=20){G.warm++;if(fast<G.fastMin)G.fastMin=fast;if(G.warm>=2)G.hz=snapHz(1000/G.fastMin);}
  var target=1000/(G.hz||60);G.cool--;  /* chưa biết tần số quét → coi như 60Hz để máy chậm vẫn bị phát hiện */
  if(avg>target*1.4){G.bad++;G.good=0;}else if(avg<target*1.12){G.good++;G.bad=0;}else{G.bad=0;G.good=0;}
  if(G.bad>=2&&lvl<LEVELS.length-1&&G.cool<=0){lvl++;G.bad=0;G.cool=4;apply();}
  else if(G.good>=6&&lvl>0&&G.cool<=0){lvl--;G.good=0;G.cool=8;apply();}
  st();
}
var gen=0;
function start(){
  gen++;var my=gen;last=0;G.win=[];G.wt=0;
  function loop(now){
    if(!run||my!==gen)return;requestAnimationFrame(loop);
    var dtms=last?now-last:16.67;last=now;if(dtms>250)dtms=16.67;
    gov(dtms);var dt=Math.min(3,dtms/16.667),k=dpr*LEVELS[lvl].s;
    var nl=step(dt);be.draw(now/1000,k,P.length,nl,blobs((now-t0)/1000));
  }
  requestAnimationFrame(loop);
}
onmessage=async function(e){
  var d=e.data;
  if(d.t==='init'){
    try{
      cv=d.canvas;W=d.w;H=d.h;dpr=d.dpr;dark=d.dark;lvl=d.level||0;
      if(typeof requestAnimationFrame!=='function'){postMessage({t:'err',why:'no rAF'});return;}
      if(d.mode!=='webgl'){try{be=await mkGPU(cv);}catch(err){be=null;postMessage({t:'log',m:String(err)});}}
      if(!be&&d.mode!=='webgpu'){try{be=mkGL(cv);}catch(err){be=null;postMessage({t:'log',m:String(err)});}}
      if(!be){postMessage({t:'err',gpu:KEEP.dev?1:0,why:'no gpu backend'});return;}
      backend=be.name;apply();t0=performance.now();postMessage({t:'ready',backend:backend,hz:0});start();
    }catch(err){postMessage({t:'err',gpu:KEEP.dev?1:0,why:String(err&&err.message||err)});}
  }
  else if(d.t==='size'){W=d.w;H=d.h;dpr=d.dpr||dpr;if(be)apply();}
  else if(d.t==='mouse'){mouse.x=d.x;mouse.y=d.y;}
  else if(d.t==='theme'){dark=d.dark;}
  else if(d.t==='vis'){if(d.hidden){run=false;}else if(!run){run=true;if(be)start();}}
};`;

let hvGpuWorker = null;
window.__hvGpu = { backend: 'none' };
function hvStartGpuBg(canvas, mode, fallback, retried) {
    let ready = false, fell = false;
    const fine = window.matchMedia && matchMedia('(pointer:fine)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, fine ? 2 : 1.5);
    const url = URL.createObjectURL(new Blob([HV_GPU_WORKER], { type: 'text/javascript' }));
    const w = new Worker(url); hvGpuWorker = w;
    const back = function (d) {
        if (fell) return; fell = true;
        try { w.terminate(); } catch (_) {}
        hvGpuWorker = null; document.documentElement.classList.remove('hv-gpu-bg'); window.__hvGpu = { backend: 'none' };
        const nc = document.createElement('canvas'); nc.id = 'bgCanvas'; nc.className = canvas.className; nc.setAttribute('style', canvas.getAttribute('style') || '');
        canvas.replaceWith(nc);
        if (!retried && mode === 'auto' && d && d.gpu) { hvStartGpuBg(nc, 'webgl', fallback, true); return; }  /* WebGPU lỗi → thử WebGL2 trên canvas mới, rồi mới về canvas 2D */
        fallback();
    };
    w.onmessage = function (e) {
        const d = e.data;
        if (d.t === 'ready') { ready = true; URL.revokeObjectURL(url); document.documentElement.classList.add('hv-gpu-bg'); window.__hvGpu = { backend: d.backend, hz: 0, lvl: 0, n: 0, fps: 0 }; }
        else if (d.t === 'stat') { window.__hvGpu = { backend: d.backend, hz: d.hz, lvl: d.lvl, n: d.n, fps: d.fps }; window.__hvFps = d.fps; window.__hvCanvasN = function () { return d.n; }; }
        else if (d.t === 'log') { console.warn('GPU nền (log):', d.m); }
        else if (d.t === 'err') { console.warn('GPU nền:', d.why); back(d); }
    };
    w.onerror = back;
    let off;
    try { off = canvas.transferControlToOffscreen(); } catch (e) { return fallback(); }
    w.postMessage({ t: 'init', canvas: off, w: window.innerWidth, h: window.innerHeight, dpr: dpr, dark: document.documentElement.getAttribute('data-theme') === 'dark', mode: mode, level: (typeof hvPerfTier === 'function' && hvPerfTier() === 1) ? 1 : 0 }, [off]);
    setTimeout(function () { if (!ready) back(); }, 8000);
    let raf = 0, mx = -9999, my = -9999;
    window.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; mx = e.clientX; my = e.clientY; if (raf) return; raf = requestAnimationFrame(function () { raf = 0; w.postMessage({ t: 'mouse', x: mx, y: my }); }); }, { passive: true });
    let rt; const rs = function () { clearTimeout(rt); rt = setTimeout(function () { w.postMessage({ t: 'size', w: window.innerWidth, h: window.innerHeight, dpr: dpr }); }, 120); };
    window.addEventListener('resize', rs, { passive: true }); window.addEventListener('orientationchange', rs);
    document.addEventListener('visibilitychange', function () { w.postMessage({ t: 'vis', hidden: document.hidden || document.body.classList.contains('hv-focus') }); });
    /* đang làm bài ở chế độ tập trung → nền bị che kín, tạm dừng để tiết kiệm pin và giữ gõ phím mượt */
    try { hvUi.watch('focus', function (v) { w.postMessage({ t: 'vis', hidden: !!v || document.hidden }); }); } catch (_) {}
    const _t = hvApplyThemeColor; hvApplyThemeColor = function () { const r = _t.apply(this, arguments); try { w.postMessage({ t: 'theme', dark: document.documentElement.getAttribute('data-theme') === 'dark' }); } catch (_) {} return r; };
}
(function () {
    const prev = initBgCanvas;
    initBgCanvas = function () {
        const q = new URLSearchParams(location.search).get('gpu') || 'auto';
        const canvas = document.getElementById('bgCanvas');
        if (q === 'off' || !canvas || !window.OffscreenCanvas || !canvas.transferControlToOffscreen || !window.Worker) return prev();
        setTimeout(function () { hvIdle(function () { try { hvStartGpuBg(canvas, q, prev); } catch (e) { console.warn('GPU nền', e); prev(); } }, 1200); }, 300);
    };
    if (new URLSearchParams(location.search).get('fps') === '1') {
        const o = document.createElement('div'); o.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:100100;background:rgba(0,0,0,.72);color:#9ef;font:11px monospace;padding:4px 8px;border-radius:6px;pointer-events:none';
        document.body.appendChild(o); setInterval(function () { const g = window.__hvGpu; o.textContent = 'nền GPU: ' + g.backend + (g.hz ? ' · ' + g.hz + 'Hz · ' + g.fps + 'fps · mức ' + g.lvl + ' · ' + g.n + ' hạt' : ''); }, 1000);
    }
})();
