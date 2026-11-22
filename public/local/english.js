/* Canonical English presentation adapter. No remote translation services or fonts. */
(()=>{'use strict';
window.OMICS_I18N=Object.freeze({
  language:'en',direction:'ltr',isRTL:()=>false,
  text:value=>String(value??''),html:value=>String(value??''),
  setText:(el,value)=>{if(el)el.textContent=String(value??'');},
  sourceText:el=>el?.textContent||'',
  canvasText:(ctx,method,value,...args)=>ctx[method](String(value??''),...args),
  init:()=>{},translate:val=>String(val??''),translatePage:()=>{},translateTree:()=>{}
});
})();
