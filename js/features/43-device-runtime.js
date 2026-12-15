/* Physics Hub 6.2.5.43 — runtime adaptation for device class, viewport and animation budget */
(function(){
  'use strict';
  const root=document.documentElement;
  const conn=navigator.connection||navigator.mozConnection||navigator.webkitConnection||null;
  const memory=Number(navigator.deviceMemory||0),cores=Number(navigator.hardwareConcurrency||0);
  const reduced=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const lowPower=!!(conn&&conn.saveData)||!!(memory&&memory<=4)||!!(cores&&cores<=4);
  if(lowPower)root.classList.add('hv-low-power');
  if(reduced)root.classList.add('hv-reduced-motion');
  function viewport(){
    const w=Math.max(320,window.innerWidth||document.documentElement.clientWidth||320);
    const h=Math.max(320,window.innerHeight||document.documentElement.clientHeight||320);
    root.style.setProperty('--hv-vh',(h*.01)+'px');
    root.dataset.viewport=w<480?'phone':w<768?'large-phone':w<1024?'tablet':w<1440?'laptop':'desktop';
    root.dataset.orientation=w>h?'landscape':'portrait';
  }
  let raf=0;function scheduleViewport(){if(raf)return;raf=requestAnimationFrame(function(){raf=0;viewport();});}
  viewport();window.addEventListener('resize',scheduleViewport,{passive:true});window.addEventListener('orientationchange',scheduleViewport,{passive:true});
  if(conn&&conn.addEventListener)conn.addEventListener('change',function(){root.classList.toggle('hv-low-power',!!conn.saveData||!!(memory&&memory<=4)||!!(cores&&cores<=4));});
  // Avoid queued animation work while the page is backgrounded; browsers resume naturally on return.
  document.addEventListener('visibilitychange',function(){root.classList.toggle('hv-page-hidden',document.hidden);});
  window.HVDeviceProfile={viewport:()=>({width:window.innerWidth,height:window.innerHeight,class:root.dataset.viewport,orientation:root.dataset.orientation}),lowPower,reducedMotion:reduced};
})();
