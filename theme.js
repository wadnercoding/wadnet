/* Light, dark or follow the phone. Loaded in <head> so the page never flashes the wrong colors. */
(function(){var Q=window.matchMedia&&matchMedia('(prefers-color-scheme: dark)'),K='wadnet.theme',C={light:'#ffffff',dark:'#141413'};
  window.applyTheme=function(v){var r=document.documentElement;v=v==='light'||v==='dark'?v:'system';
    if(v==='system')r.removeAttribute('data-theme');else r.setAttribute('data-theme',v);
    r.setAttribute('data-mode',v==='system'?(Q&&Q.matches?'dark':'light'):v);
    var m=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<m.length;i++){var light=/light/.test(m[i].getAttribute('media')||'');m[i].setAttribute('content',v==='system'?(light?C.light:C.dark):C[v]);}};
  window.getTheme=function(){try{return localStorage.getItem(K)||'system';}catch(e){return 'system';}};
  window.setTheme=function(v){try{if(v==='system')localStorage.removeItem(K);else localStorage.setItem(K,v);}catch(e){}applyTheme(v);};
  applyTheme(getTheme());
  if(Q&&Q.addEventListener)Q.addEventListener('change',function(){applyTheme(getTheme());});})();
