/* Local educational storage only. Not an assessment-security or identity boundary. */
(function(root){
'use strict';
const PREFIX='sdo-story1-native-v1:';
function create(storage,story,lessons,surveys){
  if(!story||!Array.isArray(story.lessonOrder)||!story.lessonOrder.length||!surveys?.pre||!surveys?.post)throw new Error('Required Story 1 content or surveys are missing.');
  const sid=story.id, order=[...story.lessonOrder], known=new Set(order);
  const answerKeys=new Set(order.flatMap(id=>(lessons[id]?.questions||[]).map((_,i)=>id+':'+i)));
  const pk=PREFIX+'progress:'+sid, ek=PREFIX+'events:'+sid;
  const key=phase=>PREFIX+'survey:'+sid+':'+phase+':'+surveys[phase].id;
  function read(k){const raw=storage.getItem(k);if(!raw)return null;try{return JSON.parse(raw);}catch{return null;}}
  function write(k,value){storage.setItem(k,JSON.stringify(value));}
  function available(){const k=PREFIX+'probe';try{storage.setItem(k,'1');storage.removeItem(k);return true;}catch{return false;}}
  function validate(phase,fields){
    if(!['pre','post'].includes(phase))throw new Error('Unknown survey phase.');
    if(!fields||typeof fields!=='object'||Array.isArray(fields))throw new Error('Survey answers must be an object.');
    const questions=surveys[phase].sections.flatMap(s=>s.questions||[]), ids=new Set(questions.map(q=>q.id));
    if(Object.keys(fields).some(id=>!ids.has(id)))throw new Error('Unexpected survey field.');
    const result={};
    for(const q of questions){
      let v=Object.prototype.hasOwnProperty.call(fields,q.id)?fields[q.id]:'';
      if(v===''||v===null||v===undefined){if(q.required)throw new Error('Please answer all required questions.');result[q.id]='';continue;}
      if(q.type==='likert'){
        if(!Number.isInteger(v)||v<(q.scale?.min??1)||v>(q.scale?.max??5))throw new Error('Invalid rating for '+q.id);
      }else if(q.type==='select'||q.type==='radio'){
        if(typeof v!=='string'||!q.options.some(o=>o.value===v))throw new Error('Invalid choice for '+q.id);
      }else if(q.type==='textarea'||q.type==='text'||!q.type){
        if(typeof v!=='string'||v.length>(q.maxLength||2000))throw new Error('Comment is too long or invalid.');
        v=v.trim();if(q.required&&!v)throw new Error('Please answer all required questions.');
      }else throw new Error('Unsupported survey question type: '+q.type);
      result[q.id]=v;
    }
    return result;
  }
  function response(phase){
    const r=read(key(phase));if(!r||r.storyId!==sid||r.phase!==phase||r.surveyId!==surveys[phase].id||r.completed!==true||typeof r.completedAt!=='string')return null;
    try{return{schemaVersion:1,storyId:sid,phase,surveyId:r.surveyId,completed:true,completedAt:r.completedAt,fields:validate(phase,r.fields)};}catch{return null;}
  }
  function readProgress(){
    const raw=read(pk);if(!raw||raw.storyId!==sid)return null;
    const completedLessons=[...new Set((Array.isArray(raw.completedLessons)?raw.completedLessons:[]).filter(x=>known.has(x)))];
    const answeredQuestions=[...new Set((Array.isArray(raw.answeredQuestions)?raw.answeredQuestions:[]).filter(x=>answerKeys.has(x)))];
    const discovered=[...new Set((Array.isArray(raw.discovered)?raw.discovered:[]).filter(x=>typeof x==='string'&&x.length<160))].slice(0,300);
    const all=order.every(id=>completedLessons.includes(id))&&[...answerKeys].every(id=>answeredQuestions.includes(id));
    const p=raw.player;let player=null;
    if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y))player={x:Math.max(48,Math.min(p.x,(story.segments?.length||11)*1280-48)),y:Math.max(0,Math.min(720,p.y))};
    return{storyId:sid,completed:all,status:all?'gameplay_complete':'in_progress',completedLessons,answeredQuestions,discovered,lessonScore:Math.min(answeredQuestions.length*10,answerKeys.size*10),player,localSavedAt:Number(raw.localSavedAt)||0};
  }
  function lessonsComplete(){const p=readProgress();return !!p?.completed;}
  function isComplete(){return !!response('pre')&&lessonsComplete()&&!!response('post');}
  function saveProgress(snapshot){
    if(!snapshot||snapshot.storyId!==sid)throw new Error('Unknown story.');
    const old=readProgress()||{};
    const merge=(k)=>[...new Set([...(old[k]||[]),...(Array.isArray(snapshot[k])?snapshot[k]:[])])];
    const value={storyId:sid,completedLessons:merge('completedLessons').filter(x=>known.has(x)),answeredQuestions:merge('answeredQuestions').filter(x=>answerKeys.has(x)),discovered:merge('discovered').filter(x=>typeof x==='string'&&x.length<160).slice(0,300),player:snapshot.player||old.player||null,localSavedAt:Date.now()};
    write(pk,value);const clean=readProgress();write(pk,clean);return clean;
  }
  function saveSurvey(phase,fields){
    const checked=validate(phase,fields);
    if(phase==='post'&&(!response('pre')||!lessonsComplete()))throw new Error('Complete the pre-survey and all Story 1 quizzes before the post-survey.');
    const existing=response(phase);
    if(existing){if(JSON.stringify(existing.fields)!==JSON.stringify(checked))throw new Error('Survey already saved. Reset the local session to start a new walkthrough.');return existing;}
    const r={schemaVersion:1,storyId:sid,phase,surveyId:surveys[phase].id,completed:true,completedAt:new Date().toISOString(),fields:checked};
    write(key(phase),r);return r;
  }
  function getStatus(){return{storyId:sid,profile:{},status:Object.fromEntries(['pre','post'].map(phase=>[phase,{completed:!!response(phase),surveyId:surveys[phase].id,phase}]))};}
  function recordEvent(eventType,extra={}){
    if(typeof eventType!=='string'||eventType.length>100)return;
    const fields={};
    const allowed=['lessonId','questionIndex','pickedIndex','correctIndex','correct','earnedNow','miniGameType','picks','bins','trigger','surveyPhase'];
    for(const k of allowed){if(extra[k]!==undefined){const encoded=JSON.stringify(extra[k]);if(encoded&&encoded.length<6000)fields[k]=JSON.parse(encoded);}}
    const events=read(ek);const list=Array.isArray(events)?events:[];
    list.push({eventType,at:new Date().toISOString(),details:fields});write(ek,list.slice(-1500));
  }
  function exportData(){return{schemaVersion:1,edition:'original-story1-local',notice:'Local demonstration data, not verified human participation. Do not commit this file.',storyId:sid,progress:readProgress(),storyComplete:isComplete(),surveys:{pre:response('pre'),post:response('post')},events:Array.isArray(read(ek))?read(ek):[]};}
  function reset(){const keys=[];for(let i=0;i<storage.length;i++){const k=storage.key(i);if(k&&k.startsWith(PREFIX))keys.push(k);}for(const k of keys)storage.removeItem(k);}
  return Object.freeze({available,validate,readProgress,saveProgress,saveSurvey,response,getStatus,lessonsComplete,isComplete,recordEvent,exportData,reset,prefix:PREFIX});
}
root.SDOStore=Object.freeze({create,prefix:PREFIX});
})(typeof window==='object'?window:globalThis);
