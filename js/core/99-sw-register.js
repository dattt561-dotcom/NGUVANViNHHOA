/* Physics Hub — Service Worker registration & update hook. */
(function(){
    if(!('serviceWorker' in navigator)||!/^https?:$/.test(location.protocol))return;
    window.addEventListener('load',function(){
        navigator.serviceWorker.register(new URL('sw.js',location.href),{updateViaCache:'none'})
            .then(function(registration){
                if(!registration)return;
                registration.addEventListener('updatefound',function(){
                    const nw=registration.installing;
                    if(!nw)return;
                    nw.addEventListener('statechange',function(){
                        if(nw.state==='installed'&&navigator.serviceWorker.controller){
                            if(typeof window.hvShowUpdateBar==='function')window.hvShowUpdateBar('mới');
                        }
                    });
                });
                registration.update().catch(function(){});
            })
            .catch(function(error){console.warn('Service Worker registration failed:',error);});
    },{once:true});
})();
