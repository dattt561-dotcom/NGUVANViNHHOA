/* Physics Hub — silent Service Worker registration.
   User-facing update messages are handled only by hvCheckUpdate(), which compares HTML versions. */
(function(){
    if(!('serviceWorker' in navigator)||!/^https?:$/.test(location.protocol))return;
    window.addEventListener('load',function(){
        navigator.serviceWorker.register(new URL('sw.js',location.href),{updateViaCache:'none'})
            .then(function(registration){
                if(!registration)return;
                // Check for a new worker silently. Do not show a second, versionless toast.
                registration.update().catch(function(){});
            })
            .catch(function(error){console.warn('Service Worker registration failed:',error);});
    },{once:true});
})();
