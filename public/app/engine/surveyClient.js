/* OMICS_I18N_DISPLAY_V1 */
(()=>{
'use strict';

const SURVEY_LOCAL_PREFIX = 'sdo-story1-native-v1:survey:';
const SURVEY_PROFILE_KEY = 'sdo-story1-native-v1:unused-profile';
/* STORY1_SURVEY_NO_TYPED_IDENTITY_V2 */
const statusCache = new Map();
let activeSurvey = null;

function definitions(){ return window.OMICS_SURVEYS || {}; }
function surveyConfig(storyId){ return definitions()[storyId] || null; }
function phaseConfig(storyId, phase){ return surveyConfig(storyId)?.[phase] || null; }
function storyLabel(storyId){
  return surveyConfig(storyId)?.storyTitle || (storyId ? String(storyId).replace(/[-_]+/g, ' ') : 'this story');
}
function authToken(){return '';}
function authEmail(){return '';}
function sessionInfo(){return {};}
function hasAuth(){return false;}
function ownerKey(){return 'local';}
function localKey(storyId, phase, surveyId){ return `${SURVEY_LOCAL_PREFIX}${ownerKey()}:${storyId}:${phase}:${surveyId}`; }
function cacheKey(storyId){ return `${ownerKey()}:${storyId}`; }
function safeStorageGet(key, fallback=''){
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}
function safeStorageSet(key, value){
  try { localStorage.setItem(key, value); } catch {}
}
function parseJson(raw, fallback=null){
  try { return JSON.parse(raw || 'null') ?? fallback; } catch { return fallback; }
}
function localProfile(){return {};}
function saveLocalProfile(){}
function escapeHtml(value){
  return String(value ?? '').replace(/[&<>'"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[ch]));
}
function slug(value){ return String(value || '').replace(/[^a-z0-9_-]+/gi, '_'); }
function cssEscape(value){
  if(window.CSS && typeof window.CSS.escape === 'function') return window.CSS.escape(String(value));
  return String(value || '').replace(/[^a-zA-Z0-9_-]/g, '\\$&');
}
function currentDevice(){return {};}
/* STORY1_SURVEY_SESSION_FIX_V3 */
function apiError(message, status=0, data=null){
  const err = new Error(message || 'Request failed');
  err.status = Number(status || 0);
  err.data = data || null;
  return err;
}
function isAuthError(err){
  const text = String(err?.message || '').toLowerCase();
  return Number(err?.status || 0) === 401 || text.includes('invalid session') || text.includes('missing token') || text.includes('session expired');
}
function sessionMessage(){return 'This edition saves only in your browser. Enable site storage, then reload the game.';}
function handleInvalidSession(){window.location.reload();}
function renderSessionProblem(message=sessionMessage()){
  const overlay = ensureOverlay();
  overlay.querySelector('.surveyCard').innerHTML = window.OMICS_I18N.html(`
    <div class="surveyComplete surveyErrorCard">
      <div class="surveyCompleteIcon" aria-hidden="true">!</div>
      <h2 id="surveyTitle">Local save needs attention</h2>
      <p>${escapeHtml(message)}</p>
      <div class="surveyErrorActions">
        <button type="button" class="btn primary surveyReloginBtn">Reload local game</button>
      </div>
    </div>`);
  const btn = overlay.querySelector('.surveyReloginBtn');
  btn?.addEventListener('click', ()=>{
    closeOverlay();
    handleInvalidSession(message);
  });
  openOverlay();
  btn?.focus?.();
}
function participantMetadata(){return {identitySource:'local-browser-only'};}
function normalizeStatus(status, storyId, cfg){
  const pre = cfg?.pre || {};
  const post = cfg?.post || {};
  return {
    storyId,
    profile: status?.profile || localProfile(),
    status: {
      pre: status?.status?.pre || {completed: isLocalComplete(storyId, 'pre', pre.id), surveyId: pre.id, phase:'pre'},
      post: status?.status?.post || {completed: isLocalComplete(storyId, 'post', post.id), surveyId: post.id, phase:'post'}
    }
  };
}
function isLocalComplete(storyId,phase,surveyId){return storyId==='statistics-visualization'&&window.SDO_LOCAL.response(phase)?.surveyId===surveyId;}
function markLocalComplete(storyId,phase,surveyId,fields={}){return window.SDO_LOCAL.saveSurvey(phase,fields);}
async function getStatus(storyId){if(storyId!=='statistics-visualization'||!surveyConfig(storyId)?.pre||!surveyConfig(storyId)?.post)throw new Error('Required surveys are missing.');return window.SDO_LOCAL.getStatus();}
function statusCompleted(status, phase){ return !!status?.status?.[phase]?.completed; }

function prefillValue(question, status){
  const profile = {...localProfile(), ...(status?.profile || {})};
  if(question.prefill === 'authEmail') return profile.email || authEmail() || '';
  if(question.prefill === 'profileFirstName') return profile.firstName || '';
  if(question.prefill === 'profileLastName') return profile.lastName || '';
  if(question.prefill && profile[question.prefill]) return profile[question.prefill];
  return question.defaultValue ?? '';
}
function requiredMark(q){ return q.required ? ' <span class="surveyRequired" aria-hidden="true">*</span>' : ''; }
function renderTextQuestion(q, status){
  const value = prefillValue(q, status);
  const type = q.type === 'email' ? 'email' : 'text';
  const autocomplete = q.autocomplete ? ` autocomplete="${escapeHtml(q.autocomplete)}"` : '';
  return `<label class="surveyQuestion surveyQuestionText" data-qid="${escapeHtml(q.id)}"><span>${escapeHtml(q.label)}${requiredMark(q)}</span><input type="${type}" name="${escapeHtml(q.id)}" value="${escapeHtml(value)}" ${q.required ? 'required' : ''}${autocomplete}></label>`;
}
function renderTextareaQuestion(q, status){
  const value = prefillValue(q, status);
  const max = Number(q.maxLength || 2000);
  return `<label class="surveyQuestion surveyQuestionText" data-qid="${escapeHtml(q.id)}"><span>${escapeHtml(q.label)}${requiredMark(q)}</span><textarea name="${escapeHtml(q.id)}" rows="4" maxlength="${max}" ${q.required ? 'required' : ''}>${escapeHtml(value)}</textarea></label>`;
}
function renderSelectQuestion(q, status){
  const value = prefillValue(q, status);
  const options = (q.options || []).map(opt=>`<option value="${escapeHtml(opt.value)}" ${String(value) === String(opt.value) ? 'selected' : ''}>${escapeHtml(opt.label)}</option>`).join('');
  return `<label class="surveyQuestion surveyQuestionText" data-qid="${escapeHtml(q.id)}"><span>${escapeHtml(q.label)}${requiredMark(q)}</span><select name="${escapeHtml(q.id)}" ${q.required ? 'required' : ''}><option value="">Choose one…</option>${options}</select></label>`;
}
function renderLikertQuestion(q){
  const scale = q.scale || {min:1,max:5,left:'Strongly Disagree',right:'Strongly Agree'};
  const min = Number(scale.min || 1);
  const max = Number(scale.max || 5);
  const cells = [];
  for(let value=min; value<=max; value++){
    const inputId = `survey_${slug(q.id)}_${value}`;
    const text = scale.labels?.[value] || String(value);
    cells.push(`<label class="surveyLikertOption" for="${inputId}" title="${escapeHtml(text)}"><input id="${inputId}" type="radio" name="${escapeHtml(q.id)}" value="${value}" ${q.required ? 'required' : ''}><span>${value}</span></label>`);
  }
  return `<div class="surveyQuestion surveyQuestionLikert" data-qid="${escapeHtml(q.id)}" role="group" aria-labelledby="survey_label_${slug(q.id)}"><div id="survey_label_${slug(q.id)}" class="surveyQuestionLabel">${escapeHtml(q.label)}${requiredMark(q)}</div><div class="surveyLikertScale"><span>${escapeHtml(scale.left || '')}</span><div class="surveyLikertOptions">${cells.join('')}</div><span>${escapeHtml(scale.right || '')}</span></div></div>`;
}
function renderRadioQuestion(q){
  const name = escapeHtml(q.id);
  const options = (q.options || []).map((opt, i)=>{
    const inputId = `survey_${slug(q.id)}_${i}`;
    return `<label class="surveyRadioOption" for="${inputId}"><input id="${inputId}" type="radio" name="${name}" value="${escapeHtml(opt.value)}" ${q.required ? 'required' : ''}>${escapeHtml(opt.label)}</label>`;
  }).join('');
  return `<div class="surveyQuestion surveyQuestionRadio" data-qid="${escapeHtml(q.id)}"><div class="surveyQuestionLabel">${escapeHtml(q.label)}${requiredMark(q)}</div><div class="surveyRadioList">${options}</div></div>`;
}
function renderQuestion(q, status){
  if(q.type === 'textarea') return renderTextareaQuestion(q, status);
  if(q.type === 'select') return renderSelectQuestion(q, status);
  if(q.type === 'likert') return renderLikertQuestion(q, status);
  if(q.type === 'radio') return renderRadioQuestion(q, status);
  return renderTextQuestion(q, status);
}
function renderSections(survey, status){
  return (survey.sections || []).map((section, idx)=>`
    <section class="surveySection">
      <div class="surveySectionHeader"><div class="surveySectionNumber">${idx + 1}</div><div><h3>${escapeHtml(section.title || `Section ${idx+1}`)}</h3>${section.description ? `<p>${escapeHtml(section.description)}</p>` : ''}</div></div>
      <div class="surveyQuestionList">${(section.questions || []).map(q=>renderQuestion(q, status)).join('')}</div>
    </section>`).join('');
}
function ensureOverlay(){
  let overlay = document.getElementById('omicsSurveyOverlay');
  if(overlay) return overlay;
  overlay = document.createElement('div');
  overlay.id = 'omicsSurveyOverlay';
  overlay.className = 'surveyOverlay';
  overlay.setAttribute('aria-hidden','true');
  overlay.innerHTML = window.OMICS_I18N.html('<div class="surveyCard" role="dialog" aria-modal="true" aria-labelledby="surveyTitle"></div>');
  document.body.appendChild(overlay);
  overlay.addEventListener('click', ev=>{
    if(ev.target === overlay && activeSurvey?.allowBackdropClose) closeOverlay();
  });
  overlay.addEventListener('keydown', ev=>{
    ev.stopPropagation();
    if(ev.key === 'Escape' && activeSurvey?.allowEscapeClose){ closeOverlay(); }
  }, true);
  return overlay;
}
function openOverlay(){
  const overlay = ensureOverlay();
  overlay.setAttribute('aria-hidden','false');
  overlay.classList.add('isOpen');
  document.body.classList.add('surveyLocked');
  setTimeout(()=>overlay.querySelector('input,select,textarea,button')?.focus?.(), 0);
}
function closeOverlay(){
  const overlay = document.getElementById('omicsSurveyOverlay');
  if(overlay){
    overlay.classList.remove('isOpen');
    overlay.setAttribute('aria-hidden','true');
  }
  document.body.classList.remove('surveyLocked');
  activeSurvey = null;
}
function renderLoading(title='Checking survey status…', text='Please wait a moment.'){
  const overlay = ensureOverlay();
  overlay.querySelector('.surveyCard').innerHTML = window.OMICS_I18N.html(`<div class="surveyLoading"><div class="surveySpinner" aria-hidden="true"></div><h2 id="surveyTitle">${escapeHtml(title)}</h2><p>${escapeHtml(text)}</p></div>`);
  openOverlay();
}
function collectFields(form, survey){
  const fields = {};
  (survey.sections || []).forEach(section=>{
    (section.questions || []).forEach(q=>{
      if(q.type === 'likert' || q.type === 'radio'){
        const picked = form.querySelector(`input[name="${cssEscape(q.id)}"]:checked`);
        const raw = picked ? picked.value : '';
        fields[q.id] = q.type === 'likert' && raw !== '' ? Number(raw) : raw;
      } else {
        const el = form.elements[q.id];
        fields[q.id] = el ? String(el.value || '').trim() : '';
      }
    });
  });
  return fields;
}
function validateRequired(form, survey){
  let firstInvalid = null;
  (survey.sections || []).forEach(section=>{
    (section.questions || []).forEach(q=>{
      const wrap = form.querySelector(`[data-qid="${cssEscape(q.id)}"]`);
      wrap?.classList.remove('surveyInvalid');
      if(!q.required) return;
      let ok = true;
      if(q.type === 'likert' || q.type === 'radio') ok = !!form.querySelector(`input[name="${cssEscape(q.id)}"]:checked`);
      else {
        const el = form.elements[q.id];
        ok = !!String(el?.value || '').trim() && (!el.validity || el.validity.valid);
      }
      if(!ok){
        wrap?.classList.add('surveyInvalid');
        if(!firstInvalid) firstInvalid = wrap || form.elements[q.id];
      }
    });
  });
  if(firstInvalid){
    firstInvalid.scrollIntoView({block:'center', behavior:'smooth'});
    firstInvalid.querySelector?.('input,select,textarea')?.focus?.();
    return false;
  }
  return true;
}
async function submitSurvey(storyId,survey,fields){
    if(storyId!=='statistics-visualization'||phaseConfig(storyId,survey.phase)?.id!==survey.id)throw new Error('Unknown survey.');
    window.SDO_LOCAL.saveSurvey(survey.phase,fields);
    window.dispatchEvent(new CustomEvent('omics-survey-completed',{detail:{storyId,phase:survey.phase,surveyId:survey.id}}));return {ok:true};
  }
function renderComplete(storyId, survey, onComplete){
  const overlay = ensureOverlay();
  overlay.querySelector('.surveyCard').innerHTML = window.OMICS_I18N.html(`
    <div class="surveyComplete">
      <div class="surveyCompleteIcon">✓</div>
      <h2 id="surveyTitle">${escapeHtml(survey.completeTitle || 'Survey complete')}</h2>
      <p>${escapeHtml(survey.completeMessage || 'Thank you for your response.')}</p>
      <button type="button" class="btn primary surveyContinueBtn">${escapeHtml(survey.continueLabel || 'Continue')}</button>
    </div>`);
  const btn = overlay.querySelector('.surveyContinueBtn');
  btn?.addEventListener('click', ()=>{
    closeOverlay();
    if(typeof onComplete === 'function') onComplete();
  });
  btn?.focus?.();
}
function showSurvey(storyId, phase, {status=null, onComplete=null, allowClose=false}={}){
  const survey = phaseConfig(storyId, phase);
  if(!survey) return false;
  activeSurvey = {storyId, phase, surveyId:survey.id, allowBackdropClose:allowClose, allowEscapeClose:allowClose};
  const overlay = ensureOverlay();
  overlay.querySelector('.surveyCard').innerHTML = window.OMICS_I18N.html(`
    <form class="surveyForm" novalidate>
      <div class="surveyHeader">
        <div class="surveyEyebrow">${escapeHtml(survey.eyebrow || (phase === 'pre' ? 'Pre-survey' : 'Post-survey'))}</div>
        <h2 id="surveyTitle">${escapeHtml(survey.title || 'Survey')}</h2>
        <p>${escapeHtml(survey.intro || '')}</p>
      </div>
      <div class="surveyBody">${renderSections(survey, status)}</div>
      <div class="surveyFooter">
        <div class="surveyFootnote"><span class="surveyRequired">*</span> Required. Responses stay in this browser. Do not enter personal or sensitive information. Export and reset are available in Local save.</div>
        <div class="surveyStatusText" role="status" aria-live="polite"></div>
        <button type="submit" class="btn primary surveySubmitBtn">${escapeHtml(survey.submitLabel || 'Submit survey')}</button>
      </div>
    </form>`);
  const form = overlay.querySelector('form');
  const statusEl = overlay.querySelector('.surveyStatusText');
  const btn = overlay.querySelector('.surveySubmitBtn');
  form.addEventListener('submit', async ev=>{
    ev.preventDefault();
    ev.stopPropagation();
    if(!validateRequired(form, survey)){
      if(statusEl) window.OMICS_I18N.setText(statusEl,'Please answer all required questions.');
      return;
    }
    const fields = collectFields(form, survey);
    if(btn) btn.disabled = true;
    if(statusEl) window.OMICS_I18N.setText(statusEl,'Saving survey…');
    try{
      await submitSurvey(storyId, survey, fields);
      renderComplete(storyId, survey, onComplete);
    }catch(err){
      if(isAuthError(err)){
        renderSessionProblem(sessionMessage(storyId));
        return;
      }
      if(statusEl) window.OMICS_I18N.setText(statusEl,err.message || 'Could not save survey. Please try again.');
      if(btn) btn.disabled = false;
    }
  });
  openOverlay();
  return true;
}
async function requirePreSurveyBeforeStart({storyId,onComplete}={}){
    if(!surveyConfig(storyId)?.pre){renderSessionProblem('Required pre-survey is missing. Restore the survey file before playing.');return true;}
    try{const status=await getStatus(storyId);if(statusCompleted(status,'pre'))return false;showSurvey(storyId,'pre',{status,onComplete});return true;}
    catch(err){renderSessionProblem('Local survey storage is unavailable: '+err.message);return true;}
  }
function requirePostSurveyBeforeFinish({storyId,onComplete}={}){
    const survey=surveyConfig(storyId)?.post;
    if(!survey){renderSessionProblem('Required post-survey is missing. Completion stays blocked.');return true;}
    if(!window.SDO_LOCAL.lessonsComplete()){renderSessionProblem('Complete all Story 1 quizzes before the post-survey.');return true;}
    activeSurvey={storyId,phase:'post',surveyId:survey.id};
    getStatus(storyId).then(status=>{if(statusCompleted(status,'post')){closeOverlay();if(typeof onComplete==='function')onComplete();return;}showSurvey(storyId,'post',{status,onComplete});}).catch(err=>renderSessionProblem('Local save unavailable: '+err.message));return true;
  }
async function isComplete(storyId, phase){
  const status = await getStatus(storyId);
  return statusCompleted(status, phase);
}

window.OMICS_SURVEY = {
  getStatus,
  isComplete,
  showSurvey,
  requirePreSurveyBeforeStart,
  requirePostSurveyBeforeFinish,
  definitions: surveyConfig
};
})();
