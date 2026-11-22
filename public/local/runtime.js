(()=>{'use strict';
const id='statistics-visualization';
const story=window.OMICS_STORIES?.find(s=>s.id===id);
let store,configurationError='';
try{store=window.SDOStore.create(window.localStorage,story,window.OMICS_LESSONS,window.OMICS_SURVEYS?.[id]);}
catch(err){configurationError='Required local configuration/storage is unavailable: '+err.message;store={available:()=>false,isComplete:()=>false,readProgress:()=>null,response:()=>null,reset:()=>{},exportData:()=>({error:configurationError}),getStatus:()=>{throw new Error(configurationError);}};}
window.SDO_LOCAL=store;
function init(){
  const host=document.createElement('details');host.className='sdo-local-tools';
  host.innerHTML='<summary>Local save</summary><div><p id="sdo-local-status">Saved in this browser only. No cloud account.</p><button type="button" id="sdo-export">Export my results</button><button type="button" id="sdo-reset">Reset local game</button><a href="docs/index.html" target="_blank" rel="noopener noreferrer">User and developer guides</a></div>';
  document.body.appendChild(host);
  function status(){document.getElementById('sdo-local-status').textContent=configurationError||(!store.available()?'Local storage is unavailable. Enable site storage before playing.':store.isComplete()?'Story 1 complete, including both surveys. Saved in this browser.':'Saved in this browser only. No cloud account.');}
  status();window.addEventListener('omics-survey-completed',status);
  document.getElementById('sdo-export').onclick=()=>{
    const blob=new Blob([JSON.stringify(store.exportData(),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download='story1-local-results.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
  };
  document.getElementById('sdo-reset').onclick=()=>{if(window.confirm('Delete only this local Story 1 progress and survey answers? This cannot be undone.')){store.reset();window.location.reload();}};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
