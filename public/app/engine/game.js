/* OMICS_I18N_DISPLAY_V1 */
(()=>{
'use strict';

const HEROES = window.OMICS_CHARACTERS || [];
const NPCS = window.OMICS_NPCS || {};
const CONCEPTS = window.OMICS_CONCEPTS || {};

// The shipped quiz objects hold SHA-256 fingerprints instead of explicit
// correct indices. This is a usability-preserving deterrent, not trusted grading.
function quizAnswerIndex(question){
  const verifier = window.OMICS_QUIZ_HASH;
  if(!verifier) throw new Error('Quiz fingerprint verifier was not loaded.');
  return verifier.correctIndex(question);
}


const $ = id => document.getElementById(id);
const canvas = $('canvas');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = true;
ctx.imageSmoothingQuality = 'high';

const bgCache = {}, spriteCache = {};
const keys = {};
const dust = [];
const ambientSoundCache = new Map();

let state = 'select';
let heroIndex = 0;
let hero = HEROES[0];
let player = null;
let lastTs = 0;
let modalOpen = false;
let typewriterTimer = null;
let pendingCinematicLesson = null;
let activeStoryIntroState = null;
let portalTransitionBusy = false;
let feedbackText = '';
let ambientTick = 0;
let cameraX = 0;
let controlCoachState = null;
let gameFocusModeNative = false;
const CONTROL_COACH_NEAR_DISTANCE = 130;
const GAME_FOCUS_MEDIA = '(min-width:861px) and (hover:hover) and (pointer:fine)';
const GAME_FOCUS_TABLET_MIN_EDGE = 600;

let cameraTarget = 0;
let activeOfferTour = null;
let menuIntroPlayed = false;
let menuIntroRunning = false;
let menuIntroTimers = [];
let storyPreloadBusy = false;
/* STORY_REVIEW_MODE_V1 */
/* STORY_REVIEW_MODE_START_FIX_V2 */
/* STORY_REVIEW_MODE_NULL_PLAYER_FIX_V3 */
let storyReviewMode = false;

const OPS_STATUS_URL = '';
const TEAM_MESSAGE_READ_PREFIX = 'sdo-story1-native-v1:team:';
const OPS_STATUS_POLL_MS = 5 * 60 * 1000;
let opsState = { loaded:false, messages:[], storyLocks:{}, fetchedAt:0, error:null };
let opsLoadPromise = null;

const responsiveActionLayout = {
  initialized: false,
  btnRow: null,
  utilityRow: null,
  btnSlot: null,
  utilitySlot: null
};


const STORIES = window.OMICS_STORIES || [];
let storyIndex = Math.max(0, STORIES.findIndex(s => s.default));
if(storyIndex < 0) storyIndex = 0;
let selectedStoryId = STORIES[storyIndex]?.id || 'statistics-visualization';
let STORY = STORIES[storyIndex] || {};


function authEnabled(){ return false; }
function authLoggedIn(){ return true; }
function authAllowedStoryIds(){ return ['statistics-visualization']; }
function authStoryAllowed(id){ return id === 'statistics-visualization'; }
function requireStoryAccess(storyId, actionLabel='open'){
  const opsLock = storyOperationalLock(storyId);
  if(opsLock){
    showStoryLockNotice(storyId, opsLock, actionLabel);
    return false;
  }
  if(authStoryAllowed(storyId)) return true;
  setFeedback('This story is locked for the current access code. Log in with a code assigned to this story.');
  return false;
}
async function unlockStoryFromCard(){ setFeedback("This local edition includes Story 1. No access code is required."); }

function opsNowMs(){ return Date.now(); }
function opsParseTime(value){
  if(!value) return null;
  if(value instanceof Date) return value.getTime();
  if(typeof value === 'number' && Number.isFinite(value)) return value;
  const parsed = Date.parse(String(value));
  return Number.isFinite(parsed) ? parsed : null;
}
function opsInsideActiveWindow(item){
  const now = opsNowMs();
  const start = opsParseTime(item?.startsAt || item?.startAt || item?.start);
  const end = opsParseTime(item?.endsAt || item?.endAt || item?.end || item?.expiresAt);
  if(start && now < start) return false;
  if(end && now > end) return false;
  return true;
}
function normalizeOpsMessages(messages){
  return (Array.isArray(messages) ? messages : []).map((raw, index)=>{
    const item = raw && typeof raw === 'object' ? raw : {};
    const title = String(item.title || item.headline || 'Team update').trim();
    const body = String(item.body || item.message || item.text || '').trim();
    if(!title && !body) return null;
    const storyIds = Array.isArray(item.storyIds) ? item.storyIds : (item.storyId ? [item.storyId] : []);
    return {
      id: String(item.id || item.key || `team-message-${index + 1}`).trim().replace(/\s+/g, '-') || `team-message-${index + 1}`,
      severity: String(item.severity || item.kind || 'info').trim() || 'info',
      title,
      body,
      storyIds: storyIds.filter(Boolean).map(String),
      startsAt: item.startsAt || item.startAt || item.start || null,
      endsAt: item.endsAt || item.endAt || item.end || item.expiresAt || null,
      linkUrl: String(item.linkUrl || item.url || '').trim(),
      linkLabel: String(item.linkLabel || item.linkText || 'Learn more').trim() || 'Learn more',
      updatedAt: item.updatedAt || item.createdAt || null
    };
  }).filter(Boolean);
}
function normalizeOpsLocks(rawLocks){
  const result = {};
  const source = rawLocks && typeof rawLocks === 'object' ? rawLocks : {};
  Object.entries(source).forEach(([storyId, raw])=>{
    const item = raw && typeof raw === 'object' ? raw : {};
    const id = String(item.storyId || item.id || storyId || '').trim();
    if(!id) return;
    result[id] = {
      storyId:id,
      severity:String(item.severity || 'maintenance').trim() || 'maintenance',
      title:String(item.title || 'Story temporarily unavailable').trim(),
      message:String(item.message || item.body || 'Our team is working on this story right now. We will let you know as soon as it is available again.').trim(),
      eta:String(item.eta || '').trim(),
      startsAt:item.startsAt || item.startAt || item.start || null,
      endsAt:item.endsAt || item.endAt || item.end || item.expiresAt || null
    };
  });
  return result;
}
function normalizeOpsStatus(raw){
  const data = raw && typeof raw === 'object' ? raw : {};
  return {
    loaded:true,
    messages:normalizeOpsMessages(data.messages || data.teamMessages || []),
    storyLocks:normalizeOpsLocks(data.storyLocks || data.locks || {}),
    fetchedAt:opsNowMs(),
    error:null
  };
}
function activeTeamMessages(){
  return (opsState.messages || []).filter(msg => opsInsideActiveWindow(msg));
}
function currentTeamMessageReadKey(){
  const owner = typeof localProgressOwnerKey === 'function' ? localProgressOwnerKey() : '';
  return owner ? `${TEAM_MESSAGE_READ_PREFIX}${owner}` : `${TEAM_MESSAGE_READ_PREFIX}anonymous`;
}
function readTeamMessageIds(){
  try {
    const parsed = JSON.parse(localStorage.getItem(currentTeamMessageReadKey()) || '[]');
    return new Set(Array.isArray(parsed) ? parsed.filter(Boolean).map(String) : []);
  } catch(e){ return new Set(); }
}
function saveTeamMessageReadIds(ids){
  try { localStorage.setItem(currentTeamMessageReadKey(), JSON.stringify([...ids].slice(-200))); } catch(e) {}
}
function unreadTeamMessages(){
  const read = readTeamMessageIds();
  return activeTeamMessages().filter(msg => !read.has(msg.id));
}
function markVisibleTeamMessagesRead(){
  const read = readTeamMessageIds();
  activeTeamMessages().forEach(msg => read.add(msg.id));
  saveTeamMessageReadIds(read);
  renderTeamMailboxButton();
}
function renderTeamMailboxButton(){ const btn=$('teamMailboxBtn'); if(btn)btn.hidden=true; }
function storyNamesForMessage(msg){
  const ids = Array.isArray(msg.storyIds) ? msg.storyIds : [];
  if(!ids.length) return 'All players';
  return ids.map(id => storyById(id)?.menuTitle || storyById(id)?.title || id).join(', ');
}
function teamMessageHtml(msg){
  const severity = escapeHtml(msg.severity || 'info');
  const title = escapeHtml(msg.title || 'Team update');
  const body = escapeHtml(msg.body || '').replace(/\n/g, '<br>');
  const scope = escapeHtml(storyNamesForMessage(msg));
  const link = msg.linkUrl ? `<a class="teamMessageLink" href="${escapeHtml(msg.linkUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(msg.linkLabel || 'Learn more')}</a>` : '';
  return `<article class="teamMessageCard ${severity}" translate="no">
    <div class="teamMessageMeta"><span>${severity}</span><span>${scope}</span></div>
    <h3>${title}</h3>
    ${body ? `<p>${body}</p>` : ''}
    ${link}
  </article>`;
}
function openTeamMailbox(){
  const messages = activeTeamMessages();
  const content = messages.length
    ? `<div class="teamMessageList">${messages.map(teamMessageHtml).join('')}</div>`
    : `<div class="teamMessageEmpty">No team updates right now.</div>`;
  modal('Team Messages', 'Updates from the SDO Mystery Campus team.', content, '<button class="btn primary" onclick="window.closeModal()">Close</button>', {icon:'✉️'});
  const modalEl = $('modal');
  if(modalEl) modalEl.classList.add('teamMailboxModal');
  markVisibleTeamMessagesRead();
}
function initTeamMailbox(){}
function storyOperationalLock(){ return null; }
function storyOperationalLockMessage(storyId, lock){
  const story = storyById(storyId);
  const label = story?.menuTitle || story?.title || storyId || 'This story';
  const message = lock?.message || 'Our team is working on this story right now. We will let you know as soon as it is available again.';
  const eta = lock?.eta ? `<div class="storyLockEta"><b>Expected update:</b> ${escapeHtml(lock.eta)}</div>` : '';
  return `<div class="storyLockNotice">
    <div class="storyLockBadge">Temporarily paused</div>
    <h3>${escapeHtml(label)}</h3>
    <p>${escapeHtml(message)}</p>
    ${eta}
  </div>`;
}
function showStoryLockNotice(storyId, lock, actionLabel='open'){
  const title = lock?.title || 'Story temporarily unavailable';
  const content = storyOperationalLockMessage(storyId, lock);
  if(typeof modal === 'function'){
    modal(escapeHtml(title), `The team paused this story for ${escapeHtml(actionLabel)} while we make updates.`, content, '<button class="btn primary" onclick="window.closeModal()">Got it</button><button class="btn silver" onclick="window.returnToPathSelect && window.returnToPathSelect()">Choose another story</button>', {icon:'🔒'});
    const modalEl = $('modal');
    if(modalEl) modalEl.classList.add('storyLockModal');
  } else {
    window.alert(window.OMICS_I18N.text(`${title}

${lock?.message || 'This story is temporarily unavailable.'}`));
  }
  setFeedback(lock?.message || 'This story is temporarily unavailable while the team makes updates.');
}
function refreshOpsUi(){
  renderTeamMailboxButton();
  try { if(typeof buildStoryCards === 'function') buildStoryCards(); } catch(e) {}
  try { if(typeof updateSelect === 'function') updateSelect(); } catch(e) {}
  try { if(typeof updateStoryCards === 'function') updateStoryCards(); } catch(e) {}
}
async function loadOpsStatus(){ opsState={loaded:true,messages:[],storyLocks:{},fetchedAt:0,error:null}; return opsState; }
async function ensureOpsStatusLoaded(){ return loadOpsStatus(); }
function authCompletedLessons(){ return [...(storyState.lessonPassed || new Set())]; }
function authDiscovered(){ return [...(storyState.discovered || new Set())]; }
function authAnsweredQuestions(){ return [...(storyState.answeredQuestions || new Set())]; }
function authProgressPayload(eventType, extra={}){
  normalizeAcademyScore();
  return {
    storyId: STORY?.id,
    eventType,
    checkpointId: extra.checkpointId || extra.lessonId || null,
    lessonScore: academyScore(),
    completedLessons: authCompletedLessons(),
    discovered: authDiscovered(),
    answeredQuestions: authAnsweredQuestions(),
    completed: !!storyState.completed,
    player: player ? {segment: currentSegmentIndex(), x: Number(player.x || 0), y: Number(player.y || 0)} : null,
    clientVersion: 'auth-v1',
    reviewMode: !!storyReviewMode,
    device: window.OMICS_AUTH?.getDeviceInfo?.() || null,
    payload: {...extra, contentLanguage: window.OMICS_I18N.language, translationSourceHash: window.OMICS_LOCALE_DATA?.sourceHash || 'canonical-en'}
  };
}
const LOCAL_STORY_PROGRESS_PREFIX = 'sdo-story1-native-v1:progress:';
const LOCAL_STORY_PROGRESS_LEGACY_PREFIXES = [];
const SERVER_STORY_PROGRESS_CACHE = new Map();
let serverStoryProgressHydrateBusy = false;
function normalizeProgressEmail(value){ return String(value || '').trim().toLowerCase(); }
function currentLocalProgressOwner(){ return {studentId:'',email:''}; }
function localProgressOwnerKey(){ return ''; }
function ownerScopedStorageKey(prefix, id){
  const ownerKey = localProgressOwnerKey();
  return ownerKey ? `${prefix}${ownerKey}:${id}` : `${prefix}${id}`;
}
function storyProgressKey(storyId){ return ownerScopedStorageKey(LOCAL_STORY_PROGRESS_PREFIX, storyId); }
function legacyStoryProgressKey(storyId){ return `${LOCAL_STORY_PROGRESS_PREFIX}${storyId}`; }
function addLocalProgressOwner(progress){
  if(!progress || typeof progress !== 'object') return progress;
  const owner = currentLocalProgressOwner();
  const ownerKey = localProgressOwnerKey();
  const owned = {...progress, localSavedAt: typeof progress.localSavedAt === 'number' ? progress.localSavedAt : Date.now()};
  if(ownerKey){
    owned.localOwnerKey = ownerKey;
    owned.localOwner = {};
    if(owner.studentId) owned.localOwner.studentId = owner.studentId;
    if(owner.email) owned.localOwner.email = owner.email;
  }
  return owned;
}
function storedProgressOwnerMatches(progress){
  const owner = currentLocalProgressOwner();
  if(!owner.studentId && !owner.email) return true;
  if(!progress || typeof progress !== 'object') return false;

  const storedStudentId = String(progress.studentId || progress.localOwner?.studentId || progress.ownerStudentId || '').trim();
  const storedEmail = normalizeProgressEmail(progress.email || progress.localOwner?.email || progress.ownerEmail || '');

  if(storedStudentId) return !!owner.studentId && storedStudentId === owner.studentId;
  if(storedEmail) return !!owner.email && storedEmail === owner.email;
  return false;
}
function normalizeProgressArray(value){ return Array.isArray(value) ? value.filter(Boolean).map(String) : []; }
const STORY3_VERIFIED_COMPLETION_ID = 'multiomics-transcriptomics-proteomics';
const STORY3_DATA_CASE_CHECKPOINT_ID = 'tp_privacy_decision';
function currentStoryRequiresVerifiedCompletion(){
  return STORY?.id === STORY3_VERIFIED_COMPLETION_ID;
}
function requiredLessonIdsForCurrentStory(){
  try { return (storyLessonOrder() || []).filter(Boolean).map(String); }
  catch(err){ return []; }
}
function missingRequiredLessonsForCurrentStory(){
  const passed = storyState?.lessonPassed instanceof Set ? storyState.lessonPassed : new Set(storyState?.lessonPassed || []);
  return requiredLessonIdsForCurrentStory().filter(id => !passed.has(id));
}
function currentStoryDataCaseDone(){
  if(!currentStoryRequiresVerifiedCompletion()) return true;
  const finalId = STORY?.finalLessonId || STORY3_DATA_CASE_CHECKPOINT_ID;
  return !!(storyState?.discovered instanceof Set && storyState.discovered.has(finalId));
}
function currentStoryVerifiedComplete(){
  if(!currentStoryRequiresVerifiedCompletion()) return true;
  return currentStoryDataCaseDone() && missingRequiredLessonsForCurrentStory().length === 0;
}
function maybeFinalizeVerifiedStoryCompletion(trigger='verified_completion', extra={}){
  if(!currentStoryRequiresVerifiedCompletion()) return false;
  const finalId = STORY?.finalLessonId || STORY3_DATA_CASE_CHECKPOINT_ID;
  const missing = missingRequiredLessonsForCurrentStory();
  const dataCaseDone = currentStoryDataCaseDone();
  if(!dataCaseDone || missing.length) return false;
  if(storyState.completed) return true;
  storyState.completed = true;
  storyCompletionJustTriggered = true;
  renderProgress();
  updateHud();
  updateObjectiveCard();
  saveProgressEvent('story_completed', {
    completionTrigger: trigger,
    verifiedCompletion: true,
    dataCaseCheckpointId: finalId,
    allTeachingPointsComplete: true,
    requiredLessons: requiredLessonIdsForCurrentStory(),
    ...extra
  });
  return true;
}
function parseStoredStoryProgress(raw){
  if(!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if(parsed && typeof parsed === 'object') return parsed;
  } catch(err){ console.warn('local story progress parse failed', err); }
  return null;
}
function parseOwnedStoredStoryProgress(raw, sourceLabel='local story progress'){
  const parsed = parseStoredStoryProgress(raw);
  if(!parsed) return null;
  if(storedProgressOwnerMatches(parsed)) return parsed;
  console.warn(`${sourceLabel} ignored because it belongs to a different student.`);
  return null;
}
function progressTimeValue(progress){
  if(!progress) return 0;
  if(typeof progress.localSavedAt === 'number') return progress.localSavedAt;
  if(typeof progress.clientSavedAt === 'number') return progress.clientSavedAt;
  const seen = progress.lastSeenAt || progress.updatedAt || progress.savedAt;
  if(typeof seen === 'number') return seen;
  if(typeof seen === 'string') return Date.parse(seen) || 0;
  if(seen && typeof seen._seconds === 'number') return seen._seconds * 1000;
  if(seen && typeof seen.seconds === 'number') return seen.seconds * 1000;
  return 0;
}
function mergeStoryProgressSnapshots(...snapshots){
  const clean = snapshots.filter(Boolean);
  if(!clean.length) return null;
  const merged = {
    storyId: clean.find(p=>p.storyId)?.storyId || STORY?.id,
    status: clean.some(p => p.status === 'completed' || p.completed) ? 'completed' : 'in_progress',
    completed: clean.some(p => p.status === 'completed' || p.completed),
    completedLessons: [],
    discovered: [],
    answeredQuestions: [],
    lessonScore: 0,
    localSavedAt: Date.now()
  };
  const lessons = new Set();
  const discovered = new Set();
  const answered = new Set();
  clean.forEach(p=>{
    normalizeProgressArray(p.completedLessons).forEach(x=>lessons.add(x));
    normalizeProgressArray(p.discovered).forEach(x=>discovered.add(x));
    normalizeProgressArray(p.answeredQuestions).forEach(x=>answered.add(x));
    if(typeof p.lessonScore === 'number') merged.lessonScore = Math.max(merged.lessonScore, normalizeAcademyScore(p.lessonScore));
    if(p.lastCheckpointId && (!merged.lastCheckpointId || progressTimeValue(p) >= progressTimeValue(merged))) merged.lastCheckpointId = p.lastCheckpointId;
    if(p.completedAt && !merged.completedAt) merged.completedAt = p.completedAt;
    if(p.startedAt && !merged.startedAt) merged.startedAt = p.startedAt;
    if(p.player && (!merged.player || progressTimeValue(p) >= progressTimeValue(merged))) merged.player = p.player;
  });
  merged.completedLessons = [...lessons];
  merged.discovered = [...discovered];
  merged.answeredQuestions = [...answered];
  return merged;
}
function loadLocalStoryProgress(storyId){ return storyId==='statistics-visualization' ? window.SDO_LOCAL.readProgress() : null; }
function saveLocalStoryProgressSnapshot(snapshot){ try{return window.SDO_LOCAL.saveProgress(snapshot);}catch(err){setFeedback("Local save failed: "+err.message);return null;} }
function storyProgressHasMeaningfulState(progress){
  return !!(progress && (
    normalizeProgressArray(progress.completedLessons).length ||
    normalizeProgressArray(progress.discovered).length ||
    normalizeProgressArray(progress.answeredQuestions).length ||
    progress.lessonScore || progress.player || progress.lastCheckpointId || progress.status === 'completed' || progress.completed
  ));
}

function progressStatusFromSnapshot(progress){
  if(!storyProgressHasMeaningfulState(progress)) return 'new';
  if(progress.status === 'completed' || progress.completed) return 'completed';
  return 'in_progress';
}
function savedStoryProgressStatus(storyId){ if(storyId!=='statistics-visualization')return 'new'; if(window.SDO_LOCAL.isComplete())return 'completed'; return window.SDO_LOCAL.readProgress()||window.SDO_LOCAL.response('pre') ? 'in_progress' : 'new'; }
async function hydrateServerStoryProgressForMenu(){}
async function postSurveyCompleteOrUnavailable(storyId){ return storyId==='statistics-visualization' && window.SDO_LOCAL.isComplete(); }
function ensureReviewModeBanner(){
  const feedback = $('feedback');
  const host = feedback?.parentElement || document.querySelector('.storySidePanel');
  if(!host) return null;
  let banner = $('reviewModeBanner');
  if(!banner){
    banner = document.createElement('div');
    banner.id = 'reviewModeBanner';
    banner.className = 'reviewModeBanner';
    if(feedback && feedback.parentElement === host) host.insertBefore(banner, feedback.nextSibling);
    else host.insertBefore(banner, host.firstChild || null);
  }
  const ctaHtml = certificateCtaHtml('review_mode', 'certificateCtaMini');
  banner.innerHTML = window.OMICS_I18N.html('<b>Review Mode</b><span>Story complete ✓ Revisit lessons freely or return to the path menu.</span>' + ctaHtml);
  return banner;
}
function setStoryReviewMode(enabled, reason=''){
if(enabled && !window.SDO_LOCAL.isComplete())enabled=false;

  storyReviewMode = !!enabled;
  document.body.classList.toggle('storyReviewMode', storyReviewMode);
  $('game')?.classList.toggle('reviewMode', storyReviewMode);
  const mapBtn = $('mapBtn');
  if(mapBtn) window.OMICS_I18N.setText(mapBtn,storyReviewMode ? 'Review from Start' : 'Restart Story');
  const banner = storyReviewMode ? ensureReviewModeBanner() : $('reviewModeBanner');
  if(!storyReviewMode && banner) banner.remove();
  if(storyReviewMode){
    setFeedback(reason ? `Review mode: ${reason}` : 'Review mode: this story is already complete. You can revisit anything without retaking surveys.');
  }
  // Review mode can be toggled from the path menu before a player exists.
  // updateHud() reads player.x via currentSegment(), so calling it too early
  // prevents any story from opening. Keep objective refresh safe, but only
  // refresh gameplay HUD after the story/player has been initialized.
  try { updateObjectiveCard?.(); }
  catch(err){ console.warn('review mode objective refresh skipped', err); }
  if(player){
    try { updateHud?.(); }
    catch(err){ console.warn('review mode HUD refresh skipped', err); }
  }
}
function enterStoryReviewMode(reason='completed_story'){
  setStoryReviewMode(true, 'mission already complete. Revisit lessons and close final screens freely.');
  saveProgressEvent('story_review_opened', {reason, postSurveyCleared:true});
}
function applyProgressSnapshot(progress){
  if(!progress) return false;
  if(Array.isArray(progress.completedLessons)) storyState.lessonPassed = new Set(progress.completedLessons);
  if(Array.isArray(progress.discovered)) storyState.discovered = new Set(progress.discovered);
  if(Array.isArray(progress.answeredQuestions)) storyState.answeredQuestions = new Set(progress.answeredQuestions);
  hydrateAnsweredQuestionsFromCompletedLessons();
  if(typeof progress.lessonScore === 'number') storyState.lessonScore = normalizeAcademyScore(progress.lessonScore);
  storyState.lessonScore = Math.max(storyState.lessonScore || 0, academyScoreFromAnsweredQuestions());
  normalizeAcademyScore();
  if(progress.status === 'completed' || progress.completed){
    if(currentStoryRequiresVerifiedCompletion()){
      storyState.completed = currentStoryVerifiedComplete();
      if(!storyState.completed){
        console.warn('Stored Story 3 completion ignored until the data-theft case and all teaching points are complete.');
      }
    } else {
      storyState.completed = true;
    }
  }
  if(progress.player && player){
    if(typeof progress.player.x === 'number') player.x = progress.player.x;
    if(typeof progress.player.y === 'number') player.y = progress.player.y;
    player.renderX = player.x;
    player.renderY = player.y;
    // After Story 5's walkway/background migration, old saved coordinates can
    // resume outside the playable band. Recover them before camera restoration.
    snapPlayerToCurrentLane('resume-before-nudge');
    nudgePlayerClearOfTeacher('resume');
    sanitizeSegmentEdgePosition('resume');
    snapPlayerToCurrentLane('resume-after-edge-sanitize');
    if(segmentViewIsIsolated()) cameraX = segmentCameraX();
    else cameraX = clamp(player.x - canvas.width*0.36, 0, Math.max(0, world.width - canvas.width));
    cameraTarget = cameraX;
    refreshMusicAfterSegmentChange();
  }
  syncCaseProgressFromCompletedLessons(currentCaseConfig());
  updateHud(); updateObjectiveCard(); renderProgress(); updateCaseFileButton();
  return true;
}
function maybeRefreshSessionAfterAutoUnlock(){}
function saveProgressEvent(eventType, extra={}){
    if(!STORY?.id)return;
    saveLocalStoryProgressSnapshot(authProgressPayload(eventType,extra));
    try{window.SDO_LOCAL.recordEvent(eventType,extra);}catch(err){setFeedback('Local activity save failed: '+err.message);}
  }

function activeCertificateCta(){ return null; }
function safeCertificateUrl(url){
  try{
    const u = new URL(String(url || ''), window.location.origin);
    if(u.protocol === 'https:' || u.protocol === 'http:') return u.href;
  }catch(err){}
  return '';
}
function safeCtaAssetPath(path){
  const raw = String(path || '').trim();
  if(!raw || /^(javascript:|data:)/i.test(raw)) return '';
  return raw;
}
function certificateCtaHtml(placement='story_complete', className='certificateCtaCard'){
  const cta = activeCertificateCta();
  if(!cta) return '';
  const url = safeCertificateUrl(cta.url);
  if(!url) return '';
  const safePlacement = String(placement || 'story_complete').replace(/[^a-z0-9_-]/gi, '_');
  const safeClassName = String(className || 'certificateCtaCard').replace(/[^a-zA-Z0-9 _-]/g, '').trim() || 'certificateCtaCard';
  const title = escapeHtml(formatStoryText(cta.title || 'Certificate next step'));
  const kicker = cta.kicker ? `<div class="certificateCtaKicker">${escapeHtml(formatStoryText(cta.kicker))}</div>` : '';
  const bodyText = safePlacement === 'review_mode'
    ? (cta.reviewBody || 'Continue with matching certificate-level modules on Stanford Data Ocean.')
    : (cta.body || 'Continue your learning on Stanford Data Ocean.');
  const body = escapeHtml(formatStoryText(bodyText));
  const modules = Array.isArray(cta.modules) && cta.modules.length
    ? `<div class="certificateCtaModules">${cta.modules.map(m=>`<span>${escapeHtml(formatStoryText(m))}</span>`).join('')}</div>`
    : '';
  const image = safeCtaAssetPath(cta.image);
  const imageAlt = escapeHtml(cta.imageAlt || 'Stanford Data Ocean certificate pathway preview');
  const imageNote = cta.imageNote ? `<div class="certificateCtaImageNote">${escapeHtml(formatStoryText(cta.imageNote))}</div>` : '';
  const imageHtml = image && safePlacement !== 'review_mode'
    ? `<div class="certificateCtaPreviewFrame"><img src="${escapeHtml(image)}" alt="${imageAlt}" loading="lazy"></div>${imageNote}`
    : '';
  const button = escapeHtml(cta.button || 'Continue on Stanford Data Ocean');
  return `<div class="${safeClassName}" data-certificate-placement="${safePlacement}">${kicker}<h3>${title}</h3><p>${body}</p>${modules}${imageHtml}<div class="certificateCtaActions"><button class="btn primary certificateCtaBtn" type="button" onclick="window.openCertificateCta('${safePlacement}')">${button}</button></div></div>`;
}
window.openCertificateCta = function(placement='story_complete'){
  const cta = activeCertificateCta();
  const url = safeCertificateUrl(cta?.url);
  if(!url) return;
  const safePlacement = String(placement || 'story_complete').replace(/[^a-z0-9_-]/gi, '_');
  saveProgressEvent('certificate_cta_clicked', {
    placement: safePlacement,
    url,
    ctaTitle: cta?.title || null,
    ctaKicker: cta?.kicker || null
  });
  const opened = window.open(url, '_blank', 'noopener,noreferrer');
  if(opened) opened.opener = null;
};

/* STORY1_SURVEY_GATE_V1
   One-time required pre/post surveys are defined outside the engine in
   public/content/surveys/story*.js and rendered by surveyClient.js.
   The engine only asks the survey client whether a gate is needed. */
function showStoryWinScreen(){
if(!window.SDO_LOCAL.isComplete()){setFeedback('Complete all Story 1 quizzes and save both surveys before finishing.');return;}

  setStoryReviewMode(false);
  stopTypewriter();
  activeStoryIntroState = null;
  activeOfferTour = null;
  const modalEl = $('modal');
  if(modalEl){
    modalEl.classList.remove('caseModal','offerModal','teachModal','dialoguePosterModal','gameManualModal','storyStartModal','alarmMode','tourModal','lessonModal','oceanLessonModal','finalExamModalScreen','finalExamOutcomeScreen','tomasCaseModal','caseImageModal','tomasStartModal','storyIntroModal');
    modalEl.style.display = 'none';
  }
  setModalOverlayState(false);
  buildWin();
  showScreen('win');
}
function finishStoryCompletionFlow(trigger='completion'){
  if(storyReviewMode){
    storyCompletionJustTriggered = false;
    setFeedback('Review mode: mission completion is already recorded. Keep reviewing or return to the path menu.');
    return;
  }
  const api = window.OMICS_SURVEY;
  if(api?.requirePostSurveyBeforeFinish){
    const handled = api.requirePostSurveyBeforeFinish({
      storyId: STORY?.id,
      onComplete: ()=>{
        saveProgressEvent('post_survey_gate_cleared', {trigger, surveyPhase:'post'});
        showStoryWinScreen();
      }
    });
    if(handled){
      pauseBackgroundMusic();
      setFeedback('Story complete. Please finish the one-time after-game survey to finish the mission.');
      return;
    }
  }
  showStoryWinScreen();
}
async function applyResumeState(storyId){const progress=loadLocalStoryProgress(storyId);if(!storyProgressHasMeaningfulState(progress))return false;applyProgressSnapshot(progress);setFeedback('Progress restored from this browser.');return true;}



function nudgePlayerClearOfTeacher(reason=''){
  // Mobile/tablet Safari can make the selected learner look "missing" when a
  // restored position lands exactly under a teacher sprite. Keep the saved
  // location, but slide the player beside the teacher when the feet overlap.
  if(!player || !Array.isArray(HOTSPOTS) || !HOTSPOTS.length || !world) return false;
  const teachers = HOTSPOTS.filter(h => h.kind === 'teacher');
  const close = teachers.find(h => {
    const foot = teacherFootY(h);
    const radius = Math.max(56, teacherBoundaryRadiusX(h) * 0.9);
    return currentSegmentIndex() === clamp(Math.floor((h.wx || 0) / Math.max(1, world.stepWidth)), 0, ((STORY.segments || []).length || 1)-1)
      && dist(player.x, player.y, h.wx, foot) < radius;
  });
  if(!close) return false;
  const foot = teacherFootY(close);
  const segmentStart = segmentBaseX(currentSegmentIndex());
  const segmentEnd = segmentStart + world.segmentWidth;
  const gap = Math.max(78, teacherBoundaryRadiusX(close) + 42);
  const preferredLeft = player.x >= close.wx;
  const candidates = preferredLeft
    ? [close.wx - gap, close.wx + gap, player.x - gap, player.x + gap]
    : [close.wx + gap, close.wx - gap, player.x + gap, player.x - gap];
  const yCandidates = [player.y, foot + 4, foot - 6];
  for(const cx of candidates){
    if(cx < segmentStart + 34 || cx > segmentEnd - 34) continue;
    for(const cy of yCandidates){
      if(isWalkable(cx, cy)){
        player.x = cx;
        player.y = cy;
        player.renderX = cx;
        player.renderY = cy;
        player.vx = 0;
        player.vy = 0;
        return true;
      }
    }
  }
  // If no walkable side slot exists, keep the player in front of the teacher.
  player.y = Math.min(canvas.height - 20, foot + 8);
  player.renderY = player.y;
  return true;
}

const storyState = {
  discovered: new Set(),
  completed: false,
  clueCount: 0,
  lessonPassed: new Set(),
  lessonScore: 0,
  answeredQuestions: new Set()
};
let storyCompletionJustTriggered = false;



const CASE_FILES = window.OMICS_CASE_FILES || {};
const CASE_PROGRESS_PREFIX = 'sdo-story1-native-v1:case:';
const CASE_PROGRESS_LEGACY_PREFIXES = [];
const CASE_PROGRESS_ALIAS_IDS = { clinical:'clinical-data', single:'single-cell' };

function currentCaseConfig(story = STORY){
  const caseId = story?.caseThread?.caseId;
  return caseId ? (CASE_FILES[caseId] || null) : null;
}
function caseProgressKey(caseId){ return ownerScopedStorageKey(CASE_PROGRESS_PREFIX, caseId); }
function legacyCaseProgressKey(caseId){ return `${CASE_PROGRESS_PREFIX}${caseId}`; }
function normalizeCaseProgressId(id){
  return CASE_PROGRESS_ALIAS_IDS[String(id || '')] || String(id || '');
}
function mergeCaseProgressObjects(items){
  const merged = { unlocked: [], decisions: {} };
  const set = new Set();
  items.filter(Boolean).forEach(item=>{
    (item.unlocked || []).forEach(id=>{
      const normalized = normalizeCaseProgressId(id);
      if(normalized) set.add(normalized);
    });
    if(item.decisions && typeof item.decisions === 'object'){
      Object.entries(item.decisions).forEach(([key,value])=>{
        merged.decisions[normalizeCaseProgressId(key)] = value;
      });
    }
  });
  merged.unlocked = [...set];
  return merged;
}
function parseStoredCaseProgress(raw){
  if(!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if(Array.isArray(parsed)) return { unlocked: parsed.map(normalizeCaseProgressId), decisions: {} };
    if(parsed && Array.isArray(parsed.unlocked)) return {
      unlocked: parsed.unlocked.map(normalizeCaseProgressId),
      decisions: parsed.decisions || {},
      localOwner: parsed.localOwner || null,
      localOwnerKey: parsed.localOwnerKey || '',
      studentId: parsed.studentId || '',
      email: parsed.email || ''
    };
  } catch(err){ console.warn('case progress parse failed', err); }
  return null;
}
function parseOwnedStoredCaseProgress(raw, sourceLabel='case progress'){
  const parsed = parseStoredCaseProgress(raw);
  if(!parsed) return null;
  if(storedProgressOwnerMatches(parsed)) return parsed;
  console.warn(`${sourceLabel} ignored because it belongs to a different student.`);
  return null;
}
function loadCaseProgress(){ return {unlocked:[],decisions:{}}; }

function saveCaseProgress(){}
function clueEntries(caseCfg){
  return ((caseCfg && caseCfg.clues) || []).slice().sort((a,b)=>(a.order||0)-(b.order||0));
}
function recoveryEntry(caseCfg){ return caseCfg?.recovery || null; }
function unlockedSetForCase(caseCfg){
  const progress = loadCaseProgress(caseCfg?.id);
  return new Set(progress.unlocked || []);
}
function isCaseClueUnlocked(caseCfg, clueId){
  if(!caseCfg || !clueId) return false;
  return unlockedSetForCase(caseCfg).has(clueId);
}
function caseCounts(caseCfg){
  const total = clueEntries(caseCfg).length;
  const unlocked = clueEntries(caseCfg).filter(clue => isCaseClueUnlocked(caseCfg, clue.id)).length;
  const recoveryUnlocked = recoveryEntry(caseCfg) ? isCaseClueUnlocked(caseCfg, recoveryEntry(caseCfg).id) : false;
  return { total, unlocked, recoveryUnlocked };
}
function unlockCaseClue(caseCfg, clueId){
  if(!caseCfg || !clueId) return false;
  const progress = loadCaseProgress(caseCfg.id);
  const set = new Set(progress.unlocked || []);
  const before = set.size;
  set.add(clueId);
  progress.unlocked = [...set];
  progress.updatedAt = new Date().toISOString();
  saveCaseProgress(caseCfg.id, progress);
  return set.size !== before;
}
function maybeUnlockCaseRecovery(caseCfg){
  if(!caseCfg || !recoveryEntry(caseCfg)) return false;
  const clues = clueEntries(caseCfg);
  if(!clues.length) return false;
  const allUnlocked = clues.every(clue => isCaseClueUnlocked(caseCfg, clue.id));
  if(!allUnlocked) return false;
  return unlockCaseClue(caseCfg, recoveryEntry(caseCfg).id);
}
function syncCaseProgressFromCompletedLessons(caseCfg = currentCaseConfig()){
  if(!caseCfg || !(storyState?.lessonPassed instanceof Set)) return false;
  const completed = new Set([
    ...(storyState.lessonPassed || []),
    ...(storyState.discovered || [])
  ]);
  const progress = loadCaseProgress(caseCfg.id);
  const set = new Set((progress.unlocked || []).map(normalizeCaseProgressId));
  const before = set.size;
  clueEntries(caseCfg).forEach(clue=>{
    if(completed.has(clue.lessonId) || completed.has(clue.id)){
      set.add(clue.id);
    }
  });
  if(set.size !== before){
    progress.unlocked = [...set];
    progress.updatedAt = new Date().toISOString();
    progress.syncedFromCompletedLessons = true;
    saveCaseProgress(caseCfg.id, progress);
  }
  maybeUnlockCaseRecovery(caseCfg);
  return set.size !== before;
}

window.debugTomasCaseProgress = function(){
  const caseCfg = currentCaseConfig() || CASE_FILES['tomas-healing-trail'];
  if(!caseCfg){
    console.warn('No Tomas case config loaded.');
    return null;
  }
  syncCaseProgressFromCompletedLessons(caseCfg);
  const progress = loadCaseProgress(caseCfg.id);
  const result = {
    storageKey: caseProgressKey(caseCfg.id),
    unlocked: progress.unlocked,
    decisions: progress.decisions || {},
    completedLessons: [...(storyState.lessonPassed || [])],
    discovered: [...(storyState.discovered || [])],
    counts: caseCounts(caseCfg)
  };
  console.table(result.unlocked.map(id => ({ clue: id, unlocked: true })));
  console.log('Tomas case progress', result);
  return result;
};

function clueForLesson(lessonId, caseCfg = currentCaseConfig()){
  return clueEntries(caseCfg).find(clue => clue.lessonId === lessonId) || null;
}
function caseClueById(clueId, caseCfg = currentCaseConfig()){
  if(!caseCfg || !clueId) return null;
  return clueEntries(caseCfg).find(clue => clue.id === clueId) || (recoveryEntry(caseCfg)?.id === clueId ? recoveryEntry(caseCfg) : null);
}
function caseDomId(id){ return String(id || '').replace(/[^a-z0-9_-]/gi, '_'); }
function caseClamp(n, a=0, b=100){ return Math.max(a, Math.min(b, Number(n)||0)); }
function caseStatusScores(caseCfg){
  const base = Object.assign({inflammation:82, repair:18, energy:30, confidence:4}, caseCfg?.baseStatus || {});
  const scores = Object.assign({}, base);
  clueEntries(caseCfg).forEach(clue=>{
    if(!isCaseClueUnlocked(caseCfg, clue.id)) return;
    Object.entries(clue.statusImpact || {}).forEach(([key,delta])=>{
      scores[key] = (scores[key] || 0) + Number(delta || 0);
    });
  });
  const rec = recoveryEntry(caseCfg);
  if(rec && isCaseClueUnlocked(caseCfg, rec.id)){
    Object.entries(rec.statusImpact || {}).forEach(([key,delta])=>{
      scores[key] = (scores[key] || 0) + Number(delta || 0);
    });
  }
  scores.inflammation = caseClamp(scores.inflammation);
  scores.repair = caseClamp(scores.repair);
  scores.energy = caseClamp(scores.energy);
  scores.confidence = caseClamp(scores.confidence);
  return scores;
}
function renderCaseMeters(caseCfg){
  const scores = caseStatusScores(caseCfg);
  const labels = Object.assign({
    inflammation:'Inflammation load',
    repair:'Repair strength',
    energy:'Healing energy',
    confidence:'Case confidence'
  }, caseCfg?.statusLabels || {});
  const rows = [
    ['inflammation', labels.inflammation, scores.inflammation, 'lower is better'],
    ['repair', labels.repair, scores.repair, 'higher is better'],
    ['energy', labels.energy, scores.energy, 'higher is better'],
    ['confidence', labels.confidence, scores.confidence, 'evidence gathered']
  ];
  return `<div class="tomasMeters">${rows.map(([key,label,value,note])=>`
    <div class="tomasMeter ${key}">
      <div class="tomasMeterTop"><b>${escapeHtml(label)}</b><span>${Math.round(value)}%</span></div>
      <div class="tomasMeterTrack"><i style="width:${caseClamp(value)}%"></i></div>
      <small>${escapeHtml(note)}</small>
    </div>`).join('')}</div>`;
}
function renderCaseBulletList(items){
  return `<ul class="caseClueBullets">${(items || []).map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`;
}
function renderCaseEvidenceCards(clue){
  return `<div class="caseEvidenceGrid">${(clue.evidence || []).map(e=>`
    <div class="caseEvidenceCard">
      <div class="caseEvidenceIcon">${escapeHtml(e.icon || '🧩')}</div>
      <div><b>${escapeHtml(e.label || '')}</b><span>${escapeHtml(e.value || '')}</span></div>
    </div>`).join('')}</div>`;
}
function currentStoryPhaseLabel(caseCfg){
  const phaseId = STORY?.caseThread?.phase;
  return caseCfg?.phases?.find(p => p.id === phaseId)?.label || caseCfg?.title || 'Case File';
}
function updateCaseFileButton(){
  const btn = $('caseFileBtn');
  if(!btn) return;
  const caseCfg = currentCaseConfig();
  if(!caseCfg){
    btn.style.display = 'none';
    return;
  }
  syncCaseProgressFromCompletedLessons(caseCfg);
  const counts = caseCounts(caseCfg);
  btn.style.display = 'inline-flex';
  btn.innerHTML = window.OMICS_I18N.html(`${escapeHtml(caseCfg.buttonLabel || 'Case File')} <span class="caseFileBtnCount">${counts.unlocked}/${counts.total}</span>`);
}
function markCaseModal(){
  const modalEl = $('modal');
  if(modalEl){
    modalEl.classList.remove('storyStartModal','lessonModal','oceanLessonModal','teachModal','dialoguePosterModal','gameManualModal','tourModal','caseModal','offerModal','alarmMode');
    modalEl.classList.add('tomasCaseModal');
    const grid = modalEl.querySelector('.modalGrid');
    if(grid){
      grid.style.setProperty('display','block','important');
      grid.style.setProperty('grid-template-columns','minmax(0,1fr)','important');
    }
  }
  const av = $('modalAvatar');
  if(av){
    av.innerHTML = window.OMICS_I18N.html('');
    av.style.setProperty('display','none','important');
    av.style.setProperty('visibility','hidden','important');
    av.style.setProperty('width','0','important');
    av.style.setProperty('padding','0','important');
    av.style.setProperty('margin','0','important');
  }
}
function markTomasStartModal(){
  const modalEl = $('modal');
  if(modalEl){
    modalEl.classList.remove('lessonModal','oceanLessonModal','teachModal','dialoguePosterModal','gameManualModal','tourModal','caseModal','offerModal','alarmMode');
    modalEl.classList.add('tomasStartModal');
    const grid = modalEl.querySelector('.modalGrid');
    if(grid){
      grid.style.setProperty('display','block','important');
      grid.style.setProperty('grid-template-columns','minmax(0,1fr)','important');
    }
  }
  const av = $('modalAvatar');
  if(av){
    av.innerHTML = window.OMICS_I18N.html('');
    av.style.setProperty('display','none','important');
    av.style.setProperty('visibility','hidden','important');
    av.style.setProperty('width','0','important');
    av.style.setProperty('padding','0','important');
    av.style.setProperty('margin','0','important');
  }
}
function lockedCaseModal(clue){
  const caseCfg = currentCaseConfig();
  if(!caseCfg || !clue) return;
  modal(
    `🔒 ${escapeHtml(clue.title)} is locked`,
    `Pass the matching lesson quiz to unlock this Tomas clue.`,
    `<div class="caseLockedPanel">
      <div class="caseLockedBadge">Locked clue</div>
      <div class="caseLockedHint">${escapeHtml(clue.subtitle || clue.teaser || '')}</div>
      <div class="caseLockedHint"><b>Unlock condition:</b> ${escapeHtml(clue.unlockLabel || 'Complete the lesson quiz.')}</div>
    </div>`,
    `<button class="btn primary" onclick="window.openStoryCaseFile()">Back to case file</button><button class="btn silver" onclick="window.closeModal()">Close</button>`,
    {icon:'🔒'}
  );
  markCaseModal();
}
window.openCaseImage = function(clueId){
  const caseCfg = currentCaseConfig();
  const clue = caseClueById(clueId, caseCfg);
  if(!caseCfg || !clue || !isCaseClueUnlocked(caseCfg, clue.id)) return;
  modal(
    `${escapeHtml(clue.title)} figure`,
    `Full-size figure view. Use browser zoom if you want even more detail.`,
    `<div class="caseZoomWrap"><img class="caseZoomImg" src="${clue.image}" alt="${escapeHtml(clue.title)} full figure"></div>`,
    `<button class="btn primary" onclick="window.openCaseClue('${clue.id}')">Back to clue</button><button class="btn silver" onclick="window.closeModal()">Close</button>`,
    {icon:'🔎'}
  );
  markCaseModal();
  $('modal').classList.add('caseImageModal');
};
window.answerCaseDecision = function(clueId, index){
  const caseCfg = currentCaseConfig();
  const clue = caseClueById(clueId, caseCfg);
  if(!caseCfg || !clue || !clue.decision) return;
  const ok = Number(index) === Number(quizAnswerIndex(clue.decision));
  const progress = loadCaseProgress(caseCfg.id);
  progress.decisions = progress.decisions || {};
  progress.decisions[clue.id] = { index:Number(index), correct:ok, answeredAt:new Date().toISOString() };
  saveCaseProgress(caseCfg.id, progress);
  const box = $('caseDecisionFeedback_' + caseDomId(clue.id));
  if(box){
    box.innerHTML = window.OMICS_I18N.html(`<div class="caseDecisionResult ${ok ? 'good' : 'bad'}"><b>${ok ? 'Correct decision.' : 'Try the detective logic again.'}</b><br>${escapeHtml(clue.decision.explain || '')}</div>`);
  }
};
function renderDecisionChallenge(clue){
  if(!clue.decision) return '';
  const id = caseDomId(clue.id);
  return `<div class="caseDecisionPanel">
    <div class="caseDecisionHeader"><span>🎮 Detective choice</span><b>${escapeHtml(clue.decision.prompt)}</b></div>
    <div class="caseDecisionChoices">
      ${(clue.decision.choices || []).map((choice,i)=>`<button class="caseDecisionBtn" onclick="window.answerCaseDecision('${clue.id}',${i})">${escapeHtml(choice)}</button>`).join('')}
    </div>
    <div id="caseDecisionFeedback_${id}" class="caseDecisionFeedback">Choose an answer to apply the clue to Tomas's care plan.</div>
  </div>`;
}
window.openCaseClue = function(clueId){
  const caseCfg = currentCaseConfig();
  syncCaseProgressFromCompletedLessons(caseCfg);
  const clue = caseClueById(clueId, caseCfg);
  if(!caseCfg || !clue) return;
  if(!isCaseClueUnlocked(caseCfg, clue.id)) return lockedCaseModal(clue);
  const isRecovery = recoveryEntry(caseCfg)?.id === clue.id;
  const counts = caseCounts(caseCfg);
  const clueNumber = clueEntries(caseCfg).findIndex(c => c.id === clue.id) + 1;
  const badge = isRecovery ? 'Final recovery board' : `${escapeHtml(currentStoryPhaseLabel(caseCfg))} · Clue ${clueNumber} of ${clueEntries(caseCfg).length}`;
  const title = isRecovery ? `✅ ${escapeHtml(clue.subtitle || clue.title)}` : `🧩 ${escapeHtml(clue.title)} - ${escapeHtml(clue.subtitle || '')}`;
  const body = `<div class="caseClueBadgeRow"><span class="caseProgressPill">${badge}</span><span class="caseProgressPill">Progress ${counts.unlocked}/${counts.total}</span></div>`;
  const content = `
    <div class="caseClueReadable">
      <div class="caseClueMainPanel">
        <h3>${escapeHtml(clue.teaser || clue.title)}</h3>
        <p>${escapeHtml(clue.summary || '')}</p>
        <div class="caseWhyBox"><b>Why this matters:</b> ${escapeHtml(clue.whyItMatters || 'This clue connects one data layer to Tomas’s healing plan.')}</div>
        ${renderCaseEvidenceCards(clue)}
        ${renderCaseBulletList(clue.bullets)}
      </div>
      <div class="caseFigurePanel">
        <div class="caseFigureHeader"><span>Evidence figure</span><button class="btn primary smallBtn" onclick="window.openCaseImage('${clue.id}')">Open full-size</button></div>
        <img class="caseFigurePreview" src="${clue.image}" alt="${escapeHtml(clue.title)} figure">
      </div>
    </div>
    ${renderDecisionChallenge(clue)}
    <div class="caseStatusStrip"><h4>Tomas status after current clues</h4>${renderCaseMeters(caseCfg)}</div>`;
  modal(
    title,
    body,
    content,
    `<button class="btn green" onclick="window.closeModal()">Continue route</button><button class="btn primary" onclick="window.openStoryCaseFile()">Open case board</button><button class="btn silver" onclick="window.openCaseImage('${clue.id}')">Zoom figure</button>`,
    {icon:isRecovery ? '✅' : '🧩'}
  );
  markCaseModal();
};
window.openStoryCaseFile = function(){
  const caseCfg = currentCaseConfig();
  if(!caseCfg) return;
  syncCaseProgressFromCompletedLessons(caseCfg);
  const counts = caseCounts(caseCfg);
  const phaseHtml = (caseCfg.phases || []).map(phase => {
    const cards = clueEntries(caseCfg).filter(clue => clue.phase === phase.id).map(clue => {
      const unlocked = isCaseClueUnlocked(caseCfg, clue.id);
      const decision = loadCaseProgress(caseCfg.id).decisions?.[clue.id];
      return `<button class="caseBoardCard ${unlocked ? 'unlocked' : 'locked'}" onclick="window.openCaseClue('${clue.id}')">
        <div class="caseBoardNumber">${unlocked ? clue.order : '🔒'}</div>
        <div class="caseBoardContent">
          <b>${escapeHtml(clue.title)}</b>
          <span>${escapeHtml(unlocked ? clue.subtitle : 'Pass the quiz to unlock')}</span>
          ${unlocked ? `<small>${decision?.correct ? '✅ challenge solved' : '🎮 challenge available'}</small>` : `<small>${escapeHtml(clue.unlockLabel || 'Locked')}</small>`}
        </div>
      </button>`;
    }).join('');
    return `<section class="caseBoardPhase"><h3>${escapeHtml(phase.label)}</h3><p>${escapeHtml(phase.description || '')}</p><div class="caseBoardGrid">${cards}</div></section>`;
  }).join('');
  const recovery = recoveryEntry(caseCfg);
  const recUnlocked = recovery ? isCaseClueUnlocked(caseCfg, recovery.id) : false;
  const recoveryHtml = recovery ? `<section class="caseBoardPhase recoveryPhase">
    <h3>Final Recovery Board</h3>
    <button class="caseBoardCard final ${recUnlocked ? 'unlocked' : 'locked'}" onclick="window.openCaseClue('${recovery.id}')">
      <div class="caseBoardNumber">${recUnlocked ? '✅' : '⭐'}</div>
      <div class="caseBoardContent">
        <b>${escapeHtml(recovery.subtitle)}</b>
        <span>${recUnlocked ? 'The full healing story is available.' : 'Unlock all 11 clues to reveal Tomas recovering.'}</span>
      </div>
    </button>
  </section>` : '';
  const content = `<div class="caseBoardHero">
      <img src="${caseCfg.coverImage}" alt="${escapeHtml(caseCfg.title)} cover">
      <div>
        <div class="caseEyebrow">${escapeHtml(caseCfg.shortTitle || caseCfg.title)}</div>
        <h2>${escapeHtml(caseCfg.title)}</h2>
        <p>${escapeHtml(caseCfg.summary || '')}</p>
        <div class="caseClueBadgeRow"><span class="caseProgressPill">Unlocked ${counts.unlocked}/${counts.total} clues</span>${counts.recoveryUnlocked ? '<span class="caseProgressPill success">Recovery unlocked</span>' : '<span class="caseProgressPill">Keep investigating</span>'}</div>
        ${renderCaseMeters(caseCfg)}
      </div>
    </div>
    <div class="caseBoardHint">Each card opens a readable clue, a full-size figure, and a detective choice. Locked cards only open after the matching quiz is passed.</div>
    ${phaseHtml}
    ${recoveryHtml}`;
  modal(
    `${escapeHtml(caseCfg.shortTitle || caseCfg.title)}`,
    `${escapeHtml(caseCfg.subtitle || '')}`,
    `<div class="caseBoardWrap">${content}</div>`,
    `<button class="btn green" onclick="window.closeModal()">Continue route</button>`,
    {icon:'🧩'}
  );
  markCaseModal();
};
function lessonCompletionCaseHtml(lesson, isFinalLesson){
  const caseCfg = currentCaseConfig();
  const clue = clueForLesson(activeLessonId, caseCfg);
  if(!caseCfg || !clue) return '';
  const newClue = unlockCaseClue(caseCfg, clue.id);
  const recoveryJustUnlocked = maybeUnlockCaseRecovery(caseCfg);
  updateCaseFileButton();
  const counts = caseCounts(caseCfg);
  const summary = recoveryJustUnlocked
    ? `Final recovery board unlocked. Tomas's full healing story is ready.`
    : `${newClue ? 'New Tomas clue unlocked' : 'Tomas clue already unlocked'}: <b>${escapeHtml(clue.title)}</b> · progress ${counts.unlocked}/${counts.total}.`;
  const primaryButton = recoveryJustUnlocked
    ? `<button class="btn green" onclick="window.openCaseClue('recovery')">View recovery board</button>`
    : `<button class="btn purple" onclick="window.openCaseClue('${clue.id}')">Play clue challenge</button>`;
  return `<div class="lessonCaseUnlock v2"><div class="lessonCaseUnlockTitle">🧩 ${summary}</div><div class="lessonCaseUnlockSub">The clue is now on Tomas's detective board. Open it for a readable summary, zoomable figure, and a quick decision challenge.</div><div class="lessonInlineActions">${primaryButton}<button class="btn primary" onclick="window.openStoryCaseFile()">Open case board</button></div></div>`;
}




// ===== Universal Image Reader / Magnifier v1 =====
// Works for life-example posters, lesson figures, Tomas case figures, phones, iPads, and desktops.
const IMAGE_READER_SELECTOR = '#modalContent img, #modalBody img';

function readableImageSrc(img){
  if(!img) return '';
  return img.currentSrc || img.getAttribute('src') || img.src || '';
}
function imageIsReadableTarget(img){
  if(!img || img.closest('#modalAvatar') || img.closest('#imageReaderOverlay')) return false;
  const src = readableImageSrc(img);
  if(!src) return false;
  if(img.dataset?.imageReader === 'off' || img.classList?.contains('noImageReader')) return false;
  const lower = src.toLowerCase();
  if(lower.includes('/portraits/') || lower.includes('/sprites/heroes/') || lower.includes('/select/')) return false;
  if(img.dataset?.imageReader === 'on' || img.classList?.contains('tourReaderTarget')) return true;
  const cls = String(img.className || '');
  if(lower.includes('assets/life-examples/') || lower.includes('assets/casefiles/tomas/') || lower.includes('assets/lesson-figures/')) return true;
  if(/caseFigurePreview|caseZoomImg|caseFileCover|caseStartStoryImg|life|example|figure|poster|infographic/i.test(cls)) return true;
  const w = img.naturalWidth || img.width || 0;
  const h = img.naturalHeight || img.height || 0;
  return img.closest('#modalContent') && w >= 240 && h >= 180;
}
function imageReaderButtonLabel(img){
  if(img?.classList?.contains('lifeExampleImage')) return '🔍';
  if(img?.closest?.('.lifeExampleImageFrame')) return '🔍';
  return '<span aria-hidden="true">🔍</span><span>Magnify</span>';
}
function imageReaderButtonTitle(img){
  return img?.classList?.contains('lifeExampleImage') || img?.closest?.('.lifeExampleImageFrame')
    ? 'Magnify teaching poster'
    : 'Magnify this image';
}
function ensureImageReaderFrame(img){
  if(!img) return null;
  const existing = img.closest('.imageReaderFrame, .lifeExampleImageFrame, .caseFigurePanel, .caseZoomWrap');
  if(existing && !existing.classList.contains('caseBoardHero') && !existing.classList.contains('caseFileOverview')) {
    existing.classList.add('imageReaderFrame');
    return existing;
  }
  const frame = document.createElement('span');
  frame.className = 'imageReaderFrame';
  const parent = img.parentNode;
  if(!parent) return null;
  parent.insertBefore(frame, img);
  frame.appendChild(img);
  return frame;
}
function enhanceReadableImages(root=document){
  try {
    (root || document).querySelectorAll(IMAGE_READER_SELECTOR).forEach(img=>{
      if(!imageIsReadableTarget(img) || img.dataset.imageReaderReady === '1') return;
      img.dataset.imageReaderReady = '1';
      img.classList.add('imageReaderTarget');
      img.setAttribute('title', window.OMICS_I18N.text('Click or tap to magnify this image'));
      const frame = ensureImageReaderFrame(img);
      if(!frame || frame.querySelector(':scope > .imageReaderFloatBtn')) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = img.classList.contains('lifeExampleImage') || img.closest('.lifeExampleImageFrame')
        ? 'imageReaderFloatBtn lifeExampleFloatMagnifier'
        : 'imageReaderFloatBtn';
      btn.innerHTML = window.OMICS_I18N.html(imageReaderButtonLabel(img));
      btn.setAttribute('aria-label', window.OMICS_I18N.text(imageReaderButtonTitle(img)));
      btn.setAttribute('title', window.OMICS_I18N.text(imageReaderButtonTitle(img)));
      btn.addEventListener('click', ev=>{
        ev.preventDefault();
        ev.stopPropagation();
        window.openImageReader(readableImageSrc(img), img.alt || img.closest('[id]')?.id || 'Learning image');
      });
      frame.appendChild(btn);
    });
  } catch(err){ console.warn('image reader enhance failed', err); }
}
function ensureImageReaderOverlay(){
  let overlay = $('imageReaderOverlay');
  if(overlay) return overlay;
  overlay = document.createElement('div');
  overlay.id = 'imageReaderOverlay';
  overlay.className = 'imageReaderOverlay';
  overlay.innerHTML = window.OMICS_I18N.html(`
    <div class="imageReaderShell" role="dialog" aria-modal="true" aria-label="Image magnifier">
      <div class="imageReaderTopbar">
        <div>
          <div class="imageReaderEyebrow">Readable image viewer</div>
          <h2 id="imageReaderTitle">Learning figure</h2>
        </div>
        <button class="imageReaderClose" type="button" onclick="window.closeImageReader()" aria-label="Close image viewer">×</button>
      </div>
      <div class="imageReaderToolbar">
        <button type="button" data-reader-action="zoomOut">− Zoom</button>
        <button type="button" data-reader-action="zoomIn">+ Zoom</button>
        <button type="button" data-reader-action="reset">Reset</button>
        <button type="button" data-reader-action="lens" class="imageReaderLensBtn">🔍 Magnifier lens</button>
        <span class="imageReaderHint">Drag to pan. Use lens for reading small text. Pinch users can use the zoom buttons.</span>
      </div>
      <div class="imageReaderStage" id="imageReaderStage">
        <img id="imageReaderImg" class="imageReaderImg" alt="">
        <div id="imageReaderLens" class="imageReaderLens" aria-hidden="true"></div>
      </div>
    </div>`);
  document.body.appendChild(overlay);
  overlay.addEventListener('click', ev=>{
    if(ev.target === overlay) window.closeImageReader();
  });
  overlay.addEventListener('wheel', ev=>{
    if(overlay.style.display !== 'flex') return;
    ev.preventDefault();
    const dir = ev.deltaY < 0 ? 0.2 : -0.2;
    imageReaderSetZoom((window.__imageReaderState?.zoom || 1) + dir);
  }, {passive:false});
  overlay.querySelector('.imageReaderToolbar').addEventListener('click', ev=>{
    const btn = ev.target.closest('[data-reader-action]');
    if(!btn) return;
    const action = btn.dataset.readerAction;
    if(action === 'zoomIn') imageReaderSetZoom((window.__imageReaderState?.zoom || 1) + 0.35);
    if(action === 'zoomOut') imageReaderSetZoom((window.__imageReaderState?.zoom || 1) - 0.35);
    if(action === 'reset') imageReaderReset();
    if(action === 'lens') imageReaderToggleLens();
  });
  const stage = overlay.querySelector('#imageReaderStage');
  let dragging = false, startX = 0, startY = 0, baseX = 0, baseY = 0;
  stage.addEventListener('pointerdown', ev=>{
    const state = window.__imageReaderState;
    if(!state) return;
    stage.setPointerCapture?.(ev.pointerId);
    if(state.lens){
      updateImageReaderLens(ev);
      return;
    }
    dragging = true;
    startX = ev.clientX; startY = ev.clientY;
    baseX = state.panX || 0; baseY = state.panY || 0;
    stage.classList.add('dragging');
  });
  stage.addEventListener('pointermove', ev=>{
    const state = window.__imageReaderState;
    if(!state) return;
    if(state.lens){ updateImageReaderLens(ev); return; }
    if(!dragging) return;
    state.panX = baseX + (ev.clientX - startX);
    state.panY = baseY + (ev.clientY - startY);
    imageReaderApplyTransform();
  });
  ['pointerup','pointercancel','pointerleave'].forEach(name=>stage.addEventListener(name, ()=>{
    dragging = false;
    stage.classList.remove('dragging');
  }));
  document.addEventListener('keydown', ev=>{
    if(overlay.style.display !== 'flex') return;
    if(ev.key === 'Escape') window.closeImageReader();
    if(ev.key === '+' || ev.key === '=') imageReaderSetZoom((window.__imageReaderState?.zoom || 1) + 0.35);
    if(ev.key === '-' || ev.key === '_') imageReaderSetZoom((window.__imageReaderState?.zoom || 1) - 0.35);
    if(ev.key.toLowerCase() === 'm') imageReaderToggleLens();
  });
  return overlay;
}
function imageReaderApplyTransform(){
  const state = window.__imageReaderState;
  const img = $('imageReaderImg');
  if(!state || !img) return;
  img.style.transform = `translate(${state.panX || 0}px, ${state.panY || 0}px) scale(${state.zoom || 1})`;
}
function imageReaderSetZoom(value){
  const state = window.__imageReaderState || (window.__imageReaderState = {});
  state.zoom = Math.max(1, Math.min(5, Number(value) || 1));
  if(state.zoom <= 1.01){ state.panX = 0; state.panY = 0; }
  imageReaderApplyTransform();
}
function imageReaderReset(){
  const state = window.__imageReaderState || (window.__imageReaderState = {});
  state.zoom = 1; state.panX = 0; state.panY = 0; state.lens = false;
  const overlay = $('imageReaderOverlay');
  overlay?.classList.remove('lensActive');
  overlay?.querySelector('[data-reader-action="lens"]')?.classList.remove('active');
  imageReaderApplyTransform();
}
function imageReaderToggleLens(){
  const state = window.__imageReaderState || (window.__imageReaderState = {});
  state.lens = !state.lens;
  const overlay = $('imageReaderOverlay');
  overlay?.classList.toggle('lensActive', !!state.lens);
  overlay?.querySelector('[data-reader-action="lens"]')?.classList.toggle('active', !!state.lens);
}
function updateImageReaderLens(ev){
  const overlay = $('imageReaderOverlay');
  const img = $('imageReaderImg');
  const lens = $('imageReaderLens');
  const stage = $('imageReaderStage');
  const state = window.__imageReaderState;
  if(!overlay || !img || !lens || !stage || !state?.lens) return;
  const imgRect = img.getBoundingClientRect();
  const stageRect = stage.getBoundingClientRect();
  const lensSize = lens.offsetWidth || 180;
  const x = Math.max(0, Math.min(imgRect.width, ev.clientX - imgRect.left));
  const y = Math.max(0, Math.min(imgRect.height, ev.clientY - imgRect.top));
  const left = Math.max(8, Math.min(stageRect.width - lensSize - 8, ev.clientX - stageRect.left - lensSize/2));
  const top = Math.max(8, Math.min(stageRect.height - lensSize - 8, ev.clientY - stageRect.top - lensSize/2));
  const lensZoom = 2.65;
  lens.style.left = `${left}px`;
  lens.style.top = `${top}px`;
  lens.style.backgroundImage = `url("${state.src}")`;
  lens.style.backgroundSize = `${imgRect.width * lensZoom}px ${imgRect.height * lensZoom}px`;
  lens.style.backgroundPosition = `${-(x * lensZoom - lensSize/2)}px ${-(y * lensZoom - lensSize/2)}px`;
}
window.openImageReader = function(src, title='Learning figure'){
  if(!src) return;
  const overlay = ensureImageReaderOverlay();
  const img = overlay.querySelector('#imageReaderImg');
  const titleEl = overlay.querySelector('#imageReaderTitle');
  window.__imageReaderState = { src, title, zoom: 1, panX: 0, panY: 0, lens: false };
  window.OMICS_I18N.setText(titleEl,title || 'Learning figure');
  img.src = src;
  img.alt = window.OMICS_I18N.text(title || 'Learning figure');
  img.style.transform = 'translate(0px, 0px) scale(1)';
  overlay.classList.remove('lensActive');
  overlay.querySelector('[data-reader-action="lens"]')?.classList.remove('active');
  overlay.style.display = 'flex';
  document.body.classList.add('imageReaderOpen');
  img.onload = ()=>imageReaderReset();
};
window.closeImageReader = function(){
  const overlay = $('imageReaderOverlay');
  if(!overlay) return;
  overlay.style.display = 'none';
  document.body.classList.remove('imageReaderOpen');
};
if(!window.__imageReaderDelegated){
  window.__imageReaderDelegated = true;
  document.addEventListener('click', ev=>{
    const img = ev.target?.closest?.('img.imageReaderTarget');
    if(!img || img.closest('#imageReaderOverlay')) return;
    ev.preventDefault();
    ev.stopPropagation();
    window.openImageReader(readableImageSrc(img), img.alt || 'Learning figure');
  }, true);
}


const SEGMENT_OVERLAP = 0; // Panels butt-join directly. Lane rectangles overlap by a few pixels so seams are always walkable.
const world = {
  segmentWidth: canvas.width,
  segmentHeight: canvas.height,
  get stepWidth(){ return this.segmentWidth; },
  get width(){ return ((STORY.segments || []).length || 1) * this.segmentWidth; }
};

function getBg(src){ if(!bgCache[src]){ const im = new Image(); im.decoding = 'async'; im.src = src; bgCache[src] = im; } return bgCache[src]; }
function getSprite(src){
  if(!spriteCache[src]){
    const im = new Image();
    im.decoding = 'async';
    im._omicsDecoded = false;
    im._omicsDecodeRequested = false;
    im.onload = ()=>{
      if(im.decode && !im._omicsDecodeRequested){
        im._omicsDecodeRequested = true;
        im.decode().then(()=>{ im._omicsDecoded = true; }).catch(()=>{ im._omicsDecoded = true; });
      } else {
        im._omicsDecoded = true;
      }
    };
    im.src = src;
    spriteCache[src] = im;
  }
  return spriteCache[src];
}
function requestSpriteDecode(im){
  if(!im || im._omicsDecoded || im._omicsDecodeRequested || !im.decode) return;
  if(!im.complete || !im.naturalWidth) return;
  im._omicsDecodeRequested = true;
  im.decode().then(()=>{ im._omicsDecoded = true; }).catch(()=>{ im._omicsDecoded = true; });
}
function spriteReadyForMobileDraw(im){
  if(!im || !im.complete || !im.naturalWidth) return false;
  requestSpriteDecode(im);
  return !isTouchControlDevice() || !!im._omicsDecoded;
}
function lerp(a,b,t){ return a + (b-a)*t; }
function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
function smoothDamp(current,target,dt,sharpness){ return lerp(current,target,1-Math.exp(-sharpness*dt)); }
function rr(x,y,w,h,r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
function fillRR(x,y,w,h,r,fill){ rr(x,y,w,h,r); ctx.fillStyle=fill; ctx.fill(); }
function strokeRR(x,y,w,h,r,stroke,lw=2){ rr(x,y,w,h,r); ctx.strokeStyle=stroke; ctx.lineWidth=lw; ctx.stroke(); }
function rgba(hex,a){ const h=hex.replace('#',''); const n=parseInt(h.length===3?h.split('').map(c=>c+c).join(''):h,16); return `rgba(${(n>>16)&255},${(n>>8)&255},${n&255},${a})`; }
function dist(ax,ay,bx,by){ return Math.hypot(ax-bx, ay-by); }
function heroPrimarySpecialty(h=hero){ return String(h?.specialty || 'Evidence interpretation').split(',')[0].trim(); }
function formatStoryText(value, activeHero=hero){
  if(value == null) return '';
  let out = String(value);
  const rep = {
    '{heroName}': activeHero?.name || 'The investigator',
    '{heroRole}': activeHero?.role || 'Lead character',
    '{heroFocus}': activeHero?.focus || 'Investigator',
    '{storyTitle}': STORY?.menuTitle || STORY?.title || 'the story',
    '{specialty}': heroPrimarySpecialty(activeHero),
    '{score}': String(academyScore())
  };
  Object.entries(rep).forEach(([k,v])=>{ out = out.split(k).join(v); });
  return out;
}

function escapeHtml(value){
  return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}
function displayTeacherNameForLesson(lesson = {}, item = {}, npc = {}){
  return lesson.instructorName || lesson.personName || item.teacherName || npc.name || lesson.teacher || item.title || 'Teacher';
}
function displayTeacherTopicForLesson(lesson = {}, item = {}, npc = {}){
  if(lesson.teacherTopic || lesson.topicName) return lesson.teacherTopic || lesson.topicName;
  if(lesson.instructorName || lesson.personName || item.teacherName || npc.name) return lesson.teacher || item.title || lesson.title || 'Lesson topic';
  return item.title || lesson.title || lesson.teacher || 'Lesson topic';
}
function displayTeacherRoleForLesson(lesson = {}, item = {}, npc = {}){
  return lesson.instructorRole || item.teacherRole || npc.role || item.title || lesson.teacher || 'Learning guide';
}
function lessonTeacherHeaderHtml(lesson = {}, item = {}, npc = {}){
  const name = displayTeacherNameForLesson(lesson, item, npc);
  const role = displayTeacherRoleForLesson(lesson, item, npc);
  const topic = displayTeacherTopicForLesson(lesson, item, npc);

  const cleanName = String(name || '').trim().toLowerCase();
  const cleanTopic = String(topic || '').trim().toLowerCase();
  const showTopic = topic && cleanTopic !== cleanName;

  return `<div class="lessonTeacherHeader"><span>Teacher</span><b>${escapeHtml(name)}</b><small>${escapeHtml(role)}</small></div>`;
}


let musicWanted = true;
let musicUnlocked = false;
let currentMusicKey = 'default';
let currentMusicTrackIndex = 0;
let musicVolume = 0.50;
let musicAudioCtx = null;
let musicSourceNode = null;
let musicGainNode = null;
let activeMusicOverrideKey = '';
const MUSIC_VOLUME_KEY = 'omicsMysteryMusicVolume';
const MUSIC_WANTED_PHONE_KEY = 'omicsMysteryMusicWantedPhone';

// Music is now modular by story.
// To change music later, edit MUSIC_TRACKS and MUSIC_BY_STORY_ID only.
const MUSIC_TRACKS = {
default: {
    key:'default',
    sources:['assets/audio/dust_and_tumbleweeds.mp3'],
    volume:0.25
  },
story1: {
    key:'story1',
    sources:['assets/audio/sands_of_discovery.mp3'],
    volume:0.25
  }
};

const MUSIC_BY_STORY_ID = {
'statistics-visualization': 'story1'
};

function bgMusicEl(){ return $('bgMusic'); }
function clampMusicVolume(value){
  const n = Number(value);
  if(!Number.isFinite(n)) return 0.25;
  return Math.max(0, Math.min(1, n));
}
function soundEffectVolume(ratio = 0.5){
  const n = Number(ratio);
  const scale = Number.isFinite(n) ? clamp(n, 0, 1) : 0.5;
  const base = clampMusicVolume(musicVolume);
  return clamp(base * scale, 0, 1);
}
function loadMusicVolume(){
  try {
    const stored = localStorage.getItem(MUSIC_VOLUME_KEY);
    if(stored !== null) musicVolume = clampMusicVolume(stored);
  } catch(e) {}
}
function saveMusicVolume(){
  try { localStorage.setItem(MUSIC_VOLUME_KEY, String(musicVolume)); } catch(e) {}
}
function isPhoneAudioViewport(){
  try{
    const viewport = (typeof viewportSize === 'function')
      ? viewportSize()
      : { width: Math.round(window.visualViewport?.width || window.innerWidth || 1280), height: Math.round(window.visualViewport?.height || window.innerHeight || 720) };
    const touch = (typeof isTouchControlDevice === 'function')
      ? isTouchControlDevice()
      : !!((navigator.maxTouchPoints || 0) > 0 || (window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches));
    return !!(touch && (viewport.width <= 600 || (viewport.width <= 950 && viewport.height <= 560)));
  }catch(e){ return false; }
}
function isTabletAudioViewport(){
  try{
    const viewport = (typeof viewportSize === 'function')
      ? viewportSize()
      : { width: Math.round(window.visualViewport?.width || window.innerWidth || 1280), height: Math.round(window.visualViewport?.height || window.innerHeight || 720) };
    const touch = (typeof isTouchControlDevice === 'function')
      ? isTouchControlDevice()
      : !!((navigator.maxTouchPoints || 0) > 0 || (window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches));
    const shortSide = Math.min(viewport.width, viewport.height);
    return !!(touch && shortSide >= 700 && !isPhoneAudioViewport());
  }catch(e){ return false; }
}
function readPhoneMusicPreference(){
  if(!isPhoneAudioViewport()) return null;
  try { return localStorage.getItem(MUSIC_WANTED_PHONE_KEY); } catch(e) { return null; }
}
function savePhoneMusicPreference(){
  if(!isPhoneAudioViewport()) return;
  try { localStorage.setItem(MUSIC_WANTED_PHONE_KEY, musicWanted ? '1' : '0'); } catch(e) {}
}
function applyPhoneMusicPolicy({force=false} = {}){
  if(!isPhoneAudioViewport()) return;
  const stored = readPhoneMusicPreference();
  const audio = bgMusicEl();
  if(stored === null || force){
    if(stored === null) musicWanted = false;
  } else {
    musicWanted = stored === '1';
  }
  if(!musicWanted){
    musicUnlocked = false;
    if(audio){
      try { audio.pause(); } catch(e) {}
      audio.muted = true;
    }
  }
}
function isIOSLikeDevice(){
  const ua = navigator.userAgent || '';
  return /iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}
function shouldUseMusicGain(){
  // iPhone/iPad Safari ignores HTMLMediaElement.volume for user-facing playback.
  // Use Web Audio gain on iOS-like devices so the in-game volume slider works.
  // Desktop and Android continue to use the normal <audio>.volume path.
  return isIOSLikeDevice();
}
function ensureMusicGainFromGesture(){
  if(!shouldUseMusicGain()) return false;
  const audio = bgMusicEl();
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if(!audio || !Ctx) return false;
  try{
    if(musicAudioCtx && musicAudioCtx.state === 'closed'){
      musicAudioCtx = null;
      musicSourceNode = null;
      musicGainNode = null;
    }
    if(!musicAudioCtx) musicAudioCtx = new Ctx();
    if(!musicSourceNode){
      musicSourceNode = musicAudioCtx.createMediaElementSource(audio);
      musicGainNode = musicAudioCtx.createGain();
      musicSourceNode.connect(musicGainNode);
      musicGainNode.connect(musicAudioCtx.destination);
    }
    if(musicAudioCtx.state === 'suspended'){
      const resumed = musicAudioCtx.resume();
      if(resumed && typeof resumed.then === 'function') resumed.then(()=>applyMusicVolume()).catch(()=>{});
    }
    applyMusicVolume();
    return !!musicGainNode;
  }catch(err){
    console.warn('music gain setup failed', err);
    return false;
  }
}
function resumeMusicAudioContext(){
  if(musicAudioCtx && musicAudioCtx.state === 'suspended'){
    try { musicAudioCtx.resume().catch(()=>{}); } catch(e) {}
  }
}
function applyMusicVolume(){
  const audio = bgMusicEl();
  if(audio){
    try { audio.volume = musicGainNode ? 1 : musicVolume; } catch(e) {}
  }
  if(musicGainNode){
    try{
      const now = musicAudioCtx?.currentTime || 0;
      if(musicGainNode.gain.setTargetAtTime) musicGainNode.gain.setTargetAtTime(musicVolume, now, 0.015);
      else musicGainNode.gain.value = musicVolume;
    }catch(e){ musicGainNode.gain.value = musicVolume; }
  }
  const slider = $('musicVolume');
  const label = $('musicVolumeLabel');
  const percent = Math.round(musicVolume * 100);
  if(slider && slider.value !== String(percent)) slider.value = String(percent);
  if(label) window.OMICS_I18N.setText(label,`${percent}%`);
}
function ensureAudiblePhoneMusicVolume(){
  // A prior slider value of 0% can make a successful phone unmute sound like it failed.
  // Only adjust on small-phone layouts and only when the student explicitly turns music on.
  if(!isPhoneAudioViewport()) return;
  if(!Number.isFinite(musicVolume) || musicVolume < 0.05){
    musicVolume = 0.35;
    saveMusicVolume();
  }
}
function prepareMusicForExplicitPlay({restart=false} = {}){
  const audio = bgMusicEl();
  if(!audio) return false;
  if(isPhoneAudioViewport()) ensureAudiblePhoneMusicVolume();
  if(state === 'game') useStoryMusic({restart});
  else useMenuMusic({restart});
  audio.defaultMuted = false;
  audio.muted = false;
  audio.autoplay = false;
  // On iPhone, prime the Web Audio gain while this direct Music-button tap is
  // still a user gesture. This is what makes the volume slider audible.
  ensureMusicGainFromGesture();
  applyMusicVolume();
  try { if(audio.readyState < 2) audio.load(); } catch(e) {}
  return true;
}
function setMusicVolume(value, {persist=true, fromGesture=false}={}){
  musicVolume = clampMusicVolume(value);
  // Do not create/resume iOS Web Audio from background screen changes. Create it
  // from the Music button or volume slider gesture, then keep it synced after that.
  if(shouldUseMusicGain() && (fromGesture || musicGainNode)) ensureMusicGainFromGesture();
  applyMusicVolume();
  if(persist) saveMusicVolume();
}
function initMusicControls(){
  loadMusicVolume();
  applyPhoneMusicPolicy();
  applyMusicVolume();

  const audio = bgMusicEl();
  if(audio && audio.dataset.playlistAdvanceReady !== '1'){
    audio.dataset.playlistAdvanceReady = '1';
    audio.addEventListener('ended', handleMusicEnded);
  }

  const slider = $('musicVolume');
  if(slider){
    const readSlider = ev => {
      const raw = Number(ev?.target?.value ?? slider.value);
      setMusicVolume((Number.isFinite(raw) ? raw : 0) / 100, {fromGesture:true});
      if(musicWanted && musicUnlocked) playBackgroundMusic({restart:false});
    };
    slider.addEventListener('input', readSlider);
    slider.addEventListener('change', readSlider);
    ['pointerdown','touchstart'].forEach(type=>{
      slider.addEventListener(type, ev => {
        ev.stopPropagation();
        ensureMusicGainFromGesture();
        applyMusicVolume();
      }, {passive:true});
    });
    ['pointermove','touchmove'].forEach(type=>{
      slider.addEventListener(type, ev => { ev.stopPropagation(); readSlider(ev); }, {passive:true});
    });
    ['pointerup','touchend','click'].forEach(type=>{
      slider.addEventListener(type, ev => { ev.stopPropagation(); readSlider(ev); }, {passive:true});
    });
  }
}
function musicTrackSources(track){
  if(!track) return [];
  if(Array.isArray(track.sources)) return track.sources.filter(Boolean);
  if(Array.isArray(track.tracks)) return track.tracks.filter(Boolean);
  return track.src ? [track.src] : [];
}
function musicTrackByKey(key){ return MUSIC_TRACKS[key] || MUSIC_TRACKS.default; }
function baseMusicKeyForStory(storyId){ return MUSIC_BY_STORY_ID[storyId] || 'default'; }
function trackForStory(storyId){ return musicTrackByKey(baseMusicKeyForStory(storyId)); }
function musicKeyForCurrentSegment(){
  const baseKey = baseMusicKeyForStory(STORY?.id);
  if(!player || !Array.isArray(STORY?.segments) || !world) return baseKey;
  const idx = clamp(Math.floor(Number(player.x || 0) / Math.max(1, world.stepWidth || 1)), 0, (STORY.segments.length || 1) - 1);
  const seg = STORY.segments[idx] || {};
  return seg.musicKey || seg.musicTrackKey || baseKey;
}
function trackForCurrentStoryContext(){
  return activeMusicOverrideKey ? musicTrackByKey(activeMusicOverrideKey) : musicTrackByKey(musicKeyForCurrentSegment());
}
function currentMusicTrackForState(){
  return state === 'game' ? trackForCurrentStoryContext() : MUSIC_TRACKS.default;
}
function activateMusicOverride(key, options={}){
  if(!key || !MUSIC_TRACKS[key]) return false;
  const switching = activeMusicOverrideKey !== key;
  activeMusicOverrideKey = key;
  applyMusicTrack(musicTrackByKey(key), {restart: options.restart === true || switching});
  if(musicUnlocked && musicWanted) playBackgroundMusic({restart:false});
  return true;
}
function clearMusicOverride(options={}){
  if(!activeMusicOverrideKey) return false;
  activeMusicOverrideKey = '';
  if(state === 'game'){
    useStoryMusic({restart: options.restart === true});
    if(musicUnlocked && musicWanted) playBackgroundMusic({restart:false});
  }
  return true;
}
function musicKeyForTourItem(item, scene=null){
  return scene?.tourMusicKey || scene?.musicKey || scene?.cinematicMusicKey || item?.tourMusicKey || item?.musicKey || item?.cinematicMusicKey || '';
}
function applyTourMusic(item, options={}, scene=null){
  const key = musicKeyForTourItem(item, scene);
  if(key){
    activateMusicOverride(key, options);
    return true;
  }
  if(activeMusicOverrideKey) clearMusicOverride({restart: options.restart === true});
  return false;
}
function refreshMusicAfterSegmentChange(){
  if(activeMusicOverrideKey || state !== 'game') return;
  useStoryMusic({restart:false});
  if(musicUnlocked && musicWanted) playBackgroundMusic({restart:false});
}
function applyMusicTrack(track, options={}){
  const audio = bgMusicEl();
  if(!audio || !track) return;

  const sources = musicTrackSources(track);
  if(!sources.length) return;

  const switchingTrackGroup = currentMusicKey !== track.key;
  if(switchingTrackGroup || options.restart === true){
    currentMusicTrackIndex = 0;
  }

  if(Number.isInteger(options.trackIndex)){
    currentMusicTrackIndex = Math.max(0, Math.min(options.trackIndex, sources.length - 1));
  }

  const src = sources[currentMusicTrackIndex] || sources[0];
  const attrSrc = audio.getAttribute('src') || '';
  const shouldChange = switchingTrackGroup || !attrSrc.includes(src);

  if(shouldChange){
    currentMusicKey = track.key;
    audio.setAttribute('src', src);
    try { audio.load(); } catch(e) {}
  }

  audio.loop = sources.length <= 1;
  setMusicVolume(musicVolume, {persist:false});

  if(options.restart || shouldChange){
    try { audio.currentTime = 0; } catch(e) {}
  }
}
function handleMusicEnded(){
  const audio = bgMusicEl();
  if(!audio || !musicWanted){
    updateMusicButton();
    return;
  }

  const track = currentMusicTrackForState();
  const sources = musicTrackSources(track);
  if(sources.length <= 1){
    updateMusicButton();
    return;
  }

  currentMusicTrackIndex = (currentMusicTrackIndex + 1) % sources.length;
  applyMusicTrack(track, {restart:true, trackIndex:currentMusicTrackIndex});
  audio.muted = false;
  ensureMusicGainFromGesture();
  resumeMusicAudioContext();

  const promise = audio.play();
  if(promise && typeof promise.then === 'function'){
    promise.then(()=>{ musicUnlocked = true; updateMusicButton(); }).catch(()=>{ updateMusicButton(); });
  } else {
    musicUnlocked = true;
    updateMusicButton();
  }
}
function useMenuMusic(options={}){ activeMusicOverrideKey = ''; applyMusicTrack(MUSIC_TRACKS.default, options); }
function useStoryMusic(options={}){ applyMusicTrack(trackForCurrentStoryContext(), options); }
function updateMusicButton(){
  const audio = bgMusicEl();
  if(!audio) return;
  if(!musicWanted) audio.muted = true;
  const playing = !!(musicWanted && !audio.paused && !audio.ended && !audio.muted);
  const muted = !musicWanted || audio.muted;
  const syncButton = (btn, compact=false)=>{
    if(!btn) return;
    btn.classList.toggle('isPlaying', playing);
    btn.classList.toggle('isMuted', muted);
    btn.setAttribute('aria-pressed', musicWanted && playing ? 'true' : 'false');
    if(compact){
      window.OMICS_I18N.setText(btn,muted ? 'Muted' : (playing ? '♫ Music' : '♪ Music'));
      btn.setAttribute('aria-label', window.OMICS_I18N.text(muted ? 'Unmute background music' : 'Mute background music'));
    } else {
      window.OMICS_I18N.setText(btn,muted ? 'Muted' : (playing ? '♫ Music' : '♪ Music'));
    }
  };
  syncButton($('musicToggle'), false);
  syncButton($('menuMuteToggle'), true);
  applyMusicVolume();
}
function playBackgroundMusic(options = {}){
  const audio = bgMusicEl();
  if(!audio || !musicWanted) return;
  applyMusicTrack(currentMusicTrackForState(), {restart:options.restart === true});
  audio.muted = false;
  ensureMusicGainFromGesture();
  resumeMusicAudioContext();
  applyMusicVolume();
  if(options.restart === true){
    try { audio.currentTime = 0; } catch(e) {}
  }
  const promise = audio.play();
  if(promise && typeof promise.then === 'function'){
    promise.then(()=>{ musicUnlocked = true; updateMusicButton(); }).catch(()=>{ updateMusicButton(); });
  } else {
    musicUnlocked = true;
    updateMusicButton();
  }
}
function startBackgroundMusicFromZero(){
  const audio = bgMusicEl();
  if(!audio || !musicWanted) return;
  playBackgroundMusic({restart:true});
}
function attemptAutoplayFromZero(){
  const audio = bgMusicEl();
  if(document.body.classList.contains('authLocked')) return;
  if(isPhoneAudioViewport()) return;
  if(!audio || !musicWanted || musicUnlocked) return;
  useMenuMusic({restart:true});
  audio.muted = false;
  try { audio.currentTime = 0; } catch(e) {}
  try { audio.load(); } catch(e) {}
  playBackgroundMusic({restart:false});
}
function pauseBackgroundMusic(){
  const audio = bgMusicEl();
  if(audio) audio.pause();
  updateMusicButton();
}
function toggleBackgroundMusic(){
  const audio = bgMusicEl();
  if(!audio) return;

  // Treat an enabled-but-paused phone track as something to retry, not as muted.
  // Once audio is genuinely playing/unlocked, the next tap mutes it.
  const isEnabledAndPlaying = musicWanted && !audio.muted && (!audio.paused || musicUnlocked);
  if(isEnabledAndPlaying){
    musicWanted = false;
    musicUnlocked = false;
    try { audio.pause(); } catch(e) {}
    audio.defaultMuted = true;
    audio.muted = true;
    savePhoneMusicPreference();
    updateMusicButton();
    return;
  }

  musicWanted = true;
  musicUnlocked = false;
  savePhoneMusicPreference();
  prepareMusicForExplicitPlay({restart:false});
  ensureMusicGainFromGesture();
  resumeMusicAudioContext();

  const promise = audio.play();
  if(promise && typeof promise.then === 'function'){
    promise.then(()=>{
      musicUnlocked = true;
      audio.defaultMuted = false;
      audio.muted = false;
      updateMusicButton();
    }).catch(err=>{
      musicUnlocked = false;
      // Keep the student's preference ON so a second direct tap can retry on iOS.
      console.warn('background music play was blocked', err);
      updateMusicButton();
    });
  } else {
    musicUnlocked = true;
    updateMusicButton();
  }
}
function unlockMusicFromGesture(ev){
  if(document.body.classList.contains('authLocked')) return;
  if(isPhoneAudioViewport()) return;
  if(ev?.target && isTextEntryTarget(ev.target)) return;
  if(ev?.target?.closest && ev.target.closest('#musicControls, #menuMuteToggle, .menuUtilityGroup')) return;
  if(!musicWanted || musicUnlocked) return;
  if(state === 'game') useStoryMusic({restart:true});
  else useMenuMusic({restart:true});
  ensureMusicGainFromGesture();
  resumeMusicAudioContext();
  startBackgroundMusicFromZero();
}
function unlockTabletMusicFromGesture(ev){
  if(!isTabletAudioViewport()) return;
  unlockMusicFromGesture(ev);
}


function clearMenuIntroTimers(){
  menuIntroTimers.forEach(t=>clearTimeout(t));
  menuIntroTimers = [];
  menuIntroRunning = false;
}
function runMenuIntro(){
  const screen = $('select');
  if(!screen) return;

  // If login is still required, do not spend/finish the first-load Stanford
  // Data Ocean intro behind the auth screen. body.authLocked can be added later
  // by authClient.js, so also check the actual auth state immediately.
  const authGateActive = authEnabled() && !authLoggedIn();
  if(authGateActive || document.body.classList.contains('authLocked')){
    clearMenuIntroTimers();
    screen.classList.remove('menuIntroDone','menuIntroReveal','menuIntroPhaseSponsor','menuIntroPhaseCopy');
    screen.classList.add('menuIntroPending','menuIntroPhaseImage');
    return;
  }

  setTimeout(()=>attemptAutoplayFromZero(), 60);

  // Auth/session refreshes can call showScreen('select') again while the
  // first-load intro is still playing. Do not clear those timers or jump
  // straight to the selector; let the active intro finish naturally.
  if(menuIntroRunning) return;

  clearMenuIntroTimers();
  if(menuIntroPlayed){
    screen.classList.remove('menuIntroPending','menuIntroReveal','menuIntroPhaseImage','menuIntroPhaseSponsor','menuIntroPhaseCopy');
    screen.classList.add('menuIntroDone');
    return;
  }

  menuIntroRunning = true;
  screen.classList.remove('menuIntroDone','menuIntroReveal','menuIntroPhaseSponsor','menuIntroPhaseCopy');
  screen.classList.add('menuIntroPending','menuIntroPhaseImage');
  // 0-4s: full, uncropped background only.
  menuIntroTimers.push(setTimeout(()=>{
    screen.classList.remove('menuIntroPhaseImage');
    screen.classList.add('menuIntroPhaseSponsor');
  }, 4000));
  // 4-7s: presented-by logo.
  menuIntroTimers.push(setTimeout(()=>{
    screen.classList.add('menuIntroReveal');
  }, 7000));
  // 7s+: selector components cascade onto the same background.
  menuIntroTimers.push(setTimeout(()=>{
    screen.classList.remove('menuIntroPending','menuIntroReveal','menuIntroPhaseImage','menuIntroPhaseSponsor','menuIntroPhaseCopy');
    screen.classList.add('menuIntroDone');
    menuIntroRunning = false;
    menuIntroPlayed = true;
  }, 9400));
}

function viewportSize(){
  const vv = window.visualViewport;
  const width = Math.round(vv?.width || window.innerWidth || document.documentElement.clientWidth || 1280);
  const height = Math.round(vv?.height || window.innerHeight || document.documentElement.clientHeight || 720);
  return { width, height };
}
function isTouchControlDevice(){
  return !!((navigator.maxTouchPoints || 0) > 0 || (window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches));
}
function isTabletFocusCapable(){
  const viewport = viewportSize();
  const minEdge = Math.min(viewport.width, viewport.height);
  const maxEdge = Math.max(viewport.width, viewport.height);
  return !!(isTouchControlDevice() && minEdge >= GAME_FOCUS_TABLET_MIN_EDGE && maxEdge >= 900);
}
function updateInputModeClasses(){
  const touch = isTouchControlDevice();
  document.body.classList.toggle('hasTouchControls', touch);
  document.body.classList.toggle('tabletFocusCapable', touch && isTabletFocusCapable());
}
function isPhoneCompactGameplay(){
  const viewport = viewportSize();
  const phonePortrait = viewport.width <= 600;
  const phoneLandscape = viewport.width <= 950 && viewport.height <= 560;
  return state === 'game' && isTouchControlDevice() && (phonePortrait || phoneLandscape);
}
function initResponsiveActionLayout(){
  if(responsiveActionLayout.initialized) return true;
  const btnRow = document.querySelector('#game .storySidePanel .btnRow');
  const utilityRow = document.querySelector('#game .storySidePanel .sideUtilityRow');
  const menu = $('mobileUtilityMenu');
  const tray = $('mobileUtilityTray');
  if(!btnRow || !utilityRow || !menu || !tray) return false;
  const btnSlot = document.createComment('btnRow original position');
  const utilitySlot = document.createComment('sideUtilityRow original position');
  btnRow.parentNode.insertBefore(btnSlot, btnRow);
  utilityRow.parentNode.insertBefore(utilitySlot, utilityRow);
  responsiveActionLayout.initialized = true;
  responsiveActionLayout.btnRow = btnRow;
  responsiveActionLayout.utilityRow = utilityRow;
  responsiveActionLayout.btnSlot = btnSlot;
  responsiveActionLayout.utilitySlot = utilitySlot;
  return true;
}
function placeAfter(marker, node){
  if(marker?.parentNode && node) marker.parentNode.insertBefore(node, marker.nextSibling);
}
function syncMobileUtilityMenuState(){
  const menu = $('mobileUtilityMenu');
  const toggle = $('mobileMenuToggle');
  const compact = isPhoneCompactGameplay();
  const open = !!(compact && menu && !menu.hidden && menu.open);
  document.body.classList.toggle('phoneMobileMenuOpen', open);
  if(toggle){
    toggle.setAttribute('aria-expanded', String(open));
    toggle.classList.toggle('active', open);
    const label = toggle.querySelector('span');
    const sub = toggle.querySelector('small');
    if(label) window.OMICS_I18N.setText(label,open ? 'Close' : 'Menu');
    if(sub) window.OMICS_I18N.setText(sub,open ? 'Hide' : 'Journal');
  }
}
function configureResponsiveActionLayout(){
  updateInputModeClasses();
  applyPhoneMusicPolicy();
  updateMusicButton();
  const compact = isPhoneCompactGameplay();
  document.body.classList.toggle('phoneCompactControls', compact);
  if(!initResponsiveActionLayout()) return;
  const menu = $('mobileUtilityMenu');
  const tray = $('mobileUtilityTray');
  if(!menu || !tray) return;
  if(compact){
    menu.hidden = false;
    if(responsiveActionLayout.btnRow.parentElement !== tray) tray.appendChild(responsiveActionLayout.btnRow);
    if(responsiveActionLayout.utilityRow.parentElement !== tray) tray.appendChild(responsiveActionLayout.utilityRow);
  } else {
    menu.open = false;
    menu.hidden = true;
    placeAfter(responsiveActionLayout.btnSlot, responsiveActionLayout.btnRow);
    placeAfter(responsiveActionLayout.utilitySlot, responsiveActionLayout.utilityRow);
  }
  syncMobileUtilityMenuState();
}
function focusGameplayCanvas(){
  if(state !== 'game' || modalOpen || !canvas) return;
  try { canvas.focus({preventScroll:true}); } catch(e) { try { canvas.focus(); } catch(_) {} }
}
function gameFocusMediaMatches(){
  try { return !window.matchMedia || window.matchMedia(GAME_FOCUS_MEDIA).matches; }
  catch(e){ return true; }
}
function gameFocusDesktopAllowed(){
  return state === 'game' && !!canvas && !isTouchControlDevice() && gameFocusMediaMatches();
}
function gameFocusTabletAllowed(){
  return state === 'game' && !!canvas && isTabletFocusCapable();
}
function gameFocusAllowed(){
  return gameFocusDesktopAllowed() || gameFocusTabletAllowed();
}
function gameFocusActive(){
  return document.body.classList.contains('gameFocusMode');
}
function updateGameFocusButton(){
  const btn = $('gameFocusToggle');
  if(!btn) return;
  const active = gameFocusActive();
  btn.hidden = !gameFocusAllowed();
  btn.setAttribute('aria-pressed', String(active));
  btn.setAttribute('aria-label', window.OMICS_I18N.text(active ? 'Exit focus mode' : 'Enter focus mode'));
  btn.title = window.OMICS_I18N.text(active ? 'Exit focus mode' : 'Focus mode');
  const icon = btn.querySelector('.gameFocusIcon');
  const label = btn.querySelector('.gameFocusLabel');
  if(icon) window.OMICS_I18N.setText(icon,active ? '↙' : '⛶');
  if(label) window.OMICS_I18N.setText(label,active ? 'Exit focus mode' : 'Focus mode');
}
function applyGameFocusMode(active){
  document.body.classList.toggle('gameFocusMode', !!active);
  updateGameFocusButton();
  scheduleGameplayFit();
  setTimeout(()=>{
    scheduleGameplayFit();
    focusGameplayCanvas();
  }, 80);
}
async function enterGameFocusMode(){
  if(!gameFocusAllowed()) return;
  applyGameFocusMode(true);
  try {
    if(gameFocusDesktopAllowed() && document.fullscreenEnabled && document.documentElement?.requestFullscreen && !document.fullscreenElement){
      await document.documentElement.requestFullscreen({navigationUI:'hide'});
      gameFocusModeNative = true;
    }
  } catch(e){
    gameFocusModeNative = false;
  }
  setTimeout(focusGameplayCanvas, 30);
}
async function exitGameFocusMode(){
  const wasActive = gameFocusActive();
  if(wasActive) applyGameFocusMode(false);
  try {
    if(gameFocusModeNative && document.fullscreenElement && document.exitFullscreen){
      await document.exitFullscreen();
    }
  } catch(e){}
  gameFocusModeNative = false;
  updateGameFocusButton();
  if(wasActive) setTimeout(focusGameplayCanvas, 60);
}
function toggleGameFocusMode(){
  if(gameFocusActive()) exitGameFocusMode();
  else enterGameFocusMode();
}
function reconcileGameFocusMode(){
  if(gameFocusActive() && !gameFocusAllowed()) exitGameFocusMode();
  else updateGameFocusButton();
}
function fitFrontierMenu(){
  const screen = $('select');
  const shell = document.querySelector('.frontierMenuShell');
  const inner = document.querySelector('.frontierMenuInner');
  if(!screen || !shell || !inner || state !== 'select') return;
  inner.style.setProperty('--menuScale', '1');
  const viewport = viewportSize();
  const viewportW = Math.max(320, viewport.width);
  const viewportH = Math.max(420, viewport.height);
  const sessionPad = document.body.classList.contains('authHasSession') && viewportW < 900 ? 34 : 0;
  const padX = viewportW < 900 ? 10 : 18;
  const padY = viewportH < 760 ? 8 + sessionPad : 14 + Math.min(sessionPad, 22);
  const rect = inner.getBoundingClientRect();
  const scaleW = (viewportW - padX * 2) / Math.max(1, rect.width);
  const scaleH = (viewportH - padY * 2) / Math.max(1, rect.height);
  const scale = Math.max(0.62, Math.min(1, scaleW, scaleH));
  inner.style.setProperty('--menuScale', scale.toFixed(3));
  shell.style.setProperty('--menuScale', scale.toFixed(3));
}
function scheduleMenuFit(){
  updateInputModeClasses();
  requestAnimationFrame(()=>{
    fitFrontierMenu();
    setTimeout(fitFrontierMenu, 80);
    setTimeout(fitFrontierMenu, 260);
  });
}
function fitGameplayScreen(){
  if(state !== 'game') return;
  updateInputModeClasses();
  const hud = document.querySelector('.hud');
  const viewport = viewportSize();
  const viewportW = Math.max(360, viewport.width);
  const viewportH = Math.max(500, viewport.height);
  const hudH = hud ? hud.getBoundingClientRect().height : 60;
  const sideH = Math.max(170, Math.min(280, viewportH * (isTouchControlDevice() ? 0.24 : 0.265)));
  const sessionPad = document.body.classList.contains('authHasSession') && viewportW < 900 ? 28 : 0;
  const chrome = (viewportH < 760 ? 28 : 38) + sessionPad;
  const maxByWidth = (viewportW - 24) * 9 / 16;
  const maxByHeight = viewportH - hudH - sideH - chrome;
  const canvasH = Math.max(260, Math.min(maxByWidth, maxByHeight, 650));
  document.documentElement.style.setProperty('--gameBottomH', `${Math.round(sideH)}px`);
  document.documentElement.style.setProperty('--gameCanvasH', `${Math.round(canvasH)}px`);
  configureResponsiveActionLayout();
}

function scheduleGameplayFit(){
  updateInputModeClasses();
  requestAnimationFrame(()=>{
    fitGameplayScreen();
    setTimeout(fitGameplayScreen, 80);
    setTimeout(fitGameplayScreen, 260);
  });
}

function showScreen(id){
  if(id !== 'game' && gameFocusActive()) exitGameFocusMode();
  ['storySelect','select','game','win'].forEach(s => { const el=$(s); if(el) el.style.display='none'; });
  const target=$(id);
  if(target) target.style.display='block';
  state=id;
  document.body.classList.toggle('inGame', id==='game');
  document.body.classList.toggle('frontierMenuMode', id==='select' || id==='storySelect');
  updateGameFocusButton();
  if(id === 'select'){
    useMenuMusic({restart:false});
    if(musicUnlocked && musicWanted) playBackgroundMusic({restart:false});
    scheduleMenuFit();
    runMenuIntro();
  } else clearMenuIntroTimers();
  if(id === 'game'){
    useStoryMusic({restart:false});
    if(musicUnlocked && musicWanted) playBackgroundMusic({restart:false});
    scheduleGameplayFit();
    setTimeout(focusGameplayCanvas, 80);
  } else {
    configureResponsiveActionLayout();
  }
}

function setFeedback(t){ feedbackText=t; const box = $('feedback'); if(box) window.OMICS_I18N.setText(box,t); }

function freshControlCoachState(){
  return {
    movedOnce:false,
    interactedOnce:false,
    firstMoveAt:0,
    followUntil:0,
    eWarningUntil:0,
    stuckNudgeUntil:0,
    bumpCount:0,
    lastBumpAt:0
  };
}
function resetControlCoach(){
  controlCoachState = freshControlCoachState();
}
function ensureControlCoach(){
  if(!controlCoachState) resetControlCoach();
  return controlCoachState;
}
function keyClusterHtml(type='arrow'){
  const keys = type === 'wasd' ? ['','W','','A','S','D'] : ['','↑','','←','↓','→'];
  const label = type === 'wasd' ? 'W A S D keys' : 'Arrow keys';
  return `<span class="keyCluster ${type === 'wasd' ? 'wasdKeyCluster' : 'arrowKeyCluster'}" aria-label="${label}">${keys.map(k=>k ? `<span class="kbd keyIconCap">${k}</span>` : '<span></span>').join('')}</span>`;
}
function movementControlsHtml(){
  return `<span class="movementControlsInline">${keyClusterHtml('arrow')}<span class="controlOr">or</span>${keyClusterHtml('wasd')}</span>`;
}
function temporaryControlFeedback(){
  const coach = ensureControlCoach();
  const now = Date.now();
  if(coach.eWarningUntil > now) return 'Move near a teacher, guide, or animal first. Then press E.';
  if(coach.stuckNudgeUntil > now) return 'Stuck? Press ↓ or S to step back onto the path.';
  return '';
}
function noteControlCoachMovement(input, moved, traveled){
  const coach = ensureControlCoach();
  const now = Date.now();
  if((moved || traveled > 0.05) && !coach.movedOnce){
    coach.movedOnce = true;
    coach.firstMoveAt = now;
    coach.followUntil = now + 9000;
  }
  if(input && !moved){
    coach.bumpCount = (now - coach.lastBumpAt < 900) ? coach.bumpCount + 1 : 1;
    coach.lastBumpAt = now;
    if(coach.bumpCount >= 5){
      coach.stuckNudgeUntil = now + 4200;
    }
  } else if(moved || !input){
    coach.bumpCount = 0;
  }
}
function drawControlKeyCap(label, x, y, w=32, h=28){
  fillRR(x, y, w, h, 8, 'rgba(255,255,255,.96)');
  strokeRR(x, y, w, h, 8, 'rgba(30,64,175,.34)', 1.5);
  ctx.fillStyle = '#172554';
  ctx.font = '900 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  window.OMICS_I18N.canvasText(ctx,"fillText",label, x + w/2, y + h/2 + 1);
}
function drawControlKeyCluster(type, x, y){
  const labels = type === 'wasd' ? ['W','A','S','D'] : ['↑','←','↓','→'];
  drawControlKeyCap(labels[0], x + 36, y);
  drawControlKeyCap(labels[1], x, y + 32);
  drawControlKeyCap(labels[2], x + 36, y + 32);
  drawControlKeyCap(labels[3], x + 72, y + 32);
}
function controlCoachMessage(){
  if(!player || modalOpen || isTouchControlDevice()) return null;
  const coach = ensureControlCoach();
  const now = Date.now();
  const near = nearestHotspot();
  if(coach.eWarningUntil > now){
    return {kind:'warn', title:'Move closer first', body:'Use arrow keys to stand near a teacher, then press E.', keys:'arrow'};
  }
  if(coach.stuckNudgeUntil > now){
    return {kind:'warn', title:'Stuck?', body:'Press ↓ or S to step back onto the path.', keys:'down'};
  }
  if(!coach.movedOnce){
    return {kind:'move', title:'Move with arrow keys', body:'Use ↑ ↓ ← → first. WASD also works.', keys:'both'};
  }
  if(near.item && near.d < CONTROL_COACH_NEAR_DISTANCE && !coach.interactedOnce){
    return {kind:'talk', title:'Now press E', body:'Stand close, then press E.', keys:'e'};
  }
  if(coach.followUntil > now && !coach.interactedOnce){
    return {kind:'path', title:'Follow the path', body:'Move right and down to the first teacher.', keys:'arrow'};
  }
  return null;
}


function storyById(id){ return STORIES.find(s => s.id === id) || STORIES[0] || STORY; }
function availableHeroes(){
  const storyHeroIds = STORY.heroIds || [];
  const filtered = HEROES.filter(h => storyHeroIds.includes(h.id) || (h.storyIds || []).includes(STORY.id));
  return filtered.length ? filtered : HEROES;
}
function heroAvailableForStory(heroRecord, story = STORY){
  if(!heroRecord || !story) return false;
  const storyHeroIds = story.heroIds || [];
  if(storyHeroIds.length) return storyHeroIds.includes(heroRecord.id);
  const ids = heroRecord.storyIds || [];
  return ids.includes(story.id);
}
const HERO_MENU_ORDER = ["sinbad","leila_dunes"];
const STORY_MENU_META = {
'statistics-visualization': {
    image:'assets/menu/story_statistics.png',
    featureImage:'assets/menu/highlights/story_feature_statistics.png',
    accent:'#3b82f6',
    eyebrow:'11 PANELS • 11 LESSONS',
    displayTitle:'STATISTICS AND VISUALIZATION',
    displaySubtitle:'Stats foundations to omics evidence',
    featureKicker:'Evidence Visual Lab',
    featureTitle:'Statistics\u00a0and Visualization',
    featureTitleLines:['Statistics\u00a0and','Visualization'],
    featureSubtitle:'Stats foundations to omics evidence',
    featureDescription:'Read the city through pictures: compare centers, spread, outliers, heatmaps, PCA, and evidence plots before the trail moves deeper into omics.',
    featureStats:[
      {value:'11', label:'Panels'},
      {value:'11', label:'Lessons'},
      {value:'Visual', label:'Evidence'}
    ],
    featureTags:['Charts as clues','Outlier spotting','Pattern literacy']
  }
};
function orderedMenuHeroes(){
  const orderMap = new Map(HERO_MENU_ORDER.map((id, idx)=>[id, idx]));
  return [...HEROES].sort((a,b)=>(orderMap.get(a.id) ?? 999) - (orderMap.get(b.id) ?? 999));
}
function menuStoryMeta(story){ return STORY_MENU_META[story?.id] || {}; }
function currentStoryLabel(){ return STORY.menuTitle || STORY.title || 'Selected story'; }
function storyLessonOrder(){ return STORY.lessonOrder || []; }
function lessonTotal(){ return storyLessonOrder().length || 1; }
function itemDone(id, kind='lesson'){
  return kind === 'discovered' ? storyState.discovered.has(id) : storyState.lessonPassed.has(id);
}
function storyFeatureStatsHtml(stats){
  return (Array.isArray(stats) ? stats : []).map(item=>`
    <span class="storyFeatureStat"><b>${escapeHtml(item.value)}</b><small>${escapeHtml(item.label)}</small></span>`).join('');
}
function storyFeatureTagsHtml(tags){
  return (Array.isArray(tags) ? tags : []).map(tag=>`<span class="storyFeatureTag">${escapeHtml(tag)}</span>`).join('');
}
function storyFeatureTitleHtml(meta, title){
  const lines = Array.isArray(meta?.featureTitleLines) && meta.featureTitleLines.length
    ? meta.featureTitleLines
    : [title];
  return lines.map(line=>`<span class="storyFeatureTitleLine">${escapeHtml(line)}</span>`).join('');
}
function renderStoryFeature(){
  const host = $('storyFeature');
  if(!host || !STORY) return;
  const meta = menuStoryMeta(STORY);
  const title = meta.featureTitle || meta.displayTitle || STORY.menuTitle || STORY.title || 'Selected game';
  const titleHtml = storyFeatureTitleHtml(meta, title);
  const subtitle = meta.featureSubtitle || meta.displaySubtitle || STORY.menuSubtitle || STORY.subtitle || '';
  const desc = meta.featureDescription || subtitle || 'Choose a hero below to begin this learning path.';
  const image = meta.featureImage || meta.image || '';
  const stats = meta.featureStats || [
    {value:(STORY.segments || []).length || '—', label:'Panels'},
    {value:(STORY.lessonOrder || []).length || '—', label:'Lessons'}
  ];
  const tags = meta.featureTags || [];
  host.style.setProperty('--featureAccent', meta.accent || '#f59e0b');
  host.setAttribute('data-story-id', STORY.id || '');
  host.innerHTML = window.OMICS_I18N.html(`
    <img class="storyFeatureArt" src="${escapeHtml(image)}" alt="${escapeHtml(title)} feature artwork">
    <div class="storyFeatureShade" aria-hidden="true"></div>
    <div class="storyFeatureContent">
      <div class="storyFeatureBadge"><span>${Math.max(1, STORIES.findIndex(s=>s.id === STORY.id) + 1)}</span>${escapeHtml(meta.featureKicker || 'Selected Game')}</div>
      <h2 class="storyFeatureTitle">${titleHtml}</h2>
      <p class="storyFeatureSubtitle">${escapeHtml(subtitle)}</p>
      <p class="storyFeatureDescription">${escapeHtml(desc)}</p>
      <div class="storyFeatureStats">${storyFeatureStatsHtml(stats)}</div>
      <div class="storyFeatureTags">${storyFeatureTagsHtml(tags)}</div>
      <button class="storyFeatureCta" type="button" data-story-feature-next>Choose hero below <span>›</span></button>
    </div>`);
  const nextBtn = host.querySelector('[data-story-feature-next]');
  if(nextBtn){
    nextBtn.onclick = ()=>{
      const firstAvailable = document.querySelector('.frontierHeroCard.available');
      if(firstAvailable && typeof firstAvailable.focus === 'function'){ try { firstAvailable.focus({preventScroll:true}); } catch(e){ firstAvailable.focus(); } }
      const heroBanner = document.querySelector('.stepBannerHero');
      if(heroBanner && typeof heroBanner.scrollIntoView === 'function'){
        try { heroBanner.scrollIntoView({behavior:'smooth', block:'center'}); } catch(e) {}
      }
    };
  }
}
function storyRailEl(){ return $('storyCards'); }
function updateStoryRailControls(){
  const rail = storyRailEl();
  const prev = $('storyRailPrev');
  const next = $('storyRailNext');
  if(!rail || !prev || !next) return;
  const canScroll = rail.scrollWidth > rail.clientWidth + 8;
  prev.classList.toggle('isHidden', !canScroll);
  next.classList.toggle('isHidden', !canScroll);
  prev.disabled = !canScroll || rail.scrollLeft <= 4;
  next.disabled = !canScroll || rail.scrollLeft >= rail.scrollWidth - rail.clientWidth - 4;
}
function ensureActiveStoryCardVisible(){
  const rail = storyRailEl();
  const active = rail?.querySelector('.frontierStoryCard.active');
  if(!rail || !active) return;
  requestAnimationFrame(()=>{
    try { active.scrollIntoView({behavior:'smooth', inline:'center', block:'nearest'}); } catch(e) {}
    setTimeout(updateStoryRailControls, 240);
  });
}
function initStoryRailControls(){
  const rail = storyRailEl();
  if(!rail || rail.dataset.railReady === '1') return;
  rail.dataset.railReady = '1';
  const scrollRail = dir => {
    const amount = Math.max(260, rail.clientWidth * 0.78);
    try { rail.scrollBy({left: dir * amount, behavior:'smooth'}); }
    catch(e){ rail.scrollLeft += dir * amount; }
    setTimeout(updateStoryRailControls, 240);
  };
  $('storyRailPrev')?.addEventListener('click', ev=>{ ev.preventDefault(); scrollRail(-1); });
  $('storyRailNext')?.addEventListener('click', ev=>{ ev.preventDefault(); scrollRail(1); });
  rail.addEventListener('scroll', updateStoryRailControls, {passive:true});
  window.addEventListener('resize', updateStoryRailControls);
  updateStoryRailControls();
}
function buildStoryCards(){
  const wrap = $('storyCards');
  if(!wrap) return;
  wrap.innerHTML = window.OMICS_I18N.html('');
  STORIES.forEach((story, idx)=>{
    const meta = menuStoryMeta(story);
    const btn = document.createElement('button');
    btn.className = 'storyCard frontierStoryCard';
    btn.dataset.id = story.id;
    const opsLock = storyOperationalLock(story.id);
    const locked = authEnabled() && authLoggedIn() && !authStoryAllowed(story.id);
    if(locked) btn.classList.add('locked');
    if(opsLock) btn.classList.add('opsLocked');
    btn.style.setProperty('--storyAccent', meta.accent || '#f59e0b');
    const cardImage = meta.image || meta.featureImage || '';
    const fallbackImage = meta.featureImage || cardImage;
    btn.innerHTML = window.OMICS_I18N.html(`
      <div class="storyCardNumber">${idx + 1}</div>
      <div class="storyCardPreview"><img src="${cardImage}" data-fallback-src="${fallbackImage}" alt="${story.menuTitle || story.title} preview"></div>
      <div class="storyCardCaption">
        <div class="storyCardEyebrow">${meta.eyebrow || `${(story.segments||[]).length} PANELS • ${(story.lessonOrder||[]).length} LESSONS`}</div>
        <div class="storyCardTitle">${meta.displayTitle || story.menuTitle || story.title}</div>
        <div class="storyCardText">${meta.displaySubtitle || story.menuSubtitle || story.subtitle || ''}</div>
      </div>
      <div class="storyCardHint">${opsLock ? 'Team updating' : (locked ? 'Unlock with code' : 'Choose Path')}</div>`);
    const previewImg = btn.querySelector('.storyCardPreview img');
    if(previewImg){
      previewImg.addEventListener('error', function(){
        const fallback = this.dataset.fallbackSrc;
        if(fallback && this.getAttribute('src') !== fallback){
          this.setAttribute('src', fallback);
        }
      }, {once:true});
    }
    btn.onclick = ()=>{
      if(opsLock) showStoryLockNotice(story.id, opsLock, 'opening');
      else if(locked) unlockStoryFromCard(story);
      else selectStory(story.id);
    };
    wrap.appendChild(btn);
  });
  initStoryRailControls();
  updateStoryCards();
  scheduleMenuFit();
}
function updateStoryCards(){
  document.querySelectorAll('.frontierStoryCard').forEach(card=>card.classList.toggle('active', card.dataset.id === STORY.id));
  const label = $('currentStoryLabel');
  if(label) window.OMICS_I18N.setText(label,currentStoryLabel());
  renderStoryFeature();
  ensureActiveStoryCardVisible();
  updateStoryRailControls();
}
window.returnToPathSelect = function(){
  setStoryReviewMode(false);
  stopTypewriter();
  pendingCinematicLesson = null;
  activeStoryIntroState = null;
  activeOfferTour = null;
  setModalOverlayState(false);
  player = null;
  storyState.completed = false;
  storyCompletionJustTriggered = false;
  const modalEl = $('modal');
  if(modalEl){
    modalEl.classList.remove('caseModal','offerModal','teachModal','dialoguePosterModal','gameManualModal','storyStartModal','alarmMode','tourModal','lessonModal','oceanLessonModal');
    modalEl.style.display = 'none';
  }
  buildRosterCards();
  updateSelect();
  updateStoryCards();
  showScreen('select');
};

window.reviewCompletedStory = function(){
  startGame({mode:'review'});
};

function selectStory(id){
  if(!requireStoryAccess(id, 'opening')) return;
  STORY = storyById(id);
  selectedStoryId = STORY.id;
  storyIndex = Math.max(0, STORIES.findIndex(s => s.id === STORY.id));
  const currentHero = orderedMenuHeroes()[heroIndex] || hero;
  const nextHero = heroAvailableForStory(currentHero, STORY) ? currentHero : (availableHeroes()[0] || orderedMenuHeroes()[0]);
  heroIndex = Math.max(0, orderedMenuHeroes().findIndex(h => h.id === nextHero?.id));
  hero = nextHero || HEROES[0];
  rebuildStoryGeometry();
  buildRosterCards();
  updateSelect();
  updateStoryCards();
  showScreen('select');
}

function phoneMenuHeroArtPreferred(){
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(max-width: 760px)').matches;
}
function menuDefaultHeroArt(heroMeta, defaultArt, hoverArt){
  // Keep the default/unselected hero artwork as the card baseline.
  // Touch phones still show hover/select artwork when a card is active/focused
  // through syncHeroCardFace(), so unselected and selected states remain distinct.
  return defaultArt;
}
function syncHeroCardFace(card){
  if(!card) return;
  const img = card.querySelector('img');
  if(!img) return;
  const defaultSrc = img.dataset.defaultSrc || img.getAttribute('src');
  const hoverSrc = img.dataset.hoverSrc || defaultSrc;
  const showHover = card.dataset.hovered === 'true' || (phoneMenuHeroArtPreferred() && card.classList.contains('active'));
  const nextSrc = showHover ? hoverSrc : defaultSrc;
  if(img.getAttribute('src') !== nextSrc) img.setAttribute('src', nextSrc);
  card.classList.toggle('hoverFace', showHover);
}
function buildRosterCards(){
  const wrap = $('rosterCards');
  if(!wrap) return;
  wrap.innerHTML=window.OMICS_I18N.html('');
  const roster = orderedMenuHeroes();
  roster.forEach((h,idx)=>{
    const available = heroAvailableForStory(h, STORY);
    let defaultArt = h.selectArt || h.portrait || `assets/select/${h.id}.png`;
    const hoverArt = h.hoverArt || defaultArt;
    defaultArt = menuDefaultHeroArt(h, defaultArt, hoverArt);
    const el = document.createElement('button');
    el.className = `heroCard frontierHeroCard ${available ? 'available' : 'locked'}`;
    el.dataset.id = h.id;
    el.dataset.index = idx;
    el.dataset.available = available ? 'true' : 'false';
    el.dataset.hovered = 'false';
    el.style.setProperty('--cardAccent', h.accent || '#2563eb');
    el.innerHTML = window.OMICS_I18N.html(`
      <div class="heroCardPlayerFlag"></div>
      <div class="heroSelectionFrame" aria-hidden="true">
        <span class="frameStar tl">★</span>
        <span class="frameStar tr">★</span>
        <span class="frameStar bl">★</span>
        <span class="frameStar br">★</span>
      </div>
      <div class="heroThumbPane frontierThumbPane"><img src="${defaultArt}" data-default-src="${defaultArt}" data-hover-src="${hoverArt}" alt="${h.name}"></div>
      <div class="frontierHeroName">${h.name}</div>
      <div class="frontierHeroRole">${h.role}</div>
      <div class="frontierHeroStatus">${available ? 'Available for this path' : 'Choose another path to unlock'}</div>`);
    const setHovered = (value)=>{
      el.dataset.hovered = value ? 'true' : 'false';
      syncHeroCardFace(el);
    };
    el.addEventListener('mouseenter', ()=>setHovered(true));
    el.addEventListener('mouseleave', ()=>setHovered(false));
    el.addEventListener('focus', ()=>setHovered(true));
    el.addEventListener('blur', ()=>setHovered(false));
    el.onclick = ()=>{
      if(!available){
        const summary = $('menuSelectionSummary');
        if(summary) window.OMICS_I18N.setText(summary,`${h.name} is not available for ${currentStoryLabel()}. Pick one of the glowing hero cards below.`);
        return;
      }
      heroIndex = idx;
      updateSelect();
    };
    wrap.appendChild(el);
    syncHeroCardFace(el);
  });
  scheduleMenuFit();
}

function updateSelect(){
  const roster = orderedMenuHeroes();
  if(heroIndex >= roster.length) heroIndex = 0;
  hero = roster[heroIndex] || HEROES[0];
  if(!heroAvailableForStory(hero, STORY)){
    const fallback = availableHeroes()[0] || roster[0] || HEROES[0];
    heroIndex = Math.max(0, roster.findIndex(h=>h.id===fallback.id));
    hero = fallback;
  }
  document.querySelectorAll('.frontierHeroCard').forEach(card=>{
    const isActive = card.dataset.id === hero.id;
    const isAvailable = card.dataset.available === 'true';
    card.classList.toggle('active', isActive);
    card.classList.toggle('locked', !isAvailable);
    const flag = card.querySelector('.heroCardPlayerFlag');
    if(flag) window.OMICS_I18N.setText(flag,isActive ? '1P' : '');
    syncHeroCardFace(card);
  });
  document.documentElement.style.setProperty('--heroAccent', hero.accent || '#2563eb');
  const portraitSrc = hero.portrait || hero.selectArt;
  if($('heroName')) window.OMICS_I18N.setText($('heroName'),hero.name);
  if($('heroRole')) window.OMICS_I18N.setText($('heroRole'),hero.role);
  if($('heroPortrait')){
    $('heroPortrait').src = portraitSrc;
    $('heroPortrait').alt = window.OMICS_I18N.text(`${hero.name} hero art`);
  }
  if($('heroFocusPill')) window.OMICS_I18N.setText($('heroFocusPill'),`${currentStoryLabel()} • selected character`);
  const shortDesc = ((hero.desc || '').split('. ')[0] || hero.desc || '').trim();
  if($('heroDesc')) $('heroDesc').innerHTML = window.OMICS_I18N.html(`<div class="heroQuickBlurb">${shortDesc}${shortDesc && !shortDesc.endsWith('.') ? '.' : ''}</div>${hero.catchphrase ? `<div class="heroCatchphrase">${hero.catchphrase}</div>` : ''}`);
  if($('heroHighlights')) $('heroHighlights').innerHTML = window.OMICS_I18N.html(`
    <span class="heroHighlight">${hero.focus || 'Lead character'}</span>
    <span class="heroHighlight">${heroPrimarySpecialty(hero)}</span>
    <span class="heroHighlight">${((hero.storyIds||[]).length > 1) ? 'Multi-story hero' : 'Story specialist'}</span>`);
  const achievementBox = $('heroAchievements');
  if(achievementBox){
    const achievements = (Array.isArray(hero.achievements) ? hero.achievements : []).slice(0,2);
    achievementBox.innerHTML = window.OMICS_I18N.html(`<div class="heroSectionTitle">Known for</div>${achievements.map(item=>`<div class="achievementItem compact">★ ${item}</div>`).join('')}`);
  }
  const box = $('heroStats');
  if(box){
    const strongest = Object.entries(hero.stats || {})
      .filter(([k])=>k !== 'Speed')
      .sort((a,b)=>b[1]-a[1])
      .slice(0,3);
    box.innerHTML = window.OMICS_I18N.html(`<div class="heroSectionTitle">Play style</div><div class="heroTraitStrip">${strongest.map(([k,v])=>`<span class="traitPill">${k.replace('_',' ')} ${'★'.repeat(Math.max(1, Math.round(v)))}</span>`).join('')}</div>`);
  }
  const summary = $('menuSelectionSummary');
  if(summary){
    summary.innerHTML = window.OMICS_I18N.html(`<span class="summaryPath">${currentStoryLabel()}</span><span class="summaryDot">•</span><span class="summaryHero">${hero.name}</span><span class="summaryRole">${hero.role}</span>`);
  }
  const startBtn = $('start');
  if(startBtn){
    const ready = heroAvailableForStory(hero, STORY);
    const opsLock = storyOperationalLock(STORY?.id);
    const progressStatus = ready ? savedStoryProgressStatus(STORY?.id) : 'new';
    const label = opsLock
      ? 'Story Temporarily Unavailable'
      : (progressStatus === 'completed' ? 'Review Story' : (progressStatus === 'in_progress' ? 'Continue Story' : 'Start Story'));
    window.OMICS_I18N.setText(startBtn,label);
    startBtn.dataset.mode = progressStatus === 'completed' ? 'review' : 'play';
    startBtn.dataset.locked = opsLock ? 'ops' : '';
    startBtn.classList.toggle('reviewReady', !opsLock && progressStatus === 'completed');
    startBtn.classList.toggle('continueReady', !opsLock && progressStatus === 'in_progress');
    startBtn.classList.toggle('opsLocked', !!opsLock);
    startBtn.disabled = !ready;
    startBtn.classList.toggle('disabled', !ready);
  }
  scheduleMenuFit();
}

function segmentBaseX(index){ return index * world.stepWidth; }
function storyHotspots(){
  const hotspots = (STORY.hotspots || []).map(h => ({
    ...h,
    wx: segmentBaseX(h.seg) + h.x * world.segmentWidth,
    wy: h.y * world.segmentHeight
  }));

  // Start-of-route game manual marker for Sinbad's house.
  // Kept here instead of the story config so it is a lightweight, reversible UI-only guide.
  if(STORY.id === 'statistics-visualization') {
    const manual = {
      id: 'game_manual',
      kind: 'manual',
      seg: 0,
      x: 0.46,
      y: 0.695,
      noteLift: 228,
      noteCenter: true,
      noteWidth: 430,
      icon: 'E',
      title: "Game Guide",
      prompt: 'E Read',
      quote: '“Start here: controls, lessons, checks, and the route goal.”',
      blurb: 'A quick game manual for movement, interaction, lesson sections, mini-checks, and quizzes before starting the route.',
      detail: 'Use this quick-start guide to explain the important teaching sections at the start of the game.'
    };
    hotspots.unshift({
      ...manual,
      wx: segmentBaseX(manual.seg) + manual.x * world.segmentWidth,
      wy: manual.y * world.segmentHeight
    });
  }

  return hotspots;
}
function storyForegrounds(){
  return (STORY.foregrounds || []).map(p => ({
    ...p,
    wx: segmentBaseX(p.seg) + p.x * world.segmentWidth,
    wy: p.y * world.segmentHeight
  }));
}
function laneRects(){
  const rects=[];
  (STORY.segments || []).forEach((seg,idx)=>{
    const bx = segmentBaseX(idx);
    (seg.lanes||[]).forEach(l=>{
      rects.push({x: bx + l.x*world.segmentWidth - 6, y: l.y*world.segmentHeight, w: l.w*world.segmentWidth + 12, h: l.h*world.segmentHeight});
    });
  });
  return rects;
}
function blockerRects(){
  const rects=[];
  (STORY.segments || []).forEach((seg,idx)=>{
    const bx = segmentBaseX(idx);
    (seg.blockers||[]).forEach(b=>{
      rects.push({x: bx + b.x*world.segmentWidth, y: b.y*world.segmentHeight, w: b.w*world.segmentWidth, h: b.h*world.segmentHeight});
    });
  });
  return rects;
}

let WORLD_LANES = [];
let WORLD_BLOCKERS = [];
let HOTSPOTS = [];
let FOREGROUNDS = [];
let AMBIENT_ACTORS = [];
let STAGE_ACTORS = [];

function placeActors(list){
  return (list || []).map(a => ({...a, wx: segmentBaseX(a.seg) + a.x * world.segmentWidth, wy: a.y * world.segmentHeight}));
}
function ambientActorSoundSrc(actor){
  return actor?.soundSrc || actor?.interactionSound || actor?.audioSrc || '';
}
function stageActorApproachSoundSrc(actor){
  return actor?.approachSoundSrc || actor?.guardSoundSrc || '';
}
function preloadAmbientSound(src){
  if(!src || ambientSoundCache.has(src)) return null;
  try{
    const audio = new Audio(src);
    audio.preload = 'auto';
    ambientSoundCache.set(src, audio);
    return audio;
  }catch(err){
    console.warn('ambient sound preload failed', src, err);
    return null;
  }
}
function preloadAmbientActorSounds(){
  (AMBIENT_ACTORS || []).forEach(actor => {
    const src = ambientActorSoundSrc(actor);
    if(src) preloadAmbientSound(src);
  });
}
function preloadStageActorSounds(){
  (STAGE_ACTORS || []).forEach(actor => {
    const src = stageActorApproachSoundSrc(actor);
    if(src) preloadAmbientSound(src);
  });
}
function rebuildStoryGeometry(){
  WORLD_LANES = laneRects();
  WORLD_BLOCKERS = blockerRects();
  HOTSPOTS = storyHotspots();
  FOREGROUNDS = storyForegrounds();
  AMBIENT_ACTORS = placeActors(STORY.ambientActors);
  STAGE_ACTORS = placeActors(STORY.stageActors);
  preloadAmbientActorSounds();
  preloadStageActorSounds();
}
rebuildStoryGeometry();

const HERO_WALK_INFO = {
sinbad: {frameCount:101, height:176, stridePx:107, leanGain:0.24, dustEvery:999, dustScale:0.88, interpolatePose:true, contactDust:true},
sinbad: {frameCount:5, height:176, stridePx:170, leanGain:0.04, dustEvery:999, dustScale:0.84, interpolatePose:false, contactDust:false},
leila_dunes: {frameCount:5, height:176, stridePx:170, leanGain:0.04, dustEvery:999, dustScale:0.84, interpolatePose:false, contactDust:false},
default: {frameCount:101, height:175, stridePx:107, leanGain:0.235, dustEvery:999, dustScale:0.88, interpolatePose:true, contactDust:true}
};

const DEFAULT_WALK_PHASES = [
  {frame:1, bob:0.001, rot:0.004, shadow:1.02},
  {frame:1, bob:0.003, rot:0.006, shadow:1.03},
  {frame:2, bob:0.006, rot:0.008, shadow:1.05},
  {frame:3, bob:0.004, rot:0.004, shadow:1.02},
  {frame:4, bob:-0.004, rot:0.000, shadow:0.98},
  {frame:5, bob:0.001, rot:-0.004, shadow:1.02},
  {frame:5, bob:0.003, rot:-0.006, shadow:1.03},
  {frame:6, bob:0.006, rot:-0.008, shadow:1.05},
  {frame:7, bob:0.004, rot:-0.004, shadow:1.02},
  {frame:8, bob:-0.004, rot:0.000, shadow:0.98}
];

const SINBAD_REFERENCE_WALK_PHASES = [
  // V88: 100-frame Sinbad walk cycle. Ultra-dense in-betweens for smoother motion and less robotic stepping.
  // More frames can help perceived smoothness, but only if the motion remains intentional; this pass preserves grounded footfalls while making the phase steps much finer.
  {frame:1, bob:0.0070, rot:0.0090, dx:-0.0120, dy:0.0050, sx:1.0100, sy:0.9900, shadow:1.1300, footfall:true},
  {frame:2, bob:0.0070, rot:0.0090, dx:-0.0119, dy:0.0050, sx:1.0099, sy:0.9901, shadow:1.1288},
  {frame:3, bob:0.0069, rot:0.0089, dx:-0.0117, dy:0.0049, sx:1.0096, sy:0.9904, shadow:1.1256},
  {frame:4, bob:0.0067, rot:0.0087, dx:-0.0114, dy:0.0047, sx:1.0091, sy:0.9909, shadow:1.1211},
  {frame:5, bob:0.0065, rot:0.0085, dx:-0.0111, dy:0.0045, sx:1.0086, sy:0.9914, shadow:1.1159},
  {frame:6, bob:0.0064, rot:0.0084, dx:-0.0107, dy:0.0044, sx:1.0081, sy:0.9919, shadow:1.1106},
  {frame:7, bob:0.0062, rot:0.0082, dx:-0.0104, dy:0.0042, sx:1.0076, sy:0.9924, shadow:1.1057},
  {frame:8, bob:0.0061, rot:0.0081, dx:-0.0101, dy:0.0041, sx:1.0072, sy:0.9928, shadow:1.1021},
  {frame:9, bob:0.0060, rot:0.0080, dx:-0.0100, dy:0.0040, sx:1.0070, sy:0.9930, shadow:1.1001},
  {frame:10, bob:0.0059, rot:0.0080, dx:-0.0099, dy:0.0040, sx:1.0069, sy:0.9931, shadow:1.0989},
  {frame:11, bob:0.0056, rot:0.0078, dx:-0.0096, dy:0.0038, sx:1.0065, sy:0.9935, shadow:1.0938},
  {frame:12, bob:0.0050, rot:0.0075, dx:-0.0090, dy:0.0035, sx:1.0058, sy:0.9942, shadow:1.0855},
  {frame:13, bob:0.0044, rot:0.0072, dx:-0.0084, dy:0.0032, sx:1.0049, sy:0.9951, shadow:1.0754},
  {frame:14, bob:0.0036, rot:0.0068, dx:-0.0076, dy:0.0028, sx:1.0041, sy:0.9959, shadow:1.0646},
  {frame:15, bob:0.0030, rot:0.0065, dx:-0.0070, dy:0.0025, sx:1.0032, sy:0.9968, shadow:1.0545},
  {frame:16, bob:0.0024, rot:0.0062, dx:-0.0064, dy:0.0022, sx:1.0025, sy:0.9975, shadow:1.0462},
  {frame:17, bob:0.0021, rot:0.0060, dx:-0.0061, dy:0.0020, sx:1.0021, sy:0.9979, shadow:1.0411},
  {frame:18, bob:0.0020, rot:0.0060, dx:-0.0060, dy:0.0020, sx:1.0020, sy:0.9980, shadow:1.0398},
  {frame:19, bob:0.0017, rot:0.0057, dx:-0.0057, dy:0.0018, sx:1.0017, sy:0.9983, shadow:1.0366},
  {frame:20, bob:0.0010, rot:0.0052, dx:-0.0050, dy:0.0014, sx:1.0010, sy:0.9990, shadow:1.0304},
  {frame:21, bob:0.0002, rot:0.0046, dx:-0.0042, dy:0.0009, sx:1.0002, sy:0.9998, shadow:1.0224},
  {frame:22, bob:-0.0006, rot:0.0039, dx:-0.0034, dy:0.0004, sx:0.9994, sy:1.0006, shadow:1.0135},
  {frame:23, bob:-0.0015, rot:0.0032, dx:-0.0025, dy:-0.0001, sx:0.9985, sy:1.0015, shadow:1.0048},
  {frame:24, bob:-0.0023, rot:0.0026, dx:-0.0017, dy:-0.0006, sx:0.9977, sy:1.0023, shadow:0.9973},
  {frame:25, bob:-0.0028, rot:0.0022, dx:-0.0012, dy:-0.0009, sx:0.9972, sy:1.0028, shadow:0.9920},
  {frame:26, bob:-0.0030, rot:0.0020, dx:-0.0010, dy:-0.0010, sx:0.9970, sy:1.0030, shadow:0.9900},
  {frame:27, bob:-0.0031, rot:0.0019, dx:-0.0008, dy:-0.0011, sx:0.9968, sy:1.0032, shadow:0.9884},
  {frame:28, bob:-0.0034, rot:0.0016, dx:-0.0001, dy:-0.0013, sx:0.9964, sy:1.0036, shadow:0.9842},
  {frame:29, bob:-0.0039, rot:0.0011, dx:0.0008, dy:-0.0016, sx:0.9958, sy:1.0042, shadow:0.9782},
  {frame:30, bob:-0.0044, rot:0.0006, dx:0.0018, dy:-0.0019, sx:0.9951, sy:1.0049, shadow:0.9712},
  {frame:31, bob:-0.0049, rot:0.0001, dx:0.0029, dy:-0.0023, sx:0.9944, sy:1.0056, shadow:0.9641},
  {frame:32, bob:-0.0054, rot:-0.0004, dx:0.0039, dy:-0.0026, sx:0.9938, sy:1.0062, shadow:0.9577},
  {frame:33, bob:-0.0058, rot:-0.0008, dx:0.0046, dy:-0.0029, sx:0.9933, sy:1.0067, shadow:0.9527},
  {frame:34, bob:-0.0060, rot:-0.0010, dx:0.0050, dy:-0.0030, sx:0.9930, sy:1.0070, shadow:0.9502},
  {frame:35, bob:-0.0060, rot:-0.0011, dx:0.0051, dy:-0.0030, sx:0.9931, sy:1.0069, shadow:0.9505},
  {frame:36, bob:-0.0058, rot:-0.0013, dx:0.0054, dy:-0.0029, sx:0.9934, sy:1.0066, shadow:0.9531},
  {frame:37, bob:-0.0055, rot:-0.0017, dx:0.0060, dy:-0.0028, sx:0.9940, sy:1.0060, shadow:0.9572},
  {frame:38, bob:-0.0052, rot:-0.0022, dx:0.0066, dy:-0.0026, sx:0.9946, sy:1.0054, shadow:0.9623},
  {frame:39, bob:-0.0048, rot:-0.0028, dx:0.0074, dy:-0.0024, sx:0.9954, sy:1.0046, shadow:0.9677},
  {frame:40, bob:-0.0045, rot:-0.0033, dx:0.0080, dy:-0.0022, sx:0.9960, sy:1.0040, shadow:0.9728},
  {frame:41, bob:-0.0042, rot:-0.0037, dx:0.0086, dy:-0.0021, sx:0.9966, sy:1.0034, shadow:0.9769},
  {frame:42, bob:-0.0040, rot:-0.0039, dx:0.0089, dy:-0.0020, sx:0.9969, sy:1.0031, shadow:0.9795},
  {frame:43, bob:-0.0039, rot:-0.0040, dx:0.0090, dy:-0.0020, sx:0.9971, sy:1.0029, shadow:0.9807},
  {frame:44, bob:-0.0032, rot:-0.0043, dx:0.0092, dy:-0.0015, sx:0.9979, sy:1.0021, shadow:0.9903},
  {frame:45, bob:-0.0019, rot:-0.0050, dx:0.0096, dy:-0.0007, sx:0.9995, sy:1.0005, shadow:1.0087},
  {frame:46, bob:-0.0001, rot:-0.0058, dx:0.0101, dy:0.0005, sx:1.0016, sy:0.9984, shadow:1.0328},
  {frame:47, bob:0.0018, rot:-0.0066, dx:0.0106, dy:0.0017, sx:1.0039, sy:0.9961, shadow:1.0595},
  {frame:48, bob:0.0037, rot:-0.0075, dx:0.0111, dy:0.0029, sx:1.0062, sy:0.9938, shadow:1.0857},
  {frame:49, bob:0.0054, rot:-0.0083, dx:0.0116, dy:0.0040, sx:1.0081, sy:0.9919, shadow:1.1082},
  {frame:50, bob:0.0066, rot:-0.0088, dx:0.0119, dy:0.0047, sx:1.0095, sy:0.9905, shadow:1.1240},
  {frame:51, bob:0.0070, rot:-0.0090, dx:0.0120, dy:0.0050, sx:1.0100, sy:0.9900, shadow:1.1300, footfall:true},
  {frame:52, bob:0.0070, rot:-0.0090, dx:0.0119, dy:0.0050, sx:1.0099, sy:0.9901, shadow:1.1288},
  {frame:53, bob:0.0069, rot:-0.0089, dx:0.0117, dy:0.0049, sx:1.0096, sy:0.9904, shadow:1.1256},
  {frame:54, bob:0.0067, rot:-0.0087, dx:0.0114, dy:0.0047, sx:1.0091, sy:0.9909, shadow:1.1211},
  {frame:55, bob:0.0065, rot:-0.0085, dx:0.0111, dy:0.0045, sx:1.0086, sy:0.9914, shadow:1.1159},
  {frame:56, bob:0.0064, rot:-0.0084, dx:0.0107, dy:0.0044, sx:1.0081, sy:0.9919, shadow:1.1106},
  {frame:57, bob:0.0062, rot:-0.0082, dx:0.0104, dy:0.0042, sx:1.0076, sy:0.9924, shadow:1.1057},
  {frame:58, bob:0.0061, rot:-0.0081, dx:0.0101, dy:0.0041, sx:1.0072, sy:0.9928, shadow:1.1021},
  {frame:59, bob:0.0060, rot:-0.0080, dx:0.0100, dy:0.0040, sx:1.0070, sy:0.9930, shadow:1.1001},
  {frame:60, bob:0.0059, rot:-0.0080, dx:0.0099, dy:0.0040, sx:1.0069, sy:0.9931, shadow:1.0989},
  {frame:61, bob:0.0056, rot:-0.0078, dx:0.0096, dy:0.0038, sx:1.0065, sy:0.9935, shadow:1.0938},
  {frame:62, bob:0.0050, rot:-0.0075, dx:0.0090, dy:0.0035, sx:1.0058, sy:0.9942, shadow:1.0855},
  {frame:63, bob:0.0044, rot:-0.0072, dx:0.0084, dy:0.0032, sx:1.0049, sy:0.9951, shadow:1.0754},
  {frame:64, bob:0.0036, rot:-0.0068, dx:0.0076, dy:0.0028, sx:1.0041, sy:0.9959, shadow:1.0646},
  {frame:65, bob:0.0030, rot:-0.0065, dx:0.0070, dy:0.0025, sx:1.0032, sy:0.9968, shadow:1.0545},
  {frame:66, bob:0.0024, rot:-0.0062, dx:0.0064, dy:0.0022, sx:1.0025, sy:0.9975, shadow:1.0462},
  {frame:67, bob:0.0021, rot:-0.0060, dx:0.0061, dy:0.0020, sx:1.0021, sy:0.9979, shadow:1.0411},
  {frame:68, bob:0.0020, rot:-0.0060, dx:0.0060, dy:0.0020, sx:1.0020, sy:0.9980, shadow:1.0398},
  {frame:69, bob:0.0017, rot:-0.0057, dx:0.0057, dy:0.0018, sx:1.0017, sy:0.9983, shadow:1.0366},
  {frame:70, bob:0.0010, rot:-0.0052, dx:0.0050, dy:0.0014, sx:1.0010, sy:0.9990, shadow:1.0304},
  {frame:71, bob:0.0002, rot:-0.0046, dx:0.0042, dy:0.0009, sx:1.0002, sy:0.9998, shadow:1.0224},
  {frame:72, bob:-0.0006, rot:-0.0039, dx:0.0034, dy:0.0004, sx:0.9994, sy:1.0006, shadow:1.0135},
  {frame:73, bob:-0.0015, rot:-0.0032, dx:0.0025, dy:-0.0001, sx:0.9985, sy:1.0015, shadow:1.0048},
  {frame:74, bob:-0.0023, rot:-0.0026, dx:0.0017, dy:-0.0006, sx:0.9977, sy:1.0023, shadow:0.9973},
  {frame:75, bob:-0.0028, rot:-0.0022, dx:0.0012, dy:-0.0009, sx:0.9972, sy:1.0028, shadow:0.9920},
  {frame:76, bob:-0.0030, rot:-0.0020, dx:0.0010, dy:-0.0010, sx:0.9970, sy:1.0030, shadow:0.9900},
  {frame:77, bob:-0.0031, rot:-0.0019, dx:0.0008, dy:-0.0011, sx:0.9968, sy:1.0032, shadow:0.9884},
  {frame:78, bob:-0.0034, rot:-0.0016, dx:0.0001, dy:-0.0013, sx:0.9964, sy:1.0036, shadow:0.9842},
  {frame:79, bob:-0.0039, rot:-0.0011, dx:-0.0008, dy:-0.0016, sx:0.9958, sy:1.0042, shadow:0.9782},
  {frame:80, bob:-0.0044, rot:-0.0006, dx:-0.0018, dy:-0.0019, sx:0.9951, sy:1.0049, shadow:0.9712},
  {frame:81, bob:-0.0049, rot:-0.0001, dx:-0.0029, dy:-0.0023, sx:0.9944, sy:1.0056, shadow:0.9641},
  {frame:82, bob:-0.0054, rot:0.0004, dx:-0.0039, dy:-0.0026, sx:0.9938, sy:1.0062, shadow:0.9577},
  {frame:83, bob:-0.0058, rot:0.0008, dx:-0.0046, dy:-0.0029, sx:0.9933, sy:1.0067, shadow:0.9527},
  {frame:84, bob:-0.0060, rot:0.0010, dx:-0.0050, dy:-0.0030, sx:0.9930, sy:1.0070, shadow:0.9502},
  {frame:85, bob:-0.0060, rot:0.0011, dx:-0.0051, dy:-0.0030, sx:0.9931, sy:1.0069, shadow:0.9505},
  {frame:86, bob:-0.0058, rot:0.0013, dx:-0.0054, dy:-0.0029, sx:0.9934, sy:1.0066, shadow:0.9531},
  {frame:87, bob:-0.0055, rot:0.0017, dx:-0.0060, dy:-0.0028, sx:0.9940, sy:1.0060, shadow:0.9572},
  {frame:88, bob:-0.0052, rot:0.0022, dx:-0.0066, dy:-0.0026, sx:0.9946, sy:1.0054, shadow:0.9623},
  {frame:89, bob:-0.0048, rot:0.0028, dx:-0.0074, dy:-0.0024, sx:0.9954, sy:1.0046, shadow:0.9677},
  {frame:90, bob:-0.0045, rot:0.0033, dx:-0.0080, dy:-0.0022, sx:0.9960, sy:1.0040, shadow:0.9728},
  {frame:91, bob:-0.0042, rot:0.0037, dx:-0.0086, dy:-0.0021, sx:0.9966, sy:1.0034, shadow:0.9769},
  {frame:92, bob:-0.0040, rot:0.0039, dx:-0.0089, dy:-0.0020, sx:0.9969, sy:1.0031, shadow:0.9795},
  {frame:93, bob:-0.0039, rot:0.0040, dx:-0.0090, dy:-0.0020, sx:0.9971, sy:1.0029, shadow:0.9807},
  {frame:94, bob:-0.0032, rot:0.0043, dx:-0.0092, dy:-0.0015, sx:0.9979, sy:1.0021, shadow:0.9903},
  {frame:95, bob:-0.0019, rot:0.0050, dx:-0.0096, dy:-0.0007, sx:0.9995, sy:1.0005, shadow:1.0087},
  {frame:96, bob:-0.0001, rot:0.0058, dx:-0.0101, dy:0.0005, sx:1.0016, sy:0.9984, shadow:1.0328},
  {frame:97, bob:0.0018, rot:0.0066, dx:-0.0106, dy:0.0017, sx:1.0039, sy:0.9961, shadow:1.0595},
  {frame:98, bob:0.0037, rot:0.0075, dx:-0.0111, dy:0.0029, sx:1.0062, sy:0.9938, shadow:1.0857},
  {frame:99, bob:0.0054, rot:0.0083, dx:-0.0116, dy:0.0040, sx:1.0081, sy:0.9919, shadow:1.1082},
  {frame:100, bob:0.0066, rot:0.0088, dx:-0.0119, dy:0.0047, sx:1.0095, sy:0.9905, shadow:1.1240}
];


const SINBAD_NATIVE_5_WALK_PHASES = [
  {frame:0, bob:0.000, rot:0.000, dx:0.000, dy:0.000, sx:1.000, sy:1.000, shadow:1.000},
  {frame:1, bob:0.001, rot:0.000, dx:0.000, dy:0.000, sx:1.000, sy:1.000, shadow:1.000},
  {frame:2, bob:0.000, rot:0.000, dx:0.000, dy:0.000, sx:1.000, sy:1.000, shadow:1.000},
  {frame:3, bob:0.001, rot:0.000, dx:0.000, dy:0.000, sx:1.000, sy:1.000, shadow:1.000},
  {frame:4, bob:0.000, rot:0.000, dx:0.000, dy:0.000, sx:1.000, sy:1.000, shadow:1.000},
  {frame:3, bob:0.001, rot:0.000, dx:0.000, dy:0.000, sx:1.000, sy:1.000, shadow:1.000},
  {frame:2, bob:0.000, rot:0.000, dx:0.000, dy:0.000, sx:1.000, sy:1.000, shadow:1.000},
  {frame:1, bob:0.001, rot:0.000, dx:0.000, dy:0.000, sx:1.000, sy:1.000, shadow:1.000}
];

function heroWalkInfo(){ return HERO_WALK_INFO[hero?.id] || HERO_WALK_INFO.default; }
function walkPhasesForHero(){ return ((hero?.frameCount || heroWalkInfo().frameCount) <= 5) ? SINBAD_NATIVE_5_WALK_PHASES : SINBAD_REFERENCE_WALK_PHASES; }

function ease01(t){ return t*t*(3 - 2*t); }
function lerpPoseValues(a,b,t){
  const e = ease01(t);
  return {
    bob: lerp(a.bob || 0, b.bob || 0, e),
    rot: lerp(a.rot || 0, b.rot || 0, e),
    dx: lerp(a.dx || 0, b.dx || 0, e),
    dy: lerp(a.dy || 0, b.dy || 0, e),
    sx: lerp(a.sx || 1, b.sx || 1, e),
    sy: lerp(a.sy || 1, b.sy || 1, e),
    shadow: lerp(a.shadow || 1, b.shadow || 1, e)
  };
}

function sampleWalkPose(){
  if(!player) return {frame:0,bob:0,rot:0,shadow:1,idle:true,phaseIndex:-1};
  const speed = Math.hypot(player?.vx||0, player?.vy||0);
  const moving = speed > 0.05 && (player.walkDistance||0) > 0;
  if(!moving) return {frame:0,bob:0,rot:0,shadow:1,idle:true,phaseIndex:-1};
  const info = heroWalkInfo();
  const phases = walkPhasesForHero();
  const phaseFloat = ((player.walkDistance || 0) / info.stridePx) * phases.length;
  const index = Math.floor(phaseFloat) % phases.length;
  const next = (index + 1) % phases.length;
  const t = phaseFloat - Math.floor(phaseFloat);
  const a = phases[index];
  const b = phases[next];
  const vals = info.interpolatePose ? lerpPoseValues(a, b, t) : {
    bob: a.bob || 0,
    rot: a.rot || 0,
    dx: a.dx || 0,
    dy: a.dy || 0,
    sx: a.sx || 1,
    sy: a.sy || 1,
    shadow: a.shadow || 1
  };
  return {
    frame: a.frame,
    nextFrame: a.frame,
    blend: 0,
    bob: vals.bob,
    rot: vals.rot,
    dx: vals.dx,
    dy: vals.dy,
    sx: vals.sx,
    sy: vals.sy,
    shadow: vals.shadow,
    contact: !!a.contact,
    footfall: !!a.footfall,
    phaseIndex: index,
    phaseT: t
  };
}

function currentSegmentIndex(){ return clamp(Math.floor(player.x / world.stepWidth), 0, ((STORY.segments || []).length || 1)-1); }
function currentSegment(){ return (STORY.segments || [])[currentSegmentIndex()] || {label:'Story', subtitle:'', bg:''}; }
function segmentViewIsIsolated(index = currentSegmentIndex()){
  const seg = (STORY.segments || [])[clamp(index, 0, ((STORY.segments || []).length || 1)-1)] || {};
  return !!(seg.isolateView || seg.cameraLockMode === 'segment');
}
function segmentCameraX(index = currentSegmentIndex()){
  return clamp(segmentBaseX(index), 0, Math.max(0, world.width - canvas.width));
}
function segmentEdgeRule(index = currentSegmentIndex()){
  return (STORY.segments || [])[clamp(index, 0, ((STORY.segments || []).length || 1)-1)] || {};
}
function segmentEdgeMargin(seg){ return Math.max(24, Number(seg.edgeBlockMargin || 34)); }
function clampToSegmentInterior(index, x, margin=34){
  const start = segmentBaseX(index);
  const end = start + world.segmentWidth;
  return clamp(x, start + margin, end - margin);
}
function segmentEntryX(index, fromIndex){
  const seg = segmentEdgeRule(index);
  const local = fromIndex < index
    ? Number(seg.entryXFromLeft ?? seg.entryX ?? 0.10)
    : fromIndex > index
      ? Number(seg.entryXFromRight ?? seg.entryX ?? 0.90)
      : Number(seg.entryX ?? 0.10);
  const margin = segmentEdgeMargin(seg);
  return clampToSegmentInterior(index, segmentBaseX(index) + clamp(local, 0.03, 0.97) * world.segmentWidth, margin);
}
function sanitizeSegmentEdgePosition(reason=''){
  if(!player || !STORY || !Array.isArray(STORY.segments)) return false;
  const idx = currentSegmentIndex();
  const seg = segmentEdgeRule(idx);
  const margin = segmentEdgeMargin(seg);
  const start = segmentBaseX(idx);
  const end = start + world.segmentWidth;
  let changed = false;
  if(reason === 'resume' && (seg.snapOnEnterFromLeft || seg.snapOnResume) && player.x < start + margin){
    player.x = segmentEntryX(idx, idx - 1);
    changed = true;
  }
  if(seg.blockLeftExit && player.x < start + margin){ player.x = start + margin + 2; changed = true; }
  if(seg.blockRightExit && player.x > end - margin){ player.x = end - margin - 2; changed = true; }
  if(changed){
    player.y = laneBiasedY(player.x, Number(seg.entryLaneBias ?? STORY.startLaneBias ?? 0.56));
    player.renderX = player.x;
    player.renderY = player.y;
    player.vx = 0;
    player.vy = 0;
    cameraTarget = segmentViewIsIsolated(idx) ? segmentCameraX(idx) : clamp(player.x - canvas.width*0.36, 0, Math.max(0, world.width - canvas.width));
    cameraX = cameraTarget;
  }
  return changed;
}
function handleSegmentEntry(prevSeg, nextSeg){
  if(!player || prevSeg === nextSeg) return false;
  const seg = segmentEdgeRule(nextSeg);
  if(!seg.snapOnEnterFromLeft && !seg.snapOnEnterFromRight && !seg.snapOnEnter) return false;
  if(prevSeg < nextSeg && !(seg.snapOnEnterFromLeft || seg.snapOnEnter)) return false;
  if(prevSeg > nextSeg && !(seg.snapOnEnterFromRight || seg.snapOnEnter)) return false;
  player.x = segmentEntryX(nextSeg, prevSeg);
  player.y = laneBiasedY(player.x, Number(seg.entryLaneBias ?? STORY.startLaneBias ?? 0.56));
  player.renderX = player.x;
  player.renderY = player.y;
  player.vx = 0;
  player.vy = 0;
  player.walkDistance = 0;
  cameraTarget = segmentViewIsIsolated(nextSeg) ? segmentCameraX(nextSeg) : clamp(player.x - canvas.width*0.36, 0, Math.max(0, world.width - canvas.width));
  cameraX = cameraTarget;
  return true;
}
function pointInRect(x,y,r){ return x>=r.x && x<=r.x+r.w && y>=r.y && y<=r.y+r.h; }
function pointInLane(x,y){ return WORLD_LANES.some(l => pointInRect(x,y,l)); }
function pointInBlocker(x,y){ return WORLD_BLOCKERS.some(b => pointInRect(x,y,b)); }
function teacherFootY(h){ return (h.wy || 0) + (h.footOffset || 40); }
function teacherBoundaryRadiusX(h){ return h.boundaryRadiusX || h.boundaryRadius || 38; }
function teacherBoundaryRadiusY(h){ return h.boundaryRadiusY || 18; }
function pointInTeacherBoundary(x,y){
  return HOTSPOTS.some(h=>{
    if(h.kind !== 'teacher' || h.noBoundary) return false;
    const fx = h.wx;
    const fy = teacherFootY(h) - 2;
    const rx = teacherBoundaryRadiusX(h);
    const ry = teacherBoundaryRadiusY(h);
    const dx = (x - fx) / rx;
    const dy = (y - fy) / ry;
    return dx*dx + dy*dy < 1;
  });
}
function laneAtX(x){
  return WORLD_LANES.find(l => x>=l.x && x<=l.x+l.w) || WORLD_LANES[0];
}
function laneCenterY(x){
  const lane = laneAtX(x);
  return lane.y + lane.h*0.56;
}
function laneBiasedY(x, bias=0.56){
  const lane = laneAtX(x);
  return lane.y + lane.h * bias;
}

// Story 5 walkway migration safety: after the new composited panel backgrounds,
// some saved players may resume at the old Y coordinate. If a saved player starts
// outside the current panel's lane, snap their feet back onto the measured walkway.
function story5WalkwayRecoveryEnabled(){
  return STORY?.id === 'cancer-biology'
    && Array.isArray(STORY.segments)
    && STORY.segments.some(seg => String(seg?.bg || '').includes('story5_new_panels'));
}
function segmentLaneRectAtX(index, x){
  if(!Array.isArray(STORY?.segments) || !world) return null;
  const seg = STORY.segments[clamp(index, 0, STORY.segments.length - 1)] || {};
  const laneDefs = seg.lanes || [];
  if(!laneDefs.length) return null;
  const bx = segmentBaseX(index);
  const localX = (x - bx) / Math.max(1, world.segmentWidth);
  const def = laneDefs.find(l => localX >= Number(l.x || 0) - 0.025 && localX <= Number(l.x || 0) + Number(l.w || 0) + 0.025) || laneDefs[0];
  return {
    x: bx + Number(def.x || 0) * world.segmentWidth - 6,
    y: Number(def.y || 0) * world.segmentHeight,
    w: Number(def.w || 0) * world.segmentWidth + 12,
    h: Number(def.h || 0) * world.segmentHeight,
    def
  };
}
function snapPlayerToCurrentLane(reason='lane-recovery'){
  if(!story5WalkwayRecoveryEnabled() || !player || !world) return false;
  const segCount = (STORY.segments || []).length || 1;
  const idx = clamp(Math.floor(Number(player.x || 0) / Math.max(1, world.stepWidth)), 0, segCount - 1);
  const seg = segmentEdgeRule(idx);
  const margin = segmentEdgeMargin(seg) + 2;
  const start = segmentBaseX(idx);
  const end = start + world.segmentWidth;
  let nextX = clamp(Number.isFinite(player.x) ? player.x : start + world.segmentWidth * (STORY.startX ?? 0.08), start + margin, end - margin);
  const lane = segmentLaneRectAtX(idx, nextX);
  if(!lane) return false;
  const bias = clamp(Number(seg.entryLaneBias ?? STORY.startLaneBias ?? 0.56), 0.15, 0.85);
  const pad = Math.min(12, lane.h * 0.18);
  const minY = lane.y + pad;
  const maxY = lane.y + lane.h - pad;
  let nextY = Number.isFinite(player.y) ? player.y : lane.y + lane.h * bias;
  let changed = false;
  if(nextX !== player.x){ changed = true; }
  if(nextY < minY || nextY > maxY || !pointInRect(nextX, nextY, lane) || pointInBlocker(nextX, nextY)){
    nextY = lane.y + lane.h * bias;
    changed = true;
  }
  if(!changed) return false;
  player.x = nextX;
  player.y = nextY;
  player.renderX = nextX;
  player.renderY = nextY;
  player.vx = 0;
  player.vy = 0;
  player.walkDistance = 0;
  // If the snapped point lands under a teacher, use the existing teacher-clear
  // routine, then guarantee the resulting Y still belongs to the lane.
  if(pointInTeacherBoundary(player.x, player.y)){
    nudgePlayerClearOfTeacher(reason);
    const laneAfterNudge = segmentLaneRectAtX(currentSegmentIndex(), player.x);
    if(laneAfterNudge && !pointInRect(player.x, player.y, laneAfterNudge)){
      player.y = laneAfterNudge.y + laneAfterNudge.h * bias;
      player.renderY = player.y;
    }
  }
  cameraTarget = segmentViewIsIsolated(idx) ? segmentCameraX(idx) : clamp(player.x - canvas.width*0.36, 0, Math.max(0, world.width - canvas.width));
  cameraX = cameraTarget;
  console.info(`Story 5 walkway recovery snapped player to lane (${reason}).`, {segment:idx, x:player.x, y:player.y});
  return true;
}

function playerSpriteHiddenForCurrentSegment(){
  if(!player || !STORY || !Array.isArray(STORY.hidePlayerSpriteSegments)) return false;
  return STORY.hidePlayerSpriteSegments.includes(currentSegmentIndex());
}

function storyPortalTargetX(item){
  const seg = clamp(Number(item.targetSeg ?? item.seg ?? currentSegmentIndex()), 0, ((STORY.segments || []).length || 1) - 1);
  const localX = clamp(Number(item.targetX ?? 0.08), 0.02, 0.98);
  return segmentBaseX(seg) + localX * world.segmentWidth;
}

function openStoryPortal(item){
  if(!item || portalTransitionBusy || !player) return;
  portalTransitionBusy = true;
  const targetSeg = clamp(Number(item.targetSeg ?? currentSegmentIndex()), 0, ((STORY.segments || []).length || 1) - 1);
  const targetX = storyPortalTargetX(item);
  const title = item.transitionTitle || item.title || 'Moving through the tunnel';
  const subtitle = item.transitionSubtitle || item.blurb || 'Transitioning to the next Body City district.';
  setFeedback(title);
  saveProgressEvent('portal_transition', {portalId:item.id, fromSegment:currentSegmentIndex(), toSegment:targetSeg});

  const overlay = document.createElement('div');
  overlay.className = 'storyPortalTransition cancerPortalTransition';
  overlay.innerHTML = window.OMICS_I18N.html(`<div class="portalTransitionCard"><div class="portalTransitionPulse">✦</div><div class="portalTransitionTitle">${escapeHtml(title)}</div><div class="portalTransitionSubtitle">${escapeHtml(subtitle)}</div></div>`);
  document.body.appendChild(overlay);
  requestAnimationFrame(()=>overlay.classList.add('active'));

  setTimeout(()=>{
    player.x = targetX;
    player.y = laneBiasedY(player.x, Number(item.targetLaneBias ?? 0.56));
    player.renderX = player.x;
    player.renderY = player.y;
    player.vx = 0;
    player.vy = 0;
    player.walkDistance = 0;
    if(segmentViewIsIsolated(targetSeg)){
      cameraTarget = segmentCameraX(targetSeg);
    } else {
      cameraTarget = clamp(player.x - canvas.width * 0.32, 0, world.width - canvas.width);
    }
    cameraX = cameraTarget;
    updateHud();
    updateObjectiveCard();
    renderProgress();
    overlay.classList.add('leaving');
  }, 680);

  setTimeout(()=>{
    overlay.remove();
    portalTransitionBusy = false;
    setFeedback(targetSeg === 9 ? 'You entered Panel 10. Use the tunnel behind you to return if needed.' : 'You returned to Panel 9. Use the tunnel to enter the cancer district again.');
  }, 1380);
}

function drawHiddenPlayerMarker(){
  if(!player) return;
  const x = (player.renderX ?? player.x) - cameraX;
  const y = player.renderY ?? player.y;
  if(x < -60 || x > canvas.width + 60) return;
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = 'rgba(250,204,21,.78)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y - 1, 15, 5, 0, 0, Math.PI*2);
  ctx.stroke();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = 'rgba(250,204,21,.65)';
  ctx.beginPath();
  ctx.ellipse(x, y - 1, 15, 5, 0, 0, Math.PI*2);
  ctx.fill();
  ctx.restore();
}

function isWalkable(x,y){
  // The playable floor is defined only by the lane rectangles in STORY.segments.
  // V58 tightly clamps the feet to the paved passway band shown in the reference screenshots: not up onto the wall, not down toward the water.
  if(x < 48 || x > world.width - 48) return false;
  const segIdx = currentSegmentIndex();
  const seg = segmentEdgeRule(segIdx);
  const segStart = segmentBaseX(segIdx);
  const segEnd = segStart + world.segmentWidth;
  const edgeMargin = segmentEdgeMargin(seg);
  // v17: panel 9 behaves like an end panel and panel 10 like a start panel.
  // Only the explicitly blocked edge is closed. Other edges can still be used
  // for normal story movement, and the 9<->10 transition happens only via E.
  if(seg.blockLeftExit && x < segStart + edgeMargin) return false;
  if(seg.blockRightExit && x > segEnd - edgeMargin) return false;
  return pointInLane(x,y) && !pointInBlocker(x,y) && !pointInTeacherBoundary(x,y);
}

function tryMove(nx,ny){
  let moved = false;
  if(isWalkable(nx, player.y)){ player.x = nx; moved = true; }
  if(isWalkable(player.x, ny)){ player.y = ny; moved = true; }
  return moved;
}



function progressCount(){ return (STORY.checkpoints || []).filter(id => storyState.discovered.has(id) || storyState.lessonPassed.has(id)).length; }
function lessonCount(){ return storyLessonOrder().filter(id => storyState.lessonPassed.has(id)).length; }

function spawnFootDust(xBias = 0){
  if(!player) return;
  const s = perspAtY(player.y);
  const walkInfo = heroWalkInfo();
  const dustScale = walkInfo.dustScale || 1;
  const baseX = player.x + xBias * s * player.facing;
  const baseY = player.y + 8*s;
  dust.push({x:baseX,y:baseY,vx:-player.facing*(0.12+Math.random()*0.08),vy:-0.06-Math.random()*0.05,life:.34,size:(2.4+Math.random()*2.0)*s*dustScale});
  dust.push({x:baseX-player.facing*(1.6+Math.random()*2.4)*s,y:baseY+(Math.random()*1.2),vx:-player.facing*(0.06+Math.random()*0.05),vy:-0.03-Math.random()*0.03,life:.24,size:(1.4+Math.random()*1.4)*s*dustScale});
  if(dust.length>34) dust.splice(0, dust.length-34);
}

function updateHud(){
  const seg = currentSegment();
  window.OMICS_I18N.setText($('hudHero'),hero.name);
  window.OMICS_I18N.setText($('hudBuilding'),seg.label);
  window.OMICS_I18N.setText($('hudTokens'),academyScore());
  const total = lessonTotal();
  const solved = `${progressCount()}/${(STORY.checkpoints || []).length || total}`;
  window.OMICS_I18N.setText($('hudObjective'),storyState.completed ? `Training complete · Solved ${solved}` : `Lessons ${lessonCount()}/${total} · Solved ${solved} · ${academyScore()} pts`);
  window.OMICS_I18N.setText($('hudMystery'),solved);
  updateCaseFileButton();
}

let lastProgressFocusId = '';
let lastProgressFocusSeg = -1;
function progressEntries(){
  return STORY.progressLabels || storyLessonOrder().map(id => [id, lessonForId(id).title, 'lesson']);
}
function progressSegmentFor(id, index){
  const exact = (STORY.hotspots || []).find(h => h.id === id);
  if(exact) return Number(exact.seg || 0);
  if(id === STORY.finalLessonId) return Math.max(0, (STORY.segments || []).length - 1);
  const teacher = (STORY.hotspots || []).find(h => h.kind === 'teacher' && (h.id === id || h.lessonId === id));
  if(teacher) return Number(teacher.seg || 0);
  return index;
}
function currentProgressFocusId(){
  const entries = progressEntries();
  if(!entries.length) return '';
  if(!player || !world) return entries[0][0] || '';
  const seg = currentSegmentIndex();
  const mapped = entries.map(([id,label,kind='lesson'], index)=>({id,label,kind,index,seg:progressSegmentFor(id, index)}));
  const exact = mapped.find(entry => entry.seg === seg);
  if(exact) return exact.id;
  const next = mapped.find(entry => entry.seg > seg);
  if(next) return next.id;
  return mapped[mapped.length - 1].id;
}
function applyProgressFocus(scroll=false){
  const p = $('progress');
  if(!p) return;
  const focusId = currentProgressFocusId();
  if(!focusId) return;
  const badges = [...p.querySelectorAll('.badge')];
  let activeBadge = null;
  badges.forEach(badge => {
    const isCurrent = badge.dataset.progressId === focusId;
    badge.classList.toggle('current', isCurrent);
    if(isCurrent) activeBadge = badge;
  });
  if(activeBadge && (scroll || focusId !== lastProgressFocusId)){
    activeBadge.scrollIntoView({inline:'center', block:'nearest', behavior:'smooth'});
  }
  lastProgressFocusId = focusId;
  lastProgressFocusSeg = currentSegmentIndex();
}

let progressExpanded = false;
function progressCompactEligible(){
  if(typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(max-width: 1100px), (max-height: 760px), (hover: none) and (pointer: coarse)').matches;
}
function lessonModalIsOpen(){
  const modalEl = $('modal');
  return !!(modalEl && modalEl.style.display !== 'none' && modalEl.classList.contains('lessonModal'));
}
function updateProgressCompactState(){
  const compact = progressCompactEligible();
  const lessonOpen = lessonModalIsOpen();
  document.body.classList.toggle('progressCompactEligible', compact);
  document.body.classList.toggle('lessonModalProgressCompact', compact && lessonOpen);
  if(lessonOpen) progressExpanded = false;
  document.body.classList.toggle('progressExpanded', compact && progressExpanded && !lessonOpen);
  const panel = document.querySelector('.lessonProgressPanel');
  if(panel){
    panel.classList.toggle('progressExpanded', compact && progressExpanded && !lessonOpen);
    panel.setAttribute('aria-expanded', String(compact && progressExpanded && !lessonOpen));
    panel.setAttribute('aria-label', window.OMICS_I18N.text(`${lessonCount()} of ${lessonTotal()} lessons completed. ${compact ? 'Tap to show or hide progress details.' : 'Lesson progress.'}`));
    if(compact){
      panel.setAttribute('role', 'button');
      panel.tabIndex = 0;
    } else {
      panel.removeAttribute('role');
      panel.removeAttribute('tabindex');
    }
  }
}
function ensureProgressCompactToggle(){
  const panel = document.querySelector('.lessonProgressPanel');
  if(!panel || panel.dataset.progressToggleReady === '1') return;
  panel.dataset.progressToggleReady = '1';
  const toggle = (event)=>{
    if(!progressCompactEligible() || lessonModalIsOpen()) return;
    progressExpanded = !progressExpanded;
    updateProgressCompactState();
    event.preventDefault();
  };
  panel.addEventListener('click', toggle);
  panel.addEventListener('keydown', (event)=>{
    if(event.key === 'Enter' || event.key === ' '){
      toggle(event);
    }
  });
}
if(typeof window !== 'undefined'){
  window.addEventListener('resize', ()=>setTimeout(updateProgressCompactState, 60));
  window.addEventListener('orientationchange', ()=>setTimeout(updateProgressCompactState, 160));
}

function renderProgress(){
  const p = $('progress');
  if(!p) return;
  p.innerHTML=window.OMICS_I18N.html('');
  const labels = progressEntries();
  const focusId = currentProgressFocusId();
  labels.forEach(([id,label,kind='lesson'], index)=>{
    const d = document.createElement('div');
    const done = itemDone(id, kind);
    const current = id === focusId;
    d.className = 'badge' + (done ? ' done' : '') + (current ? ' current' : '');
    d.title = window.OMICS_I18N.text(`${index + 1}. ${label}`);
    d.dataset.progressId = id;
    d.setAttribute('aria-label', window.OMICS_I18N.text(`${index + 1}. ${label}${done ? ' complete' : ''}${current ? ', current stop' : ''}`));
    d.innerHTML = window.OMICS_I18N.html(`<span class="progressNode">${done ? '✓' : index + 1}</span>`);
    p.appendChild(d);
  });
  const summary = $('lessonProgressSummary');
  if(summary){
    const total = lessonTotal();
    window.OMICS_I18N.setText(summary,`${lessonCount()} / ${total} lessons completed`);
  }
  ensureProgressCompactToggle();
  updateProgressCompactState();
  applyProgressFocus(false);
}


function objectiveStepListFrom(target){
  if(!target || !target.closest) return null;
  if(target.classList && target.classList.contains('objectiveStepList')) return target;
  const list = target.closest('.objectiveStepList');
  if(list) return list;
  const card = target.closest('.objectiveCard');
  return card ? card.querySelector('.objectiveStepList') : null;
}
function objectiveCardFromTarget(target){
  if(!target || !target.closest) return null;
  if(target.classList && target.classList.contains('objectiveCard')) return target;
  return target.closest('.objectiveCard');
}
function objectiveScrollMax(el){
  if(!el) return 0;
  return Math.max(0, el.scrollHeight - el.clientHeight);
}
function objectiveListMaxScroll(list){
  return objectiveScrollMax(list);
}
function objectiveElementCanScroll(el, deltaY){
  const maxScroll = objectiveScrollMax(el);
  if(maxScroll <= 1) return false;
  if(!deltaY) return true;
  if(deltaY < 0) return el.scrollTop > 0;
  return el.scrollTop < maxScroll - 1;
}
function objectiveListCanScroll(list, deltaY){
  return objectiveElementCanScroll(list, deltaY);
}
function normalizeObjectiveDelta(event, fallbackHeight){
  let delta = Math.abs(event.deltaY || 0) >= Math.abs(event.deltaX || 0) ? (event.deltaY || 0) : (event.deltaX || 0);
  if(!delta) return 0;
  if(event.deltaMode === 1) delta *= 16;
  else if(event.deltaMode === 2) delta *= Math.max(120, fallbackHeight || 320);
  return delta;
}
function numericCssPx(value){
  const n = parseFloat(value);
  return Number.isFinite(n) ? n : 0;
}
function outerBlockSize(el){
  if(!el) return 0;
  const rect = el.getBoundingClientRect();
  const style = window.getComputedStyle ? getComputedStyle(el) : null;
  return rect.height + numericCssPx(style?.marginTop) + numericCssPx(style?.marginBottom);
}
function refreshObjectiveScrollSize(card){
  if(!card || !card.querySelector) return;
  const list = card.querySelector('.objectiveStepList');
  if(!list) return;
  const desc = card.querySelector('.objectiveDesc');
  const cardStyle = window.getComputedStyle ? getComputedStyle(card) : null;
  const innerHeight = card.clientHeight - numericCssPx(cardStyle?.paddingTop) - numericCssPx(cardStyle?.paddingBottom);
  if(!Number.isFinite(innerHeight) || innerHeight <= 0) return;
  let used = 0;
  Array.from(card.children || []).forEach(child=>{
    if(child !== desc) used += outerBlockSize(child);
  });
  if(desc){
    const descStyle = window.getComputedStyle ? getComputedStyle(desc) : null;
    const descChildren = Array.from(desc.children || []);
    descChildren.forEach(child=>{
      if(child !== list) used += outerBlockSize(child);
    });
    const gap = numericCssPx(descStyle?.rowGap || descStyle?.gap);
    if(gap && descChildren.length > 1) used += gap * (descChildren.length - 1);
  }
  const available = Math.max(72, Math.floor(innerHeight - used - 8));
  if(Number.isFinite(available) && available > 0){
    card.style.setProperty('--objectiveRouteMaxH', `${available}px`);
  }
  // Toggle a class after the browser has applied the size variable. This makes it
  // easier to style/debug the affordance without relying on hidden Mac scrollbars.
  const routeScrollable = objectiveScrollMax(list) > 1;
  const cardScrollable = objectiveScrollMax(card) > 1;
  card.classList.toggle('objectiveScrollable', routeScrollable || cardScrollable);
}
function objectivePrimaryScrollTarget(target){
  const card = objectiveCardFromTarget(target);
  const list = card ? card.querySelector('.objectiveStepList') : objectiveStepListFrom(target);
  if(list && objectiveScrollMax(list) > 1) return list;
  return card || list;
}
function scrollObjectiveElement(el, deltaY){
  if(!el || !objectiveElementCanScroll(el, deltaY)) return false;
  const maxScroll = objectiveScrollMax(el);
  const next = Math.max(0, Math.min(maxScroll, el.scrollTop + deltaY));
  if(Math.abs(next - el.scrollTop) < 0.5) return false;
  el.scrollTop = next;
  return true;
}
function scrollObjectiveList(list, deltaY){
  return scrollObjectiveElement(list, deltaY);
}
function scrollObjectiveWithin(card, deltaY){
  if(!card) return false;
  const route = card.querySelector('.objectiveStepList');
  if(route && scrollObjectiveElement(route, deltaY)) return true;
  return scrollObjectiveElement(card, deltaY);
}
function markObjectiveUserScrolled(card){
  if(card) card.dataset.objectiveUserScrolledAt = String(Date.now());
}
function objectiveUserScrolledRecently(card, withinMs = 2200){
  if(!card) return false;
  const last = Number(card.dataset.objectiveUserScrolledAt || 0);
  return Number.isFinite(last) && last > 0 && Date.now() - last < withinMs;
}
function objectiveScrollSnapshot(card){
  if(!card) return null;
  const list = card.querySelector ? card.querySelector('.objectiveStepList') : null;
  return {
    cardTop: card.scrollTop || 0,
    listTop: list ? (list.scrollTop || 0) : 0
  };
}
function restoreObjectiveScrollSnapshot(card, snapshot){
  if(!card || !snapshot) return;
  const apply = ()=>{
    refreshObjectiveScrollSize(card);
    card.scrollTop = Math.max(0, Math.min(objectiveScrollMax(card), snapshot.cardTop || 0));
    const list = card.querySelector ? card.querySelector('.objectiveStepList') : null;
    if(list) list.scrollTop = Math.max(0, Math.min(objectiveScrollMax(list), snapshot.listTop || 0));
  };
  apply();
  if(window.requestAnimationFrame) requestAnimationFrame(apply);
  else setTimeout(apply, 0);
}
function objectiveCardSignature(steps, nextIndex){
  return JSON.stringify({
    storyId: STORY?.id || '',
    title: STORY?.title || '',
    lesson: formatStoryText(STORY?.lesson || ''),
    nextIndex,
    steps: steps.map(step => [step.id || '', step.kind || 'lesson', step.text || '', itemDone(step.id, step.kind) ? 1 : 0])
  });
}
function handleObjectiveScrollKey(event){
  const card = objectiveCardFromTarget(event.target);
  if(!card) return false;
  refreshObjectiveScrollSize(card);
  const target = objectivePrimaryScrollTarget(event.target);
  if(!target || objectiveScrollMax(target) <= 1) return false;
  const key = event.key;
  let handled = true;
  let delta = 0;
  if(key === 'ArrowDown') delta = Math.max(24, Math.round(target.clientHeight * 0.18));
  else if(key === 'ArrowUp') delta = -Math.max(24, Math.round(target.clientHeight * 0.18));
  else if(key === 'PageDown') delta = Math.max(60, Math.round(target.clientHeight * 0.82));
  else if(key === 'PageUp') delta = -Math.max(60, Math.round(target.clientHeight * 0.82));
  else if(key === 'Home') target.scrollTop = 0;
  else if(key === 'End') target.scrollTop = objectiveScrollMax(target);
  else handled = false;
  if(!handled) return false;
  if(delta) scrollObjectiveElement(target, delta);
  markObjectiveUserScrolled(card);
  if(event.cancelable) event.preventDefault();
  event.stopPropagation();
  return true;
}
function wireObjectiveScroller(card){
  if(!card) return;
  card.tabIndex = 0;
  card.setAttribute('role', 'region');
  card.setAttribute('aria-label', window.OMICS_I18N.text('Current objective route. Use the mouse wheel, trackpad, touch swipe, Page Up, or Page Down to scroll the lesson list.'));
  const list = card.querySelector('.objectiveStepList');
  if(list){
    list.tabIndex = 0;
    list.setAttribute('aria-label', window.OMICS_I18N.text('Objective route list'));
  }
  refreshObjectiveScrollSize(card);
  if(card.dataset.objectiveScrollReady === '1') return;
  card.dataset.objectiveScrollReady = '1';
  const scheduleObjectiveSize = ()=>{
    if(window.requestAnimationFrame) requestAnimationFrame(()=>refreshObjectiveScrollSize(card));
    else setTimeout(()=>refreshObjectiveScrollSize(card), 0);
  };
  if(window.ResizeObserver){
    const observer = new ResizeObserver(scheduleObjectiveSize);
    observer.observe(card);
    card._objectiveResizeObserver = observer;
  }
  window.addEventListener('resize', scheduleObjectiveSize);
  if(window.visualViewport) window.visualViewport.addEventListener('resize', scheduleObjectiveSize);
  let touchY = null;
  const handleWheel = ev=>{
    refreshObjectiveScrollSize(card);
    const primaryDelta = normalizeObjectiveDelta(ev, card.clientHeight);
    if(!primaryDelta) return;
    if(scrollObjectiveWithin(card, primaryDelta)){
      markObjectiveUserScrolled(card);
      if(ev.cancelable) ev.preventDefault();
      ev.stopPropagation();
    }
  };
  // Capture catches trackpad/mouse-wheel events before nested layout/default-page
  // handling can swallow them. The same handler also works when the pointer is on
  // the card header or the "Next" line, not only directly on the list.
  card.addEventListener('wheel', handleWheel, {passive:false, capture:true});
  card.addEventListener('touchstart', ev=>{
    touchY = ev.touches && ev.touches.length === 1 ? ev.touches[0].clientY : null;
  }, {passive:true});
  card.addEventListener('touchmove', ev=>{
    if(touchY === null || !ev.touches || ev.touches.length !== 1) return;
    refreshObjectiveScrollSize(card);
    const nextY = ev.touches[0].clientY;
    const delta = touchY - nextY;
    if(scrollObjectiveWithin(card, delta)){
      markObjectiveUserScrolled(card);
      touchY = nextY;
      if(ev.cancelable) ev.preventDefault();
      ev.stopPropagation();
    }
  }, {passive:false, capture:true});
  card.addEventListener('touchend', ()=>{ touchY = null; }, {passive:true});
  card.addEventListener('touchcancel', ()=>{ touchY = null; }, {passive:true});
  card.addEventListener('pointerdown', ()=>markObjectiveUserScrolled(card), {passive:true});
}

function updateObjectiveCard(){
  const card = $('objectiveCard');
  if(!card) return;
  const rawSteps = (STORY.objectiveSteps || storyLessonOrder().map(id=>({id, kind:'lesson', text:lessonForId(id).title}))).map(step => ({
    id: step.id,
    kind: step.kind || 'lesson',
    text: formatStoryText(step.text || lessonForId(step.id)?.title || step.id || 'Continue the route')
  }));
  const nextIndex = rawSteps.findIndex(step => !itemDone(step.id, step.kind));
  const activeIndex = nextIndex >= 0 ? nextIndex : rawSteps.length - 1;
  const nextText = nextIndex >= 0 ? rawSteps[nextIndex].text : 'All story objectives are complete.';
  const signature = objectiveCardSignature(rawSteps, nextIndex);

  // updateObjectiveCard() is called from the gameplay loop, so rebuilding this
  // DOM on every frame resets native scrollTop and makes long routes appear to
  // snap back. Keep the existing DOM whenever the objective state has not
  // actually changed; just refresh the measured scroll affordance.
  if(card.dataset.objectiveSignature === signature && card.querySelector('.objectiveStepList')){
    wireObjectiveScroller(card);
    refreshObjectiveScrollSize(card);
    return;
  }

  const previousStoryId = card.dataset.objectiveStoryId || '';
  const previousScroll = objectiveScrollSnapshot(card);
  const userWasBrowsing = objectiveUserScrolledRecently(card);
  const stepsHtml = rawSteps.map((step, index)=>{
    const done = itemDone(step.id, step.kind);
    const current = !done && index === activeIndex;
    const icon = done ? '✓' : (current ? '➜' : '•');
    return `<div class="objectiveStep${done ? ' done' : ''}${current ? ' current' : ''}" role="listitem" data-objective-id="${escapeHtml(step.id || '')}"><span class="objectiveStepIcon">${icon}</span><span class="objectiveStepText">${escapeHtml(step.text)}</span></div>`;
  }).join('');
  card.innerHTML = window.OMICS_I18N.html(`<div class="small">Current objective</div><div class="name">${escapeHtml(STORY.title || 'Story')}</div><div class="desc objectiveDesc"><div class="objectiveIntro">${escapeHtml(formatStoryText(STORY.lesson || ''))}</div><div class="objectiveNow"><b>${nextIndex >= 0 ? 'Next:' : 'Done:'}</b> ${escapeHtml(nextText)}</div><div class="objectiveStepList" role="list" tabindex="0">${stepsHtml}</div></div>`);
  card.dataset.objectiveSignature = signature;
  card.dataset.objectiveStoryId = STORY?.id || '';
  wireObjectiveScroller(card);
  // The game screen can still be hidden when this renders during startGame().
  // Re-measure after the browser has applied the visible dashboard layout so
  // the Current Objective card has a native scroll area in every story.
  const refreshObjectiveLayout = ()=>refreshObjectiveScrollSize(card);
  if(window.requestAnimationFrame) requestAnimationFrame(refreshObjectiveLayout);
  setTimeout(refreshObjectiveLayout, 80);

  const current = card.querySelector('.objectiveStep.current');
  const storyChanged = previousStoryId !== (STORY?.id || '');
  const shouldAutoScrollCurrent = !!current && !userWasBrowsing && (storyChanged || card.dataset.objectiveAutoScrolledSignature !== signature);
  if(shouldAutoScrollCurrent){
    card.dataset.objectiveAutoScrolledSignature = signature;
    setTimeout(()=>{
      refreshObjectiveScrollSize(card);
      current.scrollIntoView({block:'nearest'});
    }, 0);
  } else {
    restoreObjectiveScrollSnapshot(card, previousScroll);
  }
}

function interactionReadyDistance(item){
  const custom = Number(item?.interactionRadius || item?.radius || 0);
  return Number.isFinite(custom) && custom > 0 ? custom : CONTROL_COACH_NEAR_DISTANCE;
}
function ambientActorDefaultTitle(actor){
  if(!actor) return 'Nearby animal';
  if(actor.title) return actor.title;
  const kind = String(actor.kind || '').toLowerCase();
  if(kind === 'camel') return 'Caravan Camel';
  if(kind === 'elephant') return 'Royal Elephant';
  if(kind === 'bird') return 'Toucan Lookout';
  return 'Nearby animal';
}
function ambientActorHotspot(actor){
  if(!actor) return null;
  return {
    id: actor.id,
    actorId: actor.id,
    kind: 'ambientAnimal',
    ambientKind: actor.kind || 'animal',
    wx: actor.wx + Number(actor.interactionDx || 0),
    wy: actor.wy + Number(actor.interactionDy || 0),
    title: ambientActorDefaultTitle(actor),
    blurb: actor.blurb || actor.description || 'Move close and listen.',
    prompt: actor.prompt || 'E Listen',
    actionVerb: actor.actionVerb || 'Listen',
    interactionRadius: actor.interactionRadius || CONTROL_COACH_NEAR_DISTANCE,
    soundSrc: ambientActorSoundSrc(actor),
    interactionText: actor.interactionText || actor.sayText || actor.response || ''
  };
}
function nearestAmbientActorHotspot(){
  let best = null;
  let bestD = 1e9;
  (AMBIENT_ACTORS || []).forEach(actor => {
    if(!actor || actor.interactive !== true) return;
    const item = ambientActorHotspot(actor);
    if(!item) return;
    const d = dist(player.x, player.y, item.wx, item.wy);
    if(d < bestD){ bestD = d; best = item; }
  });
  return best ? {item: best, d: bestD} : null;
}
function nearestHotspot(){
  let best = null;
  let bestD = 1e9;
  HOTSPOTS.forEach(h=>{
    const d = dist(player.x, player.y, h.wx, h.wy + 20);
    if(d < bestD){ bestD = d; best = h; }
  });
  const regular = {item: best, d: bestD};
  const animal = nearestAmbientActorHotspot();
  // Teachers, doors, portals, and other lesson markers keep priority when ready.
  // Animals become the active interaction only when no regular hotspot is already usable.
  if(regular.item && regular.d < interactionReadyDistance(regular.item)) return regular;
  if(animal && animal.d < interactionReadyDistance(animal.item)) return animal;
  return regular;
}

function hotspotActionVerb(item){
  if(!item) return 'Interact';
  if(missingHotspotRequiredLessons(item).length) return item.lockedActionVerb || 'Check';
  if(item.actionVerb) return String(item.actionVerb);
  const prompt = String(item.prompt || '').toLowerCase();
  if(item.kind === 'portal') return 'Open';
  if(item.kind === 'door') return 'Enter';
  if(item.kind === 'briefing') return 'Start';
  if(item.kind === 'posterCase') return 'Inspect';
  if(item.kind === 'offer') return 'Ride';
  if(item.kind === 'manual') return 'Guide';
  if(item.kind === 'ambientAnimal') return item.actionVerb || 'Listen';
  if(item.kind === 'station') return 'Inspect';
  if(item.kind === 'teacher') return prompt.includes('train') ? 'Learn' : 'Talk';
  return prompt.includes('enter') ? 'Enter' : 'Inspect';
}
function hotspotActionPhrase(item){
  if(!item) return 'interact';
  if(missingHotspotRequiredLessons(item).length) return item.lockedActionPhrase || 'check requirements';
  if(item.kind === 'portal') return 'use the tunnel';
  const verb = hotspotActionVerb(item).toLowerCase();
  if(verb === 'guide') return 'open the guide';
  return verb;
}
function hotspotKeyboardPrompt(item){
  return `Press E to ${hotspotActionPhrase(item)}`;
}
function missingHotspotRequiredLessons(item){
  const required = Array.isArray(item?.requiresLessons) ? item.requiresLessons.filter(Boolean).map(String) : [];
  if(!required.length) return [];
  const passed = storyState?.lessonPassed instanceof Set ? storyState.lessonPassed : new Set(storyState?.lessonPassed || []);
  return required.filter(id => !passed.has(id));
}
function requiredLessonIdsBeforeFinalChallenge(){
  const finalId = STORY?.finalLessonId || '';
  return storyLessonOrder().filter(id => id && id !== finalId);
}
function missingLessonsBeforeFinalChallenge(){
  const passed = storyState?.lessonPassed instanceof Set ? storyState.lessonPassed : new Set(storyState?.lessonPassed || []);
  return requiredLessonIdsBeforeFinalChallenge().filter(id => !passed.has(id));
}
function stageActorApproachSoundAllowed(actor){
  const src = stageActorApproachSoundSrc(actor);
  if(!actor || !src) return false;
  const condition = String(actor.approachSoundWhen || '').trim();
  if(condition === 'story1_before_final_quizzes'){
    return STORY?.id === 'statistics-visualization' && missingLessonsBeforeFinalChallenge().length > 0;
  }
  if(actor.approachSoundRequiresIncompleteFinalRoute){
    return missingLessonsBeforeFinalChallenge().length > 0;
  }
  return true;
}
function playStageActorApproachSound(actor){
  const src = stageActorApproachSoundSrc(actor);
  if(!src) return;
  let audio = ambientSoundCache.get(src);
  if(!audio) audio = preloadAmbientSound(src);
  if(!audio) return;
  try{
    audio.pause();
    audio.currentTime = 0;
    audio.volume = soundEffectVolume(actor.approachSoundVolume ?? actor.soundVolume ?? 0.5);
    const promise = audio.play();
    if(promise && typeof promise.catch === 'function') promise.catch(err => console.warn('stage actor approach sound was blocked', err));
  }catch(err){
    console.warn('stage actor approach sound failed', src, err);
  }
}
function playStory1GuardBlockedSound(){
  const guard = (STAGE_ACTORS || []).find(actor =>
    actor?.kind === 'guard' &&
    stageActorApproachSoundAllowed(actor) &&
    stageActorApproachSoundSrc(actor)
  );
  if(!guard) return;
  playStageActorApproachSound(guard);
}
function maybePlayStageActorApproachSounds(){
  if(state !== 'game' || !player || modalOpen) return;
  const now = Date.now();
  let best = null;
  let bestD = Infinity;
  (STAGE_ACTORS || []).forEach(actor => {
    if(!stageActorApproachSoundAllowed(actor)) return;
    const radius = Number(actor.approachSoundRadius || actor.interactionRadius || 220);
    if(!Number.isFinite(radius) || radius <= 0) return;
    const ax = actor.wx + Number(actor.approachSoundDx || actor.interactionDx || 0);
    const ay = actor.wy + Number(actor.approachSoundDy ?? 40);
    const d = dist(player.x, player.y, ax, ay);
    if(d > radius + 60) actor._approachSoundInside = false;
    if(d < radius && d < bestD){
      best = actor;
      bestD = d;
    }
  });
  if(!best || best._approachSoundInside) return;
  best._approachSoundInside = true;
  const cooldown = Number(best.approachSoundCooldownMs || 9000);
  if(best._lastApproachSoundAt && now - best._lastApproachSoundAt < cooldown) return;
  best._lastApproachSoundAt = now;
  playStageActorApproachSound(best);
}
function requiredLessonNames(ids){
  return (ids || []).map(id => lessonForId(id)?.title || id);
}
function checkpointLockIconForLesson(id){
  const icons = {
    mo_clinical_data:'🩺',
    mo_genomics:'🧬',
    mo_epigenetics:'🌿',
    mo_bulk_transcriptomics:'📝',
    mo_single_cell_rna:'🔬',
    mo_exposome:'🌦️',
    tp_proteomics:'⚙️',
    tp_metabolomics:'🔋',
    tp_microbiome:'🦠',
    tp_imaging:'🖼️',
    tp_wearables:'⌚'
  };
  return icons[id] || ' clue';
}
function showLockedHotspotMessage(item, missing=[]){
  const required = Array.isArray(item?.requiresLessons) ? item.requiresLessons.filter(Boolean).map(String) : [];
  const missingIds = (missing || []).filter(Boolean).map(String);
  const missingNames = requiredLessonNames(missingIds);
  const title = item?.lockedTitle || 'Checkpoint locked';
  const message = item?.lockedMessage || 'Complete the required lessons before opening this checkpoint.';
  const nextStep = item?.lockedNextStep || 'Finish the required lessons, then return to this checkpoint.';
  const total = required.length || missingIds.length || 1;
  const collected = Math.max(0, total - missingIds.length);
  const pct = clamp((collected / Math.max(1,total)) * 100, 0, 100);
  const missingCards = missingIds.length
    ? missingIds.map((id, idx) => {
        const lesson = lessonForId(id) || {};
        const label = missingNames[idx] || lesson.title || id;
        return `<div class="checkpointLockItem"><span class="checkpointLockItemIcon">${escapeHtml(checkpointLockIconForLesson(id))}</span><span>${escapeHtml(label)}</span></div>`;
      }).join('')
    : `<div class="checkpointLockItem complete"><span class="checkpointLockItemIcon">✅</span><span>All clues are ready. Try opening the tent again.</span></div>`;
  const content = `<section class="checkpointLockPanel" aria-label="Locked checkpoint details">
    <div class="checkpointLockTopline"><span>Story gate</span><b>${collected}/${total} clues collected</b></div>
    <div class="checkpointLockProgress" aria-hidden="true"><i style="width:${pct}%"></i></div>
    <div class="checkpointLockHint"><b>Next step:</b> ${escapeHtml(nextStep)}</div>
    ${missingIds.length ? `<div class="checkpointLockListTitle">Still needed</div>` : ''}
    <div class="checkpointLockList">${missingCards}</div>
  </section>`;
  saveProgressEvent('checkpoint_locked', {checkpointId:item?.id || null, missingLessons:missingIds});
  modal(title, message, content, '<button class="btn primary checkpointLockBtn" onclick="window.closeModal()">Keep exploring</button>', {icon:'🛖'});
  const modalEl = $('modal');
  if(modalEl) modalEl.classList.add('checkpointLockModal');
  setFeedback(message);
}
function updateActionButtons(item,d){
  const ready = !!(item && d < interactionReadyDistance(item));
  const verb = ready ? hotspotActionVerb(item) : 'Interact';
  const title = ready && item?.title ? ` ${item.title}` : '';
  const interactBtn = document.querySelector('#mobileControls [data-action="interact"]');
  if(interactBtn){
    const label = interactBtn.querySelector('.mobileInteractLabel');
    if(label) window.OMICS_I18N.setText(label,verb);
    else window.OMICS_I18N.setText(interactBtn,verb);
    interactBtn.dataset.ready = ready ? 'true' : 'false';
    interactBtn.setAttribute('aria-label', window.OMICS_I18N.text(ready ? `${verb}${title}` : 'Interact'));
    interactBtn.title = window.OMICS_I18N.text(ready ? `${verb}${title}` : 'Move closer to interact');
  }
  const sideBtn = $('talk');
  if(sideBtn){
    window.OMICS_I18N.setText(sideBtn,verb);
    sideBtn.setAttribute('aria-label', window.OMICS_I18N.text(ready ? `${verb}${title}` : 'Interact'));
  }
}
function updateNearbyCard(item,d){
  const near = $('nearbyCard');
  updateActionButtons(item,d);
  if(!near) return;
  if(!item){
    const prompt = escapeHtml(STORY.explorePrompt || 'Move right along the route to continue the story.');
    near.innerHTML = window.OMICS_I18N.html(`<div class="small">Nearby</div><div class="name">Keep exploring</div><div class="desc">${prompt}</div>`);
    return;
  }
  const ready = d < interactionReadyDistance(item);
  const title = escapeHtml(item.title || 'Nearby clue');
  const blurb = escapeHtml(item.blurb || 'Move closer to learn more.');
  const touchHint = `Tap ${hotspotActionVerb(item)} or press E`;
  const action = isTouchControlDevice() ? touchHint : hotspotKeyboardPrompt(item);
  near.innerHTML = window.OMICS_I18N.html(`<div class="small">Nearby</div><div class="name">${title}</div><div class="desc">${blurb}<br><br>${ready ? `<span class="hintTag">${escapeHtml(action)}</span>` : '<span class="hintTag">Walk closer</span>'}</div>`);
}

function stopTypewriter(){
  if(typewriterTimer){ clearTimeout(typewriterTimer); typewriterTimer = null; }
}
function setModalOverlayState(isOpen){
  modalOpen = !!isOpen;
  document.body.classList.toggle('modalOpen', !!isOpen);
  if(!isOpen && typeof clearVirtualKeys === 'function') clearVirtualKeys();
}

function modal(title,body,content,actions,avatar){
  stopTypewriter();
  $('modal').classList.remove('tomasCaseModal','caseImageModal','tomasStartModal','teamMailboxModal','storyLockModal','checkpointLockModal');
  const modalAvatarPane = $('modalAvatar');
  if(modalAvatarPane){
    modalAvatarPane.style.removeProperty('display');
    modalAvatarPane.style.removeProperty('visibility');
    modalAvatarPane.style.removeProperty('width');
    modalAvatarPane.style.removeProperty('padding');
    modalAvatarPane.style.removeProperty('margin');
  }
  const modalGridPane = $('modal')?.querySelector?.('.modalGrid');
  if(modalGridPane){
    modalGridPane.style.removeProperty('display');
    modalGridPane.style.removeProperty('grid-template-columns');
  }
  $('modalTitle').innerHTML = window.OMICS_I18N.html(title);
  $('modalBody').innerHTML = window.OMICS_I18N.html(body);
  $('modalContent').innerHTML = window.OMICS_I18N.html(content || '');
  $('modalActions').innerHTML = window.OMICS_I18N.html(actions || '');
  const av = $('modalAvatar');
  const avatarVisual = avatar && avatar.img
    ? `<div class="imgAvatar"><img src="${avatar.img}" alt="avatar"></div>`
    : `<div class="emojiAvatar">${avatar?.icon || '🧬'}</div>`;
  const avatarCaption = avatar && (avatar.name || avatar.role)
    ? `<div class="avatarCaption"><b>${escapeHtml(avatar.name || '')}</b>${avatar.role ? `<span>${escapeHtml(avatar.role)}</span>` : ''}</div>`
    : '';
  av.innerHTML = window.OMICS_I18N.html(avatarVisual + avatarCaption);
  $('modal').style.display = 'flex';
  setModalOverlayState(true);
  if(typeof updateProgressCompactState === 'function') updateProgressCompactState();
  setTimeout(()=>enhanceReadableImages($('modal')), 0);
}
window.closeModal = function(){
  stopTypewriter();
  const closingTourMusic = !!activeMusicOverrideKey;
  pendingCinematicLesson = null;
  activeStoryIntroState = null;
  activeOfferTour = null;
  if(closingTourMusic) clearMusicOverride({restart:false});
  $('modal').classList.remove('caseModal','offerModal','teachModal','dialoguePosterModal','gameManualModal','storyStartModal','alarmMode','tourModal','lessonModal','oceanLessonModal','finalExamModalScreen','finalExamOutcomeScreen','tomasCaseModal','caseImageModal','tomasStartModal','storyIntroModal','teamMailboxModal','storyLockModal','checkpointLockModal');
  $('modal').style.display='none';
  setModalOverlayState(false);
  if(typeof updateProgressCompactState === 'function') updateProgressCompactState();
  setTimeout(focusGameplayCanvas, 30);
  if(storyCompletionJustTriggered && storyState.completed){
    storyCompletionJustTriggered = false;
    if(storyReviewMode){
      setFeedback('Review mode: final screen closed. Your original completion and surveys stay unchanged.');
      return;
    }
    finishStoryCompletionFlow('close_modal_after_completion');
  }
};
function runTypewriter(el, text, onDone, delay = 26){
  text = window.OMICS_I18N.text(text);
  stopTypewriter();
  if(!el) return;
  let i = 0;
  window.OMICS_I18N.setText(el,'');
  const tick = ()=>{
    window.OMICS_I18N.setText(el,text.slice(0, i));
    i += 1;
    if(i <= text.length){
      typewriterTimer = setTimeout(tick, text[i-1] === '\n' ? delay * 5 : delay);
    } else {
      typewriterTimer = null;
      if(onDone) onDone();
    }
  };
  tick();
}

function fillTemplate(text, data = {}){
  return String(text || '').replace(/\{(\w+)\}/g, (_, key)=>{
    const value = data[key];
    return value == null ? '' : String(value);
  });
}
function heroDisplayName(){
  if(!hero) return 'Main Character';
  return hero.name || hero.id || 'Main Character';
}
function heroPortraitSrc(){
  return (hero && (hero.portrait || hero.selectArt || hero.sprite)) || 'assets/portraits/teachers/sultan_modal.png';
}
function heroRoleDisplayName(){
  return (hero && (hero.role || hero.focus || heroPrimarySpecialty(hero))) || 'Player';
}


function parseDialogueBlocks(text){
  const cleaned = String(text || '').replace(/\r/g,'').trim();
  if(!cleaned) return [];
  return cleaned.split(/\n\s*\n/).map(block=>{
    const lines = block.split('\n');
    const first = lines.shift() || '';
    const m = first.match(/^([^:]+):\s*(.*)$/);
    const speaker = m ? m[1].trim() : 'Narrator';
    const firstBody = m ? m[2].trim() : first.trim();
    const rest = lines.join('\n').trim();
    const body = [firstBody, rest].filter(Boolean).join('\n').trim();
    return { speaker, body };
  }).filter(b => b.body || b.speaker);
}

function speakerSide(speaker, heroName, leftName, options = {}){
  const s = String(speaker || '').toLowerCase().trim();
  const h = String(heroName || '').toLowerCase().trim();
  const l = String(leftName || '').toLowerCase().trim();
  const r = String(options.rightName || '').toLowerCase().trim();
  const map = options.speakerSides || {};
  const normalized = Object.fromEntries(Object.entries(map).map(([k,v])=>[String(k).toLowerCase().trim(), String(v).toLowerCase().trim()]));
  const mapped = normalized[s] || Object.entries(normalized).find(([k])=> k && s.includes(k))?.[1];
  if(mapped){
    if(mapped === 'right' || mapped === 'hero' || mapped === 'visitor') return 'hero';
    if(mapped === 'left' || mapped === 'guide') return 'left';
  }
  if(r && s.includes(r)) return 'hero';
  if(h && s.includes(h)) return 'hero';
  if(s.includes('hero')) return 'hero';
  if(l && s.includes(l)) return 'left';
  return 'left';
}

function renderDialoguePoster(opts){
  const dialogueId = opts.dialogueId || 'cinematicDialogueStack';
  const primary = opts.buttonId
    ? `<button id="${opts.buttonId}" class="posterPrimaryBtn" ${opts.buttonDisabled ? 'disabled' : ''} onclick="${opts.buttonAction || 'window.closeModal()'}">${opts.buttonLabel || 'Continue'}</button>`
    : '';
  const secondary = opts.secondaryLabel
    ? `<button ${opts.secondaryId ? `id="${opts.secondaryId}" ` : ''}class="posterSecondaryBtn" ${opts.secondaryDisabled ? 'disabled' : ''} onclick="${opts.secondaryAction || 'window.closeModal()'}">${opts.secondaryLabel}</button>`
    : '';
  return `
    <div class="dialoguePoster ${opts.kind || ''}">
      <div class="posterOrnament top"></div>
      <div class="posterTitleBlock">
        <div class="posterTitle">${opts.headline || ''}</div>
        <div class="posterSubtitle">${opts.subtitle || ''}</div>
      </div>
      <div class="posterScene">
        ${opts.sceneImg ? `<img src="${opts.sceneImg}" alt="${opts.headline || 'scene'}" ${opts.sceneStyle ? `style="${opts.sceneStyle}"` : ''}>` : ''}
      </div>
      <div class="posterBody">
        <aside class="posterSide left">
          <div class="posterRoleTag">${opts.leftTag || 'Teacher'}</div>
          <div class="posterPortrait"><img src="${opts.leftImg || ''}" alt="${opts.leftName || 'speaker'}"></div>
          <div class="posterName">${opts.leftName || ''}</div>
          <div class="posterRole">${opts.leftRole || ''}</div>
        </aside>
        <main class="posterDialogue">
          <div id="${dialogueId}" class="posterDialogueStack"></div>
        </main>
        <aside class="posterSide right">
          <div class="posterRoleTag">${opts.rightTag || 'Hero'}</div>
          <div class="posterPortrait"><img src="${opts.rightImg || ''}" alt="${opts.rightName || 'hero'}"></div>
          <div class="posterName">${opts.rightName || ''}</div>
          <div class="posterRole">${opts.rightRole || ''}</div>
        </aside>
      </div>
      <div class="posterFooter">
        <div class="posterPrompt">${opts.footerText || 'Press E to continue'}</div>
        <div class="posterActions">${primary}${secondary}</div>
      </div>
    </div>`;
}

function renderStoryIntroPoster(opts){
  const dialogueId = opts.dialogueId || 'storyIntroDialogue';
  const primary = opts.buttonId
    ? `<button id="${opts.buttonId}" class="posterPrimaryBtn" ${opts.buttonDisabled ? 'disabled' : ''} onclick="${opts.buttonAction || 'window.closeModal()'}">${opts.buttonLabel || 'Continue'}</button>`
    : '';
  const secondary = opts.secondaryLabel
    ? `<button ${opts.secondaryId ? `id="${opts.secondaryId}" ` : ''}class="posterSecondaryBtn" ${opts.secondaryDisabled ? 'disabled' : ''} onclick="${opts.secondaryAction || 'window.closeModal()'}">${opts.secondaryLabel}</button>`
    : '';
  return `
    <div class="dialoguePoster storyIntroPoster ${opts.kind || ''} storyIntroSlide-${opts.slideId || 'generic'}">
      <div class="posterOrnament top"></div>
      <div class="posterTitleBlock">
        <div class="posterTitle">${opts.headline || ''}</div>
        <div class="posterSubtitle">${opts.subtitle || ''}</div>
      </div>
      <div class="storyIntroHeroShell storyIntroDialogueSide-${opts.dialogueSide || 'left'}" style="--story-intro-stack-width:${opts.dialogueWidth || '34%'}; --story-intro-dialogue-top:${opts.dialogueTop || '50%'}; --story-intro-dialogue-shift:${opts.dialogueShift || '-50%'}; --story-intro-left-inset:${opts.leftInset || '0%'}; --story-intro-hero-inset:${opts.heroInset || '0%'}; --story-intro-side-w:${opts.sideWidth || 'clamp(108px, 10vw, 176px)'}; --story-intro-main-min-h:${opts.mainMinHeight || '520px'};">
        <aside class="storyIntroSidePane storyIntroLeftPane">
          <div class="storyIntroSpeakerCard left">
            <div class="posterRoleTag">${opts.leftTag || 'Guide'}</div>
            <div class="posterPortrait"><img class="noImageReader" data-image-reader="off" src="${opts.leftImg || ''}" alt="${opts.leftName || 'guide'}"></div>
            <div class="posterName">${opts.leftName || ''}</div>
            <div class="posterRole">${opts.leftRole || ''}</div>
          </div>
          <div class="storyIntroFooterPrompt">${opts.footerText || 'Follow the opening cinematic to begin the story.'}</div>
        </aside>
        <div class="posterScene storyIntroMainScene">
          ${opts.sceneImg ? `<img class="storyIntroMainImg noImageReader" data-image-reader="off" src="${opts.sceneImg}" alt="${opts.headline || 'scene'}" ${opts.sceneStyle ? `style="${opts.sceneStyle}"` : ''}>` : ''}
          <div class="storyIntroDialogueOverlay">
            <div id="${dialogueId}" class="posterDialogueStack storyIntroDialogueStack"></div>
          </div>
        </div>
        <aside class="storyIntroSidePane storyIntroRightPane">
          <div class="storyIntroSpeakerCard right">
            <div class="posterRoleTag">${opts.rightTag || 'Visitor'}</div>
            <div class="posterPortrait"><img class="noImageReader" data-image-reader="off" src="${opts.rightImg || ''}" alt="${opts.rightName || 'visitor'}"></div>
            <div class="posterName">${opts.rightName || ''}</div>
            <div class="posterRole">${opts.rightRole || ''}</div>
          </div>
          <div class="posterActions storyIntroSideActions">${primary}${secondary}</div>
        </aside>
      </div>
    </div>`;
}

function runDialogueSequence(container, blocks, heroName, leftName, onDone, delay = 18, options = {}){
  stopTypewriter();
  if(!container) return;
  container.innerHTML = window.OMICS_I18N.html('');
  let index = 0;
  const next = ()=>{
    if(index >= blocks.length){
      if(onDone) onDone();
      return;
    }
    const block = blocks[index++];
    const side = speakerSide(block.speaker, heroName, leftName, options);
    const row = document.createElement('div');
    row.className = `posterBubble ${side}`;
    const speaker = document.createElement('div');
    speaker.className = 'posterBubbleSpeaker';
    window.OMICS_I18N.setText(speaker,(block.speaker || (side === 'hero' ? heroName : leftName) || '').toUpperCase());
    const body = document.createElement('div');
    body.className = 'posterBubbleBody';
    row.appendChild(speaker);
    row.appendChild(body);
    container.appendChild(row);
    container.scrollTop = container.scrollHeight;
    runTypewriter(body, block.body || '', ()=>{
      row.classList.add('done');
      container.scrollTop = container.scrollHeight;
      setTimeout(next, 120);
    }, delay);
  };
  next();
}

function openStoryIntroSequence(){
  const slides = STORY?.storyIntroSlides || [];
  if(!slides.length) return false;
  activeStoryIntroState = { index: 0, slides };
  renderStoryIntroSlide();
  return true;
}

function renderStoryIntroSlide(){
  if(!activeStoryIntroState?.slides?.length) return;
  const heroName = heroDisplayName();
  const slide = activeStoryIntroState.slides[activeStoryIntroState.index] || {};
  const isLast = activeStoryIntroState.index >= activeStoryIntroState.slides.length - 1;
  const templateData = {heroName};
  const leftName = fillTemplate(slide.leftName || 'Sinbad', templateData);
  const leftRole = fillTemplate(slide.leftRole || 'Story guide', templateData);
  const leftImg = slide.leftImg || heroPortraitSrc();
  const heroImg = hero?.portrait || hero?.selectArt || heroPortraitSrc();
  const rightName = fillTemplate(slide.rightName || heroName, templateData);
  const rightRole = fillTemplate(slide.rightRole || heroRoleDisplayName(), templateData);
  const rightImg = slide.rightImg || heroImg;
  const dialogue = fillTemplate(slide.dialogue || '', templateData);
  const blocks = parseDialogueBlocks(dialogue);
  $('modal').classList.remove('caseModal','offerModal','teachModal','storyStartModal','lessonModal','oceanLessonModal','tourModal');
  $('modal').classList.add('dialoguePosterModal','storyIntroModal');
  const content = renderStoryIntroPoster({
    kind: 'storyIntroPoster',
    slideId: slide.id || 'generic',
    headline: fillTemplate(slide.headline || 'Story intro', {heroName}),
    subtitle: fillTemplate(slide.eyebrow || `${STORY.menuTitle || STORY.short || 'Story'} · cinematic intro`, {heroName}),
    sceneImg: slide.sceneImg || STORY.panorama || '',
    sceneStyle: slide.sceneStyle || 'object-fit:cover;object-position:center center;',
    leftTag: slide.leftTag || 'Guide',
    leftImg,
    leftName,
    leftRole,
    rightTag: slide.rightTag || 'Selected character',
    rightImg,
    rightName,
    rightRole,
    dialogueSide: slide.dialogueSide || 'left',
    dialogueWidth: slide.dialogueWidth || '34%',
    dialogueTop: slide.dialogueTop || '50%',
    dialogueShift: slide.dialogueShift || '-50%',
    leftInset: slide.leftInset || '0%',
    heroInset: slide.heroInset || '0%',
    sideWidth: slide.sideWidth || 'clamp(108px, 10vw, 176px)',
    mainMinHeight: slide.mainMinHeight || '520px',
    dialogueId: 'storyIntroDialogue',
    footerText: fillTemplate(slide.footerText || 'Follow the opening cinematic to begin the story.', {heroName}),
    buttonId: 'storyIntroNextBtn',
    buttonLabel: isLast
      ? (slide.primaryButtonLabel || STORY.storyIntroPrimaryLabel || "Let's study cancer")
      : (slide.nextButtonLabel || STORY.storyIntroNextLabel || 'Next scene'),
    buttonAction: 'window.advanceStoryIntroSequence()',
    buttonDisabled: true,
    secondaryLabel: slide.secondaryButtonLabel || STORY.storyIntroSkipLabel || 'Skip intro',
    secondaryAction: 'window.skipStoryIntroSequence()'
  });
  modal(slide.headline || 'Story intro', '', content, '', {img:leftImg});
  runDialogueSequence($('storyIntroDialogue'), blocks, heroName, leftName, ()=>{
    const btn = $('storyIntroNextBtn');
    if(btn) btn.disabled = false;
    const storyLabel = STORY.short || STORY.menuTitle || 'Story';
    setFeedback(isLast
      ? `${storyLabel} intro complete. Begin when you are ready.`
      : 'Opening scene complete. Continue to the next scene or skip ahead.');
  }, 18, { speakerSides: slide.speakerSides || {}, rightName });
}

window.advanceStoryIntroSequence = function(){
  stopTypewriter();
  if(!activeStoryIntroState?.slides?.length){
    window.closeModal();
    return;
  }
  if(activeStoryIntroState.index >= activeStoryIntroState.slides.length - 1){
    activeStoryIntroState = null;
    window.closeModal();
    setFeedback(`${STORY.short || STORY.menuTitle || 'Story'} intro complete. The story is ready.`);
    return;
  }
  activeStoryIntroState.index += 1;
  renderStoryIntroSlide();
};

window.skipStoryIntroSequence = function(){
  stopTypewriter();
  activeStoryIntroState = null;
  window.closeModal();
  setFeedback('Opening cinematic skipped. Panel 1 is ready.');
};

function buildTeacherCinematic(item, lesson, npc){
  const presets = {
rafiq_start:{eyebrow:'Story 1 · opening lesson', headline:'Start with the question', stamp:'START HERE', teacherRole:'Route guide', dialogue:`Prince-Professor Rafiq Sunspire:
Welcome, {heroName}. Before we learn any big chart names, we start with one simple habit: ask what question the data should answer.

{heroName}:
So first I should know whether I want to compare, group, find a pattern, or spot something unusual.

Prince-Professor Rafiq Sunspire:
Exactly. The advanced names will come later. For now, learn to choose the right kind of picture and support it with evidence.`},
nuri_heatmap:{eyebrow:'Story 1 · market stall', headline:'Read the colors before the story', stamp:'HEATMAP', teacherRole:'Pattern reader', dialogue:`Nuri Lanternforge:
Welcome to my lantern stall, {heroName}. Heatmaps are where many people first see the data breathe. Rows, columns, and color blocks help you spot patterns that would be hard to read in a raw table.

{heroName}:
So a heatmap gives me the shape of the evidence before I make a claim.

Nuri Lanternforge:
Right. Let the colors guide your eye, then use labels and biology to explain what the colors mean.`},
safiya_clustering:{eyebrow:'Story 1 · garden stop', headline:'Clusters need labels, not guesses', stamp:'UMAP', teacherRole:'Neighborhood guide', dialogue:`Layla Bloomweaver:
Look closely, {heroName}. Every dot has a neighbor. UMAP helps us see neighborhoods of similar cells or samples, but the map alone cannot name the cluster for us.

{heroName}:
So nearby points suggest similarity, but I still need evidence to label them.

Layla Bloomweaver:
Precisely. First read the terrain, then annotate the cluster with marker genes, metadata, and biology.`},
idris_pca:{eyebrow:'Story 1 · storefront lesson', headline:'Check the structure before the claim', stamp:'PCA QC', teacherRole:'Quality-control mentor', dialogue:`Master Idris Quill:
Before discovery comes discipline, {heroName}. PCA summarizes major variation so we can ask a very important question: is this separation biological, or is it technical?

{heroName}:
If the split follows collection day or machine, the clue may be misleading.

Master Idris Quill:
Exactly. A wise investigator checks the labels before trusting the pattern.`},
mira_final:{eyebrow:'Story 1 · grand hall approach', headline:'Big changes need strong evidence', stamp:'VOLCANO', teacherRole:'Evidence navigator', dialogue:`Captain Mira Tidewell:
We are near the Grand Hall now, {heroName}. A volcano plot helps you judge two things at once: how large the change is and how strong the evidence is.

{heroName}:
So the best candidates rise high and land far from the center.

Captain Mira Tidewell:
Yes, but even the strongest hit is still a clue. After this scene, I will show you how to read the mountain carefully.`},
sultan_finale:{eyebrow:'Story 1 · palace finale', headline:'Bring every clue into one final interpretation', stamp:'FINAL AUDIENCE', teacherRole:'Grand Hall examiner', sceneImg:'assets/story1/sultan_audience_banner.png', sceneStyle:'object-fit:cover;object-position:center center;', dialogue:`Sultan Rafiq:
Welcome to the Grand Hall, {heroName}. You have gathered many clues. Now comes the hardest part: deciding which story is truly supported by the evidence.

{heroName}:
So I must combine the right plot, the right statistics, the metadata, and the biology.

Sultan Rafiq:
Exactly. The final lesson will help you turn separate clues into one defensible interpretation.`}
};
  const base = presets[item.id] || {};
  const segment = STORY.segments?.[item.seg] || {};
  const headline = base.headline || lesson.title || item.title;
  const eyebrow = base.eyebrow || `${STORY.menuTitle || STORY.short || 'Story'} · cinematic lesson`;
  const stamp = base.stamp || 'LESSON';
  const teacherName = displayTeacherNameForLesson(lesson, item, npc);
  const teacherRole = base.teacherRole || displayTeacherRoleForLesson(lesson, item, npc);
  const dialogue = base.dialogue || `${teacherName}:\nWelcome, {heroName}. ${item.blurb || lesson.short || ''}\n\n${'{heroName}'}:\nI am ready to learn more.\n\n${teacherName}:\nGreat. The explanation and challenge are next.`;
  const sceneImg = base.sceneImg || lesson.sceneImg || segment.bg || STORY.panorama || '';
  const previewBullets = (lesson.bullets || []).slice(0,3);
  const sceneStyle = base.sceneStyle || 'object-fit:cover;object-position:center 34%;';
  return {eyebrow, headline, stamp, teacherName, teacherRole, dialogue, sceneImg, sceneStyle, segment, previewBullets};
}

function teacherCinematicImage(lesson, npc, item){
  // Cinematic side panels need a profile portrait, not a tall/full-body map prop.
  // This keeps the fix local to the first dialogue poster without changing lesson cards or map sprites.
  return lesson.cinematicPortrait || npc.img || item.portrait || lesson.portrait || item.spriteImg || hero?.portrait || hero?.selectArt || '';
}

function openTeacherCinematic(item, first=false){
  $('modal').classList.remove('caseModal','offerModal','teachModal');
  $('modal').classList.add('dialoguePosterModal');
  const lesson = lessonForId(item.id);
  if(lesson.finalExam) finalExamState = null;
  const npc = NPCS[item.npcKey] || {};
  const heroName = heroDisplayName();
  const cinematic = buildTeacherCinematic(item, lesson, npc);
  const teacherImg = teacherCinematicImage(lesson, npc, item);
  const heroImg = hero?.portrait || hero?.selectArt || teacherImg;
  const dialogue = fillTemplate(cinematic.dialogue || '', {heroName});
  const blocks = parseDialogueBlocks(dialogue);
  const sceneCaption = cinematic.segment?.subtitle || item.detail || lesson.short || item.blurb || '';
  const cleanSceneCaption = String(sceneCaption).trim().replace(/[.!?]+$/,'');
  const content = renderDialoguePoster({
    kind: 'teacherPoster',
    headline: cinematic.headline || item.title || lesson.title || 'Lesson intro',
    subtitle: cinematic.eyebrow || 'Cinematic lesson intro',
    sceneImg: cinematic.sceneImg || STORY.panorama || '',
    sceneStyle: cinematic.sceneStyle || '',
    leftTag: 'Teacher',
    leftImg: teacherImg,
    leftName: cinematic.teacherName,
    leftRole: cinematic.teacherRole,
    rightTag: 'Selected character',
    rightImg: heroImg,
    rightName: heroName,
    rightRole: hero?.role || 'Lead learner',
    dialogueId: 'teacherPosterDialogue',
    footerText: `${cleanSceneCaption}, then the explanation, visual, and challenge continue next.`,
    buttonId: 'teachBeginBtn',
    buttonLabel: 'Begin interactive lesson',
    buttonAction: 'window.beginTeacherLessonFromCinematic()',
    buttonDisabled: true,
    secondaryLabel: 'Close',
    secondaryAction: 'window.closeModal()'
  });
  pendingCinematicLesson = {item, first};
  modal(item.title || lesson.title || 'Lesson intro', '', content, '', {img:teacherImg});
  runDialogueSequence($('teacherPosterDialogue'), blocks, heroName, cinematic.teacherName, ()=>{
    const btn = $('teachBeginBtn');
    if(btn) btn.disabled = false;
    setFeedback(`${cinematic.teacherName} finished the intro. Continue into the lesson explanation when you are ready.`);
  }, 18);
}

window.beginTeacherLessonFromCinematic = function(){
  const payload = pendingCinematicLesson;
  pendingCinematicLesson = null;
  stopTypewriter();
  $('modal').classList.remove('caseModal','offerModal','teachModal','dialoguePosterModal','gameManualModal','storyStartModal');
  $('modal').style.display='none';
  setModalOverlayState(false);
  if(payload){
    setTimeout(()=>openTrainingLesson(payload.item, payload.first), 20);
  }
};

function openCarriageOffer(item){
  activeOfferTour = { item, sceneIndex: -1 };
  $('modal').classList.remove('caseModal','teachModal','offerModal','alarmMode','gameManualModal','tourModal');
  $('modal').classList.add('dialoguePosterModal');
  const heroName = heroDisplayName();
  const leftName = item.speakerName || 'Mysterious carriage driver';
  const dialogue = fillTemplate(item.dialogue || '', {heroName});
  const blocks = parseDialogueBlocks(dialogue);
  const content = renderDialoguePoster({
    kind: 'breacherPoster',
    headline: 'Suspicious Offer',
    subtitle: item.subtitle || 'A dangerous deal',
    sceneImg: item.sceneImg || 'assets/sprites/ambient/story3/black_carriage_team.png',
    leftTag: 'Stranger',
    leftImg: item.portrait || 'assets/portraits/multiomics/data_breacher.png',
    leftName,
    leftRole: item.speakerRole || 'The hidden data breacher',
    rightTag: 'Detective',
    rightImg: hero?.portrait || hero?.selectArt || '',
    rightName: heroName,
    rightRole: hero?.role || 'Lead investigator',
    dialogueId: 'offerPosterDialogue',
    footerText: item.hint || 'Press E near the carriage to replay this conversation.',
    buttonId: 'offerContinueBtn',
    buttonLabel: item.continueLabel || 'Continue',
    buttonAction: 'window.startCarriageTour()',
    buttonDisabled: true,
    secondaryLabel: 'Close',
    secondaryAction: 'window.closeModal()'
  });
  modal(item.title || 'Suspicious offer', '', content, '', {img:item.portrait || 'assets/portraits/multiomics/data_breacher.png'});
  runDialogueSequence($('offerPosterDialogue'), blocks, heroName, leftName, ()=>{
    const btn = $('offerContinueBtn');
    if(btn) btn.disabled = false;
    setFeedback('The carriage driver is inviting you deeper into the operation. Continue carefully.');
  }, 18);
}

window.startCarriageTour = function(){
  if(!activeOfferTour?.item) return;
  openCarriageTourScene(activeOfferTour.item, 0);
};
window.nextCarriageTourScene = function(){
  if(!activeOfferTour?.item) return;
  openCarriageTourScene(activeOfferTour.item, (activeOfferTour.sceneIndex || 0) + 1);
};
window.prevCarriageTourScene = function(){
  if(!activeOfferTour?.item) return;
  openCarriageTourScene(activeOfferTour.item, Math.max(0, (activeOfferTour.sceneIndex || 0) - 1));
};
window.openCarriageChoice = function(){
  if(!activeOfferTour?.item) return;
  openCarriageChoice(activeOfferTour.item);
};
window.acceptCarriageDeal = function(){
  if(!activeOfferTour?.item) return;
  openCarriageAlarm(activeOfferTour.item);
};
window.rejectCarriageDeal = function(){
  if(!activeOfferTour?.item) return;
  openCarriageEnding(activeOfferTour.item, 'no');
};
window.callSheriffBiscuit = function(){
  if(!activeOfferTour?.item) return;
  openCarriageEnding(activeOfferTour.item, 'yes');
};
window.finishStory3DataCase = function(){
  const finalId = STORY?.finalLessonId || STORY3_DATA_CASE_CHECKPOINT_ID;
  storyState.discovered.add(finalId);
  const missing = missingRequiredLessonsForCurrentStory();
  renderProgress();
  updateHud();
  updateObjectiveCard();
  saveProgressEvent('story3_data_case_completed', {
    checkpointId: finalId,
    dataCaseCompleted: true,
    allTeachingPointsComplete: missing.length === 0,
    missingLessons: missing
  });
  if(missing.length){
    storyState.completed = false;
    storyCompletionJustTriggered = false;
    const nextLesson = lessonForId(missing[0]);
    setFeedback(`Data theft case closed. Finish the remaining teaching point${missing.length === 1 ? '' : 's'} before Story 3 is marked complete: ${nextLesson?.title || missing[0]}.`);
    window.closeModal();
    return;
  }
  maybeFinalizeVerifiedStoryCompletion('story3_data_case_finished', {missingLessons: []});
  setFeedback('Story 3 complete: the data theft case is closed and every teaching point is verified.');
  window.closeModal();
};


const TOUR_BUBBLE_LAYOUTS = [
  [
    {x:50,y:11,w:36},{x:11,y:55,w:38},{x:47,y:71,w:38}
  ],
  [
    {x:51,y:10,w:37},{x:10,y:57,w:39},{x:50,y:72,w:38}
  ],
  [
    {x:45,y:11,w:40},{x:10,y:55,w:38},{x:52,y:72,w:34}
  ],
  [
    {x:40,y:10,w:40},{x:8,y:53,w:39},{x:48,y:72,w:39}
  ]
];
const STORY5_FINAL_ARENA_BUBBLE_LAYOUTS = [
  [
    {x:32,y:13,w:34},{x:10,y:62,w:40},{x:42,y:73,w:34}
  ],
  [
    {x:32,y:12,w:35},{x:10,y:57,w:39},{x:42,y:72,w:34}
  ],
  [
    {x:30,y:13,w:35},{x:10,y:55,w:38},{x:42,y:72,w:34}
  ]
];
const STORY2_ELDER_TENT_BUBBLE_LAYOUTS = [
  [
    {x:44,y:55,w:38},{x:10,y:66,w:38},{x:48,y:75,w:36}
  ],
  [
    {x:48,y:52,w:38},{x:10,y:63,w:38},{x:48,y:72,w:38},{x:12,y:80,w:36}
  ]
];
const STORY2_ELDER_TENT_FINALE_LAYOUT = [
  {x:48,y:55,w:38},{x:10,y:68,w:38},{x:48,y:78,w:36}
];
const FINAL_BUBBLE_LAYOUTS = {
  choice: [{x:48,y:12,w:38},{x:10,y:62,w:40}],
  alarm: [{x:34,y:10,w:34},{x:50,y:47,w:37},{x:8,y:64,w:38}],
  yesEnding: [{x:9,y:17,w:36},{x:50,y:17,w:38},{x:47,y:58,w:36},{x:10,y:70,w:38}],
  noEnding: [{x:8,y:15,w:39},{x:46,y:14,w:39},{x:52,y:55,w:36},{x:12,y:72,w:36}]
};
function tourBubbleLayout(index, bubbleIndex){
  const activeTourItem = activeOfferTour?.item || null;
  const isStory5FinalArena = STORY?.id === 'cancer-biology' && activeTourItem?.id === 'story5_scene_18';
  const story5FinalLayouts = isStory5FinalArena ? STORY5_FINAL_ARENA_BUBBLE_LAYOUTS[index] : null;
  const isStory2ElderTent = STORY?.id === 'multiomics-fundamentals' && activeTourItem?.id === 'mo_elder_finale';
  const elderFinale = isStory2ElderTent && Number(activeOfferTour?.sceneIndex || 0) >= ((activeTourItem?.tourScenes || []).length || 0);
  const story2ElderLayouts = isStory2ElderTent ? (elderFinale ? STORY2_ELDER_TENT_FINALE_LAYOUT : STORY2_ELDER_TENT_BUBBLE_LAYOUTS[index]) : null;
  const layouts = FINAL_BUBBLE_LAYOUTS[index] || story5FinalLayouts || story2ElderLayouts || TOUR_BUBBLE_LAYOUTS[index] || TOUR_BUBBLE_LAYOUTS[0] || [];
  return layouts[bubbleIndex] || {x:14 + (bubbleIndex % 2) * 44, y:14 + bubbleIndex * 22, w:38};
}
function renderTourCinematic(opts){
  const progress = `${(opts.index || 0) + 1} / ${opts.total || 1}`;
  const unitLabel = opts.unitLabel || 'Room';
  const prevLabel = opts.prevLabel || 'Previous room';
  const prevOrClose = (opts.index || 0) > 0
    ? `<button class="tourSecondaryBtn" onclick="window.prevCarriageTourScene()">${prevLabel}</button>`
    : `<button class="tourSecondaryBtn" onclick="window.closeModal()">Close</button>`;
  const nextAction = opts.nextAction || (opts.isLast ? 'window.openCarriageChoice()' : 'window.nextCarriageTourScene()');
  const nextLabel = opts.nextLabel || (opts.isLast ? 'Continue to choice' : 'Next room');
  const leftPortrait = opts.leftPortrait || '';
  const rightPortrait = opts.rightPortrait || heroPortraitSrc();
  const leftName = opts.leftName || 'Guide';
  const rightName = opts.rightName || heroDisplayName();
  const leftRole = opts.leftRole || 'Speaker';
  const rightRole = opts.rightRole || heroRoleDisplayName();
  return `
    <div class="tourCinematic ${opts.kind || ''}">
      <div class="tourHeader">
        <div class="tourRoomBadge">${unitLabel} ${progress}</div>
        <div>
          <div class="tourTitle">${opts.headline || ''}</div>
          <div class="tourSubtitle">${opts.subtitle || ''}</div>
        </div>
      </div>
      <div class="tourConversationWrap">
        <aside class="tourSpeakerSide left">
          <div class="tourSpeakerCard">
            ${leftPortrait ? `<div class="tourSpeakerAvatar"><img src="${leftPortrait}" alt="${leftName}"></div>` : ''}
            <div class="tourSpeakerMeta"><strong>${leftName}</strong><span>${leftRole}</span></div>
          </div>
        </aside>
        <div class="tourCinematicScene">
          <img class="tourSceneImg noImageReader" data-image-reader="off" src="${opts.sceneImg || ''}" alt="${opts.headline || 'data center room'}" style="${opts.sceneStyle || ''}">
          <div id="tourBubbleLayer" class="tourBubbleLayer ${opts.dialogueScroll ? 'tourDialogueScroll' : ''}"></div>
        </div>
        <aside class="tourSpeakerSide right">
          <div class="tourSpeakerCard">
            ${rightPortrait ? `<div class="tourSpeakerAvatar"><img src="${rightPortrait}" alt="${rightName}"></div>` : ''}
            <div class="tourSpeakerMeta"><strong>${rightName}</strong><span>${rightRole}</span></div>
          </div>
        </aside>
      </div>
      <div class="tourFooter">
        <div class="tourClue">${opts.footerText || 'Watch the room closely and follow the privacy clues.'}</div>
        <div class="tourActions">
          ${prevOrClose}
          <button id="tourNextBtn" class="tourPrimaryBtn" disabled onclick="${nextAction}">${nextLabel}</button>
        </div>
      </div>
    </div>`;
}
function renderDataCenterCinematic(opts){
  const actions = (opts.actions || []).map(action => {
    const cls = action.secondary ? 'tourSecondaryBtn' : 'tourPrimaryBtn';
    const disabled = action.disabled === false ? '' : 'disabled';
    return `<button id="${action.id}" class="${cls}" ${disabled} onclick="${action.onclick || 'window.closeModal()'}">${action.label || 'Continue'}</button>`;
  }).join('');
  const leftPortrait = opts.leftPortrait || '';
  const rightPortrait = opts.rightPortrait || heroPortraitSrc();
  const leftName = opts.leftName || 'Guide';
  const rightName = opts.rightName || heroDisplayName();
  const leftRole = opts.leftRole || 'Speaker';
  const rightRole = opts.rightRole || heroRoleDisplayName();
  return `
    <div class="tourCinematic finalCinematic ${opts.kind || ''}">
      <div class="tourHeader">
        <div class="tourRoomBadge">${opts.badge || 'Finale'}</div>
        <div>
          <div class="tourTitle">${opts.headline || ''}</div>
          <div class="tourSubtitle">${opts.subtitle || ''}</div>
        </div>
      </div>
      <div class="tourConversationWrap finalConversationWrap">
        <aside class="tourSpeakerSide left">
          <div class="tourSpeakerCard">
            ${leftPortrait ? `<div class="tourSpeakerAvatar"><img src="${leftPortrait}" alt="${leftName}"></div>` : ''}
            <div class="tourSpeakerMeta"><strong>${leftName}</strong><span>${leftRole}</span></div>
          </div>
        </aside>
        <div class="tourCinematicScene">
          <img class="tourSceneImg tourReaderTarget" data-image-reader="on" src="${opts.sceneImg || ''}" alt="${opts.headline || 'data center scene'}" style="${opts.sceneStyle || ''}">
          <div id="tourBubbleLayer" class="tourBubbleLayer ${opts.dialogueScroll ? 'tourDialogueScroll' : ''}"></div>
        </div>
        <aside class="tourSpeakerSide right">
          <div class="tourSpeakerCard">
            ${rightPortrait ? `<div class="tourSpeakerAvatar"><img src="${rightPortrait}" alt="${rightName}"></div>` : ''}
            <div class="tourSpeakerMeta"><strong>${rightName}</strong><span>${rightRole}</span></div>
          </div>
        </aside>
      </div>
      <div class="tourFooter">
        <div class="tourClue">${opts.footerText || 'Watch the scene closely and make the safe privacy choice.'}</div>
        <div class="tourActions">${actions}</div>
      </div>
    </div>`;
}

function runTourBubbleSequence(container, blocks, heroName, leftName, roomIndex, onDone, delay = 15, options = {}){
  stopTypewriter();
  if(!container) return;
  const bubblePause = Number.isFinite(Number(options.bubblePause)) ? Number(options.bubblePause) : 190;
  container.innerHTML = window.OMICS_I18N.html('');
  let index = 0;
  const next = ()=>{
    if(index >= blocks.length){
      if(onDone) onDone();
      return;
    }
    const block = blocks[index];
    const side = speakerSide(block.speaker, heroName, leftName);
    const pos = tourBubbleLayout(roomIndex, index);
    const row = document.createElement('div');
    row.className = `tourBubble ${side}`;
    row.style.left = `${pos.x}%`;
    row.style.top = `${pos.y}%`;
    row.style.maxWidth = `${pos.w}%`;
    row.innerHTML = window.OMICS_I18N.html(`<div class="tourBubbleSpeaker">${(block.speaker || (side === 'hero' ? heroName : leftName)).toUpperCase()}</div><div class="tourBubbleBody"></div>`);
    container.appendChild(row);
    if(container.classList.contains('tourDialogueScroll')){
      container.scrollTop = container.scrollHeight;
    }
    requestAnimationFrame(()=>row.classList.add('visible'));
    const body = row.querySelector('.tourBubbleBody');
    runTypewriter(body, block.body || '', ()=>{
      row.classList.add('done');
      if(container.classList.contains('tourDialogueScroll')){
        container.scrollTop = container.scrollHeight;
      }
      index += 1;
      setTimeout(next, bubblePause);
    }, delay);
  };
  next();
}

function openCarriageTourScene(item, index){
  const scenes = item.tourScenes || [];
  if(!scenes.length || index >= scenes.length){
    if(item.lessonTourFinale){
      openLessonTourFinale(item);
    } else {
      openCarriageChoice(item);
    }
    return;
  }
  activeOfferTour = { item, sceneIndex: index };
  $('modal').classList.remove('caseModal','teachModal','offerModal','alarmMode','gameManualModal');
  $('modal').classList.add('dialoguePosterModal','tourModal');
  const scene = scenes[index] || {};
  applyTourMusic(item, {restart: index === 0}, scene);
  const heroName = heroDisplayName();
  const leftName = item.speakerName || 'Mysterious carriage driver';
  const dialogue = fillTemplate(scene.dialogue || '', {heroName});
  const blocks = parseDialogueBlocks(dialogue);
  const isLast = index >= scenes.length - 1;
  const useHeroLeftPortrait = STORY?.id === 'cancer-biology' && item?.id === 'story5_scene_18';
  const isStory2ElderTent = STORY?.id === 'multiomics-fundamentals' && item?.id === 'mo_elder_finale';
  const content = renderTourCinematic({
    kind: isStory2ElderTent ? 'story2ElderTour story2ElderScene' : '',
    dialogueScroll: isStory2ElderTent,
    headline: scene.headline || `Data Center Tour: Room ${index+1}`,
    subtitle: scene.subtitle || 'Inside the operation',
    sceneImg: scene.sceneImg || item.sceneImg || 'assets/sprites/ambient/story3/black_carriage_team.png',
    sceneStyle: scene.sceneStyle || item.sceneStyle || '',
    footerText: scene.footerText || 'Follow the clues in each room carefully.',
    index,
    total: scenes.length,
    isLast,
    unitLabel: item.lessonTourFinale ? 'Scene' : 'Room',
    prevLabel: item.lessonTourFinale ? 'Previous scene' : 'Previous room',
    nextAction: item.lessonTourFinale && isLast ? 'window.openLessonTourFinale()' : undefined,
    nextLabel: scene.nextLabel || (item.lessonTourFinale ? (isLast ? 'Continue to challenge' : 'Next scene') : undefined),
    leftPortrait: useHeroLeftPortrait ? heroPortraitSrc() : (item.portrait || ''),
    rightPortrait: useHeroLeftPortrait ? (item.portrait || '') : heroPortraitSrc(),
    leftName: useHeroLeftPortrait ? heroName : leftName,
    rightName: useHeroLeftPortrait ? leftName : heroName,
    leftRole: useHeroLeftPortrait ? heroRoleDisplayName() : (item.speakerRole || 'Final boss'),
    rightRole: useHeroLeftPortrait ? (item.speakerRole || 'Final boss') : heroRoleDisplayName()
  });
  modal(scene.headline || `Data Center Tour: Room ${index+1}`, '', content, '', {img:item.portrait || 'assets/portraits/multiomics/data_breacher.png'});
  const elderTentTiming = isStory2ElderTent
    ? { charDelay: Number(scene.charDelay || item.charDelay || 34), bubblePause: Number(scene.bubblePause || item.bubblePause || 900) }
    : { charDelay: 15, bubblePause: 190 };
  runTourBubbleSequence($('tourBubbleLayer'), blocks, heroName, leftName, index, ()=>{
    const btn = $('tourNextBtn');
    if(btn) btn.disabled = false;
    setFeedback(scene.feedback || item.tourFeedback || `Scene ${index+1} of ${scenes.length} complete. Continue when you are ready.`);
  }, elderTentTiming.charDelay, {bubblePause: elderTentTiming.bubblePause});
}

window.openLessonTourFinale = function(){
  if(!activeOfferTour?.item) return;
  openLessonTourFinale(activeOfferTour.item);
};
window.beginLessonTourExam = function(){
  const item = activeOfferTour?.item;
  if(!item) return;
  stopTypewriter();
  $('modal').classList.remove('caseModal','offerModal','teachModal','dialoguePosterModal','gameManualModal','storyStartModal','tourModal');
  $('modal').style.display='none';
  setModalOverlayState(false);
  setTimeout(()=>openTrainingLesson(item, true), 20);
};
function openLessonTourFinale(item){
  applyTourMusic(item, {restart:false}, item.lessonTourFinale || null);
  activeOfferTour = { item, sceneIndex: (item.tourScenes || []).length };
  $('modal').classList.remove('caseModal','teachModal','offerModal','alarmMode','gameManualModal');
  $('modal').classList.add('dialoguePosterModal','tourModal');
  const heroName = heroDisplayName();
  const leftName = item.speakerName || 'Final boss';
  const finale = item.lessonTourFinale || {};
  const dialogue = fillTemplate(finale.dialogue || '', {heroName});
  const blocks = parseDialogueBlocks(dialogue);
  const useHeroLeftPortrait = STORY?.id === 'cancer-biology' && item?.id === 'story5_scene_18';
  const isStory2ElderTent = STORY?.id === 'multiomics-fundamentals' && item?.id === 'mo_elder_finale';
  const content = renderDataCenterCinematic({
    kind: `choiceCinematic ${isStory2ElderTent ? 'story2ElderTour story2ElderFinale' : ''}`,
    dialogueScroll: isStory2ElderTent,
    badge: finale.badge || 'Finale',
    headline: finale.headline || 'Final Challenge',
    subtitle: finale.subtitle || 'Get ready',
    sceneImg: finale.sceneImg || item.sceneImg || '',
    sceneStyle: finale.sceneStyle || item.sceneStyle || '',
    footerText: finale.footerText || 'Prepare for the final exam.',
    leftPortrait: useHeroLeftPortrait ? heroPortraitSrc() : (item.portrait || ''),
    rightPortrait: useHeroLeftPortrait ? (item.portrait || '') : heroPortraitSrc(),
    leftName: useHeroLeftPortrait ? heroName : leftName,
    rightName: useHeroLeftPortrait ? leftName : heroName,
    leftRole: useHeroLeftPortrait ? heroRoleDisplayName() : (item.speakerRole || 'Final boss'),
    rightRole: useHeroLeftPortrait ? (item.speakerRole || 'Final boss') : heroRoleDisplayName(),
    actions: [
      {id:'lessonTourStartBtn', label: finale.primaryLabel || 'Begin Final Exam', onclick:'window.beginLessonTourExam()'},
      {id:'lessonTourLeaveBtn', label: finale.secondaryLabel || 'Leave', onclick:'window.closeModal()', secondary:true, disabled:false}
    ]
  });
  modal(finale.headline || 'Final Challenge', '', content, '', {img:item.portrait || ''});
  const elderTentTiming = isStory2ElderTent
    ? { charDelay: Number(finale.charDelay || item.charDelay || 34), bubblePause: Number(finale.bubblePause || item.bubblePause || 900) }
    : { charDelay: 15, bubblePause: 190 };
  runTourBubbleSequence($('tourBubbleLayer'), blocks, heroName, leftName, 0, ()=>{
    const btn = $('lessonTourStartBtn');
    if(btn) btn.disabled = false;
    setFeedback(finale.feedback || 'The finale cinematic is complete. Begin the challenge when you are ready.');
  }, elderTentTiming.charDelay, {bubblePause: elderTentTiming.bubblePause});
}

function openCarriageChoice(item){
  applyTourMusic(item, {restart:false}, item.finalChoice || null);
  activeOfferTour = { item, sceneIndex: (item.tourScenes || []).length };
  $('modal').classList.remove('caseModal','teachModal','offerModal','alarmMode','gameManualModal');
  $('modal').classList.add('dialoguePosterModal','tourModal');
  const heroName = heroDisplayName();
  const leftName = item.speakerName || 'Mysterious carriage driver';
  const choice = item.finalChoice || {};
  const dialogue = fillTemplate(choice.dialogue || '', {heroName});
  const blocks = parseDialogueBlocks(dialogue);
  const content = renderDataCenterCinematic({
    kind: 'choiceCinematic',
    badge: 'Choice',
    headline: choice.headline || 'Your Data, Your Choice',
    subtitle: choice.subtitle || 'Final privacy decision',
    sceneImg: choice.sceneImg || item.sceneImg || 'assets/sprites/ambient/story3/black_carriage_team.png',
    footerText: choice.footerText || 'Choose carefully.',
    actions: [
      {id:'choiceYesBtn', label: choice.yesLabel || 'Yes', onclick:'window.acceptCarriageDeal()'},
      {id:'choiceNoBtn', label: choice.noLabel || 'No', onclick:'window.rejectCarriageDeal()', secondary:true}
    ]
  });
  modal(choice.headline || 'Your Data, Your Choice', '', content, '', {img:item.portrait || 'assets/portraits/multiomics/data_breacher.png'});
  runTourBubbleSequence($('tourBubbleLayer'), blocks, heroName, leftName, 'choice', ()=>{
    const yesBtn = $('choiceYesBtn');
    const noBtn = $('choiceNoBtn');
    if(yesBtn) yesBtn.disabled = false;
    if(noBtn) noBtn.disabled = false;
    setFeedback('Final choice: protect the data or risk losing control of it.');
  }, 15);
}

function openCarriageAlarm(item){
  applyTourMusic(item, {restart:false}, item.alarmScene || null);
  $('modal').classList.remove('caseModal','teachModal','offerModal');
  $('modal').classList.add('dialoguePosterModal','tourModal','alarmMode');
  const heroName = heroDisplayName();
  const leftName = 'System alarm';
  const alarm = item.alarmScene || {};
  const dialogue = fillTemplate(alarm.dialogue || '', {heroName});
  const blocks = parseDialogueBlocks(dialogue);
  const content = renderDataCenterCinematic({
    kind: 'alarmCinematic',
    badge: 'Alert',
    headline: alarm.headline || 'Alert! Information Stolen',
    subtitle: alarm.subtitle || 'Unauthorized transfer detected',
    sceneImg: alarm.sceneImg || item.sceneImg || 'assets/sprites/ambient/story3/black_carriage_team.png',
    footerText: alarm.footerText || 'Sensitive data is being copied right now.',
    actions: [
      {id:'offerAlarmBtn', label:'Call Sheriff Biscuit', onclick:'window.callSheriffBiscuit()'}
    ]
  });
  modal(alarm.headline || 'Alert! Information Stolen', '', content, '', {img:item.portrait || 'assets/portraits/multiomics/data_breacher.png'});
  runTourBubbleSequence($('tourBubbleLayer'), blocks, heroName, leftName, 'alarm', ()=>{
    const btn = $('offerAlarmBtn');
    if(btn) btn.disabled = false;
    setFeedback('Alarm triggered: the operation has stolen and copied private information.');
  }, 15);
}

function openCarriageEnding(item, branch='yes'){
  applyTourMusic(item, {restart:false}, branch === 'yes' ? (item.yesEnding || null) : (item.noEnding || null));
  $('modal').classList.remove('caseModal','teachModal','offerModal','alarmMode','gameManualModal');
  $('modal').classList.add('dialoguePosterModal','tourModal');
  const heroName = heroDisplayName();
  const isYes = branch === 'yes';
  const ending = isYes ? (item.yesEnding || {}) : (item.noEnding || {});
  const leftName = isYes ? 'Sheriff Buck Biscuit' : 'Sheriff Dalton';
  const leftImg = isYes ? 'assets/sprites/ambient/multiomics/big_belly_sheriff_portrait.png' : 'assets/portraits/sheriff_dalton.png';
  const dialogue = fillTemplate(ending.dialogue || '', {heroName});
  const blocks = parseDialogueBlocks(dialogue);
  const content = renderDataCenterCinematic({
    kind: isYes ? 'yesEndingCinematic' : 'noEndingCinematic',
    badge: 'Finale',
    headline: ending.headline || (isYes ? 'Sheriff Buck Biscuit to the Rescue' : 'Sheriff Dalton Stops the Scheme'),
    subtitle: ending.subtitle || 'Case closed',
    sceneImg: ending.sceneImg || item.sceneImg || 'assets/sprites/ambient/story3/black_carriage_team.png',
    footerText: ending.footerText || 'The town is safer because the data scheme has been stopped.',
    actions: [
      {id:'offerEndingCloseBtn', label: STORY.completionLabel || 'Close the city case', onclick:'window.finishStory3DataCase()'}
    ]
  });
  modal(ending.headline || 'Case closed', '', content, '', {img:leftImg});
  runTourBubbleSequence($('tourBubbleLayer'), blocks, heroName, leftName, isYes ? 'yesEnding' : 'noEnding', ()=>{
    const btn = $('offerEndingCloseBtn');
    if(btn) btn.disabled = false;
    setFeedback('The data breacher has been arrested and the city case is ready to close.');
  }, 15);
}


function openPrivacyWarningPosterCase(item){
  $('modal').classList.remove('caseModal','teachModal','offerModal','tourModal','gameManualModal','lessonModal','oceanLessonModal');
  $('modal').classList.add('dialoguePosterModal','caseModal');
  const heroName = heroDisplayName();
  const heroImg = hero?.portrait || hero?.selectArt || '';
  const posterImg = item.posterImg || 'assets/sprites/ambient/story3/privacy_warning_poster.png';
  const blocks = parseDialogueBlocks(`${heroName}:
This poster is not just decoration. It is warning the whole town about a privacy theft.

Case Notes:
Ask the detective questions: Who collected the data? Did people agree? Where is it stored? Who can copy it? Who profits from it?

${heroName}:
If this clue is right, the crime is not only about money. It is about trust, consent, and control over biomedical data.

Case Notes:
Good thinking. Keep reading every clue carefully, then follow the trail toward the data center.`);
  const content = renderDialoguePoster({
    kind: 'privacyWarningPosterCase',
    headline: 'Privacy Warning Poster',
    subtitle: 'Evidence clue · Bank district',
    sceneImg: posterImg,
    sceneStyle: 'object-fit:contain;object-position:center center;background:#080b12;',
    leftTag: 'Evidence',
    leftImg: posterImg,
    leftName: 'Wanted Poster',
    leftRole: 'Data theft warning',
    rightTag: 'Detective',
    rightImg: heroImg,
    rightName: heroName,
    rightRole: hero?.role || 'City case investigator',
    dialogueId: 'privacyPosterDialogue',
    footerText: 'Case clue: a privacy warning means you should ask who has permission to use the data.',
    buttonId: 'privacyPosterCloseBtn',
    buttonLabel: 'Return to trail',
    buttonAction: 'window.closeModal()',
    buttonDisabled: true
  });
  modal(item.title || 'Privacy Warning Poster', '', content, '', {img:posterImg});
  storyState.discovered.add(item.id);
  renderProgress();
  updateObjectiveCard();
  updateHud();
  runDialogueSequence($('privacyPosterDialogue'), blocks, heroName, 'Case Notes', ()=>{
    const btn = $('privacyPosterCloseBtn');
    if(btn) btn.disabled = false;
    setFeedback('Clue inspected: privacy warnings are evidence. Keep following the data theft trail.');
  }, 16);
}

function openSheriffBriefing(item){
  $('modal').classList.remove('caseModal','teachModal','offerModal','tourModal','gameManualModal');
  $('modal').classList.add('dialoguePosterModal');
  const heroName = heroDisplayName();
  const sheriffImg = item.portrait || item.spriteImg || 'assets/sprites/ambient/multiomics/big_belly_sheriff_portrait.png';
  const sceneImg = STORY.segments?.[item.seg]?.bg || item.posterImg || 'assets/story3/city_2.png';
  const sheriffName = item.speakerName || 'Sheriff Buck Biscuit';
  const briefingText = `${sheriffName}:
Hey there, welcome! There’s data theft in town. Several people have brought complaints about someone stealing sensitive information. The reports all seem to point to the same suspect, the Data Breacher.

${heroName}:
I’ll keep watch and report back if I find anything.

${sheriffName}:
If you find out anything about this guy, let me know.`;
  const blocks = parseDialogueBlocks(briefingText);
  const content = renderDialoguePoster({
    kind: 'sheriffPoster',
    headline: 'Data Theft In Town',
    subtitle: 'Open case · Frontier biosecurity office',
    sceneImg,
    leftTag: 'Sheriff',
    leftImg: sheriffImg,
    leftName: sheriffName,
    leftRole: item.speakerRole || 'Town welcome marshal',
    rightTag: 'Detective',
    rightImg: hero?.portrait || hero?.selectArt || '',
    rightName: heroName,
    rightRole: hero?.role || 'Lead investigator',
    dialogueId: 'casePosterDialogue',
    footerText: 'Evidence note: the suspect poster and town reports all point to the Data Breacher.',
    buttonId: 'caseCloseBtn',
    buttonLabel: 'Accept case',
    buttonAction: 'window.closeModal()',
    buttonDisabled: true
  });
  modal(item.title || 'Sheriff briefing', '', content, '', {img:sheriffImg});
  runDialogueSequence($('casePosterDialogue'), blocks, heroName, sheriffName, ()=>{
    const btn = $('caseCloseBtn');
    if(btn) btn.disabled = false;
    setFeedback('Case accepted: watch for clues about the data theft suspect.');
  }, 18);
}


function buildWin(){
  const cards = STORY.winCards || [['Story complete', 'You completed the route and earned <b>{score}</b> Academy Points.']];
  const cardHtml = cards.map(([title,body])=>`<div class="winCard"><h3>${formatStoryText(title)}</h3><div>${formatStoryText(body)}</div></div>`).join('');
  const ctaHtml = certificateCtaHtml('story_complete', 'certificateCtaCard certificateCtaCardLarge');
  const winGrid = $('winGrid');
  if(winGrid){
    winGrid.classList.toggle('storyCompleteWithCta', !!ctaHtml);
    winGrid.innerHTML = window.OMICS_I18N.html(ctaHtml
      ? `<div class="winSummaryStack">${cardHtml}</div><div class="winCertificateColumn">${ctaHtml}</div>`
      : cardHtml);
  }
  const actions = document.querySelector('#win .btnRow');
  if(actions){
    actions.innerHTML = window.OMICS_I18N.html(`<button class="btn primary" onclick="window.returnToPathSelect()">Choose Path</button><button class="btn green" onclick="window.reviewCompletedStory()">Review Story</button>`);
  }
}

function openJournal(){
  const rows = storyLessonOrder().map(id=>{
    const lesson = lessonForId(id);
    const passed = storyState.lessonPassed.has(id) ? '✅' : '⬜';
    return `${passed} <b>${lesson.title}</b><br>${lesson.short}`;
  }).join('<br><br>');
  const ctaHtml = certificateCtaHtml('journal', 'certificateCtaJournal');
  const journalBody = `<b>${STORY.title}</b><br><br>${rows}${ctaHtml ? `<br><br>${ctaHtml}` : ''}`;
  modal('Training Journal', journalBody, '', `<button class="btn silver" onclick="window.closeModal()">Close</button>`, {icon:'📓'});
}



window.storyHint = function(){
  const routeSteps = (Array.isArray(STORY.hints) && STORY.hints.length)
    ? STORY.hints
    : (Array.isArray(STORY.objectiveSteps) && STORY.objectiveSteps.length)
      ? STORY.objectiveSteps
      : storyLessonOrder().map(id => ({id, kind:'lesson', text:lessonForId(id)?.title || id}));
  const steps = routeSteps.map(step => ({
    id: step.id,
    kind: step.kind || 'lesson',
    text: formatStoryText(step.text || lessonForId(step.id)?.title || step.id || 'Continue the route')
  })).filter(step => step.id);

  const next = steps.find(step => !itemDone(step.id, step.kind));

  let nearby = null;
  try {
    if(player && Array.isArray(HOTSPOTS) && HOTSPOTS.length){
      let best = null;
      let bestD = Infinity;
      HOTSPOTS.forEach(h => {
        if(!h || h.kind !== 'teacher' || !h.id) return;
        const step = steps.find(s => s.id === h.id);
        if(!step) return;
        const hy = (typeof teacherFootY === 'function') ? teacherFootY(h) : ((h.wy || 0) + 20);
        const d = dist(player.x, player.y, h.wx || 0, hy);
        if(d < bestD){
          bestD = d;
          best = step;
        }
      });
      if(best && bestD < 190) nearby = best;
    }
  } catch(err) {}

  let mode = 'complete';
  let chosen = null;
  let hintText = 'All checkpoints are complete. Stand near any teacher and click Story Hint to review that lesson, or use Review Story to revisit the route.';
  let hintHtml = escapeHtml(hintText);

  if(nearby){
    const nearbyDone = itemDone(nearby.id, nearby.kind);
    mode = nearbyDone ? 'nearby_review' : 'nearby_teacher';
    chosen = nearby;
    hintText = nearby.text;
    const lesson = lessonForId(nearby.id);
    const note = next && next.id !== nearby.id
      ? 'You are near this teacher, so this hint reviews this lesson. Step away from teachers to get the next route checkpoint instead.'
      : (!next
        ? 'All checkpoints are complete. This hint reviews the nearby teacher.'
        : 'You are near the current checkpoint teacher.');
    hintHtml = `<b>${escapeHtml(lesson?.title || 'Review this stop')}</b><br>${escapeHtml(hintText)}<br><br><span class="small">${escapeHtml(note)}</span>`;
  } else if(next){
    mode = 'next';
    chosen = next;
    hintText = next.text;
    hintHtml = escapeHtml(hintText);
  }

  saveProgressEvent('hint_used', {
    hintId: chosen?.id || null,
    hintKind: chosen?.kind || null,
    hintText,
    hintMode: mode,
    hintSource: (Array.isArray(STORY.hints) && STORY.hints.length) ? 'hints' : ((Array.isArray(STORY.objectiveSteps) && STORY.objectiveSteps.length) ? 'objectiveSteps' : 'lessonOrder')
  });
  modal('Story Hint', hintHtml, '', `<button class="btn primary" onclick="window.closeModal()">Continue</button>`, {icon:'💡'});
};


function markStory(id){
  if(storyState.discovered.has(id)) return false;
  storyState.discovered.add(id);
  renderProgress();
  updateObjectiveCard();
  updateHud();
  return true;
}





const TRAINING_CONCEPTS = [
  ['Toolkit choice','Start with a simple question, then choose a picture that helps you compare, group, or spot what stands out.'],
  ['Central tendency','Mean, median, and mode describe the center, or usual middle area, of biomedical measurements.'],
  ['Outliers','Extreme values can pull averages away from the rest of the data.'],
  ['Standard deviation','Standard deviation describes the usual distance of values from the mean.'],
  ['Normalization','Scaling puts different measurements on one fair ruler.'],
  ['Correlation heatmaps','Color matrices reveal which variables move together.'],
  ['Gene-expression heatmaps','Rows, columns, and colors reveal omics patterns.'],
  ['UMAP','A neighborhood map for similar cells or samples; useful for exploration.'],
  ['PCA','QC means quality control: a first check for sample structure, outliers, and batch effects.'],
  ['Volcano plots','A graph for two-group gene comparisons: left/right shows change size, height shows statistical support.'],
  ['FDR','False discovery rate: a guardrail for long gene lists when many tests are run.'],
  ['Integration','Combining plots, statistics, metadata, and biology into one defensible interpretation.']
];

const LESSON_ORDER = ['rafiq_start','lina_central_tendency','omar_outliers','idris_standard_deviation','safiya_normalization','nuri_correlation_heatmap','nuri_gene_heatmap','safiya_clustering','idris_pca','mira_final','sultan_finale'];

const LESSONS = window.OMICS_LESSONS || {};
let activeLessonId = null;
let activeVizRAF = 0;
let activeLessonPage = 'overview';
let activeQuestionIndex = 0;
let activeChoiceOrder = [];
let activeSlideIndex = 0;
let finalExamState = null;

function lessonForId(id){ return LESSONS[id] || LESSONS.nuri_heatmap; }
function academyMax(){ return storyLessonOrder().reduce((s,id)=>s + lessonForId(id).questions.length*10,0); }
function academyScore(value=storyState.lessonScore){
  const max = academyMax();
  const n = Number(value || 0);
  const safe = Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
  return max ? Math.min(safe, max) : safe;
}
function normalizeAcademyScore(value=storyState.lessonScore){
  const capped = academyScore(value);
  storyState.lessonScore = capped;
  return capped;
}
function academyScoreFromAnsweredQuestions(){
  const max = academyMax();
  const n = storyState.answeredQuestions instanceof Set ? storyState.answeredQuestions.size : 0;
  return Math.min(max, n * 10);
}
function hydrateAnsweredQuestionsFromCompletedLessons(){
  if(!(storyState.lessonPassed instanceof Set)) storyState.lessonPassed = new Set(storyState.lessonPassed || []);
  if(!(storyState.answeredQuestions instanceof Set)) storyState.answeredQuestions = new Set(storyState.answeredQuestions || []);
  storyState.lessonPassed.forEach(id=>{
    const lesson = lessonForId(id);
    (lesson.questions || []).forEach((_, i)=>storyState.answeredQuestions.add(`${id}:${i}`));
  });
}
function awardAcademyPoints(answerKey, points=10){
  if(!(storyState.answeredQuestions instanceof Set)) storyState.answeredQuestions = new Set(storyState.answeredQuestions || []);
  if(storyState.answeredQuestions.has(answerKey)) return false;
  const before = academyScore();
  storyState.answeredQuestions.add(answerKey);
  storyState.lessonScore = academyScore(before + points);
  return storyState.lessonScore > before;
}
function academyGrade(){
  const max = academyMax();
  const score = academyScore();
  const pct = max ? score / max : 0;
  if(pct >= .9) return 'Master Analyst';
  if(pct >= .7) return 'Data Detective';
  if(pct >= .45) return 'Pattern Scout';
  return 'Trainee';
}


function conceptChipHtml(lesson){
  return `<div class="conceptChips">${lesson.concepts.map(c=>`<span>${c}</span>`).join('')}</div>`;
}

function vizCard(title, text='', icon='', tone='blue'){
  return `<div class="vizCard tone-${tone}">${icon ? `<div class="vizCardIcon">${icon}</div>` : ''}<div class="vizCardTitle">${title}</div>${text ? `<div class="vizCardText">${text}</div>` : ''}</div>`;
}

function vizArrow(label='→'){
  return `<div class="vizArrow">${label}</div>`;
}

function vizFlow(cards, caption=''){
  return `<div class="vizFlow">${cards.join(vizArrow())}</div>${caption ? `<div class="graphicCaption">${caption}</div>` : ''}`;
}

function vizSplit(left, right, caption=''){
  return `<div class="vizSplit"><div class="vizPanel">${left}</div><div class="vizPanel">${right}</div></div>${caption ? `<div class="graphicCaption">${caption}</div>` : ''}`;
}

function vizTable(headers, rows, caption=''){
  const head = `<tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr>`;
  const body = rows.map(row=>`<tr>${row.map(cell=>`<td>${cell}</td>`).join('')}</tr>`).join('');
  return `<div class="vizTableWrap"><table class="vizTable">${head}${body}</table></div>${caption ? `<div class="graphicCaption">${caption}</div>` : ''}`;
}

function vizBadgeRow(items){
  return `<div class="vizBadgeRow">${items.map(([label,tone='blue'])=>`<span class="vizBadge tone-${tone}">${label}</span>`).join('')}</div>`;
}

function vizPixelGrid(pattern='cross'){
  const hot = new Set();
  if(pattern === 'cross'){
    [2,8,12,13,14,18,24].forEach(i=>hot.add(i));
  } else if(pattern === 'ring'){
    [6,7,8,11,13,16,17,18].forEach(i=>hot.add(i));
  } else if(pattern === 'mass'){
    [6,7,8,11,12,13,16,17,18,22].forEach(i=>hot.add(i));
  }
  return `<div class="pixelGrid">${Array.from({length:25},(_,i)=>`<span class="${hot.has(i)?'hot':''}"></span>`).join('')}</div>`;
}

function vizLayerColumns(labels){
  return `<div class="vizLayerFlow">${labels.map((item,idx)=>`<div class="vizLayerCol"><div class="vizLayerLabel">${item[0]}</div><div class="vizNeuronStack ${item[2]||''}">${Array.from({length:item[1]},()=>'<i></i>').join('')}</div></div>${idx<labels.length-1?vizArrow('➜'):''}`).join('')}</div>`;
}

function vizBars(bars){
  return `<div class="vizBars">${bars.map(([label,pct,tone='blue'])=>`<div class="vizBarRow"><span>${label}</span><div class="vizBar"><i class="tone-${tone}" style="width:${pct}%"></i></div><b>${pct}%</b></div>`).join('')}</div>`;
}

function vizClusterBoard(){
  return `<div class="vizClusterBoard"><span class="cluster green" style="left:10%;top:28%"></span><span class="cluster green" style="left:15%;top:38%"></span><span class="cluster green" style="left:21%;top:31%"></span><span class="cluster green" style="left:18%;top:46%"></span><span class="cluster blue" style="left:46%;top:20%"></span><span class="cluster blue" style="left:52%;top:33%"></span><span class="cluster blue" style="left:58%;top:24%"></span><span class="cluster blue" style="left:49%;top:41%"></span><span class="cluster purple" style="left:67%;top:58%"></span><span class="cluster purple" style="left:73%;top:66%"></span><span class="cluster purple" style="left:79%;top:58%"></span><span class="cluster purple" style="left:71%;top:48%"></span><span class="cluster red anomaly" style="left:87%;top:18%"></span></div>`;
}

function vizPromptExample(){
  return `<div class="vizPrompt"><div class="vizPromptLabel">Prompt</div><div class="vizPromptText">Summarize this tumor board note for a patient, in plain language, using 4 bullet points. Do not include identifiers.</div></div>`;
}

function getRichScaffoldDeck(lesson){
  const decks = {
overview:[
      {
        title:'Start with the question',
        body:'Before choosing a picture, ask what you want to learn from the data.',
        why:'A clear question helps you choose a picture with the right job.',
        visual: vizFlow([
          vizCard('Question','What do I want to know?','❓','blue'),
          vizCard('Picture','Choose a picture that helps answer it','🖼️','purple'),
          vizCard('Evidence','Use labels and context to explain it','🔎','green')
        ], 'Start with the question, then choose the picture that helps answer it.'),
        example:'If you want to compare two groups, choose a picture that makes the comparison easy to see.',
        takeaway:'The question comes before the picture.',
        check:'What should you ask before choosing a picture?'
      },
      {
        title:'Simple picture jobs',
        body:'A beginner-friendly picture often helps you compare, group, spot what stands out, or check your evidence.',
        why:'Learn the job of a picture first. The formal plot name can come later.',
        visual: `<div class="figureQuad easyPlotJobs">
          <div class="plotFigureCard"><div class="plotFigureTitle">Compare</div>${vizCard('Which is higher or lower?','Use this when you want a side-by-side answer.','⚖️','blue')}</div>
          <div class="plotFigureCard"><div class="plotFigureTitle">Group</div>${vizCard('Which things belong together?','Use this when similar items naturally gather.','👥','purple')}</div>
          <div class="plotFigureCard"><div class="plotFigureTitle">Spot what stands out</div>${vizCard('What looks unusual?','Use this when one value or pattern is different.','✨','gold')}</div>
          <div class="plotFigureCard"><div class="plotFigureTitle">Check evidence</div>${vizCard('What supports the idea?','Use labels and context before making a claim.','🔎','green')}</div>
        </div>`,
        example:'You can first say “I need a comparison picture” before learning the formal name of the plot.',
        takeaway:'Learn the job of the picture before memorizing its name.',
        check:'Which picture job would help you compare two groups?'
      },
      {
        title:'Use pictures with evidence',
        body:'A picture helps organize what you see. Then labels, context, and simple checks help you explain it well.',
        why:'A picture is a clue, not the whole story.',
        visual: vizFlow([
          vizCard('Picture clue','What do I notice?','👀','blue'),
          vizCard('Labels','What do the points or colors mean?','🏷️','purple'),
          vizCard('Context','What else could explain it?','🧭','gold'),
          vizCard('Claim','Now explain carefully','✅','green')
        ], 'A strong explanation uses both the picture and the evidence around it.'),
        example:'If one group looks higher than another, check the labels and context before deciding what it means.',
        takeaway:'Use pictures as clues, then support them with evidence.',
        check:'What should you check after seeing an interesting pattern?'
      }
    ],
central_tendency:[
      {
        title:'What does center mean?',
        body:'A center measure is one number that helps describe the usual middle area of a group of values.',
        why:'Students need this idea before choosing mean, median, or mode.',
        visual: vizFlow([
          vizCard('Dataset','Many values','📋','blue'),
          vizCard('Center','One helpful summary','🎯','purple'),
          vizCard('Question','Which center fits best?','❓','green')
        ], 'The center is a summary of where values usually sit.'),
        example:'For resting heart rate, a center value can help describe a patient baseline.',
        takeaway:'Center means the usual middle area, not every detail in the data.',
        check:'In plain language, what does a center measure describe?'
      },
      {
        title:'Mean: the balance point',
        body:'Add the values and divide by how many you have. The mean balances the whole set.',
        why:'The mean uses every value, so it is often a useful first summary when data is fairly balanced.',
        visual: vizSplit(
          `<div class="vizStoryTitle">Example values</div><div class="vizChipRow"><span class="vizChip tone-blue">2</span><span class="vizChip tone-blue">4</span><span class="vizChip tone-blue">6</span><span class="vizChip tone-blue">8</span></div><div class="vizPanelNote">Sum = 20</div>`,
          `<div class="vizStoryTitle">Mean</div>${vizCard('20 / 4 = 5','The average sits at 5.','⚖️','blue')}`,
          'Mean = total of the values divided by the number of values.'
        ),
        example:'For lab readings 10, 12, and 14, the mean is 12 because 10 + 12 + 14 = 36, and 36 / 3 = 12.',
        takeaway:'The mean is the average and uses the whole dataset.',
        check:'If the values sum to 30 and there are 5 values, what is the mean?'
      },
      {
        title:'Median: the middle',
        body:'Sort the values first. The median is the middle value, or the average of the two middle values.',
        why:'The median depends on order, which helps it stay steadier when extreme values appear.',
        visual: vizFlow([
          vizCard('Sort the set','3, 5, 7, 9, 11','🔢','purple'),
          vizCard('Find the middle','7 is in the center','🎯','green')
        ], 'Once the values are ordered, the middle tells you the median.'),
        example:'In 2, 4, 8, and 10, there are two middle values: 4 and 8. The median is their average, 6.',
        takeaway:'Median = the middle after sorting.',
        check:'What must you do before finding a median?'
      },
      {
        title:'Mode: the repeat winner',
        body:'The mode is the value that appears most often. It is useful when repeated values matter.',
        why:'Mode is often the easiest way to answer “what value shows up most?”',
        visual: vizSplit(
          `<div class="vizStoryTitle">Example values</div><div class="vizChipRow"><span class="vizChip tone-gold">0</span><span class="vizChip tone-gold">1</span><span class="vizChip tone-gold">2</span><span class="vizChip tone-red">5</span><span class="vizChip tone-red">5</span><span class="vizChip tone-gold">8</span></div>`,
          `<div class="vizStoryTitle">Mode</div>${vizCard('Mode = 5','It appears more often than the others.','🏆','gold')}`,
          'Mode is the most frequent value.'
        ),
        example:'In clinic visit counts 1, 2, 2, 2, 4, and 5, the mode is 2 because it repeats the most.',
        takeaway:'Mode helps when the most common value matters.',
        check:'Which value is the mode in 4, 4, 6, 7, 7, 7?'
      },
      {
        title:'Heart-rate baseline example',
        body:'Most days look similar, but Friday is unusually high. The mean is pulled upward by Friday, while the median stays closer to the usual day.',
        why:'This explains what “mean and median differ” means using the actual example.',
        visual: vizTable(['Day','Resting HR'], [['Mon','68'],['Tue','69'],['Wed','69'],['Thu','70'],['Fri','96']], 'The high Friday value pulls the mean upward. The median still represents the middle of the usual days.'),
        example:'A resting heart-rate baseline might use the median to reduce the effect of one unusual reading.',
        takeaway:'The mean can be affected by an unusual value; the median can better represent the usual pattern.',
        check:'Why might a wearable baseline use the median instead of only the mean?'
      }
    ],
outliers:[
      {
        title:'Start with a normal-looking set',
        body:'When values are balanced, mean and median usually sit close together.',
        why:'This gives a clear baseline before you see how one unusual value changes the story.',
        visual: vizSplit(
          `<div class="vizStoryTitle">Balanced values</div><div class="vizChipRow"><span class="vizChip tone-blue">4</span><span class="vizChip tone-blue">5</span><span class="vizChip tone-blue">5</span><span class="vizChip tone-blue">6</span><span class="vizChip tone-blue">7</span></div>`,
          `${vizTable(['Measure','Value'], [['Mean','5.4'],['Median','5']], '')}`,
          'Mean = 5.4 and median = 5, so they are close. These are values, not percentages.'
        ),
        example:'In 10, 11, 12, 13, and 14, the mean and median are both 12, so the set is balanced around the center.',
        takeaway:'A balanced set often gives similar center measures.',
        check:'When the data is balanced, what do you expect the mean and median to do?'
      },
      {
        title:'Add one strange value',
        body:'A very large or very small value can pull the mean toward it.',
        why:'The mean uses every value, so one extreme point can move it noticeably.',
        visual: vizFlow([
          vizCard('Usual values','4, 5, 5, 6, 7','📦','blue'),
          vizCard('Outlier added','+ 25','⚠️','red'),
          vizCard('Mean shifts','The average moves upward','📈','gold')
        ], 'One extreme value can change the mean more than it changes the median.'),
        example:'Adding 25 to 4, 5, 5, 6, 7 pulls the mean upward.',
        takeaway:'Outliers can distort the average.',
        check:'Which measure usually feels the outlier more strongly: mean or median?'
      },
      {
        title:'Watch the median',
        body:'The median usually moves less, because it depends on order rather than the size of each value.',
        why:'Mean and median are easiest to understand when you compare how each responds to the same outlier.',
        visual: vizSplit(
          `${vizTable(['Before outlier','Value'], [['Mean','5.4'],['Median','5']], '')}`,
          `${vizTable(['After adding 25','Value'], [['Mean','8.7'],['Median','5.5']], '')}`,
          'The mean jumps from 5.4 to 8.7, but the median only moves from 5 to 5.5.'
        ),
        example:'If the values are 4, 5, 5, 6, 7, and 25, the median is still near the middle of the usual values.',
        takeaway:'Median is often the steadier center when outliers appear.',
        check:'Why is the median usually more robust than the mean?'
      },
      {
        title:'Biomedical example',
        body:'One bad wearable reading or one unusual patient value can distort the average.',
        why:'Real data can contain sensor spikes, data-entry errors, or rare but meaningful biology.',
        visual: vizTable(['Patient reading','Heart rate'], [['A','71'],['B','73'],['C','72'],['D','74'],['Sensor spike','190']], 'The final value may be a recording error or a true alert. Either way, it changes the mean a lot.'),
        example:'A single heart-rate spike can raise the mean enough to make the patient look less stable than they usually are.',
        takeaway:'Outliers should trigger investigation, not blind trust.',
        check:'What would you do after spotting a possible sensor spike?'
      },
      {
        title:'Bring it together',
        body:'When mean and median are far apart, ask whether the data is skewed or contains outliers.',
        why:'This builds a quick interpretation habit you can use immediately.',
        visual: vizFlow([
          vizCard('Mean ≈ Median','Balanced data','🙂','green'),
          vizCard('Mean ≠ Median','Check skew or outliers','🔎','gold')
        ], 'Comparing mean and median is a quick screen for strange values.'),
        example:'If the mean is much higher than the median, a high outlier or right-skew may be present.',
        takeaway:'A gap between mean and median is a clue worth checking.',
        check:'What does a big gap between mean and median suggest?'
      }
    ],
standard_deviation:[
      {
        title:'The center is not enough',
        body:'Two datasets can share the same mean but have very different spread. Spread means how wide or narrow the values are.',
        why:'The mean is not the whole explanation; two datasets can share a center and still behave very differently.',
        visual: vizTable(['Dataset A','Dataset B'], [['99','0'],['100','100'],['101','200']], 'Both sets have mean 100, but Dataset B is much more spread out.'),
        example:'Two classes can both average 80 on a quiz, but one class might have scores from 78 to 82 while another ranges from 50 to 100.',
        takeaway:'Same mean does not mean same variability.',
        check:'Which dataset looks more spread out?'
      },
      {
        title:'Define deviation',
        body:'A deviation is how far a value is from the mean. It can be negative if the value is below the mean or positive if it is above the mean.',
        why:'This helps because standard deviation is built from distances from the mean.',
        visual: vizFlow([
          vizCard('Mean = 10','Use 10 as the reference','🎯','blue'),
          vizCard('8 has deviation -2','8 - 10 = -2','⬇️','purple'),
          vizCard('12 has deviation +2','12 - 10 = +2','⬆️','green')
        ], 'A deviation is value minus mean.'),
        example:'If the mean heart rate is 70, then 65 has deviation -5 and 76 has deviation +6.',
        takeaway:'Deviation means distance and direction from the mean.',
        check:'What does deviation mean in plain language?'
      },
      {
        title:'Tight vs wide data',
        body:'Small standard deviation means values cluster close to the mean; large standard deviation means they spread out.',
        why:'This helps you see that tight values stay close together, while wide values are farther from the mean.',
        visual: vizSplit(
          `<div class="vizStoryTitle">Tight values</div><div class="vizChipRow"><span class="vizChip tone-green">98</span><span class="vizChip tone-green">100</span><span class="vizChip tone-green">102</span></div><div class="vizPanelNote">Close to mean 100 → smaller SD</div>`,
          `<div class="vizStoryTitle">Wide values</div><div class="vizChipRow"><span class="vizChip tone-red">60</span><span class="vizChip tone-red">100</span><span class="vizChip tone-red">140</span></div><div class="vizPanelNote">Far from mean 100 → larger SD</div>`,
          'These are actual example values, not percentages.'
        ),
        example:'A stable biomarker such as 98, 100, 102 has lower SD than noisy readings such as 60, 100, 140.',
        takeaway:'Low SD = tightly grouped. High SD = widely spread.',
        check:'Which type of data has the larger SD: tight or wide?'
      },
      {
        title:'Why square deviations?',
        body:'Distances below and above the mean can cancel out if we add them directly. Squaring makes negative and positive distances both count as distance. The square root then turns the result back into a normal distance, such as beats per minute instead of squared beats.',
        why:'This explains why the formula has both a square and a square root.',
        visual: vizSplit(
          `<div class="vizStoryTitle">Without squaring</div><div class="vizPanelNote">-2 and +2 would add to 0, even though both are 2 away.</div>`,
          `<div class="vizStoryTitle">With squaring</div><div class="vizPanelNote">(-2)² = 4 and (+2)² = 4, so both count as distance.</div>`,
          'Squaring prevents positive and negative deviations from canceling out.'
        ),
        example:'A value 2 below the mean and a value 2 above the mean are both equally far away.',
        takeaway:'Squaring stops cancellation; the square root returns the answer to a normal distance scale.',
        check:'Why do we square deviations before taking the square root?'
      },
      {
        title:'What is a z-score?',
        body:'A z-score tells how far one value is from the mean using standard deviation units. A z-score of +2 means the value is two standard deviations above the mean; -1 means one standard deviation below.',
        why:'This gives the later tool a simple meaning before students see it in formulas or quality-control checks.',
        visual: vizFlow([
          vizCard('Mean','0 SD away','🎯','blue'),
          vizCard('z = +1','1 SD above mean','⬆️','purple'),
          vizCard('z = -1','1 SD below mean','⬇️','green')
        ], 'Z-scores describe distance from the mean using standard deviation as the ruler.'),
        example:'If the mean is 100 and the SD is 10, a value of 120 has z = +2 because it is 20 points, or 2 SDs, above the mean.',
        takeaway:'A z-score is a distance-from-the-mean score measured in SD units.',
        check:'What does a z-score tell you in plain language?'
      },
      {
        title:'Precision medicine example',
        body:'A patient value far from their usual range of readings may be more important than a value that is only a little high or low.',
        why:'Variability matters in medicine because “unusual for this patient” can be clinically meaningful.',
        visual: vizTable(['Week','Glucose reading'], [['1','101'],['2','99'],['3','100'],['4','138']], 'The first three readings are tightly grouped. The final reading is much farther from that patient’s usual records.'),
        example:'A lab value far outside a patient’s usual readings may deserve extra attention.',
        takeaway:'Spread helps define what unusual means for that patient’s records.',
        check:'Why is spread useful alongside the mean in patient monitoring?'
      }
    ],
normalization:[
      {
        title:'Different rulers cause trouble',
        body:'Age, cholesterol, heart rate, and gene counts can have very different units and ranges.',
        why:'Raw numbers are not always directly comparable, especially when they use different units.',
        visual: vizTable(['Feature','Example value'], [['Age','52 years'],['Cholesterol','180 mg/dL'],['Heart rate','72 bpm']], 'These numbers live on different scales, so the largest raw number is not automatically the most important.'),
        example:'A cholesterol value near 180 should not automatically dominate a heart-rate value near 72 just because it is numerically bigger.',
        takeaway:'Raw units are not a fair common ruler.',
        check:'Why is comparing raw 180 and raw 72 not a fair comparison?'
      },
      {
        title:'What is range?',
        body:'First find the smallest and largest values. The range is the distance between them: largest value minus smallest value.',
        why:'Range must be defined before min-max normalization uses it.',
        visual: vizFlow([
          vizCard('Smallest value','40','⬇️','blue'),
          vizCard('Largest value','70','⬆️','red'),
          vizCard('Range','70 - 40 = 30','📏','purple')
        ], 'Range means largest minus smallest.<br>Unit check: Make sure all values use the same unit before finding the range.'),
        example:'For 12, 18, and 27, the range is 15 because 27 - 12 = 15.',
        takeaway:'Range is the full distance from minimum to maximum.',
        check:'How do you find the range of a set of values?'
      },
      {
        title:'Normalize to a shared range',
        body:'Min-max normalization moves each value onto a 0-to-1 scale, where the smallest becomes 0, the largest becomes 1, and middle values show their position between them.',
        why:'A shared range makes features easier to compare because each value is judged against its own minimum and maximum.',
        visual: vizTable(['Raw value','Calculation','Normalized value','Meaning'], [
          ['40','(40 - 40) / 30','0.00','minimum of this feature'],
          ['55','(55 - 40) / 30','0.50','halfway between min and max'],
          ['70','(70 - 40) / 30','1.00','maximum of this feature']
        ], 'Range = 70 - 40 = 30, so each raw value becomes a position on the same 0-to-1 ruler.'),
        example:'We normalize all three values: 40 becomes 0.00, 55 becomes 0.50, and 70 becomes 1.00, so the numbers can be compared on one fair ruler.',
        takeaway:'Min-max normalization turns each raw value into a position between 0 and 1.',
        check:'How do 40, 55, and 70 change after min-max normalization?'
      },
      {
        title:'Read each value as a position',
        body:'A normalized value shows how far a sample is between the minimum and maximum of that feature.',
        why:'This makes the transformed values intuitive instead of mysterious.',
        visual: `${vizBars([['0.00 = minimum',0,'blue'],['0.35 = lower-middle',35,'purple'],['0.80 = high in range',80,'green'],['1.00 = maximum',100,'gold']])}<div class="graphicCaption">Normalized values describe position on the feature’s own scale.</div>`,
        example:'A normalized cholesterol value of 0.80 means the sample is near the high end of that feature’s observed range.',
        takeaway:'Normalized values describe relative position, not original units.',
        check:'What does a normalized value of 0.80 tell you?'
      },
      {
        title:'Bring it together',
        body:'Normalization does not make bad data good, but it makes fair comparison possible. You still need to check missing values, wrong labels, outliers, and batch effects. A batch effect means a difference caused by how or when data was processed, not by the biology being studied.',
        why:'Preprocessing helps with scale, but it does not solve every data-quality problem.',
        visual: vizFlow([
          vizCard('Good for scale','Makes values comparable','📐','green'),
          vizCard('Still check quality','Missing values, labels, outliers','🔎','purple'),
          vizCard('Batch effect','Processing group causes a pattern','🛠️','gold')
        ], 'Normalize for fair comparison, then keep checking data quality and context.'),
        example:'If all Tuesday samples look different after normalization, the Tuesday processing batch may be the reason, not biology.',
        takeaway:'Normalization helps scale, but quality checks still matter.',
        check:'What can normalization help with, and what can it not fix?'
      }
    ],
summary:[
      {
        title:'Choose the plot for the question',
        body:'Start by matching the question to the right visual lens.',
        why:'Final integration starts with picking the right tool before making claims.',
        visual: vizFlow([
          vizCard('Pattern','Heatmap','🟦','blue'),
          vizCard('Neighborhood','UMAP','🧭','purple'),
          vizCard('QC','PCA','📘','green'),
          vizCard('Evidence','Volcano','🌋','gold')
        ], 'Every final interpretation starts with the right visual question.'),
        example:'If you want the strongest differential-expression hits, a volcano plot is more useful than PCA.',
        takeaway:'Tool choice comes before interpretation.',
        check:'Which plot would you use for a QC check?'
      },
      {
        title:'Check for technical traps',
        body:'If a pattern follows day, site, machine, or reagent, think about batch effects.',
        why:'The best analysts check whether the signal is technical before calling it biology.',
        visual: vizSplit(
          `${vizCard('Biology pattern','Samples separate by disease group','🧬','green')}`,
          `${vizCard('Technical pattern','Samples separate by sequencing day','🛠️','red')}`,
          'A strong pattern still needs metadata to explain what it means.'
        ),
        example:'A PCA split by sequencing day is a batch warning, not a biological discovery.',
        takeaway:'Metadata explains patterns.',
        check:'What metadata would you color on PCA to test for batch effects?'
      },
      {
        title:'Build the evidence interpretation',
        body:'The strongest conclusions combine center, spread, normalization, visual patterns, statistical evidence, and biology.',
        why:'The final goal is not memorizing plot names; it is learning how to assemble evidence.',
        visual: vizFlow([
          vizCard('Center + spread','Mean, median, mode, SD','⚖️','blue'),
          vizCard('Fair scale','Normalization','📐','purple'),
          vizCard('Visual pattern','Heatmaps / UMAP / PCA','📊','green'),
          vizCard('Statistical evidence','Volcano / p / FDR','🌋','gold'),
          vizCard('Biology','Context + meaning','🧬','red')
        ], 'The final interpretation is strongest when every layer supports the same conclusion.'),
        example:'A gene-expression claim is strongest when the heatmap pattern, PCA context, volcano evidence, and biological labels all agree.',
        takeaway:'Strong science stories integrate multiple clues.',
        check:'Name two kinds of evidence you would combine before making a final claim.'
      }
    ],
correlation_heatmap:[
      {
        title:'Start with pairs',
        body:'Correlation compares two variables at a time and asks whether they rise or fall together across the same samples.',
        why:'The pairwise idea comes first; then the full matrix feels intuitive.',
        visual: vizSplit(
          `<div class="vizStoryTitle">Example pair</div>${vizTable(['Sample','Heart rate','Temperature'], [['A','72','36.8'],['B','78','37.2'],['C','85','37.7']], '')}`,
          `${vizCard('Move together','Both values increase across samples.','🔗','blue')}<div class="vizPanelNote">This is the intuition behind positive correlation.</div>`,
          'Correlation begins by comparing two variables at once.'
        ),
        example:'If heart rate and temperature both rise together across the same samples, the correlation may be positive.',
        takeaway:'Correlation asks whether two measurements move together.',
        check:'What is the first question correlation asks about two variables?'
      },
      {
        title:'Calculate one correlation value',
        body:'A correlation value is a number from -1 to +1. A value near +1 means two variables usually move up together, a value near -1 means one goes up while the other goes down, and a value near 0 means there is little pattern.',
        why:'This shows that the numbers in the matrix are relationship scores, not normalized age, heart-rate, or cholesterol values.',
        visual: vizSplit(
          `${vizTable(['Sample','HR','Cholesterol'], [['A','70','150'],['B','78','165'],['C','86','180']], '')}`,
          `${vizCard('Correlation ≈ +1','HR and cholesterol rise together in this tiny example.','📈','green')}<div class="vizPanelNote">Real software calculates this across all samples.</div>`,
          'The result is one relationship score for that pair of variables.'
        ),
        example:'If HR and cholesterol tend to rise together across patients, their correlation value may be positive.',
        takeaway:'Correlation values are relationship scores from -1 to +1.',
        check:'Are the numbers inside a correlation matrix raw values, normalized values, or relationship scores?'
      },
      {
        title:'Build a matrix',
        body:'A correlation matrix is a table that compares every variable with every other variable. The same variables appear in both the rows and columns, and each cell is a correlation value.',
        why:'The matrix turns many pairwise comparisons into one organized view.',
        visual: vizTable(['','Age','HR','Chol'], [['Age','1.00','0.20','0.34'],['HR','0.20','1.00','0.55'],['Chol','0.34','0.55','1.00']], 'These are correlation scores, not normalized Age, HR, or Chol values. The diagonal is 1.00 because each variable perfectly matches itself.'),
        example:'Age-HR = 0.20 means Age and HR have a weak positive relationship in this example, not that age was normalized to 0.20.',
        takeaway:'A matrix is a table of pairwise relationship scores.',
        check:'Why is the diagonal of a correlation matrix usually strongest?'
      },
      {
        title:'Turn the matrix into color',
        body:'A heatmap makes strong and weak correlations easier to scan. Each cell shows one correlation value between two variables: the row variable and the column variable.',
        why:'Color helps the eye find the strongest relationships quickly.',
        visual: `<div class="centeredHeatmapPanel"><div class="plotFigureCard compactPlotCard"><div class="plotFigureTitle">Correlation heatmap</div><div class="heatmapGraphic centeredHeatmapGraphic"><div class="miniHeatmap"><span class="warm"></span><span></span><span class="gold"></span><span></span><span class="warm"></span><span></span><span class="gold"></span><span></span><span class="warm"></span></div><div class="graphicCaption">The heatmap is the matrix shown as color.</div></div></div></div>`,
        example:'A darker or warmer cell can help you notice a stronger relationship quickly, then you read the row and column labels to identify the variables.',
        takeaway:'Heatmaps turn many pairwise relationships into one readable picture.',
        check:'What does the color of one heatmap cell stand for?'
      },
      {
        title:'Read a small heatmap example',
        body:'Read a heatmap cell by following three steps: find the strong color, read the row label, read the column label, then explain the relationship carefully.',
        why:'A small example shows exactly how to move from color to interpretation.',
        visual: `<div class="figureSupportGrid"><div class="plotFigureCard"><div class="plotFigureTitle">Small reading example</div>${vizTable(['','Sleep','Energy','Screen'], [['Sleep','1.00','0.80','-0.60'],['Energy','0.80','1.00','-0.40'],['Screen','-0.60','-0.40','1.00']], '')}</div><div class="supportFlowCard"><div class="supportStep"><b>Strong cell</b><span>Sleep and Energy = 0.80</span></div><div class="supportArrow">→</div><div class="supportStep"><b>Careful reading</b><span>More sleep is associated with more energy in this example.</span></div></div></div>`,
        example:'A Sleep-Energy value of 0.80 means they move together strongly in this example; it does not prove sleep is the only cause of energy.',
        takeaway:'A strong cell becomes meaningful only after you read its row and column labels.',
        check:'What should you read immediately after spotting a strong cell?'
      },
      {
        title:'Remember the limitation',
        body:'Correlation is association, not proof of causation. Association means two things move together. Causation means one thing directly makes the other change.',
        why:'This is one of the most important interpretation habits in all of data science.',
        visual: vizSplit(
          `${vizTable(['Day','Temperature','Ice cream sales'], [['Mon','70°F','40'],['Tue','80°F','65'],['Wed','90°F','90']], '')}`,
          `${vizCard('Association','Hotter days and more ice cream sales move together.','🔗','green')}<div class="vizPanelNote">The chart alone does not prove temperature is the only cause.</div>`,
          'A strong relationship is a clue that needs context, mechanism, or follow-up evidence.'
        ),
        example:'Exercise minutes and heart rate may be associated, but you still need context before claiming a direct cause.',
        takeaway:'Use correlation as a clue, not as automatic proof.',
        check:'Why is a strong correlation not enough to prove causation?'
      }
    ],
gene_heatmap:[
      {
        title:'Rows, columns, and color first',
        body:'Rows are one type of item, such as genes or samples. Columns are another type of item, such as conditions or groups. Color shows the measured value, such as high or low expression.',
        why:'Students need the map key before interpreting the pattern.',
        visual: `<div class="figureSupportGrid"><div class="plotFigureCard"><div class="plotFigureTitle">Gene-expression heatmap</div><div class="heatmapGraphic"><div class="miniHeatmap"><span></span><span></span><span class="warm"></span><span class="warm"></span><span class="gold"></span><span class="gold"></span><span></span><span></span><span class="warm"></span><span class="warm"></span><span></span><span></span><span class="gold"></span><span class="gold"></span><span></span><span></span><span></span><span></span><span class="warm"></span><span class="warm"></span><span></span><span></span><span class="warm"></span><span class="warm"></span></div><div class="graphicCaption">Rows x columns become colored cells.</div></div></div><div class="supportFlowCard"><div class="supportStep"><b>Rows</b><span>Genes or samples</span></div><div class="supportStep"><b>Columns</b><span>Samples, groups, or conditions</span></div><div class="supportStep"><b>Color</b><span>Measured value, such as expression</span></div></div></div>`,
        example:'In one common gene-expression heatmap, rows are genes and columns are patient samples.',
        takeaway:'Read rows, columns, and the color key before interpreting the pattern.',
        check:'What do rows, columns, and color tell you in a heatmap?'
      },
      {
        title:'Columns are samples',
        body:'Columns can stand for samples, cells, patients, time points, treatments, or experimental conditions.',
        why:'Once the rows are clear, the columns complete the grid.',
        visual: vizFlow([
          vizCard('Column 1','Sample A','🧫','green'),
          vizCard('Column 2','Patient B','🧑','blue'),
          vizCard('Column 3','Treatment C','🧪','purple')
        ], 'The columns tell you where each set of measurements came from.'),
        example:'A column might be one patient sample, one cell, or one treatment condition.',
        takeaway:'Columns identify the samples or conditions being compared.',
        check:'What kinds of things can the columns stand for?'
      },
      {
        title:'Color is the signal',
        body:'Color shows how high or low the expression is, so always check the legend.',
        why:'Without the legend, warm or cool colors can be interpreted in the wrong direction.',
        visual: `<div class="figureSupportGrid"><div class="plotFigureCard"><div class="plotFigureTitle">Color legend</div>${vizBadgeRow([['Cool = lower','blue'],['Warm = higher','red']])}</div><div class="supportFlowCard"><div class="supportStep"><b>Ask first</b><span>What value does this color represent?</span></div><div class="supportArrow">→</div><div class="supportStep"><b>Then interpret</b><span>High or low expression depends on the legend.</span></div></div></div>`,
        example:'A warm cell may indicate a gene is more highly expressed in that sample or condition.',
        takeaway:'Always read the color scale before you interpret a heatmap.',
        check:'Why should you check the legend before interpreting heatmap colors?'
      },
      {
        title:'Look for blocks',
        body:'Blocks of similar color can suggest co-expressed genes or a shared sample pattern.',
        why:'The block pattern is the main visual clue that makes heatmaps useful.',
        visual: vizFlow([
          vizCard('Gene block','Several genes share a pattern','🧩','blue'),
          vizCard('Sample block','A subgroup of samples looks similar','👥','purple'),
          vizCard('Possible pattern','Now ask what biology or condition explains it','🔎','gold')
        ], 'Blocks can hint at pathways, signatures, or sample groups.'),
        example:'A warm block across treatment samples may suggest a treatment-response pattern.',
        takeaway:'Shared color blocks are clues to coordinated behavior.',
        check:'What can a strong color block suggest in a gene-expression heatmap?'
      },
      {
        title:'Support the block',
        body:'A block of similar colors may suggest a real biological pattern, but it is a clue, not proof.',
        why:'Heatmaps are powerful, but easy to over-interpret without context.',
        visual: vizFlow([
          vizCard('Normalize','Make the scale fair','📐','green'),
          vizCard('Read metadata','Condition, batch, tissue','🏷️','purple'),
          vizCard('Follow up','Check genes, pathways, or tests','✅','blue')
        ], 'Check normalization, metadata, batch effects, and follow-up before trusting the block.'),
        example:'A sample block might reflect treatment group, or it might reflect collection day if the metadata is not checked.',
        takeaway:'A heatmap block becomes stronger when the context agrees.',
        check:'What extra checks help you trust a heatmap block?'
      }
    ],
umap:[
      {
        title:'Each dot is one observation',
        body:'In many UMAP plots, each dot is one observation, such as one cell or one sample. UMAP places dots based on similarity, not because the dots are sitting on a real physical map.',
        why:'UMAP helps make a huge data table easier to see before you label clusters or make a biological claim.',
        visual: `<div class="plotFigureCard"><div class="plotFigureTitle">UMAP plot</div><div class="umapGraphic"><div class="umapDots clusterA"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="umapDots clusterB"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="umapDots clusterC"><i></i><i></i><i></i><i></i><i></i></div><div class="graphicCaption">Each dot is a cell or sample.</div></div></div>`,
        example:'In single-cell data, each dot often stands for one cell.',
        takeaway:'UMAP dots represent individual observations.',
        check:'What does one dot usually stand for in a single-cell UMAP?'
      },
      {
        title:'Nearby dots are similar',
        body:'UMAP places similar cells or samples near one another.',
        why:'This is the central reading skill to practice before interpreting clusters.',
        visual: vizFlow([
          vizCard('Dot A','similar profile','🟢','green'),
          vizCard('Near Dot B','similar neighbor','🔵','blue'),
          vizCard('Far Dot C','more different profile','🟣','purple')
        ], 'Distance on the map mainly helps with local similarity.'),
        example:'A cluster of immune cells may gather because they share similar expression profiles.',
        takeaway:'Nearby dots usually mean more similar profiles.',
        check:'What does it usually mean when two dots land close together?'
      },
      {
        title:'Clusters need labels',
        body:'A visible cluster is only the beginning. You still need evidence to name it.',
        why:'Avoid treating the color or cluster shape as the final answer by itself.',
        visual: vizFlow([
          vizCard('See a cluster','The shape is a clue','👀','blue'),
          vizCard('Check marker genes','What genes define it?','🧬','green'),
          vizCard('Check metadata','What samples are inside?','🏷️','purple'),
          vizCard('Name carefully','Now assign a label','✍️','gold')
        ], 'Marker genes and metadata turn a cluster into an interpretable biological group. Metadata means labels about the cells or samples, such as sample source or treatment.'),
        example:'A cluster is more trustworthy as “T cells” after marker genes and metadata both support that label.',
        takeaway:'Cluster names come from evidence, not color alone.',
        check:'What kinds of evidence help you label a cluster?'
      },
      {
        title:'Do not over-read the axes',
        body:'UMAP axes are layout coordinates, not direct biological measurements.',
        why:'This prevents a very common beginner mistake.',
        visual: vizSplit(
          `${vizCard('Helpful reading','Who is near whom?','✅','green')}`,
          `${vizCard('Over-reading','UMAP-1 = a real biological ruler','❌','red')}`,
          'Read neighborhoods and clusters, not the axes as literal physical quantities.'
        ),
        example:'It is safer to say two clusters are separated than to claim that a higher UMAP-1 value directly means “more diseased.”',
        takeaway:'UMAP is a map of similarity, not a literal measurement axis.',
        check:'What is the safest way to interpret the UMAP axes?'
      }
    ],
pca:[
      {
        title:'Compress the table',
        body:'PCA summarizes many measurements into a few major directions of variation.',
        why:'PCA is easiest to understand first as compression, then as a QC tool.',
        visual: vizFlow([
          vizCard('Many features','Genes, labs, or signals','📋','blue'),
          vizCard('PCA','Find the biggest directions of change','🧠','purple'),
          vizCard('PC1 + PC2','A simple view of sample structure','📉','green')
        ], 'PCA turns a large table into a simpler map.'),
        example:'Instead of plotting thousands of genes at once, PCA summarizes the largest overall differences among samples.',
        takeaway:'PCA compresses high-dimensional data into a few summary axes.',
        check:'What problem is PCA solving before you even look at the plot?'
      },
      {
        title:'Find sample structure',
        body:'Samples that behave similarly often appear closer together on a PCA plot.',
        why:'This is often the first pattern people notice when they look at the figure.',
        visual: `<div class="plotFigureCard"><div class="plotFigureTitle">PCA plot</div><div class="pcaGraphic"><div class="miniAxes"><b class="xlab">PC1</b><b class="ylab">PC2</b></div><div class="pcaDots day1"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="pcaDots day2"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="graphicCaption">Groups and outliers become easier to spot.</div></div></div>`,
        example:'Samples from one tissue type may cluster closer together than samples from a different tissue type.',
        takeaway:'PCA helps you see structure, groupings, and outliers quickly.',
        check:'What kinds of patterns can PCA help you notice?'
      },
      {
        title:'Color by metadata',
        body:'Overlay metadata such as diagnosis, treatment, day, machine, site, or batch to see what explains the separation. Metadata means labels about the samples.',
        why:'Metadata helps turn the picture into an explanation by connecting the pattern to sample labels.',
        visual: vizFlow([
          vizCard('Same plot','Points already separated','📈','blue'),
          vizCard('Add metadata','Color by day, site, or diagnosis','🏷️','purple'),
          vizCard('Interpret','Now ask what factor matches the split','🔎','green')
        ], 'Coloring by metadata helps explain what drives the pattern.'),
        example:'A split that matches sequencing day may point to a technical effect rather than biology.',
        takeaway:'Always ask what labels explain the pattern.',
        check:'Why does metadata make a PCA plot more useful?'
      },
      {
        title:'Catch technical patterns early',
        body:'If samples separate mostly by technical labels, investigate batch effects before claiming biology. A batch effect is a pattern caused by processing groups, not the biology being studied.',
        why:'This is one of PCA’s most valuable jobs in an omics workflow.',
        visual: vizSplit(
          `${vizCard('Biology split','Diagnosis or treatment explains the groups','🧬','green')}`,
          `${vizCard('Technical split','Machine or collection day explains the groups','🛠️','red')}`,
          'PCA often warns you when the strongest pattern may be technical.'
        ),
        example:'If all Tuesday samples cluster together, you should check the processing batch before drawing a biological conclusion.',
        takeaway:'PCA is a quality-control checkpoint before discovery.',
        check:'What should you do if PCA separates samples mainly by collection day?'
      }
    ],
volcano:[
      {
        title:'What is a volcano plot?',
        body:'A volcano plot is a graph for comparing two biological groups, such as treated vs untreated samples. It helps find genes that changed a lot and have statistical support.',
        why:'Know the graph’s job first: it compares two groups, then helps you look for genes with big change and strong support.',
        visual: `<div class="plotFigureCard centeredTeachingFigure miraVolcanoAssetCard miraVolcanoStep1Card"><div class="miraVolcanoAsset miraVolcanoStep1Asset" role="img" aria-label="Volcano plot comparing two groups: left and right show change, higher points show stronger support."><img src="assets/lesson-figures/mira_volcano_step1_compare_groups.png" alt="Volcano plot showing log2 FC on the x-axis and -log10 p on the y-axis, with blue changed-down points, red changed-up points, gray neutral points, and dashed threshold lines."></div></div>`,
        example:'You may compare treated samples vs untreated samples, or disease vs control.',
        takeaway:'A volcano plot is a visualization, or graph, used to compare two groups.',
        check:'What is a volcano plot used to compare?'
      },
      {
        title:'Each dot is one gene',
        body:'Each dot usually represents one gene. Left and right show the size and direction of change. Higher dots have stronger statistical support.',
        why:'This gives students a simple map key before the formulas appear.',
        visual: vizFlow([
          vizCard('One dot','One gene','🧬','blue'),
          vizCard('Left / right','Change size and direction','↔️','purple'),
          vizCard('Height','Statistical support','⬆️','green')
        ], 'Read what each dot, direction, and height means.'),
        example:'A dot far to the right may be a gene that is higher in Group B than Group A.',
        takeaway:'Dots are genes; position tells change size and statistical support.',
        check:'What does one dot usually represent in a volcano plot?'
      },
      {
        title:'Measure fold-change as a ratio',
        body:'Fold-change tells how many times higher or lower one group is compared with another group.',
        why:'The ratio idea should come before log2 fold-change.',
        visual: vizSplit(
          `${vizCard('Group A = 10','baseline expression','📘','blue')}`,
          `${vizCard('Group B = 40','higher expression','📕','red')}`,
          '40 divided by 10 = 4-fold higher.'
        ),
        example:'If a gene rises from 10 to 40, the fold-change is 4 because 40 / 10 = 4.',
        takeaway:'Fold-change measures how big the difference is as a ratio.',
        check:'What does fold-change tell you in plain language?'
      },
      {
        title:'Translate with log2',
        body:'Log2 is a way to count doublings. No change becomes 0, doubling becomes +1, and cutting in half becomes -1.',
        why:'This makes increases and decreases easier to compare on one centered scale.',
        visual: vizFlow([
          vizCard('No change','1-fold -> log2 = 0','<span class="log2NumberIcon neutral">0</span>','blue'),
          vizCard('Doubling','2-fold -> log2 = +1','<span class="log2NumberIcon positive">+1</span>','green'),
          vizCard('Half','1/2-fold -> log2 = -1','<span class="log2NumberIcon negative">-1</span>','red')
        ], 'Log2 fold-change centers no change at 0.'),
        example:'A 4-fold increase is two doublings, so it becomes log2 fold-change +2.',
        takeaway:'Log2 makes up and down changes easier to compare.',
        check:'Why does log2 fold-change make increases and decreases easier to compare?'
      },
      {
        title:'Measure statistical evidence',
        body:'A p-value asks how surprising the observed difference would be if there were no real change.',
        why:'Change size alone is not enough; we also need evidence that the difference is not just noise.',
        visual: vizFlow([
          vizCard('Observed gap','Groups look different','👀','blue'),
          vizCard('Ask about chance','Could this happen randomly?','🎲','gold'),
          vizCard('p-value','Small p-value = less likely to be luck','📏','green')
        ], 'P-values help show whether the difference is likely real or just noise.'),
        example:'Small p-values are clues that a gene change may be real, not just random luck.',
        takeaway:'P-values measure statistical support, not the size of the change.',
        check:'What question does the p-value answer?'
      },
      {
        title:'Make tiny p-values readable',
        body:'Using -log10(p-value) turns very small p-values into taller points on the plot.',
        why:'This makes strong statistical support easier to see in the figure.',
        visual: vizFlow([
          vizCard('p = 0.10','low height','🔹','blue'),
          vizCard('p = 0.001','much higher point','🔺','red')
        ], 'Smaller p-values become taller after the -log10 transformation.'),
        example:'A tiny p-value rises higher on the plot, making statistical support easier to spot.',
        takeaway:'Higher points mean stronger statistical support.',
        check:'Why are tiny p-values easier to read after -log10 transformation?'
      },
      {
        title:'Correct for many tests',
        body:'FDR means false discovery rate. When you check thousands of genes, a few can look exciting just by luck. FDR is a safety filter that helps remove many of those lucky false alarms.',
        why:'It helps you avoid chasing genes that only looked important by accident.',
        visual: vizFlow([
          vizCard('Many genes','Lots of chances to be fooled','🧬','blue'),
          vizCard('Lucky hits','Some look important by accident','🎲','gold'),
          vizCard('FDR filter','Keep the list more trustworthy','🛡️','green')
        ], 'FDR is like checking a long “maybe” list twice before choosing genes to follow up.'),
        example:'If you test 10,000 genes, some may look important by chance. FDR helps shrink the list to stronger follow-up candidates.',
        takeaway:'FDR is a safety filter for long gene lists.',
        check:'Why do we use FDR when many genes are tested?'
      },
      {
        title:'Read the whole volcano',
        body:'The most interesting candidates are usually far from the center and high on the plot: big change plus strong statistical support.',
        why:'The final reading combines the x-axis and y-axis into one decision habit.',
        visual: `<div class="plotFigureCard centeredTeachingFigure miraVolcanoAssetCard miraVolcanoStep8Card"><div class="miraVolcanoAsset miraVolcanoStep8Asset" role="img" aria-label="Volcano plot reading final candidates: far from center and high up are stronger candidates."><img src="assets/lesson-figures/mira_volcano_step8_candidates.png" alt="Volcano plot with highlighted blue and red candidate points far from the center and high on the plot, showing stronger differential-expression candidates."></div></div>`,
        example:'A gene that is both strongly changed and statistically well supported is a better follow-up candidate.',
        takeaway:'The strongest hits combine effect size with strong statistical support.',
        check:'Which points are usually the most interesting on a volcano plot?'
      }
    ],
summary:[
      {
        title:'Start with the question',
        body:'Choose the plot that best matches the question you are trying to answer. The question tells you what kind of evidence you need.',
        why:'Integration starts by knowing what each tool is for.',
        visual: vizFlow([
          vizCard('Question','What do I need to know?','❓','blue'),
          vizCard('Pick the lens','Heatmap, UMAP, PCA, or volcano','🖼️','purple'),
          vizCard('Read the clue','Interpret with purpose','🔎','green')
        ], 'The route always begins with the question.'),
        example:'Use PCA for QC, UMAP for neighborhoods, heatmaps for broad patterns, and volcano plots for differential-expression candidates.',
        takeaway:'Pick the lens that fits the question.',
        check:'Why should the question come before the figure?'
      },
      {
        title:'Check for technical traps',
        body:'Metadata means labels about how data was collected, such as collection day, sequencing run, machine, site, reagent lot, operator, or processing batch. These labels can reveal batch effects.',
        why:'A beautiful pattern can still be misleading if the metadata explains it technically.',
        visual: vizSplit(
          `${vizCard('Biology clue','Pattern follows the condition of interest','🧬','green')}`,
          `${vizCard('Technical trap','Pattern follows batch or machine','🛠️','red')}`,
          'Metadata helps you separate biology from technical drift.'
        ),
        example:'A PCA split by collection day is a warning sign to investigate batch before claiming biology.',
        takeaway:'Technical explanations must be ruled out early.',
        check:'What metadata can reveal a batch effect?'
      },
      {
        title:'Compare visual evidence',
        body:'Use heatmaps for broad patterns, UMAP for neighborhoods, PCA for QC, and volcano plots for differential-expression (DE) candidates. QC means quality control: checking data for problems.',
        why:'Different figures answer different parts of the question.',
        visual: `<div class="figureQuad story1IntegratedFigureQuad"><div class="plotFigureCard"><div class="plotFigureTitle">Heatmap</div><div class="heatmapGraphic"><div class="miniHeatmap"><span></span><span></span><span class="warm"></span><span class="warm"></span><span class="gold"></span><span class="gold"></span><span></span><span></span><span class="warm"></span><span class="warm"></span><span></span><span></span><span class="gold"></span><span class="gold"></span><span></span><span></span><span></span><span></span><span class="warm"></span><span class="warm"></span><span></span><span></span><span class="warm"></span><span class="warm"></span></div><div class="graphicCaption">broad patterns</div></div></div><div class="plotFigureCard"><div class="plotFigureTitle">UMAP</div><div class="umapGraphic"><div class="umapDots clusterA"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="umapDots clusterB"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="umapDots clusterC"><i></i><i></i><i></i><i></i><i></i></div><div class="graphicCaption">neighborhoods</div></div></div><div class="plotFigureCard"><div class="plotFigureTitle">PCA</div><div class="pcaGraphic"><div class="miniAxes"><b class="xlab">PC1</b><b class="ylab">PC2</b></div><div class="pcaDots day1"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="pcaDots day2"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="graphicCaption">QC</div></div></div><div class="plotFigureCard"><div class="plotFigureTitle">Volcano</div><div class="volcanoGraphic"><div class="miniAxes"><b class="xlab">log2 FC</b><b class="ylab">-log10 p</b></div><div class="volcanoDots low"><i></i><i></i><i></i><i></i></div><div class="volcanoDots high"><i></i><i></i><i></i><i></i></div><div class="graphicCaption">Differential-expression candidates</div></div></div></div>`,
        example:'One project may need several figures because each figure answers a different part of the question.',
        takeaway:'Different figures contribute different kinds of evidence.',
        check:'Which figure would you choose first for a quality-control question?'
      },
      {
        title:'Judge statistical support',
        body:'Use fold-change, p-values, and FDR to decide which results deserve attention.',
        why:'Strong visual patterns need clear statistical support behind them.',
        visual: vizFlow([
          vizCard('Fold-change','How big is the change?','↔️','blue'),
          vizCard('p-value','How surprising is it if no real change exists?','📏','purple'),
          vizCard('FDR','How many false discoveries are controlled?','🛡️','green')
        ], 'Fold-change tells size, p-value tells support, and FDR protects long lists.'),
        example:'A gene with a large fold-change but weak support may be less useful than a gene with both large change and strong support.',
        takeaway:'Visuals and statistics should agree before the claim becomes strong.',
        check:'What three ingredients help you judge statistical strength in a DE result?'
      },
      {
        title:'Build the final interpretation',
        body:'A strong final interpretation is supported by visuals, metadata, statistics, and biology. The best conclusion is one that survives all four checks.',
        why:'The final skill is integration, not memorizing one isolated plot.',
        visual: vizFlow([
          vizCard('Visuals','What pattern do you see?','🖼️','blue'),
          vizCard('Metadata','What labels explain it?','🏷️','purple'),
          vizCard('Statistics','How strong is the support?','📊','green'),
          vizCard('Biology','Does the explanation make sense?','🧬','gold')
        ], 'One plot gives a clue. Multiple plots plus metadata, statistics, and biology give confidence.'),
        example:'A convincing result might show a strong volcano candidate, a supporting heatmap block, no obvious batch effect, and a plausible biological pathway.',
        takeaway:'The best explanation is the one that survives several independent checks.',
        check:'What four kinds of support make a final interpretation stronger?'
      }
    ]
};
  // Story 2/3 lesson modules store their guided story steps directly in
  // lesson.scaffold as rich objects: { title, body, why, example, takeaway,
  // check, answer }. Treat those objects as the rich deck at the source so the
  // renderer never falls back to generic placeholder copy. This intentionally
  // does not alter Story 1, whose rich decks live in the `decks` map above.
  const story23RichConcepts = new Set([
    'clinical_data',
    'genomics',
    'epigenetics',
    'transcriptomics',
    'single_cell_rna',
    'exposome',
    'proteomics',
    'metabolomics',
    'microbiome',
    'imaging_data',
    'wearable_data',
    'imaging',
    'wearables'
  ]);
  const story23HasRichStep = step => !!(step && !Array.isArray(step) && typeof step === 'object' && (
    step.title || step.body || step.why || step.example || step.takeaway || step.check || step.answer
  ));
  // Story 2, Story 3, and Story 5 can store guided story steps directly
  // in lesson.scaffold as rich objects: { title, body, why, example, takeaway,
  // check, answer, visual }. If a lesson already provides rich steps, use them
  // regardless of concept key so the Step-by-Step Story never renders
  // placeholder/undefined copy.
  if(lesson && Array.isArray(lesson.scaffold) && lesson.scaffold.some(story23HasRichStep)){
    return lesson.scaffold;
  }

  return decks[lesson.concept] || null;
}

function simpleExampleFor(lesson, idx){
  const deck = getRichScaffoldDeck(lesson);
  if(deck && deck[idx]) return deck[idx].example || deck[idx].takeaway || lesson.short;
  const examples = {
    central_tendency:[
      'Mean is the average: add the values, then divide by the number of values.',
      'Median is the middle after sorting; it is useful when strange extreme values appear.',
      'Mode is the most common value; in 0,1,2,5,5,8 the mode is 5.',
      'A resting heart-rate baseline can use a usual value so unusual changes stand out.',
      'Center comes first, then we ask how spread out the data is and whether scales are fair.'
    ],
    outliers:[
      'Balanced data has mean and median close together.',
      'A single huge value can pull the mean upward.',
      'Median depends on order, so it often stays steadier than the mean.',
      'A sensor spike or unusual patient value should be investigated before interpretation.',
      'Outliers can be errors, rare biology, or important clinical clues.'
    ],
    standard_deviation:[
      'Two datasets can share the same mean but have very different spread.',
      'Standard deviation is the usual distance from the mean.',
      'Small standard deviation means values are tightly grouped.',
      'Large standard deviation means values are widely spread.',
      'Spread helps spot values far from a patient or group baseline.'
    ],
    normalization:[
      'Age, cholesterol, and heart rate use different units, so raw values are not on the same ruler.',
      'Min-max normalization puts values between 0 and 1.',
      'The minimum becomes 0 and the maximum becomes 1.',
      'Normalization helps before heatmaps, PCA, clustering, and models.',
      'Normalization helps scale, but it does not fix bad labels, missing data, or batch effects.'
    ],
    correlation_heatmap:[
      'Correlation asks whether two variables move together.',
      'A correlation matrix compares every numeric variable with every other variable.',
      'A heatmap turns the matrix into colors so strong relationships stand out.',
      'The diagonal is usually strongest because each variable matches itself.',
      'Correlation is a clue, not proof that one thing caused another.'
    ],
    gene_heatmap:[
      'In gene-expression heatmaps, rows often represent genes.',
      'Columns often represent samples, chips, or treatment conditions.',
      'Color shows expression change, so always check the legend.',
      'Blocks of similar colors can suggest gene programs or biological signatures.',
      'Normalize and check metadata before claiming the heatmap pattern is biology.'
    ],
    toolkit:[
      'If you want to know which basket has more, use a picture that makes comparison easy.',
      'If you want to see which things belong together, use a picture that helps similar things gather into groups.',
      'If one basket is far away from the others, use a picture that makes the unusual value easy to notice.',
      'If one value looks different from the rest, use labels and context to decide whether it really stands out.'
    ],
    heatmap:[
      'Rows = genes, columns = samples, and the color shows whether each value is lower or higher.',
      'A strong block might mean one group of samples shares a similar gene-expression pattern.',
      'A block is a clue. You still ask whether the samples share the same condition, tissue, or batch.',
      'A bright block might be a real biological pattern, or it might reflect a technical difference that needs checking.'
    ],
    umap:[
      'Each dot is one sample or cell. Similar ones end up nearer to each other.',
      'Dots nearby are similar, but the x-axis is not a direct biological measurement.',
      'If a group shares marker genes or metadata, label it only after checking the evidence.',
      'Do not name a cluster just because its color is different.'
    ],
    pca:[
      'PCA compresses many measurements into the biggest ways samples differ.',
      'If points separate by sequencing day instead of biology, day might be a technical effect.',
      'Color by condition, date, machine, site, or group to see what explains the split.',
      'If all Tuesday samples group together, investigate the collection day before calling biology.'
    ],
    volcano:[
      'A volcano plot is a graph for comparing two biological groups, such as treated vs untreated samples.',
      'Each dot usually represents one gene; left/right shows change size and height shows statistical support.',
      'Fold-change is a ratio: 40 divided by 10 is 4-fold higher.',
      'Log2 counts doublings: no change is 0, doubling is +1, and half is -1.',
      'A p-value asks how surprising the change is if nothing real changed.',
      '-log10(p) makes tiny p-values appear high on the plot.',
      'FDR helps when you test thousands of genes at once.',
      'Best candidates are both far from center and high up.'
    ],
    multiomics:[
      'The horse family gives a simple example: inherited instructions can pass through a family, but each foal still differs.',
      'A DNA clue is a starting map, not the whole story.',
      'Multi-omics asks whether downstream layers support the same trait or disease story.',
      'For experts: penetrance, modifiers, environment, and measurement context shape phenotype.'
    ],
    genomics:[
      'The dogs and herd make variation visible before any graph appears.',
      'Variation plus selection over time is the bridge from genetics to evolution.',
      'In cancer, a tumor may contain multiple related clones with different mutations.',
      'For experts: selection pressure can come from therapy, immunity, oxygen, nutrients, or microenvironment.'
    ],
    transcriptomics:[
      'The gardener metaphor: the same seed can behave differently in different conditions.',
      'Epigenetics can open, close, quiet, or amplify instructions without changing DNA letters.',
      'RNA tells us which instructions are being read in this sample, cell type, or time point.',
      'For experts: methylation, chromatin, enhancer activity, and transcription factors shape expression programs.'
    ],
    proteomics:[
      'Mara represents machinery: proteins do much of the cell work.',
      'Sol represents chemistry: metabolites show pathway state and chemical pressure.',
      'RNA, protein, and metabolite clues may agree or may reveal timing and regulation.',
      'For experts: PTMs, degradation, enzyme activity, and metabolic flux can uncouple layers.'
    ],
    integration:[
      'Dr. Celeste puts every clue on the cancer case board.',
      'Separate inherited risk from tumor-acquired mutations.',
      'Ask how epigenetic switches, RNA programs, proteins, metabolites, and clones fit together.',
      'For experts: report concordance, discordance, heterogeneity, uncertainty, and validation strategy.'
    ],
    summary:[
      'Choose the plot that answers the question first.',
      'If the pattern follows collection day, check batch before biology.',
      'A gene with big change and strong evidence is worth follow-up.',
      'Marker genes and metadata help name clusters.',
      'The final interpretation needs visuals + statistics + metadata + biology.'
    ]
  };
  const arr = examples[lesson.concept] || [];
  return arr[idx] || '';
}



function story23PilotTrailAssetPath(art){
  const map = {
    patientQuestion: 'assets/ui/story2-trail/elara-clinical-question.svg',
    unitLedger: 'assets/ui/story2-trail/elara-unit-of-data.svg',
    metadataTags: 'assets/ui/story2-trail/elara-labels-metadata.svg',
    plotLink: 'assets/ui/story2-trail/elara-plot-linkback.svg',
    dnaCode: 'assets/ui/story2-trail/boone-dna-code.svg',
    variantClue: 'assets/ui/story2-trail/boone-variant-clue.svg',
    inheritedAcquired: 'assets/ui/story2-trail/boone-inherited-acquired.svg',
    contextEvidence: 'assets/ui/story2-trail/boone-context-evidence.svg',
    sameDnaBook: 'assets/ui/story2-trail/tomas-same-dna-book.svg',
    openClosedPages: 'assets/ui/story2-trail/tomas-open-closed-pages.svg',
    marksPackaging: 'assets/ui/story2-trail/tomas-marks-packaging.svg',
    cellContext: 'assets/ui/story2-trail/tomas-cell-context.svg',
    rnaMessages: 'assets/ui/story2-trail/mara-rna-messages.svg',
    bulkAverage: 'assets/ui/story2-trail/mara-bulk-average.svg',
    expressionChange: 'assets/ui/story2-trail/mara-expression-change.svg',
    compareInterpret: 'assets/ui/story2-trail/mara-compare-interpret.svg',
    mixedTissue: 'assets/ui/story2-trail/silas-mixed-tissue.svg',
    oneCell: 'assets/ui/story2-trail/silas-one-cell.svg',
    cellClusters: 'assets/ui/story2-trail/silas-cluster-map.svg',
    hiddenSignal: 'assets/ui/story2-trail/silas-hidden-signal.svg',
    dailyLife: 'assets/ui/story2-trail/sol-daily-life.svg',
    exposureSources: 'assets/ui/story2-trail/sol-exposure-sources.svg',
    timingDose: 'assets/ui/story2-trail/sol-timing-dose.svg',
    biologyOutcome: 'assets/ui/story2-trail/sol-biology-outcome.svg',
    maraSampleQuality: 'assets/ui/story3-trail/mara-sample-quality.svg',
    maraProteinTools: 'assets/ui/story3-trail/mara-protein-tools.svg',
    maraRnaProtein: 'assets/ui/story3-trail/mara-rna-protein.svg',
    maraFunctionEvidence: 'assets/ui/story3-trail/mara-function-evidence.svg',
    sterlingFoodFuel: 'assets/ui/story3-trail/sterling-food-fuel.svg',
    sterlingSmallMolecules: 'assets/ui/story3-trail/sterling-small-molecules.svg',
    sterlingTimedSample: 'assets/ui/story3-trail/sterling-timed-sample.svg',
    sterlingPathwaySnapshot: 'assets/ui/story3-trail/sterling-pathway-snapshot.svg',
    booneMicrobeCommunity: 'assets/ui/story3-trail/boone-microbe-community.svg',
    booneSampleSite: 'assets/ui/story3-trail/boone-sample-site.svg',
    booneRelativeAbundance: 'assets/ui/story3-trail/boone-relative-abundance.svg',
    booneDiversityContext: 'assets/ui/story3-trail/boone-diversity-context.svg',
    elaraImageTypes: 'assets/ui/story3-trail/elara-image-types.svg',
    elaraRegionInterest: 'assets/ui/story3-trail/elara-region-interest.svg',
    elaraVisualFeatures: 'assets/ui/story3-trail/elara-visual-features.svg',
    elaraLabelBiology: 'assets/ui/story3-trail/elara-label-biology.svg',
    solBaseline: 'assets/ui/story3-trail/sol-baseline.svg',
    solWearSync: 'assets/ui/story3-trail/sol-wear-sync.svg',
    solKeySignals: 'assets/ui/story3-trail/sol-key-signals.svg',
    solAlertAction: 'assets/ui/story3-trail/sol-alert-action.svg'
  };
  return map[art] || '';
}

function story23PilotTrailAssetFallback(label){
  const text = escapeHtml(label || 'Trail clue');
  return `
    <div class="story23TrailAssetFallback">
      <span>${text}</span>
    </div>`;
}

function story23PilotTrailCardArt(art, title){
  const src = story23PilotTrailAssetPath(art);
  if(!src) return story23PilotTrailAssetFallback(title);
  return `
    <div class="story23TrailArtFrame">
      <img class="story23TrailAssetArt" src="${src}" alt="${escapeHtml(title || '')}" loading="lazy" decoding="async">
    </div>`;
}

function story23PilotTrailConfig(lesson){
  const lessonId = (lesson && lesson.id) || activeLessonId || '';
  const configs = {
    mo_clinical_data: {
      ribbon: '✦ CLINIC TRAIL MAP ✦',
      footer: 'Follow the patient story from question to evidence.',
      cards: [
        { title: 'Clinical question', subtitle: 'Start with the outcome', art: 'patientQuestion' },
        { title: 'Unit of data', subtitle: 'Know what one row means', art: 'unitLedger' },
        { title: 'Labels & metadata', subtitle: 'Check IDs, time, and site', art: 'metadataTags' },
        { title: 'Plot + link-back', subtitle: 'Plot simply, then reconnect to the patient', art: 'plotLink' }
      ]
    },
    mo_genomics: {
      ribbon: '✦ DNA TRAIL MAP ✦',
      footer: 'Read from DNA code to the meaning of a variant.',
      cards: [
        { title: 'DNA code', subtitle: 'The instruction layer', art: 'dnaCode' },
        { title: 'Variant clue', subtitle: 'Spot the change', art: 'variantClue' },
        { title: 'Inherited vs acquired', subtitle: 'Ask where it came from', art: 'inheritedAcquired' },
        { title: 'Context + evidence', subtitle: 'Map it and judge it carefully', art: 'contextEvidence' }
      ]
    },
    mo_epigenetics: {
      ribbon: '✦ GENE GARDEN MAP ✦',
      footer: 'Follow how the same DNA book can be opened, marked, and used differently.',
      cards: [
        { title: 'Same DNA book', subtitle: 'Cells share the letters', art: 'sameDnaBook' },
        { title: 'Open / closed pages', subtitle: 'Access changes gene use', art: 'openClosedPages' },
        { title: 'Marks & packaging', subtitle: 'Tags and spools control access', art: 'marksPackaging' },
        { title: 'Cell state + context', subtitle: 'Different jobs, different pages', art: 'cellContext' }
      ]
    },
    mo_bulk_transcriptomics: {
      ribbon: '✦ RNA BARN MAP ✦',
      footer: 'Follow RNA messages from genes to a whole-sample expression story.',
      cards: [
        { title: 'RNA messages', subtitle: 'Genes being read today', art: 'rnaMessages' },
        { title: 'Bulk average', subtitle: 'Many cells pooled together', art: 'bulkAverage' },
        { title: 'Expression change', subtitle: 'High, low, or changed', art: 'expressionChange' },
        { title: 'Compare carefully', subtitle: 'Groups, timepoints, and hidden cells', art: 'compareInterpret' }
      ]
    },
    mo_single_cell_rna: {
      ribbon: '✦ CELL CENSUS MAP ✦',
      footer: 'Split the mixed tissue into individual cell voices and hidden signals.',
      cards: [
        { title: 'Mixed tissue', subtitle: 'Many cell voices together', art: 'mixedTissue' },
        { title: 'One cell at a time', subtitle: 'Barcode each cell voice', art: 'oneCell' },
        { title: 'Cell neighborhoods', subtitle: 'Group similar RNA profiles', art: 'cellClusters' },
        { title: 'Hidden signal', subtitle: 'Find which cells carry the clue', art: 'hiddenSignal' }
      ]
    },
    mo_exposome: {
      ribbon: '✦ PRAIRIE EXPOSURE MAP ✦',
      footer: 'Track outside-world clues by source, timing, dose, and body response.',
      cards: [
        { title: 'Daily life', subtitle: 'Air, food, work, stress, medicine', art: 'dailyLife' },
        { title: 'Exposure sources', subtitle: 'Name where each clue comes from', art: 'exposureSources' },
        { title: 'Timing + dose', subtitle: 'When, how much, how long', art: 'timingDose' },
        { title: 'Body response', subtitle: 'Link exposure to biology and outcome', art: 'biologyOutcome' }
      ]
    },
    tp_proteomics: {
      ribbon: '✦ PROTEIN WORKSHOP MAP ✦',
      footer: 'Follow protein evidence from sample quality to function.',
      cards: [
        { title: 'Sample quality', subtitle: 'Trust the starting material', art: 'maraSampleQuality' },
        { title: 'Protein tools', subtitle: 'Cell machinery doing the work', art: 'maraProteinTools' },
        { title: 'RNA vs protein', subtitle: 'Messages and tools can differ', art: 'maraRnaProtein' },
        { title: 'Function evidence', subtitle: 'Amount, tag, place, and pathway', art: 'maraFunctionEvidence' }
      ]
    },
    tp_metabolomics: {
      ribbon: '✦ CHEMISTRY SNAPSHOT MAP ✦',
      footer: 'Follow small molecules from fuel to pathway context.',
      cards: [
        { title: 'Food + fuel', subtitle: 'What changed the chemistry?', art: 'sterlingFoodFuel' },
        { title: 'Small molecules', subtitle: 'Fast-moving pathway clues', art: 'sterlingSmallMolecules' },
        { title: 'Timed sample', subtitle: 'Moment, meal, medicine, activity', art: 'sterlingTimedSample' },
        { title: 'Pathway snapshot', subtitle: 'Read the pattern in context', art: 'sterlingPathwaySnapshot' }
      ]
    },
    tp_microbiome: {
      ribbon: '✦ MICROBE TOWN MAP ✦',
      footer: 'Follow the living community from sample site to health context.',
      cards: [
        { title: 'Microbe community', subtitle: 'Many organisms, one pattern', art: 'booneMicrobeCommunity' },
        { title: 'Sample site', subtitle: 'Gut, mouth, skin, or local site', art: 'booneSampleSite' },
        { title: 'Relative abundance', subtitle: 'Shares of the community', art: 'booneRelativeAbundance' },
        { title: 'Diversity + context', subtitle: 'Balance plus body response', art: 'booneDiversityContext' }
      ]
    },
    tp_imaging: {
      ribbon: '✦ VISUAL PHENOTYPE MAP ✦',
      footer: 'Turn pictures into measured evidence and connect them to biology.',
      cards: [
        { title: 'Image type', subtitle: 'Photo, microscopy, scan, or map', art: 'elaraImageTypes' },
        { title: 'Region of interest', subtitle: 'Choose where to measure', art: 'elaraRegionInterest' },
        { title: 'Visual features', subtitle: 'Area, brightness, shape, texture', art: 'elaraVisualFeatures' },
        { title: 'Link to biology', subtitle: 'Labels, quality, and outcome', art: 'elaraLabelBiology' }
      ]
    },
    tp_wearables: {
      ribbon: '✦ WEARABLE SIGNAL MAP ✦',
      footer: 'Compare repeated body signals with each person’s own baseline.',
      cards: [
        { title: 'Personal baseline', subtitle: 'Usual for this person', art: 'solBaseline' },
        { title: 'Wear + sync', subtitle: 'Consistent data capture', art: 'solWearSync' },
        { title: 'Key signals', subtitle: 'Sleep, heart rate, activity, recovery', art: 'solKeySignals' },
        { title: 'Alert + action', subtitle: 'A clue, not a diagnosis', art: 'solAlertAction' }
      ]
    }
  };
  return configs[lessonId] || null;
}

function story23PilotTrailHtml(lesson, idx){
  const cfg = story23PilotTrailConfig(lesson);
  if(!cfg) return '';
  const cards = Array.isArray(cfg.cards) ? cfg.cards : [];
  const activeCardIndex = Math.min(Math.max(Number(idx || 0), 0), Math.max(cards.length - 1, 0));
  const cardsHtml = cards.map((card, cardIdx) => {
    const stateClass = cardIdx < activeCardIndex
      ? ' is-complete'
      : (cardIdx === activeCardIndex ? ' is-active' : ' is-upcoming');
    return `
      <div class="story23TrailCard${stateClass}">
        <div class="story23TrailCardStep">${cardIdx + 1}</div>
        ${story23PilotTrailCardArt(card.art, card.title)}
        <div class="story23TrailCaption">${escapeHtml(card.title || '')}</div>
        <div class="story23TrailSubcaption">${escapeHtml(card.subtitle || '')}</div>
      </div>`;
  }).join('');
  return `
    <div class="slideGraphic story23PilotTrailGraphic">
      <div class="story23TrailRibbon">${escapeHtml(cfg.ribbon || '✦ TRAIL MAP ✦')}</div>
      <div class="story23TrailGrid">${cardsHtml}</div>
      <div class="story23TrailFooter"><span>${escapeHtml(cfg.footer || '')}</span></div>
    </div>`;
}

function scaffoldGraphicHtml(lesson, idx){

  const pilotTrail = story23PilotTrailHtml(lesson, idx);
  if(pilotTrail) return pilotTrail;
  // Story 2/3 lessons use the same concept across several guided steps. Give each
  // step its own small visual so the flow chart teaches a new idea instead of
  // repeating the same concept summary five times.
  const story23Flow = (nodes, caption='') => {
    const safeNodes = (nodes || []).filter(Boolean);
    const html = safeNodes.map((node, i)=>`<div class="summaryNode">${node}</div>${i < safeNodes.length - 1 ? '<div class="summaryArrow">→</div>' : ''}`).join('');
    return `<div class="slideGraphic summaryGraphic story23StepGraphic">${html}</div>${caption ? `<div class="graphicCaption">${caption}</div>` : ''}`;
  };
  const story23Table = (headers, rows, caption='') => {
    const head = `<tr>${(headers || []).map(h=>`<th>${h}</th>`).join('')}</tr>`;
    const body = (rows || []).map(row=>`<tr>${row.map(cell=>`<td>${cell}</td>`).join('')}</tr>`).join('');
    return `<div class="slideGraphic story23StepGraphic"><div class="vizTableWrap"><table class="vizTable">${head}${body}</table></div></div>${caption ? `<div class="graphicCaption">${caption}</div>` : ''}`;
  };
  const story23StepVisuals = {
    clinical_data: [
      story23Flow(['Question','Outcome','Needed labels','Next evidence'], 'Clinical data starts by deciding what you are trying to explain.'),
      story23Table(['Unit','Plain meaning'], [['Patient','one person'],['Visit','one appointment'],['Sample','one tube or file'],['Timepoint','one moment']], 'Rows are easier to read when the unit is named.'),
      story23Table(['Label to check','Why it matters'], [['ID','right person'],['Date/time','right moment'],['Site','right body place'],['Batch','right processing group']], 'Metadata protects interpretation.'),
      story23Flow(['Timeline','Lab trend','Bar chart','Patient table'], 'Start with a simple view before complex omics.'),
      story23Flow(['Tube/file','Patient','Visit + timepoint','Phenotype + outcome'], 'Every data file needs a path back to the patient story.')
    ],
    genomics: [
      story23Flow(['A, T, G, C','Gene','Chromosome','Genome'], 'Genomics reads the DNA instruction layer.'),
      story23Flow(['Reference DNA','A → G change','Variant clue','Needs evidence'], 'A variant is a clue, not a diagnosis by itself.'),
      story23Table(['Source','Question it answers'], [['Inherited','risk carried from birth'],['Acquired','change that appeared later']], 'Inherited and acquired variants tell different stories.'),
      story23Flow(['Variant','Clinical question','Other genes','Environment + omics'], 'Context helps decide what a variant might mean.'),
      story23Flow(['Variant table','Chromosome map','Genome browser','Report note'], 'Good genomics evidence shows where the clue sits and how strong it is.')
    ],
    epigenetics: [
      story23Flow(['Same DNA book','Different pages used','Different cell jobs'], 'Cells can share DNA but use different instructions.'),
      story23Flow(['Open page','Easy to read','Active gene'], 'Open genes are easier for the cell to use.'),
      story23Flow(['Methyl mark','Chromatin packing','Access control'], 'Marks and packaging change access to the DNA.'),
      story23Flow(['Immune cell','Repair cell','Skin cell','Different open genes'], 'Cell identity depends on which instructions are available.'),
      story23Flow(['Age/stress/diet','Epigenetic marks','Gene activity','Health state'], 'Life context can influence gene regulation over time.')
    ],
    transcriptomics: [
      story23Flow(['Gene','RNA message','Expression','Activity clue'], 'RNA messages show which genes are being read.'),
      story23Flow(['Many cell types','Mixed sample','One bulk average'], 'Bulk RNA-seq blends many cell voices together.'),
      story23Table(['Expression word','Plain meaning'], [['High','more RNA measured'],['Low','less RNA measured'],['Changed','different between groups']], 'Expression language helps learners read gene results.'),
      story23Flow(['Disease vs control','Before vs after','Early vs late','Changed genes'], 'Clear comparisons turn RNA lists into focused evidence.'),
      story23Flow(['Strong bulk signal','Possible cell source','Single-cell follow-up'], 'A bulk average can hide which cells carry the signal.')
    ],
    single_cell_rna: [
      story23Flow(['Mixed tissue','Many cell voices','Hidden differences'], 'Single-cell data starts with the mixed-sample problem.'),
      story23Flow(['One cell','Tiny droplet','Cell barcode','RNA profile'], 'Each cell keeps its own RNA voice.'),
      story23Flow(['Similar RNA','Nearby dots','Cluster','Inspect group'], 'Clusters are neighborhoods of similar cells.'),
      story23Table(['Evidence','Helps label'], [['Marker genes','cell type'],['Metadata','sample context'],['Known biology','expert check']], 'Cluster names should come from evidence.'),
      story23Flow(['Rare cell group','Strong signal','Disease clue','Follow-up'], 'Small cell populations can carry important hidden signals.')
    ],
    exposome: [
      story23Flow(['Air','Food','Work','Stress','Medicine'], 'The exposome is the outside-world layer around biology.'),
      story23Table(['Source type','Example'], [['Place','neighborhood or workplace'],['Habit','sleep or diet'],['Work','dust or heat'],['Care','medicine or care routine']], 'Naming sources turns exposures into a checklist.'),
      story23Flow(['When?','How much?','How long?','How often?'], 'Timing, dose, and duration change exposure meaning.'),
      story23Flow(['Diary','Sensor','Environment measure','Biological sample'], 'Exposure clues can come from several tools.'),
      story23Flow(['Exposure','Epigenetics / microbiome / metabolism','Clinical outcome'], 'Exposome evidence becomes useful when linked to body response.')
    ],
    proteomics: [
      story23Flow(['Collect sample','Handle carefully','Quality check','Protein evidence'], 'Protein results depend on sample quality.'),
      story23Flow(['Enzymes','Structures','Signals','Transporters','Defense'], 'Proteins are cell tools with many jobs.'),
      story23Flow(['RNA message','Translation','Protein amount','Activity state'], 'RNA and protein can disagree after the message is made.'),
      story23Table(['Protein evidence','What it teaches'], [['Abundance','how much'],['Location','where it works'],['Modification','activity clue'],['Turnover','how fast proteins are replaced']], 'Proteomics measures more than a simple count.'),
      story23Flow(['Protein change','Pathway','Treatment response','Biomarker / target'], 'Protein changes connect molecular tools to function.')
    ],
    metabolomics: [
      story23Flow(['Food / fuel','Small molecules','Pathways','Body state'], 'Metabolites are a fast chemistry snapshot.'),
      story23Table(['Metabolite','Plain example'], [['Glucose','sugar fuel'],['Lactate','stress / energy clue'],['Amino acid','building block'],['Lipid','fat-related molecule']], 'Examples make metabolomics concrete.'),
      story23Flow(['Meal','Exercise','Sleep','Medicine','Collection time'], 'Timing notes are part of the metabolomics result.'),
      story23Flow(['Many molecules','Energy pathway','Lipid pathway','Inflammation chemistry'], 'Pathways make long molecule lists easier to read.'),
      story23Flow(['Timed sample','Comparison','Context','Careful interpretation'], 'A metabolomics snapshot must be read in context.')
    ],
    microbiome: [
      story23Flow(['Bacteria','Fungi','Other microbes','Community'], 'Microbiome means a living community, not one germ.'),
      story23Table(['Sample site','Community clue'], [['Stool','gut'],['Mouth swab','oral'],['Skin swab','skin'],['Site swab','local body site']], 'The sample site tells which community was measured.'),
      story23Flow(['Microbe A 40%','Microbe B 25%','Microbe C 10%','Community share'], 'Relative abundance describes shares of the community.'),
      story23Flow(['Richness','Evenness','Balance','Context'], 'Healthy balance is more than simply “more microbes.”'),
      story23Flow(['Microbes','Metabolites','Immunity','Inflammation','Health context'], 'Microbiome patterns matter when connected to body context.')
    ],
    imaging_data: [
      story23Flow(['X-ray / CT / MRI','Microscopy','Clinical photo','Spatial map'], 'Different image types answer different questions.'),
      story23Flow(['Whole image','Region of interest','Measure here'], 'A region of interest tells learners where to look.'),
      story23Table(['Feature','What it measures'], [['Area','size'],['Intensity','brightness'],['Shape','outline'],['Texture','surface pattern']], 'Features turn pictures into comparable evidence.'),
      story23Flow(['Label','Scale','Resolution','Lighting / scanner','Quality check'], 'Image labels and quality checks protect interpretation.'),
      story23Flow(['Image feature','Clinical note','Molecular layer','Outcome'], 'Imaging connects visible phenotype with other evidence.')
    ],
    wearable_data: [
      story23Flow(['Usual sleep','Usual heart rate','Usual activity','Personal baseline'], 'Baseline means normal for this person.'),
      story23Flow(['Wear device','Charge','Sync','Check gaps'], 'Consistent use makes trends trustworthy.'),
      story23Flow(['Heart rate','Steps','Sleep','Temperature','Recovery'], 'Wearables collect repeated body signals over time.'),
      story23Flow(['New signal','Compare to baseline','Pattern shift','Early warning'], 'Alerts look for changes from usual.'),
      story23Flow(['Alert','Context','Rest / care','Clinician check'], 'A wearable alert is a clue, not a diagnosis by itself.')
    ]
  };
  const story23SpecificVisual = story23StepVisuals[(lesson && lesson.concept) || '']?.[idx || 0];
  if(story23SpecificVisual) return story23SpecificVisual;
  const deck = getRichScaffoldDeck(lesson);
  if(deck && deck[idx] && deck[idx].visual){
    return `<div class="slideGraphic richGraphic">${deck[idx].visual}</div>`;
  }
  const svg = {
    central_tendency: `<div class="slideGraphic summaryGraphic"><div class="summaryNode">Mean<br><small>average</small></div><div class="summaryArrow">•</div><div class="summaryNode">Median<br><small>middle</small></div><div class="summaryArrow">•</div><div class="summaryNode">Mode<br><small>most frequent</small></div></div>`,
    outliers: `<div class="slideGraphic summaryGraphic"><div class="summaryNode">Usual values</div><div class="summaryArrow">+</div><div class="summaryNode">Outlier</div><div class="summaryArrow">→</div><div class="summaryNode">Mean shifts</div></div>`,
    standard_deviation: `<div class="slideGraphic summaryGraphic"><div class="summaryNode">Mean</div><div class="summaryArrow">↔</div><div class="summaryNode">Distances</div><div class="summaryArrow">→</div><div class="summaryNode">Usual spread</div></div>`,
    normalization: `<div class="slideGraphic summaryGraphic"><div class="summaryNode">Raw units</div><div class="summaryArrow">→</div><div class="summaryNode">Min-max scale</div><div class="summaryArrow">→</div><div class="summaryNode">0 to 1</div></div>`,
    correlation_heatmap: `<div class="slideGraphic heatmapGraphic"><div class="miniHeatmap"><span class="warm"></span><span></span><span class="gold"></span><span></span><span class="warm"></span><span></span><span class="gold"></span><span></span><span class="warm"></span></div><div class="graphicCaption">A correlation heatmap shows relationships between variables.</div></div>`,
    gene_heatmap: `<div class="slideGraphic heatmapGraphic"><div class="miniHeatmap"><span></span><span></span><span class="warm"></span><span class="warm"></span><span class="gold"></span><span class="gold"></span><span></span><span></span><span class="warm"></span><span class="warm"></span><span></span><span></span><span class="gold"></span><span class="gold"></span><span></span><span></span><span></span><span></span><span class="warm"></span><span class="warm"></span><span></span><span></span><span class="warm"></span><span class="warm"></span></div><div class="graphicCaption">Rows are genes. Columns are samples. Colors show expression change.</div></div>`,
    compare: `<svg viewBox="0 0 520 120" class="miniSvg" aria-label="compare two groups">
      <text x="42" y="20" class="svgLabel">Condition A</text><text x="330" y="20" class="svgLabel">Condition B</text>
      <circle cx="70" cy="64" r="10" class="blue"/><circle cx="105" cy="64" r="10" class="blue"/><circle cx="140" cy="64" r="10" class="blue"/>
      <circle cx="360" cy="48" r="10" class="red"/><circle cx="395" cy="48" r="10" class="red"/><circle cx="430" cy="48" r="10" class="red"/>
      <line x1="180" y1="60" x2="320" y2="60" class="arrow"/><text x="214" y="48" class="svgText">compare</text>
      <text x="150" y="106" class="svgText">Ask: which genes changed between groups?</text>
    </svg>`,
    fold: `<svg viewBox="0 0 520 120" class="miniSvg" aria-label="fold change">
      <text x="34" y="24" class="svgLabel">Gene X</text>
      <rect x="42" y="64" width="82" height="24" class="blueBox"/><text x="52" y="56" class="svgText">Group A = 10</text>
      <rect x="262" y="42" width="170" height="46" class="redBox"/><text x="292" y="34" class="svgText">Group B = 40</text>
      <line x1="140" y1="72" x2="240" y2="60" class="arrow"/><text x="170" y="47" class="svgText">40 / 10 = 4-fold</text>
      <text x="118" y="108" class="svgText">Fold-change = how many times higher or lower.</text>
    </svg>`,
    logfold: `<svg viewBox="0 0 520 120" class="miniSvg" aria-label="log2 fold change">
      <line x1="70" y1="66" x2="450" y2="66" class="axis"/><line x1="260" y1="40" x2="260" y2="92" class="axis"/>
      <text x="232" y="28" class="svgLabel">No change = 0</text>
      <circle cx="260" cy="66" r="8" class="blue"/><circle cx="360" cy="66" r="8" class="red"/><circle cx="160" cy="66" r="8" class="red"/>
      <text x="340" y="96" class="svgText">double = +1</text><text x="116" y="96" class="svgText">half = -1</text>
      <text x="96" y="112" class="svgText">log2 counts doublings so up and down are balanced.</text>
    </svg>`,
    pvalue: `<svg viewBox="0 0 520 120" class="miniSvg" aria-label="p-value evidence">
      <text x="40" y="25" class="svgLabel">Observed difference</text>
      <line x1="55" y1="78" x2="455" y2="78" class="axis"/>
      <circle cx="110" cy="76" r="7" class="blue"/><circle cx="150" cy="75" r="7" class="blue"/><circle cx="190" cy="77" r="7" class="blue"/>
      <circle cx="350" cy="75" r="7" class="red"/><circle cx="390" cy="77" r="7" class="red"/><circle cx="430" cy="76" r="7" class="red"/>
      <text x="128" y="108" class="svgText">p-value asks: would this gap be surprising by chance?</text>
    </svg>`,
    neglog: `<svg viewBox="0 0 520 120" class="miniSvg" aria-label="-log10 p value">
      <line x1="60" y1="92" x2="460" y2="92" class="axis"/><line x1="60" y1="92" x2="60" y2="20" class="axis"/>
      <text x="70" y="18" class="svgLabel">-log10(p)</text>
      <circle cx="135" cy="78" r="8" class="blue"/><text x="104" y="108" class="svgText">weak</text>
      <circle cx="275" cy="52" r="8" class="red"/><circle cx="380" cy="30" r="8" class="red"/>
      <text x="275" y="108" class="svgText">small p → higher point</text>
    </svg>`,
    fdr: `<svg viewBox="0 0 520 120" class="miniSvg" aria-label="FDR many tests">
      <text x="35" y="24" class="svgLabel">Many genes tested at once</text>
      ${Array.from({length:18},(_,i)=>`<circle cx="${55+i*24}" cy="${62+(i%3)*14}" r="7" class="${i%5===0?'red':'blue'}"/>`).join('')}
      <text x="76" y="108" class="svgText">FDR helps limit false discoveries among many tests.</text>
    </svg>`,
    volcano: `<svg viewBox="0 0 520 120" class="miniSvg" aria-label="volcano plot">
      <line x1="58" y1="92" x2="470" y2="92" class="axis"/><line x1="260" y1="92" x2="260" y2="20" class="axis"/>
      <text x="380" y="108" class="svgText">log2 fold-change</text><text x="66" y="20" class="svgLabel">-log10 p</text>
      <circle cx="120" cy="42" r="8" class="red"/><circle cx="405" cy="34" r="8" class="red"/>
      <circle cx="220" cy="78" r="7" class="blue"/><circle cx="300" cy="80" r="7" class="blue"/><circle cx="260" cy="86" r="7" class="blue"/>
      <text x="147" y="54" class="svgText">far + high = candidate</text>
    </svg>`,
    heatmap: `<div class="slideGraphic heatmapGraphic">
      <div class="miniHeatmap">
        <span></span><span></span><span></span><span></span><span class="warm"></span><span class="warm"></span>
        <span></span><span></span><span></span><span></span><span class="warm"></span><span class="warm"></span>
        <span></span><span></span><span></span><span></span><span></span><span></span>
        <span class="gold"></span><span class="gold"></span><span class="gold"></span><span></span><span></span><span></span>
      </div><div class="graphicCaption">Rows × columns become color blocks.</div></div>`,
    umap: `<div class="slideGraphic umapGraphic">
      <div class="umapDots clusterA"><i></i><i></i><i></i><i></i><i></i><i></i></div>
      <div class="umapDots clusterB"><i></i><i></i><i></i><i></i><i></i><i></i></div>
      <div class="umapDots clusterC"><i></i><i></i><i></i><i></i><i></i></div>
      <div class="graphicCaption">Nearby dots are more similar.</div></div>`,
    pca: `<div class="slideGraphic pcaGraphic">
      <div class="miniAxes"><b class="xlab">PC1</b><b class="ylab">PC2</b></div>
      <div class="pcaDots day1"><i></i><i></i><i></i><i></i><i></i><i></i></div>
      <div class="pcaDots day2"><i></i><i></i><i></i><i></i><i></i><i></i></div>
      <div class="graphicCaption">Use metadata to explain the split.</div></div>`,
    toolkit: `<div class="slideGraphic plotChoiceGraphic rafiqToolkitChoiceTable rafiqToolkitStep${(idx||0)+1}" aria-label="Choose the picture job first">
      <div class="rafiqChoiceCard compare${idx === 0 ? ' isFocus' : ''}">
        <div class="rafiqChoiceMini rafiqChoiceMiniCompare" aria-hidden="true"><i class="bar a"></i><i class="bar b"></i><i class="bar c"></i></div>
        <b>Compare</b><span>higher or lower</span>
        <div class="rafiqFocusNote"><strong>Ask:</strong> Which group has more, less, higher, or lower?<small>Use this when the question is a side-by-side comparison.</small></div>
      </div>
      <div class="rafiqChoiceCard group${idx === 1 ? ' isFocus' : ''}">
        <div class="rafiqChoiceMini rafiqChoiceMiniGroup" aria-hidden="true"><i class="dot a"></i><i class="dot b"></i><i class="dot c"></i><i class="dot d"></i><i class="dot e"></i><i class="dot f"></i></div>
        <b>Group</b><span>belongs together</span>
        <div class="rafiqFocusNote"><strong>Ask:</strong> Which dots, samples, or baskets naturally gather together?<small>Use this when similarity is the main question.</small></div>
      </div>
      <div class="rafiqChoiceCard spot${idx === 2 ? ' isFocus' : ''}">
        <div class="rafiqChoiceMini rafiqChoiceMiniSpot" aria-hidden="true"><i class="dot a"></i><i class="dot b"></i><i class="dot c"></i><i class="dot d"></i><i class="dot out"></i></div>
        <b>Spot</b><span>stands out</span>
        <div class="rafiqFocusNote"><strong>Ask:</strong> What looks far, rare, bright, or different from the rest?<small>Then check whether the standout is real or a data/context issue.</small></div>
      </div>
      <div class="rafiqChoiceCard evidence${idx === 3 ? ' isFocus' : ''}">
        <div class="rafiqChoiceMini rafiqChoiceMiniEvidence" aria-hidden="true"><i class="axis x"></i><i class="axis y"></i><i class="point a"></i><i class="point b"></i><i class="check">✓</i></div>
        <b>Evidence</b><span>supports it</span>
        <div class="rafiqFocusNote"><strong>Check:</strong> labels, units, context, and a simple reason before claiming.<small>A picture is a clue; evidence makes the explanation stronger.</small></div>
      </div>
    </div>`,
    multiomics: `<div class="slideGraphic summaryGraphic">
      <div class="summaryNode">DNA</div><div class="summaryArrow">→</div><div class="summaryNode">RNA</div>
      <div class="summaryArrow">→</div><div class="summaryNode">Protein</div><div class="summaryArrow">→</div><div class="summaryNode">Metabolite</div>
    </div>`,
    genomics: `<div class="slideGraphic summaryGraphic">
      <div class="summaryNode">Variant</div><div class="summaryArrow">→</div><div class="summaryNode">Gene</div>
      <div class="summaryArrow">→</div><div class="summaryNode">Pathway</div><div class="summaryArrow">→</div><div class="summaryNode">Risk</div>
    </div>`,
    clinical_data: `<div class="slideGraphic summaryGraphic">
      <div class="summaryNode">Patient</div><div class="summaryArrow">→</div><div class="summaryNode">Visit</div>
      <div class="summaryArrow">→</div><div class="summaryNode">Sample</div><div class="summaryArrow">→</div><div class="summaryNode">Outcome</div>
    </div>`,
    epigenetics: `<div class="slideGraphic summaryGraphic">
      <div class="summaryNode">Same DNA</div><div class="summaryArrow">→</div><div class="summaryNode">Marks</div>
      <div class="summaryArrow">→</div><div class="summaryNode">Open/closed genes</div><div class="summaryArrow">→</div><div class="summaryNode">Cell state</div>
    </div>`,
    single_cell_rna: `<div class="slideGraphic summaryGraphic">
      <div class="summaryNode">Cells</div><div class="summaryArrow">→</div><div class="summaryNode">RNA profiles</div>
      <div class="summaryArrow">→</div><div class="summaryNode">Clusters</div><div class="summaryArrow">→</div><div class="summaryNode">Cell states</div>
    </div>`,
    metabolomics: `<div class="slideGraphic summaryGraphic">
      <div class="summaryNode">Food/fuel</div><div class="summaryArrow">→</div><div class="summaryNode">Metabolites</div>
      <div class="summaryArrow">→</div><div class="summaryNode">Pathways</div><div class="summaryArrow">→</div><div class="summaryNode">Body state</div>
    </div>`,
    microbiome: `<div class="slideGraphic summaryGraphic">
      <div class="summaryNode">Microbes</div><div class="summaryArrow">→</div><div class="summaryNode">Community</div>
      <div class="summaryArrow">→</div><div class="summaryNode">Metabolites + immunity</div><div class="summaryArrow">→</div><div class="summaryNode">Health</div>
    </div>`,
    imaging_data: `<div class="slideGraphic summaryGraphic">
      <div class="summaryNode">Image</div><div class="summaryArrow">→</div><div class="summaryNode">Region</div>
      <div class="summaryArrow">→</div><div class="summaryNode">Features</div><div class="summaryArrow">→</div><div class="summaryNode">Meaning</div>
    </div>`,
    wearable_data: `<div class="slideGraphic summaryGraphic">
      <div class="summaryNode">Baseline</div><div class="summaryArrow">→</div><div class="summaryNode">Signals</div>
      <div class="summaryArrow">→</div><div class="summaryNode">Change</div><div class="summaryArrow">→</div><div class="summaryNode">Early action</div>
    </div>`,
    transcriptomics: `<div class="slideGraphic summaryGraphic">
      <div class="summaryNode">Cell type</div><div class="summaryArrow">→</div><div class="summaryNode">RNA</div>
      <div class="summaryArrow">→</div><div class="summaryNode">Program</div><div class="summaryArrow">→</div><div class="summaryNode">Response</div>
    </div>`,
    proteomics: `<div class="slideGraphic summaryGraphic">
      <div class="summaryNode">RNA</div><div class="summaryArrow">→</div><div class="summaryNode">Protein</div>
      <div class="summaryArrow">→</div><div class="summaryNode">Metabolite</div><div class="summaryArrow">→</div><div class="summaryNode">Phenotype</div>
    </div>`,
    integration: `<div class="slideGraphic summaryGraphic">
      <div class="summaryNode">Evidence</div><div class="summaryArrow">→</div><div class="summaryNode">Metadata</div>
      <div class="summaryArrow">→</div><div class="summaryNode">Model</div><div class="summaryArrow">→</div><div class="summaryNode">Validation</div>
    </div>`,
    summary: `<div class="slideGraphic summaryGraphic">
      <div class="summaryNode">Question</div><div class="summaryArrow">→</div><div class="summaryNode">Plot</div>
      <div class="summaryArrow">→</div><div class="summaryNode">Stats</div><div class="summaryArrow">→</div><div class="summaryNode">Story</div>
    </div>`
  };

  let key = lesson.concept;
  if(lesson.concept === 'volcano'){
    key = ['volcano','compare','fold','logfold','pvalue','neglog','fdr','volcano'][idx] || 'volcano';
  }
  if(lesson.concept === 'summary') key = 'summary';
  if(lesson.concept === 'toolkit') key = 'toolkit';
  const content = svg[key] || svg[lesson.concept] || '';
  return content.startsWith('<svg')
    ? `<div class="slideGraphic svgGraphic">${content}</div>`
    : content;
}


const STORY1_LIFE_EXAMPLES = window.OMICS_LIFE_EXAMPLES || {};


const STORY23_LIFE_EXAMPLES = window.OMICS_LIFE_EXAMPLES || {};

function normalizeLifeExamples(value){
  if(!value) return [];
  return Array.isArray(value) ? value.filter(Boolean) : [value];
}

function lifeExamplesForLesson(lessonId){
  const id = lessonId || activeLessonId;
  return normalizeLifeExamples(STORY1_LIFE_EXAMPLES[id] || STORY23_LIFE_EXAMPLES[id] || null);
}

function lifeExampleForLesson(lessonId){
  return lifeExamplesForLesson(lessonId)[0] || null;
}

function lifeExampleCardHtml(ex, index=0, total=1){
  const safeAlt = ex.alt || ex.title || 'Life Example';
  const countBadge = total > 1 ? `<div class="lifeExampleBadge">${index + 1} of ${total}</div>` : '';
  return `
    <div class="scoreRibbon lifeExampleRibbon">${ex.ribbon || 'Life Example'} · ${ex.concept}</div>
    <div class="lessonCard lifeExampleCard">
      <div class="lifeExampleHeader">
        <div>
          <div class="lessonLead lifeExampleTitle">${ex.title}</div>
          <div class="lifeExampleConcept">${ex.concept}</div>
        </div>
        <div class="lifeExampleHeaderActions">
          ${countBadge}
          <div class="lifeExampleBadge">${ex.badge || 'Life Example'}</div>
          <button class="lifeExampleMagnifyBtn" type="button" onclick="window.openImageReader('${ex.img}', decodeURIComponent('${encodeURIComponent(safeAlt)}'))" title="Magnify teaching poster" aria-label="Magnify teaching poster">🔍</button>
        </div>
      </div>
      <div class="lifeExampleImageFrame">
        <img class="lifeExampleImage" src="${ex.img}" alt="${safeAlt}">
      </div>
      <div class="lifeExampleSummary"><b>Big idea:</b> ${ex.summary}</div>
      <div class="lifeExampleTeacherNote"><b>Remember:</b> ${ex.teacherNote}</div>
    </div>`;
}

function lifeExampleHtml(lessonId){
  const examples = lifeExamplesForLesson(lessonId);
  if(!examples.length){
    return `<div class="lessonCard lifeExampleCard"><div class="lessonLead">Life Example</div><div class="lessonBodyText">This stop does not have a separate life-example card yet.</div></div>`;
  }
  return examples.map((ex, index) => lifeExampleCardHtml(ex, index, examples.length)).join('');
}

function renderLifeExamplePage(){
  const el = $('lifeExamplePanel');
  if(el) el.innerHTML = window.OMICS_I18N.html(lifeExampleHtml(activeLessonId));
}


function startHereVisualHtml(lessonId){
  const visuals = {
    rafiq_start: `
      <div class="startHereVisualHeader">Pick the graph that answers it.</div>
      <div class="startHereChoiceRow">
        <div class="startHereChoiceCard compare"><b>Compare</b><span>Which is higher or lower?</span></div>
        <div class="startHereChoiceCard group"><b>Group</b><span>Which things belong together?</span></div>
        <div class="startHereChoiceCard spot"><b>Spot</b><span>What stands out from the rest?</span></div>
      </div>
      <div class="startHereVisualFooter">Good practice: read the x-axis, y-axis, and units before making a claim.</div>
    `,
    lina_central_tendency: `
      <div class="startHereVisualHeader">One list of values can tell three different center stories...</div>
      <div class="startHereValueStrip">
        <span>4</span><span>4</span><span>6</span><span>7</span><span>7</span><span>7</span>
      </div>
      <div class="startHereCenterGrid">
        <div class="startHereMiniPanel mean"><div class="label">Mean</div><div class="value">5.83</div><div class="hint">35 ÷ 6</div></div>
        <div class="startHereMiniPanel median"><div class="label">Median</div><div class="value">6.5</div><div class="hint">middle pair</div></div>
        <div class="startHereMiniPanel mode"><div class="label">Mode</div><div class="value">7</div><div class="hint">most repeated</div></div>
      </div>
      <div class="startHereVisualFooter">Mean = 35 ÷ 6 ≈ 5.83. Median = 6.5. Mode = 7. Different questions may call for mean, median, or mode.</div>
    `,
    omar_outliers: `
      <div class="startHereVisualHeader">Most values stay together... but one value can sit far away.</div>
      <div class="startHereNumberLine">
        <div class="axis"></div>
        <span class="dot" style="left:16%"></span>
        <span class="dot" style="left:24%"></span>
        <span class="dot" style="left:31%"></span>
        <span class="dot" style="left:39%"></span>
        <span class="dot" style="left:47%"></span>
        <span class="dot outlier" style="left:84%"></span>
      </div>
      <div class="startHereCompareBlocks two">
        <div class="startHereMiniPanel mean"><div class="label">Mean</div><div class="hint">gets pulled toward the far value</div></div>
        <div class="startHereMiniPanel median"><div class="label">Median</div><div class="hint">usually stays nearer the middle</div></div>
      </div>
      <div class="startHereVisualFooter">An outlier is a value much farther away from the rest of the data.</div>
    `,
    idris_standard_deviation: `
      <div class="startHereVisualHeader">Same average, different spread.</div>
      <div class="startHereSpreadGrid">
        <div class="startHereSpreadPanel">
          <div class="spreadTitle">Tight data</div>
          <div class="spreadLine tight"><span></span><span></span><span class="mid"></span><span></span><span></span></div>
          <div class="spreadNote">small standard deviation</div>
        </div>
        <div class="startHereSpreadPanel">
          <div class="spreadTitle">Wide data</div>
          <div class="spreadLine wide"><span></span><span></span><span class="mid"></span><span></span><span></span></div>
          <div class="spreadNote">large standard deviation</div>
        </div>
      </div>
      <div class="startHereSquareRootHint"><b>Square root reminder:</b> if the average squared distance is 4, then √4 = 2, so the spread goes back to normal distance units.</div>
    `,
    safiya_normalization: `
      <div class="startHereVisualHeader">From different measurements...</div>
      <div class="startHereTripletGrid">
        <div class="startHereMeasureCard"><b>Height</b><span>150 cm</span></div>
        <div class="startHereMeasureCard"><b>Weight</b><span>42 kg</span></div>
        <div class="startHereMeasureCard"><b>Test score</b><span>85 pts</span></div>
      </div>
      <div class="startHereScaleArrow">↓ normalize each value within its own range ↓</div>
      <div class="startHereNormRow">
        <div class="normBadge">0.52</div>
        <div class="normBadge">0.32</div>
        <div class="normBadge">0.85</div>
      </div>
      <div class="startHereMiniScale"><span>0</span><div class="track"><i style="left:52%"></i><i style="left:32%"></i><i style="left:85%"></i></div><span>1</span></div>
      <div class="startHereVisualFooter">These are positions on a 0-to-1 scale, not unit conversions.</div>
    `,
    nuri_correlation_heatmap: `
      <div class="startHereVisualHeader">Do two measurements move together?</div>
      <div class="startHereCorrLayout">
        <div class="startHereHeatmapMini corr">
          <div class="cell hot">1.0</div><div class="cell warm">0.7</div><div class="cell cool">-0.3</div>
          <div class="cell warm">0.7</div><div class="cell hot">1.0</div><div class="cell cool">-0.4</div>
          <div class="cell cool">-0.3</div><div class="cell cool">-0.4</div><div class="cell hot">1.0</div>
        </div>
        <div class="startHereLegendStack">
          <div><b>+ Positive</b> = rise together</div>
          <div><b>0 Near zero</b> = little/no link</div>
          <div><b>− Negative</b> = move opposite ways</div>
        </div>
      </div>
      <div class="startHereVisualFooter">Correlation values range from −1 to +1. They show moving together, not proof that one thing causes the other.</div>
    `,
    nuri_gene_heatmap: `
      <div class="startHereVisualHeader">Rows, columns, and color reveal patterns.</div>
      <div class="startHereHeatmapMini genes">
        <div class="cell pale"></div><div class="cell hot"></div><div class="cell hot"></div><div class="cell warm"></div>
        <div class="cell cool"></div><div class="cell warm"></div><div class="cell hot"></div><div class="cell hot"></div>
        <div class="cell pale"></div><div class="cell pale"></div><div class="cell warm"></div><div class="cell hot"></div>
        <div class="cell cool"></div><div class="cell cool"></div><div class="cell pale"></div><div class="cell warm"></div>
        <div class="cell cool"></div><div class="cell pale"></div><div class="cell pale"></div><div class="cell hot"></div>
      </div>
      <div class="startHereAxisTags"><span>Rows = genes</span><span>Columns = samples</span></div>
      <div class="startHereGradientLegend"><span>Low</span><i></i><span>High</span></div>
    `,
    safiya_clustering: `
      <div class="startHereVisualHeader">Dots that look alike land near each other on a UMAP plot.</div>
      <div class="startHereUmapMini">
        <span class="dot a" style="left:18%;top:58%"></span><span class="dot a" style="left:25%;top:48%"></span><span class="dot a" style="left:29%;top:60%"></span>
        <span class="dot b" style="left:53%;top:33%"></span><span class="dot b" style="left:59%;top:41%"></span><span class="dot b" style="left:64%;top:30%"></span>
        <span class="dot c" style="left:73%;top:65%"></span><span class="dot c" style="left:80%;top:57%"></span><span class="dot c" style="left:84%;top:70%"></span>
        <div class="axisLabel x">UMAP-1</div><div class="axisLabel y">UMAP-2</div>
      </div>
      <div class="startHereCompareBlocks three">
        <div class="startHereMiniPanel"><div class="label">One dot</div><div class="hint">one cell or sample</div></div>
        <div class="startHereMiniPanel"><div class="label">Near dots</div><div class="hint">more similar</div></div>
        <div class="startHereMiniPanel"><div class="label">Far dots</div><div class="hint">less similar</div></div>
      </div>
    `,
    idris_pca: `
      <div class="startHereVisualHeader">From a big messy table... to two summary directions.</div>
      <div class="startHerePcaFlow">
        <div class="startHereTableMock">
          <span></span><span></span><span></span><span></span>
          <span></span><span></span><span></span><span></span>
          <span></span><span></span><span></span><span></span>
        </div>
        <div class="flowArrow">→</div>
        <div class="startHereScatterMini">
          <i class="blue" style="left:26%;top:63%"></i><i class="blue" style="left:35%;top:54%"></i><i class="blue" style="left:29%;top:46%"></i>
          <i class="gold" style="left:66%;top:37%"></i><i class="gold" style="left:73%;top:47%"></i><i class="gold" style="left:78%;top:33%"></i>
          <div class="axisLabel x">PC1</div><div class="axisLabel y">PC2</div>
        </div>
      </div>
      <div class="startHereVisualFooter">PCA helps you check whether samples separate by biology or by a technical label such as batch or machine.</div>
    `,
    mira_final: `
      <div class="startHereVisualHeader">Find genes with big change and strong evidence.</div>
      <div class="startHereVolcanoMini">
        <span class="pt muted" style="left:18%;top:72%"></span><span class="pt sig" style="left:22%;top:34%"></span><span class="pt muted" style="left:35%;top:58%"></span>
        <span class="pt muted" style="left:48%;top:66%"></span><span class="pt muted" style="left:54%;top:61%"></span>
        <span class="pt sig" style="left:76%;top:29%"></span><span class="pt muted" style="left:69%;top:54%"></span><span class="pt sig" style="left:82%;top:41%"></span>
        <div class="axisLabel x">log2 fold-change</div><div class="axisLabel y">−log10 p-value</div>
      </div>
      <div class="startHereCompareBlocks three">
        <div class="startHereMiniPanel"><div class="label">Left / right</div><div class="hint">change direction</div></div>
        <div class="startHereMiniPanel"><div class="label">Higher up</div><div class="hint">stronger evidence</div></div>
        <div class="startHereMiniPanel"><div class="label">FDR</div><div class="hint">checks for false alarms</div></div>
      </div>
    `,
    sultan_finale: `
      <div class="startHereVisualHeader">Strong conclusions use more than one kind of evidence.</div>
      <div class="startHereEvidenceFlow">
        <div class="evidencePillar">Question</div>
        <div class="evidencePillar">Plot</div>
        <div class="evidencePillar">Statistics</div>
        <div class="evidencePillar">Biology</div>
      </div>
      <div class="flowArrow down">↓</div>
      <div class="startHereConclusionShield">Defensible conclusion</div>
      <div class="startHereVisualFooter">Use the right picture, check metadata and statistics, and explain the biology together.</div>
    `
  };

  Object.assign(visuals, {
    mo_clinical_data: `<div class="startHereVisualHeader">Every sample needs a patient story.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Patient</div><div class="summaryArrow">→</div><div class="summaryNode">Visit</div><div class="summaryArrow">→</div><div class="summaryNode">Sample</div><div class="summaryArrow">→</div><div class="summaryNode">Outcome</div></div><div class="startHereVisualFooter">Context first: who, when, what, and why.</div>`,
    mo_genomics: `<div class="startHereVisualHeader">DNA variation is the inherited instruction layer.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">DNA</div><div class="summaryArrow">→</div><div class="summaryNode">Variant</div><div class="summaryArrow">→</div><div class="summaryNode">Source</div><div class="summaryArrow">→</div><div class="summaryNode">Meaning</div></div><div class="startHereVisualFooter">Ask whether the change is inherited or acquired.</div>`,
    mo_epigenetics: `<div class="startHereVisualHeader">Every cell has the same DNA book, but different cells open different gene pages.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Same DNA</div><div class="summaryArrow">→</div><div class="summaryNode">Marks</div><div class="summaryArrow">→</div><div class="summaryNode">Open genes</div><div class="summaryArrow">→</div><div class="summaryNode">Cell behavior</div></div><div class="startHereVisualFooter">Epigenetics changes access, not the DNA letters.</div>`,
    mo_bulk_transcriptomics: `<div class="startHereVisualHeader">Bulk RNA-seq hears the average voice of a mixed sample.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Mixed cells</div><div class="summaryArrow">→</div><div class="summaryNode">RNA messages</div><div class="summaryArrow">→</div><div class="summaryNode">Average profile</div><div class="summaryArrow">→</div><div class="summaryNode">Compare groups</div></div><div class="startHereVisualFooter">Great for comparisons, but it can hide cell-specific signals.</div>`,
    mo_single_cell_rna: `<div class="startHereVisualHeader">Single-cell RNA-seq separates the crowd.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Mixed tissue</div><div class="summaryArrow">→</div><div class="summaryNode">Cells</div><div class="summaryArrow">→</div><div class="summaryNode">Clusters</div><div class="summaryArrow">→</div><div class="summaryNode">Hidden signal</div></div><div class="startHereVisualFooter">One cell at a time reveals cell types and states.</div>`,
    mo_exposome: `<div class="startHereVisualHeader">The world around us leaves biological clues.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Life environment</div><div class="summaryArrow">→</div><div class="summaryNode">Exposure history</div><div class="summaryArrow">→</div><div class="summaryNode">Body signals</div><div class="summaryArrow">→</div><div class="summaryNode">Health state</div></div><div class="startHereVisualFooter">Track exposure type, dose, timing, and duration.</div>`,
    tp_proteomics: `<div class="startHereVisualHeader">Proteins are the tools that do the work.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">RNA</div><div class="summaryArrow">→</div><div class="summaryNode">Protein</div><div class="summaryArrow">→</div><div class="summaryNode">Modification</div><div class="summaryArrow">→</div><div class="summaryNode">Function</div></div><div class="startHereVisualFooter">RNA and protein do not always match.</div>`,
    tp_metabolomics: `<div class="startHereVisualHeader">Metabolites show fast-moving chemistry.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Food/fuel</div><div class="summaryArrow">→</div><div class="summaryNode">Metabolites</div><div class="summaryArrow">→</div><div class="summaryNode">Pathways</div><div class="summaryArrow">→</div><div class="summaryNode">Body state</div></div><div class="startHereVisualFooter">Timing matters because metabolites can change fast.</div>`,
    tp_microbiome: `<div class="startHereVisualHeader">A microbiome is a living community.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Microbes</div><div class="summaryArrow">→</div><div class="summaryNode">Community</div><div class="summaryArrow">→</div><div class="summaryNode">Metabolites + immunity</div><div class="summaryArrow">→</div><div class="summaryNode">Health</div></div><div class="startHereVisualFooter">Balance matters more than one germ alone.</div>`,
    tp_imaging: `<div class="startHereVisualHeader">Pictures become measurable clues.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Image</div><div class="summaryArrow">→</div><div class="summaryNode">Region</div><div class="summaryArrow">→</div><div class="summaryNode">Features</div><div class="summaryArrow">→</div><div class="summaryNode">Biology</div></div><div class="startHereVisualFooter">Measure shape, brightness, texture, and change.</div>`,
    tp_wearables: `<div class="startHereVisualHeader">Wearables compare today with your baseline.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Wearable</div><div class="summaryArrow">→</div><div class="summaryNode">Signals</div><div class="summaryArrow">→</div><div class="summaryNode">Patterns</div><div class="summaryArrow">→</div><div class="summaryNode">Early action</div></div><div class="startHereVisualFooter">Useful for sleep, recovery, stress, and early change detection.</div>`,
    story5_scene_01: `<div class="startHereVisualHeader">Normal tissue cells organize healthy tissue.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Signals</div><div class="summaryArrow">→</div><div class="summaryNode">Place</div><div class="summaryArrow">→</div><div class="summaryNode">Repair</div><div class="summaryArrow">→</div><div class="summaryNode">Cooperation</div></div><div class="startHereVisualFooter">The first scene now uses character self-introductions instead of a guide lecture.</div>`,
    story5_scene_01_tp53: `<div class="startHereVisualHeader">TP53 is the checkpoint brake.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">DNA damage</div><div class="summaryArrow">→</div><div class="summaryNode">Pause</div><div class="summaryArrow">→</div><div class="summaryNode">Repair check</div><div class="summaryArrow">→</div><div class="summaryNode">Safe decision</div></div><div class="startHereVisualFooter">Brakes matter as much as growth signals.</div>`,
    story5_scene_01_reparo: `<div class="startHereVisualHeader">Repair checks DNA scratches.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Scratch</div><div class="summaryArrow">→</div><div class="summaryNode">Inspect</div><div class="summaryArrow">→</div><div class="summaryNode">Patch</div><div class="summaryArrow">→</div><div class="summaryNode">Continue safely</div></div><div class="startHereVisualFooter">Damage is not automatically cancer.</div>`,
    story5_scene_01_apo: `<div class="startHereVisualHeader">Apoptosis is safe retirement.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Too damaged</div><div class="summaryArrow">→</div><div class="summaryNode">Shutdown notice</div><div class="summaryArrow">→</div><div class="summaryNode">Tidy removal</div></div><div class="startHereVisualFooter">A damaged cell that refuses retirement becomes risky.</div>`,
    story5_scene_01_ruby: `<div class="startHereVisualHeader">Red blood cells deliver oxygen and nutrients.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Vessel route</div><div class="summaryArrow">→</div><div class="summaryNode">Oxygen</div><div class="summaryArrow">→</div><div class="summaryNode">Fuel</div><div class="summaryArrow">→</div><div class="summaryNode">Healthy tissue</div></div><div class="startHereVisualFooter">Later, tumors can hijack supply routes.</div>`,
    story5_scene_01_ivy: `<div class="startHereVisualHeader">Immune surveillance cells scan for danger.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Scan ID</div><div class="summaryArrow">→</div><div class="summaryNode">Threat signal</div><div class="summaryArrow">→</div><div class="summaryNode">Immune response</div></div><div class="startHereVisualFooter">Cancer is tricky because it can begin from the body’s own cells.</div>`,
    story5_scene_01_willow: `<div class="startHereVisualHeader">Immune regulation coordinates balance.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Defense</div><div class="summaryArrow">+</div><div class="summaryNode">Control</div><div class="summaryArrow">→</div><div class="summaryNode">Balanced immunity</div></div><div class="startHereVisualFooter">Normal checkpoint signals can later be misused by cancer cells.</div>`,
    story5_scene_02: `<div class="startHereVisualHeader">Specialized cells cooperate in healthy tissue.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Transport cells</div><div class="summaryArrow">+</div><div class="summaryNode">Immune cells</div><div class="summaryArrow">+</div><div class="summaryNode">Support cells</div><div class="summaryArrow">→</div><div class="summaryNode">Tissue function</div></div><div class="startHereVisualFooter">Healthy tissue depends on cell specialization and coordination.</div>`,
    story5_scene_03: `<div class="startHereVisualHeader">Normal cells follow safety rules.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Grow when signaled</div><div class="summaryArrow">→</div><div class="summaryNode">Stop</div><div class="summaryArrow">→</div><div class="summaryNode">Repair</div><div class="summaryArrow">→</div><div class="summaryNode">Apoptosis if unsafe</div></div><div class="startHereVisualFooter">Cancer risk rises when these rules are ignored.</div>`,
    story5_scene_04: `<div class="startHereVisualHeader">Blood vessels are normal supply routes.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Blood vessels</div><div class="summaryArrow">→</div><div class="summaryNode">Oxygen</div><div class="summaryArrow">+</div><div class="summaryNode">Nutrients</div><div class="summaryArrow">→</div><div class="summaryNode">Healthy tissue</div></div><div class="startHereVisualFooter">Tumors can later hijack these supply systems.</div>`,
    story5_scene_05: `<div class="startHereVisualHeader">Immune surveillance detects danger.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Foreign antigen</div><div class="summaryArrow">→</div><div class="summaryNode">Immune detection</div><div class="summaryArrow">→</div><div class="summaryNode">Controlled response</div></div><div class="startHereVisualFooter">The virus example teaches outside-invader detection.</div>`,
    story5_scene_06: `<div class="startHereVisualHeader">DNA damage should be checked before copying.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">DNA damage</div><div class="summaryArrow">→</div><div class="summaryNode">Checkpoint pause</div><div class="summaryArrow">→</div><div class="summaryNode">Repair</div><div class="summaryArrow">→</div><div class="summaryNode">Safe decision</div></div><div class="startHereVisualFooter">Damage is not automatically cancer when repair works.</div>`,
    story5_scene_07: `<div class="startHereVisualHeader">Gene-control systems balance cell behavior.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Growth genes</div><div class="summaryArrow">+</div><div class="summaryNode">Tumor suppressors</div><div class="summaryArrow">+</div><div class="summaryNode">Repair genes</div><div class="summaryArrow">+</div><div class="summaryNode">Apoptosis genes</div></div><div class="startHereVisualFooter">Cancer can emerge when these controls are damaged or unbalanced.</div>`,
    story5_scene_08: `<div class="startHereVisualHeader">Carcinogens increase DNA damage risk.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Exposure</div><div class="summaryArrow">→</div><div class="summaryNode">DNA damage risk</div><div class="summaryArrow">→</div><div class="summaryNode">Repair/checkpoint response</div><div class="summaryArrow">→</div><div class="summaryNode">Risk, not certainty</div></div><div class="startHereVisualFooter">Risk factors raise probability without guaranteeing cancer.</div>`,
    story5_scene_09: `<div class="startHereVisualHeader">Cancer can begin inside the body.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Body cell</div><div class="summaryArrow">→</div><div class="summaryNode">Abnormal signals</div><div class="summaryArrow">→</div><div class="summaryNode">Internal alert</div></div><div class="startHereVisualFooter">Internal origin makes cancer harder to recognize than a clear outsider.</div>`,
    story5_scene_10: `<div class="startHereVisualHeader">Somatic mutations are acquired in body cells.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Body cell</div><div class="summaryArrow">→</div><div class="summaryNode">Acquired DNA change</div><div class="summaryArrow">→</div><div class="summaryNode">Mutated cell</div><div class="summaryArrow">→</div><div class="summaryNode">Clone</div></div><div class="startHereVisualFooter">Somatic and inherited variants answer different questions.</div>`,
    story5_scene_11: `<div class="startHereVisualHeader">Growth accelerators and brakes can break.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Oncogene activation</div><div class="summaryArrow">+</div><div class="summaryNode">Tumor suppressor loss</div><div class="summaryArrow">→</div><div class="summaryNode">Uncontrolled growth</div></div><div class="startHereVisualFooter">Cancer often combines too much go signal with too little restraint.</div>`,
    story5_scene_12: `<div class="startHereVisualHeader">Apoptosis evasion lets damaged cells survive.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Severe damage</div><div class="summaryArrow">→</div><div class="summaryNode">Apoptosis signal</div><div class="summaryArrow">✕</div><div class="summaryNode">Survival despite damage</div></div><div class="startHereVisualFooter">Avoiding programmed cell death is a cancer advantage.</div>`,
    story5_scene_13: `<div class="startHereVisualHeader">Clonal expansion grows one changed cell into many.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">One changed cell</div><div class="summaryArrow">→</div><div class="summaryNode">Division</div><div class="summaryArrow">→</div><div class="summaryNode">Related clone population</div></div><div class="startHereVisualFooter">Expanding clones can crowd and disrupt normal tissue.</div>`,
    story5_scene_14: `<div class="startHereVisualHeader">Tumors can contain different subclones.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Fast growth</div><div class="summaryArrow">+</div><div class="summaryNode">Immune hiding</div><div class="summaryArrow">+</div><div class="summaryNode">Invasion</div><div class="summaryArrow">+</div><div class="summaryNode">Resistance</div></div><div class="startHereVisualFooter">Heterogeneity makes tumors harder to treat.</div>`,
    story5_scene_15: `<div class="startHereVisualHeader">Cancer cells can evade immune attack.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Abnormal cell</div><div class="summaryArrow">→</div><div class="summaryNode">Hide signal</div><div class="summaryArrow">or</div><div class="summaryNode">Checkpoint exploit</div><div class="summaryArrow">→</div><div class="summaryNode">Reduced attack</div></div><div class="startHereVisualFooter">Immune checkpoints normally protect tissue but can be misused.</div>`,
    story5_scene_16: `<div class="startHereVisualHeader">Tumors live in a microenvironment.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Cancer cells</div><div class="summaryArrow">+</div><div class="summaryNode">Immune cells</div><div class="summaryArrow">+</div><div class="summaryNode">Stroma</div><div class="summaryArrow">+</div><div class="summaryNode">Vessels/signals</div></div><div class="startHereVisualFooter">The tumor neighborhood can help or hurt growth.</div>`,
    story5_scene_17: `<div class="startHereVisualHeader">Angiogenesis and invasion support spread.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Tumor demand</div><div class="summaryArrow">→</div><div class="summaryNode">New vessels</div><div class="summaryArrow">→</div><div class="summaryNode">More supply</div><div class="summaryArrow">→</div><div class="summaryNode">Boundary breaking</div></div><div class="startHereVisualFooter">New vessels feed growth; invasive cells cross tissue barriers.</div>`,
    story5_scene_18: `<div class="startHereVisualHeader">Precision oncology integrates many evidence layers.</div><div class="slideGraphic summaryGraphic"><div class="summaryNode">Clinical context</div><div class="summaryArrow">+</div><div class="summaryNode">Imaging</div><div class="summaryArrow">+</div><div class="summaryNode">Omics</div><div class="summaryArrow">+</div><div class="summaryNode">Outcomes</div></div><div class="startHereVisualFooter">The final exam asks you to combine cancer biology evidence.</div>`
  });

  return visuals[lessonId] || `
    <div class="startHereVisualHeader">From the main idea...</div>
    <div class="startHereFallbackVisual">Read the concept definition, then practice it step by step below.</div>
  `;
}

function startHerePanelTitle(lessonId){
  const titles = {
    rafiq_start:'Start with a clear question',
    lina_central_tendency:'From one list to three center tools',
    omar_outliers:'Spot the value that sits far away',
    idris_standard_deviation:'See how spread changes the story',
    safiya_normalization:'From different units to one fair scale',
    nuri_correlation_heatmap:'From pairs of variables to a relationship map',
    nuri_gene_heatmap:'From rows and columns to a visible pattern',
    safiya_clustering:'From similar cells to neighborhood groups',
    idris_pca:'From many columns to two main directions',
    mira_final:'From gene changes to strongest candidates',
    sultan_finale:'From many clues to one defended answer',
    mo_clinical_data:'From patient record to trustworthy sample',
    mo_genomics:'From DNA letters to variant meaning',
    mo_epigenetics:'From the same DNA book to different pages open',
    mo_bulk_transcriptomics:'From mixed RNA messages to an average profile',
    mo_single_cell_rna:'From a mixed crowd to one cell at a time',
    mo_exposome:'From daily life to biological exposure history',
    tp_proteomics:'From RNA messages to protein tools',
    tp_metabolomics:'From food and fuel to chemical snapshots',
    tp_microbiome:'From one germ idea to living community balance',
    tp_imaging:'From pictures to measurable phenotype clues',
    tp_wearables:'From personal baseline to early warning signal',
    story5_scene_01:'Clear question: how do organized tissues stay healthy?',
    story5_scene_01_tp53:'Clear question: when should damaged cells pause division?',
    story5_scene_01_reparo:'Clear question: how is DNA damage repaired before copying?',
    story5_scene_01_apo:'Clear question: when should a damaged cell undergo apoptosis?',
    story5_scene_01_ruby:'Clear question: how do blood vessels supply healthy tissue?',
    story5_scene_01_ivy:'Clear question: how does immune surveillance detect danger?',
    story5_scene_01_willow:'Clear question: how does immune regulation keep defense balanced?',
    story5_scene_02:'Clear question: how do specialized cell types cooperate?',
    story5_scene_03:'Clear question: what rules do normal cells follow?',
    story5_scene_04:'Clear question: how does blood transport support tissue?',
    story5_scene_05:'Clear question: how does immune surveillance recognize outsiders?',
    story5_scene_06:'Clear question: what happens after DNA damage is detected?',
    story5_scene_07:'Clear question: how do gene-control systems prevent unsafe growth?',
    story5_scene_08:'Clear question: how do carcinogens increase risk without guaranteeing cancer?',
    story5_scene_09:'Clear question: why is an internal abnormal cell hard to identify?',
    story5_scene_10:'Clear question: what makes a mutation somatic?',
    story5_scene_11:'Clear question: what happens when growth accelerators and brakes break?',
    story5_scene_12:'Clear question: why does apoptosis evasion matter?',
    story5_scene_13:'Clear question: how does clonal expansion begin?',
    story5_scene_14:'Clear question: why does tumor heterogeneity make treatment harder?',
    story5_scene_15:'Clear question: how can cancer cells evade immune attack?',
    story5_scene_16:'Clear question: what belongs in the tumor microenvironment?',
    story5_scene_17:'Clear question: how do angiogenesis and invasion support tumor spread?',
    story5_scene_18:'Clear question: how does integrated evidence guide precision oncology?'
  };
  return titles[lessonId] || 'See the core idea in one quick picture';
}

function startHerePracticeFocus(lessonId){
  const focus = {
    // Story 1: Statistics + Visualization
    rafiq_start:'Use the question to decide whether the picture should compare, group, or reveal what stands out.',
    lina_central_tendency:'Compare mean, median, and mode, then choose the center that best matches the data shape and question.',
    omar_outliers:'Investigate unusual values before deciding whether they are errors, artifacts, or real signals.',
    idris_standard_deviation:'Use spread to explain how tightly or widely values sit around the center.',
    safiya_normalization:'Put measurements onto a shared scale so patterns can be compared more fairly.',
    nuri_correlation_heatmap:'Use correlation heatmaps to find variables that move together or in opposite directions.',
    nuri_gene_heatmap:'Read rows, columns, and color together before explaining gene-expression patterns.',
    safiya_clustering:'Treat UMAP and clustering as exploration first, then confirm group labels with evidence.',
    idris_pca:'Use PCA to separate major variation and check for biological signal, batch effects, or quality problems.',
    mira_final:'Combine effect size and statistical support to choose changes worth following up.',
    sultan_finale:'Build one careful evidence story from center, spread, scale, visualization patterns, statistics, and biology.',

    mo_clinical_data:'Use patient, visit, label, and outcome details to make samples interpretable.',
    mo_genomics:'Follow how a DNA difference becomes evidence only after source and context are checked.',
    mo_epigenetics:'Watch how the same DNA can be used differently when gene pages are open or closed.',
    mo_bulk_transcriptomics:'Look for what a whole-sample RNA average can show and what it can hide.',
    mo_single_cell_rna:'Follow how single cells separate a mixed tissue signal into cell groups and states.',
    mo_exposome:'Connect life exposures to timing, dose, biology, and health outcome.',
    tp_proteomics:'Track protein amount, tags, location, and turnover as clues to cell function.',
    tp_metabolomics:'Use timing and context to read fast-changing chemical snapshots.',
    tp_microbiome:'Compare community site, balance, and health context instead of looking for one germ.',
    tp_imaging:'Turn pictures into measured features and connect them to biology.',
    tp_wearables:"Compare new wearable signals with a person's baseline before acting.",
    story5_scene_01:'Identify the normal tissue rules before studying how cancer breaks them.',
    story5_scene_02:'Match cell types to their biological jobs and explain why cooperation matters.',
    story5_scene_03:'Name the normal rules that control division, repair, tissue position, and apoptosis.',
    story5_scene_04:'Explain how oxygen and nutrient transport is normal before tumors hijack supply.',
    story5_scene_05:'Separate immune defense against outsiders from the harder problem of cancer recognition.',
    story5_scene_06:'Trace DNA damage through checkpoint pause, repair, and safe continuation or shutdown.',
    story5_scene_07:'Connect oncogenes, tumor suppressors, repair genes, and apoptosis genes to cell control.',
    story5_scene_08:'Describe carcinogen exposure as increased risk, not certainty.',
    story5_scene_09:'Explain why cancer can be difficult to spot when it starts from a body cell.',
    story5_scene_10:'Distinguish somatic mutations from inherited germline variants.',
    story5_scene_11:'Connect overactive growth signaling and lost tumor suppression to uncontrolled growth.',
    story5_scene_12:'Explain why apoptosis evasion lets damaged cells survive.',
    story5_scene_13:'Describe how one changed cell can produce a related clone population.',
    story5_scene_14:'Use subclones to explain heterogeneity and treatment resistance.',
    story5_scene_15:'Explain immune evasion through hidden signals or checkpoint-like stand-down messages.',
    story5_scene_16:'List the cells, vessels, matrix, and signals that shape the tumor microenvironment.',
    story5_scene_17:'Order angiogenesis, tumor feeding, invasion, and potential spread.',
    story5_scene_18:'Combine clinical, imaging, omics, immune, and outcome evidence for the final exam.'
  };
  return focus[lessonId] || '';
}

function normalizeSupportText(value){
  return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function startHereSupportSummaryHtml(lesson, lessonId, conceptText){
  const focus = startHerePracticeFocus(lessonId);
  if(focus) return `<div class="lessonSummary"><b>Practice focus:</b> ${focus}</div>`;

  const summary = lesson?.short || '';
  const sameAsConcept = normalizeSupportText(summary) && normalizeSupportText(summary) === normalizeSupportText(conceptText);
  if(!summary || sameAsConcept) return '';
  return `<div class="lessonSummary"><b>Key idea:</b> ${summary}</div>`;
}

function lessonIntroHtml(lesson, item, npc, concept){
  const showSceneHero = !!lesson.sceneImg && STORY?.id !== 'cancer-biology';
  const sceneHero = showSceneHero ? `<div class="lessonHeroArt" style="margin-bottom:14px"><img src="${lesson.sceneImg}" alt="${lesson.title}" style="width:100%;border-radius:18px;border:1px solid rgba(15,23,42,.12);display:block"></div>` : '';
  const conceptText = lesson.short || item.blurb || '';
  const lessonId = activeLessonId || '';
  const supportSummary = startHereSupportSummaryHtml(lesson, lessonId, conceptText);
  return `
    <div class="scoreRibbon">Academy Points: <b>${academyScore()}</b> / ${academyMax()} · Rank: <b>${academyGrade()}</b></div>
    <div class="lessonCard overviewHeroCard story1StartHereCard">
      ${sceneHero}
      <div class="lessonLead"><b>${lesson.title}</b></div>
      ${conceptChipHtml(lesson)}
      <div class="startHereMasterCard">
        <div class="startHereVisualPane">
          <div class="startHereVisualFrame">
            <div class="startHereVisualTitle">${startHerePanelTitle(lessonId)}</div>
            ${startHereVisualHtml(lessonId)}
          </div>
        </div>
        <div class="startHereSplitDivider" aria-hidden="true"><span>✦</span></div>
        <div class="startHereConceptPane">
          <div class="overviewDefinitionHero startHereDefinitionPane">
            <div class="overviewDefinitionRibbon">✦ Read this first ✦</div>
            <div class="overviewDefinitionContent">
              <div class="overviewDefinitionTitle">Concept definition</div>
              <div class="overviewDefinitionText">${conceptText}</div>
              <div class="overviewDefinitionNote"><span class="overviewDefinitionNoteIcon">✨</span><span>Then use Life Example, Step-by-Step Story, and Mini-Games + Quiz in order.</span></div>
            </div>
          </div>
        </div>
      </div>
      <div class="overviewSupportPanel">
        ${supportSummary}
        ${lesson.bullets.map(b=>`<div class="lessonBullet">• ${b}</div>`).join('')}
      </div>
    </div>
  `;
}

function lessonStepStoryHtml(){
  const story1WorkbookIds = ['rafiq_start','lina_central_tendency','omar_outliers','idris_standard_deviation','safiya_normalization','nuri_correlation_heatmap','nuri_gene_heatmap','safiya_clustering','idris_pca','mira_final','sultan_finale'];
  const story1WorkbookClass = story1WorkbookIds.includes(activeLessonId) ? ' story1WorkbookDeck' : '';
  const rafiqWorkbookClass = activeLessonId === 'rafiq_start' ? ' rafiqWorkbookDeck' : '';
  return `
    <div class="scoreRibbon stepStoryRibbon">Read the concept first, then use this guided story to practice it one step at a time.</div>
    <div class="lessonCard compact scaffoldDeck stepStoryDeck${story1WorkbookClass}${rafiqWorkbookClass}">
      <div class="lessonLead">Guided picture story</div>
      <div id="scaffoldSlide" class="scaffoldSlide"></div>
      <div class="lessonInlineActions scaffoldControls">
        <button class="btn silver" onclick="window.prevScaffoldSlide()">◀ Previous step</button>
        <button class="btn primary" onclick="window.nextScaffoldSlide()">Next step ▶</button>
      </div>
    </div>
  `;
}

function lessonNavHtml(){
  const lifeLabel = 'Life Example';
  const challengeLabel = 'Mini-Games + Quiz';
  const lifeTab = lifeExamplesForLesson(activeLessonId).length
    ? `<button class="lessonTab" data-page="life" onclick="window.showLessonPage('life')">${lifeLabel}</button>`
    : '';
  return `
    <div class="lessonTabs">
      <button class="lessonTab" data-page="overview" onclick="window.showLessonPage('overview')">Start Here</button>
      ${lifeTab}
      <button class="lessonTab" data-page="story" onclick="window.showLessonPage('story')">Step-by-Step Story</button>
      <button class="lessonTab" data-page="check" onclick="window.showLessonPage('check')">${challengeLabel}</button>
    </div>
  `;
}



function finalExamLessonHtml(item, lesson, npc, concept){
  const cfg = lesson.finalExam || {};
  const introImg = cfg.introImg || lesson.sceneImg || item.spriteImg || lesson.portrait || '';
  const passCorrect = Number(cfg.passCorrect || 7);
  const total = Math.min(Number(cfg.totalQuestions || (lesson.questions || []).length || 10), (lesson.questions || []).length || 0);
  return `
    <div class="finalExamShell" id="lessonPage_final_exam">
      <div class="finalExamIntroCard">
        <div class="finalExamIntroArt">${introImg ? `<img src="${introImg}" alt="${escapeHtml(lesson.title || 'Final exam')}" loading="eager">` : ''}</div>
        <div class="finalExamIntroCopy">
          <div class="finalExamEyebrow">${escapeHtml(cfg.introEyebrow || 'Final Exam')}</div>
          <h2>${escapeHtml(lesson.title || 'Final Exam')}</h2>
          <p>${escapeHtml(lesson.short || item.blurb || '')}</p>
          <div class="finalExamRules">
            <span><b>${total}</b> Questions</span>
            <span><b>${passCorrect}</b> Correct to Win</span>
            <span><b>No retries</b> per attempt</span>
          </div>
        </div>
      </div>
      <div id="finalExamMount" class="finalExamMount"></div>
    </div>
  `;
}

function finalExamQuestionTotal(lesson){
  const cfg = lesson?.finalExam || {};
  return Math.min(Number(cfg.totalQuestions || (lesson.questions || []).length || 0), (lesson.questions || []).length || 0);
}

function finalExamCanStillPass(state, lesson){
  const cfg = lesson?.finalExam || {};
  const passCorrect = Number(cfg.passCorrect || 7);
  const total = state?.total || finalExamQuestionTotal(lesson);
  const answered = Math.min((state?.questionIndex || 0) + 1, total);
  const remaining = Math.max(0, total - answered);
  return Number(state?.correct || 0) + remaining >= passCorrect;
}

function finalExamProgressHtml(correct, wrong, total, currentIndex){
  const answered = Math.min(currentIndex, total);
  const dots = Array.from({length:total}, (_,i)=>{
    let cls = '';
    const ans = finalExamState?.answers?.[i];
    if(ans) cls = ans.ok ? ' correct' : ' wrong';
    else if(i === currentIndex) cls = ' current';
    return `<span class="finalExamDot${cls}">${i+1}</span>`;
  }).join('');
  return `
    <div class="finalExamScoreBar">
      <div><b>Correct:</b> <span class="goodText">${correct}</span></div>
      <div><b>Incorrect:</b> <span class="badText">${wrong}</span></div>
      <div><b>Answered:</b> ${answered}/${total}</div>
    </div>
    <div class="finalExamDots">${dots}</div>
  `;
}

window.showFinalExamIntro = function(){
  const mount = $('finalExamMount');
  if(!mount) return;
  const lesson = lessonForId(activeLessonId);
  const cfg = lesson.finalExam || {};
  const total = finalExamQuestionTotal(lesson);
  const passCorrect = Number(cfg.passCorrect || 7);
  const bossName = cfg.bossName || lesson.teacher || 'Final Boss';
  const promptText = cfg.startPrompt || `Answer ${total} integrated questions. You need ${passCorrect} correct answers to complete the mission.`;
  const launchChecklist = Array.isArray(cfg.launchChecklist) && cfg.launchChecklist.length
    ? cfg.launchChecklist
    : ['One integrated final challenge', 'No retries inside the current attempt', 'Outcome screen appears immediately on pass or fail'];
  mount.innerHTML = window.OMICS_I18N.html(`
    <div class="finalExamStartBox finalExamLaunchCard">
      <div class="finalExamLaunchCopy">
        <div class="finalExamBossName">${escapeHtml(bossName)}</div>
        <h3>${escapeHtml(cfg.startHeading || 'Challenge the final boss')}</h3>
        <p>${escapeHtml(promptText)}</p>
        <div class="finalExamRules">
          <span><b>${total}</b> Questions</span>
          <span><b>${passCorrect}</b> Correct to Win</span>
          <span><b>Instant fail</b> when ${passCorrect} correct is no longer possible</span>
        </div>
      </div>
      <div class="finalExamLaunchPanel">
        <div class="finalExamLaunchPanelTitle">Mission setup</div>
        <div class="finalExamLaunchChecklist">
          ${launchChecklist.map(item=>`<div>• ${escapeHtml(item)}</div>`).join('')}
        </div>
        <div class="finalExamStartActions">
          <button class="btn primary finalExamBeginBtn" onclick="window.startFinalExamAttempt()">${escapeHtml(cfg.startButtonLabel || 'Begin Final Exam')}</button>
          <button class="btn silver" onclick="window.closeModal()">${escapeHtml(cfg.closeButtonLabel || 'Leave Arena')}</button>
        </div>
      </div>
    </div>
  `);
};

window.startFinalExamAttempt = function(){
  const modalEl = $('modal');
  if(modalEl) modalEl.classList.remove('finalExamOutcomeScreen');
  const lesson = lessonForId(activeLessonId);
  const total = finalExamQuestionTotal(lesson);
  finalExamState = { lessonId: activeLessonId, questionIndex: 0, correct: 0, wrong: 0, total, answers: [], locked: false, orderSalt: `${Date.now()}-${Math.random().toString(36).slice(2)}` };
  saveProgressEvent('final_exam_started', {lessonId:activeLessonId, totalQuestions:total, passCorrect:lesson.finalExam?.passCorrect || 7});
  renderFinalExamQuestion();
};

function renderFinalExamQuestion(){
  const mount = $('finalExamMount');
  if(!mount || !finalExamState) return;
  const lesson = lessonForId(activeLessonId);
  const total = finalExamState.total || finalExamQuestionTotal(lesson);
  const idx = finalExamState.questionIndex;
  const q = (lesson.questions || [])[idx];
  if(!q) return renderFinalExamOutcome();
  activeChoiceOrder = buildChoiceOrder(q, idx, finalExamState.orderSalt || '');
  const options = activeChoiceOrder.map((choiceIndex, displayIndex)=>
    `<button class="finalExamChoice" onclick="window.answerFinalExamQuestion(${displayIndex})"><span>${String.fromCharCode(65+displayIndex)}</span>${escapeHtml(q.choices[choiceIndex])}</button>`
  ).join('');
  mount.innerHTML = window.OMICS_I18N.html(`
    <div class="finalExamQuestionCard">
      ${finalExamProgressHtml(finalExamState.correct, finalExamState.wrong, total, idx)}
      <div class="finalExamQuestionTop"><span>Question ${idx+1} of ${total}</span><em>Need ${lesson.finalExam?.passCorrect || 7} correct</em></div>
      <h3>${escapeHtml(q.prompt)}</h3>
      <div class="finalExamChoices">${options}</div>
      <div class="finalExamHint">💡 Think before choosing. You cannot retry this question during this attempt.</div>
    </div>
  `);
}

window.answerFinalExamQuestion = function(displayIndex){
  if(!finalExamState || finalExamState.locked) return;
  const lesson = lessonForId(activeLessonId);
  const idx = finalExamState.questionIndex;
  const q = (lesson.questions || [])[idx];
  if(!q) return;
  finalExamState.locked = true;
  const pickedIndex = activeChoiceOrder[displayIndex] ?? displayIndex;
  const ok = pickedIndex === quizAnswerIndex(q);
  if(ok){
    finalExamState.correct += 1;
    awardAcademyPoints(`${activeLessonId}:final:${idx}`, 10);
  } else {
    finalExamState.wrong += 1;
  }
  finalExamState.answers[idx] = {questionIndex: idx, pickedIndex, correctIndex: quizAnswerIndex(q), ok};
  saveProgressEvent(ok ? 'final_exam_answer_correct' : 'final_exam_answer_wrong', {
    lessonId: activeLessonId,
    questionIndex: idx,
    prompt: q.prompt,
    pickedIndex,
    pickedAnswer: q.choices[pickedIndex],
    correctIndex: quizAnswerIndex(q),
    correctAnswer: q.choices[quizAnswerIndex(q)],
    correctSoFar: finalExamState.correct,
    wrongSoFar: finalExamState.wrong
  });
  if(!finalExamCanStillPass(finalExamState, lesson)){
    finalExamState.failedEarly = true;
    renderFinalExamOutcome(true);
  } else {
    renderFinalExamAnswered(q, pickedIndex, ok);
  }
  updateHud();
};

function renderFinalExamAnswered(q, pickedIndex, ok){
  const mount = $('finalExamMount');
  if(!mount || !finalExamState) return;
  const lesson = lessonForId(activeLessonId);
  const total = finalExamState.total || finalExamQuestionTotal(lesson);
  const idx = finalExamState.questionIndex;
  const options = activeChoiceOrder.map((choiceIndex, displayIndex)=>{
    const isPicked = choiceIndex === pickedIndex;
    const isCorrect = choiceIndex === quizAnswerIndex(q);
    const cls = isCorrect ? ' correct' : (isPicked ? ' wrong' : ' muted');
    const marker = isCorrect ? '✓' : (isPicked ? '✕' : String.fromCharCode(65+displayIndex));
    return `<button class="finalExamChoice answered${cls}" disabled><span>${marker}</span>${escapeHtml(q.choices[choiceIndex])}</button>`;
  }).join('');
  const isLast = idx >= total - 1;
  mount.innerHTML = window.OMICS_I18N.html(`
    <div class="finalExamQuestionCard">
      ${finalExamProgressHtml(finalExamState.correct, finalExamState.wrong, total, idx+1)}
      <div class="finalExamFeedback ${ok ? 'good' : 'bad'}">
        <b>${ok ? 'Correct.' : 'Not this time.'}</b>
        <span>${ok ? '+10 Academy Points.' : `Correct answer: ${escapeHtml(q.choices[quizAnswerIndex(q)])}`}</span>
        <small>${escapeHtml(q.hint || 'Use the evidence map to reason through the next question.')}</small>
      </div>
      <h3>${escapeHtml(q.prompt)}</h3>
      <div class="finalExamChoices">${options}</div>
      <div class="finalExamActions">
        <button class="btn primary" onclick="window.nextFinalExamQuestion()">${isLast ? 'See Result' : 'Next Question'} ▶</button>
      </div>
    </div>
  `);
}

window.nextFinalExamQuestion = function(){
  if(!finalExamState) return;
  finalExamState.locked = false;
  finalExamState.questionIndex += 1;
  if(finalExamState.questionIndex >= finalExamState.total) renderFinalExamOutcome();
  else renderFinalExamQuestion();
};

function renderFinalExamOutcome(endedEarly=false){
  const modalContent = $('modalContent');
  const mount = $('finalExamMount');
  if((!modalContent && !mount) || !finalExamState) return;
  const lesson = lessonForId(activeLessonId);
  const cfg = lesson.finalExam || {};
  const total = finalExamState.total || finalExamQuestionTotal(lesson);
  const passCorrect = Number(cfg.passCorrect || 7);
  const passed = finalExamState.correct >= passCorrect;
  const img = passed ? cfg.victoryImg : cfg.defeatImg;
  saveProgressEvent(passed ? 'final_exam_passed' : 'final_exam_failed', {
    lessonId: activeLessonId,
    correct: finalExamState.correct,
    wrong: finalExamState.wrong,
    total,
    passCorrect
  });
  if(passed){
    storyState.lessonPassed.add(activeLessonId);
    markStory(activeLessonId);
    storyState.completed = true;
    storyCompletionJustTriggered = true;
    saveProgressEvent('story_completed', {lessonId:activeLessonId, lessonTitle:lesson.title, finalExamCorrect:finalExamState.correct, finalExamTotal:total});
    setFeedback(`Mission complete: ${finalExamState.correct}/${total} correct. ${(cfg.bossName || 'Final boss')} defeated.`);
  } else {
    setFeedback(endedEarly ? `Final exam failed early: ${finalExamState.correct}/${total}. Seven correct is no longer possible on this attempt.` : `Final exam attempt: ${finalExamState.correct}/${total}. Review and try again.`);
  }
  updateHud();
  updateObjectiveCard();
  renderProgress();
  const title = passed ? (cfg.passTitle || 'Mission Complete') : (cfg.failTitle || 'Mission Failed');
  const message = passed ? (cfg.passMessage || 'You completed the mission.') : (cfg.failMessage || 'Try again after review.');
  const outcomeHtml = `
    <div class="finalExamOutcome ${passed ? 'passed' : 'failed'} fullBleedOutcome">
      <div class="finalExamOutcomeHero ${passed ? 'passed' : 'failed'}">
        ${img ? `<img src="${img}" alt="${escapeHtml(title)}">` : ''}
        <div class="finalExamOutcomeOverlay">
          <div class="finalExamEyebrow">${passed ? 'Final Exam Passed' : 'Final Exam Failed'}</div>
          <h2>${escapeHtml(title)}</h2>
          <p>${escapeHtml(message)}</p>
          <div class="finalExamRules outcomeScore"><span><b>${finalExamState.correct}</b> Correct</span><span><b>${finalExamState.wrong}</b> Incorrect</span><span><b>${passCorrect}</b> Needed</span></div>
        </div>
      </div>
      <div class="finalExamOutcomePanel">
        ${!passed && endedEarly ? `<div class="lessonBullet" style="margin-top:0">Seven correct is no longer possible on this attempt, so the mission ends here.</div>` : ''}
        <div class="finalExamActions">
          ${passed ? `<button class="btn green" onclick="window.closeModal()">Complete Mission</button>` : `<button class="btn primary" onclick="window.reopenFinalExamAfterOutcome()">${escapeHtml(cfg.failPrimaryLabel || 'Try Again')}</button><button class="btn silver" onclick="window.closeModal()">${escapeHtml(cfg.failSecondaryLabel || 'Leave')}</button>`}
        </div>
      </div>
    </div>
  `;
  const modalEl = $('modal');
  if(modalEl) modalEl.classList.add('finalExamOutcomeScreen');
  if($('modalTitle')) $('modalTitle').innerHTML = window.OMICS_I18N.html('');
  if($('modalBody')) $('modalBody').innerHTML = window.OMICS_I18N.html('');
  if(modalContent){
    modalContent.innerHTML = window.OMICS_I18N.html(outcomeHtml);
  } else if(mount){
    mount.innerHTML = window.OMICS_I18N.html(outcomeHtml);
  }
}

window.reopenFinalExamAfterOutcome = function(){
  const lessonId = finalExamState?.lessonId || activeLessonId;
  const item = (HOTSPOTS || []).find(h => h.id === lessonId) || (STORY?.hotspots || []).find(h => h.id === lessonId) || {id:lessonId, title:lessonForId(lessonId)?.title || 'Final Exam', blurb:'', npcKey:''};
  const modalEl = $('modal');
  if(modalEl) modalEl.classList.remove('finalExamOutcomeScreen');
  openTrainingLesson(item, false);
  setTimeout(()=>window.startFinalExamAttempt(), 120);
};

function lessonPagesHtml(item, lesson, npc, concept){
  if(lesson.finalExam) return finalExamLessonHtml(item, lesson, npc, concept);
  return `
    ${lessonNavHtml()}
    <div id="lessonPage_overview" class="lessonPage">
      ${lessonIntroHtml(lesson, item, npc, concept)}
    </div>
    <div id="lessonPage_story" class="lessonPage">
      ${lessonStepStoryHtml()}
    </div>
    ${lifeExamplesForLesson(activeLessonId).length ? `<div id="lessonPage_life" class="lessonPage"><div id="lifeExamplePanel">${lifeExampleHtml(activeLessonId)}</div></div>` : ''}
    <div id="lessonPage_check" class="lessonPage">
      <div class="scoreRibbon">First solve the mini mission, then answer the exam questions for <b>10 Academy Points</b> each.</div>
      <div id="lessonMiniGame"></div>
      <div class="lessonCard">
        <div class="lessonLead">Exam questions</div>
        <div class="lessonBodyText">Answer the questions to complete this teacher’s badge.</div>
        <div id="lessonQuestion" style="margin-top:12px"></div>
      </div>
    </div>
  `;
}

function openTrainingLesson(item, first=false){
  activeLessonId = item.id;
  saveProgressEvent('lesson_opened', {lessonId:item.id});
  activeLessonPage = 'overview';
  activeQuestionIndex = 0;
  activeSlideIndex = 0;
  const lesson = lessonForId(item.id);
  if(lesson.finalExam) finalExamState = null;
  const npc = NPCS[item.npcKey] || {};
  const concept = CONCEPTS[lesson.concept] || {};
  const teacherName = displayTeacherNameForLesson(lesson, item, npc);
  const teacherRole = displayTeacherRoleForLesson(lesson, item, npc);
  const teacherTopic = displayTeacherTopicForLesson(lesson, item, npc);
  const body = item.blurb || '';
  const content = `<button class="lessonCloseTop" onclick="window.closeModal()" aria-label="Close lesson">Close ✕</button>${lessonTeacherHeaderHtml(lesson, item, npc)}${lessonPagesHtml(item, lesson, npc, concept)}`;
  modal(teacherName, body, content, '', {img:lesson.portrait || npc.img || item.spriteImg, name:teacherName, role:teacherRole});
  $('modal').classList.add('lessonModal');
  $('modal').classList.add('oceanLessonModal');
  if(lesson.finalExam){
    $('modal').classList.add('finalExamModalScreen');
    const modalAvatarPane = $('modalAvatar');
    if(modalAvatarPane) modalAvatarPane.style.display = 'none';
    const modalGridPane = $('modal')?.querySelector?.('.modalGrid');
    if(modalGridPane) modalGridPane.style.gridTemplateColumns = '1fr';
  }
  progressExpanded = false;
  if(typeof updateProgressCompactState === 'function') updateProgressCompactState();
  setTimeout(()=>{ if(lesson.finalExam) window.showFinalExamIntro(); else window.showLessonPage('overview'); }, 40);
  if(first){
    if(lesson.finalExam) setFeedback(`${teacherName}'s final exam opened. Answer ${lesson.finalExam.totalQuestions || (lesson.questions || []).length} questions; ${lesson.finalExam.passCorrect || 7} correct defeats ${lesson.finalExam.bossName || teacherName}.`);
    else setFeedback(`${teacherName}'s lesson opened: ${teacherTopic}. Use Start Here, Life Example, Step-by-Step Story, then Mini-Games + Quiz.`);
  }
}

const SULTAN_LESSON_ITEM = {
  id:'sultan_finale',
  title:'Sultan Rafiq, Keeper of the Grand Hall',
  blurb:"Inside the Grand Hall, Sultan Rafiq hears Sinbad's report and asks for a final integrated interpretation.",
  detail:'This final audience combines all earlier lessons into a harder capstone challenge.',
  npcKey:'',
  seg:10,
  spriteImg:'assets/portraits/teachers/sultan_modal.png'
};

function openSultanGateIntro(){
  modal(
    'The Grand Hall Doors Open',
    `The palace guards bow and the carved doors swing inward. Press the button below to enter the audience chamber. <br><br><span class="hintTag">No gate now. Meet Sultan Rafiq directly.</span>`,
    `<div class="lessonHeroArt"><img src="assets/story1/sultan_audience.png" alt="Inside the Grand Hall" style="width:100%;border-radius:18px;border:1px solid rgba(15,23,42,.12);display:block"></div><div class="lessonBodyText" style="margin-top:12px">Inside, Sultan Rafiq sits in thought upon the throne while Sinbad enters the chamber with the evidence gathered across the route.</div>`,
    `<button class="btn primary" data-action="meet-sultan" onclick="window.meetSultan()">Meet the Sultan</button><button class="btn silver" onclick="window.closeModal()">Not yet</button>`,
    {img:'assets/portraits/teachers/sultan_modal.png'}
  );
}

window.meetSultan = function(){
  const first = !storyState.discovered.has('sultan_finale');
  storyState.discovered.add('sultan_finale');
  renderProgress();
  updateObjectiveCard();
  updateHud();
  setModalOverlayState(false);
  const item = SULTAN_LESSON_ITEM || {
    id:'sultan_finale',
    title:'Sultan Rafiq, Keeper of the Grand Hall',
    blurb:"Inside the Grand Hall, Sultan Rafiq hears Sinbad's report and asks for a final integrated interpretation.",
    detail:'This final audience combines all earlier lessons into a harder capstone challenge.',
    npcKey:'',
    spriteImg:'assets/portraits/teachers/sultan_modal.png'
  };
  openTeacherCinematic(item, first);
};

window.showLessonPage = function(page){
  if(page === 'visual') page = 'story';
  activeLessonPage = page;
  ['overview','story','life','check'].forEach(name=>{
    const el = $('lessonPage_' + name);
    if(el) el.style.display = name === page ? 'block' : 'none';
  });
  document.querySelectorAll('.lessonTab').forEach(btn=>{
    btn.classList.toggle('active', btn.dataset.page === page);
  });
  if(page === 'story'){
    setTimeout(()=>renderScaffoldSlide(), 20);
  }
  if(page === 'life'){
    setTimeout(()=>renderLifeExamplePage(), 20);
  }
  if(page === 'check'){
    setTimeout(()=>{ renderMiniGame(); renderLessonQuestion(); }, 20);
  }
};

function miniCheckAnswerForScaffold(lesson, slide, idx){
  if(slide && !Array.isArray(slide) && slide.answer) return String(slide.answer);
  const concept = (lesson && lesson.concept) || '';
  const title = String((slide && slide.title) || '').toLowerCase();
  const body = String((slide && slide.body) || (lesson && lesson.short) || '');
  const takeaway = String((slide && slide.takeaway) || '');
  const question = String((slide && slide.check) || '').toLowerCase();
  if(question.includes('before choosing a picture') || question.includes('before picking a picture')) return 'Ask, “What question am I trying to answer with this data?” For example, ask whether you want to compare groups, find a pattern, or spot something unusual before choosing a picture.';
  if(question.includes('center measure describe')) return 'A center measure describes the usual middle area of a set of values. For example, it can summarize a patient’s usual heart rate with one helpful number.';
  if(question.includes('balanced') && question.includes('mean') && question.includes('median')) return 'When data is balanced, the mean and median should be close together because no extreme value is pulling the average far away from the middle.';
  if(question.includes('z-score')) return 'A z-score tells how far a value is from the mean using standard deviation as the ruler. A z-score of +2 means the value is two standard deviations above the mean.';
  if(question.includes('40, 55, and 70') || question.includes('after min-max normalization')) return 'Using min = 40 and range = 30, 40 becomes 0.00, 55 becomes 0.50, and 70 becomes 1.00. This shows each value’s position on the 0-to-1 scale.';
  if(question.includes('raw values') || question.includes('normalized values') || question.includes('relationship scores')) return 'The numbers inside a correlation matrix are relationship scores from -1 to +1. They are not raw Age, HR, or Chol values, and they are not min-max normalized values.';
  if(question.includes('causation') || question.includes('correlation')) return 'Correlation asks whether two measurements move together, but it does not prove that one causes the other. You need context, a mechanism, or an experiment to support causation.';
  if(title.includes('question')) return 'First ask what you want to learn from the data. The question should guide which statistic or visualization you choose.';
  if(title.includes('spot') || title.includes('stands out')) return 'Spot means notice the value, dot, group, or pattern that looks different from the rest. Then check labels and context before deciding what it means.';
  if(title.includes('collect')) return 'Collect the values first so every calculation and comparison starts from the right data.';
  if(title.includes('sort')) return 'Sort values from low to high when you need to find the median or inspect a pattern.';
  if(title.includes('mean')) return 'The mean is the average or balance point: add the values and divide by how many values there are.';
  if(title.includes('median')) return 'The median is the middle value after sorting. It often stays steadier when outliers appear.';
  if(title.includes('mode')) return 'The mode is the value that appears most often.';
  if(title.includes('outlier')) return 'An outlier is far from the main group and can pull the mean away from the usual values.';
  if(title.includes('spread') || title.includes('standard')) return 'Spread describes how far values are from the center. A wider group is less consistent.';
  if(title.includes('normal')) return 'Normalization puts different measurements onto a fair shared scale before comparison.';
  if(title.includes('heatmap')) return 'A heatmap uses color to make high, low, or related values easier to see.';
  if(title.includes('umap')) return 'UMAP places similar dots near each other, but cluster names need supporting evidence.';
  if(title.includes('pca')) return 'PCA helps reveal sample structure, outliers, and possible batch effects before interpretation.';
  if(title.includes('volcano')) return 'A volcano plot combines size of change with statistical support to highlight candidates.';
  if(concept === 'central_tendency') return 'Mean, median, and mode are three useful ways to describe the center of a dataset.';
  if(concept === 'outliers') return 'Outliers can pull the mean, so compare the mean with the median to understand the usual value.';
  if(concept === 'standard_deviation') return 'Standard deviation describes the usual distance of values from the mean.';
  if(concept === 'normalization') return 'Normalization makes different measurements comparable by placing them on a common scale.';
  if(concept === 'correlation_heatmap') return 'Correlation asks whether two measurements move together; stronger color means a stronger relationship, not proof of causation.';
  if(concept === 'gene_heatmap') return 'Rows, columns, and colors work together to show expression patterns across samples.';
  if(concept === 'umap') return 'Nearby UMAP dots are similar, but labels should come from evidence such as markers or metadata.';
  if(concept === 'pca') return 'PCA helps check sample structure and batch effects before trusting biological interpretation.';
  if(concept === 'volcano') return 'A volcano plot highlights changes that are both large and statistically supported.';
  if(takeaway) return takeaway;
  if(body) return body;
  return 'Use the step idea and give one short reason in your own words.';
}
function miniCheckHtmlForScaffold(lesson, slide, idx){
  const question = (slide && slide.check) || 'In one sentence, how would you explain this step to someone new to the topic?';
  const answer = miniCheckAnswerForScaffold(lesson, slide, idx);
  const id = `miniCheckAnswer_${String((lesson && lesson.id) || activeLessonId || 'lesson').replace(/[^a-zA-Z0-9_]/g,'_')}_${idx}`;
  return `
    <div class="slideMiniQuiz miniCheckWithAnswer">
      <div class="miniCheckPrompt"><b>Mini-check:</b> <span class="miniCheckQuestion">${question}</span></div>
      <button class="miniAnswerBtn miniAnswerBtnSmall" type="button" onclick="window.toggleMiniCheckAnswer('${id}')" aria-controls="${id}">Show answer</button>
      <div id="${id}" class="miniAnswerBox" hidden><b>Suggested answer:</b> ${answer}</div>
    </div>`;
}

function story23PilotFieldNoteHtml(exampleText, takeawayText){
  const example = (exampleText || '').replace(/^Example:\s*/,'').replace(/^Example:\s*/,'').trim();
  const takeaway = (takeawayText || '').trim();
  return `
    <div class="story23PilotFieldNote">
      <div class="story23PilotFieldRibbon">✦ FIELD NOTE ✦</div>
      <div class="story23PilotFieldBlock story23PilotRanchNote">
        <b>Ranch note</b>
        <span>${example}</span>
      </div>
      <div class="story23PilotFieldDivider" aria-hidden="true"></div>
      <div class="story23PilotFieldBlock story23PilotKeyTakeaway">
        <b>Key takeaway</b>
        <span>${takeaway}</span>
      </div>
    </div>`;
}

function renderScaffoldSlide(){
  const el = $('scaffoldSlide');
  if(!el) return;
  const lesson = lessonForId(activeLessonId);
  const deck = getRichScaffoldDeck(lesson);
  const usesPilotTrail = !!story23PilotTrailConfig(lesson);
  el.classList.toggle('story23PilotTrailRoot', usesPilotTrail);
  const steps = deck || lesson.scaffold || [];
  const total = steps.length || 1;
  activeSlideIndex = clamp(activeSlideIndex, 0, total-1);
  // V2.48: center the Rafiq toolkit visual on all four guided steps, including the new Spot step.
  el.classList.toggle('rafiqToolkitCenterSlide', activeLessonId === 'rafiq_start');
  el.classList.toggle('rafiqToolkitStep1Slide', activeLessonId === 'rafiq_start' && activeSlideIndex === 0);
  el.classList.toggle('rafiqToolkitStep2Slide', activeLessonId === 'rafiq_start' && activeSlideIndex === 1);
  el.classList.toggle('rafiqToolkitStep3Slide', activeLessonId === 'rafiq_start' && activeSlideIndex === 2);
  el.classList.toggle('rafiqToolkitStep4Slide', activeLessonId === 'rafiq_start' && activeSlideIndex === 3);
  const row = steps[activeSlideIndex] || ['Step','Review the key idea.'];
  if(deck){
    const slide = row || {};
    const exampleText = (slide.example || simpleExampleFor(lesson, activeSlideIndex) || '').replace(/^Example:\s*/,'').replace(/^Example:\s*/,'');
    const takeawayText = slide.takeaway || lesson.short || '';
    const supportHtml = usesPilotTrail
      ? story23PilotFieldNoteHtml(exampleText, takeawayText)
      : `<div class="slideInfoGrid">
          <div class="slideExample"><b>Example:</b> ${exampleText}</div>
          <div class="slideTakeaway"><b>Big idea:</b> ${takeawayText}</div>
        </div>`;
    el.innerHTML = window.OMICS_I18N.html(`
      <div class="slideCounter">Step ${activeSlideIndex+1} of ${total}</div>
      <div class="slideTitle">${slide.title || 'Step'}</div>
      <div class="slideBody">${slide.body || lesson.short}</div>
      ${slide.why ? `<div class="slideWhy"><b>Why it helps:</b> ${slide.why}</div>` : ''}
      ${slide.visual ? `<div class="slideGraphic richGraphic">${slide.visual}</div>` : scaffoldGraphicHtml(lesson, activeSlideIndex)}
      ${supportHtml}
      ${miniCheckHtmlForScaffold(lesson, slide, activeSlideIndex)}
    `);
    setTimeout(fixScaffoldNavButtonsDirect,0);
    return;
  }
  const legacySlide = {title: row[0], body: row[1], check: 'In one sentence, how would you explain this step to someone new to the topic?'};
  const legacyExampleText = simpleExampleFor(lesson, activeSlideIndex).replace(/^Example:\s*/,'').replace(/^Example:\s*/,'');
  const legacySupportHtml = usesPilotTrail
    ? story23PilotFieldNoteHtml(legacyExampleText, lesson.short || '')
    : `<div class="slideInfoGrid">
        <div class="slideExample"><b>Example:</b> ${legacyExampleText}</div>
        <div class="slideTakeaway"><b>Big idea:</b> ${lesson.short}</div>
      </div>`;
  el.innerHTML = window.OMICS_I18N.html(`
    <div class="slideCounter">Step ${activeSlideIndex+1} of ${total}</div>
    <div class="slideTitle">${row[0]}</div>
    <div class="slideBody">${row[1]}</div>
    ${scaffoldGraphicHtml(lesson, activeSlideIndex)}
    ${legacySupportHtml}
    ${miniCheckHtmlForScaffold(lesson, legacySlide, activeSlideIndex)}
  `);
  setTimeout(fixScaffoldNavButtonsDirect,0);
}
function fixScaffoldNavButtonsDirect(){
  const lesson = lessonForId(activeLessonId);
  if(!lesson) return;
  const deck = getRichScaffoldDeck(lesson);
  const total = ((deck || lesson.scaffold || []).length || 1);
  const buttons = Array.from(document.querySelectorAll('.scaffoldControls button'));
  const prev = buttons.find(btn => /previous/i.test(window.OMICS_I18N.sourceText(btn) || ''));
  const next = buttons.find(btn => /next|all steps/i.test(window.OMICS_I18N.sourceText(btn) || ''));
  if(prev){
    const disabled = activeSlideIndex <= 0;
    window.OMICS_I18N.setText(prev,'◀ Previous step');
    prev.disabled = disabled;
    prev.classList.toggle('disabled', disabled);
  }
  if(next){
    const disabled = activeSlideIndex >= total - 1;
    window.OMICS_I18N.setText(next,'Next step ▶');
    next.disabled = disabled;
    next.classList.toggle('disabled', disabled);
  }
}
window.nextScaffoldSlide = function(){
  const lesson = lessonForId(activeLessonId);
  const deck = getRichScaffoldDeck(lesson);
  const total = (deck || lesson.scaffold || []).length || 1;
  if(activeSlideIndex < total - 1) activeSlideIndex += 1;
  else activeSlideIndex = total - 1;
  renderScaffoldSlide();
};
window.prevScaffoldSlide = function(){
  const lesson = lessonForId(activeLessonId);
  const deck = getRichScaffoldDeck(lesson);
  const total = (deck || lesson.scaffold || []).length || 1;
  if(activeSlideIndex > 0) activeSlideIndex -= 1;
  else activeSlideIndex = 0;
  activeSlideIndex = clamp(activeSlideIndex, 0, total - 1);
  renderScaffoldSlide();
};

window.playLessonViz = function(){
  // Explore visuals have been removed from teaching-point modals.
  window.showLessonPage('story');
};

function choiceOrderSeed(text){
  let h = 2166136261;
  const input = String(text || '');
  for(let i=0; i<input.length; i++){
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function buildChoiceOrder(q, questionIndex = activeQuestionIndex, salt = ''){
  const n = (q?.choices || []).length;
  const order = Array.from({length:n}, (_,i)=>i);
  if(n <= 1) return order;

  const correctIndex = Number(quizAnswerIndex(q));
  const seedText = [
    activeLessonId || '',
    Number(questionIndex || 0),
    salt || '',
    q.prompt || '',
    (q.choices || []).join('||'),
    correctIndex
  ].join('|');
  let seed = choiceOrderSeed(seedText) || 1;

  for(let i=n-1; i>0; i--){
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }

  // Balance the displayed correct-answer slot so final exams do not drift into
  // the same visual position across many questions. The source content still
  // owns the answer key; this only changes button order. The random salt rotates
  // the cycle per attempt without letting one button position dominate.
  const slotOffset = choiceOrderSeed([activeLessonId || '', salt || '', 'slotOffset'].join('|')) % n;
  const targetSlot = (Number(questionIndex || 0) + slotOffset) % n;
  const currentSlot = order.indexOf(correctIndex);
  if(currentSlot >= 0 && currentSlot !== targetSlot){
    [order[currentSlot], order[targetSlot]] = [order[targetSlot], order[currentSlot]];
  }
  return order;
}


let activeMiniGameState = null;

// Story 1 mini-game overrides live here so the legacy story4minigames.js file does not need to be edited.
const STORY1_MINIGAME_OVERRIDES = window.OMICS_MINIGAMES || {};


const MULTIOMICS_MINIGAME_OVERRIDES = window.OMICS_MINIGAMES || {};

function miniGameForLesson(id){
  return STORY1_MINIGAME_OVERRIDES[id] || MULTIOMICS_MINIGAME_OVERRIDES[id] || (window.STORY4_MINIGAMES || {})[id] || null;
}

function shuffledMiniIndices(cards){
  const order = Array.from({length:(cards || []).length}, (_,i)=>i);
  for(let i=order.length-1; i>0; i--){
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}
function orderedMiniCards(cfg){
  const order = activeMiniGameState?.cardOrder || shuffledMiniIndices(cfg.cards || []);
  return order.map(i => (cfg.cards || [])[i]).filter(Boolean);
}

function miniGameFailedAttempt(){
  const feedback = String(activeMiniGameState?.feedback || '');
  return !!feedback && !feedback.startsWith('Correct');
}

function miniSequenceAcceptedForSlot(cfg, slotIndex){
  const expected = cfg.order || [];
  if(!Array.isArray(cfg.orderGroups) || !cfg.orderGroups.length) return [expected[slotIndex]];
  let cursor = 0;
  for(const group of cfg.orderGroups){
    const accepted = Array.isArray(group) ? group : [group];
    if(slotIndex >= cursor && slotIndex < cursor + accepted.length) return accepted;
    cursor += accepted.length;
  }
  return [expected[slotIndex]];
}

function miniSequenceSlotState(cfg, picks, slotIndex){
  const picked = (picks || [])[slotIndex];
  if(!picked) return 'empty';
  const accepted = miniSequenceAcceptedForSlot(cfg, slotIndex).filter(Boolean);
  return accepted.includes(picked) ? 'correct' : 'wrong';
}

function miniClassForState(state){
  if(state === 'wrong' || state === 'missed') return ' wrong';
  if(state === 'correct') return ' correct';
  return '';
}

function miniGameCompleted(id){
  return storyState.discovered.has(`minigame:${id}`);
}

function renderMiniGame(){
  const host = $('lessonMiniGame');
  if(!host) return;
  const cfg = miniGameForLesson(activeLessonId);
  if(!cfg){ host.innerHTML=window.OMICS_I18N.html(''); return; }
  const done = miniGameCompleted(activeLessonId);
  activeMiniGameState = activeMiniGameState && activeMiniGameState.id === activeLessonId ? activeMiniGameState : {id:activeLessonId, picks:[], bins:{}, feedback:'', cardOrder:shuffledMiniIndices(cfg.cards || [])};
  if(cfg.type === 'sequence') renderSequenceMiniGame(host, cfg, done);
  else if(cfg.type === 'matchBins') renderBinMiniGame(host, cfg, done);
  else renderSelectSafeMiniGame(host, cfg, done);
}

function miniGameHeader(cfg, done){
  return `
    <div class="miniGameHeader">
      <div><div class="miniGameEyebrow">Interactive training mission</div><h3>${cfg.title}</h3><p>${cfg.prompt}</p></div>
      <div class="miniGameStatus ${done?'done':''}">${done ? '✓ Solved' : 'Try it'}</div>
    </div>
    <div class="miniGameTip">💡 ${cfg.teacherTip || ''}</div>`;
}

function renderSequenceMiniGame(host, cfg, done){
  const picked = activeMiniGameState.picks || [];
  const remaining = orderedMiniCards(cfg).filter(card => !picked.includes(card.label));
  const showMarks = miniGameFailedAttempt();
  const slots = cfg.order.map((label, i)=>{
    const stateClass = showMarks ? miniClassForState(miniSequenceSlotState(cfg, picked, i)) : '';
    return `<button class="miniSlot ${picked[i]?'filled':''}${stateClass}" onclick="window.removeMiniSequencePick(${i})"><span>${i+1}</span>${picked[i] || 'Drop step'}</button>`;
  }).join('');
  const cards = remaining.map(card=>`<button class="miniToken" onclick="window.pickMiniSequence('${card.label.replace(/'/g,"\\'")}')"><b>${card.icon} ${card.label}</b><small>${card.note}</small></button>`).join('');
  host.innerHTML = window.OMICS_I18N.html(`<section class="miniGameBox">${miniGameHeader(cfg, done)}<div class="miniSequenceBoard"><div class="miniSlots">${slots}</div><div class="miniTokenBank">${cards || '<div class="miniEmpty">All steps placed. Check your route.</div>'}</div></div><div class="miniGameActions"><button class="btn silver" onclick="window.resetMiniGame()">Reset</button><button class="btn green" onclick="window.checkMiniGame()">Check mission</button></div>${miniFeedbackHtml(cfg, done)}</section>`);
}

function renderSelectSafeMiniGame(host, cfg, done){
  const picks = new Set(activeMiniGameState.picks || []);
  const showMarks = miniGameFailedAttempt();
  const cards = orderedMiniCards(cfg).map(card=>{
    const i = (cfg.cards || []).indexOf(card);
    let stateClass = '';
    if(showMarks && picks.has(i) && !card.good) stateClass = ' wrong';
    else if(showMarks && picks.has(i) && card.good) stateClass = ' correct';
    else if(showMarks && !picks.has(i) && card.good) stateClass = ' missed';
    return `<button class="miniChoice ${picks.has(i)?'picked':''}${stateClass}" onclick="window.toggleMiniChoice(${i})"><b>${card.icon} ${card.label}</b><small>${picks.has(i) ? card.note : (stateClass === ' missed' ? 'Needed for this answer' : 'Tap to select')}</small></button>`;
  }).join('');
  host.innerHTML = window.OMICS_I18N.html(`<section class="miniGameBox">${miniGameHeader(cfg, done)}<div class="miniChoiceGrid">${cards}</div><div class="miniGameActions"><button class="btn silver" onclick="window.resetMiniGame()">Reset</button><button class="btn green" onclick="window.checkMiniGame()">Check mission</button></div>${miniFeedbackHtml(cfg, done)}</section>`);
}

function renderBinMiniGame(host, cfg, done){
  const bins = activeMiniGameState.bins || {};
  const showMarks = miniGameFailedAttempt();
  const cards = orderedMiniCards(cfg).map((card,i)=>{
    const current = bins[card.label] || '';
    const stateClass = showMarks && (!current || current !== card.bin) ? ' wrong' : (showMarks && current === card.bin ? ' correct' : '');
    const buttons = cfg.bins.map(bin=>{
      const isActive = current === bin;
      const wrong = showMarks && isActive && current !== card.bin;
      const correct = showMarks && isActive && current === card.bin;
      return `<button class="${isActive?'active':''}${wrong?' wrong':''}${correct?' correct':''}" onclick="window.assignMiniBin('${card.label.replace(/'/g,"\\'")}','${bin}')">${bin}</button>`;
    }).join('');
    return `<div class="miniBinCard${stateClass}"><b>${card.icon} ${card.label}</b><div class="miniBinButtons">${buttons}</div></div>`;
  }).join('');
  host.innerHTML = window.OMICS_I18N.html(`<section class="miniGameBox">${miniGameHeader(cfg, done)}<div class="miniBinGrid">${cards}</div><div class="miniGameActions"><button class="btn silver" onclick="window.resetMiniGame()">Reset</button><button class="btn green" onclick="window.checkMiniGame()">Check mission</button></div>${miniFeedbackHtml(cfg, done)}</section>`);
}

function miniFeedbackHtml(cfg, done){
  if(done) return `<div class="miniFeedback good">${cfg.win || 'Mission solved.'}<br><button class="btn primary" onclick="window.showLessonQuestion()">Continue to exam questions</button></div>`;
  if(activeMiniGameState.feedback) return `<div class="miniFeedback ${activeMiniGameState.feedback.startsWith('Correct')?'good':'bad'}">${activeMiniGameState.feedback}</div>`;
  return '';
}

function sequenceMiniGameIsCorrect(cfg, picks){
  const expected = cfg.order || [];
  if(!Array.isArray(picks) || picks.length !== expected.length) return false;

  // Default behavior: exact order.
  if(!Array.isArray(cfg.orderGroups) || !cfg.orderGroups.length){
    return JSON.stringify(picks) === JSON.stringify(expected);
  }

  let cursor = 0;
  for(const group of cfg.orderGroups){
    const accepted = Array.isArray(group) ? group : [group];
    const slice = picks.slice(cursor, cursor + accepted.length);
    if(slice.length !== accepted.length) return false;

    // Single-item groups are still strict; multi-item groups are unordered.
    if(accepted.length === 1){
      if(slice[0] !== accepted[0]) return false;
    } else {
      const a = [...slice].sort().join('|');
      const b = [...accepted].sort().join('|');
      if(a !== b) return false;
    }
    cursor += accepted.length;
  }
  return cursor === picks.length;
}

window.pickMiniSequence = function(label){
  const cfg = miniGameForLesson(activeLessonId);
  if(!cfg) return;
  activeMiniGameState.picks = activeMiniGameState.picks || [];
  if(activeMiniGameState.picks.length < cfg.order.length && !activeMiniGameState.picks.includes(label)) activeMiniGameState.picks.push(label);
  activeMiniGameState.feedback='';
  renderMiniGame();
};
window.removeMiniSequencePick = function(i){
  if(!activeMiniGameState?.picks) return;
  activeMiniGameState.picks.splice(i,1);
  activeMiniGameState.feedback='';
  renderMiniGame();
};
window.toggleMiniChoice = function(i){
  activeMiniGameState.picks = activeMiniGameState.picks || [];
  const ix = activeMiniGameState.picks.indexOf(i);
  if(ix>=0) activeMiniGameState.picks.splice(ix,1); else activeMiniGameState.picks.push(i);
  activeMiniGameState.feedback='';
  renderMiniGame();
};
window.assignMiniBin = function(label, bin){
  activeMiniGameState.bins = activeMiniGameState.bins || {};
  activeMiniGameState.bins[label] = bin;
  activeMiniGameState.feedback='';
  renderMiniGame();
};
window.resetMiniGame = function(){
  const cfg = miniGameForLesson(activeLessonId);
  activeMiniGameState = {id:activeLessonId, picks:[], bins:{}, feedback:'', cardOrder:shuffledMiniIndices((cfg && cfg.cards) || [])};
  storyState.discovered.delete(`minigame:${activeLessonId}`);
  renderMiniGame();
};
window.checkMiniGame = function(){
  const cfg = miniGameForLesson(activeLessonId);
  if(!cfg) return;
  let ok = false;
  if(cfg.type === 'sequence'){
    ok = sequenceMiniGameIsCorrect(cfg, activeMiniGameState.picks || []);
  } else if(cfg.type === 'matchBins'){
    ok = cfg.cards.every(card => (activeMiniGameState.bins || {})[card.label] === card.bin);
  } else {
    const good = cfg.cards.map((c,i)=>c.good?i:null).filter(i=>i!==null).sort().join(',');
    const picks = [...(activeMiniGameState.picks || [])].sort((a,b)=>a-b).join(',');
    ok = good === picks;
  }
  saveProgressEvent('mini_check_attempt', {
    lessonId: activeLessonId,
    miniGameType: cfg.type,
    correct: ok,
    picks: activeMiniGameState.picks || [],
    bins: activeMiniGameState.bins || {}
  });
  if(ok){
    storyState.discovered.add(`minigame:${activeLessonId}`);
    activeMiniGameState.feedback = 'Correct. Mini mission solved.';
    setFeedback('Interactive mission solved. Continue to the exam questions.');
  } else {
    activeMiniGameState.feedback = 'Not quite. Try again using the clue from the mentor.';
    setFeedback('Mini mission needs another attempt.');
  }
  renderMiniGame();
};

function renderLessonQuestion(){
  renderMiniGame();
  const box = $('lessonQuestion');
  if(!box) return;
  const lesson = lessonForId(activeLessonId);
  const q = lesson.questions[activeQuestionIndex] || lesson.questions[0];
  activeChoiceOrder = buildChoiceOrder(q, activeQuestionIndex, 'lesson');
  const options = activeChoiceOrder.map((choiceIndex, displayIndex)=>
    `<button class="choice" onclick="window.answerLessonQuestion(${displayIndex})">${q.choices[choiceIndex]}</button>`
  ).join('');
  box.innerHTML = window.OMICS_I18N.html(`<div class="scoreRibbon">Question ${activeQuestionIndex+1} of ${lesson.questions.length}</div><b>${q.prompt}</b><br>${options}`);
}

window.showLessonQuestion = function(){
  activeLessonPage = 'check';
  ['overview','story','life','check'].forEach(name=>{
    const el = $('lessonPage_' + name);
    if(el) el.style.display = name === 'check' ? 'block' : 'none';
  });
  document.querySelectorAll('.lessonTab').forEach(btn=>{
    btn.classList.toggle('active', btn.dataset.page === 'check');
  });
  renderLessonQuestion();
};

window.answerLessonQuestion = function(i){
  const lesson = lessonForId(activeLessonId);
  const q = lesson.questions[activeQuestionIndex] || lesson.questions[0];
  const pickedIndex = activeChoiceOrder[i] ?? i;
  const ok = pickedIndex === quizAnswerIndex(q);
  saveProgressEvent(ok ? 'quiz_answer_correct' : 'quiz_answer_wrong', {
    lessonId: activeLessonId,
    questionIndex: activeQuestionIndex,
    prompt: q.prompt,
    pickedIndex,
    pickedAnswer: q.choices[pickedIndex],
    correctIndex: quizAnswerIndex(q),
    correctAnswer: q.choices[quizAnswerIndex(q)],
    hint: q.hint || CONCEPTS[lesson.concept]?.hint || null
  });
  const answerKey = `${activeLessonId}:${activeQuestionIndex}`;
  if(ok){
    const earnedNow = awardAcademyPoints(answerKey, 10);
    const earnedText = earnedNow ? '+10 Academy Points' : 'Already counted';
    saveProgressEvent('quiz_score_updated', {lessonId:activeLessonId, questionIndex:activeQuestionIndex, earnedNow, score:academyScore()});
    const isLast = activeQuestionIndex >= lesson.questions.length - 1;
    if(isLast){
      storyState.lessonPassed.add(activeLessonId);
      hydrateAnsweredQuestionsFromCompletedLessons();
      normalizeAcademyScore();
      markStory(activeLessonId);
      const isFinalLesson = activeLessonId === (STORY.finalLessonId || 'sultan_finale');
      if(isFinalLesson){
        storyState.completed = true;
        storyCompletionJustTriggered = true;
      }
      $('lessonQuestion').innerHTML = window.OMICS_I18N.html(`<div class="choice good">Badge earned: ${lesson.title}<br><br>${earnedText} · Rank: ${academyGrade()}</div>${lessonCompletionCaseHtml(lesson, isFinalLesson)}<div class="lessonInlineActions" style="margin-top:10px">${isFinalLesson ? `<button class="btn green" onclick="window.closeModal()">${STORY.completionLabel || 'Finish training'}</button>` : `<button class="btn primary" onclick="window.closeModal()">Continue route</button>`}</div>`);
      setFeedback(`Lesson complete: ${lesson.title} (${lessonCount()}/${lessonTotal()}, ${academyScore()} pts).`);
      saveProgressEvent(isFinalLesson ? 'story_completed' : 'lesson_completed', {lessonId:activeLessonId, lessonTitle:lesson.title});
      if(!isFinalLesson){
        maybeFinalizeVerifiedStoryCompletion('lesson_completed_after_data_case', {lessonId: activeLessonId, lessonTitle: lesson.title});
      }
    } else {
      activeQuestionIndex++;
      $('lessonQuestion').innerHTML = window.OMICS_I18N.html(`<div class="choice good">Correct! ${earnedText}.</div>`);
      setTimeout(()=>window.showLessonQuestion(), 450);
      setFeedback(`Correct: ${academyScore()} Academy Points.`);
    }
    updateHud();
    updateObjectiveCard();
    renderProgress();
  } else {
    const retryOptions = activeChoiceOrder.map((choiceIndex, displayIndex)=>{
      const wrongClass = displayIndex === i ? ' bad quizWrongChoice' : '';
      const marker = displayIndex === i ? '<span class="quizWrongMarker" aria-hidden="true">✕</span> ' : '';
      return `<button class="choice${wrongClass}" onclick="window.answerLessonQuestion(${displayIndex})">${marker}${q.choices[choiceIndex]}</button>`;
    }).join('');
    $('lessonQuestion').innerHTML = window.OMICS_I18N.html(`<div class="choice bad">Not quite. Hint: ${q.hint || CONCEPTS[lesson.concept]?.hint || 'Review the overview, life example, and mini mission again.'}</div><br>${retryOptions}`);
    setFeedback('Try again: the overview and mini mission have the clue.');
  }
};

function drawLessonViz(kind,t){
  const cv = $('lessonViz');
  if(!cv) return;
  const c = cv.getContext('2d');
  c.clearRect(0,0,640,320);
  c.fillStyle = '#f8fafc';
  c.fillRect(0,0,640,320);
  c.font = 'bold 14px sans-serif';
  c.fillStyle = '#0f172a';
  c.strokeStyle = '#cbd5e1';
  c.lineWidth = 2;
  const cRR = (x,y,w,h,r)=>{ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); };
  const cFillRR = (x,y,w,h,r,fill)=>{ cRR(x,y,w,h,r); c.fillStyle=fill; c.fill(); };

  if(kind === 'central_tendency'){
    window.OMICS_I18N.canvasText(c,"fillText",'Central tendency: mean, median, and mode', 170, 28);
    const vals=[0,1,2,3,4,5,5,5,7,8]; const x0=70, y=145, gap=50;
    vals.forEach((v,i)=>{ c.fillStyle=v===5?'#22c55e':'#60a5fa'; c.beginPath(); c.arc(x0+i*gap,y-v*7,10,0,Math.PI*2); c.fill(); c.fillStyle='#0f172a'; window.OMICS_I18N.canvasText(c,"fillText",String(v),x0+i*gap-5,y+26); });
    c.strokeStyle='#f59e0b'; c.lineWidth=4; c.beginPath(); c.moveTo(40,145-4*7); c.lineTo(590,145-4*7); c.stroke();
    c.fillStyle='#92400e'; window.OMICS_I18N.canvasText(c,"fillText",'Mean = 4.0 balance line', 242, 105);
    c.fillStyle='#166534'; window.OMICS_I18N.canvasText(c,"fillText",'Mode = 5 appears most often', 226, 236);
    c.fillStyle='#1e3a8a'; window.OMICS_I18N.canvasText(c,"fillText",'Median = middle of sorted values', 226, 266);
  } else if(kind === 'outliers'){
    window.OMICS_I18N.canvasText(c,"fillText",'Outliers: one strange value can pull the mean', 155, 28);
    const vals=[0,1,2,3,4,5,5,7,8,100]; c.strokeStyle='#94a3b8'; c.beginPath(); c.moveTo(65,178); c.lineTo(575,178); c.stroke();
    vals.forEach((v)=>{ const x=70 + Math.min(v,100)*5; c.fillStyle=v===100?'#ef4444':'#60a5fa'; c.beginPath(); c.arc(x,178, v===100?14:8,0,Math.PI*2); c.fill(); if(v===100){ c.fillStyle='#b91c1c'; window.OMICS_I18N.canvasText(c,"fillText",'outlier 100',x-42,145); }});
    c.fillStyle='#1e3a8a'; window.OMICS_I18N.canvasText(c,"fillText",'Median stays near the middle of the main group', 128, 235);
    c.fillStyle='#b91c1c'; window.OMICS_I18N.canvasText(c,"fillText",'Mean gets pulled toward the extreme value', 278, 265);
  } else if(kind === 'standard_deviation'){
    window.OMICS_I18N.canvasText(c,"fillText",'Standard deviation: how spread out are the values?', 145, 28);
    const groups=[{name:'Tight group', vals:[99,100,101], y:105, color:'#22c55e'}, {name:'Wide group', vals:[0,100,200], y:215, color:'#ef4444'}];
    c.font = 'bold 13px sans-serif';
    groups.forEach(g=>{
      c.fillStyle='#0f172a';
      c.textAlign='left';
      window.OMICS_I18N.canvasText(c,"fillText",g.name,60,g.y-28);
      c.strokeStyle='#94a3b8';
      c.beginPath(); c.moveTo(80,g.y); c.lineTo(560,g.y); c.stroke();
      c.strokeStyle='#f59e0b';
      c.beginPath(); c.moveTo(320,g.y-22); c.lineTo(320,g.y+22); c.stroke();
      c.fillStyle='#92400e';
      c.textAlign='center';
      window.OMICS_I18N.canvasText(c,"fillText",'mean 100', 320, g.y-32);
      if(g.name === 'Tight group'){
        const labelXs = [304, 320, 336];
        g.vals.forEach((v,idx)=>{
          const x=80+(v/200)*480;
          c.fillStyle=g.color; c.beginPath(); c.arc(x,g.y,12,0,Math.PI*2); c.fill();
          c.fillStyle='#0f172a'; window.OMICS_I18N.canvasText(c,"fillText",String(v), labelXs[idx], g.y+32 + (idx===1?10:0));
        });
      } else {
        g.vals.forEach(v=>{
          const x=80+(v/200)*480;
          c.fillStyle=g.color; c.beginPath(); c.arc(x,g.y,12,0,Math.PI*2); c.fill();
          c.fillStyle='#0f172a'; window.OMICS_I18N.canvasText(c,"fillText",String(v), x, g.y+30);
        });
      }
    });
    c.textAlign='left';
    c.fillStyle='#92400e'; window.OMICS_I18N.canvasText(c,"fillText",'Both groups center near 100, but spread is very different.', 146, 300);
  } else if(kind === 'normalization'){
    window.OMICS_I18N.canvasText(c,"fillText",'Normalization: put different rulers on one fair scale', 130, 28);
    const rows=[['Age',41,29,74,'#60a5fa'],['Cholesterol',220,120,300,'#ef4444'],['Max heart rate',150,95,190,'#22c55e']];
    rows.forEach(([name,val,min,max,color],i)=>{ const y=80+i*70; c.fillStyle='#0f172a'; window.OMICS_I18N.canvasText(c,"fillText",`${name}: raw ${val}`,70,y); c.strokeStyle='#cbd5e1'; c.lineWidth=12; c.beginPath(); c.moveTo(250,y-5); c.lineTo(560,y-5); c.stroke(); const pct=(val-min)/(max-min); c.strokeStyle=color; c.beginPath(); c.moveTo(250,y-5); c.lineTo(250+pct*310,y-5); c.stroke(); c.fillStyle=color; window.OMICS_I18N.canvasText(c,"fillText",`normalized ${pct.toFixed(2)}`,390,y+20); });
    c.fillStyle='#1e3a8a'; window.OMICS_I18N.canvasText(c,"fillText",'Min becomes 0, max becomes 1: one fair ruler for comparison.', 102, 300);
  } else if(kind === 'correlation_heatmap'){
    window.OMICS_I18N.canvasText(c,"fillText",'Correlation heatmap: which variables move together?', 150, 28);
    const labels=['Age','Chol','Max HR','Risk']; const vals=[[1,.35,-.2,.4],[.35,1,-.25,.55],[-.2,-.25,1,-.35],[.4,.55,-.35,1]]; const x0=165,y0=70,cell=70;
    labels.forEach((l,i)=>{ c.fillStyle='#0f172a'; c.font='bold 12px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",l,x0+i*cell+8,y0-14); window.OMICS_I18N.canvasText(c,"fillText",l,x0-60,y0+i*cell+42); });
    for(let r=0;r<4;r++) for(let col=0;col<4;col++){ const v=Math.abs(vals[r][col]); const b=235-Math.round(v*160); c.fillStyle=`rgb(${b},${b+15},255)`; c.fillRect(x0+col*cell,y0+r*cell,cell-6,cell-6); c.fillStyle=v>.6?'#fff':'#0f172a'; window.OMICS_I18N.canvasText(c,"fillText",vals[r][col].toFixed(2),x0+col*cell+18,y0+r*cell+38); }
    c.fillStyle='#1e3a8a'; window.OMICS_I18N.canvasText(c,"fillText",'Darker cells show stronger relationships. Correlation is not causation.', 118, 295);
  } else if(kind === 'gene_heatmap'){
    window.OMICS_I18N.canvasText(c,"fillText",'Gene-expression heatmap: genes × samples × color', 148, 28);
    const rows=8, cols=10, x0=145, y0=66, cell=36;
    for(let r=0;r<rows;r++) for(let col=0;col<cols;col++){ const up=(r<3&&col>5)||(r>5&&col<4); const down=(r>=3&&r<6&&col>5); c.fillStyle=up?'#22c55e':down?'#ef4444':'#facc15'; c.fillRect(x0+col*cell,y0+r*24,cell-4,20); }
    c.fillStyle='#334155'; c.font='bold 12px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",'genes',82,150); window.OMICS_I18N.canvasText(c,"fillText",'samples / conditions',260,285); c.fillStyle='#166534'; window.OMICS_I18N.canvasText(c,"fillText",'green = higher',500,105); c.fillStyle='#b91c1c'; window.OMICS_I18N.canvasText(c,"fillText",'red = lower',500,135); c.fillStyle='#92400e'; window.OMICS_I18N.canvasText(c,"fillText",'yellow = unchanged',500,165);
  } else if(kind === 'heatmap'){

    window.OMICS_I18N.canvasText(c,"fillText",'Heatmap: color blocks reveal groups', 180, 28);
    const rows=10, cols=18, x0=94, y0=54, cell=24;
    const sweep = Math.floor((t/10) % cols);
    for(let r=0;r<rows;r++){
      for(let col=0;col<cols;col++){
        const blockA = r<5 && col>9;
        const blockB = r>6 && col<7;
        const pulse = (Math.sin((t+col*5+r*8)/18)+1)/2;
        c.fillStyle = blockA ? `rgb(${215+Math.round(pulse*35)},35,130)` : blockB ? `rgb(245,${135+Math.round(pulse*70)},11)` : '#2563eb';
        c.fillRect(x0+col*cell, y0+r*20, 20, 16);
        if(col === sweep){
          c.strokeStyle = 'rgba(15,23,42,.55)';
          c.strokeRect(x0+col*cell-1, y0+r*20-1, 22, 18);
        }
      }
    }
    c.strokeStyle='#0f172a';
    c.lineWidth=3;
    c.strokeRect(x0+10*cell-4, y0-4, 8*cell+4, 5*20+4);
    c.fillStyle='#334155';
    c.font='bold 14px sans-serif';
    window.OMICS_I18N.canvasText(c,"fillText",'Rows = genes/features', 84, 284);
    window.OMICS_I18N.canvasText(c,"fillText",'Columns = samples/cells', 352, 284);
    c.fillStyle='#1e3a8a';
    window.OMICS_I18N.canvasText(c,"fillText",'Animated sweep: read each column, then look for blocks', 144, 306);
  } else if(kind === 'toolkit'){
    window.OMICS_I18N.canvasText(c,"fillText",'Start with the question, then choose the picture', 138, 28);
    const cards = [
      [40,62,132,88,'Compare','Which is higher?','#60a5fa'],
      [185,62,132,88,'Group','Belongs together?','#22c55e'],
      [330,62,132,88,'Spot','What stands out?','#f59e0b'],
      [475,62,132,88,'Evidence','What supports it?','#a78bfa']
    ];
    cards.forEach(([x,y,w,h,label,sub,color], idx)=>{
      cFillRR(x,y,w,h,16,'#ffffff');
      c.strokeStyle='rgba(37,99,235,.22)';
      c.strokeRect(x,y,w,h);
      c.fillStyle=color;
      c.beginPath(); c.arc(x+w-26, y+26, 12 + Math.sin((t+idx*9)/18)*2, 0, Math.PI*2); c.fill();
      c.fillStyle='#0f172a'; c.font='bold 14px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",label, x+18, y+30);
      c.fillStyle='#475569'; window.OMICS_I18N.canvasText(c,"fillText",sub, x+18, y+56);
    });
    c.strokeStyle='rgba(15,23,42,.30)';
    c.setLineDash([6,6]);
    for(let i=0;i<3;i++){ c.beginPath(); c.moveTo(cards[i][0]+132,106); c.lineTo(cards[i+1][0],106); c.stroke(); }
    c.setLineDash([]);
    cFillRR(136,210,368,54,14,'#eff6ff');
    c.fillStyle='#1e3a8a';
    window.OMICS_I18N.canvasText(c,"fillText",'Question first → picture choice → evidence check', 158, 242);
  } else if(['ai_ethics','ai_intro','ai_supervised','ai_unsupervised','ai_neural_networks','ai_deep_learning','ai_llms'].includes(kind)){
    const titleMap = {
      ai_ethics:'Responsible AI: help people safely',
      ai_intro:'AI/ML loop: question, data, model, test',
      ai_supervised:'Supervised learning: examples with answers',
      ai_unsupervised:'Unsupervised learning: find hidden groups',
      ai_neural_networks:'Neural networks: inputs, layers, prediction',
      ai_deep_learning:'Deep learning: layers learn image patterns',
      ai_llms:'LLMs: prompt, draft, verify'
    };
    const active = Math.floor((t/46) % 4);
    const wrap = (txt, maxW, font='bold 13px sans-serif')=>{
      c.save(); c.font = font;
      const words = String(txt).split(/\s+/).filter(Boolean);
      const lines = [];
      let line = words.shift() || '';
      words.forEach(word=>{
        const trial = line ? `${line} ${word}` : word;
        if(window.OMICS_I18N.canvasText(c,"measureText",trial).width <= maxW) line = trial;
        else { lines.push(line); line = word; }
      });
      if(line) lines.push(line);
      c.restore();
      return lines;
    };
    const labelBox = (x,y,w,h,title,sub,color='#2563eb',isActive=false)=>{
      cFillRR(x,y,w,h,14,'#ffffff');
      c.strokeStyle = isActive ? color : 'rgba(148,163,184,.55)';
      c.lineWidth = isActive ? 4 : 2;
      c.stroke();
      c.fillStyle = color;
      c.beginPath(); c.arc(x+18,y+18,8,0,Math.PI*2); c.fill();
      c.fillStyle = '#0f172a'; c.font = 'bold 13px sans-serif';
      wrap(title, w-26, 'bold 13px sans-serif').slice(0,2).forEach((ln,i)=>window.OMICS_I18N.canvasText(c,"fillText",ln,x+14,y+42+i*15));
      if(sub){
        c.fillStyle = '#475569'; c.font = '12px sans-serif';
        wrap(sub, w-26, '12px sans-serif').slice(0,2).forEach((ln,i)=>window.OMICS_I18N.canvasText(c,"fillText",ln,x+14,y+h-30+i*13));
      }
    };
    const arrow = (x1,y1,x2,y2)=>{
      c.strokeStyle = 'rgba(30,58,138,.45)'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(x1,y1); c.lineTo(x2,y2); c.stroke();
      const a = Math.atan2(y2-y1,x2-x1);
      c.beginPath(); c.moveTo(x2,y2); c.lineTo(x2-10*Math.cos(a-.45),y2-10*Math.sin(a-.45)); c.lineTo(x2-10*Math.cos(a+.45),y2-10*Math.sin(a+.45)); c.closePath(); c.fillStyle='rgba(30,58,138,.55)'; c.fill();
    };
    const caption = (txt, fill='#eff6ff', color='#1e3a8a')=>{
      cFillRR(52,270,536,38,14,fill);
      c.fillStyle = color; c.font='bold 13px sans-serif'; c.textAlign='center';
      window.OMICS_I18N.canvasText(c,"fillText",txt, 320,294); c.textAlign='start';
    };
    c.fillStyle='#0f172a'; c.font='bold 18px sans-serif'; c.textAlign='center';
    window.OMICS_I18N.canvasText(c,"fillText",titleMap[kind] || 'AI/ML lesson', 320, 28);
    c.textAlign='start';

    if(kind === 'ai_ethics'){
      labelBox(42,72,122,86,'Patient data','Protect identity','#0ea5e9',active===0);
      labelBox(188,72,122,86,'Fairness check','Test every group','#f59e0b',active===1);
      labelBox(334,72,122,86,'Safety limits','Know when it fails','#ef4444',active===2);
      labelBox(480,72,116,86,'Human review','People decide','#16a34a',active===3);
      [164,310,456].forEach((x,i)=>arrow(x,115,x+22,115));
      c.strokeStyle='#94a3b8'; c.lineWidth=2;
      ['Age','Ancestry','Clinic','Sex'].forEach((g,i)=>{ c.fillStyle=i===active?'#f97316':'#475569'; c.font='bold 12px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",g,82+i*120,198); c.fillRect(78+i*120,206,64,8+i*4); });
      caption('Ethics travels with the model from data to deployment.','#fff7ed','#9a3412');
    } else if(kind === 'ai_intro'){
      labelBox(38,70,118,86,'1. Question','What should AI help with?','#2563eb',active===0);
      labelBox(182,70,118,86,'2. Data','Features and labels','#7c3aed',active===1);
      labelBox(326,70,118,86,'3. Model','Learns a pattern','#059669',active===2);
      labelBox(470,70,124,86,'4. Test','Try new examples','#dc2626',active===3);
      [156,300,444].forEach((x,i)=>arrow(x,113,x+26,113));
      // tiny data table
      c.fillStyle='#e0f2fe'; c.fillRect(200,178,78,42); c.fillStyle='#1e3a8a'; c.font='bold 10px sans-serif';
      ['age','gene','risk'].forEach((h,i)=>window.OMICS_I18N.canvasText(c,"fillText",h,207+i*25,192)); ['54','BRCA','high'].forEach((v,i)=>window.OMICS_I18N.canvasText(c,"fillText",v,207+i*25,210));
      caption('Ask one clear clinical question before choosing the model.');
    } else if(kind === 'ai_supervised'){
      c.font='bold 13px sans-serif'; c.fillStyle='#0f172a'; window.OMICS_I18N.canvasText(c,"fillText",'Training examples with answers',58,60);
      const imgs = [[52,84,'normal','#22c55e'],[52,150,'pneumonia','#ef4444'],[52,216,'normal','#22c55e']];
      imgs.forEach(([x,y,label,col],i)=>{ cFillRR(x,y,108,44,10,'#fff'); c.strokeStyle=col; c.lineWidth=3; c.stroke(); c.fillStyle=col; c.fillRect(x+12,y+12,28,20); c.fillStyle='#0f172a'; c.font='bold 12px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",label,x+48,y+27); });
      arrow(174,150,250,150); labelBox(255,106,128,82,'Model learns','image + label pairs','#7c3aed',active===1); arrow(390,150,465,150);
      labelBox(470,106,122,82,'New image','Prediction: check result','#0ea5e9',active===3);
      caption('Supervised learning needs examples that include the correct answer.');
    } else if(kind === 'ai_unsupervised'){
      c.fillStyle='#0f172a'; c.font='bold 13px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",'No labels at first. The model looks for structure.',52,58);
      const clusters = [[170,146,'#22c55e'],[330,112,'#3b82f6'],[410,210,'#a855f7']];
      clusters.forEach(([cx,cy,col],ci)=>{ c.strokeStyle=col; c.globalAlpha=.20; c.beginPath(); c.ellipse(cx,cy,70,46,0,0,Math.PI*2); c.stroke(); c.globalAlpha=1; for(let i=0;i<16;i++){ c.fillStyle=col; c.beginPath(); c.arc(cx+Math.sin(i*2.1)*42+Math.sin((t+i)/30)*3,cy+Math.cos(i*1.7)*26,5,0,Math.PI*2); c.fill(); } });
      c.fillStyle='#ef4444'; c.beginPath(); c.arc(530,94,8+Math.sin(t/15)*2,0,Math.PI*2); c.fill(); c.fillStyle='#0f172a'; c.font='bold 12px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",'possible anomaly',486,121);
      caption('Clusters and outliers are clues. Validate before acting.');
    } else if(kind === 'ai_neural_networks'){
      // image recognition example
      c.fillStyle='#0f172a'; c.font='bold 13px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",'Example: can a model recognize a medical image pattern?',48,56);
      cFillRR(46,82,92,92,12,'#fff'); c.strokeStyle='#cbd5e1'; c.lineWidth=2; c.stroke();
      for(let r=0;r<5;r++) for(let col=0;col<5;col++){ c.fillStyle = (r===2 || col===2 || (r===1&&col===1)) ? '#60a5fa' : '#e2e8f0'; c.fillRect(60+col*13,96+r*13,10,10); }
      c.fillStyle='#1e3a8a'; c.font='bold 11px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",'image pixels',62,188);
      arrow(145,128,205,128);
      const layers = [[225,82,4,'#2563eb','inputs'],[325,72,5,'#7c3aed','hidden'],[430,92,3,'#059669','output']];
      layers.forEach(([x,y,n,col,lab],li)=>{ for(let i=0;i<n;i++){ c.fillStyle=col; c.globalAlpha = .70 + .30*Math.sin((t+i*12+li*18)/25); c.beginPath(); c.arc(x,y+i*28,10,0,Math.PI*2); c.fill(); c.globalAlpha=1; } c.fillStyle='#0f172a'; c.font='bold 12px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",lab,x-22,y+n*28+10); });
      for(let i=0;i<4;i++){ arrow(238,92+i*25,315,82+(i%5)*28); }
      for(let i=0;i<3;i++){ arrow(338,82+i*28,420,102+(i%3)*28); }
      labelBox(498,98,98,72,'Prediction','needs testing','#ef4444',active===3);
      caption('Inputs pass through weighted layers to produce a prediction.');
    } else if(kind === 'ai_deep_learning'){
      c.fillStyle='#0f172a'; c.font='bold 13px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",'Example: deep layers learn from simple to complex',52,56);
      const stages = [
        [42,90,106,78,'Image','pixels','#2563eb'],
        [180,90,106,78,'Layer 1','edges','#7c3aed'],
        [318,90,106,78,'Layer 2','shapes','#059669'],
        [456,90,128,78,'Prediction','plus validation','#dc2626']
      ];
      stages.forEach(([x,y,w,h,title,sub,col],i)=>{ labelBox(x,y,w,h,title,sub,col,active===i); if(i<stages.length-1) arrow(x+w+5,128,stages[i+1][0]-8,128); });
      // draw mini feature grids
      c.strokeStyle='#64748b'; c.lineWidth=1;
      for(let i=0;i<4;i++){ c.beginPath(); c.moveTo(64+i*16,112); c.lineTo(64+i*16,150); c.stroke(); c.beginPath(); c.moveTo(58,112+i*12); c.lineTo(122,112+i*12); c.stroke(); }
      c.strokeStyle='#7c3aed'; c.lineWidth=3; c.beginPath(); c.moveTo(205,145); c.lineTo(255,105); c.stroke(); c.beginPath(); c.moveTo(215,108); c.lineTo(255,145); c.stroke();
      c.strokeStyle='#059669'; c.lineWidth=3; c.strokeRect(346,110,42,36);
      caption('Deep learning is powerful, so it needs external validation and monitoring.');
    } else if(kind === 'ai_llms'){
      labelBox(38,78,130,82,'Prompt','task + audience + format','#2563eb',active===0);
      arrow(170,119,218,119); labelBox(224,78,130,82,'Context','use only approved data','#7c3aed',active===1);
      arrow(356,119,404,119); labelBox(410,78,128,82,'Draft answer','helpful but not final','#059669',active===2);
      cFillRR(92,202,456,46,14,'#fff'); c.strokeStyle='#ef4444'; c.lineWidth=3; c.stroke();
      c.fillStyle='#dc2626'; c.font='bold 14px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",'Verify: sources, privacy, clinical review, and uncertainty',120,231);
      caption('LLMs can draft and explain, but people must verify important medical content.');
    }
  } else if(kind === 'umap'){
    window.OMICS_I18N.canvasText(c,"fillText",'UMAP: neighborhoods, not literal axes', 185, 28);
    const clusters = [
      [180,130,'#22c55e','cluster A'],
      [365,110,'#3b82f6','cluster B'],
      [310,225,'#a855f7','cluster C'],
      [500,190,'#f97316','cluster D']
    ];
    clusters.forEach(([cx,cy,col,label],ci)=>{
      for(let i=0;i<26;i++){
        const jitter = Math.sin((t+i*7+ci*15)/45)*3;
        const x = cx + Math.sin(i*1.9)*38 + jitter;
        const y = cy + Math.cos(i*1.4)*25 + Math.cos((t+i)/40)*2;
        c.fillStyle = col;
        c.beginPath(); c.arc(x,y,4,0,Math.PI*2); c.fill();
      }
      c.fillStyle='#0f172a'; window.OMICS_I18N.canvasText(c,"fillText",label,cx-28,cy-38);
    });
    c.fillStyle='#64748b'; window.OMICS_I18N.canvasText(c,"fillText",'Nearby dots are similar; labels need biology.', 165, 295);
  } else if(kind === 'pca'){
    window.OMICS_I18N.canvasText(c,"fillText",'PCA: check sample structure and batch effects', 150, 28);
    c.beginPath(); c.moveTo(60,260); c.lineTo(590,260); c.moveTo(320,260); c.lineTo(320,45); c.stroke();
    window.OMICS_I18N.canvasText(c,"fillText",'PC1',560,282); window.OMICS_I18N.canvasText(c,"fillText",'PC2',330,58);
    const groups = [[220,155,'#3b82f6','Day 1'],[430,145,'#f97316','Day 2']];
    groups.forEach(([cx,cy,col,label],gi)=>{
      for(let i=0;i<18;i++){
        c.fillStyle=col;
        c.beginPath();
        c.arc(cx+Math.sin(i*1.8)*42, cy+Math.cos(i*1.3)*30, 6, 0, Math.PI*2);
        c.fill();
      }
      c.fillStyle='#0f172a'; window.OMICS_I18N.canvasText(c,"fillText",label,cx-18,cy-48);
    });
    c.strokeStyle='rgba(239,68,68,.55)';
    c.setLineDash([8,6]); c.beginPath(); c.moveTo(320,54); c.lineTo(320,260); c.stroke(); c.setLineDash([]);
    c.fillStyle='#b91c1c'; window.OMICS_I18N.canvasText(c,"fillText",'If separation follows metadata, investigate batch.', 160, 306);
  } else if(kind === 'volcano'){
    window.OMICS_I18N.canvasText(c,"fillText",'Volcano plot: effect size + evidence', 195, 28);
    c.beginPath(); c.moveTo(60,260); c.lineTo(590,260); c.moveTo(320,260); c.lineTo(320,45); c.stroke();
    window.OMICS_I18N.canvasText(c,"fillText",'log2 fold change',250,292);
    c.save(); c.translate(28,200); c.rotate(-Math.PI/2); window.OMICS_I18N.canvasText(c,"fillText",'-log10 adjusted p-value',0,0); c.restore();
    for(let i=0;i<92;i++){
      const fx = 72 + ((i*67)%500);
      const d = Math.abs(fx-320);
      const y = 245 - d/2.6 - ((i*31)%58);
      const hit = d>135 && y<135;
      const pulse = hit ? (Math.sin((t+i)/22)+1)*1.6 : 0;
      c.fillStyle = hit ? '#ef4444' : '#60a5fa';
      c.beginPath(); c.arc(fx,y,4+pulse,0,Math.PI*2); c.fill();
    }
    c.fillStyle='#b91c1c';
    window.OMICS_I18N.canvasText(c,"fillText",'Best candidates: far from center + high up', 170, 52);
  } else if(['multiomics','genomics','transcriptomics','proteomics','integration'].includes(kind)){
    const titles = {
      multiomics:'Multi-omics: each layer answers a different question',
      genomics:'Genomics: stable instructions and variants',
      transcriptomics:'Transcriptomics: active gene programs',
      proteomics:'Proteomics + metabolomics: functional state',
      integration:'Integration: align evidence, metadata, and uncertainty'
    };
    window.OMICS_I18N.canvasText(c,"fillText",titles[kind] || 'Multi-omics layer', 138, 28);
    const layers = [
      ['DNA','variants',90,86],
      ['RNA','activity',220,148],
      ['Protein','machinery',350,86],
      ['Metabolite','state',480,148]
    ];
    layers.forEach(([label,sub,x,y],idx)=>{
      const pulse = 1 + Math.sin((t + idx*20)/22)*0.04;
      c.fillStyle = '#ffffff';
      c.strokeStyle = kind === 'integration' ? '#2563eb' : 'rgba(15,23,42,.22)';
      c.lineWidth = kind === 'integration' ? 3 : 2;
      if(c.roundRect){ c.beginPath(); c.roundRect(x-54*pulse,y-34*pulse,108*pulse,68*pulse,14); c.fill(); c.stroke(); }
      else { c.fillRect(x-54*pulse,y-34*pulse,108*pulse,68*pulse); c.strokeRect(x-54*pulse,y-34*pulse,108*pulse,68*pulse); }
      c.fillStyle = '#0f172a'; c.font='bold 15px sans-serif'; c.textAlign='center'; window.OMICS_I18N.canvasText(c,"fillText",label,x,y-6);
      c.fillStyle = '#64748b'; c.font='bold 12px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",sub,x,y+17);
      if(idx<layers.length-1){
        c.strokeStyle='rgba(15,23,42,.30)'; c.setLineDash([6,6]);
        c.beginPath(); c.moveTo(x+58,y); c.lineTo(layers[idx+1][2]-58,layers[idx+1][3]); c.stroke(); c.setLineDash([]);
      }
    });
    const notes = {
      genomics:['#eff6ff','#1e3a8a','DNA suggests possible causes; downstream layers test activity.'],
      transcriptomics:['#f0fdf4','#166534','RNA changes by tissue, cell type, time, treatment, and batch.'],
      proteomics:['#fff7ed','#9a3412','Proteins and metabolites move the case closer to phenotype.'],
      integration:['#eef2ff','#3730a3','Final model = agreement + conflict checks + metadata + validation.'],
      multiomics:['#f8fafc','#334155','Read each layer, then combine them into one careful story.']
    };
    const note = notes[kind] || notes.multiomics;
    c.fillStyle=note[0]; c.fillRect(90,238,460,42); c.fillStyle=note[1]; c.textAlign='center'; c.font='bold 14px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",note[2],320,264); c.textAlign='start';
  } else if(kind === 'summary'){
    window.OMICS_I18N.canvasText(c,"fillText",'Grand Hall final: combine the clues', 200, 28);
    const cards = [
      [50,56,120,80,'Heatmap','Patterns'],
      [190,56,120,80,'UMAP','Neighborhoods'],
      [330,56,120,80,'PCA','QC / batch'],
      [470,56,120,80,'Volcano','Strong hits']
    ];
    cards.forEach(([x,y,w,h,label,sub], idx)=>{
      cFillRR(x,y,w,h,14,'#ffffff');
      c.strokeStyle='rgba(37,99,235,.28)';
      c.strokeRect(x,y,w,h);
      c.fillStyle='#0f172a'; window.OMICS_I18N.canvasText(c,"fillText",label, x+22, y+28);
      c.fillStyle='#475569'; window.OMICS_I18N.canvasText(c,"fillText",sub, x+22, y+50);
      c.fillStyle=['#f59e0b','#22c55e','#60a5fa','#ef4444'][idx];
      c.beginPath(); c.arc(x+w-28, y+32, 12 + Math.sin((t+idx*10)/20)*1.5, 0, Math.PI*2); c.fill();
    });
    c.strokeStyle='rgba(15,23,42,.34)';
    c.setLineDash([6,6]);
    for(let i=0;i<3;i++){ c.beginPath(); c.moveTo(cards[i][0]+120,96); c.lineTo(cards[i+1][0],96); c.stroke(); }
    c.setLineDash([]);
    cFillRR(182,182,276,82,16,'#eff6ff');
    c.strokeStyle='rgba(37,99,235,.24)'; c.strokeRect(182,182,276,82);
    c.fillStyle='#1e3a8a'; window.OMICS_I18N.canvasText(c,"fillText","Sultan's rule: integrate plots + stats + metadata + biology", 194, 214);
    c.fillStyle='#334155'; window.OMICS_I18N.canvasText(c,"fillText",'One figure gives a clue. Multiple clues give confidence.', 204, 240);
    window.OMICS_I18N.canvasText(c,"fillText",'Choose the right lens, then test the story.', 224, 258);
  }
}

function gameManualHtml(){
  return `
    <div class="gameManualContent gameManualContentV249">
      <div class="gameManualHero">
        <div class="gameManualGlowRing" aria-hidden="true"></div>
        <div class="gameManualTempleMark" aria-hidden="true"></div>
        <div class="gameManualBadge"><span>✦</span> START GUIDE <span>✦</span></div>
        <h3>Game Guide: quick-start map</h3>
        <div class="gameManualHeroSubline">Move with arrow keys → stand close → press E → learn</div>
        <p>This manual sits at Sinbad's house so new players can learn the controls, lesson flow, mini-checks, and final goal before walking to the first teacher.</p>
        <div class="gameManualQuickRoute" aria-label="Game route overview">
          <span class="manualRouteStep routeMove"><b>1</b> Move</span>
          <i>→</i>
          <span class="manualRouteStep routePress"><b>2</b> Press E</span>
          <i>→</i>
          <span class="manualRouteStep routeLearn"><b>3</b> Learn</span>
          <i>→</i>
          <span class="manualRouteStep routeQuiz"><b>4</b> Quiz</span>
          <i>→</i>
          <span class="manualRouteStep routeHall"><b>5</b> Grand Hall</span>
        </div>
      </div>
      <div class="gameManualGrid">
        <div class="gameManualCard manualMoveCard">
          <div class="gameManualIcon">⌨️</div>
          <div><b>Move</b><span>${movementControlsHtml()}<br>Use the <strong>arrow keys first</strong>, or WASD. Follow the lower path from left to right.</span></div>
        </div>
        <div class="gameManualCard manualInteractCard">
          <div class="gameManualIcon keyIcon">E</div>
          <div><b>Interact</b><span>Move close first. When the glowing <strong>E</strong> marker or speech prompt appears, press <strong>E</strong> or the round touch <strong>E</strong> button.</span></div>
        </div>
        <div class="gameManualCard manualPanelsCard">
          <div class="gameManualIcon">🧭</div>
          <div><b>Use the side panels</b><span><strong>Nearby</strong> tells you what is closest. <strong>Current objective</strong> shows the lesson route. <strong>Progress</strong> tracks completed teaching stops.</span></div>
        </div>
        <div class="gameManualCard manualTeacherCard">
          <div class="gameManualIcon">👩‍🏫</div>
          <div><b>Meet each teacher</b><span>Every teacher introduces one idea, then opens a beginner-friendly lesson with examples, visuals, and checks.</span></div>
        </div>
      </div>
      <div class="gameManualSections">
        <div class="gameManualSectionHeader">
          <div class="gameManualSectionTitle"><span aria-hidden="true">✦</span> Important teaching sections</div>
          <div class="gameManualSectionSpark">Learn → practice → check</div>
        </div>
        <div class="manualSectionPills">
          <span class="manualStartPill"><i aria-hidden="true">📖</i><em><b>Start Here</b> - the core definition and first visual.</em></span>
          <span class="manualLifePill"><i aria-hidden="true">🌎</i><em><b>Life Example</b> - a simple real-world analogy.</em></span>
          <span class="manualStoryPill"><i aria-hidden="true">📜</i><em><b>Step-by-Step Story</b> - guided practice one small idea at a time.</em></span>
          <span class="manualQuizPill"><i aria-hidden="true">🏆</i><em><b>Mini-Games + Quiz</b> - quick checks to confirm understanding.</em></span>
        </div>
      </div>
      <div class="gameManualFooterNote"><span aria-hidden="true">✦</span><b>Stuck?</b> Press <strong>↓</strong> or <strong>S</strong> to step back onto the path. <b>Goal:</b> finish the route by learning each concept, answering the mini-checks, and reaching the final Grand Hall challenge.</div>
    </div>`;
}

function menuHowToPlayHtml(){
  const email = window.OMICS_AUTH?.currentEmail?.() || 'your email';
  const allowedIds = authAllowedStoryIds();
  const allowedStories = STORIES.filter(story => allowedIds.includes(story.id)).map(story => story.menuTitle || story.title || story.id);
  const unlockedText = allowedStories.length ? allowedStories.join(' · ') : 'Log in with an access code to unlock your assigned stories.';
  return `
    <div class="gameManualContent gameManualContentV249 menuHowToPlayContent">
      <div class="gameManualHero menuHowHero">
        <div class="gameManualGlowRing" aria-hidden="true"></div>
        <div class="gameManualBadge"><span>✦</span> PLAYER GUIDE <span>✦</span></div>
        <h3>How to play SDO Mystery Campus</h3>
        <div class="gameManualHeroSubline">Choose path → choose hero → move with arrow keys → press E to learn</div>
        <p>You are signed in as <strong>${escapeHtml(email)}</strong>. Use the <strong>Not you? Log out</strong> button at the top of the page when another student needs to play on this browser.</p>
      </div>
      <div class="menuHowUnlocked"><b>Unlocked for this session:</b> ${escapeHtml(unlockedText)}</div>
      <div class="gameManualGrid menuHowGrid">
        <div class="gameManualCard manualMoveCard"><div class="gameManualIcon">1</div><div><b>Choose a game</b><span>Pick one of the unlocked story cards. Locked cards can be opened only with a code assigned to that story.</span></div></div>
        <div class="gameManualCard manualInteractCard"><div class="gameManualIcon">2</div><div><b>Choose a hero</b><span>Each route shows the heroes available for that path. Select a highlighted hero, then press <strong>Start Story</strong>.</span></div></div>
        <div class="gameManualCard manualPanelsCard"><div class="gameManualIcon">⌨️</div><div><b>Move through the route</b><span>${movementControlsHtml()}<br>Use <strong>arrow keys first</strong>, or WASD. The story scrolls left to right; stay near the main walkable path.</span></div></div>
        <div class="gameManualCard manualTeacherCard"><div class="gameManualIcon keyIcon">E</div><div><b>Press E near teachers</b><span>Move close first. When a speech bubble or glowing prompt appears, press <strong>E</strong> or the round touch <strong>E</strong> button to open the guide, clue, teacher, or challenge.</span></div></div>
      </div>
      <div class="gameManualSections menuHowSections">
        <div class="gameManualSectionHeader"><div class="gameManualSectionTitle"><span>✦</span> Lesson flow</div><div class="gameManualSectionSpark">short, guided, checked</div></div>
        <div class="manualSectionPills">
          <span class="manualStartPill"><i>📖</i><em><b>Start Here</b> gives the core definition and first picture.</em></span>
          <span class="manualLifePill"><i>🌎</i><em><b>Life Example</b> connects the idea to something familiar.</em></span>
          <span class="manualStoryPill"><i>🧭</i><em><b>Step-by-Step Story</b> walks through the concept one small step at a time.</em></span>
          <span class="manualQuizPill"><i>🏆</i><em><b>Mini-Games + Quiz</b> earns Academy Points and completes the teacher badge.</em></span>
        </div>
      </div>
      <div class="gameManualFooterNote"><span>✦</span><b>Tip:</b> The right-side panel tells you what is nearby. If you feel stuck, press <strong>↓</strong> or <strong>S</strong> to step back onto the path.</div>
    </div>`;
}

function openGameManual(item){
  const modalEl = $('modal');
  modalEl.classList.remove('caseModal','offerModal','teachModal','dialoguePosterModal','storyStartModal','alarmMode','tourModal','lessonModal','oceanLessonModal');
  modalEl.classList.add('gameManualModal');
  modal(item?.title || 'How to play', '', gameManualHtml(), '<button class="btn primary" onclick="closeModal()">Got it</button>', {icon:'E'});
  setFeedback('Game manual opened. Read the quick guide, then continue right to the first teacher.');
}

function findAmbientActorById(id){
  return (AMBIENT_ACTORS || []).find(actor => actor?.id === id) || null;
}
function playAmbientActorSound(actor){
  const src = ambientActorSoundSrc(actor);
  if(!src) return;
  let audio = ambientSoundCache.get(src);
  if(!audio) audio = preloadAmbientSound(src);
  if(!audio) return;
  try{
    audio.pause();
    audio.currentTime = 0;
    audio.volume = soundEffectVolume(actor.soundVolume ?? actor.volume ?? 0.5);
    const promise = audio.play();
    if(promise && typeof promise.catch === 'function') promise.catch(err => console.warn('ambient animal sound was blocked', err));
  }catch(err){
    console.warn('ambient animal sound failed', src, err);
  }
}
function triggerAmbientAnimalInteraction(item){
  const actor = findAmbientActorById(item?.actorId || item?.id);
  if(!actor) return;
  const now = Date.now();
  if(actor.lastInteractionAt && now - actor.lastInteractionAt < 650) return;
  actor.lastInteractionAt = now;
  const text = actor.interactionText || item.interactionText || '';
  if(text){
    actor.interactionBubbleText = text;
    actor.interactionBubbleUntil = now + Math.max(1800, Number(actor.speechMs || 3600));
  }
  playAmbientActorSound(actor);
  const title = ambientActorDefaultTitle(actor);
  setFeedback(text ? `${title}: ${text}` : `${title} makes a sound.`);
  saveProgressEvent('ambient_animal_interacted', {
    actorId: actor.id,
    ambientKind: actor.kind || 'animal',
    title,
    soundSrc: ambientActorSoundSrc(actor) || null,
    text: text || null
  });
}

function interact(){
  if(state !== 'game' || modalOpen || !player) return;
  const {item,d} = nearestHotspot();
  if(!item || d > interactionReadyDistance(item)){
    const coach = ensureControlCoach();
    coach.eWarningUntil = Date.now() + 4200;
    setFeedback('Move near a teacher, guide, or animal first. Then press E.');
    return;
  }
  const missingRequired = missingHotspotRequiredLessons(item);
  if(missingRequired.length){
    showLockedHotspotMessage(item, missingRequired);
    return;
  }
  ensureControlCoach().interactedOnce = true;


  if(item.kind === 'ambientAnimal'){
    triggerAmbientAnimalInteraction(item);
    return;
  }

  if(item.kind === 'portal'){
    openStoryPortal(item);
    return;
  }

  if(item.kind === 'door'){
    openSultanGateIntro();
    return;
  }

  if(item.kind === 'briefing'){
    openSheriffBriefing(item);
    return;
  }

  if(item.kind === 'posterCase'){
    openPrivacyWarningPosterCase(item);
    return;
  }

  if(item.kind === 'offer'){
    if(item.startDirectTour) openCarriageTourScene(item, 0);
    else openCarriageOffer(item);
    return;
  }

  if(item.kind === 'manual'){
    openGameManual(item);
    return;
  }

  if(item.kind === 'teacher' || item.kind === 'station'){
    const first = !storyState.discovered.has(item.id);
    storyState.discovered.add(item.id);
    renderProgress();
    updateObjectiveCard();
    updateHud();
    if(item.tourScenes || item.lessonTourFinale){
      if(item.startDirectTour) openCarriageTourScene(item, 0);
      else openCarriageOffer(item);
      return;
    }
    openTeacherCinematic(item, first);
    return;
  }
}


function storyLoadingTitle(story=STORY){
  const meta = menuStoryMeta(story);
  return meta.featureTitle || meta.displayTitle || story?.menuTitle || story?.title || 'Story';
}
function ensureStoryPreloadOverlay(){
  let overlay = $('storyPreloadOverlay');
  if(overlay) return overlay;
  overlay = document.createElement('div');
  overlay.id = 'storyPreloadOverlay';
  overlay.className = 'storyPreloadOverlay';
  overlay.setAttribute('aria-live','polite');
  overlay.setAttribute('aria-hidden','true');
  overlay.innerHTML = window.OMICS_I18N.html(`
    <div class="storyPreloadCard" role="status">
      <div class="storyPreloadKicker">Preparing your route</div>
      <div class="storyPreloadTitle">Loading story assets…</div>
      <div class="storyPreloadText">Gathering panels, portraits, and trail markers.</div>
      <div class="storyPreloadBar" aria-hidden="true"><span></span></div>
      <div class="storyPreloadMeta">Starting…</div>
      <div class="storyPreloadTip">Tip: Watch for glowing lesson markers.</div>
    </div>`);
  document.body.appendChild(overlay);
  return overlay;
}
function updateStoryPreloadOverlay({title, text, loaded=0, total=1, tip}={}){
  const overlay = ensureStoryPreloadOverlay();
  const pct = total ? clamp(loaded / total, 0, 1) : 0;
  const titleEl = overlay.querySelector('.storyPreloadTitle');
  const textEl = overlay.querySelector('.storyPreloadText');
  const metaEl = overlay.querySelector('.storyPreloadMeta');
  const tipEl = overlay.querySelector('.storyPreloadTip');
  const bar = overlay.querySelector('.storyPreloadBar span');
  if(titleEl && title) window.OMICS_I18N.setText(titleEl,title);
  if(textEl && text) window.OMICS_I18N.setText(textEl,text);
  if(metaEl) window.OMICS_I18N.setText(metaEl,total ? `Assets ${Math.min(loaded,total)} / ${total}` : 'Preparing…');
  if(tipEl && tip) window.OMICS_I18N.setText(tipEl,tip);
  if(bar) bar.style.width = `${Math.round(pct * 100)}%`;
}
function showStoryPreloadOverlay(story=STORY){
  const overlay = ensureStoryPreloadOverlay();
  overlay.setAttribute('aria-hidden','false');
  overlay.classList.add('isVisible');
  document.body.classList.add('storyPreloadActive');
  updateStoryPreloadOverlay({
    title:`Loading ${storyLoadingTitle(story)}…`,
    text:'Warming up panels, hero art, and evidence markers.',
    loaded:0,
    total:1,
    tip:'Tip: The smoother trail starts after these assets are ready.'
  });
  const startBtn = $('start');
  if(startBtn) startBtn.disabled = true;
}
function hideStoryPreloadOverlay(){
  const overlay = $('storyPreloadOverlay');
  if(overlay){
    overlay.classList.remove('isVisible');
    overlay.setAttribute('aria-hidden','true');
  }
  document.body.classList.remove('storyPreloadActive');
  const startBtn = $('start');
  if(startBtn) startBtn.disabled = false;
}
function imageLikeAsset(value){
  if(typeof value !== 'string') return false;
  const src = value.trim();
  if(!src || src.startsWith('#') || src.startsWith('javascript:')) return false;
  if(/^data:/i.test(src)) return false;
  return /\.(png|jpe?g|webp|gif|svg)(\?.*)?$/i.test(src);
}
function addAssetSource(set, src){
  if(!imageLikeAsset(src)) return;
  const clean = String(src).trim();
  if(!clean) return;
  set.add(clean);
}
function collectImageAssetsFromObject(value, set, depth=0, seen=new Set()){
  if(depth > 8 || value == null) return;
  if(typeof value === 'string'){
    addAssetSource(set, value);
    return;
  }
  if(typeof value !== 'object') return;
  if(seen.has(value)) return;
  seen.add(value);
  if(Array.isArray(value)){
    value.forEach(item=>collectImageAssetsFromObject(item, set, depth+1, seen));
    return;
  }
  Object.keys(value).forEach(key=>{
    const v = value[key];
    if(typeof v === 'string'){
      const k = key.toLowerCase();
      if(imageLikeAsset(v) || /(^|_)(bg|image|img|art|portrait|sprite|sheet|poster|cover|icon|thumb|panorama)(_|$)/.test(k)) addAssetSource(set, v);
    } else if(v && typeof v === 'object'){
      collectImageAssetsFromObject(v, set, depth+1, seen);
    }
  });
}
function collectSelectedStoryAssets(story=STORY, heroRecord=hero){
  const sources = new Set();
  collectImageAssetsFromObject(story, sources);
  (story?.lessonOrder || []).forEach(lessonId=>{
    try { collectImageAssetsFromObject(lessonForId(lessonId), sources); } catch(e) {}
    try { collectImageAssetsFromObject(lifeExamplesForLesson(lessonId), sources); } catch(e) {}
  });
  const meta = menuStoryMeta(story);
  addAssetSource(sources, meta?.image);
  addAssetSource(sources, meta?.featureImage);
  if(heroRecord){
    addAssetSource(sources, heroRecord.portrait);
    addAssetSource(sources, heroRecord.selectArt);
    addAssetSource(sources, heroRecord.hoverArt);
    if(heroRecord.spriteSet) addAssetSource(sources, `assets/sprites/${heroRecord.spriteSet}/sheet.png`);
  }
  try{
    const caseCfg = currentCaseConfig?.();
    collectImageAssetsFromObject(caseCfg, sources);
  }catch(e){}
  return [...sources];
}
const storyAssetPreloadPromises = new Map();
function preloadOneImageAsset(src, timeoutMs=9000){
  if(!imageLikeAsset(src)) return Promise.resolve({src, ok:false, skipped:true});
  if(storyAssetPreloadPromises.has(src)) return storyAssetPreloadPromises.get(src);
  const p = new Promise(resolve=>{
    let settled = false;
    const isSprite = /\/sprites\//i.test(src);
    const im = isSprite ? getSprite(src) : getBg(src);
    const finish = ok => {
      if(settled) return;
      settled = true;
      clearTimeout(timer);
      const decode = ok && im && im.decode ? im.decode().catch(()=>{}) : Promise.resolve();
      decode.then(()=>{
        if(im) im._omicsDecoded = true;
        resolve({src, ok});
      });
    };
    const timer = setTimeout(()=>finish(false), timeoutMs);
    if(im.complete){
      finish(!!im.naturalWidth);
      return;
    }
    im.addEventListener('load', ()=>finish(true), {once:true});
    im.addEventListener('error', ()=>finish(false), {once:true});
  });
  storyAssetPreloadPromises.set(src, p);
  return p;
}
async function preloadImageAssetsWithProgress(sources, onProgress, concurrency=6){
  const list = [...new Set((sources || []).filter(imageLikeAsset))];
  const total = list.length;
  let loaded = 0;
  let index = 0;
  if(onProgress) onProgress({loaded,total});
  async function worker(){
    while(index < list.length){
      const src = list[index++];
      try { await preloadOneImageAsset(src); }
      catch(err){ console.warn('asset preload failed', src, err); }
      loaded += 1;
      if(onProgress) onProgress({loaded,total,src});
    }
  }
  const workers = Array.from({length: Math.min(concurrency, Math.max(1,total))}, worker);
  await Promise.all(workers);
  return {loaded,total};
}
async function prepareSelectedStoryAssets(story=STORY, heroRecord=hero){
  const sources = collectSelectedStoryAssets(story, heroRecord);
  const title = storyLoadingTitle(story);
  const tips = [
    'Tip: Watch for glowing lesson markers along the trail.',
    'Tip: Panels are being decoded now so walking feels smoother.',
    'Tip: Your hero art and story backgrounds are warming up.',
    'Tip: Evidence screens open when you interact with teachers.'
  ];
  showStoryPreloadOverlay(story);
  updateStoryPreloadOverlay({
    title:`Loading ${title}…`,
    text:'Preparing panels, hero art, portraits, and evidence markers.',
    loaded:0,
    total:Math.max(1, sources.length),
    tip:tips[0]
  });
  await preloadImageAssetsWithProgress(sources, ({loaded,total})=>{
    const tip = tips[Math.min(tips.length-1, Math.floor((loaded / Math.max(1,total)) * tips.length))];
    updateStoryPreloadOverlay({
      title:`Loading ${title}…`,
      text: loaded < total ? 'Decoding story artwork for a smoother first walk.' : 'Ready. Opening the trail…',
      loaded,
      total:Math.max(1,total),
      tip
    });
  }, isTouchControlDevice() ? 4 : 8);
  await new Promise(resolve=>setTimeout(resolve, 160));
}


function returnToSelectionMenu(){
  setStoryReviewMode(false);
  stopTypewriter();
  pendingCinematicLesson = null;
  activeOfferTour = null;
  setModalOverlayState(false);
  Object.keys(keys).forEach(k=>keys[k]=false);
  player = null;
  dust.length = 0;
  $('modal').classList.remove('caseModal','offerModal','teachModal','dialoguePosterModal','gameManualModal','storyStartModal','alarmMode','tourModal');
  $('modal').style.display = 'none';
  buildStoryCards();
  buildRosterCards();
  updateSelect();
  updateStoryCards();
  showScreen('select');
  setTimeout(scheduleMenuFit, 40);
}


function restartStoryAtBeginningKeepStatus(){
  // Soft restart: keep saved/in-memory lesson status, scores, clues, and journal state.
  // Only move the player/camera back to the beginning and replay the first intro slide.
  if(!authLoggedIn()){ setFeedback('Please log in with your email and access code first.'); return; }
  if(!requireStoryAccess(STORY.id, 'restart')) return;
  if(!player){ startGame(); return; }

  stopTypewriter();
  pendingCinematicLesson = null;
  activeOfferTour = null;
  activeStoryIntroState = null;
  setModalOverlayState(false);
  Object.keys(keys).forEach(k=>keys[k]=false);

  rebuildStoryGeometry();
  const startX = world.segmentWidth * (STORY.startX ?? 0.58);
  const startY = laneBiasedY(startX, STORY.startLaneBias ?? 0.56);

  resetControlCoach();
  player.x = startX;
  player.y = startY;
  player.renderX = startX;
  player.renderY = startY;
  player.vx = 0;
  player.vy = 0;
  player.facing = 1;
  player.step = 0;
  player.walkDistance = 0;
  player.animClock = 0;
  player.lastMove = 0;
  player.lean = 0;
  player.dustClock = 0;

  cameraX = 0;
  cameraTarget = 0;
  dust.length = 0;

  nudgePlayerClearOfTeacher('soft_restart');
  sanitizeSegmentEdgePosition('soft_restart');
  snapPlayerToCurrentLane('soft_restart');

  $('modal').classList.remove('caseModal','offerModal','teachModal','dialoguePosterModal','gameManualModal','storyStartModal','alarmMode','tourModal');
  $('modal').style.display = 'none';
  renderProgress();
  updateObjectiveCard();
  updateHud();
  showScreen('game');
  scheduleGameplayFit();
  setTimeout(focusGameplayCanvas, 90);

  if(Array.isArray(STORY?.storyIntroSlides) && STORY.storyIntroSlides.length && openStoryIntroSequence()){
    setFeedback('Moved back to the beginning. Your progress/status is still saved.');
    return;
  }
  setFeedback('Moved back to the beginning. Your progress/status is still saved.');
}

async function startGame(options={}){
if(!window.SDO_LOCAL?.available() || !window.OMICS_SURVEY?.definitions?.(STORY.id)?.pre || !window.OMICS_SURVEY?.definitions?.(STORY.id)?.post){setFeedback('Required local storage or survey configuration is unavailable. The game cannot start.');window.alert('Enable browser storage and check the required Story 1 survey files.');return;}

  const startOptions = options && typeof options === 'object' && !options.target ? options : {};
  const requestedReviewMode = startOptions.mode === 'review' || savedStoryProgressStatus(STORY?.id) === 'completed';
  if(storyPreloadBusy) return;
  if(!authLoggedIn()){ setFeedback('Please log in with your email and access code first.'); return; }
  await ensureOpsStatusLoaded();
  if(!requireStoryAccess(STORY.id, requestedReviewMode ? 'review' : (savedStoryProgressStatus(STORY?.id) === 'in_progress' ? 'continue' : 'start'))) return;
  setStoryReviewMode(false);
  const roster = orderedMenuHeroes();
  hero = roster[heroIndex] || hero || HEROES[0];
  if(!heroAvailableForStory(hero, STORY)) hero = availableHeroes()[0] || hero || HEROES[0];
  if(!requestedReviewMode && window.OMICS_SURVEY?.requirePreSurveyBeforeStart){
    const surveyHandled = await window.OMICS_SURVEY.requirePreSurveyBeforeStart({
      storyId: STORY?.id,
      onComplete: ()=>startGame(startOptions)
    });
    if(surveyHandled){
      pauseBackgroundMusic();
      setFeedback('Complete the one-time before-game survey to start this story.');
      return;
    }
  }
  // Keep story loading silent. Music starts only after story assets finish loading
  // and the playable game screen is visible.
  pauseBackgroundMusic();
  storyPreloadBusy = true;
  try {
    await prepareSelectedStoryAssets(STORY, hero);
  } catch(err){
    console.warn('story asset preload had warnings', err);
  } finally {
    hideStoryPreloadOverlay();
    storyPreloadBusy = false;
  }
  // V2.55: preload the selected hero art early. This prevents a blank player
  // on iPad/iPhone/Android when Safari/Chrome delays image decoding during the
  // first canvas frames. drawPlayer() still has a visible fallback below.
  const selectedHeroSprites = [];
  if(hero?.spriteSet) selectedHeroSprites.push(getSprite(`assets/sprites/${hero.spriteSet}/sheet.png`));
  if(hero?.portrait) selectedHeroSprites.push(getSprite(hero.portrait));
  if(hero?.selectArt) selectedHeroSprites.push(getSprite(hero.selectArt));
  selectedHeroSprites.forEach(requestSpriteDecode);
  rebuildStoryGeometry();
  storyState.discovered = new Set(STORY.initialDiscovered || []);
  storyState.lessonPassed = new Set();
  storyState.lessonScore = 0;
  storyState.answeredQuestions = new Set();
  storyState.completed = false;
  storyState.clueCount = 0;
  const startX = world.segmentWidth * (STORY.startX ?? 0.58);
  const startY = laneBiasedY(startX, STORY.startLaneBias ?? 0.56);
  resetControlCoach();
  player = {
    x: startX,
    y: startY,
    renderX: startX,
    renderY: startY,
    vx: 0,
    vy: 0,
    facing: 1,
    step: 0,
    walkDistance: 0,
    animClock: 0,
    lastMove: 0,
    lean: 0,
    dustClock: 0
  };
  cameraX = 0;
  cameraTarget = 0;
  ambientTick = 0;
  dust.length = 0;
  nudgePlayerClearOfTeacher('start');
  sanitizeSegmentEdgePosition('start');
  snapPlayerToCurrentLane('start');

  window.OMICS_I18N.setText($('buildingTitle'),STORY.title);
  window.OMICS_I18N.setText($('buildingText'),formatStoryText(STORY.subtitle));
  window.OMICS_I18N.setText($('talk'),'Interact');
  updateActionButtons(null, Infinity);
  window.OMICS_I18N.setText($('journal'),'Story Journal');
  const selectBtn = $('selectMenuBtn');
  if(selectBtn) selectBtn.innerHTML = window.OMICS_I18N.html('<span class="choosePathIcon" aria-hidden="true">👥</span><span><b>Select Game/Hero</b><small>Change path or hero</small></span>');
  window.OMICS_I18N.setText($('mapBtn'),'Restart Story');
  window.OMICS_I18N.setText($('roomPuzzle'),'Story Hint');
  if(selectBtn) selectBtn.onclick = returnToSelectionMenu;
  $('mapBtn').onclick = restartStoryAtBeginningKeepStatus;
  $('roomPuzzle').onclick = ()=>window.storyHint();
  $('journal').onclick = openJournal;
  $('talk').onclick = interact;
  const caseBtn = $('caseFileBtn');
  if(caseBtn) caseBtn.onclick = ()=>window.openStoryCaseFile();
  updateCaseFileButton();

  renderProgress();
  updateObjectiveCard();
  updateHud();
  setFeedback(formatStoryText(STORY.startMessage || 'The story begins. Walk right and interact with each lesson marker.'));
  setTimeout(async ()=>{
    const resumed = await applyResumeState(STORY.id);
    if(resumed && storyState.completed){
      const postSurveyCleared = await postSurveyCompleteOrUnavailable(STORY.id);
      if(postSurveyCleared){
        enterStoryReviewMode(requestedReviewMode ? 'review_button' : 'completed_story_resume');
      } else {
        finishStoryCompletionFlow('resume_completed_story');
      }
    } else if(!resumed) {
      saveProgressEvent('story_started');
    }
  }, 250);
  showScreen('game');
  if(musicWanted){
    useStoryMusic({restart:true});
    startBackgroundMusicFromZero();
  }
  scheduleGameplayFit();
  setTimeout(focusGameplayCanvas, 90);
  $('modal').classList.remove('caseModal','offerModal','teachModal','dialoguePosterModal','gameManualModal');
  $('modal').classList.add('storyStartModal');
  // Story intro cinematic takes priority over older story-start/case-start modals.
  // This keeps Story 2/3 Tomas case intros from being swallowed by the legacy Tomas start card.
  if(Array.isArray(STORY?.storyIntroSlides) && STORY.storyIntroSlides.length && openStoryIntroSequence()){
    return;
  }

  const startCaseCfg = currentCaseConfig();
  if(startCaseCfg){
    const isStory3Case = STORY?.caseThread?.phase === 'story3';
    const phaseLabel = isStory3Case ? 'Story 3 · Function and Recovery' : 'Story 2 · Foundation Clues';
    const headline = isStory3Case ? 'From evidence to recovery' : 'The wound that should have healed';
    const lead = isStory3Case
      ? `${hero.name} continues Tomas’s case. Connect proteins, metabolites, microbes, imaging, and wearable signals to reveal the full recovery board.`
      : `${hero.name} begins the healing mystery. Tomas has a leg wound that keeps reopening, and every passed quiz unlocks one new clue.`;
    const chips = isStory3Case
      ? ['⚙️ Proteomics','🔋 Metabolomics','🦠 Microbiome','🖼️ Imaging','⌚ Wearables']
      : ['🩺 Clinical timeline','🧬 Genomics risk','🔓 Epigenetic regulation','🧾 RNA response','🔬 Single-cell balance','🌾 Exposome triggers'];
    const mission = isStory3Case
      ? 'Finish the functional clues, solve the detective choices, and unlock Tomas’s recovery board.'
      : 'Pass each Story 2 quiz to reveal the foundation clues in the Tomas Case File.';
    const content = `
      <div class="tomasEntryCard">
        <div class="tomasEntryPoster">
          <img src="${startCaseCfg.coverImage}" alt="${escapeHtml(startCaseCfg.title || 'Tomas case cover')}" class="caseStartStoryImg">
        </div>
        <div class="tomasEntryCopy">
          <div class="caseStartKicker">${phaseLabel}</div>
          <h3>${headline}</h3>
          <p>${lead}</p>
          <div class="caseStartMiniBoard">${chips.map(chip=>`<span>${chip}</span>`).join('')}</div>
          <div class="caseStartGoal"><b>Mission:</b> ${mission}</div>
        </div>
      </div>
    `;
    modal(
      'Tomas Healing Mystery',
      `<span class="tomasEntrySub">${phaseLabel}</span>`,
      content,
      `<button class="btn green" onclick="window.closeModal()">Start story</button><button class="btn primary" onclick="window.openStoryCaseFile()">Open Tomas Case File</button>`,
      {icon:'🧩'}
    );
    markTomasStartModal();
  } else {
    modal(
      `${hero.name} enters ${STORY.short || 'the story'}`,
      `<b>${hero.role}</b><br><br>${formatStoryText(STORY.subtitle)}<br><br><b>Mission:</b> ${formatStoryText(STORY.startModal || 'Follow the route, meet each teacher, complete the checkpoints, and finish the story.')}`,
      '',
      `<button class="btn green" onclick="window.closeModal()">Start story</button>`,
      {img: hero.selectArt || hero.portrait}
    );
  }
}

function perspAtY(y){ return 0.96 + clamp((y - canvas.height*0.66)/(canvas.height*0.13), 0, 1) * 0.08; }

function update(dt){
  if(state !== 'game' || !player || modalOpen) return;
  if(portalTransitionBusy){ ambientTick += dt; return; }
  // If any old saved position or external restore leaves the player outside the
  // Story 5 walkway, recover automatically instead of letting movement freeze.
  if(story5WalkwayRecoveryEnabled() && !pointInLane(player.x, player.y)){
    snapPlayerToCurrentLane('update-pre-move');
  }
  if(currentSegmentIndex() !== lastProgressFocusSeg){
    applyProgressFocus(true);
  }
  ambientTick += dt;
  const dirX = (keys.arrowright||keys.d?1:0) - (keys.arrowleft||keys.a?1:0);
  const dirY = (keys.arrowdown||keys.s?1:0) - (keys.arrowup||keys.w?1:0);
  const mag = Math.hypot(dirX,dirY) || 1;
  const baseX = hero.speed * 1.03;
  const baseY = hero.laneSpeed * 0.70;
  const tx = (dirX/mag) * baseX;
  const ty = (dirY/mag) * baseY;
  const input = !!(dirX || dirY);

  player.vx = smoothDamp(player.vx, tx, dt, input ? 18.0 : 12.5);
  player.vy = smoothDamp(player.vy, ty, dt, input ? 14.0 : 10.0);
  if(!input){ if(Math.abs(player.vx)<0.03) player.vx = 0; if(Math.abs(player.vy)<0.03) player.vy = 0; }

  const oldX = player.x, oldY = player.y;
  const previousSegment = currentSegmentIndex();
  const nx = player.x + player.vx * dt * 60;
  const ny = player.y + player.vy * dt * 60;
  const moved = tryMove(nx, ny);
  const enteredSegment = currentSegmentIndex();
  if(enteredSegment !== previousSegment){
    handleSegmentEntry(previousSegment, enteredSegment);
    refreshMusicAfterSegmentChange();
  }
  sanitizeSegmentEdgePosition('update');
  if(story5WalkwayRecoveryEnabled() && !pointInLane(player.x, player.y)){
    snapPlayerToCurrentLane('update-post-move');
  }
  if(!moved){ player.vx *= 0.25; player.vy *= 0.25; }

  const traveled = dist(oldX,oldY,player.x,player.y);
  noteControlCoachMovement(input, moved, traveled);
  const moving = traveled > 0.05 || Math.abs(player.vx)+Math.abs(player.vy) > 0.08;
  if(moving){
    const walkInfo = heroWalkInfo();
    const speedRatio = clamp(Math.hypot(player.vx, player.vy) / Math.max(0.001, Math.hypot(baseX, baseY)), 0, 1);
    player.walkDistance += traveled * (0.985 + speedRatio*0.035);
    player.animClock = player.walkDistance;
    player.lastMove = 6;
    const walkPose = sampleWalkPose();
    if(walkInfo.contactDust){
      const phaseChanged = walkPose.phaseIndex !== player.lastWalkPhase;
      if(phaseChanged && (walkPose.footfall || walkPose.contact)){
        spawnFootDust(5.0);
      }
      player.lastWalkPhase = walkPose.phaseIndex;
    } else {
      player.dustClock += traveled;
      if(player.dustClock > (walkInfo.dustEvery || 34)){
        player.dustClock = 0;
        const s = perspAtY(player.y);
        const dustScale = walkInfo.dustScale || 1;
        dust.push({x:player.x-player.facing*14*s,y:player.y+8*s,vx:-player.facing*(0.16+Math.random()*0.18),vy:-0.08-Math.random()*0.08,life:.38,size:(2.8+Math.random()*3.2)*s*dustScale});
        if(dust.length>30) dust.shift();
      }
    }
  } else {
    player.lastMove = Math.max(0, player.lastMove - dt*60);
    player.animClock = 0;
    player.lastWalkPhase = -1;
  }
  dust.forEach(p=>{ p.life -= dt; p.x += p.vx*dt*60; p.y += p.vy*dt*60; p.size += dt*4; });
  for(let i=dust.length-1;i>=0;i--) if(dust[i].life<=0) dust.splice(i,1);

  const walkInfo = heroWalkInfo();
  player.renderX = player.x;
  player.renderY = player.y;
  player.lean = smoothDamp(player.lean || 0, clamp(player.vx/Math.max(baseX,0.01), -1, 1) * walkInfo.leanGain, dt, 8.5);
  if(dirX) player.facing = dirX > 0 ? 1 : -1;

  const screenX = player.renderX - cameraX;
  const deadL = canvas.width * 0.26;
  const deadR = canvas.width * 0.74;
  if(screenX > deadR) cameraTarget = player.x - deadR;
  else if(screenX < deadL) cameraTarget = player.x - deadL;
  if(segmentViewIsIsolated()){
    cameraTarget = segmentCameraX();
    cameraX = cameraTarget;
  } else {
    cameraTarget = clamp(cameraTarget, 0, world.width - canvas.width);
    cameraX = smoothDamp(cameraX, cameraTarget, dt, hero?.id === 'sinbad' ? 6.15 : 6.5);
  }

  const near = nearestHotspot();
  updateNearbyCard(near.item, near.d);
  updateHud();
  updateObjectiveCard();
  if(near.item && near.d < interactionReadyDistance(near.item)){
    const hint = isTouchControlDevice() ? `Tap ${hotspotActionVerb(near.item)} or press E.` : `${hotspotKeyboardPrompt(near.item)}.`;
    setFeedback(hint);
  } else {
    setFeedback(temporaryControlFeedback() || STORY.explorePrompt || 'Stay on the route and keep moving right.');
  }
}


function wrapCanvasText(text, maxWidth, font){
  if(!text) return [''];
  ctx.save();
  if(font) ctx.font = font;
  const paragraphs = String(text).split(/\n+/);
  const out = [];
  paragraphs.forEach(par => {
    const words = par.trim().split(/\s+/).filter(Boolean);
    if(!words.length){ out.push(''); return; }
    let line = words[0];
    for(let i=1;i<words.length;i++){
      const trial = `${line} ${words[i]}`;
      if(window.OMICS_I18N.canvasText(ctx,"measureText",trial).width <= maxWidth){
        line = trial;
      } else {
        out.push(line);
        line = words[i];
      }
    }
    out.push(line);
  });
  ctx.restore();
  return out.length ? out : [''];
}

function ambientFrame(actor){
  const frames = actor.frames || 1;
  if(frames <= 1) return 0;
  if(Array.isArray(actor.frameDurations) && actor.frameDurations.length){
    const durations = actor.frameDurations.map(v => Math.max(0.01, Number(v) || 0.01));
    const total = durations.reduce((a,b)=>a+b, 0);
    let phase = ambientTick % total;
    for(let i=0;i<durations.length;i++){
      if(phase < durations[i]) return Math.min(i, frames-1);
      phase -= durations[i];
    }
    return Math.min(durations.length-1, frames-1);
  }
  return Math.floor((ambientTick * (actor.speed || 1)) % frames);
}


function ambientActorSpeechText(actor, frame){
  const now = Date.now();
  if(actor?.interactionBubbleUntil && actor.interactionBubbleUntil > now){
    return String(actor.interactionBubbleText || actor.interactionText || '');
  }
  if(actor?.say && actor.kind === 'greeter_sheriff'){
    return Array.isArray(actor.say) ? String(actor.say[frame % actor.say.length] || '') : String(actor.say || '');
  }
  return '';
}

function drawAmbientSpeechBubble(actor, sx, x, y, w, h, frame, overrideText){
  const rawText = overrideText != null ? String(overrideText || '') : (Array.isArray(actor.say) ? String(actor.say[frame % actor.say.length] || '') : '');
  if(!rawText) return;
  const fontSize = actor.bubbleFont || 18;
  const padX = 16, padY = 12, lineGap = 6;
  const font = `700 ${fontSize}px Arial`;
  const maxInnerW = clamp(actor.bubbleMaxWidth || canvas.width * 0.34, 170, 340);
  const lines = wrapCanvasText(rawText, maxInnerW, font);
  ctx.save();
  ctx.font = font;
  const widths = lines.map(line => window.OMICS_I18N.canvasText(ctx,"measureText",line).width);
  const bubbleW = Math.max(170, Math.max(...widths) + padX*2);
  const bubbleH = lines.length*fontSize + (lines.length-1)*lineGap + padY*2;
  const anchorXF = Number(actor.bubbleAnchorX);
  const anchorYF = Number(actor.bubbleAnchorY);
  const anchorX = Number.isFinite(anchorXF) ? x + w*anchorXF : x + w*0.55;
  const anchorY = Number.isFinite(anchorYF) ? y + h*anchorYF : y;
  const desiredX = anchorX + (actor.bubbleDx || 0);
  const bx = clamp(desiredX, 14, canvas.width - bubbleW - 14);
  const desiredY = anchorY + (actor.bubbleDy || -118);
  const by = clamp(desiredY, 12, canvas.height - bubbleH - 22);
  const r = 12;
  ctx.fillStyle = 'rgba(255,252,242,0.98)';
  ctx.strokeStyle = '#2a1d12';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bx+r, by);
  ctx.lineTo(bx+bubbleW-r, by);
  ctx.quadraticCurveTo(bx+bubbleW, by, bx+bubbleW, by+r);
  ctx.lineTo(bx+bubbleW, by+bubbleH-r);
  ctx.quadraticCurveTo(bx+bubbleW, by+bubbleH, bx+bubbleW-r, by+bubbleH);
  ctx.lineTo(bx+22, by+bubbleH);
  ctx.lineTo(bx+10, by+bubbleH+12);
  ctx.lineTo(bx+16, by+bubbleH-1);
  ctx.lineTo(bx+r, by+bubbleH);
  ctx.quadraticCurveTo(bx, by+bubbleH, bx, by+bubbleH-r);
  ctx.lineTo(bx, by+r);
  ctx.quadraticCurveTo(bx, by, bx+r, by);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1e1a14';
  ctx.textBaseline = 'top';
  let ty = by + padY;
  lines.forEach(line => {
    window.OMICS_I18N.canvasText(ctx,"fillText",line, bx + padX, ty);
    ty += fontSize + lineGap;
  });
  ctx.restore();
}

function drawAmbientActor(actor){
  const prevSmooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  const im = getSprite(actor.img);
  if(!im.complete || !im.width){ ctx.imageSmoothingEnabled = prevSmooth; return; }
  const sx = actor.wx - cameraX;
  const cull = actor.cull || 260;
  if(sx < -cull || sx > canvas.width + cull){ ctx.imageSmoothingEnabled = prevSmooth; return; }
  const frames = actor.frames || 1;
  const fw = Math.floor(im.width / frames);
  const fh = im.height;
  const frame = ambientFrame(actor);
  const baseScale = actor.scale ?? 1;
  const h = actor.height ? actor.height * baseScale : fh * baseScale;
  const w = h * (fw / fh);
  const x = sx - w/2;
  const y = actor.wy - h;

  ctx.save();
  if(actor.shadow !== false){
    ctx.globalAlpha = actor.shadowAlpha ?? 0.13;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(sx, actor.wy - 3, w * (actor.shadowW ?? 0.28), h * (actor.shadowH ?? 0.045), 0, 0, Math.PI*2);
    ctx.fill();
    ctx.globalAlpha = actor.alpha ?? 0.98;
  } else {
    ctx.globalAlpha = actor.alpha ?? 1;
  }
  if(actor.flip){
    ctx.translate(sx, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(im, frame*fw, 0, fw, fh, -w/2, y, w, h);
  } else {
    ctx.drawImage(im, frame*fw, 0, fw, fh, x, y, w, h);
  }
  ctx.restore();
  const speechText = ambientActorSpeechText(actor, frame);
  if(speechText){
    drawAmbientSpeechBubble(actor, sx, x, y, w, h, frame, speechText);
  }
  ctx.imageSmoothingEnabled = prevSmooth;
}

function drawAmbientActors(){
  AMBIENT_ACTORS.forEach(actor => {
    // Actors marked depthSort are drawn with teachers/player in drawDepthSortedCharacters
    // so an animal can appear in front of or behind an NPC based on its ground contact.
    if(actor.depthSort) return;
    drawAmbientActor(actor);
  });
}

function drawStageActor(h){
  const sprite = getSprite(h.spriteImg);
  const x = h.wx - cameraX;
  const y = h.wy + 40;
  const s = h.spriteScale || 0.96;
  const bob = Math.sin(ambientTick * 0.18) * 0.18;
  ctx.save();
  if(sprite.complete && sprite.width >= 4){
    const frames = h.frames || 1;
    const fw = Math.floor(sprite.width / frames), fh = sprite.height;
    const frame = frames <= 1 ? 0 : Math.floor((ambientTick * (h.speed || 0.32)) % frames);
    const hh = 214*s, ww = hh*(fw/fh);
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.ellipse(x, y - 3, ww*0.16, hh*0.035, 0, 0, Math.PI*2); ctx.fill();
    ctx.globalAlpha = 1;
    if(h.flip){
      ctx.translate(x,0);
      ctx.scale(-1,1);
      ctx.drawImage(sprite, frame*fw,0,fw,fh, -ww/2, y-hh+bob, ww, hh);
    } else {
      ctx.drawImage(sprite, frame*fw,0,fw,fh, x-ww/2, y-hh+bob, ww, hh);
    }
  }
  ctx.restore();
}

function drawStageActors(){ STAGE_ACTORS.forEach(drawStageActor); }


function drawSegments(){
  if(STORY.panorama){
    const pano = getBg(STORY.panorama);
    if(pano.complete && pano.naturalWidth){
      const sx = clamp(cameraX, 0, Math.max(0, pano.width - canvas.width));
      ctx.drawImage(pano, sx, 0, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
      return;
    }
  }
  let drew = false;
  if(segmentViewIsIsolated()){
    const idx = currentSegmentIndex();
    const seg = (STORY.segments || [])[idx] || {};
    const bg = getBg(seg.bg);
    if(bg.complete && bg.naturalWidth){
      ctx.save();
      const prevSmooth = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      if(seg.bgFrames && seg.bgFrames > 1){
        const frameCount = Math.max(1, Number(seg.bgFrames) || 1);
        const frameColumns = Math.max(1, Number(seg.bgFrameColumns) || frameCount);
        const frameRows = Math.ceil(frameCount / frameColumns);
        const fps = Math.max(1, Number(seg.bgFps) || 10);
        const frame = Math.floor((performance.now() / 1000) * fps) % frameCount;
        const frameW = bg.naturalWidth / frameColumns;
        const frameH = bg.naturalHeight / frameRows;
        const sx = (frame % frameColumns) * frameW;
        const sy = Math.floor(frame / frameColumns) * frameH;
        ctx.drawImage(bg, sx, sy, frameW, frameH, 0, 0, world.segmentWidth, world.segmentHeight);
      } else {
        ctx.drawImage(bg, 0, 0, world.segmentWidth, world.segmentHeight);
      }
      ctx.imageSmoothingEnabled = prevSmooth;
      ctx.restore();
      return;
    }
  }
  (STORY.segments || []).forEach((seg, idx)=>{
    const rawDx = segmentBaseX(idx) - cameraX;
    if(rawDx > canvas.width || rawDx + world.segmentWidth < 0) return;
    const bg = getBg(seg.bg);
    if(bg.complete && bg.naturalWidth){
      const dx = Math.round(rawDx);
      ctx.save();
      const prevSmooth = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      if(seg.bgFrames && seg.bgFrames > 1){
        const frameCount = Math.max(1, Number(seg.bgFrames) || 1);
        const frameColumns = Math.max(1, Number(seg.bgFrameColumns) || frameCount);
        const frameRows = Math.ceil(frameCount / frameColumns);
        const fps = Math.max(1, Number(seg.bgFps) || 10);
        const frame = Math.floor((performance.now() / 1000) * fps) % frameCount;
        const frameW = bg.naturalWidth / frameColumns;
        const frameH = bg.naturalHeight / frameRows;
        const sx = (frame % frameColumns) * frameW;
        const sy = Math.floor(frame / frameColumns) * frameH;
        ctx.drawImage(
          bg,
          sx,
          sy,
          frameW,
          frameH,
          dx,
          0,
          Math.ceil(world.segmentWidth) + 1,
          world.segmentHeight
        );
      } else {
        ctx.drawImage(bg, dx, 0, Math.ceil(world.segmentWidth) + 1, world.segmentHeight);
      }
      ctx.imageSmoothingEnabled = prevSmooth;
      ctx.restore();
      drew = true;
    }
  });
  if(!drew){
    const g = ctx.createLinearGradient(0,0,0,canvas.height);
    g.addColorStop(0,'#93c5fd');
    g.addColorStop(1,'#92400e');
    ctx.fillStyle=g;
    ctx.fillRect(0,0,canvas.width,canvas.height);
  }
}

function drawSceneGlow(){
  ctx.save();
  const glow = ctx.createLinearGradient(0,0,0,canvas.height);
  glow.addColorStop(0,'rgba(255,240,190,0.08)');
  glow.addColorStop(0.5,'rgba(255,220,140,0.02)');
  glow.addColorStop(1,'rgba(0,0,0,0.00)');
  ctx.fillStyle = glow;
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.restore();
}

function drawDust(){
  ctx.save();
  dust.forEach(p=>{
    const a = clamp(p.life/0.38,0,1)*0.10;
    ctx.fillStyle=`rgba(255,239,200,${a})`;
    ctx.beginPath(); ctx.ellipse(p.x-cameraX,p.y,p.size*1.45,p.size*0.62,0,0,Math.PI*2); ctx.fill();
  });
  ctx.restore();
}



function drawTeacher(h){
  const npc = NPCS[h.npcKey || 'sinbad'] || NPCS.sinbad;
  const sprite = getSprite(h.spriteImg || npc.spriteSheet);
  const x = h.wx - cameraX;
  const y = teacherFootY(h);
  const isCustom = !!h.spriteImg;
  const s = h.spriteScale || 0.96;
  const bob = isCustom ? Math.sin(ambientTick * 0.25) * 0.24 : Math.sin(ambientTick * 1.1) * 2;
  ctx.save();
  if(sprite.complete && sprite.width >= 4){
    const frames = h.frames || 4;
    const fw = Math.floor(sprite.width / frames), fh = sprite.height;
    const frame = isCustom
      ? Math.floor((ambientTick * (h.speed || 0.32)) % frames)
      : [0,0,1,0,0,2,0,0,1,0][Math.floor((ambientTick*0.9)%10)];
    const hh = (h.teacherHeight || 246) * s;
    const ww = hh*(fw/fh);
    const rx = teacherBoundaryRadiusX(h);
    const ry = teacherBoundaryRadiusY(h);
    ctx.globalAlpha = 0.23;
    ctx.fillStyle = 'rgba(11, 22, 38, .90)';
    ctx.beginPath(); ctx.ellipse(x, y - 1, rx, ry, 0, 0, Math.PI*2); ctx.fill();
    ctx.globalAlpha = 0.86;
    ctx.strokeStyle = 'rgba(249, 203, 101, .72)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y - 2, rx, ry, 0, 0, Math.PI*2); ctx.stroke();
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.ellipse(x, y - 3, ww*0.17, hh*0.035, 0, 0, Math.PI*2); ctx.fill();
    ctx.globalAlpha = 1;
    if(h.faceLeft !== false){
      ctx.translate(x, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(sprite, frame*fw,0,fw,fh, -ww/2, y-hh+bob, ww, hh);
    } else {
      ctx.drawImage(sprite, frame*fw,0,fw,fh, x-ww/2, y-hh+bob, ww, hh);
    }
  }
  ctx.restore();
}

function drawHotspots(){
  HOTSPOTS.forEach(h=>{
    const sx = h.wx - cameraX;
    if(sx < -120 || sx > canvas.width+120) return;
    if(h.kind === 'teacher' || h.hideMarker) return;
    ctx.save();
    if(h.kind === 'manual'){
      const pulse = 1 + Math.sin(ambientTick * 3.2) * 0.05;
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.arc(sx, h.wy-24, 28 * pulse, 0, Math.PI*2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#fff7ed';
      ctx.beginPath(); ctx.arc(sx, h.wy-24, 18, 0, Math.PI*2); ctx.fill();
      ctx.strokeStyle = 'rgba(146,64,14,.70)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(sx, h.wy-24, 18, 0, Math.PI*2); ctx.stroke();
      ctx.fillStyle = '#7c2d12';
      ctx.font = '900 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      window.OMICS_I18N.canvasText(ctx,"fillText",'E', sx, h.wy-24);
      ctx.restore();
      return;
    }
    if(h.kind === 'portal'){
      const pulse = 1 + Math.sin(ambientTick * 3.8) * 0.08;
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = 'rgba(168,85,247,.85)';
      ctx.beginPath(); ctx.arc(sx, h.wy-22, 30 * pulse, 0, Math.PI*2); ctx.fill();
      ctx.globalAlpha = 1;
      const grad = ctx.createRadialGradient(sx-5, h.wy-27, 3, sx, h.wy-22, 21);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.55, '#fef3c7');
      grad.addColorStop(1, '#7c3aed');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(sx, h.wy-22, 20, 0, Math.PI*2); ctx.fill();
      ctx.strokeStyle = 'rgba(253,224,71,.88)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(sx, h.wy-22, 20, 0, Math.PI*2); ctx.stroke();
      ctx.fillStyle = '#111827';
      ctx.font = '900 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      window.OMICS_I18N.canvasText(ctx,"fillText",'E', sx, h.wy-22);
      ctx.restore();
      return;
    }
    ctx.fillStyle='rgba(255,255,255,0.78)';
    ctx.beginPath(); ctx.arc(sx, h.wy-18, 11, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle='#111827'; ctx.font='bold 12px sans-serif'; ctx.textAlign='center'; window.OMICS_I18N.canvasText(ctx,"fillText",h.icon, sx, h.wy-13);
    ctx.restore();
  });
}

function drawDepthSortedCharacters(){
  const items=[];
  HOTSPOTS.forEach(h=>{
    if(h.kind !== 'teacher') return;
    const sx = h.wx - cameraX;
    if(sx < -180 || sx > canvas.width + 180) return;
    items.push({y:teacherFootY(h), draw:()=>drawTeacher(h)});
  });
  FOREGROUNDS.forEach(prop => {
    if(!prop || !prop.depthSort) return;
    const x = prop.wx - cameraX;
    const cull = prop.cull || 180;
    if(x < -cull || x > canvas.width + cull) return;
    const sortY = (prop.sortY != null ? prop.sortY : prop.wy) + (prop.sortBias || 0);
    items.push({y: sortY, draw:()=>drawForegroundProp(prop)});
  });
  AMBIENT_ACTORS.forEach(actor => {
    if(!actor || !actor.depthSort) return;
    const sx = actor.wx - cameraX;
    const cull = actor.cull || 260;
    if(sx < -cull || sx > canvas.width + cull) return;
    const sortY = (actor.sortY != null ? actor.sortY : actor.wy) + (actor.sortBias || 0);
    items.push({y: sortY, draw:()=>drawAmbientActor(actor)});
  });
  if(player){
    const py = (player.renderY ?? player.y);
    if(playerSpriteHiddenForCurrentSegment()){
      items.push({y: py + 0.3, draw:()=>drawHiddenPlayerMarker()});
    } else {
      const overlapsTeacher = HOTSPOTS.some(h => h.kind === 'teacher' && Math.abs((h.wx || 0) - player.x) < Math.max(54, teacherBoundaryRadiusX(h)) && Math.abs(teacherFootY(h) - player.y) < 52);
      items.push({y: py + (overlapsTeacher ? 999 : 0.6), draw:()=>drawPlayer()});
    }
  }
  items.sort((a,b)=>a.y-b.y);
  items.forEach(item=>item.draw());
}

function drawForegroundProp(prop){
  const x = prop.wx - cameraX;
  const y = prop.wy;
  const s = prop.scale || 1;
  const cull = prop.cull || 180;
  if(x < -cull || x > canvas.width + cull) return;
  ctx.save();
  function drawPalmFrond(cx, cy, len, ang){
    const ex = cx + Math.cos(ang) * len;
    const ey = cy + Math.sin(ang) * len;
    ctx.strokeStyle = '#14532d';
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(3, len * 0.045);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.quadraticCurveTo(cx + Math.cos(ang) * len * 0.34, cy + Math.sin(ang) * len * 0.08, ex, ey);
    ctx.stroke();
    const leafCount = 7;
    for(let i=1;i<leafCount;i++) {
      const t = i / leafCount;
      const px = cx + (ex - cx) * t;
      const py = cy + (ey - cy) * t;
      const bend = len * 0.18 * (1 - t);
      [-1, 1].forEach(dir=>{
        const la = ang + dir * (0.72 - t * 0.24);
        ctx.lineWidth = Math.max(1.6, len * 0.018 * (1 - t * 0.3));
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(la) * bend, py + Math.sin(la) * bend);
        ctx.stroke();
      });
    }
  }
  switch(prop.type){
    case 'telescope': {
      ctx.fillStyle='rgba(0,0,0,.20)'; ctx.beginPath(); ctx.ellipse(x, y+10, 70*s, 14*s, 0, 0, Math.PI*2); ctx.fill();
      ctx.strokeStyle='#8b5a2b'; ctx.lineWidth=7*s;
      ctx.beginPath(); ctx.moveTo(x-20*s, y-10*s); ctx.lineTo(x-48*s, y+46*s); ctx.moveTo(x+6*s, y-8*s); ctx.lineTo(x-6*s, y+48*s); ctx.moveTo(x+32*s, y-10*s); ctx.lineTo(x+34*s, y+44*s); ctx.stroke();
      ctx.fillStyle='#d4a24c'; fillRR(x-82*s, y-54*s, 120*s, 22*s, 10*s, '#d4a24c');
      fillRR(x+30*s, y-58*s, 22*s, 30*s, 8*s, '#3b82f6');
      break;
    }
    case 'lantern': {
      ctx.fillStyle='#5b3a1a'; fillRR(x-10*s, y-84*s, 14*s, 90*s, 5*s, '#5b3a1a');
      fillRR(x-32*s, y-56*s, 46*s, 56*s, 10*s, '#8a5a2b');
      fillRR(x-24*s, y-48*s, 30*s, 32*s, 8*s, '#fde68a');
      break;
    }
    case 'jarStack': {
      fillRR(x-46*s,y-34*s,34*s,42*s,14*s,'#9a5a2c');
      fillRR(x-10*s,y-48*s,36*s,54*s,15*s,'#b47a3a');
      fillRR(x+18*s,y-28*s,26*s,36*s,13*s,'#7c4b21');
      break;
    }
    case 'palmPot': {
      fillRR(x-22*s,y-10*s,44*s,20*s,8*s,'#8a5a2b');
      ctx.strokeStyle='#166534'; ctx.lineWidth=6*s;
      for(let a=-0.9; a<=0.9; a+=0.45){ ctx.beginPath(); ctx.moveTo(x,y-10*s); ctx.quadraticCurveTo(x+Math.sin(a)*36*s, y-48*s+Math.cos(a)*10*s, x+Math.sin(a)*52*s, y-74*s); ctx.stroke(); }
      break;
    }
    case 'coastalPalm': {
      const sprite = getSprite(prop.img || 'assets/story4/coastal_palm_cluster.png');
      if(!sprite.complete) break;
      const flip = prop.side === 'right' ? -1 : 1;
      const h = 640 * s;
      const w = h * (sprite.naturalWidth / sprite.naturalHeight || 0.75);
      const anchor = (prop.anchor || 182) * (w / (sprite.naturalWidth || 1086));
      const baseY = y + 10*s;
      ctx.translate(x, baseY);
      ctx.scale(flip, 1);

      // V119: keep the palm PNG clean. The image already includes rocks/grass at the base,
      // so do not draw an extra oval shadow, dirt mound, or added grass on top of it.
      const prevPalmSmooth = ctx.imageSmoothingEnabled;
      const prevFilter = ctx.filter;
      ctx.imageSmoothingEnabled = false;
      if(prop.tint === 'story1') ctx.filter = 'saturate(0.82) brightness(0.94)';
      ctx.drawImage(sprite, -anchor, -h, w, h);
      ctx.filter = prevFilter;
      ctx.imageSmoothingEnabled = prevPalmSmooth;
      break;
    }
    case 'archPost': {
      fillRR(x-24*s,y-110*s,48*s,120*s,8*s,'#8c6a42');
      fillRR(x-34*s,y-118*s,68*s,18*s,8*s,'#b88a4f');
      break;
    }
    case 'awning': {
      fillRR(x-60*s, y-46*s, 120*s, 12*s, 4*s, '#7c4b21');
      ctx.beginPath(); ctx.moveTo(x-70*s,y-38*s); ctx.lineTo(x+70*s,y-38*s); ctx.lineTo(x+56*s,y+8*s); ctx.lineTo(x-54*s,y+8*s); ctx.closePath(); ctx.fillStyle='#7c2d12'; ctx.fill();
      ctx.fillStyle='#6d28d9'; for(let i=0;i<5;i++) fillRR(x-52*s+i*22*s, y-8*s, 12*s, 14*s, 3*s, '#6d28d9');
      break;
    }
    case 'image': {
      const sprite = getSprite(prop.img);
      if(!sprite.complete || !sprite.naturalWidth) break;
      const aspect = sprite.naturalWidth / sprite.naturalHeight || 1;
      const h = (prop.height || (sprite.naturalHeight * 0.2)) * s;
      const w = h * aspect;
      const anchorX = (prop.anchorX ?? 0.5) * w;
      const anchorY = (prop.anchorY ?? 1.0) * h;
      const drawX = x - anchorX;
      const drawY = y - anchorY;
      const prevSmooth = ctx.imageSmoothingEnabled;
      const prevAlpha = ctx.globalAlpha;
      if(prop.shadow !== false){
        ctx.globalAlpha = prop.shadowAlpha ?? 0.14;
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.ellipse(x, y - 4*s, w * (prop.shadowW ?? 0.22), h * (prop.shadowH ?? 0.05), 0, 0, Math.PI*2);
        ctx.fill();
      }
      ctx.globalAlpha = prop.alpha ?? 1;
      ctx.imageSmoothingEnabled = prop.smoothing !== false;
      if(prop.flip){
        ctx.translate(x, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(sprite, -w + anchorX, drawY, w, h);
      } else {
        ctx.drawImage(sprite, drawX, drawY, w, h);
      }
      ctx.imageSmoothingEnabled = prevSmooth;
      ctx.globalAlpha = prevAlpha;
      break;
    }
  }
  ctx.restore();
}

function drawForegrounds(){ FOREGROUNDS.forEach(prop => { if(!prop.depthSort) drawForegroundProp(prop); }); }

function drawOccluders(){
  (STORY.segments || []).forEach((seg,idx)=>{
    if(!seg.occluders || !seg.occluders.length) return;
    const bg = getBg(seg.bg);
    if(!bg.complete) return;
    const dx = Math.round(segmentBaseX(idx) - cameraX);
    seg.occluders.forEach(o=>{
      const tx = dx + o.x * world.segmentWidth;
      const ty = o.y * world.segmentHeight;
      const tw = o.w * world.segmentWidth;
      const th = o.h * world.segmentHeight;
      if(tx > canvas.width || tx + tw < 0 || ty > canvas.height || ty + th < 0) return;
      const sx = o.x * bg.width;
      const sy = o.y * bg.height;
      const sw = o.w * bg.width;
      const sh = o.h * bg.height;
      ctx.drawImage(bg, sx, sy, sw, sh, tx, ty, tw, th);
    });
  });
}

function drawPlayerFallback(options = {}){
  if(!player) return;
  const info = heroWalkInfo();
  const s = perspAtY(player.renderY ?? player.y);
  const x = (player.renderX ?? player.x) - cameraX;
  const y = player.renderY ?? player.y;
  const facing = player.facing < 0 ? -1 : 1;
  const fallbackSrc = hero?.portrait || hero?.selectArt || '';
  const fallbackImg = fallbackSrc ? getSprite(fallbackSrc) : null;
  const h = (info.height || 210) * s;

  ctx.save();
  ctx.globalAlpha = 0.15;
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(x, y - 1.2, 20*s, 5.2*s, 0, 0, Math.PI*2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  if(fallbackImg && fallbackImg.complete && fallbackImg.naturalWidth){
    const aspect = fallbackImg.naturalWidth / fallbackImg.naturalHeight || 0.72;
    const drawH = h;
    const drawW = drawH * aspect;
    ctx.globalAlpha = 0.98;
    ctx.drawImage(fallbackImg, -drawW/2, -drawH, drawW, drawH);
  } else {
    // Last-resort canvas silhouette so the selected learner never disappears.
    const drawH = h * 0.92;
    const drawW = drawH * 0.34;
    const grad = ctx.createLinearGradient(0, -drawH, 0, 0);
    grad.addColorStop(0, hero?.accent || '#60a5fa');
    grad.addColorStop(1, '#1e293b');
    ctx.fillStyle = grad;
    ctx.strokeStyle = 'rgba(255,232,168,.78)';
    ctx.lineWidth = Math.max(1.5, 2.2*s);
    ctx.beginPath();
    ctx.ellipse(0, -drawH*0.82, drawW*0.30, drawW*0.30, 0, 0, Math.PI*2);
    ctx.fill();
    ctx.stroke();
    const bx = -drawW*0.35, by = -drawH*0.66, bw = drawW*0.70, bh = drawH*0.58, br = Math.max(6, 10*s);
    ctx.beginPath();
    ctx.moveTo(bx + br, by);
    ctx.lineTo(bx + bw - br, by);
    ctx.quadraticCurveTo(bx + bw, by, bx + bw, by + br);
    ctx.lineTo(bx + bw, by + bh - br);
    ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw - br, by + bh);
    ctx.lineTo(bx + br, by + bh);
    ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - br);
    ctx.lineTo(bx, by + br);
    ctx.quadraticCurveTo(bx, by, bx + br, by);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
  if(!options.skipTag) drawPlayerMobileTag(x, y, s);
}

function drawPlayerMobileTag(x, y, s){
  // On touch devices, a small "You" badge prevents confusion when a teacher and
  // the selected learner stand close together or a browser delays sprite draw.
  if(!isTouchControlDevice() || !player) return;
  ctx.save();
  ctx.font = `${Math.max(11, 13*s)}px system-ui, -apple-system, Segoe UI, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = 'You';
  const w = Math.max(34, window.OMICS_I18N.canvasText(ctx,"measureText",label).width + 18);
  const h = Math.max(18, 20*s);
  const bx = clamp(x - w/2, 6, canvas.width - w - 6);
  const by = clamp(y - (heroWalkInfo().height || 180) * s - 26, 8, canvas.height - h - 8);
  ctx.fillStyle = 'rgba(15,23,42,.82)';
  ctx.strokeStyle = 'rgba(255,232,168,.86)';
  ctx.lineWidth = Math.max(1, 1.5*s);
  if(ctx.roundRect){ ctx.beginPath(); ctx.roundRect(bx, by, w, h, h/2); ctx.fill(); ctx.stroke(); }
  else { ctx.fillRect(bx, by, w, h); ctx.strokeRect(bx, by, w, h); }
  ctx.fillStyle = '#fff7d6';
  ctx.font = `900 ${Math.max(10, 12*s)}px system-ui, -apple-system, Segoe UI, sans-serif`;
  window.OMICS_I18N.canvasText(ctx,"fillText",label, bx + w/2, by + h/2 + 0.5);
  ctx.restore();
}

function drawPlayer(options = {}){
  const info = heroWalkInfo();
  const im = hero?.spriteSet ? getSprite(`assets/sprites/${hero.spriteSet}/sheet.png`) : null;
  if(!spriteReadyForMobileDraw(im)){ drawPlayerFallback(options); return; }
  const pose = sampleWalkPose();
  const totalFrames = hero.frameCount || info.frameCount || 9;
  const fw = Math.floor(im.width / totalFrames);
  const fh = im.height;
  const s = perspAtY(player.renderY ?? player.y);
  const h = info.height*s;
  const w = h * (fw/fh);
  const x = (player.renderX ?? player.x) - cameraX;
  const y = player.renderY ?? player.y;
  const facing = player.facing < 0 ? -1 : 1;
  const baseAlpha = options.forcedAlpha == null ? 1 : clamp(options.forcedAlpha, 0, 1);
  const bob = pose.bob * h;
  const poseDx = (pose.dx || 0) * h * facing;
  const poseDy = (pose.dy || 0) * h;
  const poseSx = pose.sx || 1;
  const poseSy = pose.sy || 1;
  const shadowW = (18.8 * (pose.shadow || 1)) * s;
  const shadowH = 5.2 * s;

  ctx.save();
  ctx.globalAlpha = 0.15;
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(x, y-1.2, shadowW, shadowH, 0, 0, Math.PI*2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(x + poseDx, y + bob + poseDy);
  ctx.rotate((player.lean||0)*0.012 + (pose.rot||0) * facing);
  ctx.scale(facing * poseSx, poseSy);
  const frameA = clamp(pose.frame || 0, 0, totalFrames-1);
  const frameB = clamp(pose.nextFrame || frameA, 0, totalFrames-1);
  const blend = clamp(pose.blend || 0, 0, 1);
  if(blend > 0.01 && frameB !== frameA){
    ctx.globalAlpha = baseAlpha * (1 - blend);
    ctx.drawImage(im, frameA*fw, 0, fw, fh, -w/2, -h, w, h);
    ctx.globalAlpha = baseAlpha * blend;
    ctx.drawImage(im, frameB*fw, 0, fw, fh, -w/2, -h, w, h);
    ctx.globalAlpha = 1;
  } else {
    ctx.globalAlpha = baseAlpha;
    ctx.drawImage(im, frameA*fw, 0, fw, fh, -w/2, -h, w, h);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  if(!options.skipTag) drawPlayerMobileTag(x, y, s);
}


function drawPlayerTouchVisibilityPass(){
  // V2.60: iPad/iPhone/Android safety pass for Story 2. The touch E controls
  // and modal hiding are DOM overlays; they should never decide whether the
  // canvas player is visible. Some mobile browsers intermittently delay the
  // selected hero sprite decode or let nearby teacher depth sorting obscure the
  // learner. Re-draw the learner once, on top of Story 2 scenery only on touch
  // devices, so the main character remains visible without changing desktop.
  if(!player || modalOpen || !isTouchControlDevice() || playerSpriteHiddenForCurrentSegment()) return;
  if(STORY?.id !== 'multiomics-fundamentals') return;
  drawPlayer({skipTag:true, forcedAlpha:0.98});
  const s = perspAtY(player.renderY ?? player.y);
  const x = (player.renderX ?? player.x) - cameraX;
  const y = player.renderY ?? player.y;
  drawPlayerMobileTag(x, y, s);
}

function drawPrompt(){
  if(!player || modalOpen) return;
  const {item,d} = nearestHotspot();
  if(!item || d > 130) return;
  // Ambient animals are hidden bonus interactions. Do not show the large
  // pre-interaction lesson prompt for them; only show their speech bubble
  // after the learner intentionally presses E / taps Interact.
  if(item.kind === 'ambientAnimal') return;
  const sx = item.wx - cameraX;
  const quote = item.quote || '“Come closer: I have a lesson.”';
  const action = item.prompt || 'E Talk';
  const promptLine = isTouchControlDevice() ? `Tap ${hotspotActionVerb(item)} or press E` : hotspotKeyboardPrompt(item);
  const primaryFont = 'bold 16px sans-serif';
  const secondaryFont = 'bold 13px sans-serif';
  const padX = 24;
  const padTop = 16;
  const padBottom = 14;
  const lineGap = 6;
  const blockGap = 8;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const maxBoxWidth = clamp(item.noteWidth || canvas.width * 0.52, 300, 620);
  const innerMaxW = maxBoxWidth - padX*2;
  const quoteLines = wrapCanvasText(quote, innerMaxW, primaryFont);
  const line2 = promptLine;
  const actionLines = wrapCanvasText(line2, innerMaxW, secondaryFont);
  ctx.font = primaryFont;
  const quoteWidths = quoteLines.map(line => window.OMICS_I18N.canvasText(ctx,"measureText",line).width);
  ctx.font = secondaryFont;
  const actionWidths = actionLines.map(line => window.OMICS_I18N.canvasText(ctx,"measureText",line).width);
  const contentW = Math.max(...quoteWidths, ...actionWidths, 180);
  const tw = clamp(contentW + padX*2, 280, maxBoxWidth);
  const quoteLineH = 20;
  const actionLineH = 16;
  const contentH = quoteLines.length * quoteLineH + Math.max(0, quoteLines.length - 1) * lineGap + blockGap + actionLines.length * actionLineH + Math.max(0, actionLines.length - 1) * 4;
  const th = padTop + contentH + padBottom;
  const baseBias = item.noteCenter ? 0 : (player.x >= item.wx ? -104 : 104);
  const bias = baseBias + (item.noteDX || 0);
  const cx = clamp(sx + bias, tw/2 + 14, canvas.width - tw/2 - 14);
  const x = cx - tw/2;
  const lift = item.noteLift ?? 178;
  let yRaw = item.wy - lift;
  if(item.kind === 'teacher'){
    // Keep the approach prompt above the teacher/player silhouettes.
    // Story 5 uses tall custom sprites, so the old fixed lift could land
    // directly over faces when the player approached the lesson stop.
    const teacherScale = item.spriteScale || 0.96;
    const teacherHeight = (item.teacherHeight || 246) * teacherScale;
    const teacherTop = teacherFootY(item) - teacherHeight;
    const safeGap = item.noteGap ?? (STORY?.id === 'cancer-biology' ? 18 : 12);
    const safeAboveTeacherY = teacherTop - th - safeGap;
    if(Number.isFinite(safeAboveTeacherY)){
      yRaw = Math.min(yRaw, safeAboveTeacherY);
    }
  }
  const y = clamp(yRaw + (item.noteDY || 0), 16, canvas.height - th - 18);
  fillRR(x, y, tw, th, 20, 'rgba(255,255,255,.97)');
  strokeRR(x, y, tw, th, 20, 'rgba(37,99,235,.42)', 2);
  ctx.fillStyle = '#0f172a';
  ctx.font = primaryFont;
  let cy = y + padTop + quoteLineH/2;
  quoteLines.forEach(line => {
    window.OMICS_I18N.canvasText(ctx,"fillText",line, cx, cy);
    cy += quoteLineH + lineGap;
  });
  cy += blockGap - lineGap;
  ctx.fillStyle = '#1e3a8a';
  ctx.font = secondaryFont;
  actionLines.forEach(line => {
    window.OMICS_I18N.canvasText(ctx,"fillText",line, cx, cy + actionLineH/2);
    cy += actionLineH + 4;
  });
  ctx.restore();
}

function drawControlCoach(){
  const msg = controlCoachMessage();
  if(!msg) return;

  const isBoth = msg.keys === 'both';
  const hasKeys = !!msg.keys;
  const w = Math.min(isBoth ? 500 : 430, Math.max(360, canvas.width - 36));
  const h = isBoth ? 112 : 96;
  const x = clamp(canvas.width / 2 - w / 2, 18, canvas.width - w - 18);
  const y = canvas.height - h - 22;

  const keyColumnW = isBoth ? 238 : hasKeys ? 142 : 0;
  const textX = x + 18;
  const textMaxW = Math.max(150, w - keyColumnW - 34);

  ctx.save();

  fillRR(x, y, w, h, 22, 'rgba(255,255,255,.97)');
  strokeRR(
    x,
    y,
    w,
    h,
    22,
    msg.kind === 'warn' ? 'rgba(234,88,12,.58)' : 'rgba(37,99,235,.42)',
    2
  );

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  const titleFont = '1000 15px sans-serif';
  ctx.fillStyle = msg.kind === 'warn' ? '#9a3412' : '#1e3a8a';
  ctx.font = titleFont;
  const titleLine = wrapCanvasText(msg.title, textMaxW, titleFont)[0] || msg.title;
  window.OMICS_I18N.canvasText(ctx,"fillText",titleLine, textX, y + 16);

  const bodyFont = '800 12.5px sans-serif';
  ctx.fillStyle = '#334155';
  ctx.font = bodyFont;
  wrapCanvasText(msg.body, textMaxW, bodyFont).slice(0, 2).forEach((line, i) => {
    window.OMICS_I18N.canvasText(ctx,"fillText",line, textX, y + 42 + i * 17);
  });

  if(msg.keys === 'both'){
    const arrowX = x + w - 236;
    const wasdX = x + w - 112;
    drawControlKeyCluster('arrow', arrowX, y + 20);

    ctx.fillStyle = '#64748b';
    ctx.font = '900 12px sans-serif';
    ctx.textAlign = 'center';
    window.OMICS_I18N.canvasText(ctx,"fillText",'or', x + w - 122, y + 58);

    drawControlKeyCluster('wasd', wasdX, y + 20);
  } else if(msg.keys === 'e'){
    drawControlKeyCap('E', x + w - 76, y + 32, 42, 34);
  } else if(msg.keys === 'down'){
    drawControlKeyCap('↓', x + w - 116, y + 32, 36, 34);

    ctx.fillStyle = '#64748b';
    ctx.font = '900 12px sans-serif';
    ctx.textAlign = 'center';
    window.OMICS_I18N.canvasText(ctx,"fillText",'or', x + w - 64, y + 50);

    drawControlKeyCap('S', x + w - 48, y + 32, 36, 34);
  } else if(msg.keys === 'arrow'){
    drawControlKeyCluster('arrow', x + w - 126, y + 20);
  }

  ctx.restore();
}

function drawTitleOverlay(){
  const seg = currentSegment();
  const title = `${STORY.short}: ${seg.label}`;
  const sub = seg.subtitle;
  const boxW = Math.min(760, canvas.width-36);
  fillRR(18,18,boxW,68,16,'rgba(255,255,255,.90)');
  strokeRR(18,18,boxW,68,16,'rgba(245,158,11,.24)',2);
  ctx.fillStyle='#0f172a'; ctx.font='bold 20px sans-serif'; window.OMICS_I18N.canvasText(ctx,"fillText",title, 34, 46);
  ctx.fillStyle='#475569'; ctx.font='bold 12px sans-serif';
  let txt=sub; while(window.OMICS_I18N.canvasText(ctx,"measureText",txt).width > boxW-34 && txt.length>12) txt=txt.slice(0,-2); if(txt!==sub) txt+='…';
  window.OMICS_I18N.canvasText(ctx,"fillText",txt, 34, 67);
}

function draw(){
  if(state !== 'game' || !player) return;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  drawSegments();
  drawSceneGlow();
  drawAmbientActors();
  drawStageActors();
  drawHotspots();
  drawDust();
  drawDepthSortedCharacters();
  drawForegrounds();
  drawPlayerTouchVisibilityPass();
  drawPrompt();
  drawTitleOverlay();
  drawControlCoach();
}

function loop(ts){
  const dt = Math.min(0.05, ((ts-lastTs)||16)/1000);
  lastTs = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}


function setVirtualKey(key, isDown){
  if(!key) return;
  keys[key] = !!isDown;
}
function clearVirtualKeys(){
  ['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' '].forEach(k => { keys[k] = false; });
  document.querySelectorAll('.mobileBtn.active').forEach(btn => btn.classList.remove('active'));
}
function stopControlEvent(ev){
  if(!ev) return;
  if(ev.cancelable) ev.preventDefault();
  ev.stopPropagation();
}
function initMobileControls(){
  const panel = $('mobileControls');
  if(!panel || panel.dataset.bound === 'true') return;
  panel.dataset.bound = 'true';
  panel.setAttribute('aria-hidden', 'false');

  // Keep the phone Menu key in the same action stack as Talk/Learn/Interact.
  // This also repairs older deployed HTML where the Menu button was appended as
  // a direct child of #mobileControls, which made it wrap under the arrow keys.
  let actionStack = panel.querySelector('.mobileActionStack');
  const interactControl = panel.querySelector('[data-action="interact"]');
  if(!actionStack){
    actionStack = document.createElement('div');
    actionStack.className = 'mobileActionStack';
    actionStack.setAttribute('aria-label', window.OMICS_I18N.text('Action and menu controls'));
    if(interactControl && interactControl.parentNode === panel){
      panel.insertBefore(actionStack, interactControl);
      actionStack.appendChild(interactControl);
    } else {
      panel.appendChild(actionStack);
    }
  }
  if(interactControl && interactControl.parentElement !== actionStack){
    actionStack.insertBefore(interactControl, actionStack.firstChild);
  }
  let menuControl = panel.querySelector('[data-action="menu"]');
  if(!menuControl){
    menuControl = document.createElement('button');
    menuControl.type = 'button';
    menuControl.className = 'mobileMenuToggle';
    menuControl.id = 'mobileMenuToggle';
    menuControl.dataset.action = 'menu';
    menuControl.setAttribute('aria-controls', 'mobileUtilityMenu');
    menuControl.setAttribute('aria-expanded', 'false');
    menuControl.innerHTML = window.OMICS_I18N.html('<span>Menu</span><small>Journal</small>');
  }
  if(menuControl.parentElement !== actionStack){
    actionStack.appendChild(menuControl);
  }
  panel.addEventListener('contextmenu', stopControlEvent);

  const usePointerEvents = !!window.PointerEvent;
  const activePointers = new Map();

  panel.querySelectorAll('[data-key]').forEach(btn=>{
    const key = btn.dataset.key;
    const press = ev => {
      stopControlEvent(ev);
      if(modalOpen || document.body.classList.contains('modalOpen')) return;
      const pointerId = ev.pointerId ?? ev.identifier ?? 'touch';
      activePointers.set(pointerId, key);
      try { if(ev.pointerId != null && btn.setPointerCapture) btn.setPointerCapture(ev.pointerId); } catch(e) {}
      btn.classList.add('active');
      setVirtualKey(key, true);
      unlockMusicFromGesture();
      try { canvas.focus({preventScroll:true}); } catch(e) { canvas.focus(); }
    };
    const release = ev => {
      stopControlEvent(ev);
      const pointerId = ev.pointerId ?? ev.identifier ?? 'touch';
      activePointers.delete(pointerId);
      btn.classList.remove('active');
      setVirtualKey(key, false);
    };
    if(usePointerEvents){
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('lostpointercapture', release);
      btn.addEventListener('pointerleave', ev => { if(ev.buttons === 0) release(ev); });
    } else {
      btn.addEventListener('touchstart', press, {passive:false});
      btn.addEventListener('touchend', release, {passive:false});
      btn.addEventListener('touchcancel', release, {passive:false});
      btn.addEventListener('mousedown', press);
      btn.addEventListener('mouseup', release);
      btn.addEventListener('mouseleave', release);
    }
  });

  const interactBtn = panel.querySelector('[data-action="interact"]');
  if(interactBtn){
    let lastInteractAt = 0;
    const markInteractActive = ev => {
      stopControlEvent(ev);
      if(modalOpen || document.body.classList.contains('modalOpen')) return;
      interactBtn.classList.add('active');
      unlockMusicFromGesture();
      focusGameplayCanvas();
    };
    const clearInteractActive = ev => {
      stopControlEvent(ev);
      interactBtn.classList.remove('active');
    };
    const doInteract = ev => {
      stopControlEvent(ev);
      interactBtn.classList.remove('active');
      if(modalOpen || document.body.classList.contains('modalOpen')) return;
      const now = performance.now ? performance.now() : Date.now();
      if(now - lastInteractAt < 320) return;
      lastInteractAt = now;
      unlockMusicFromGesture();
      focusGameplayCanvas();
      interact();
    };
    if(usePointerEvents){
      interactBtn.addEventListener('pointerdown', markInteractActive);
      interactBtn.addEventListener('pointerup', doInteract);
      interactBtn.addEventListener('pointercancel', clearInteractActive);
      interactBtn.addEventListener('pointerleave', ev => { if(ev.buttons === 0) clearInteractActive(ev); });
    } else {
      interactBtn.addEventListener('touchstart', markInteractActive, {passive:false});
      interactBtn.addEventListener('touchend', doInteract, {passive:false});
      interactBtn.addEventListener('touchcancel', clearInteractActive, {passive:false});
      interactBtn.addEventListener('click', doInteract);
    }
  }

  const menuBtn = panel.querySelector('[data-action="menu"]');
  const mobileMenu = $('mobileUtilityMenu');
  if(menuBtn && mobileMenu && menuBtn.dataset.bound !== 'true'){
    menuBtn.dataset.bound = 'true';
    const toggleMenu = ev => {
      stopControlEvent(ev);
      if(modalOpen || document.body.classList.contains('modalOpen')) return;
      configureResponsiveActionLayout();
      if(!document.body.classList.contains('phoneCompactControls')) return;
      mobileMenu.open = !mobileMenu.open;
      syncMobileUtilityMenuState();
      focusGameplayCanvas();
    };
    if(usePointerEvents){
      menuBtn.addEventListener('pointerup', toggleMenu);
      menuBtn.addEventListener('pointercancel', stopControlEvent);
    } else {
      menuBtn.addEventListener('touchend', toggleMenu, {passive:false});
      menuBtn.addEventListener('click', toggleMenu);
    }
    mobileMenu.addEventListener('toggle', syncMobileUtilityMenuState);
  }

  window.addEventListener('pointerup', clearVirtualKeys);
  window.addEventListener('pointercancel', clearVirtualKeys);
  window.addEventListener('touchend', clearVirtualKeys, {passive:true});
  window.addEventListener('touchcancel', clearVirtualKeys, {passive:true});
  window.addEventListener('blur', clearVirtualKeys);
  document.addEventListener('visibilitychange', () => { if(document.hidden) clearVirtualKeys(); });
}


document.addEventListener('click', e=>{
  const actionEl = e.target.closest && e.target.closest('[data-action="meet-sultan"]');
  if(actionEl){
    e.preventDefault();
    window.meetSultan();
  }
});

function isTextEntryTarget(target){
  if(!target) return false;
  const el = target.closest ? target.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]') : null;
  return !!el;
}

window.addEventListener('keydown', e=>{
  if(isTextEntryTarget(e.target)) return;
  if(e.key === 'Escape' && gameFocusActive()){
    e.preventDefault();
    exitGameFocusMode();
    return;
  }
  if(handleObjectiveScrollKey(e)) return;
  const k=e.key.toLowerCase();
  if(['arrowup','arrowdown','arrowleft','arrowright',' ','w','a','s','d','e'].includes(k)) e.preventDefault();
  keys[k]=true;
  if(k==='e') interact();
});
window.addEventListener('keyup', e=>{ if(isTextEntryTarget(e.target)) return; const k=e.key.toLowerCase(); if(['arrowup','arrowdown','arrowleft','arrowright',' ','w','a','s','d','e'].includes(k)) e.preventDefault(); keys[k]=false; });
window.addEventListener('blur', ()=>Object.keys(keys).forEach(k=>keys[k]=false));
window.addEventListener('resize', ()=>{ reconcileGameFocusMode(); scheduleMenuFit(); scheduleGameplayFit(); });
window.addEventListener('orientationchange', ()=>{ updateInputModeClasses(); reconcileGameFocusMode(); scheduleMenuFit(); scheduleGameplayFit(); setTimeout(()=>{ reconcileGameFocusMode(); scheduleMenuFit(); scheduleGameplayFit(); }, 320); });
if(window.visualViewport){
  window.visualViewport.addEventListener('resize', ()=>{ reconcileGameFocusMode(); scheduleMenuFit(); scheduleGameplayFit(); });
  window.visualViewport.addEventListener('scroll', ()=>{ scheduleMenuFit(); scheduleGameplayFit(); });
}
document.addEventListener('fullscreenchange', ()=>{
  if(gameFocusModeNative && !document.fullscreenElement){
    gameFocusModeNative = false;
    if(gameFocusActive()) applyGameFocusMode(false);
  }
  updateGameFocusButton();
});
const gameFocusBtn = $('gameFocusToggle');
if(gameFocusBtn){
  gameFocusBtn.addEventListener('click', ev=>{
    ev.preventDefault();
    ev.stopPropagation();
    toggleGameFocusMode();
  });
}
updateInputModeClasses();
updateGameFocusButton();
canvas.addEventListener('click', ()=>canvas.focus());
canvas.addEventListener('touchstart', ()=>{ try { canvas.focus({preventScroll:true}); } catch(e) { canvas.focus(); } }, {passive:true});
canvas.setAttribute('tabindex','0');

if($('prev')) $('prev').onclick = ()=>{
  const roster = orderedMenuHeroes();
  heroIndex = (heroIndex-1+roster.length)%roster.length;
  if(!heroAvailableForStory(roster[heroIndex], STORY)){
    const available = availableHeroes();
    const fallback = available[available.length-1] || roster[heroIndex];
    heroIndex = Math.max(0, roster.findIndex(h=>h.id===fallback.id));
  }
  updateSelect();
};
if($('next')) $('next').onclick = ()=>{
  const roster = orderedMenuHeroes();
  heroIndex = (heroIndex+1)%roster.length;
  if(!heroAvailableForStory(roster[heroIndex], STORY)){
    const fallback = availableHeroes()[0] || roster[heroIndex];
    heroIndex = Math.max(0, roster.findIndex(h=>h.id===fallback.id));
  }
  updateSelect();
};
if($('start')) $('start').onclick = async ()=>{
  const mode = $('start')?.dataset.mode === 'review' ? 'review' : 'play';
  try {
    await startGame({mode});
  } catch(err){
    console.error('startGame failed', err);
    setFeedback(`Could not open this story: ${err?.message || err || 'unknown error'}`);
    hideStoryPreloadOverlay?.();
    storyPreloadBusy = false;
  }
};
if($('talk')) $('talk').onclick = interact;
if($('journal')) $('journal').onclick = openJournal;
if($('selectMenuBtn')) $('selectMenuBtn').onclick = returnToSelectionMenu;
if($('mapBtn')) $('mapBtn').onclick = restartStoryAtBeginningKeepStatus;
if($('roomPuzzle')) $('roomPuzzle').onclick = ()=>window.storyHint();
if($('changeStory')) $('changeStory').onclick = ()=>showScreen('select');
if($('menuBack')) $('menuBack').onclick = ()=>location.reload();
if($('menuHowToPlay')) $('menuHowToPlay').onclick = ()=>{
  const modalEl = $('modal');
  modalEl.classList.remove('caseModal','offerModal','teachModal','dialoguePosterModal','storyStartModal','alarmMode','tourModal','lessonModal','oceanLessonModal');
  modalEl.classList.add('gameManualModal');
  modal('How to play', '', menuHowToPlayHtml(), '<button class="btn primary" onclick="closeModal()">Got it</button>', {icon:'🤠'});
};


/* V1.4 usability fixes: scaffold stops, animated visuals, Sultan prerequisite gate, mobile controls inside game box */
(function applyV14LessonAndMobileFixes(){
  const oldShowLessonPage = window.showLessonPage;
  function scaffoldTotal(){
    const lesson = lessonForId(activeLessonId);
    const deck = getRichScaffoldDeck(lesson);
    return (deck || lesson.scaffold || []).length || 1;
  }
  function updateScaffoldNavState(){
    const total = scaffoldTotal();
    document.querySelectorAll('.scaffoldControls button').forEach(btn=>{
      const txt = (window.OMICS_I18N.sourceText(btn) || '').toLowerCase();
      if(txt.includes('previous')){
        btn.disabled = activeSlideIndex <= 0;
        btn.classList.toggle('disabled', activeSlideIndex <= 0);
      }
      if(txt.includes('next')){
        const atEnd = activeSlideIndex >= total - 1;
        btn.disabled = atEnd;
        btn.classList.toggle('disabled', atEnd);
        window.OMICS_I18N.setText(btn,'Next step ▶');
      }
    });
  }
  window.nextScaffoldSlide = function(){
    const total = scaffoldTotal();
    activeSlideIndex = Math.min(activeSlideIndex + 1, total - 1);
    renderScaffoldSlide();
    updateScaffoldNavState();
  };
  window.prevScaffoldSlide = function(){
    activeSlideIndex = Math.max(activeSlideIndex - 1, 0);
    renderScaffoldSlide();
    updateScaffoldNavState();
  };
  window.showLessonPage = function(page){
    oldShowLessonPage(page);
    if(page === 'story') setTimeout(updateScaffoldNavState, 80);
  };

  const oldPlayLessonViz = window.playLessonViz;
  window.playLessonViz = function(){
    window.showLessonPage('visual');
    const playBtn = Array.from(document.querySelectorAll('#lessonPage_visual .btn')).find(b=>(window.OMICS_I18N.sourceText(b) || '').toLowerCase().includes('visual'));
    if(playBtn) window.OMICS_I18N.setText(playBtn,'Playing…');
    oldPlayLessonViz();
    setTimeout(()=>{ if(playBtn) window.OMICS_I18N.setText(playBtn,'Replay visual'); }, 3200);
  };

  const oldDrawLessonViz = drawLessonViz;
  drawLessonViz = function(kind,t){
    const cv = $('lessonViz');
    if(!cv) return oldDrawLessonViz(kind,t);
    const c = cv.getContext('2d');
    const clear = ()=>{ c.clearRect(0,0,640,320); c.fillStyle='#f8fafc'; c.fillRect(0,0,640,320); c.font='bold 14px sans-serif'; c.fillStyle='#0f172a'; c.strokeStyle='#cbd5e1'; c.lineWidth=2; };
    const roundRect = (x,y,w,h,r,fill,stroke)=>{ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); if(fill){ c.fillStyle=fill; c.fill(); } if(stroke){ c.strokeStyle=stroke; c.stroke(); } };
    if(kind === 'central_tendency'){
      clear();
      window.OMICS_I18N.canvasText(c,"fillText",'Central tendency: three ways to describe the center', 145, 28);
      const vals=[0,1,2,3,4,5,5,5,7,8]; const x0=70, y=150, gap=50;
      const phase = Math.min(4, Math.floor(t/36));
      c.fillStyle='#334155'; c.font='bold 12px sans-serif';
      window.OMICS_I18N.canvasText(c,"fillText",'Data values', 62, 70);
      vals.forEach((v,i)=>{ const show = phase >= 0; if(!show) return; c.fillStyle=v===5?'#22c55e':'#60a5fa'; c.beginPath(); c.arc(x0+i*gap,y-v*7,10,0,Math.PI*2); c.fill(); c.fillStyle='#0f172a'; window.OMICS_I18N.canvasText(c,"fillText",String(v),x0+i*gap-5,y+26); });
      if(phase>=1){ c.strokeStyle='#f59e0b'; c.lineWidth=4; c.beginPath(); c.moveTo(40,145-4*7); c.lineTo(590,145-4*7); c.stroke(); c.fillStyle='#92400e'; window.OMICS_I18N.canvasText(c,"fillText",'Mean = balance line', 246, 105); }
      if(phase>=2){ c.fillStyle='#1e3a8a'; roundRect(202,238,232,30,12,'#dbeafe','#93c5fd'); window.OMICS_I18N.canvasText(c,"fillText",'Median = middle value', 244, 258); }
      if(phase>=3){ c.fillStyle='#166534'; roundRect(202,276,232,30,12,'#dcfce7','#86efac'); window.OMICS_I18N.canvasText(c,"fillText",'Mode = most frequent value', 232, 296); }
      c.fillStyle='#475569'; c.font='bold 12px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",['Collect values','Find the mean','Find the median','Find the mode','Replay the idea'][phase] || 'Replay the idea', 248, 70);
      return;
    }
    if(kind === 'correlation_heatmap'){
      clear();
      window.OMICS_I18N.canvasText(c,"fillText",'Correlation heatmap: which variables move together?', 150, 28);
      const labels=['Age','Chol','Max HR','Risk']; const vals=[[1,.35,-.2,.4],[.35,1,-.25,.55],[-.2,-.25,1,-.35],[.4,.55,-.35,1]]; const x0=170,y0=64,cell=52;
      labels.forEach((l,i)=>{ c.fillStyle='#0f172a'; c.font='bold 11px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",l,x0+i*cell+7,y0-12); window.OMICS_I18N.canvasText(c,"fillText",l,x0-58,y0+i*cell+31); });
      const active = Math.floor(t/18)%16;
      for(let r=0;r<4;r++) for(let col=0;col<4;col++){
        const idx = r*4+col; const v=Math.abs(vals[r][col]); const b=235-Math.round(v*160);
        c.fillStyle=`rgb(${b},${Math.min(255,b+15)},255)`; c.fillRect(x0+col*cell,y0+r*cell,cell-6,cell-6);
        if(idx === active){ c.strokeStyle='#f59e0b'; c.lineWidth=4; c.strokeRect(x0+col*cell+1,y0+r*cell+1,cell-8,cell-8); }
        c.fillStyle=v>.6?'#fff':'#0f172a'; c.font='bold 11px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",vals[r][col].toFixed(2),x0+col*cell+12,y0+r*cell+29);
      }
      c.fillStyle='#1e3a8a'; c.font='bold 12px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",'Darker cells show stronger relationships. Correlation is not causation.', 96, 302);
      return;
    }
    if(kind === 'gene_heatmap'){
      clear();
      window.OMICS_I18N.canvasText(c,"fillText",'Gene-expression heatmap: rows, columns, and color', 146, 28);
      const rows=8, cols=10, x0=130, y0=62, cell=34; const sweep = Math.floor(t/14)%cols;
      for(let r=0;r<rows;r++) for(let col=0;col<cols;col++){ const up=(r<3&&col>5)||(r>5&&col<4); const down=(r>=3&&r<6&&col>5); c.fillStyle=up?'#22c55e':down?'#ef4444':'#facc15'; c.fillRect(x0+col*cell,y0+r*23,cell-4,19); if(col===sweep){ c.strokeStyle='#0f172a'; c.lineWidth=2; c.strokeRect(x0+col*cell-1,y0+r*23-1,cell-2,21); } }
      c.fillStyle='#334155'; c.font='bold 12px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",'genes',75,150); window.OMICS_I18N.canvasText(c,"fillText",'samples / conditions',248,285); c.fillStyle='#166534'; window.OMICS_I18N.canvasText(c,"fillText",'green = higher',492,105); c.fillStyle='#b91c1c'; window.OMICS_I18N.canvasText(c,"fillText",'red = lower',492,135); c.fillStyle='#92400e'; window.OMICS_I18N.canvasText(c,"fillText",'yellow = unchanged',492,165);
      return;
    }
    if(kind === 'umap'){
      clear();
      window.OMICS_I18N.canvasText(c,"fillText",'UMAP: neighborhoods, not literal axes', 185, 28);
      c.strokeStyle='rgba(100,116,139,.28)'; c.beginPath(); c.moveTo(70,270); c.lineTo(585,270); c.moveTo(80,275); c.lineTo(80,55); c.stroke();
      const clusters = [[180,130,'#22c55e','cluster A'],[365,110,'#3b82f6','cluster B'],[310,222,'#a855f7','cluster C'],[500,190,'#f97316','cluster D']];
      clusters.forEach(([cx,cy,col,label],ci)=>{ for(let i=0;i<22;i++){ const jitter = Math.sin((t+i*7+ci*15)/45)*3; const x = cx + Math.sin(i*1.9)*36 + jitter; const y = cy + Math.cos(i*1.4)*24 + Math.cos((t+i)/40)*2; c.fillStyle = col; c.beginPath(); c.arc(x,y,4,0,Math.PI*2); c.fill(); } c.fillStyle='#0f172a'; c.font='bold 12px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",label,cx-28,cy-38); });
      c.fillStyle='#64748b'; c.font='bold 12px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",'Nearby dots are similar; labels need marker genes and metadata.', 128, 304);
      return;
    }
    oldDrawLessonViz(kind,t);
  };

  function requiredLessonIdsBeforeSultan(){
    const finalId = STORY.finalLessonId || 'sultan_finale';
    return storyLessonOrder().filter(id => id !== finalId);
  }
  function missingLessonsBeforeSultan(){
    return requiredLessonIdsBeforeSultan().filter(id => !storyState.lessonPassed.has(id));
  }
  const oldOpenSultanGateIntro = openSultanGateIntro;
  openSultanGateIntro = function(){
    const missing = missingLessonsBeforeSultan();
    if(missing.length){
      playStory1GuardBlockedSound();
      const nextId = missing[0];
      const nextLesson = lessonForId(nextId);
      modal(
        'Guard: badges first',
        `The Grand Hall guard blocks the doorway. Sultan Rafiq will only meet explorers who have earned every teacher checkmark first.`,
        `<div class="lessonBodyText"><b>Still needed:</b> ${missing.map(id=>lessonForId(id).teacher || lessonForId(id).title).join(', ')}</div><div class="lessonSummary"><b>Next stop:</b> ${nextLesson.title}</div>`,
        `<button class="btn primary" onclick="window.closeModal()">Return to the route</button>`,
        {icon:'🛡️'}
      );
      setFeedback(`The guard says: earn all teacher checkmarks before meeting Sultan. Next: ${nextLesson.title}.`);
      return;
    }
    oldOpenSultanGateIntro();
  };

  const oldInitMobileControls = initMobileControls;
  initMobileControls = function(){
    oldInitMobileControls();
    const shell = document.querySelector('.gameShell');
    const panel = $('mobileControls');
    if(shell && panel && panel.parentElement !== shell){
      shell.appendChild(panel);
    }
  };
})();

initMusicControls();
initMobileControls();
initTeamMailbox();
loadOpsStatus({silent:true});
// No production operations polling in the local edition.
configureResponsiveActionLayout();
window.addEventListener('resize', ()=>{
  configureResponsiveActionLayout();
  applyPhoneMusicPolicy();
  updateMusicButton();
});
if(window.visualViewport){
  window.visualViewport.addEventListener('resize', ()=>{
    configureResponsiveActionLayout();
    applyPhoneMusicPolicy();
    updateMusicButton();
  });
}
window.addEventListener('orientationchange', ()=>setTimeout(()=>{
  configureResponsiveActionLayout();
  applyPhoneMusicPolicy();
  updateMusicButton();
}, 120));
window.addEventListener('omics-auth-login', ev=>{
  SERVER_STORY_PROGRESS_CACHE.clear();
  const ids = ev.detail?.storyIds || [ev.detail?.storyId].filter(Boolean);
  if(ids.length){ selectStory(ids[0]); }
  buildStoryCards(); updateStoryCards();
  hydrateServerStoryProgressForMenu(true);
  renderTeamMailboxButton();
  loadOpsStatus({silent:true});
});
window.addEventListener('omics-auth-refresh', ()=>{
  SERVER_STORY_PROGRESS_CACHE.clear();
  hydrateServerStoryProgressForMenu(true);
  renderTeamMailboxButton();
  loadOpsStatus({silent:true});
});
window.addEventListener('storage', renderTeamMailboxButton);
setInterval(()=>{
  if(state === 'game' && player && window.OMICS_AUTH?.token?.()){
    saveProgressEvent('heartbeat');
  }
}, 30000);
window.addEventListener('pagehide', ()=>{
  if(state === 'game' && window.OMICS_AUTH?.token?.()){
    try { window.OMICS_AUTH.sendProgress(authProgressPayload('page_hidden')); } catch(e) {}
  }
});
{
  let lastMusicToggleAt = 0;
  const handleMusicToggle = ev => {
    if(ev){ ev.preventDefault(); ev.stopPropagation(); }
    const now = performance.now ? performance.now() : Date.now();
    if(now - lastMusicToggleAt < 260) return;
    lastMusicToggleAt = now;
    toggleBackgroundMusic();
  };
  ['musicToggle','menuMuteToggle'].forEach(id=>{
    const musicBtn = $(id);
    if(musicBtn && musicBtn.dataset.musicToggleReady !== '1'){
      musicBtn.dataset.musicToggleReady = '1';
      musicBtn.addEventListener('click', handleMusicToggle);
    }
  });
}
window.addEventListener('DOMContentLoaded', ()=>setTimeout(attemptAutoplayFromZero, 40));
window.addEventListener('load', ()=>setTimeout(attemptAutoplayFromZero, 80));
setTimeout(attemptAutoplayFromZero, 40);
window.addEventListener('pointerdown', unlockMusicFromGesture, {once:true});
window.addEventListener('keydown', unlockMusicFromGesture, {once:true});
// iPad Safari/Chrome sometimes does not unlock media from pointerdown alone.
// Add touch-gesture unlocks for tablet-sized touch viewports only; phones stay muted
// by their existing phone policy, and PC continues to use pointer/key unlock.
window.addEventListener('touchstart', unlockTabletMusicFromGesture, {once:true, passive:true});
window.addEventListener('touchend', unlockTabletMusicFromGesture, {once:true, passive:true});
updateMusicButton();
renderTeamMailboxButton();
if(authEnabled() && authLoggedIn()){ const ids = authAllowedStoryIds(); if(ids.length && !authStoryAllowed(STORY.id)) STORY = storyById(ids[0]); }
buildStoryCards();
buildRosterCards();
updateSelect();
updateStoryCards();
hydrateServerStoryProgressForMenu(false);
showScreen('select');
requestAnimationFrame(loop);


setInterval(()=>{if(state==='game'&&player)saveLocalStoryProgressSnapshot(authProgressPayload('local_position'));},5000);
window.addEventListener('pagehide',()=>{if(state==='game'&&player)saveLocalStoryProgressSnapshot(authProgressPayload('local_position'));});
})();

/* Legacy patch block lives outside the core closure and cannot access private lesson functions.
   It was already aborting at runtime before these teacher polish patches could run, so it is
   disabled here and the Rafiq teacher visual is patched in the active renderer above. */
if(false){

/* V1.5 fixes: richer visual animations, safer resume, Sultan gate polish, and no scaffold looping */
(function applyV15Story1Polish(){
  function clampV15(value, min, max){ return Math.max(min, Math.min(max, value)); }

  // Make progress restoration report success and avoid overwriting a saved position with a fresh start event.
  const previousApplyResumeState = applyResumeState;
  applyResumeState = async function(storyId){
    if(!window.OMICS_AUTH?.token?.() || !storyId) return false;
    try{
      const beforeScore = storyState.lessonScore || 0;
      const beforeCount = storyState.lessonPassed?.size || 0;
      await previousApplyResumeState(storyId);
      const progress = await window.OMICS_AUTH.getProgress(storyId);
      if(progress){
        updateHud();
        updateObjectiveCard();
        renderProgress();
        const restoredSomething = !!(progress.player || progress.lastCheckpointId || (progress.completedLessons||[]).length || progress.lessonScore || progress.status === 'completed');
        if(restoredSomething){
          saveProgressEvent('story_resumed', {restored:true, previousScore:beforeScore, previousLessons:beforeCount});
          return true;
        }
      }
    }catch(err){ console.warn('resume v1.5 failed', err); }
    return false;
  };

  const previousStartGame = startGame;
  startGame = async function(options={}){
    await previousStartGame(options);
    // Previous implementation may have written story_started before resume. Restore again immediately after the modal opens
    // so the playable position and UI reflect the most recent saved state.
    setTimeout(async ()=>{
      if(state !== 'game' || !STORY?.id || !player || !window.OMICS_AUTH?.token?.()) return;
      const resumed = await applyResumeState(STORY.id);
      if(!resumed) saveProgressEvent('story_started');
    }, 650);
  };
  window.startGame = startGame;

  function drawBadge(c, text, x=18, y=292){
    c.save();
    c.font = 'bold 12px sans-serif';
    const w = Math.min(540, window.OMICS_I18N.canvasText(c,"measureText",text).width + 24);
    c.fillStyle = 'rgba(15,23,42,.78)';
    if(c.roundRect){ c.beginPath(); c.roundRect(x, y-22, w, 30, 14); c.fill(); }
    else { c.fillRect(x, y-22, w, 30); }
    c.fillStyle = '#fff7ed';
    window.OMICS_I18N.canvasText(c,"fillText",text, x+12, y-2);
    c.restore();
  }

  const previousDrawLessonVizV15 = drawLessonViz;
  drawLessonViz = function(kind, t){
    const cv = $('lessonViz');
    if(!cv) return previousDrawLessonVizV15(kind, t);
    const c = cv.getContext('2d');
    const clear = ()=>{
      c.clearRect(0,0,640,320);
      c.fillStyle='#f8fafc'; c.fillRect(0,0,640,320);
      c.strokeStyle='#cbd5e1'; c.lineWidth=2;
      c.fillStyle='#0f172a'; c.font='bold 14px sans-serif'; c.textAlign='start';
    };
    const rr = (x,y,w,h,r,fill,stroke)=>{
      c.beginPath();
      if(c.roundRect) c.roundRect(x,y,w,h,r);
      else { c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); }
      if(fill){ c.fillStyle=fill; c.fill(); }
      if(stroke){ c.strokeStyle=stroke; c.stroke(); }
    };

    if(kind === 'central_tendency'){
      clear();
      c.textAlign='center';
      c.fillStyle='#0f172a'; c.font='bold 15px sans-serif';
      window.OMICS_I18N.canvasText(c,"fillText",'Central tendency: three ways to describe the center', 320, 28);
      const vals=[0,1,2,3,4,5,5,5,7,8];
      const x0=72, y=150, gap=50;
      const phase = Math.min(4, Math.floor((t||0)/42));
      c.textAlign='left';
      c.fillStyle='#334155'; c.font='bold 12px sans-serif';
      window.OMICS_I18N.canvasText(c,"fillText",'Data values', 60, 72);
      vals.forEach((v,i)=>{
        c.fillStyle=v===5?'#22c55e':'#60a5fa';
        c.beginPath(); c.arc(x0+i*gap,y-v*7,11,0,Math.PI*2); c.fill();
        c.fillStyle='#0f172a'; c.font='bold 12px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",String(v),x0+i*gap-5,y+30);
      });
      if(phase>=1){
        c.strokeStyle='#f59e0b'; c.lineWidth=4; c.beginPath(); c.moveTo(42,145-4*7); c.lineTo(594,145-4*7); c.stroke();
        c.fillStyle='#92400e'; c.font='bold 13px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",'Mean: average / balance line', 224, 104);
      }
      const cards = [
        ['Mean','average / balance line','#fff7ed','#f59e0b', phase>=1],
        ['Median','middle value','#eff6ff','#60a5fa', phase>=2],
        ['Mode','repeat winner','#f0fdf4','#22c55e', phase>=3]
      ];
      cards.forEach(([title, sub, fill, border, active], idx)=>{
        const x = 82 + idx*165;
        rr(x,226,140,62,15,active ? fill : '#ffffff', active ? border : '#cbd5e1');
        c.fillStyle = active ? '#0f172a' : '#64748b'; c.font='bold 15px sans-serif'; c.textAlign='center';
        window.OMICS_I18N.canvasText(c,"fillText",title, x+70, 252);
        c.fillStyle = active ? '#334155' : '#94a3b8'; c.font='bold 11px sans-serif';
        window.OMICS_I18N.canvasText(c,"fillText",sub, x+70, 272);
      });
      const phaseText = ['Collect the values','Mean shows the average balance point','Median finds the middle after sorting','Mode finds the most common value','All three describe center in different ways'][phase] || 'Replay the idea';
      drawBadge(c, phaseText, 54, 314);
      c.textAlign='start';
      return;
    }

    previousDrawLessonVizV15(kind, t);

    // Universal animation cue so every Explore visual visibly changes after Play is clicked.
    c.save();
    const phase = Math.floor((t || 0) / 30) % 4;
    const x = 520 + Math.sin((t || 0)/18) * 34;
    const y = 50 + Math.cos((t || 0)/21) * 12;
    c.globalAlpha = .92;
    c.fillStyle = ['#22c55e','#3b82f6','#f59e0b','#a855f7'][phase];
    c.beginPath(); c.arc(x,y,7 + Math.sin((t||0)/10)*2,0,Math.PI*2); c.fill();
    c.font = 'bold 11px sans-serif'; c.fillStyle = '#334155'; c.textAlign='right';
    window.OMICS_I18N.canvasText(c,"fillText",`Animation step ${phase+1}`, 612, 26);
    c.restore();
  };

  window.playLessonViz = function(){
    window.showLessonPage('visual');
    const lesson = lessonForId(activeLessonId);
    const playBtn = Array.from(document.querySelectorAll('#lessonPage_visual .btn')).find(b=>(window.OMICS_I18N.sourceText(b) || '').toLowerCase().includes('visual'));
    if(playBtn) window.OMICS_I18N.setText(playBtn,'Playing…');
    let t = 0;
    if(activeVizRAF) cancelAnimationFrame(activeVizRAF);
    function step(){
      const modalEl = $('modal');
      if(!$('lessonViz') || !modalEl || modalEl.style.display !== 'flex') return;
      drawLessonViz(lesson.concept, t++);
      if(t < 420) activeVizRAF = requestAnimationFrame(step);
      else if(playBtn) window.OMICS_I18N.setText(playBtn,'Replay visual');
    }
    step();
  };

  // Keep previous/next navigation, but never wrap past the first/last scaffold slide.
  function scaffoldTotalV15(){
    const lesson = lessonForId(activeLessonId);
    const deck = getRichScaffoldDeck(lesson);
    return (deck || lesson.scaffold || []).length || 1;
  }
  function updateScaffoldButtonsV15(){
    const total = scaffoldTotalV15();
    const prev = Array.from(document.querySelectorAll('.scaffoldControls button')).find(btn => (window.OMICS_I18N.sourceText(btn)||'').toLowerCase().includes('previous'));
    const next = Array.from(document.querySelectorAll('.scaffoldControls button')).find(btn => (window.OMICS_I18N.sourceText(btn)||'').toLowerCase().includes('next') || (window.OMICS_I18N.sourceText(btn)||'').toLowerCase().includes('all steps'));
    if(prev){ prev.disabled = activeSlideIndex <= 0; prev.classList.toggle('disabled', activeSlideIndex <= 0); }
    if(next){
      const atEnd = activeSlideIndex >= total - 1;
      next.disabled = atEnd;
      next.classList.toggle('disabled', atEnd);
      window.OMICS_I18N.setText(next,'Next step ▶');
    }
  }
  window.nextScaffoldSlide = function(){
    activeSlideIndex = Math.min(activeSlideIndex + 1, scaffoldTotalV15() - 1);
    renderScaffoldSlide();
    setTimeout(updateScaffoldButtonsV15, 20);
  };
  window.prevScaffoldSlide = function(){
    activeSlideIndex = Math.max(activeSlideIndex - 1, 0);
    renderScaffoldSlide();
    setTimeout(updateScaffoldButtonsV15, 20);
  };
  const previousShowLessonPageV15 = window.showLessonPage;
  window.showLessonPage = function(page){
    previousShowLessonPageV15(page);
    if(page === 'story') setTimeout(updateScaffoldButtonsV15, 80);
  };
})();

/* V1.6 fixes: mini-check answers + clearly animated Explore visuals */
(function applyV16VisualAndMiniCheckFixes(){
  function v16Lines(ctx, text, maxW, font){
    ctx.save(); ctx.font = font || ctx.font;
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let line = words.shift() || '';
    for(const word of words){
      const trial = line ? `${line} ${word}` : word;
      if(window.OMICS_I18N.canvasText(ctx,"measureText",trial).width <= maxW) line = trial;
      else { lines.push(line); line = word; }
    }
    if(line) lines.push(line);
    ctx.restore();
    return lines;
  }

  function v16SuggestedAnswer(lesson, slide, idx){
    if(slide?.answer) return slide.answer;
    const title = String(slide?.title || '').toLowerCase();
    const body = String(slide?.body || lesson?.short || '');
    const takeaway = String(slide?.takeaway || lesson?.short || '');
    if(title.includes('question')) return 'Start by asking what you want to learn, then choose the statistic or plot that answers that question.';
    if(title.includes('collect')) return 'First collect the values clearly so every later calculation is based on the right data.';
    if(title.includes('sort')) return 'Sort the values from low to high when you need the median or want to inspect the pattern.';
    if(title.includes('mean')) return 'The mean is the average or balance point: add the values and divide by how many values there are.';
    if(title.includes('median')) return 'The median is the middle value after sorting; it is often steadier when outliers appear.';
    if(title.includes('mode')) return 'The mode is the value that appears most often; it is useful when repeats matter.';
    if(title.includes('outlier')) return 'An outlier is a value far from the main group; it can pull the mean away from usual values.';
    if(title.includes('spread') || title.includes('standard')) return 'Spread tells how far values usually are from the center; a wider group is less consistent.';
    if(title.includes('normal')) return 'Normalization puts different measurements onto a fair shared scale before comparing them.';
    if(title.includes('correlation')) return 'Correlation shows which variables move together, but it does not prove one causes the other.';
    if(title.includes('heatmap')) return 'A heatmap uses color to show high, low, or related values so patterns become visible.';
    if(title.includes('umap')) return 'UMAP places similar dots near each other; cluster labels need evidence such as markers or metadata.';
    if(title.includes('pca')) return 'PCA is a quality-control map that helps reveal sample structure, outliers, and batch effects.';
    if(title.includes('volcano')) return 'A volcano plot combines size of change with statistical support to highlight good candidates.';
    if(takeaway) return takeaway;
    return body || 'Explain the step in your own words using the visual and the big idea.';
  }

  const previousRenderScaffoldSlideV16 = renderScaffoldSlide;
  renderScaffoldSlide = function(){
    const el = $('scaffoldSlide');
    if(!el) return previousRenderScaffoldSlideV16();
    const lesson = lessonForId(activeLessonId);
    const deck = getRichScaffoldDeck(lesson);
    const steps = deck || lesson.scaffold || [];
    const total = steps.length || 1;
    activeSlideIndex = clamp(activeSlideIndex, 0, total-1);
    const row = steps[activeSlideIndex] || ['Step','Review the key idea.'];
    const answerId = `miniCheckAnswer_${activeLessonId}_${activeSlideIndex}`.replace(/[^a-zA-Z0-9_]/g,'_');
    if(deck){
      const slide = row || {};
      const answer = v16SuggestedAnswer(lesson, slide, activeSlideIndex).replace(/</g,'&lt;').replace(/>/g,'&gt;');
      el.innerHTML = window.OMICS_I18N.html(`
        <div class="slideCounter">Step ${activeSlideIndex+1} of ${total}</div>
        <div class="slideTitle">${slide.title || 'Step'}</div>
        <div class="slideBody">${slide.body || lesson.short}</div>
        ${slide.why ? `<div class="slideWhy"><b>Why it helps:</b> ${slide.why}</div>` : ''}
        ${slide.visual ? `<div class="slideGraphic richGraphic">${slide.visual}</div>` : scaffoldGraphicHtml(lesson, activeSlideIndex)}
        <div class="slideInfoGrid">
          <div class="slideExample"><b>Example:</b> ${(slide.example || simpleExampleFor(lesson, activeSlideIndex) || '').replace(/^Example:\s*/,'').replace(/^Example:\s*/,'')}</div>
          <div class="slideTakeaway"><b>Big idea:</b> ${slide.takeaway || lesson.short}</div>
        </div>
        <div class="slideMiniQuiz">
          <div><b>Mini-check:</b> ${slide.check || 'In one sentence, how would you explain this step to someone new to the topic?'}</div>
          <button class="miniAnswerBtn" type="button" onclick="window.toggleMiniCheckAnswer('${answerId}')">Show answer</button>
          <div id="${answerId}" class="miniAnswerBox" hidden><b>Suggested answer:</b> ${answer}</div>
        </div>
      `);
      return;
    }
    const answer = v16SuggestedAnswer(lesson, null, activeSlideIndex).replace(/</g,'&lt;').replace(/>/g,'&gt;');
    el.innerHTML = window.OMICS_I18N.html(`
      <div class="slideCounter">Step ${activeSlideIndex+1} of ${total}</div>
      <div class="slideTitle">${row[0]}</div>
      <div class="slideBody">${row[1]}</div>
      ${scaffoldGraphicHtml(lesson, activeSlideIndex)}
      <div class="slideInfoGrid">
        <div class="slideExample"><b>Example:</b> ${simpleExampleFor(lesson, activeSlideIndex).replace(/^Example:\s*/,'').replace(/^Example:\s*/,'')}</div>
        <div class="slideTakeaway"><b>Big idea:</b> ${lesson.short}</div>
      </div>
      <div class="slideMiniQuiz">
        <div><b>Mini-check:</b> In one sentence, how would you explain this step to someone new to the topic?</div>
        <button class="miniAnswerBtn" type="button" onclick="window.toggleMiniCheckAnswer('${answerId}')">Show answer</button>
        <div id="${answerId}" class="miniAnswerBox" hidden><b>Suggested answer:</b> ${answer}</div>
      </div>
    `);
  };

  window.toggleMiniCheckAnswer = function(id){
    const box = $(id);
    if(!box) return;
    const hidden = box.hasAttribute('hidden');
    if(hidden) box.removeAttribute('hidden');
    else box.setAttribute('hidden','');
    const btn = box.parentElement?.querySelector('.miniAnswerBtn');
    if(btn) window.OMICS_I18N.setText(btn,hidden ? 'Hide answer' : 'Show answer');
  };

  function vizCanvas(){
    const cv = $('lessonViz');
    if(!cv) return null;
    const c = cv.getContext('2d');
    c.clearRect(0,0,640,320);
    c.fillStyle = '#f8fafc'; c.fillRect(0,0,640,320);
    c.strokeStyle = '#cbd5e1'; c.lineWidth = 2;
    c.font = 'bold 14px sans-serif'; c.fillStyle = '#0f172a'; c.textAlign='start'; c.setLineDash([]);
    return {cv,c};
  }
  function rr(c,x,y,w,h,r,fill,stroke){
    c.beginPath();
    if(c.roundRect) c.roundRect(x,y,w,h,r);
    else { c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); }
    if(fill){ c.fillStyle=fill; c.fill(); }
    if(stroke){ c.strokeStyle=stroke; c.stroke(); }
  }
  function title(c, text, stepText){
    c.fillStyle='#0f172a'; c.font='bold 16px sans-serif'; c.textAlign='center'; window.OMICS_I18N.canvasText(c,"fillText",text, 320, 27);
    if(stepText){ rr(c,452,10,160,24,12,'#e0f2fe','#93c5fd'); c.fillStyle='#075985'; c.font='bold 11px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",stepText,532,27); }
    c.textAlign='start';
  }
  function caption(c, text, color='#1e3a8a'){
    rr(c,60,274,520,34,14,'#eff6ff','#bfdbfe'); c.fillStyle=color; c.font='bold 13px sans-serif'; c.textAlign='center'; window.OMICS_I18N.canvasText(c,"fillText",text, 320, 296); c.textAlign='start';
  }
  function pill(c,x,y,w,h,label,sub,color,active){
    rr(c,x,y,w,h,14, active ? '#ffffff' : '#f1f5f9', active ? color : '#cbd5e1');
    c.lineWidth = active ? 3 : 1.5; c.strokeStyle = active ? color : '#cbd5e1'; c.stroke();
    c.fillStyle=color; c.beginPath(); c.arc(x+18,y+20,8,0,Math.PI*2); c.fill();
    c.fillStyle='#0f172a'; c.font='bold 13px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",label,x+34,y+23);
    c.fillStyle='#475569'; c.font='12px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",sub,x+14,y+48);
  }

  drawLessonViz = function(kind, t){
    const vc = vizCanvas();
    if(!vc) return;
    const {c}=vc;
    const phase = Math.min(4, Math.floor((t || 0) / 54));
    const pulse = (Math.sin((t || 0) / 12)+1)/2;
    const sweep = ((t || 0) % 240) / 240;

    if(kind === 'central_tendency'){
      title(c,'Central tendency: mean, median, and mode',`Step ${Math.min(phase+1,4)} of 4`);
      const vals=[0,1,2,3,4,5,5,5,7,8]; const x0=68, y=142, gap=50;
      c.fillStyle='#334155'; c.font='bold 12px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",'Data values',52,68);
      vals.forEach((v,i)=>{ const yy=y-v*7; c.fillStyle=v===5?'#22c55e':'#60a5fa'; c.beginPath(); c.arc(x0+i*gap,yy,10+(phase===0?pulse*2:0),0,Math.PI*2); c.fill(); c.fillStyle='#0f172a'; c.font='bold 12px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",String(v),x0+i*gap-4,y+28); });
      if(phase>=1){ c.strokeStyle='#f59e0b'; c.lineWidth=4; c.beginPath(); c.moveTo(42,145-4*7); c.lineTo(590,145-4*7); c.stroke(); c.fillStyle='#92400e'; c.font='bold 13px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",'Mean = balance line',230,108); }
      const cards=[['Mean','average/balance','#f59e0b'],['Median','middle value','#3b82f6'],['Mode','most frequent','#22c55e']];
      cards.forEach(([label,sub,col],i)=>pill(c,92+i*156,215,132,58,label,sub,col, phase>=i+1));
      caption(c, phase<1?'Collect and sort values first.':phase<2?'Mean shows the balance point.':phase<3?'Median finds the middle.':'Mode finds the repeat winner.');
      return;
    }

    if(kind === 'outliers'){
      title(c,'Outliers: one strange value can pull the mean',`Step ${Math.min(phase+1,4)} of 4`);
      const y=160; c.strokeStyle='#94a3b8'; c.lineWidth=3; c.beginPath(); c.moveTo(66,y); c.lineTo(574,y); c.stroke();
      const vals=[0,1,2,3,4,5,5,7,8,100];
      vals.forEach(v=>{ const x=70+Math.min(v,100)*5; const out=v===100; c.fillStyle=out?'#ef4444':'#60a5fa'; c.beginPath(); c.arc(x,y,out?13+pulse*3:8,0,Math.PI*2); c.fill(); });
      if(phase>=1){ c.fillStyle='#b91c1c'; c.font='bold 14px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",'outlier 100',485,122); }
      if(phase>=2){ c.strokeStyle='#1d4ed8'; c.lineWidth=4; c.beginPath(); c.moveTo(115,196); c.lineTo(115,132); c.stroke(); c.fillStyle='#1e3a8a'; window.OMICS_I18N.canvasText(c,"fillText",'median stays near main group',92,226); }
      if(phase>=3){ c.strokeStyle='#dc2626'; c.lineWidth=4; c.beginPath(); c.moveTo(330,204); c.lineTo(330,124); c.stroke(); c.fillStyle='#b91c1c'; window.OMICS_I18N.canvasText(c,"fillText",'mean pulled right',292,248); }
      caption(c,'Extreme values can change the mean more than the median.','#991b1b');
      return;
    }

    if(kind === 'standard_deviation'){
      title(c,'Standard deviation: how spread out are values?',`Step ${Math.min(phase+1,4)} of 4`);
      const drawGroup=(name,vals,y,col,active)=>{ c.fillStyle='#0f172a'; c.font='bold 13px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",name,62,y-28); c.strokeStyle='#94a3b8'; c.lineWidth=3; c.beginPath(); c.moveTo(90,y); c.lineTo(550,y); c.stroke(); c.strokeStyle='#f59e0b'; c.beginPath(); c.moveTo(320,y-24); c.lineTo(320,y+24); c.stroke(); c.fillStyle='#92400e'; window.OMICS_I18N.canvasText(c,"fillText",'mean 100',286,y-34); vals.forEach(v=>{ const x=90+(v/200)*460; c.fillStyle=col; c.beginPath(); c.arc(x,y,12+(active?pulse*2:0),0,Math.PI*2); c.fill(); c.fillStyle='#0f172a'; c.font='bold 12px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",String(v),x-7,y+34); }); };
      drawGroup('Tight group',[99,100,101],106,'#22c55e',phase<2);
      drawGroup('Wide group',[0,100,200],216,'#ef4444',phase>=2);
      if(phase>=3){ c.fillStyle='#b45309'; c.font='bold 14px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",'Same center, very different spread',198,292); }
      return;
    }

    if(kind === 'normalization'){
      title(c,'Normalization: put different rulers on one fair scale',`Step ${Math.min(phase+1,4)} of 4`);
      const rows=[['Age',41,29,74,'#60a5fa'],['Cholesterol',220,120,300,'#ef4444'],['Max heart rate',150,95,190,'#22c55e']];
      rows.forEach(([name,val,min,max,color],i)=>{ const y=82+i*70; const pct=(val-min)/(max-min); const shown = Math.min(pct, sweep*1.4); c.fillStyle='#0f172a'; c.font='bold 14px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",`${name}: raw ${val}`,70,y); c.strokeStyle='#cbd5e1'; c.lineWidth=12; c.beginPath(); c.moveTo(260,y-5); c.lineTo(555,y-5); c.stroke(); c.strokeStyle=color; c.beginPath(); c.moveTo(260,y-5); c.lineTo(260+shown*295,y-5); c.stroke(); c.fillStyle=color; c.font='bold 13px sans-serif'; if(phase>i) window.OMICS_I18N.canvasText(c,"fillText",`normalized ${pct.toFixed(2)}`,385,y+21); });
      caption(c,'Min becomes 0, max becomes 1: one fair ruler.');
      return;
    }

    if(kind === 'correlation_heatmap'){
      title(c,'Correlation heatmap: which variables move together?',`Sweep ${Math.floor(sweep*4)+1}`);
      const labels=['Age','Chol','Max HR','Risk']; const vals=[[1,.35,-.2,.4],[.35,1,-.25,.55],[-.2,-.25,1,-.35],[.4,.55,-.35,1]]; const x0=168,y0=62,cell=58; const active=Math.min(3,Math.floor(sweep*4));
      labels.forEach((l,i)=>{ c.fillStyle='#0f172a'; c.font='bold 11px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",l,x0+i*cell+4,y0-12); window.OMICS_I18N.canvasText(c,"fillText",l,x0-58,y0+i*cell+34); });
      for(let r=0;r<4;r++) for(let col=0;col<4;col++){ const v=Math.abs(vals[r][col]); const b=235-Math.round(v*160); c.fillStyle=`rgb(${b},${Math.min(255,b+15)},255)`; c.fillRect(x0+col*cell,y0+r*cell,cell-5,cell-5); if(col===active || r===active){ c.strokeStyle='#f59e0b'; c.lineWidth=3; c.strokeRect(x0+col*cell+1,y0+r*cell+1,cell-8,cell-8); } c.fillStyle=v>.72?'#fff':'#0f172a'; c.font='bold 10px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",vals[r][col].toFixed(2),x0+col*cell+14,y0+r*cell+32); }
      caption(c,'Darker cells show stronger relationships; correlation is not causation.');
      return;
    }

    if(kind === 'gene_heatmap' || kind === 'heatmap'){
      title(c, kind==='gene_heatmap'?'Gene-expression heatmap: rows × samples × color':'Heatmap: color blocks reveal groups',`Sweep ${Math.floor(sweep*10)+1}`);
      const rows=8, cols=12, x0=120, y0=58, w=34, h=23; const active=Math.floor(sweep*cols);
      for(let r=0;r<rows;r++) for(let col=0;col<cols;col++){ const up=(r<3&&col>6)||(r>5&&col<4); const down=(r>=3&&r<6&&col>6); c.fillStyle=up?'#22c55e':down?'#ef4444':'#facc15'; c.fillRect(x0+col*w,y0+r*h,w-4,h-3); if(col===active){ c.strokeStyle='#0f172a'; c.lineWidth=2; c.strokeRect(x0+col*w-1,y0+r*h-1,w-2,h-1); } }
      c.fillStyle='#334155'; c.font='bold 12px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",'genes',70,148); window.OMICS_I18N.canvasText(c,"fillText",'samples / conditions',245,267); c.fillStyle='#166534'; window.OMICS_I18N.canvasText(c,"fillText",'green = higher',505,95); c.fillStyle='#b91c1c'; window.OMICS_I18N.canvasText(c,"fillText",'red = lower',505,123); c.fillStyle='#92400e'; window.OMICS_I18N.canvasText(c,"fillText",'yellow = same',505,151);
      return;
    }

    if(kind === 'umap'){
      title(c,'UMAP: similar dots make neighborhoods',`Step ${Math.min(phase+1,4)} of 4`);
      const clusters=[[172,128,'#22c55e','A'],[355,105,'#3b82f6','B'],[300,222,'#a855f7','C'],[500,190,'#f97316','D']];
      clusters.forEach(([cx,cy,col,label],ci)=>{ for(let i=0;i<22;i++){ const spread= phase<1 ? 90 : 38; const x = cx + Math.sin(i*1.9+ci)*spread + Math.sin((t+i*4)/25)*3; const y = cy + Math.cos(i*1.4+ci)*spread*.62 + Math.cos((t+i*3)/27)*3; c.fillStyle=col; c.beginPath(); c.arc(x,y,4.4,0,Math.PI*2); c.fill(); } if(phase>=2){ c.fillStyle='#0f172a'; c.font='bold 14px sans-serif'; window.OMICS_I18N.canvasText(c,"fillText",`Cluster ${label}`,cx-34,cy-42); } });
      if(phase>=3) caption(c,'Nearby dots are similar; labels need biology and metadata.');
      return;
    }

    if(kind === 'pca'){
      title(c,'PCA: check structure and batch effects',`Step ${Math.min(phase+1,4)} of 4`);
      c.strokeStyle='#cbd5e1'; c.lineWidth=3; c.beginPath(); c.moveTo(70,260); c.lineTo(580,260); c.moveTo(320,260); c.lineTo(320,48); c.stroke(); c.fillStyle='#0f172a'; window.OMICS_I18N.canvasText(c,"fillText",'PC1',548,282); window.OMICS_I18N.canvasText(c,"fillText",'PC2',330,62);
      const groups=[[220,160,'#3b82f6','Day 1'],[430,145,'#f97316','Day 2']];
      groups.forEach(([cx,cy,col,label],gi)=>{ for(let i=0;i<18;i++){ const sep=phase<2?0:1; c.fillStyle=col; c.beginPath(); c.arc(320+(cx-320)*sep+Math.sin(i*1.8)*42, 160+(cy-160)*sep+Math.cos(i*1.3)*30, 6+(phase===gi+1?pulse*2:0),0,Math.PI*2); c.fill(); } c.fillStyle='#0f172a'; c.font='bold 13px sans-serif'; if(phase>=2) window.OMICS_I18N.canvasText(c,"fillText",label,cx-18,cy-48); });
      if(phase>=3){ c.strokeStyle='rgba(239,68,68,.65)'; c.setLineDash([8,6]); c.beginPath(); c.moveTo(320,54); c.lineTo(320,260); c.stroke(); c.setLineDash([]); caption(c,'If separation follows metadata, investigate batch.','#991b1b'); }
      return;
    }

    if(kind === 'volcano'){
      title(c,'Volcano plot: effect size + evidence',`Step ${Math.min(phase+1,4)} of 4`);
      c.strokeStyle='#cbd5e1'; c.lineWidth=3; c.beginPath(); c.moveTo(60,260); c.lineTo(590,260); c.moveTo(320,260); c.lineTo(320,48); c.stroke(); window.OMICS_I18N.canvasText(c,"fillText",'log2 fold change',250,292);
      for(let i=0;i<86;i++){ const fx=72+((i*67)%500); const d=Math.abs(fx-320); const y=250-d/(phase<1?10:2.8)-((i*31)%54)*(phase<2?.35:1); const hit=d>135 && y<135; c.fillStyle=hit?'#ef4444':'#60a5fa'; c.beginPath(); c.arc(fx,y,hit?5+pulse*2:4,0,Math.PI*2); c.fill(); }
      if(phase>=2) caption(c,'Best candidates: far from center and high up.','#991b1b');
      return;
    }

    if(kind === 'toolkit'){
      title(c,'Start with the question, then choose the picture',`Step ${Math.min(phase+1,4)} of 4`);
      const cards=[['Compare','higher or lower','#60a5fa'],['Group','belong together','#22c55e'],['Spot','what stands out','#f59e0b'],['Evidence','what supports it','#a78bfa']];
      cards.forEach(([lab,sub,col],i)=>{ const x=42+i*150; pill(c,x,82,120,82,lab,sub,col,phase>=i); if(i<3){ c.strokeStyle='rgba(15,23,42,.25)'; c.setLineDash([6,6]); c.beginPath(); c.moveTo(x+123,123); c.lineTo(x+150,123); c.stroke(); c.setLineDash([]); } });
      caption(c,'Question first → picture choice → evidence check.');
      return;
    }

    if(['multiomics','genomics','transcriptomics','proteomics','integration','summary'].includes(kind)){
      title(c,'Choose the right lens, then support the claim',`Step ${Math.min(phase+1,4)} of 4`);
      const cards=[['Heatmap','patterns','#f59e0b'],['UMAP','neighborhoods','#22c55e'],['PCA','QC/batch','#60a5fa'],['Volcano','DE hits','#ef4444']];
      cards.forEach(([lab,sub,col],i)=>{ const x=42+i*150; pill(c,x,82,120,82,lab,sub,col,phase>=i); if(i<3){ c.strokeStyle='rgba(15,23,42,.25)'; c.setLineDash([6,6]); c.beginPath(); c.moveTo(x+123,123); c.lineTo(x+150,123); c.stroke(); c.setLineDash([]); } });
      caption(c,'Different plots answer different questions.');
      return;
    }

    if(['ai_ethics','ai_intro','ai_supervised','ai_unsupervised','ai_neural_networks','ai_deep_learning','ai_llms'].includes(kind)){
      title(c,'AI/ML: build, test, and verify carefully',`Step ${Math.min(phase+1,4)} of 4`);
      const cards=[['Question','what to predict?','#2563eb'],['Data','examples/features','#7c3aed'],['Model','learn pattern','#059669'],['Verify','test safely','#dc2626']];
      cards.forEach(([lab,sub,col],i)=>pill(c,54+i*145,95,116,74,lab,sub,col,phase>=i));
      caption(c,'Good AI needs good questions, good data, and careful validation.');
      return;
    }

    // Fallback: show an animated, readable concept map rather than a static/blank canvas.
    title(c,'Interactive visual: watch the idea move',`Step ${Math.min(phase+1,4)} of 4`);
    const labels=['Question','Data','Visual','Evidence'];
    labels.forEach((lab,i)=>pill(c,62+i*140,120,110,70,lab, i===0?'start here':i===1?'measure':i===2?'look': 'explain', ['#2563eb','#7c3aed','#059669','#f59e0b'][i], phase>=i));
    caption(c,'Press Replay visual to watch the sequence again.');
  };

  window.playLessonViz = function(){
    window.showLessonPage('visual');
    const lesson = lessonForId(activeLessonId);
    const playBtn = Array.from(document.querySelectorAll('#lessonPage_visual .btn')).find(b=>(window.OMICS_I18N.sourceText(b) || '').toLowerCase().includes('visual'));
    if(playBtn) window.OMICS_I18N.setText(playBtn,'Playing…');
    let t = 0;
    if(activeVizRAF) cancelAnimationFrame(activeVizRAF);
    function step(){
      const modalEl = $('modal');
      if(!$('lessonViz') || !modalEl || modalEl.style.display !== 'flex') return;
      drawLessonViz(lesson.concept, t++);
      if(t < 285) activeVizRAF = requestAnimationFrame(step);
      else { drawLessonViz(lesson.concept, 284); if(playBtn) window.OMICS_I18N.setText(playBtn,'Replay visual'); }
    }
    step();
  };

  const previousShowLessonPageV16 = window.showLessonPage;
  window.showLessonPage = function(page){
    previousShowLessonPageV16(page);
    if(page === 'visual'){
      setTimeout(()=>{
        const lesson = lessonForId(activeLessonId);
        drawLessonViz(lesson.concept, 0);
      }, 40);
    }
  };
})();

/* V1.8 scaffold navigation: stop at last step but keep Next label disabled */
(function applyV18ScaffoldReviewNavigationFix(){
  function v17ScaffoldTotal(){
    const lesson = lessonForId(activeLessonId);
    if(!lesson) return 1;
    const deck = getRichScaffoldDeck(lesson);
    return (deck || lesson.scaffold || []).length || 1;
  }
  function v17FindScaffoldButtons(){
    const buttons = Array.from(document.querySelectorAll('.scaffoldControls button'));
    const prev = buttons.find(btn => (window.OMICS_I18N.sourceText(btn) || '').toLowerCase().includes('previous'));
    const next = buttons.find(btn => {
      const text = (window.OMICS_I18N.sourceText(btn) || '').toLowerCase();
      return text.includes('next') || text.includes('all steps');
    });
    return {prev, next};
  }
  function v17UpdateScaffoldButtons(){
    const total = v17ScaffoldTotal();
    const idx = Math.max(0, Math.min(activeSlideIndex || 0, total - 1));
    const atStart = idx <= 0;
    const atEnd = idx >= total - 1;
    const {prev, next} = v17FindScaffoldButtons();
    if(prev){
      window.OMICS_I18N.setText(prev,'◀ Previous step');
      prev.disabled = atStart;
      prev.classList.toggle('disabled', atStart);
      prev.setAttribute('aria-disabled', atStart ? 'true' : 'false');
    }
    if(next){
      window.OMICS_I18N.setText(next,'Next step ▶');
      next.disabled = atEnd;
      next.classList.toggle('disabled', atEnd);
      next.setAttribute('aria-disabled', atEnd ? 'true' : 'false');
    }
  }

  const previousNextScaffoldSlideV17 = window.nextScaffoldSlide;
  window.nextScaffoldSlide = function(){
    const total = v17ScaffoldTotal();
    if((activeSlideIndex || 0) < total - 1){
      activeSlideIndex = (activeSlideIndex || 0) + 1;
      renderScaffoldSlide();
    } else {
      activeSlideIndex = total - 1;
    }
    setTimeout(v17UpdateScaffoldButtons, 0);
    setTimeout(v17UpdateScaffoldButtons, 80);
  };

  const previousPrevScaffoldSlideV17 = window.prevScaffoldSlide;
  window.prevScaffoldSlide = function(){
    if((activeSlideIndex || 0) > 0){
      activeSlideIndex = (activeSlideIndex || 0) - 1;
      renderScaffoldSlide();
    } else {
      activeSlideIndex = 0;
    }
    setTimeout(v17UpdateScaffoldButtons, 0);
    setTimeout(v17UpdateScaffoldButtons, 80);
  };

  const previousRenderScaffoldSlideV17 = renderScaffoldSlide;
  renderScaffoldSlide = function(){
    previousRenderScaffoldSlideV17();
    setTimeout(v17UpdateScaffoldButtons, 0);
    setTimeout(v17UpdateScaffoldButtons, 80);
    setTimeout(v17UpdateScaffoldButtons, 200);
  };

  const previousShowLessonPageV17 = window.showLessonPage;
  window.showLessonPage = function(page){
    previousShowLessonPageV17(page);
    if(page === 'story'){
      setTimeout(v17UpdateScaffoldButtons, 80);
      setTimeout(v17UpdateScaffoldButtons, 250);
    }
  };
})();


/* V1.9 HOTFIX: force mini-check answer buttons + final-step Next disabled label + cache-busted scripts */
(function applyV19ScaffoldAnswerAndNavHotfix(){
  function hfLesson(){
    try { return typeof lessonForId === 'function' ? lessonForId(activeLessonId) : null; } catch(e){ return null; }
  }
  function hfSteps(lesson){
    if(!lesson) return [];
    let deck = null;
    try { deck = typeof getRichScaffoldDeck === 'function' ? getRichScaffoldDeck(lesson) : null; } catch(e){ deck = null; }
    return deck || lesson.scaffold || [];
  }
  function hfAnswer(lesson, idx){
    const concept = (lesson && lesson.concept) || '';
    const steps = hfSteps(lesson);
    const row = steps[idx] || {};
    const title = String(row.title || row[0] || '').toLowerCase();
    const body = String(row.body || row[1] || lesson?.short || '');
    const takeaway = String(row.takeaway || '');
    if(title.includes('question')) return 'Start by asking what you want the data or figure to help you decide.';
    if(title.includes('collect')) return 'Collect the values first so every calculation is based on the right data.';
    if(title.includes('sort')) return 'Sort the values from low to high when you need the median or want to inspect the pattern.';
    if(title.includes('mean')) return 'The mean is the average or balance point: add the values and divide by how many values there are.';
    if(title.includes('median')) return 'The median is the middle value after sorting; it often stays steadier when outliers appear.';
    if(title.includes('mode')) return 'The mode is the value that appears most often; it is useful when repeats matter.';
    if(concept === 'central_tendency') return 'Mean, median, and mode are three different ways to describe the center of a dataset.';
    if(concept === 'outliers') return 'An outlier is far from the main group and can pull the mean away from the usual values.';
    if(concept === 'standard_deviation') return 'Standard deviation describes the usual distance of values from the mean.';
    if(concept === 'normalization') return 'Normalization puts different measurements onto a fair shared scale before comparing them.';
    if(concept === 'correlation_heatmap') return 'A correlation heatmap shows which variables move together, but correlation is not causation.';
    if(concept === 'gene_heatmap') return 'Rows, columns, and colors work together to show gene-expression patterns across samples.';
    if(concept === 'umap') return 'UMAP places similar cells or samples near each other, but cluster names need supporting evidence.';
    if(concept === 'pca') return 'PCA helps reveal sample structure, outliers, and possible batch effects before interpretation.';
    if(concept === 'volcano') return 'A volcano plot combines effect size with statistical evidence to highlight candidates.';
    if(takeaway) return takeaway;
    return body || 'Use the visual, example, and big idea to explain the step in your own words.';
  }
  function hfEscape(v){
    return String(v || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  function hfInjectAnswers(){
    const slide = document.getElementById('scaffoldSlide');
    if(!slide) return;
    const checks = slide.querySelectorAll('.slideMiniQuiz');
    if(!checks.length) return;
    const lesson = hfLesson();
    const idx = Math.max(0, activeSlideIndex || 0);
    checks.forEach((check, n)=>{
      if(check.querySelector('.miniAnswerBtn')) return;
      const id = `miniCheckAnswer_${activeLessonId || 'lesson'}_${idx}_${n}`.replace(/[^a-zA-Z0-9_]/g,'_');
      const answer = hfEscape(hfAnswer(lesson, idx));
      const btn = document.createElement('button');
      btn.className = 'miniAnswerBtn';
      btn.type = 'button';
      window.OMICS_I18N.setText(btn,'Show answer');
      const box = document.createElement('div');
      box.id = id;
      box.className = 'miniAnswerBox';
      box.hidden = true;
      box.innerHTML = window.OMICS_I18N.html(`<b>Suggested answer:</b> ${answer}`);
      btn.addEventListener('click', ev=>{
        ev.preventDefault();
        const isHidden = box.hasAttribute('hidden');
        if(isHidden) box.removeAttribute('hidden'); else box.setAttribute('hidden','');
        window.OMICS_I18N.setText(btn,isHidden ? 'Hide answer' : 'Show answer');
      });
      check.appendChild(btn);
      check.appendChild(box);
    });
  }
  function hfUpdateNav(){
    const lesson = hfLesson();
    const total = Math.max(1, hfSteps(lesson).length || 1);
    const idx = Math.max(0, Math.min(activeSlideIndex || 0, total - 1));
    const buttons = Array.from(document.querySelectorAll('.scaffoldControls button'));
    const prev = buttons.find(btn => (window.OMICS_I18N.sourceText(btn) || '').toLowerCase().includes('previous'));
    const next = buttons.find(btn => {
      const t = (window.OMICS_I18N.sourceText(btn) || '').toLowerCase();
      return t.includes('next') || t.includes('all steps');
    });
    if(prev){
      const atStart = idx <= 0;
      window.OMICS_I18N.setText(prev,'◀ Previous step');
      prev.disabled = atStart;
      prev.classList.toggle('disabled', atStart);
      prev.setAttribute('aria-disabled', atStart ? 'true' : 'false');
    }
    if(next){
      const atEnd = idx >= total - 1;
      window.OMICS_I18N.setText(next,'Next step ▶');
      next.disabled = atEnd;
      next.classList.toggle('disabled', atEnd);
      next.setAttribute('aria-disabled', atEnd ? 'true' : 'false');
    }
  }
  function hfPatch(){
    hfInjectAnswers();
    hfUpdateNav();
  }
  window.toggleMiniCheckAnswer = function(id){
    const box = document.getElementById(id);
    if(!box) return;
    const hidden = box.hasAttribute('hidden');
    if(hidden) box.removeAttribute('hidden'); else box.setAttribute('hidden','');
    const btn = box.parentElement && box.parentElement.querySelector('.miniAnswerBtn');
    if(btn) window.OMICS_I18N.setText(btn,hidden ? 'Hide answer' : 'Show answer');
  };
  const oldRender = renderScaffoldSlide;
  renderScaffoldSlide = function(){
    oldRender.apply(this, arguments);
    setTimeout(hfPatch, 0);
    setTimeout(hfPatch, 80);
  };
  const oldShow = window.showLessonPage;
  window.showLessonPage = function(page){
    oldShow.apply(this, arguments);
    if(page === 'story'){
      setTimeout(hfPatch, 0);
      setTimeout(hfPatch, 80);
      setTimeout(hfPatch, 250);
    }
  };
  const oldNext = window.nextScaffoldSlide;
  window.nextScaffoldSlide = function(){
    const lesson = hfLesson();
    const total = Math.max(1, hfSteps(lesson).length || 1);
    if((activeSlideIndex || 0) < total - 1){
      oldNext.apply(this, arguments);
    } else {
      activeSlideIndex = total - 1;
    }
    setTimeout(hfPatch, 0);
    setTimeout(hfPatch, 100);
  };
  const oldPrev = window.prevScaffoldSlide;
  window.prevScaffoldSlide = function(){
    if((activeSlideIndex || 0) > 0){
      oldPrev.apply(this, arguments);
    } else {
      activeSlideIndex = 0;
    }
    setTimeout(hfPatch, 0);
    setTimeout(hfPatch, 100);
  };
  const obs = new MutationObserver(()=>{
    if(document.getElementById('scaffoldSlide')) setTimeout(hfPatch, 0);
  });
  if(document.body) obs.observe(document.body, {childList:true, subtree:true});
})();


/* V1.10 HOTFIX: render mini-check answer buttons directly and keep Next disabled at the last scaffold step */
(function applyV110MiniCheckAndScaffoldNav(){
  function esc(v){
    return String(v || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  function currentLesson(){
    try { return typeof lessonForId === 'function' ? lessonForId(activeLessonId) : null; } catch(e){ return null; }
  }
  function currentDeck(lesson){
    try { return (typeof getRichScaffoldDeck === 'function' ? getRichScaffoldDeck(lesson) : null) || lesson?.scaffold || []; }
    catch(e){ return lesson?.scaffold || []; }
  }
  function suggestedMiniAnswer(lesson, slide, idx){
    const concept = lesson?.concept || '';
    const title = String(slide?.title || (Array.isArray(slide) ? slide[0] : '') || '').toLowerCase();
    const body = String(slide?.body || (Array.isArray(slide) ? slide[1] : '') || lesson?.short || '');
    const takeaway = String(slide?.takeaway || '');
    if(title.includes('question')) return 'Start by naming the question first: what do you want the data or figure to help you decide?';
    if(title.includes('collect')) return 'Collect the values first so every calculation and comparison uses the right data.';
    if(title.includes('sort')) return 'Sort the values from low to high so the median and the overall pattern are easier to see.';
    if(title.includes('mean')) return 'The mean is the average or balance point: add the values, then divide by how many values there are.';
    if(title.includes('median')) return 'The median is the middle value after sorting; it often stays steady when an outlier appears.';
    if(title.includes('mode')) return 'The mode is the value that appears most often, so it helps when repeated values matter.';
    if(concept === 'central_tendency') return 'Mean, median, and mode are three useful ways to describe the center of a dataset.';
    if(concept === 'outliers') return 'A strong outlier can pull the mean, so you should compare it with the median and investigate the unusual value.';
    if(concept === 'standard_deviation') return 'Standard deviation describes how spread out the values are around the center.';
    if(concept === 'normalization') return 'Normalization puts different measurements onto a shared fair scale before comparing them.';
    if(concept === 'correlation_heatmap') return 'A strong correlation is a clue that two variables move together, but it does not prove one causes the other.';
    if(concept === 'gene_heatmap') return 'Rows, columns, and colors together show gene-expression patterns across samples.';
    if(concept === 'umap') return 'UMAP places similar samples or cells near each other, but labels need supporting evidence.';
    if(concept === 'pca') return 'PCA helps reveal sample structure, outliers, and possible batch effects before interpretation.';
    if(concept === 'volcano') return 'A volcano plot combines how large a change is with how strong the statistical evidence is.';
    if(concept === 'summary') return 'A strong explanation combines the visual pattern, metadata, statistics, and biology.';
    if(takeaway) return takeaway;
    return body || 'Use the example, visual, and big idea to explain this step in your own words.';
  }
  function miniCheckHtml(lesson, slide, idx){
    const q = esc(slide?.check || 'In one sentence, how would you explain this step to someone new to the topic?');
    const id = `miniCheckAnswer_${activeLessonId || 'lesson'}_${idx}`.replace(/[^a-zA-Z0-9_]/g,'_');
    const answer = esc(suggestedMiniAnswer(lesson, slide, idx));
    return `<div class="slideMiniQuiz">
      <div class="miniCheckPrompt"><b>Mini-check:</b> ${q}</div>
      <button class="miniAnswerBtn miniAnswerBtnSmall" type="button" onclick="window.toggleMiniCheckAnswer('${id}')" aria-controls="${id}">Show answer</button>
      <div id="${id}" class="miniAnswerBox" hidden><b>Suggested answer:</b> ${answer}</div>
    </div>`;
  }
  function updateScaffoldNav(){
    const lesson = currentLesson();
    const total = Math.max(1, currentDeck(lesson).length || 1);
    const idx = Math.max(0, Math.min(activeSlideIndex || 0, total - 1));
    const buttons = Array.from(document.querySelectorAll('.scaffoldControls button'));
    const prev = buttons.find(btn => /previous/i.test(window.OMICS_I18N.sourceText(btn) || ''));
    const next = buttons.find(btn => /next|all steps/i.test(window.OMICS_I18N.sourceText(btn) || ''));
    if(prev){
      const atStart = idx <= 0;
      window.OMICS_I18N.setText(prev,'◀ Previous step');
      prev.disabled = atStart;
      prev.classList.toggle('disabled', atStart);
      prev.setAttribute('aria-disabled', atStart ? 'true' : 'false');
    }
    if(next){
      const atEnd = idx >= total - 1;
      window.OMICS_I18N.setText(next,'Next step ▶');
      next.disabled = atEnd;
      next.classList.toggle('disabled', atEnd);
      next.setAttribute('aria-disabled', atEnd ? 'true' : 'false');
    }
  }
  function isRafiqStepTemplateLesson(lesson){
    if(!lesson) return false;
    const teacher = String(lesson.teacher || '');
    const title = String(lesson.title || '');
    const concept = String(lesson.concept || '');
    const activeId = String((typeof activeLessonId !== 'undefined' && activeLessonId) || '');
    return activeId === 'rafiq_start' || /rafiq/i.test(teacher) || (/start here: ask the right question/i.test(title) && concept === 'toolkit');
  }
  function rafiqChoiceVisualCore(){
    return `
      <div class="rafiqStepVisualHeader">Choose the picture job first...</div>
      <div class="rafiqChoiceGrid">
        <div class="rafiqChoiceCard compare"><div class="rafiqChoiceMini rafiqChoiceMiniCompare" aria-hidden="true"><i class="bar a"></i><i class="bar b"></i><i class="bar c"></i></div><b>Compare</b><span>Which is higher<br>or lower?</span></div>
        <div class="rafiqChoiceCard group"><div class="rafiqChoiceMini rafiqChoiceMiniGroup" aria-hidden="true"><i class="dot a"></i><i class="dot b"></i><i class="dot c"></i><i class="dot d"></i><i class="dot e"></i><i class="dot f"></i></div><b>Group</b><span>Which things<br>belong together?</span></div>
        <div class="rafiqChoiceCard spot"><div class="rafiqChoiceMini rafiqChoiceMiniSpot" aria-hidden="true"><i class="dot a"></i><i class="dot b"></i><i class="dot c"></i><i class="dot d"></i><i class="dot out"></i></div><b>Spot</b><span>What stands out<br>from the rest?</span></div>
        <div class="rafiqChoiceCard evidence"><div class="rafiqChoiceMini rafiqChoiceMiniEvidence" aria-hidden="true"><i class="axis x"></i><i class="axis y"></i><i class="point a"></i><i class="point b"></i><i class="check">✓</i></div><b>Evidence</b><span>What supports<br>my idea?</span></div>
      </div>
      <div class="rafiqGoodPractice"><b>Good practice:</b> read the x-axis, y-axis, and units before making a claim.</div>
    `;
  }
  function rafiqWhyTitleCore(slide, idx){
    const title = String(slide?.title || '').toLowerCase();
    if(title.includes('axis') || title.includes('unit')) return 'Read the labels first';
    if(title.includes('choose') || title.includes('job')) return 'Match the picture to the job';
    if(title.includes('evidence')) return 'Use evidence, not guesses';
    return 'Why this step matters';
  }
  function rafiqStepVisualCore(slide, idx){
    if(idx === 0) return rafiqChoiceVisualCore();
    const visual = String(slide?.visual || '').trim();
    return visual ? `<div class="rafiqVisualInset">${visual}</div>` : rafiqChoiceVisualCore();
  }
  function rafiqExampleCore(lesson, slide, idx){
    return String(slide?.example || (typeof simpleExampleFor === 'function' ? simpleExampleFor(lesson, idx) : '') || 'If you want to know which basket has more apples, pick a picture that makes comparison easy.')
      .replace(/^Example:\s*/i,'')
      .replace(/^Example:\s*/i,'');
  }
  function renderRafiqStepTemplateCore(el, lesson, deck, total, idx, slide){
    const title = esc(slide?.title || (Array.isArray(slide) ? slide[0] : 'Step'));
    const body = esc(slide?.body || (Array.isArray(slide) ? slide[1] : lesson.short) || lesson.short || '');
    const why = esc(slide?.why || slide?.takeaway || lesson.short || 'Starting with a clear question helps you pick the right picture and avoid confusion.');
    const example = esc(rafiqExampleCore(lesson, slide, idx));
    const takeaway = esc(slide?.takeaway || lesson.short || 'A clear question guides you to the right picture and the right answer.');
    const pseudoSlide = slide && !Array.isArray(slide) ? slide : {title: title, body: body, check:'In one sentence, how would you explain this step to someone new to the topic?'};
    el.classList.add('rafiqStoryScaffold','rafiqStoryScaffoldCore');
    el.innerHTML = window.OMICS_I18N.html(`
      <div class="rafiqStoryCard rafiqStoryCardCore">
        <div class="rafiqStoryTopline">
          <div class="slideCounter">Step ${idx + 1} of ${total}</div>
          <div class="rafiqStoryTitleWrap"><span class="rafiqStorySpark">✦</span><div class="slideTitle">${title}</div><span class="rafiqStorySpark">✦</span></div>
        </div>
        <div class="slideBody rafiqStoryDefinition"><b>Concept definition</b><span>${body}</span></div>
        <div class="rafiqStorySplit">
          <div class="rafiqStoryVisualPanel">${rafiqStepVisualCore(slide, idx)}</div>
          <div class="rafiqStoryWhyPanel">
            <div class="rafiqWhyRibbon">✦ ${esc(rafiqWhyTitleCore(slide, idx))} ✦</div>
            <div class="rafiqWhyText">${why}</div>
            <div class="rafiqRememberBox"><b>Remember</b><span>${takeaway}</span></div>
          </div>
        </div>
        <div class="slideInfoGrid rafiqInfoGrid">
          <div class="slideExample"><b>Example:</b> ${example}</div>
          <div class="slideTakeaway"><b>Big idea:</b> ${takeaway}</div>
        </div>
        ${miniCheckHtml(lesson, pseudoSlide, idx)}
      </div>
    `);
    updateScaffoldNav();
  }
  renderScaffoldSlide = function(){
    const el = document.getElementById('scaffoldSlide');
    if(!el) return;
    const lesson = currentLesson();
    if(!lesson) return;
    const deck = currentDeck(lesson);
    const total = deck.length || 1;
    activeSlideIndex = Math.max(0, Math.min(activeSlideIndex || 0, total - 1));
    const slide = deck[activeSlideIndex] || ['Step','Review the key idea.'];
    if(isRafiqStepTemplateLesson(lesson)){
      renderRafiqStepTemplateCore(el, lesson, deck, total, activeSlideIndex, slide);
      return;
    }
    if(slide && !Array.isArray(slide)){
      const example = String(slide.example || (typeof simpleExampleFor === 'function' ? simpleExampleFor(lesson, activeSlideIndex) : '') || '').replace(/^Example:\s*/,'').replace(/^Example:\s*/,'');
      el.innerHTML = window.OMICS_I18N.html(`
        <div class="slideCounter">Step ${activeSlideIndex+1} of ${total}</div>
        <div class="slideTitle">${esc(slide.title || 'Step')}</div>
        <div class="slideBody">${esc(slide.body || lesson.short)}</div>
        ${slide.why ? `<div class="slideWhy"><b>Why it helps:</b> ${esc(slide.why)}</div>` : ''}
        ${slide.visual ? `<div class="slideGraphic richGraphic">${slide.visual}</div>` : (typeof scaffoldGraphicHtml === 'function' ? scaffoldGraphicHtml(lesson, activeSlideIndex) : '')}
        <div class="slideInfoGrid">
          <div class="slideExample"><b>Example:</b> ${esc(example)}</div>
          <div class="slideTakeaway"><b>Big idea:</b> ${esc(slide.takeaway || lesson.short)}</div>
        </div>
        ${miniCheckHtml(lesson, slide, activeSlideIndex)}
      `);
    } else {
      const row = Array.isArray(slide) ? slide : ['Step','Review the key idea.'];
      const example = String(typeof simpleExampleFor === 'function' ? simpleExampleFor(lesson, activeSlideIndex) : '').replace(/^Example:\s*/,'').replace(/^Example:\s*/,'');
      const pseudoSlide = {title: row[0], body: row[1], check:'In one sentence, how would you explain this step to someone new to the topic?'};
      el.innerHTML = window.OMICS_I18N.html(`
        <div class="slideCounter">Step ${activeSlideIndex+1} of ${total}</div>
        <div class="slideTitle">${esc(row[0])}</div>
        <div class="slideBody">${esc(row[1])}</div>
        ${typeof scaffoldGraphicHtml === 'function' ? scaffoldGraphicHtml(lesson, activeSlideIndex) : ''}
        <div class="slideInfoGrid">
          <div class="slideExample"><b>Example:</b> ${esc(example)}</div>
          <div class="slideTakeaway"><b>Big idea:</b> ${esc(lesson.short)}</div>
        </div>
        ${miniCheckHtml(lesson, pseudoSlide, activeSlideIndex)}
      `);
    }
    updateScaffoldNav();
  };
  window.toggleMiniCheckAnswer = function(id){
    const box = document.getElementById(id);
    if(!box) return;
    const hidden = box.hasAttribute('hidden');
    if(hidden) box.removeAttribute('hidden'); else box.setAttribute('hidden','');
    const btn = box.parentElement && box.parentElement.querySelector('.miniAnswerBtn');
    if(btn) window.OMICS_I18N.setText(btn,hidden ? 'Hide answer' : 'Show answer');
  };
  window.nextScaffoldSlide = function(){
    const lesson = currentLesson();
    const total = Math.max(1, currentDeck(lesson).length || 1);
    if((activeSlideIndex || 0) < total - 1) activeSlideIndex += 1;
    else activeSlideIndex = total - 1;
    renderScaffoldSlide();
  };
  window.prevScaffoldSlide = function(){
    if((activeSlideIndex || 0) > 0) activeSlideIndex -= 1;
    else activeSlideIndex = 0;
    renderScaffoldSlide();
  };
  const prevShow = window.showLessonPage;
  window.showLessonPage = function(page){
    prevShow.apply(this, arguments);
    if(page === 'story') setTimeout(()=>{ renderScaffoldSlide(); }, 30);
  };
})();

/* V1.11 HOTFIX: always keep mini-check question inline and add compact Show answer button */
(function applyV111MiniCheckButtonLayout(){
  function escMini(v){
    return String(v == null ? '' : v)
      .replace(/&/g,'&amp;')
      .replace(/</g,'&lt;')
      .replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;');
  }
  function getCurrentLessonV111(){
    try { return typeof lessonForId === 'function' ? lessonForId(activeLessonId) : null; } catch(e){ return null; }
  }
  function getDeckV111(lesson){
    try { return (typeof getRichScaffoldDeck === 'function' ? getRichScaffoldDeck(lesson) : null) || lesson?.scaffold || []; }
    catch(e){ return lesson?.scaffold || []; }
  }
  function answerForV111(lesson, slide, idx){
    if(slide && !Array.isArray(slide) && slide.answer) return String(slide.answer);
    const concept = lesson?.concept || '';
    const title = String(slide?.title || (Array.isArray(slide) ? slide[0] : '') || '').toLowerCase();
    const body = String(slide?.body || (Array.isArray(slide) ? slide[1] : '') || lesson?.short || '');
    const takeaway = String(slide?.takeaway || '');
    if(title.includes('question')) return 'First name the question: what do you want the data or figure to help you decide?';
    if(title.includes('collect')) return 'Collect the values first so every calculation uses the right data.';
    if(title.includes('sort')) return 'Sort the values from low to high so the pattern and median are easier to see.';
    if(title.includes('mean')) return 'The mean is the average or balance point: add the values, then divide by how many values there are.';
    if(title.includes('median')) return 'The median is the middle value after sorting; it often stays steadier when an outlier appears.';
    if(title.includes('mode')) return 'The mode is the value that appears most often.';
    if(concept === 'central_tendency') return 'Mean, median, and mode are three useful ways to describe the center of a dataset.';
    if(concept === 'outliers') return 'An outlier can pull the mean away from the usual group, so compare it with the median.';
    if(concept === 'standard_deviation') return 'Standard deviation describes how spread out values are around the center.';
    if(concept === 'normalization') return 'Normalization puts different measurements onto one fair scale before comparing them.';
    if(concept === 'correlation_heatmap') return 'Correlation asks whether two measurements move together; it is a clue, not proof of causation.';
    if(concept === 'gene_heatmap') return 'Gene heatmaps use rows, columns, and colors to show expression patterns across samples.';
    if(concept === 'umap') return 'UMAP places similar samples or cells near one another, but labels need evidence.';
    if(concept === 'pca') return 'PCA helps reveal sample structure, outliers, and possible batch effects.';
    if(concept === 'volcano') return 'A volcano plot combines the size of a change with statistical evidence.';
    if(concept === 'summary') return 'A strong explanation combines the visual pattern, metadata, statistics, and biology.';
    if(takeaway) return takeaway;
    return body || 'Use the visual, example, and big idea to answer in your own words.';
  }
  function currentSlideV111(){
    const lesson = getCurrentLessonV111();
    const deck = getDeckV111(lesson);
    const idx = Math.max(0, Math.min(activeSlideIndex || 0, Math.max(0, deck.length - 1)));
    return { lesson, slide: deck[idx] || null, idx };
  }
  function questionForV111(quiz, slide){
    if(slide && !Array.isArray(slide) && slide.check) return String(slide.check);
    const text = (window.OMICS_I18N.sourceText(quiz) || '').replace(/^\s*Mini-check:\s*/i,'').trim();
    return text || 'In one sentence, how would you explain this step?';
  }
  function patchMiniChecksV111(){
    const root = document.getElementById('scaffoldSlide');
    if(!root) return;
    const { lesson, slide, idx } = currentSlideV111();
    root.querySelectorAll('.slideMiniQuiz').forEach((quiz, n)=>{
      if(quiz.dataset.v111Ready === '1') return;
      const question = questionForV111(quiz, slide);
      const answerId = `miniCheckAnswerV111_${activeLessonId || 'lesson'}_${idx}_${n}`.replace(/[^a-zA-Z0-9_]/g,'_');
      const answer = answerForV111(lesson, slide, idx);
      quiz.innerHTML = window.OMICS_I18N.html(`
        <div class="miniCheckMain">
          <span class="miniCheckLabel">Mini-check:</span>
          <span class="miniCheckQuestion">${escMini(question)}</span>
        </div>
        <button class="miniAnswerBtn miniAnswerBtnSmall" type="button" aria-controls="${answerId}" onclick="window.toggleMiniCheckAnswer('${answerId}')">Show answer</button>
        <div id="${answerId}" class="miniAnswerBox" hidden><b>Suggested answer:</b> ${escMini(answer)}</div>
      `);
      quiz.dataset.v111Ready = '1';
    });
  }
  function fixScaffoldNavV111(){
    let total = 1;
    try { total = Math.max(1, getDeckV111(getCurrentLessonV111()).length || 1); } catch(e) {}
    const idx = Math.max(0, Math.min(activeSlideIndex || 0, total - 1));
    const buttons = Array.from(document.querySelectorAll('.scaffoldControls button'));
    const prev = buttons.find(btn => /previous/i.test(window.OMICS_I18N.sourceText(btn) || ''));
    const next = buttons.find(btn => /next|all steps/i.test(window.OMICS_I18N.sourceText(btn) || ''));
    if(prev){
      const disabled = idx <= 0;
      window.OMICS_I18N.setText(prev,'◀ Previous step');
      prev.disabled = disabled;
      prev.classList.toggle('disabled', disabled);
      prev.setAttribute('aria-disabled', disabled ? 'true' : 'false');
    }
    if(next){
      const disabled = idx >= total - 1;
      window.OMICS_I18N.setText(next,'Next step ▶');
      next.disabled = disabled;
      next.classList.toggle('disabled', disabled);
      next.setAttribute('aria-disabled', disabled ? 'true' : 'false');
    }
  }
  const previousRenderScaffoldSlideV111 = (typeof renderScaffoldSlide === 'function') ? renderScaffoldSlide : null;
  if(previousRenderScaffoldSlideV111){
    renderScaffoldSlide = function(){
      previousRenderScaffoldSlideV111.apply(this, arguments);
      patchMiniChecksV111();
      fixScaffoldNavV111();
    };
  }
  const previousToggleMiniCheckAnswerV111 = window.toggleMiniCheckAnswer;
  window.toggleMiniCheckAnswer = function(id){
    const box = document.getElementById(id);
    if(!box){ if(previousToggleMiniCheckAnswerV111) previousToggleMiniCheckAnswerV111(id); return; }
    const isHidden = box.hasAttribute('hidden');
    if(isHidden) box.removeAttribute('hidden'); else box.setAttribute('hidden','');
    const btn = box.parentElement && box.parentElement.querySelector(`[aria-controls="${id}"]`);
    if(btn) window.OMICS_I18N.setText(btn,isHidden ? 'Hide answer' : 'Show answer');
  };
  const previousNextScaffoldSlideV111 = window.nextScaffoldSlide;
  window.nextScaffoldSlide = function(){
    const total = Math.max(1, getDeckV111(getCurrentLessonV111()).length || 1);
    if((activeSlideIndex || 0) < total - 1) activeSlideIndex = (activeSlideIndex || 0) + 1;
    else activeSlideIndex = total - 1;
    if(previousRenderScaffoldSlideV111) renderScaffoldSlide(); else if(previousNextScaffoldSlideV111) previousNextScaffoldSlideV111();
    setTimeout(()=>{ patchMiniChecksV111(); fixScaffoldNavV111(); }, 0);
  };
  const previousPrevScaffoldSlideV111 = window.prevScaffoldSlide;
  window.prevScaffoldSlide = function(){
    if((activeSlideIndex || 0) > 0) activeSlideIndex = (activeSlideIndex || 0) - 1;
    else activeSlideIndex = 0;
    if(previousRenderScaffoldSlideV111) renderScaffoldSlide(); else if(previousPrevScaffoldSlideV111) previousPrevScaffoldSlideV111();
    setTimeout(()=>{ patchMiniChecksV111(); fixScaffoldNavV111(); }, 0);
  };
  document.addEventListener('click', () => setTimeout(()=>{ patchMiniChecksV111(); fixScaffoldNavV111(); }, 0), true);
  if(document.readyState !== 'loading') setTimeout(()=>{ patchMiniChecksV111(); fixScaffoldNavV111(); }, 0);
  document.addEventListener('DOMContentLoaded', ()=>setTimeout(()=>{ patchMiniChecksV111(); fixScaffoldNavV111(); }, 0));
})();


/* V1.12 FINAL HOTFIX: left-aligned mini-check prompt + answer button + reliable music unmute */
(function applyV112MiniCheckAndMusicHotfix(){
  const CACHE_FIX_VERSION = 'v1.12';

  function escV112(v){
    return String(v == null ? '' : v)
      .replace(/&/g,'&amp;')
      .replace(/</g,'&lt;')
      .replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;');
  }
  function currentLessonV112(){
    try { return (typeof lessonForId === 'function') ? lessonForId(activeLessonId) : null; } catch(e){ return null; }
  }
  function currentDeckV112(lesson){
    try { return ((typeof getRichScaffoldDeck === 'function') ? getRichScaffoldDeck(lesson) : null) || lesson?.scaffold || []; }
    catch(e){ return lesson?.scaffold || []; }
  }
  function currentSlideV112(){
    const lesson = currentLessonV112();
    const deck = currentDeckV112(lesson);
    const idx = Math.max(0, Math.min(Number(activeSlideIndex || 0), Math.max(0, deck.length - 1)));
    return { lesson, deck, slide: deck[idx] || null, idx };
  }
  function cleanQuestionV112(text){
    return String(text || '')
      .replace(/\s+/g,' ')
      .replace(/^\s*Mini-check:\s*/i,'')
      .replace(/^\s*Suggested answer:\s*/i,'')
      .trim();
  }
  function questionForV112(quiz, slide){
    if(slide && !Array.isArray(slide) && slide.check) return String(slide.check).trim();
    const prompt = quiz.querySelector('.miniCheckPrompt, .miniCheckMain, .miniCheckQuestion');
    const raw = prompt ? window.OMICS_I18N.sourceText(prompt) : window.OMICS_I18N.sourceText(quiz);
    return cleanQuestionV112(raw) || 'In one sentence, how would you explain this step?';
  }
  function existingAnswerForV112(quiz){
    const box = quiz?.querySelector?.('.miniAnswerBox');
    if(!box) return '';
    return String(window.OMICS_I18N.sourceText(box) || '').replace(/^\s*Suggested answer:\s*/i, '').trim();
  }
  function answerForV112(lesson, slide, existingAnswer=''){
    if(slide && !Array.isArray(slide) && slide.answer) return String(slide.answer);
    const concept = lesson?.concept || '';
    const title = String(slide?.title || (Array.isArray(slide) ? slide[0] : '') || '').toLowerCase();
    const body = String(slide?.body || (Array.isArray(slide) ? slide[1] : '') || lesson?.short || '');
    const takeaway = String(slide?.takeaway || '');
    const q = String(slide?.check || '').toLowerCase();
    if(q.includes('correlation')) return 'Correlation asks whether two variables tend to move together, but it does not prove that one causes the other.';
    if(title.includes('question')) return 'First ask what you want to learn from the data; the question should guide the statistic or plot you choose.';
    if(title.includes('collect')) return 'Collect the values first so every calculation and comparison uses the right data.';
    if(title.includes('sort')) return 'Sort values from low to high when you need to find the median or inspect the pattern.';
    if(title.includes('mean')) return 'The mean is the average or balance point: add the values and divide by how many values there are.';
    if(title.includes('median')) return 'The median is the middle value after sorting, and it often stays steadier when outliers appear.';
    if(title.includes('mode')) return 'The mode is the value that appears most often.';
    if(title.includes('outlier')) return 'An outlier is far from the main group and can pull the mean away from the usual values.';
    if(title.includes('spread') || title.includes('standard')) return 'Spread describes how far values are from the center; a wider group is less consistent.';
    if(title.includes('normal')) return 'Normalization puts different measurements onto a fair shared scale before comparison.';
    if(title.includes('correlation')) return 'Correlation asks whether two measurements move together; it is a relationship clue, not proof of causation.';
    if(title.includes('heatmap')) return 'A heatmap uses color to make high, low, or related values easier to see.';
    if(title.includes('umap')) return 'UMAP places similar dots near each other, but cluster names need supporting evidence.';
    if(title.includes('pca')) return 'PCA helps reveal sample structure, outliers, and possible batch effects before interpretation.';
    if(title.includes('volcano')) return 'A volcano plot combines size of change with statistical support to highlight candidates.';
    if(concept === 'central_tendency') return 'Mean, median, and mode are three useful ways to describe the center of a dataset.';
    if(concept === 'outliers') return 'Outliers can pull the mean, so compare the mean with the median to understand the usual value.';
    if(concept === 'standard_deviation') return 'Standard deviation describes the usual distance of values from the mean.';
    if(concept === 'normalization') return 'Normalization makes different measurements comparable by placing them on a common scale.';
    if(concept === 'correlation_heatmap') return 'Correlation asks whether two measurements move together; stronger color means a stronger relationship.';
    if(concept === 'gene_heatmap') return 'Rows, columns, and colors work together to show expression patterns across samples.';
    if(concept === 'umap') return 'Nearby UMAP dots are similar, but labels should come from evidence such as markers or metadata.';
    if(concept === 'pca') return 'PCA helps check sample structure and batch effects before trusting biological interpretation.';
    if(concept === 'volcano') return 'A volcano plot highlights changes that are both large and statistically supported.';
    if(takeaway) return takeaway;
    if(body) return body;
    if(existingAnswer) return existingAnswer;
    return 'Use the step idea and give one short reason in your own words.';
  }
  function normalizeMiniCheckV112(quiz, n){
    if(!quiz) return;
    const {lesson, slide, idx} = currentSlideV112();
    const question = questionForV112(quiz, slide);
    const existingAnswer = existingAnswerForV112(quiz);
    const answer = answerForV112(lesson, slide, existingAnswer);
    const id = `miniCheckAnswerV112_${activeLessonId || 'lesson'}_${idx}_${n}`.replace(/[^a-zA-Z0-9_]/g,'_');
    // Always rebuild. Previous hotfixes sometimes put the question into a separate right-aligned grid cell.
    quiz.classList.add('miniCheckWithAnswerV112');
    quiz.innerHTML = window.OMICS_I18N.html(`
      <div class="miniCheckPrompt"><b>Mini-check:</b> <span class="miniCheckQuestion">${escV112(question)}</span></div>
      <button class="miniAnswerBtn miniAnswerBtnSmall" type="button" aria-controls="${id}" data-mini-answer-target="${id}">Show answer</button>
      <div id="${id}" class="miniAnswerBox" hidden><b>Suggested answer:</b> ${escV112(answer)}</div>
    `);
    quiz.dataset.v112Ready = `${CACHE_FIX_VERSION}:${activeLessonId || ''}:${idx}:${question}`;
  }
  function patchMiniChecksV112(){
    const root = document.getElementById('scaffoldSlide');
    if(!root) return;
    root.querySelectorAll('.slideMiniQuiz').forEach((quiz, n)=>{
      const {idx} = currentSlideV112();
      const desiredKey = `${CACHE_FIX_VERSION}:${activeLessonId || ''}:${idx}:${questionForV112(quiz, currentSlideV112().slide)}`;
      if(quiz.dataset.v112Ready !== desiredKey || !quiz.querySelector('.miniAnswerBtn')) normalizeMiniCheckV112(quiz, n);
    });
  }
  function patchScaffoldNavV112(){
    const {deck, idx} = currentSlideV112();
    const total = Math.max(1, deck.length || 1);
    const buttons = Array.from(document.querySelectorAll('.scaffoldControls button'));
    const prev = buttons.find(btn => /previous/i.test(window.OMICS_I18N.sourceText(btn) || ''));
    const next = buttons.find(btn => /next|all steps/i.test(window.OMICS_I18N.sourceText(btn) || ''));
    if(prev){
      const disabled = idx <= 0;
      window.OMICS_I18N.setText(prev,'◀ Previous step');
      prev.disabled = disabled;
      prev.classList.toggle('disabled', disabled);
      prev.setAttribute('aria-disabled', disabled ? 'true' : 'false');
    }
    if(next){
      const disabled = idx >= total - 1;
      window.OMICS_I18N.setText(next,'Next step ▶');
      next.disabled = disabled;
      next.classList.toggle('disabled', disabled);
      next.setAttribute('aria-disabled', disabled ? 'true' : 'false');
    }
  }
  function patchOverviewV112(){
    patchMiniChecksV112();
    patchScaffoldNavV112();
  }
  window.toggleMiniCheckAnswer = function(id){
    const box = document.getElementById(id);
    if(!box) return;
    const hidden = box.hasAttribute('hidden');
    if(hidden) box.removeAttribute('hidden'); else box.setAttribute('hidden','');
    const btn = box.parentElement && box.parentElement.querySelector(`.miniAnswerBtn[aria-controls="${id}"], .miniAnswerBtn`);
    if(btn) window.OMICS_I18N.setText(btn,hidden ? 'Hide answer' : 'Show answer');
  };
  document.addEventListener('click', function(ev){
    const btn = ev.target && ev.target.closest && ev.target.closest('.miniAnswerBtn[data-mini-answer-target]');
    if(!btn) return;
    ev.preventDefault();
    ev.stopPropagation();
    window.toggleMiniCheckAnswer(btn.getAttribute('data-mini-answer-target'));
  }, true);

  const oldRenderV112 = (typeof renderScaffoldSlide === 'function') ? renderScaffoldSlide : null;
  if(oldRenderV112){
    renderScaffoldSlide = function(){
      oldRenderV112.apply(this, arguments);
      setTimeout(patchOverviewV112, 0);
      setTimeout(patchOverviewV112, 80);
      setTimeout(patchOverviewV112, 250);
    };
  }
  const oldShowLessonPageV112 = window.showLessonPage;
  if(typeof oldShowLessonPageV112 === 'function'){
    window.showLessonPage = function(page){
      oldShowLessonPageV112.apply(this, arguments);
      if(page === 'story'){
        setTimeout(patchOverviewV112, 0);
        setTimeout(patchOverviewV112, 80);
        setTimeout(patchOverviewV112, 250);
        setTimeout(patchOverviewV112, 700);
      }
    };
  }
  const oldNextV112 = window.nextScaffoldSlide;
  if(typeof oldNextV112 === 'function'){
    window.nextScaffoldSlide = function(){
      const {deck, idx} = currentSlideV112();
      const total = Math.max(1, deck.length || 1);
      if(idx < total - 1) oldNextV112.apply(this, arguments);
      else activeSlideIndex = total - 1;
      setTimeout(patchOverviewV112, 0);
      setTimeout(patchOverviewV112, 100);
    };
  }
  const oldPrevV112 = window.prevScaffoldSlide;
  if(typeof oldPrevV112 === 'function'){
    window.prevScaffoldSlide = function(){
      if((activeSlideIndex || 0) > 0) oldPrevV112.apply(this, arguments);
      else activeSlideIndex = 0;
      setTimeout(patchOverviewV112, 0);
      setTimeout(patchOverviewV112, 100);
    };
  }
  if(window.MutationObserver && document.body){
    const obs = new MutationObserver(()=>{
      if(document.getElementById('scaffoldSlide')) setTimeout(patchOverviewV112, 0);
    });
    obs.observe(document.body, {childList:true, subtree:true, characterData:true});
  }

  function installReliableMusicToggleV200(){
    const ids = ['musicToggle','menuMuteToggle'];
    let installed = false;
    let lastMusicClickAt = 0;
    const handler = function(ev){
      if(ev){ ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation?.(); }
      const now = performance.now ? performance.now() : Date.now();
      if(now - lastMusicClickAt < 320) return;
      lastMusicClickAt = now;
      if(typeof isPhoneAudioViewport === 'function' && isPhoneAudioViewport()){
        const audio = (typeof bgMusicEl === 'function') ? bgMusicEl() : document.getElementById('bgMusic');
        if(audio){ audio.defaultMuted = false; audio.muted = false; }
      } else if(typeof ensureMusicGainFromGesture === 'function') {
        ensureMusicGainFromGesture();
      }
      if(typeof resumeMusicAudioContext === 'function') resumeMusicAudioContext();
      if(typeof toggleBackgroundMusic === 'function') toggleBackgroundMusic();
    };
    ids.forEach(id=>{
      const oldBtn = document.getElementById(id);
      if(!oldBtn || oldBtn.dataset.v200Music === '1') return;
      const btn = oldBtn.cloneNode(true);
      btn.dataset.v200Music = '1';
      oldBtn.parentNode.replaceChild(btn, oldBtn);
      btn.addEventListener('pointerup', handler, true);
      btn.addEventListener('touchend', handler, {capture:true, passive:false});
      btn.addEventListener('click', handler, true);
      installed = true;
    });
    const audio = (typeof bgMusicEl === 'function') ? bgMusicEl() : document.getElementById('bgMusic');
    if(audio && audio.dataset.v200MusicEvents !== '1'){
      audio.dataset.v200MusicEvents = '1';
      ['play','playing','pause','ended','volumechange'].forEach(evt=>{
        audio.addEventListener(evt, ()=>{ if(typeof updateMusicButton === 'function') updateMusicButton(); });
      });
    }
    if(installed && typeof applyPhoneMusicPolicy === 'function') applyPhoneMusicPolicy();
    if(typeof updateMusicButton === 'function') updateMusicButton();
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', installReliableMusicToggleV200);
  else installReliableMusicToggleV200();
  setTimeout(installReliableMusicToggleV200, 500);
  setTimeout(patchOverviewV112, 500);
})();


/* V1.14 mini-check answer reveal hardening: button always expands/collapses visible answer */
(function(){
  const MINI_CHECK_FIX_VERSION = '1.14';
  function safeEsc(v){
    return String(v == null ? '' : v)
      .replace(/&/g,'&amp;')
      .replace(/</g,'&lt;')
      .replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;');
  }
  function currentLessonV114(){
    try { return (typeof lessonForId === 'function') ? lessonForId(activeLessonId) : null; } catch(e){ return null; }
  }
  function currentStepsV114(lesson){
    try {
      const rich = (typeof getRichScaffoldDeck === 'function') ? getRichScaffoldDeck(lesson) : null;
      return rich || (lesson && lesson.scaffold) || [];
    } catch(e){ return (lesson && lesson.scaffold) || []; }
  }
  function currentSlideV114(){
    const lesson = currentLessonV114();
    const steps = currentStepsV114(lesson);
    const idx = Math.max(0, Math.min(Number(activeSlideIndex || 0), Math.max(0, steps.length - 1)));
    return {lesson, steps, idx, slide: steps[idx] || {}};
  }
  function answerV114(lesson, slide){
    if(typeof miniCheckAnswerForScaffold === 'function'){
      try { return miniCheckAnswerForScaffold(lesson, slide, activeSlideIndex || 0); } catch(e){}
    }
    const concept = (lesson && lesson.concept) || '';
    const title = String((slide && slide.title) || '').toLowerCase();
    const question = String((slide && slide.check) || '').toLowerCase();
    const takeaway = String((slide && slide.takeaway) || '');
    const body = String((slide && slide.body) || (lesson && lesson.short) || '');
    if(question.includes('causation') || question.includes('correlation')) return 'A strong correlation shows two variables move together, but it does not prove that one caused the other. You need extra evidence, context, or an experiment to support causation.';
    if(title.includes('question')) return 'Start by asking what you want to learn from the data. The question should guide which statistic or visualization you choose.';
    if(title.includes('mean')) return 'The mean is the average or balance point: add the values and divide by how many values there are.';
    if(title.includes('median')) return 'The median is the middle value after sorting. It often stays steadier when outliers appear.';
    if(title.includes('mode')) return 'The mode is the value that appears most often.';
    if(title.includes('sort')) return 'Sort values from low to high when you need to find the median or inspect a pattern.';
    if(title.includes('collect')) return 'Collect the values first so every calculation and comparison starts from the right data.';
    if(title.includes('outlier')) return 'An outlier is far from the main group and can pull the mean away from the usual values.';
    if(title.includes('spread') || title.includes('standard')) return 'Spread describes how far values are from the center. A wider group is less consistent.';
    if(title.includes('normal')) return 'Normalization puts different measurements onto a fair shared scale before comparison.';
    if(title.includes('heatmap')) return 'A heatmap uses color to make high, low, or related values easier to see.';
    if(title.includes('umap')) return 'UMAP places similar dots near each other, but cluster names need supporting evidence.';
    if(title.includes('pca')) return 'PCA helps reveal sample structure, outliers, and possible batch effects before interpretation.';
    if(title.includes('volcano')) return 'A volcano plot combines size of change with statistical support to highlight candidates.';
    if(concept === 'central_tendency') return 'Mean, median, and mode are three useful ways to describe the center of a dataset.';
    if(concept === 'outliers') return 'Outliers can pull the mean, so compare the mean with the median to understand the usual value.';
    if(concept === 'standard_deviation') return 'Standard deviation describes the usual distance of values from the mean.';
    if(concept === 'normalization') return 'Normalization makes different measurements comparable by placing them on a common scale.';
    if(concept === 'correlation_heatmap') return 'Correlation asks whether two measurements move together. Stronger color means a stronger relationship, not proof of causation.';
    if(concept === 'gene_heatmap') return 'Rows, columns, and colors work together to show expression patterns across samples.';
    if(concept === 'umap') return 'Nearby UMAP dots are similar, but labels should come from evidence such as markers or metadata.';
    if(concept === 'pca') return 'PCA helps check sample structure and batch effects before trusting biological interpretation.';
    if(concept === 'volcano') return 'A volcano plot highlights changes that are both large and statistically supported.';
    return takeaway || body || 'Use the example and big idea to explain the step in your own words.';
  }
  function questionTextV114(quiz, slide){
    if(slide && slide.check) return String(slide.check);
    const clone = quiz.cloneNode(true);
    clone.querySelectorAll('button,.miniAnswerBox').forEach(n => n.remove());
    const txt = window.OMICS_I18N.sourceText(clone) || '';
    return txt.replace(/^\s*Mini-check:\s*/i,'').trim() || 'In one sentence, how would you explain this step to someone new to the topic?';
  }
  function normalizeQuizV114(quiz, n){
    if(!quiz) return;
    const {lesson, slide, idx} = currentSlideV114();
    const question = questionTextV114(quiz, slide);
    const answer = answerV114(lesson, slide);
    const id = `miniCheckAnswerV114_${activeLessonId || 'lesson'}_${idx}_${n}`.replace(/[^a-zA-Z0-9_]/g,'_');
    quiz.className = (quiz.className || '').replace(/\bminiCheckWithAnswer\w*\b/g,'').trim() + ' miniCheckWithAnswer miniCheckV114';
    quiz.dataset.v114Ready = `${MINI_CHECK_FIX_VERSION}:${activeLessonId || ''}:${idx}:${question}`;
    quiz.innerHTML = window.OMICS_I18N.html(`
      <div class="miniCheckPrompt"><b>Mini-check:</b><span class="miniCheckQuestion">${safeEsc(question)}</span></div>
      <button class="miniAnswerBtn miniAnswerBtnSmall" type="button" data-mini-answer-target="${id}" aria-controls="${id}" aria-expanded="false">Show answer</button>
      <div id="${id}" class="miniAnswerBox" hidden style="display:none"><b>Suggested answer:</b> ${safeEsc(answer)}</div>
    `);
  }
  function ensureMiniChecksV114(){
    const root = document.getElementById('scaffoldSlide');
    if(!root) return;
    root.querySelectorAll('.slideMiniQuiz').forEach((quiz, n) => {
      const {slide, idx} = currentSlideV114();
      const q = questionTextV114(quiz, slide);
      const wanted = `${MINI_CHECK_FIX_VERSION}:${activeLessonId || ''}:${idx}:${q}`;
      if(quiz.dataset.v114Ready !== wanted || !quiz.querySelector('.miniAnswerBtn') || !quiz.querySelector('.miniAnswerBox')) normalizeQuizV114(quiz, n);
    });
  }
  function setAnswerVisibleV114(btn, show){
    if(!btn) return;
    const id = btn.getAttribute('data-mini-answer-target') || btn.getAttribute('aria-controls');
    const box = id ? document.getElementById(id) : btn.parentElement && btn.parentElement.querySelector('.miniAnswerBox');
    if(!box) return;
    if(show){
      box.hidden = false;
      box.removeAttribute('hidden');
      box.style.display = 'block';
      window.OMICS_I18N.setText(btn,'Hide answer');
      btn.setAttribute('aria-expanded','true');
    } else {
      box.hidden = true;
      box.setAttribute('hidden','');
      box.style.display = 'none';
      window.OMICS_I18N.setText(btn,'Show answer');
      btn.setAttribute('aria-expanded','false');
    }
  }
  window.toggleMiniCheckAnswer = function(id){
    ensureMiniChecksV114();
    const box = document.getElementById(id);
    if(!box) return;
    const btn = document.querySelector(`.miniAnswerBtn[data-mini-answer-target="${id}"], .miniAnswerBtn[aria-controls="${id}"]`) || (box.parentElement && box.parentElement.querySelector('.miniAnswerBtn'));
    const isHidden = box.hidden || box.hasAttribute('hidden') || getComputedStyle(box).display === 'none';
    setAnswerVisibleV114(btn, isHidden);
  };
  function clickMiniAnswerV114(ev){
    const btn = ev.target && ev.target.closest && ev.target.closest('.miniAnswerBtn');
    if(!btn || !btn.closest('.slideMiniQuiz')) return;
    ev.preventDefault();
    ev.stopPropagation();
    ensureMiniChecksV114();
    const freshBtn = document.querySelector(`.miniAnswerBtn[data-mini-answer-target="${btn.getAttribute('data-mini-answer-target') || ''}"]`) || btn;
    const id = freshBtn.getAttribute('data-mini-answer-target') || freshBtn.getAttribute('aria-controls');
    const box = id ? document.getElementById(id) : freshBtn.parentElement && freshBtn.parentElement.querySelector('.miniAnswerBox');
    const isHidden = !box || box.hidden || box.hasAttribute('hidden') || getComputedStyle(box).display === 'none';
    setAnswerVisibleV114(freshBtn, isHidden);
  }
  document.addEventListener('click', clickMiniAnswerV114, true);
  document.addEventListener('pointerup', clickMiniAnswerV114, true);
  const oldRenderV114 = (typeof renderScaffoldSlide === 'function') ? renderScaffoldSlide : null;
  if(oldRenderV114){
    renderScaffoldSlide = function(){
      oldRenderV114.apply(this, arguments);
      setTimeout(ensureMiniChecksV114, 0);
      setTimeout(ensureMiniChecksV114, 80);
      setTimeout(ensureMiniChecksV114, 250);
    };
  }
  window.ensureMiniCheckAnswersVisiblePatch = ensureMiniChecksV114;
  setInterval(ensureMiniChecksV114, 700);
})();


/* V1.15 HARD FIX: force every scaffold mini-check to include a visible answer button. */
(function(){
  const PATCH_VERSION = '1.15';
  function esc(s){
    return String(s ?? '').replace(/[&<>'"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[ch]));
  }
  function cleanQuestion(quiz){
    if(!quiz) return 'In one sentence, how would you explain this step?';
    const clone = quiz.cloneNode(true);
    clone.querySelectorAll('button,.miniAnswerBox,.miniAnswerBoxV115,.miniAnswerBtn,.miniAnswerBtnV115').forEach(n=>n.remove());
    let txt = (window.OMICS_I18N.sourceText(clone) || '').replace(/\s+/g,' ').trim();
    txt = txt.replace(/^Mini-check:\s*/i,'').trim();
    return txt || 'In one sentence, how would you explain this step?';
  }
  function activeLessonConcept(){
    try{
      if(typeof lessonForId === 'function' && typeof activeLessonId !== 'undefined'){
        const lesson = lessonForId(activeLessonId);
        return {lesson, concept: lesson && lesson.concept};
      }
    }catch(e){}
    return {lesson:null, concept:''};
  }
  function answerFor(question){
    const q = String(question || '').toLowerCase();
    const {lesson, concept} = activeLessonConcept();
    const short = lesson && lesson.short ? String(lesson.short) : '';
    try {
      const steps = ((typeof getRichScaffoldDeck === 'function' ? getRichScaffoldDeck(lesson) : null) || (lesson && lesson.scaffold) || []);
      const slide = steps[Math.max(0, Number(activeSlideIndex || 0))];
      if(slide && !Array.isArray(slide) && slide.answer) return String(slide.answer);
    } catch(e) {}
    if(q.includes('correlation') && q.includes('caus')) return 'A strong correlation means two variables move together, but it does not prove one causes the other. You need context, controls, or an experiment to support causation.';
    if(q.includes('correlation')) return 'Correlation asks whether two variables move together: when one changes, does the other tend to change too?';
    if(q.includes('first question') || q.includes('before you ever draw')) return 'First ask what you want to learn from the data; the question should guide the statistic or visualization you choose.';
    if(q.includes('outlier')) return 'An outlier is a value far from the main group. It can pull the mean, so compare mean and median.';
    if(q.includes('mean')) return 'The mean is the average or balance point: add the values and divide by how many values there are.';
    if(q.includes('median')) return 'The median is the middle value after sorting, and it often stays steadier when outliers appear.';
    if(q.includes('mode')) return 'The mode is the value that appears most often.';
    if(q.includes('spread') || q.includes('standard deviation')) return 'Spread tells how far values are from the center; standard deviation summarizes the usual distance from the center.';
    if(q.includes('normal')) return 'Normalization puts different measurements on a fair shared scale before comparison.';
    if(q.includes('heatmap')) return 'A heatmap uses color to reveal patterns, high/low values, or relationships across many entries.';
    if(q.includes('umap')) return 'UMAP places similar samples near each other, but cluster labels should be supported by metadata or markers.';
    if(q.includes('pca')) return 'PCA helps check sample structure, outliers, and possible batch effects before interpretation.';
    if(q.includes('volcano')) return 'A volcano plot highlights features with both large change and strong statistical evidence.';
    if(concept === 'central_tendency') return 'Mean, median, and mode are three ways to describe the center of a dataset.';
    if(concept === 'outliers') return 'Outliers can pull the mean away from the usual values, while the median often stays steadier.';
    if(concept === 'standard_deviation') return 'Standard deviation describes the usual distance of values from the mean.';
    if(concept === 'normalization') return 'Normalization makes different measurements comparable by putting them on a shared scale.';
    if(concept === 'correlation_heatmap') return 'Correlation asks whether two measurements move together; it does not prove causation.';
    if(concept === 'gene_heatmap') return 'Rows, columns, and colors work together to show expression patterns across samples.';
    if(concept === 'umap') return 'Nearby UMAP dots are similar, but labels need supporting evidence.';
    if(concept === 'pca') return 'PCA helps reveal sample structure, outliers, and batch effects.';
    if(concept === 'volcano') return 'Volcano plots combine size of change and evidence strength.';
    return short || 'Use the example and big idea to explain the concept in your own words.';
  }
  function normalizeMiniCheck(quiz, i){
    if(!quiz) return;
    const question = cleanQuestion(quiz);
    const idx = Number(activeSlideIndex || 0);
    const readyKey = `${PATCH_VERSION}:${String((typeof activeLessonId !== 'undefined' && activeLessonId) || 'lesson')}:${idx}:${question}`;
    const hasV115Markup = !!(quiz.querySelector('.miniAnswerBtnV115') && quiz.querySelector('.miniAnswerBoxV115'));
    if(quiz.dataset.v115Ready === readyKey && hasV115Markup) return;
    const id = `mini_answer_v115_${String((typeof activeLessonId !== 'undefined' && activeLessonId) || 'lesson').replace(/[^a-zA-Z0-9_]/g,'_')}_${idx}_${i}`;
    quiz.className = 'slideMiniQuiz miniCheckV115';
    quiz.dataset.v115Ready = readyKey;
    quiz.innerHTML = window.OMICS_I18N.html(`
      <div class="miniCheckMainV115">
        <span class="miniCheckLabelV115">Mini-check:</span>
        <span class="miniCheckQuestionV115">${esc(question)}</span>
      </div>
      <button class="miniAnswerBtnV115" type="button" data-mini-answer-target="${id}" aria-controls="${id}" aria-expanded="false">Show answer</button>
      <div id="${id}" class="miniAnswerBoxV115" hidden style="display:none"><b>Suggested answer:</b> ${esc(answerFor(question))}</div>
    `);
  }
  function scanMiniChecks(){
    document.querySelectorAll('.slideMiniQuiz').forEach((quiz, i)=>normalizeMiniCheck(quiz, i));
  }
  function toggle(btn){
    if(!btn) return;
    const id = btn.getAttribute('data-mini-answer-target') || btn.getAttribute('aria-controls');
    const box = id ? document.getElementById(id) : null;
    if(!box) return;
    const hidden = box.hidden || box.hasAttribute('hidden') || getComputedStyle(box).display === 'none';
    if(hidden){
      box.hidden = false;
      box.removeAttribute('hidden');
      box.style.display = 'block';
      window.OMICS_I18N.setText(btn,'Hide answer');
      btn.setAttribute('aria-expanded','true');
    } else {
      box.hidden = true;
      box.setAttribute('hidden','');
      box.style.display = 'none';
      window.OMICS_I18N.setText(btn,'Show answer');
      btn.setAttribute('aria-expanded','false');
    }
  }
  document.addEventListener('click', ev=>{
    const btn = ev.target && ev.target.closest && ev.target.closest('.miniAnswerBtnV115');
    if(!btn) return;
    ev.preventDefault();
    ev.stopPropagation();
    toggle(btn);
  }, true);
  document.addEventListener('pointerup', ev=>{
    const btn = ev.target && ev.target.closest && ev.target.closest('.miniAnswerBtnV115');
    if(!btn) return;
    ev.preventDefault();
    ev.stopPropagation();
    toggle(btn);
  }, true);
  const oldRender = (typeof renderScaffoldSlide === 'function') ? renderScaffoldSlide : null;
  if(oldRender){
    renderScaffoldSlide = function(){
      oldRender.apply(this, arguments);
      setTimeout(scanMiniChecks, 0);
      setTimeout(scanMiniChecks, 80);
      setTimeout(scanMiniChecks, 250);
    };
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scanMiniChecks);
  else scanMiniChecks();
  const obs = new MutationObserver(()=>scanMiniChecks());
  if(document.body) obs.observe(document.body, {childList:true, subtree:true});
  setInterval(scanMiniChecks, 500);
  window.forceMiniCheckAnswerButtonsV115 = scanMiniChecks;
})();


/* Issues-only update: remove the Explore panel from all teaching-point modals. */
(function removeExplorePanelFromTeachingPoints(){
  function stripExploreFromOpenLesson(){
    document.querySelectorAll('.lessonTab[data-page="visual"]').forEach(btn=>btn.remove());
    const visualPage = document.getElementById('lessonPage_visual');
    if(visualPage) visualPage.remove();
    document.querySelectorAll('button').forEach(btn=>{
      const text = (window.OMICS_I18N.sourceText(btn) || '').trim().toLowerCase();
      if(text === 'play visual' || text === 'replay visual') btn.remove();
    });
  }

  const baseShowLessonPage = window.showLessonPage;
  if(typeof baseShowLessonPage === 'function'){
    window.showLessonPage = function(page){
      if(page === 'visual') page = 'story';
      const result = baseShowLessonPage.apply(this, [page]);
      setTimeout(stripExploreFromOpenLesson, 0);
      setTimeout(stripExploreFromOpenLesson, 80);
      return result;
    };
  }

  window.playLessonViz = function(){
    if(typeof window.showLessonPage === 'function') window.showLessonPage('story');
    stripExploreFromOpenLesson();
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', stripExploreFromOpenLesson);
  else stripExploreFromOpenLesson();
})();

/* V2.20 Story 1 training quality update: concept-first highlight + richer guided visuals */
(function story1TrainingQualityUpdateV220(){
  const baseGetRichScaffoldDeck = (typeof getRichScaffoldDeck === 'function') ? getRichScaffoldDeck : null;

  function heatmapMini(cls=''){
    const cells = ['','warm','warm','gold','gold','','','warm','warm','','','gold','gold','','','','warm','warm','','','warm','warm','',''];
    return `<div class="heatmapGraphic ${cls}"><div class="miniHeatmap">${cells.map(c=>`<span class="${c}"></span>`).join('')}</div></div>`;
  }
  function centeredUmap(caption='Each dot is one cell or sample.'){
    return `<div class="story1CenteredUmap"><div class="umapGraphic"><div class="umapDots clusterA"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="umapDots clusterB"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="umapDots clusterC"><i></i><i></i><i></i><i></i><i></i></div><div class="graphicCaption">${caption}</div></div></div>`;
  }
  function pcaMap(cls='', caption='Samples become a simple PC1/PC2 map.'){
    return `<div class="pcaGraphic ${cls}"><div class="miniAxes"><b class="xlab">PC1</b><b class="ylab">PC2</b></div><div class="pcaDots day1"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="pcaDots day2"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="graphicCaption">${caption}</div></div>`;
  }
  function volcanoPlot(cls='', caption='A graph for two-group gene comparison.'){
    const isFinal = /volcanoFinal/.test(cls || '');
    const asset = isFinal
      ? 'assets/lesson-figures/mira_volcano_step8_candidates.png'
      : 'assets/lesson-figures/mira_volcano_step1_compare_groups.png';
    const alt = isFinal
      ? 'Volcano plot with highlighted blue and red candidate points far from the center and high on the plot, showing stronger differential-expression candidates.'
      : 'Volcano plot showing log2 FC on the x-axis and -log10 p on the y-axis, with blue changed-down points, red changed-up points, gray neutral points, and dashed threshold lines.';
    const label = isFinal
      ? 'Volcano plot reading final candidates: far from center and high up are stronger candidates.'
      : 'Volcano plot comparing two groups: left and right show change, higher points show stronger support.';
    return `<div class="miraVolcanoAsset ${cls || ''}" role="img" aria-label="${label}"><img src="${asset}" alt="${alt}"></div>`;
  }
  function simpleAxisGraphic(){
    return `<div class="axisPracticeCard"><div class="axisPracticePlot"><div class="miniAxes"><b class="xlab">Time (days)</b><b class="ylab">Heart rate (bpm)</b></div><i class="axisPoint p1"></i><i class="axisPoint p2"></i><i class="axisPoint p3"></i></div><div class="axisChecklist"><b>Read first:</b><span>1. x-axis: what goes across?</span><span>2. y-axis: what goes up?</span><span>3. units: days, bpm, mg/dL?</span></div></div>`;
  }

  const decks = {
    toolkit: [
      {
        title:'Start with the question',
        body:'Before choosing a graph, ask what you want to learn from the data. Are you comparing groups, looking for a pattern, or checking something unusual?',
        why:'The question tells you which picture can actually help, instead of choosing a chart just because it looks fancy.',
        visual: vizFlow([
          vizCard('Question','What do I want to know?','❓','blue'),
          vizCard('Picture','Choose a graph with the right job','🖼️','purple'),
          vizCard('Evidence','Use labels and context','🔎','green')
        ], 'Question first, picture second, claim last.'),
        example:'For example, ask “Do treated samples look different from untreated samples?” before choosing a comparison plot.',
        takeaway:'A good data picture starts with a clear question.',
        check:'What should you ask before choosing a graph?'
      },
      {
        title:'Read the axes and units first',
        body:'Most graphs have an x-axis across the bottom and a y-axis up the side. The axis labels and units tell you what the graph is actually measuring.',
        why:'If you skip the axes or units, you might read the graph backward or compare numbers that do not mean the same thing.',
        visual: simpleAxisGraphic(),
        example:'If the x-axis says “time in days” and the y-axis says “heart rate in beats per minute,” you know the graph shows how heart rate changes over time.',
        takeaway:'Always read the x-axis, y-axis, and units before interpreting a graph.',
        check:'What should you read on a graph before interpreting the pattern?'
      },
      {
        title:'Choose a picture with a clear job',
        body:'A beginner-friendly graph usually helps you compare values, group similar items, spot what stands out, or check evidence.',
        why:'Learning the job of the picture helps students understand the idea before memorizing chart names.',
        visual: `<div class="figureQuad easyPlotJobs"><div class="plotFigureCard"><div class="plotFigureTitle">Compare</div>${vizCard('Which is higher?','Use for side-by-side questions.','⚖️','blue')}</div><div class="plotFigureCard"><div class="plotFigureTitle">Group</div>${vizCard('Who belongs together?','Use when similar items gather.','👥','purple')}</div><div class="plotFigureCard"><div class="plotFigureTitle">Spot</div>${vizCard('What looks unusual?','Use when one point stands out.','✨','gold')}</div><div class="plotFigureCard"><div class="plotFigureTitle">Check</div>${vizCard('What supports it?','Use labels and context.','🔎','green')}</div></div>`,
        example:'You can say “I need a comparison picture” before you know the formal plot name.',
        takeaway:'The graph’s job matters more than its fancy name.',
        check:'Which graph job would help you compare two groups?'
      },
      {
        title:'Use pictures with evidence',
        body:'A picture helps organize what you see. Then labels, units, context, and simple checks help you explain it well.',
        why:'A graph is a clue, not the whole answer.',
        visual: vizFlow([
          vizCard('Notice','What pattern do I see?','👀','blue'),
          vizCard('Read labels','What do points and colors mean?','🏷️','purple'),
          vizCard('Check context','What else could explain it?','🧭','gold'),
          vizCard('Claim carefully','Now explain with evidence','✅','green')
        ], 'Strong explanations use both the graph and the evidence around it.'),
        example:'If one group looks higher, check the axis units and group labels before deciding what it means.',
        takeaway:'Use graphs as clues, then support them with evidence.',
        check:'What should you check after seeing an interesting graph pattern?'
      }
    ],

    standard_deviation: [
      {
        title:'The center is not enough',
        body:'Two datasets can share the same mean but have very different spread. Spread means how wide or narrow the values are.',
        why:'The mean is not the whole explanation; two datasets can share a center and still behave very differently.',
        visual: vizTable(['Dataset A','Dataset B'], [['99','0'],['100','100'],['101','200']], 'Both sets have mean 100, but Dataset B is much more spread out.'),
        example:'Two classes can both average 80 on a quiz, but one class might have scores from 78 to 82 while another ranges from 50 to 100.',
        takeaway:'Same mean does not mean same variability.',
        check:'Which dataset looks more spread out?'
      },
      {
        title:'Define deviation',
        body:'A deviation is how far a value is from the mean. It can be negative below the mean or positive above the mean.',
        why:'Standard deviation is built from distances from the mean, so the word deviation needs to be clear first.',
        visual: vizTable(['Value','Mean','Deviation'], [['8','10','8 - 10 = -2'],['10','10','10 - 10 = 0'],['12','10','12 - 10 = +2']], 'Deviation = value minus mean.'),
        example:'If the mean heart rate is 70, then 65 has deviation -5 and 76 has deviation +6.',
        takeaway:'Deviation means distance and direction from the mean.',
        check:'What does deviation mean in plain language?'
      },
      {
        title:'Tight vs wide data',
        body:'Small standard deviation means values cluster close to the mean; large standard deviation means they spread out.',
        why:'Seeing tight and wide examples side by side makes the spread idea easier to remember.',
        visual: vizSplit(
          `<div class="vizStoryTitle">Tight values</div><div class="vizChipRow"><span class="vizChip tone-green">98</span><span class="vizChip tone-green">100</span><span class="vizChip tone-green">102</span></div><div class="vizPanelNote">Close to mean 100 → smaller SD</div>`,
          `<div class="vizStoryTitle">Wide values</div><div class="vizChipRow"><span class="vizChip tone-red">60</span><span class="vizChip tone-red">100</span><span class="vizChip tone-red">140</span></div><div class="vizPanelNote">Far from mean 100 → larger SD</div>`,
          'These are actual example values, not percentages.'
        ),
        example:'A stable biomarker such as 98, 100, 102 has lower SD than noisy readings such as 60, 100, 140.',
        takeaway:'Low SD = tightly grouped. High SD = widely spread.',
        check:'Which type of data has the larger SD: tight or wide?'
      },
      {
        title:'Why square, then square root?',
        body:'Negative and positive deviations can cancel out. Squaring makes every distance positive, and the square root changes the final spread back into a normal distance scale.',
        why:'The table shows both parts of the formula: square first so distances count, then square root so the answer is easier to read.',
        visual: vizTable(['Step','Example','Meaning'], [
          ['Deviations','-2 and +2','Both are 2 away from the mean.'],
          ['Square them','(-2)² = 4 and (+2)² = 4','Both distances now count as positive.'],
          ['Average squared distance','(4 + 4) / 2 = 4','This is the variance in this tiny example.'],
          ['Square root','√4 = 2','Back to a normal distance of 2 units.']
        ], 'Square root is the opposite of squaring: because 2 × 2 = 4, √4 = 2.'),
        example:'If squared distances average to 9, the square root is 3 because 3 × 3 = 9.',
        takeaway:'Squaring stops cancellation; square root turns the answer back into a normal distance.',
        check:'Why do we take the square root after averaging squared deviations?'
      },
      {
        title:'What is a z-score?',
        body:'A z-score tells how far one value is from the mean using standard deviation units. A z-score of +2 means two standard deviations above the mean; -1 means one standard deviation below.',
        why:'This gives the later tool a simple meaning before students see it in formulas or quality-control checks.',
        visual: vizFlow([
          vizCard('Mean','0 SD away','🎯','blue'),
          vizCard('z = +1','1 SD above mean','⬆️','purple'),
          vizCard('z = -1','1 SD below mean','⬇️','green')
        ], 'Z-scores describe distance from the mean using standard deviation as the ruler.'),
        example:'If the mean is 100 and the SD is 10, a value of 120 has z = +2 because it is 20 points, or 2 SDs, above the mean.',
        takeaway:'A z-score is a distance-from-the-mean score measured in SD units.',
        check:'What does a z-score tell you in plain language?'
      },
      {
        title:'Precision medicine example',
        body:'A patient value far from their usual records may be more important than a value that is only a little high or low.',
        why:'Variability matters in medicine because “unusual for this patient” can be clinically meaningful.',
        visual: vizTable(['Week','Glucose reading'], [['1','101'],['2','99'],['3','100'],['4','138']], 'The first three readings are tightly grouped. The final reading is much farther from that patient’s usual records.'),
        example:'A lab value far outside a patient’s usual readings may deserve extra attention.',
        takeaway:'Spread helps define what unusual means for that patient’s readings.',
        check:'Why is spread useful alongside the mean in patient monitoring?'
      }
    ],

    correlation_heatmap: [
      {
        title:'Start with pairs',
        body:'Correlation compares two variables at a time and asks whether they rise or fall together across the same samples.',
        why:'The pairwise idea comes first; then the full matrix feels intuitive.',
        visual: vizSplit(
          `<div class="vizStoryTitle">Example pair</div>${vizTable(['Sample','Heart rate','Temperature'], [['A','72','36.8'],['B','78','37.2'],['C','85','37.7']], '')}`,
          `${vizCard('Move together','Both values increase across samples.','🔗','blue')}<div class="vizPanelNote">This is the intuition behind positive correlation.</div>`,
          'Correlation begins by comparing two variables at once.'
        ),
        example:'If heart rate and temperature both rise together across the same samples, the correlation may be positive.',
        takeaway:'Correlation asks whether two measurements move together.',
        check:'What is the first question correlation asks about two variables?'
      },
      {
        title:'Calculate one correlation value',
        body:'A correlation value is a number from -1 to +1. Near +1 means two variables usually move up together; near -1 means one goes up while the other goes down; near 0 means little pattern.',
        why:'This shows that the numbers in the matrix are relationship scores, not normalized age, heart-rate, or cholesterol values.',
        visual: vizSplit(
          `${vizTable(['Sample','HR','Cholesterol'], [['A','70','150'],['B','78','165'],['C','86','180']], '')}`,
          `${vizCard('Correlation ≈ +1','HR and cholesterol rise together in this tiny example.','📈','green')}<div class="vizPanelNote">Real software calculates this across all samples.</div>`,
          'The result is one relationship score for that pair of variables.'
        ),
        example:'If HR and cholesterol tend to rise together across patients, their correlation value may be positive.',
        takeaway:'Correlation values are relationship scores from -1 to +1.',
        check:'Are the numbers inside a correlation matrix raw values, normalized values, or relationship scores?'
      },
      {
        title:'Build a matrix',
        body:'A correlation matrix is a table that compares every variable with every other variable. The same names appear in the rows and columns, and each cell is a correlation score.',
        why:'The matrix turns many pairwise comparisons into one organized view.',
        visual: vizTable(['','Age','HR','Chol'], [['Age','1.00','0.20','0.34'],['HR','0.20','1.00','0.55'],['Chol','0.34','0.55','1.00']], 'These are correlation scores. The diagonal is 1.00 because each variable perfectly matches itself.'),
        example:'Age-HR = 0.20 means Age and HR have a weak positive relationship in this example, not that age was normalized to 0.20.',
        takeaway:'A matrix is a table of pairwise relationship scores.',
        check:'Why is the diagonal of a correlation matrix usually strongest?'
      },
      {
        title:'Turn the matrix into color',
        body:'A heatmap makes strong and weak correlations easier to scan. Each cell color represents the strength and direction of one correlation value.',
        why:'Color helps the eye find the strongest relationships quickly.',
        visual: `<div class="centeredHeatmapPanel"><div class="plotFigureCard compactPlotCard"><div class="plotFigureTitle">Correlation heatmap</div><div class="heatmapGraphic centeredHeatmapGraphic"><div class="miniHeatmap"><span class="warm"></span><span></span><span class="gold"></span><span></span><span class="warm"></span><span></span><span class="gold"></span><span></span><span class="warm"></span></div><div class="graphicCaption">The heatmap is the matrix shown as color.</div></div></div></div>`,
        example:'A darker or warmer cell can help you notice a stronger relationship quickly, then you read the row and column labels to identify the variables.',
        takeaway:'Heatmaps turn many pairwise relationships into one readable picture.',
        check:'What does the color of one heatmap cell stand for?'
      },
      {
        title:'Read a small heatmap example',
        body:'Read a heatmap cell by following three steps: find the strong color, read the row label, read the column label, then explain the relationship carefully.',
        why:'A small example shows exactly how to move from color to interpretation.',
        visual: `<div class="figureSupportGrid"><div class="plotFigureCard"><div class="plotFigureTitle">Small reading example</div>${vizTable(['','Sleep','Energy','Screen'], [['Sleep','1.00','0.80','-0.60'],['Energy','0.80','1.00','-0.40'],['Screen','-0.60','-0.40','1.00']], '')}</div><div class="supportFlowCard"><div class="supportStep"><b>Strong cell</b><span>Sleep and Energy = 0.80</span></div><div class="supportArrow">→</div><div class="supportStep"><b>Careful reading</b><span>More sleep is associated with more energy in this example.</span></div></div></div>`,
        example:'A Sleep-Energy value of 0.80 means they move together strongly in this example; it does not prove sleep is the only cause of energy.',
        takeaway:'A strong cell becomes meaningful only after you read its row and column labels.',
        check:'What should you read immediately after spotting a strong cell?'
      },
      {
        title:'Funny causation warning',
        body:'Correlation is association, not proof of causation. Association means two things move together. Causation means one thing directly makes the other change.',
        why:'Funny examples make the warning easy to remember: two numbers can dance together without one bossing the other around.',
        visual: vizSplit(
          `${vizTable(['Festival hour','Pirate hats sold','Lemonade sold'], [['10 AM','2','5'],['12 PM','12','30'],['2 PM','25','70']], '')}`,
          `${vizCard('Funny clue','Pirate hats and lemonade both rise.','🏴‍☠️','gold')}<div class="vizPanelNote">Buying a pirate hat probably did not make people thirsty. Hot weather and a busy festival could raise both numbers.</div>`,
          'A shared outside reason can make two numbers change together.'
        ),
        example:'If ice cream sales and sunglasses sales both rise on hot days, ice cream did not cause sunglasses. Hot weather may explain both.',
        takeaway:'Use correlation as a clue, not as automatic proof of cause.',
        check:'Why is a strong correlation not enough to prove causation?'
      }
    ],

    gene_heatmap: [
      {
        title:'Rows, columns, and color first',
        body:'Rows are one type of item, such as genes or samples. Columns are another type of item, such as conditions or groups. Color shows the measured value, such as high or low expression.',
        why:'Students need the map key before interpreting the pattern.',
        visual: `<div class="figureSupportGrid"><div class="plotFigureCard centeredTeachingFigure"><div class="plotFigureTitle">Gene-expression heatmap</div>${heatmapMini('centeredHeatmapGraphic')}<div class="graphicCaption">Rows × columns become colored cells.</div></div><div class="supportFlowCard"><div class="supportStep"><b>Rows</b><span>Genes or samples</span></div><div class="supportStep"><b>Columns</b><span>Samples, groups, or conditions</span></div><div class="supportStep"><b>Color</b><span>Measured value, such as expression</span></div></div></div>`,
        example:'In one common gene-expression heatmap, rows are genes and columns are patient samples.',
        takeaway:'Read rows, columns, and the color key before interpreting the pattern.',
        check:'What do rows, columns, and color tell you in a heatmap?'
      },
      {
        title:'Columns are samples',
        body:'Columns can stand for samples, cells, patients, time points, treatments, or experimental conditions.',
        why:'A small heatmap keeps the grid visible while you learn what columns mean.',
        visual: `<div class="figureSupportGrid"><div class="plotFigureCard centeredTeachingFigure"><div class="plotFigureTitle">Example heatmap</div>${heatmapMini('centeredHeatmapGraphic')}<div class="graphicCaption">Each column can be a sample or condition.</div></div><div class="supportFlowCard"><div class="supportStep"><b>Column 1</b><span>Sample A</span></div><div class="supportStep"><b>Column 2</b><span>Patient B</span></div><div class="supportStep"><b>Column 3</b><span>Treatment C</span></div></div></div>`,
        example:'A column might be one patient sample, one cell, or one treatment condition.',
        takeaway:'Columns identify the samples or conditions being compared.',
        check:'What kinds of things can the columns stand for?'
      },
      {
        title:'Color is the signal',
        body:'Color shows how high or low the expression is, so always check the legend before interpreting the pattern.',
        why:'Without the legend, warm or cool colors can be interpreted in the wrong direction.',
        visual: `<div class="figureSupportGrid"><div class="plotFigureCard centeredLegendPanel"><div class="plotFigureTitle">Color legend</div><div class="legendCenterBox">${vizBadgeRow([['Cool = lower','blue'],['Warm = higher','red']])}</div><div class="graphicCaption">Center the legend first, then read the colors.</div></div><div class="supportFlowCard"><div class="supportStep"><b>Ask first</b><span>What value does this color represent?</span></div><div class="supportArrow">→</div><div class="supportStep"><b>Then interpret</b><span>High or low expression depends on the legend.</span></div></div></div>`,
        example:'A warm cell may indicate a gene is more highly expressed in that sample or condition.',
        takeaway:'Always read the color scale before you interpret a heatmap.',
        check:'Why should you check the legend before interpreting heatmap colors?'
      },
      {
        title:'Look for blocks',
        body:'Blocks of similar color can suggest co-expressed genes or a shared sample pattern.',
        why:'The block pattern is the main visual clue that makes heatmaps useful.',
        visual: vizFlow([
          vizCard('Gene block','Several genes share a pattern','🧩','blue'),
          vizCard('Sample block','A subgroup of samples looks similar','👥','purple'),
          vizCard('Possible pattern','Now ask what biology or condition explains it','🔎','gold')
        ], 'Blocks can hint at pathways, signatures, or sample groups.'),
        example:'A warm block across treatment samples may suggest a treatment-response pattern.',
        takeaway:'Shared color blocks are clues to coordinated behavior.',
        check:'What can a strong color block suggest in a gene-expression heatmap?'
      },
      {
        title:'Support the block',
        body:'A block of similar colors may suggest a real biological pattern, but it is a clue, not proof.',
        why:'Heatmaps are powerful, but easy to over-interpret without context.',
        visual: vizFlow([
          vizCard('Normalize','Make the scale fair','📐','green'),
          vizCard('Read metadata','Condition, batch, tissue','🏷️','purple'),
          vizCard('Follow up','Check genes, pathways, or tests','✅','blue')
        ], 'Check normalization, metadata, batch effects, and follow-up before trusting the block.'),
        example:'A sample block might reflect treatment group, or it might reflect collection day if the metadata is not checked.',
        takeaway:'A heatmap block becomes stronger when the context agrees.',
        check:'What extra checks help you trust a heatmap block?'
      }
    ],

    umap: [
      {
        title:'Each dot is one observation',
        body:'In many UMAP plots, one dot is one cell or one sample. UMAP places dots based on similarity, not because the dots are sitting on a real physical map.',
        why:'Splitting the picture from the explanation makes the dot meaning easier for beginners.',
        visual: vizSplit(
          `<div class="vizStoryTitle">UMAP plot</div>${centeredUmap('Each dot is one cell or sample.')}`,
          `${vizCard('One dot','One cell or sample','•','blue')}<div class="vizPanelNote">The dot is placed near other dots with similar profiles.</div>`,
          'Start by asking what one dot means.'
        ),
        example:'In single-cell data, each dot often stands for one cell.',
        takeaway:'UMAP dots represent individual observations.',
        check:'What does one dot usually stand for in a single-cell UMAP?'
      },
      {
        title:'Nearby dots are similar',
        body:'UMAP places similar cells or samples near one another. Farther dots are usually more different, especially when comparing local neighborhoods.',
        why:'A concrete UMAP example makes “near” and “far” easier to see.',
        visual: `<div class="figureSupportGrid"><div class="plotFigureCard centeredTeachingFigure"><div class="plotFigureTitle">Near and far dots</div>${centeredUmap('Green dots are near each other; purple is farther away.')}</div><div class="supportFlowCard"><div class="supportStep"><b>Near dots</b><span>More similar profiles</span></div><div class="supportStep"><b>Far dots</b><span>More different profiles</span></div><div class="supportStep"><b>Careful reading</b><span>Use neighborhoods, not exact ruler distances.</span></div></div></div>`,
        example:'A cluster of immune cells may gather because they share similar expression profiles.',
        takeaway:'Nearby dots usually mean more similar profiles.',
        check:'What does it usually mean when two dots land close together?'
      },
      {
        title:'Clusters need labels',
        body:'A visible cluster is only the beginning. A marker gene is a gene that is usually high in a known cell type, so it can help identify that cluster.',
        why:'Defining marker gene makes the evidence rule clear before students use the term.',
        visual: vizFlow([
          vizCard('See a cluster','The shape is a clue','👀','blue'),
          vizCard('Marker gene','Gene high in a known cell type','🧬','green'),
          vizCard('Metadata','Sample labels add context','🏷️','purple'),
          vizCard('Name carefully','Now assign a label','✍️','gold')
        ], 'Marker genes and metadata turn a cluster into an interpretable biological group.'),
        example:'A cluster is more trustworthy as “T cells” after T-cell marker genes and metadata both support that label.',
        takeaway:'Cluster names come from evidence, not color alone.',
        check:'What is a marker gene, and how can it help label a UMAP cluster?'
      },
      {
        title:'Do not over-read UMAP-1 and UMAP-2',
        body:'UMAP-1 and UMAP-2 are layout coordinates. They help place dots on the screen, but they are not direct biological measurements like age, cholesterol, or expression of one gene.',
        why:'This prevents a very common beginner mistake: treating the axis number like a real measurement.',
        visual: vizSplit(
          `${vizCard('Helpful reading','Who is near whom?','✅','green')}`,
          `${vizCard('Over-reading','UMAP-1 = a real biology ruler','❌','red')}`,
          'Read neighborhoods and clusters, not the axes as literal physical quantities.'
        ),
        example:'It is safer to say two clusters are separated than to claim that a higher UMAP-1 value directly means “more diseased.”',
        takeaway:'UMAP is a map of similarity, not a literal measurement axis.',
        check:'What does UMAP-1 mean on a UMAP plot?'
      }
    ],

    pca: [
      {
        title:'Compress the table',
        body:'PCA summarizes many measurements into a few major directions of variation, often shown as PC1 and PC2.',
        why:'A messy table example helps students see why a simpler two-axis picture is useful.',
        visual: vizSplit(
          `${vizTable(['Sample','Gene1','Gene2','Gene3','Gene4','...'], [['A','12','4','88','31','many more'],['B','15','5','91','29','many more'],['C','40','18','20','75','many more']], 'A real omics table may have thousands of columns.')}`,
          `<div class="plotFigureCard centeredTeachingFigure"><div class="plotFigureTitle">PCA summary</div>${pcaMap('pcaSmallCentered','PC1 and PC2 show the biggest patterns.')}</div>`,
          'PCA turns many features into a simpler map for first inspection.'
        ),
        example:'Instead of plotting thousands of genes at once, PCA summarizes the largest overall differences among samples.',
        takeaway:'PCA compresses high-dimensional data into a few summary axes.',
        check:'What problem is PCA solving before you even look at the plot?'
      },
      {
        title:'Find sample structure',
        body:'Samples that behave similarly often appear closer together on a PCA plot.',
        why:'This is often the first pattern people notice when they look at the figure.',
        visual: `<div class="plotFigureCard centeredTeachingFigure"><div class="plotFigureTitle">PCA plot</div>${pcaMap('pcaSmallCentered','Groups or outliers become visible.')}</div>`,
        example:'Samples from one tissue type may cluster closer together than samples from a different tissue type.',
        takeaway:'PCA helps you see structure, groupings, and outliers quickly.',
        check:'What kinds of patterns can PCA help you notice?'
      },
      {
        title:'Color by metadata',
        body:'Overlay metadata such as diagnosis, treatment, day, machine, site, or batch to see what explains the separation. Metadata means labels about the samples.',
        why:'Metadata helps turn the picture into an explanation by connecting the pattern to sample labels.',
        visual: vizFlow([
          vizCard('Same plot','Points already separated','📈','blue'),
          vizCard('Add metadata','Color by day, site, or diagnosis','🏷️','purple'),
          vizCard('Interpret','Now ask what factor matches the split','🔎','green')
        ], 'Coloring by metadata helps explain what drives the pattern.'),
        example:'A split that matches sequencing day may point to a technical effect rather than biology.',
        takeaway:'Always ask what labels explain the pattern.',
        check:'Why does metadata make a PCA plot more useful?'
      },
      {
        title:'Catch technical patterns early',
        body:'A technical label is a sample label about how data was made, such as machine, collection day, sequencing run, site, reagent lot, operator, or processing batch. If PCA separates mostly by technical labels, investigate batch effects before claiming biology.',
        why:'Two small plots show the difference between a biological split and a technical split.',
        visual: `<div class="pcaBatchGrid"><div class="plotFigureCard"><div class="plotFigureTitle">Possible biology split</div>${pcaMap('pcaBiologySplit','Groups match diagnosis or treatment.')}</div><div class="plotFigureCard"><div class="plotFigureTitle">Possible batch effect</div>${pcaMap('pcaBatchSplit','Groups match machine or collection day.')}</div></div>`,
        example:'If all Tuesday samples cluster together, you should check the processing batch before drawing a biological conclusion.',
        takeaway:'PCA is a quality-control checkpoint before discovery.',
        check:'What is a technical label, and why should you check it on a PCA plot?'
      }
    ],

    volcano: [
      {
        title:'What is a volcano plot?',
        body:'A volcano plot compares two biological groups, such as treated vs untreated samples. It helps you find genes with both a big change and strong evidence.',
        why:'Know the graph’s job first: it compares two groups, then helps you look for genes with big change and strong support.',
        visual: `<div class="plotFigureCard centeredTeachingFigure miraVolcanoAssetCard miraVolcanoStep1Card">${volcanoPlot('volcanoIntro','Left/right = change; higher = stronger support.')}</div>`,
        example:'You may compare treated samples vs untreated samples, or disease vs control.',
        takeaway:'A volcano plot is a visualization, or graph, used to compare two groups.',
        check:'What is a volcano plot used to compare?'
      },
      {
        title:'Each dot is one gene',
        body:'Each dot usually represents one gene. Left and right show the size and direction of change. Higher dots have stronger statistical support.',
        why:'This gives students a simple map key before the formulas appear.',
        visual: vizFlow([
          vizCard('One dot','One gene','🧬','blue'),
          vizCard('Left / right','Change size and direction','↔️','purple'),
          vizCard('Height','Statistical support','⬆️','green')
        ], 'Read what each dot, direction, and height means.'),
        example:'A dot far to the right may be a gene that is higher in Group B than Group A.',
        takeaway:'Dots are genes; position tells change size and statistical support.',
        check:'What does one dot usually represent in a volcano plot?'
      },
      {
        title:'Measure fold-change as a ratio',
        body:'Fold-change tells how many times higher or lower one group is compared with another group.',
        why:'A before-and-after view shows why fold-change is more useful than just saying “the numbers are different.”',
        visual: vizSplit(
          `${vizTable(['Group','Expression'], [['A','10'],['B','40']], 'Without fold-change, you only see two raw numbers.')}`,
          `${vizTable(['Comparison','Calculation','Fold-change'], [['B vs A','40 ÷ 10','4-fold higher']], 'With fold-change, the size of the difference is clear.')}`,
          'Fold-change changes raw group values into a simple ratio.'
        ),
        example:'If a gene rises from 10 to 40, the fold-change is 4 because 40 / 10 = 4.',
        takeaway:'Fold-change measures how big the difference is as a ratio.',
        check:'What does fold-change tell you in plain language?'
      },
      {
        title:'Translate with log2',
        body:'A logarithm is a way to rewrite a ratio using repeated steps. Log2 counts doublings: no change becomes 0, doubling becomes +1, and cutting in half becomes -1.',
        why:'The before-and-after table makes log2 less mysterious for students who have not learned logarithms yet.',
        visual: vizSplit(
          `${vizTable(['Raw ratio','Plain meaning'], [['1-fold','no change'],['2-fold','doubled'],['4-fold','doubled twice'],['1/2-fold','cut in half']], 'Without log2, up and down changes are not centered around zero.')}`,
          `${vizTable(['log2 value','Plain meaning'], [['0','no change'],['+1','doubled'],['+2','doubled twice'],['-1','cut in half']], 'With log2, no change sits at 0 and opposite changes balance around it.')}`,
          'Log2 fold-change centers the graph at no change.'
        ),
        example:'A 4-fold increase is two doublings, so it becomes log2 fold-change +2.',
        takeaway:'Log2 makes up and down changes easier to compare.',
        check:'Why does log2 fold-change make increases and decreases easier to compare?'
      },
      {
        title:'Measure statistical evidence',
        body:'Statistical evidence is a clue about whether a difference is probably real or could just be random wiggle in the data. A p-value asks how surprising the observed difference would be if there were no real change. On the volcano plot, tiny p-values are turned into taller points with -log10 so they are easier to see.',
        why:'For younger learners, “evidence” means clues that make us more or less confident, not a magic proof button.',
        visual: vizFlow([
          vizCard('Observed gap','Groups look different','👀','blue'),
          vizCard('Ask about chance','Could random wiggle make this?','🎲','gold'),
          vizCard('p-value','Smaller = more surprising under no change','📏','green'),
          vizCard('-log10 height','Tiny p-values become taller','⬆️','red')
        ], 'P-values add statistical evidence, and -log10 makes stronger evidence taller on the plot.'),
        example:'If the same difference keeps showing up across samples, it gives stronger evidence than a one-time random-looking gap.',
        takeaway:'P-values measure statistical support, and taller volcano points usually mean stronger support.',
        check:'What does statistical evidence mean in a volcano plot?'
      },
      {
        title:'Correct for many tests',
        body:'FDR means false discovery rate. When you check thousands of genes, a few can look exciting just by luck. FDR is a safety filter that helps remove many of those lucky false alarms.',
        why:'It helps you avoid chasing genes that only looked important by accident.',
        visual: vizFlow([
          vizCard('Many genes','Lots of chances to be fooled','🧬','blue'),
          vizCard('Lucky hits','Some look important by accident','🎲','gold'),
          vizCard('FDR filter','Keep the list more trustworthy','🛡️','green')
        ], 'FDR is like checking a long “maybe” list twice before choosing genes to follow up.'),
        example:'If you test 10,000 genes, some may look important by chance. FDR helps shrink the list to stronger follow-up candidates.',
        takeaway:'FDR is a safety filter for long gene lists.',
        check:'Why do we use FDR when many genes are tested?'
      },
      {
        title:'Read the whole volcano',
        body:'The most interesting candidates are usually far from the center and high on the plot: big change plus strong statistical support.',
        why:'The final reading combines the x-axis and y-axis into one decision habit.',
        visual: `<div class="plotFigureCard centeredTeachingFigure miraVolcanoAssetCard miraVolcanoStep8Card">${volcanoPlot('volcanoFinal','High and far from the center = stronger candidates.')}</div>`,
        example:'A gene that is both strongly changed and statistically well supported is a better follow-up candidate.',
        takeaway:'The strongest hits combine effect size with strong statistical support.',
        check:'Which points are usually the most interesting on a volcano plot?'
      }
    ]
  };

  function story1DeckKey(lesson){
    if(!lesson) return '';
    if(lesson.concept === 'toolkit' && lesson.teacher === 'Rafiq') return 'toolkit';
    if(lesson.concept === 'standard_deviation' && /Farid/i.test(lesson.teacher || '')) return 'standard_deviation';
    if(lesson.concept === 'correlation_heatmap' && /Nuri/i.test(lesson.teacher || '')) return 'correlation_heatmap';
    if(lesson.concept === 'gene_heatmap' && /Qamar/i.test(lesson.teacher || '')) return 'gene_heatmap';
    if(lesson.concept === 'umap' && /Layla/i.test(lesson.teacher || '')) return 'umap';
    if(lesson.concept === 'pca' && /Idris/i.test(lesson.teacher || '')) return 'pca';
    if(lesson.concept === 'volcano' && /Mira/i.test(lesson.teacher || '')) return 'volcano';
    return '';
  }

  getRichScaffoldDeck = function(lesson){
    const key = story1DeckKey(lesson);
    if(key && decks[key]) return decks[key];
    return baseGetRichScaffoldDeck ? baseGetRichScaffoldDeck(lesson) : null;
  };

  try {
    if(typeof LESSONS !== 'undefined'){
      if(LESSONS.rafiq_start){
        LESSONS.rafiq_start.scaffold = decks.toolkit.map(s => [s.title, s.body]);
        LESSONS.rafiq_start.short = 'Start with the data question, then read the x-axis, y-axis, units, labels, and evidence before making a claim.';
      }
      if(LESSONS.safiya_clustering){
        LESSONS.safiya_clustering.short = 'UMAP places similar cells or samples near each other. UMAP-1 and UMAP-2 are layout coordinates, not direct biology measurements.';
        LESSONS.safiya_clustering.concepts = ['Similarity','UMAP','UMAP-1/UMAP-2','Clusters','Marker genes'];
        LESSONS.safiya_clustering.bullets = [
          'UMAP-1 and UMAP-2 are layout coordinates, not direct x/y biology measurements.',
          'One dot often means one cell in single-cell data, and nearby dots usually have similar profiles.',
          'Cluster names should come from evidence such as marker genes, metadata, and sample labels, not color alone.'
        ];
      }
      if(LESSONS.mira_final){
        LESSONS.mira_final.short = 'A volcano plot compares two groups; fold-change shows size, p-values show statistical evidence, and FDR is a safety filter that helps reduce lucky false alarms when many genes are tested.';
        LESSONS.mira_final.bullets = [
          'A volcano plot is a graph, not proof by itself.',
          'Left/right tells you direction and size of change; height tells you statistical support.',
          'FDR is a safety filter. It helps keep long gene lists from filling up with lucky false alarms.'
        ];
      }
    }
  } catch(e) {}
})();


/* V2.33 Rafiq step-by-step redesign: storybook guided layout matching Start Here style */
(function rafiqStorybookStepRedesign(){
  const previousRenderRafiqStory = (typeof renderScaffoldSlide === 'function') ? renderScaffoldSlide : null;
  function escHtml(value){
    return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  }
  function currentLessonRafiq(){
    try { return typeof lessonForId === 'function' ? lessonForId(activeLessonId) : null; } catch(e){ return null; }
  }
  function currentDeckRafiq(lesson){
    try { return ((typeof getRichScaffoldDeck === 'function' ? getRichScaffoldDeck(lesson) : null) || lesson?.scaffold || []); } catch(e){ return lesson?.scaffold || []; }
  }
  function plainExample(slide){
    return String(slide?.example || '').replace(/^Example:\s*/i,'').replace(/^Example:\s*/i,'').trim();
  }
  function syncRafiqNav(total, idx){
    const buttons = Array.from(document.querySelectorAll('.scaffoldControls button'));
    const prev = buttons.find(btn => /previous/i.test(window.OMICS_I18N.sourceText(btn) || ''));
    const next = buttons.find(btn => /next/i.test(window.OMICS_I18N.sourceText(btn) || ''));
    if(prev){
      const atStart = idx <= 0;
      window.OMICS_I18N.setText(prev,'◀ Previous step');
      prev.disabled = atStart;
      prev.classList.toggle('disabled', atStart);
      prev.setAttribute('aria-disabled', atStart ? 'true' : 'false');
    }
    if(next){
      const atEnd = idx >= total - 1;
      window.OMICS_I18N.setText(next,'Next step ▶');
      next.disabled = atEnd;
      next.classList.toggle('disabled', atEnd);
      next.setAttribute('aria-disabled', atEnd ? 'true' : 'false');
    }
  }
  function rafiqVisualCards(){
    return `
      <div class="rafiqStepVisualHeader">Choose the picture job first...</div>
      <div class="rafiqChoiceGrid">
        <div class="rafiqChoiceCard compare"><div class="rafiqChoiceMini rafiqChoiceMiniCompare" aria-hidden="true"><i class="bar a"></i><i class="bar b"></i><i class="bar c"></i></div><b>Compare</b><span>Which is higher or lower?</span></div>
        <div class="rafiqChoiceCard group"><div class="rafiqChoiceMini rafiqChoiceMiniGroup" aria-hidden="true"><i class="dot a"></i><i class="dot b"></i><i class="dot c"></i><i class="dot d"></i><i class="dot e"></i><i class="dot f"></i></div><b>Group</b><span>Which things belong together?</span></div>
        <div class="rafiqChoiceCard spot"><div class="rafiqChoiceMini rafiqChoiceMiniSpot" aria-hidden="true"><i class="dot a"></i><i class="dot b"></i><i class="dot c"></i><i class="dot d"></i><i class="dot out"></i></div><b>Spot</b><span>What stands out from the rest?</span></div>
        <div class="rafiqChoiceCard evidence"><div class="rafiqChoiceMini rafiqChoiceMiniEvidence" aria-hidden="true"><i class="axis x"></i><i class="axis y"></i><i class="point a"></i><i class="point b"></i><i class="check">✓</i></div><b>Evidence</b><span>What supports my idea?</span></div>
      </div>
      <div class="rafiqGoodPractice"><b>Good practice:</b> read the x-axis, y-axis, and units before making a claim.</div>
    `;
  }
  function visualForSlide(slide, idx){
    if(idx === 0) return rafiqVisualCards();
    const visual = String(slide?.visual || '').trim();
    if(visual) return `<div class="rafiqVisualInset">${visual}</div>`;
    return rafiqVisualCards();
  }
  function whyTitleForSlide(slide, idx){
    if(idx === 0) return 'Why this step matters';
    if(idx === 1) return 'Read the labels first';
    if(idx === 2) return 'Match the picture to the job';
    if(idx === 3) return 'Use evidence, not guesses';
    return 'Why this step matters';
  }
  renderScaffoldSlide = function(){
    const root = document.getElementById('scaffoldSlide');
    if(!root) return;
    const lesson = currentLessonRafiq();
    if(!lesson || activeLessonId !== 'rafiq_start'){
      if(previousRenderRafiqStory) return previousRenderRafiqStory.apply(this, arguments);
      return;
    }
    const deck = currentDeckRafiq(lesson);
    const total = deck.length || 1;
    activeSlideIndex = Math.max(0, Math.min(Number(activeSlideIndex || 0), total - 1));
    const slide = deck[activeSlideIndex] || {title:'Step', body:lesson.short || ''};
    const example = plainExample(slide);
    const takeaway = String(slide.takeaway || lesson.short || '').trim();
    const why = String(slide.why || takeaway || lesson.short || '').trim();
    const check = String(slide.check || 'In one sentence, how would you explain this step to someone new to the topic?').trim();
    root.classList.add('rafiqStoryScaffold');
    root.innerHTML = window.OMICS_I18N.html(`
      <div class="rafiqStoryCard">
        <div class="rafiqStoryTopline">
          <div class="slideCounter">Step ${activeSlideIndex + 1} of ${total}</div>
          <div class="rafiqStoryTitleWrap"><span class="rafiqStorySpark">✦</span><div class="slideTitle">${escHtml(slide.title || 'Step')}</div><span class="rafiqStorySpark">✦</span></div>
        </div>
        <div class="slideBody rafiqStoryDefinition"><b>Concept definition</b><span>${escHtml(slide.body || lesson.short || '')}</span></div>
        <div class="rafiqStorySplit">
          <div class="rafiqStoryVisualPanel">
            ${visualForSlide(slide, activeSlideIndex)}
          </div>
          <div class="rafiqStoryWhyPanel">
            <div class="rafiqWhyRibbon">✦ ${escHtml(whyTitleForSlide(slide, activeSlideIndex))} ✦</div>
            <div class="rafiqWhyText">${escHtml(why)}</div>
            <div class="rafiqRememberBox"><b>Remember</b><span>${escHtml(takeaway || why)}</span></div>
          </div>
        </div>
        <div class="slideInfoGrid rafiqInfoGrid">
          <div class="slideExample"><b>Example:</b> ${escHtml(example || 'Use a simple example from everyday life to practice this step.')}</div>
          <div class="slideTakeaway"><b>Big idea:</b> ${escHtml(takeaway || lesson.short || '')}</div>
        </div>
        <div class="slideMiniQuiz">${escHtml(check)}</div>
      </div>
    `);
    syncRafiqNav(total, activeSlideIndex);
  };
})();

/* V2.34 Rafiq Step-by-Step live DOM renderer: ensure storybook layout appears even if older scaffold renderers run first. */
(function rafiqStorybookLiveRendererV234(){
  function esc(value){
    return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  }
  function lesson(){
    try { return typeof lessonForId === 'function' ? lessonForId(activeLessonId) : null; } catch(e){ return null; }
  }
  function deckFor(lessonObj){
    try { return (typeof getRichScaffoldDeck === 'function' ? getRichScaffoldDeck(lessonObj) : null) || lessonObj?.scaffold || []; } catch(e){ return lessonObj?.scaffold || []; }
  }
  function cleanExample(slide){
    return String(slide?.example || '').replace(/^Example:\s*/i,'').replace(/^Example:\s*/i,'').trim();
  }
  function updateNav(total, idx){
    const buttons = Array.from(document.querySelectorAll('.scaffoldControls button'));
    const prev = buttons.find(btn => /previous/i.test(window.OMICS_I18N.sourceText(btn) || ''));
    const next = buttons.find(btn => /next/i.test(window.OMICS_I18N.sourceText(btn) || ''));
    if(prev){
      const atStart = idx <= 0;
      window.OMICS_I18N.setText(prev,'◀ Previous step');
      prev.disabled = atStart;
      prev.classList.toggle('disabled', atStart);
      prev.setAttribute('aria-disabled', atStart ? 'true' : 'false');
    }
    if(next){
      const atEnd = idx >= total - 1;
      window.OMICS_I18N.setText(next,'Next step ▶');
      next.disabled = atEnd;
      next.classList.toggle('disabled', atEnd);
      next.setAttribute('aria-disabled', atEnd ? 'true' : 'false');
    }
  }
  function rafiqVisualHeadingV240(slide, idx){
    const t = String(slide?.title || '').toLowerCase();
    if(t.includes('evidence')) return 'Use the picture as evidence...';
    if(t.includes('axis') || t.includes('unit')) return 'Read the labels first...';
    if(t.includes('question') || idx === 0) return 'Start with the question...';
    return 'Choose the picture job first...';
  }
  function rafiqMiniFigureRailV240(){
    return `
      <div class="rafiqMiniFigureRail rafiqMiniFigureRailV240" aria-label="Small example figures">
        <div class="rafiqTinyFigureCard">
          <div class="rafiqTinyFigureTitle">Compare</div>
          <div class="rafiqMiniBars"><i class="b1"></i><i class="b2"></i><i class="b3"></i></div>
          <div class="rafiqTinyFigureNote">higher or lower</div>
        </div>
        <div class="rafiqTinyFigureCard">
          <div class="rafiqTinyFigureTitle">Spot</div>
          <div class="rafiqMiniScatter"><i class="d1"></i><i class="d2"></i><i class="d3"></i><i class="d4"></i><i class="d5"></i><i class="d6"></i></div>
          <div class="rafiqTinyFigureNote">one point stands out</div>
        </div>
      </div>
    `;
  }
  function choiceVisual(slide=null, idx=0){
    return `
      <div class="rafiqStepVisualHeader">${rafiqVisualHeadingV240(slide, idx)}</div>
      <div class="rafiqVisualGridExtra hasExtras rafiqVisualGridExtraV240">
        <div class="rafiqChoiceGrid rafiqChoiceGridMain">
          <div class="rafiqChoiceCard compare"><div class="rafiqChoiceMini rafiqChoiceMiniCompare" aria-hidden="true"><i class="bar a"></i><i class="bar b"></i><i class="bar c"></i></div><b>Compare</b><span>Which is higher<br>or lower?</span></div>
          <div class="rafiqChoiceCard group"><div class="rafiqChoiceMini rafiqChoiceMiniGroup" aria-hidden="true"><i class="dot a"></i><i class="dot b"></i><i class="dot c"></i><i class="dot d"></i><i class="dot e"></i><i class="dot f"></i></div><b>Group</b><span>Which things<br>belong together?</span></div>
          <div class="rafiqChoiceCard spot"><div class="rafiqChoiceMini rafiqChoiceMiniSpot" aria-hidden="true"><i class="dot a"></i><i class="dot b"></i><i class="dot c"></i><i class="dot d"></i><i class="dot out"></i></div><b>Spot</b><span>What stands out<br>from the rest?</span></div>
          <div class="rafiqChoiceCard evidence"><div class="rafiqChoiceMini rafiqChoiceMiniEvidence" aria-hidden="true"><i class="axis x"></i><i class="axis y"></i><i class="point a"></i><i class="point b"></i><i class="check">✓</i></div><b>Evidence</b><span>What supports<br>my idea?</span></div>
        </div>
        ${rafiqMiniFigureRailV240()}
      </div>
      <div class="rafiqGoodPractice"><b>Good practice:</b> read the x-axis, y-axis, labels, and context before making a claim.</div>
    `;
  }
  function visualFor(slide, idx){
    const visual = String(slide?.visual || '').trim();
    if(idx === 0 || !visual || /Use pictures with evidence|Choose a picture/i.test(String(slide?.title || ''))) return choiceVisual(slide, idx);
    return `<div class="rafiqVisualInset">${visual}</div>`;
  }
  function whyTitle(idx){
    return ['Why this step matters','Read the labels first','Match the picture to the job','Use evidence, not guesses'][idx] || 'Why this step matters';
  }
  function renderNow(){
    const root = document.getElementById('scaffoldSlide');
    const modalEl = document.getElementById('modal');
    if(!root || activeLessonId !== 'rafiq_start') return;
    if(!modalEl || !modalEl.classList.contains('lessonModal')) return;
    const page = document.getElementById('lessonPage_story');
    if(page && page.style.display === 'none') return;
    const lessonObj = lesson();
    if(!lessonObj) return;
    const deck = deckFor(lessonObj);
    const total = Math.max(1, deck.length || 1);
    const idx = Math.max(0, Math.min(Number(activeSlideIndex || 0), total - 1));
    activeSlideIndex = idx;
    const slide = deck[idx] || {title:'Step', body:lessonObj.short || ''};
    const key = `rafiq-v234-${idx}-${total}`;
    if(root.dataset.rafiqStorybookLive === key && root.querySelector('.rafiqStoryCardV234')){
      updateNav(total, idx);
      return;
    }
    root.dataset.rafiqStorybookLive = key;
    root.classList.add('rafiqStoryScaffold','rafiqStoryScaffoldV234');
    const example = cleanExample(slide) || 'If you want to know which basket has more apples, pick a picture that makes comparison easy.';
    const takeaway = String(slide.takeaway || lessonObj.short || '').trim();
    const why = String(slide.why || takeaway || lessonObj.short || '').trim();
    const check = String(slide.check || 'In one sentence, how would you explain this step to someone new to the topic?').trim();
    root.innerHTML = window.OMICS_I18N.html(`
      <div class="rafiqStoryCard rafiqStoryCardV234">
        <div class="rafiqStoryTopline">
          <div class="slideCounter">Step ${idx + 1} of ${total}</div>
          <div class="rafiqStoryTitleWrap"><span class="rafiqStorySpark">✦</span><div class="slideTitle">${esc(slide.title || 'Step')}</div><span class="rafiqStorySpark">✦</span></div>
        </div>
        <div class="slideBody rafiqStoryDefinition"><b>Concept definition</b><span>${esc(slide.body || lessonObj.short || '')}</span></div>
        <div class="rafiqStorySplit">
          <div class="rafiqStoryVisualPanel">${visualFor(slide, idx)}</div>
          <div class="rafiqStoryWhyPanel">
            <div class="rafiqWhyRibbon">✦ ${esc(whyTitle(idx))} ✦</div>
            <div class="rafiqWhyText">${esc(why)}</div>
            <div class="rafiqRememberBox"><b>Remember</b><span>${esc(takeaway || why)}</span></div>
          </div>
        </div>
        <div class="slideInfoGrid rafiqInfoGrid">
          <div class="slideExample"><b>Example:</b> ${esc(example)}</div>
          <div class="slideTakeaway"><b>Big idea:</b> ${esc(takeaway || lessonObj.short || '')}</div>
        </div>
        <div class="slideMiniQuiz rafiqMiniCheckV234"><span>${esc(check)}</span></div>
      </div>
    `);
    updateNav(total, idx);
  }
  function schedule(){
    setTimeout(renderNow, 0);
    setTimeout(renderNow, 80);
    setTimeout(renderNow, 240);
  }
  const prevShow = window.showLessonPage;
  if(typeof prevShow === 'function'){
    window.showLessonPage = function(page){
      const result = prevShow.apply(this, arguments);
      if(page === 'story') schedule();
      return result;
    };
  }
  const prevNext = window.nextScaffoldSlide;
  if(typeof prevNext === 'function'){
    window.nextScaffoldSlide = function(){
      const result = prevNext.apply(this, arguments);
      schedule();
      return result;
    };
  }
  const prevPrev = window.prevScaffoldSlide;
  if(typeof prevPrev === 'function'){
    window.prevScaffoldSlide = function(){
      const result = prevPrev.apply(this, arguments);
      schedule();
      return result;
    };
  }
  const prevRender = (typeof renderScaffoldSlide === 'function') ? renderScaffoldSlide : null;
  if(prevRender){
    renderScaffoldSlide = function(){
      const result = prevRender.apply(this, arguments);
      schedule();
      return result;
    };
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', schedule);
  else schedule();
  if(window.MutationObserver && document.body){
    const obs = new MutationObserver(()=>{
      if(activeLessonId === 'rafiq_start') schedule();
    });
    obs.observe(document.body, {childList:true, subtree:true});
  }
  setInterval(()=>{
    if(activeLessonId === 'rafiq_start') renderNow();
  }, 900);
})();

/* V2.35 Rafiq Step-by-Step DOM template fix: transform the actually rendered scaffold, without touching other lessons. */
(function rafiqStepTemplateDomFixV235(){
  const VERSION = 'v235';
  function esc(value){
    return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  }
  function textOf(sel, root=document){
    const el = root.querySelector(sel);
    return el ? (window.OMICS_I18N.sourceText(el) || '').trim() : '';
  }
  function visible(el){
    return !!(el && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden');
  }
  function isRafiqLessonOpen(){
    const modalEl = document.getElementById('modal');
    const title = textOf('#modalTitle');
    const storyPage = document.getElementById('lessonPage_story');
    if(!modalEl || !modalEl.classList.contains('lessonModal') || !visible(modalEl)) return false;
    if(storyPage && !visible(storyPage)) return false;
    if(/rafiq/i.test(title)) return true;
    try {
      const lessonObj = (typeof lessonForId === 'function') ? lessonForId(activeLessonId) : null;
      if(lessonObj && (lessonObj.concept === 'toolkit' || /rafiq/i.test(String(lessonObj.teacher || lessonObj.title || '')))) return true;
    } catch(e) {}
    return false;
  }
  function whyTitle(title){
    const t = String(title || '').toLowerCase();
    if(t.includes('axis') || t.includes('unit')) return 'Read the labels first';
    if(t.includes('choose') || t.includes('job')) return 'Match the picture to the job';
    if(t.includes('evidence')) return 'Use evidence, not guesses';
    return 'Why this step matters';
  }
  function fallbackWhy(title, body, takeaway){
    const t = String(title || '').toLowerCase();
    if(t.includes('axis') || t.includes('unit')) return 'Reading the x-axis, y-axis, and units first helps you avoid mixing up what the graph is measuring.';
    if(t.includes('choose') || t.includes('job')) return 'Choosing the picture job first helps you compare, group, or spot patterns before worrying about fancy chart names.';
    if(t.includes('evidence')) return 'A graph is a clue. Labels, units, context, and simple evidence help you make a careful claim.';
    return takeaway || body || 'Starting with a clear question helps you pick the right picture and avoid confusion.';
  }
  function rafiqVisualHeading(title){
    const t = String(title || '').toLowerCase();
    if(t.includes('evidence')) return 'Use the picture as evidence...';
    if(t.includes('axis') || t.includes('unit')) return 'Read the labels first...';
    if(t.includes('question')) return 'Start with the question...';
    return 'Choose the picture job first...';
  }
  function rafiqMiniFigureRail(){
    return `
      <div class="rafiqMiniFigureRail">
        <div class="rafiqTinyFigureCard">
          <div class="rafiqTinyFigureTitle">Small compare figure</div>
          <div class="rafiqMiniBars"><i class="b1"></i><i class="b2"></i><i class="b3"></i></div>
          <div class="rafiqTinyFigureNote">Compare higher vs lower</div>
        </div>
        <div class="rafiqTinyFigureCard">
          <div class="rafiqTinyFigureTitle">Small spot figure</div>
          <div class="rafiqMiniScatter"><i class="d1"></i><i class="d2"></i><i class="d3"></i><i class="d4"></i><i class="d5"></i><i class="d6"></i></div>
          <div class="rafiqTinyFigureNote">Spot what stands out</div>
        </div>
      </div>
    `;
  }
  function choiceVisual(title=''){
    const heading = rafiqVisualHeading(title);
    const t = String(title || '').toLowerCase();
    const showExtras = t.includes('evidence') || t.includes('job') || t.includes('picture');
    return `
      <div class="rafiqStepVisualHeader">${heading}</div>
      <div class="rafiqVisualGridExtra${showExtras ? ' hasExtras' : ''}">
        <div class="rafiqChoiceGrid rafiqChoiceGridMain">
          <div class="rafiqChoiceCard compare"><div class="rafiqChoiceMini rafiqChoiceMiniCompare" aria-hidden="true"><i class="bar a"></i><i class="bar b"></i><i class="bar c"></i></div><b>Compare</b><span>Which is higher<br>or lower?</span></div>
          <div class="rafiqChoiceCard group"><div class="rafiqChoiceMini rafiqChoiceMiniGroup" aria-hidden="true"><i class="dot a"></i><i class="dot b"></i><i class="dot c"></i><i class="dot d"></i><i class="dot e"></i><i class="dot f"></i></div><b>Group</b><span>Which things<br>belong together?</span></div>
          <div class="rafiqChoiceCard spot"><div class="rafiqChoiceMini rafiqChoiceMiniSpot" aria-hidden="true"><i class="dot a"></i><i class="dot b"></i><i class="dot c"></i><i class="dot d"></i><i class="dot out"></i></div><b>Spot</b><span>What stands out<br>from the rest?</span></div>
          <div class="rafiqChoiceCard evidence"><div class="rafiqChoiceMini rafiqChoiceMiniEvidence" aria-hidden="true"><i class="axis x"></i><i class="axis y"></i><i class="point a"></i><i class="point b"></i><i class="check">✓</i></div><b>Evidence</b><span>What supports<br>my idea?</span></div>
        </div>
        ${showExtras ? rafiqMiniFigureRail() : ''}
      </div>
      <div class="rafiqGoodPractice"><b>Good practice:</b> read the x-axis, y-axis, labels, and context before making a claim.</div>
    `;
  }
  function toolkitVisualOverride(title, currentVisual=''){
    const t = String(title || '').toLowerCase();
    if(t.includes('evidence') || t.includes('choose') || t.includes('job')) return choiceVisual(title);
    return currentVisual || choiceVisual(title);
  }
  function extractCurrent(root){
    const counter = textOf('.slideCounter', root) || 'Step 1';
    const title = textOf('.slideTitle', root) || 'Start with the question';
    const bodyBox = root.querySelector('.slideBody');
    let body = bodyBox ? (window.OMICS_I18N.sourceText(bodyBox) || '').trim() : '';
    body = body.replace(/^Concept definition\s*/i,'').trim();
    const whyBox = root.querySelector('.slideWhy');
    let why = whyBox ? (window.OMICS_I18N.sourceText(whyBox) || '').replace(/^Why it helps:\s*/i,'').trim() : '';
    const exampleBox = root.querySelector('.slideExample');
    let example = exampleBox ? (window.OMICS_I18N.sourceText(exampleBox) || '').replace(/^Example:\s*/i,'').replace(/^Example:\s*/i,'').trim() : '';
    const takeawayBox = root.querySelector('.slideTakeaway');
    let takeaway = takeawayBox ? (window.OMICS_I18N.sourceText(takeawayBox) || '').replace(/^Big idea:\s*/i,'').trim() : '';
    const quizBox = root.querySelector('.slideMiniQuiz');
    let question = quizBox ? (window.OMICS_I18N.sourceText(quizBox) || '').replace(/Show answer|Hide answer|Suggested answer:.*/gis,'').replace(/^Mini-check:\s*/i,'').trim() : '';
    const graphic = root.querySelector('.slideGraphic');
    const visual = graphic ? graphic.innerHTML : choiceVisual(title);
    return {counter,title,body,why,example,takeaway,question,visual};
  }
  function enhance(){
    const root = document.getElementById('scaffoldSlide');
    if(!root || !isRafiqLessonOpen()) return;
    if(root.querySelector('.rafiqStoryCardV235')) return;
    const data = extractCurrent(root);
    data.visual = toolkitVisualOverride(data.title, data.visual);
    const why = data.why || fallbackWhy(data.title, data.body, data.takeaway);
    const example = data.example || 'If you want to know which basket has more apples, pick a picture that makes comparison easy.';
    const takeaway = data.takeaway || 'Start with a simple question, then choose a picture that helps you compare, group, or spot what stands out.';
    const question = data.question || 'In one sentence, how would you explain this step to someone new to the topic?';
    root.classList.add('rafiqStoryScaffold','rafiqStoryScaffoldV235');
    root.dataset.rafiqTemplateVersion = VERSION;
    root.innerHTML = window.OMICS_I18N.html(`
      <div class="rafiqStoryCard rafiqStoryCardV235">
        <div class="rafiqStoryTopline">
          <div class="slideCounter">${esc(data.counter)}</div>
          <div class="rafiqStoryTitleWrap"><span class="rafiqStorySpark">✦</span><div class="slideTitle">${esc(data.title)}</div><span class="rafiqStorySpark">✦</span></div>
        </div>
        <div class="slideBody rafiqStoryDefinition"><b>Concept definition</b><span>${esc(data.body)}</span></div>
        <div class="rafiqStorySplit">
          <div class="rafiqStoryVisualPanel">${data.visual || choiceVisual(data.title)}</div>
          <div class="rafiqStoryWhyPanel">
            <div class="rafiqWhyRibbon">✦ ${esc(whyTitle(data.title))} ✦</div>
            <div class="rafiqWhyText">${esc(why)}</div>
            <div class="rafiqRememberBox"><b>Remember</b><span>${esc(takeaway)}</span></div>
          </div>
        </div>
        <div class="slideInfoGrid rafiqInfoGrid">
          <div class="slideExample"><b>Example:</b> ${esc(example)}</div>
          <div class="slideTakeaway"><b>Big idea:</b> ${esc(takeaway)}</div>
        </div>
        <div class="slideMiniQuiz rafiqMiniCheckV235"><span><b>Mini-check:</b> ${esc(question)}</span><button class="miniAnswerBtn miniAnswerBtnSmall" type="button">Show answer</button></div>
      </div>
    `);
  }
  function schedule(){
    setTimeout(enhance, 30);
    setTimeout(enhance, 180);
    setTimeout(enhance, 420);
  }
  const originalShow = window.showLessonPage;
  if(typeof originalShow === 'function'){
    window.showLessonPage = function(page){
      const result = originalShow.apply(this, arguments);
      if(page === 'story') schedule();
      return result;
    };
  }
  const originalRender = (typeof renderScaffoldSlide === 'function') ? renderScaffoldSlide : null;
  if(originalRender){
    renderScaffoldSlide = function(){
      const result = originalRender.apply(this, arguments);
      schedule();
      return result;
    };
  }
  ['nextScaffoldSlide','prevScaffoldSlide'].forEach(name=>{
    const original = window[name];
    if(typeof original === 'function'){
      window[name] = function(){
        const result = original.apply(this, arguments);
        schedule();
        return result;
      };
    }
  });
  document.addEventListener('click', event=>{
    const btn = event.target && event.target.closest && event.target.closest('.lessonTab[data-page="story"]');
    if(btn) schedule();
  }, true);
  if(window.MutationObserver && document.body){
    const obs = new MutationObserver(()=>{
      if(isRafiqLessonOpen()) schedule();
    });
    obs.observe(document.body, {childList:true, subtree:true});
  }
  setInterval(()=>{
    if(isRafiqLessonOpen()) enhance();
  }, 500);
})();


/* V2.40 final Rafiq visual polish: ensure the active Step-by-Step renderer shows the right-side mini figures. */
(function rafiqChoiceVisualPolishV240(){
  function activeRafiq(){
    try { if(String(activeLessonId || '') === 'rafiq_start') return true; } catch(e) {}
    const title = window.OMICS_I18N.sourceText(document.getElementById('modalTitle')) || '';
    return /rafiq/i.test(title);
  }
  function esc(value){
    return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  }
  function heading(title){
    const t = String(title || '').toLowerCase();
    if(t.includes('evidence')) return 'Use the picture as evidence...';
    if(t.includes('axis') || t.includes('unit')) return 'Read the labels first...';
    if(t.includes('question')) return 'Start with the question...';
    return 'Choose the picture job first...';
  }
  function shouldReplace(title, panel){
    const t = String(title || '').toLowerCase();
    return !!(panel?.querySelector('.rafiqChoiceGrid') || t.includes('evidence') || t.includes('choose') || t.includes('question'));
  }
  function html(title){
    return `
      <div class="rafiqStepVisualHeader">${esc(heading(title))}</div>
      <div class="rafiqVisualGridExtra hasExtras rafiqVisualGridExtraV240">
        <div class="rafiqChoiceGrid rafiqChoiceGridMain">
          <div class="rafiqChoiceCard compare"><div class="rafiqChoiceMini rafiqChoiceMiniCompare" aria-hidden="true"><i class="bar a"></i><i class="bar b"></i><i class="bar c"></i></div><b>Compare</b><span>Which is higher<br>or lower?</span></div>
          <div class="rafiqChoiceCard group"><div class="rafiqChoiceMini rafiqChoiceMiniGroup" aria-hidden="true"><i class="dot a"></i><i class="dot b"></i><i class="dot c"></i><i class="dot d"></i><i class="dot e"></i><i class="dot f"></i></div><b>Group</b><span>Which things<br>belong together?</span></div>
          <div class="rafiqChoiceCard spot"><div class="rafiqChoiceMini rafiqChoiceMiniSpot" aria-hidden="true"><i class="dot a"></i><i class="dot b"></i><i class="dot c"></i><i class="dot d"></i><i class="dot out"></i></div><b>Spot</b><span>What stands out<br>from the rest?</span></div>
          <div class="rafiqChoiceCard evidence"><div class="rafiqChoiceMini rafiqChoiceMiniEvidence" aria-hidden="true"><i class="axis x"></i><i class="axis y"></i><i class="point a"></i><i class="point b"></i><i class="check">✓</i></div><b>Evidence</b><span>What supports<br>my idea?</span></div>
        </div>
        <div class="rafiqMiniFigureRail rafiqMiniFigureRailV240" aria-label="Small example figures">
          <div class="rafiqTinyFigureCard">
            <div class="rafiqTinyFigureTitle">Compare</div>
            <div class="rafiqMiniBars"><i class="b1"></i><i class="b2"></i><i class="b3"></i></div>
            <div class="rafiqTinyFigureNote">higher or lower</div>
          </div>
          <div class="rafiqTinyFigureCard">
            <div class="rafiqTinyFigureTitle">Spot</div>
            <div class="rafiqMiniScatter"><i class="d1"></i><i class="d2"></i><i class="d3"></i><i class="d4"></i><i class="d5"></i><i class="d6"></i></div>
            <div class="rafiqTinyFigureNote">one point stands out</div>
          </div>
        </div>
      </div>
      <div class="rafiqGoodPractice"><b>Good practice:</b> read the x-axis, y-axis, labels, and context before making a claim.</div>
    `;
  }
  function patch(){
    if(!activeRafiq()) return;
    const root = document.getElementById('scaffoldSlide');
    const panel = root?.querySelector('.rafiqStoryVisualPanel');
    if(!root || !panel) return;
    const title = window.OMICS_I18N.sourceText(root.querySelector('.slideTitle'))?.trim() || '';
    if(!shouldReplace(title, panel)) return;
    const key = `v240-${title}`;
    if(panel.dataset.rafiqV240 === key && panel.querySelector('.rafiqMiniFigureRailV240')) return;
    panel.innerHTML = window.OMICS_I18N.html(html(title));
    panel.dataset.rafiqV240 = key;
  }
  function schedule(){
    [0, 40, 120, 260, 520, 900].forEach(ms => setTimeout(patch, ms));
  }
  const oldShow = window.showLessonPage;
  if(typeof oldShow === 'function'){
    window.showLessonPage = function(page){
      const result = oldShow.apply(this, arguments);
      if(page === 'story') schedule();
      return result;
    };
  }
  ['nextScaffoldSlide','prevScaffoldSlide','previousScaffoldSlide'].forEach(name => {
    const oldFn = window[name];
    if(typeof oldFn === 'function'){
      window[name] = function(){
        const result = oldFn.apply(this, arguments);
        schedule();
        return result;
      };
    }
  });
  document.addEventListener('click', event => {
    const txt = window.OMICS_I18N.sourceText(event.target) || '';
    if(/next step|previous step|step-by-step story/i.test(txt)) schedule();
  }, true);
  schedule();
})();


/* V2.41 Rafiq race-condition fix:
   Older Rafiq storybook renderers can rewrite the visual panel after the first patch pass.
   This observer patches the active visual panel every time it is re-rendered, so the right-side
   mini figures remain visible on Rafiq's Step-by-Step slides. */
(function rafiqChoiceVisualPolishV241(){
  const VERSION = 'v241';

  function esc(value){
    return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  }

  function modalRoot(){
    return document.querySelector('#modal.lessonModal, .modal.lessonModal, .lessonModal');
  }

  function isRafiqOpen(){
    const modal = modalRoot();
    const modalText = modal ? (window.OMICS_I18N.sourceText(modal) || '') : '';
    if(/Prince-Professor\s+Rafiq|Rafiq\s+Sunspire/i.test(modalText)) return true;
    try {
      if(String(activeLessonId || '') === 'rafiq_start') return true;
      const lessonObj = (typeof lessonForId === 'function') ? lessonForId(activeLessonId) : null;
      if(lessonObj && /rafiq/i.test(String(lessonObj.teacher || lessonObj.title || ''))) return true;
    } catch(e) {}
    return false;
  }

  function visualPanel(){
    const root = document.getElementById('scaffoldSlide');
    if(!root) return null;
    return root.querySelector('.rafiqStoryVisualPanel')
      || root.querySelector('.slideGraphic')
      || root.querySelector('.richGraphic');
  }

  function currentSlideTitle(){
    const root = document.getElementById('scaffoldSlide');
    return (window.OMICS_I18N.sourceText(root?.querySelector('.slideTitle')) || '').trim();
  }

  function visualHeading(title){
    const t = String(title || '').toLowerCase();
    if(t.includes('evidence')) return 'Use the picture as evidence...';
    if(t.includes('axis') || t.includes('unit')) return 'Read the labels first...';
    if(t.includes('question')) return 'Start with the question...';
    return 'Choose the picture job first...';
  }

  function shouldUseChoiceVisual(title, panel){
    const t = String(title || '').toLowerCase();
    if(panel?.querySelector('.rafiqChoiceGrid')) return true;
    return t.includes('question') || t.includes('picture') || t.includes('evidence') || t.includes('choose');
  }

  function choiceVisualHtml(title){
    return `
      <div class="rafiqStepVisualHeader">${esc(visualHeading(title))}</div>
      <div class="rafiqVisualGridExtra rafiqVisualGridExtraV241 hasExtras">
        <div class="rafiqChoiceGrid rafiqChoiceGridMain">
          <div class="rafiqChoiceCard compare"><div class="rafiqChoiceMini rafiqChoiceMiniCompare" aria-hidden="true"><i class="bar a"></i><i class="bar b"></i><i class="bar c"></i></div><b>Compare</b><span>Which is higher<br>or lower?</span></div>
          <div class="rafiqChoiceCard group"><div class="rafiqChoiceMini rafiqChoiceMiniGroup" aria-hidden="true"><i class="dot a"></i><i class="dot b"></i><i class="dot c"></i><i class="dot d"></i><i class="dot e"></i><i class="dot f"></i></div><b>Group</b><span>Which things<br>belong together?</span></div>
          <div class="rafiqChoiceCard spot"><div class="rafiqChoiceMini rafiqChoiceMiniSpot" aria-hidden="true"><i class="dot a"></i><i class="dot b"></i><i class="dot c"></i><i class="dot d"></i><i class="dot out"></i></div><b>Spot</b><span>What stands out<br>from the rest?</span></div>
          <div class="rafiqChoiceCard evidence"><div class="rafiqChoiceMini rafiqChoiceMiniEvidence" aria-hidden="true"><i class="axis x"></i><i class="axis y"></i><i class="point a"></i><i class="point b"></i><i class="check">✓</i></div><b>Evidence</b><span>What supports<br>my idea?</span></div>
        </div>
        <div class="rafiqChoiceLegendNote" aria-label="How to read the choice table">
          <b>Picture job key</b>
          <span>The mini drawing in each row shows what that job looks like before students learn the formal chart name.</span>
        </div>
      </div>
      <div class="rafiqGoodPractice"><b>Good practice:</b> read the x-axis, y-axis, labels, and context before making a claim.</div>
    `;
  }

  function patch(){
    if(!isRafiqOpen()) return;
    const panel = visualPanel();
    if(!panel) return;
    const title = currentSlideTitle();
    if(!shouldUseChoiceVisual(title, panel)) return;

    const key = `${VERSION}:${title}`;
    if(panel.dataset.rafiqChoiceVisualVersion === key && panel.querySelector('.rafiqChoiceMini')) return;

    panel.innerHTML = window.OMICS_I18N.html(choiceVisualHtml(title));
    panel.dataset.rafiqChoiceVisualVersion = key;
  }

  let patching = false;
  function schedule(){
    if(patching) return;
    patching = true;
    [0, 30, 90, 180, 360, 720, 1200].forEach(ms => {
      setTimeout(() => {
        patch();
        if(ms === 1200) patching = false;
      }, ms);
    });
  }

  const oldShow = window.showLessonPage;
  if(typeof oldShow === 'function'){
    window.showLessonPage = function(page){
      const result = oldShow.apply(this, arguments);
      if(page === 'story') schedule();
      return result;
    };
  }

  ['nextScaffoldSlide','prevScaffoldSlide','previousScaffoldSlide'].forEach(name => {
    const oldFn = window[name];
    if(typeof oldFn === 'function'){
      window[name] = function(){
        const result = oldFn.apply(this, arguments);
        schedule();
        return result;
      };
    }
  });

  document.addEventListener('click', event => {
    const txt = window.OMICS_I18N.sourceText(event.target) || '';
    if(/step-by-step story|next step|previous step|start here/i.test(txt)) schedule();
  }, true);

  const observer = new MutationObserver(() => {
    if(isRafiqOpen()) schedule();
  });
  observer.observe(document.documentElement, {subtree:true, childList:true});

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', schedule, {once:true});
  } else {
    schedule();
  }
})();
}


// PATCH_V9_STORY_REVISIT_COMPLETED_JOURNEYS

window.debugStoryRevisitState = function(){
  const result = {
    storyId: STORY?.id,
    storyCompleted: !!storyState?.completed,
    completionJustTriggered: typeof storyCompletionJustTriggered !== 'undefined' ? storyCompletionJustTriggered : null,
    completedLessons: [...(storyState?.lessonPassed || [])],
    screen: state
  };
  console.log('Story revisit state', result);
  return result;
};


/* STORY1_KEITH_FIXES_V270 */
(function story1KeithFixesV270(){
  const STORY1_IDS = new Set(['rafiq_start','lina_central_tendency','omar_outliers','idris_standard_deviation','safiya_normalization','nuri_correlation_heatmap','nuri_gene_heatmap','safiya_clustering','idris_pca','mira_final','sultan_finale']);
  const isStory1Lesson = () => {
    try { return STORY && STORY.id === 'statistics-visualization' && STORY1_IDS.has(String(activeLessonId || '')); } catch(e) { return false; }
  };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const lower = value => String(value || '').toLowerCase().replace(/\s+/g,' ').trim();

  function addNumberedTabs(){
    if(!isStory1Lesson()) return;
    const tabs = Array.from(document.querySelectorAll('.lessonTabs .lessonTab'));
    tabs.forEach((btn, idx) => {
      if(btn.querySelector('.lessonTabNum')) return;
      btn.classList.add('lessonTabNumbered');
      const label = window.OMICS_I18N.sourceText(btn).trim();
      btn.innerHTML = window.OMICS_I18N.html(`<span class="lessonTabNum">${idx + 1}</span><span>${esc(label)}</span>`);
    });
  }

  const baseLessonNavHtml = (typeof lessonNavHtml === 'function') ? lessonNavHtml : null;
  if(baseLessonNavHtml){
    lessonNavHtml = function(){
      const html = baseLessonNavHtml.apply(this, arguments);
      if(!STORY1_IDS.has(String(activeLessonId || ''))) return html;
      return html.replace('<div class="lessonTabs">', '<div class="lessonTabs lessonTabsNumbered">')
        .replace('>Start Here</button>', '><span class="lessonTabNum">1</span><span>Start Here</span></button>')
        .replace('>Life Example</button>', '><span class="lessonTabNum">2</span><span>Life Example</span></button>')
        .replace('>Step-by-Step Story</button>', '><span class="lessonTabNum">3</span><span>Step-by-Step Story</span></button>')
        .replace('>Mini-Games + Quiz</button>', '><span class="lessonTabNum">4</span><span>Mini-Games + Quiz</span></button>');
    };
  }

  const baseLessonStepStoryHtml = (typeof lessonStepStoryHtml === 'function') ? lessonStepStoryHtml : null;
  if(baseLessonStepStoryHtml){
    lessonStepStoryHtml = function(){
      if(!STORY1_IDS.has(String(activeLessonId || ''))) return baseLessonStepStoryHtml.apply(this, arguments);
      const rafiqWorkbookClass = activeLessonId === 'rafiq_start' ? ' rafiqWorkbookDeck' : '';
      return `
        <div class="scoreRibbon stepStoryRibbon">Guided story: read the slide, answer the mini-check, then use the sticky controls below. If content is longer, scroll inside this story panel.</div>
        <div class="lessonCard compact scaffoldDeck stepStoryDeck story1WorkbookDeck story1StickyStoryDeck${rafiqWorkbookClass}">
          <div class="lessonLead">Guided picture story</div>
          <div class="storyScrollHint" id="storyScrollHint" aria-live="polite">Scroll inside this panel if more content appears ↓</div>
          <div id="scaffoldSlide" class="scaffoldSlide" tabindex="0"></div>
          <div class="lessonInlineActions scaffoldControls scaffoldControlsSticky" aria-label="Step-by-step story navigation">
            <button class="btn silver" type="button" onclick="window.prevScaffoldSlide()">◀ Previous step</button>
            <span class="scaffoldStepStatus" aria-live="polite">Step 1</span>
            <button class="btn primary" type="button" onclick="window.nextScaffoldSlide()">Next step ▶</button>
          </div>
        </div>`;
    };
  }

  function storyDeckInfo(){
    try {
      const lesson = typeof lessonForId === 'function' ? lessonForId(activeLessonId) : null;
      const deck = (typeof getRichScaffoldDeck === 'function' ? getRichScaffoldDeck(lesson) : null) || lesson?.scaffold || [];
      return { lesson, deck: Array.isArray(deck) ? deck : [] };
    } catch(e) { return {lesson:null, deck:[]}; }
  }

  function syncStoryControls(){
    if(!isStory1Lesson()) return;
    addNumberedTabs();
    const deckEl = document.querySelector('.stepStoryDeck.story1StickyStoryDeck');
    const slideEl = document.getElementById('scaffoldSlide');
    const controls = deckEl && deckEl.querySelector('.scaffoldControlsSticky');
    if(!deckEl || !slideEl || !controls) return;
    const {deck} = storyDeckInfo();
    const total = Math.max(1, deck.length || 1);
    const idx = Math.max(0, Math.min(Number(activeSlideIndex || 0), total - 1));
    const status = controls.querySelector('.scaffoldStepStatus');
    if(status) window.OMICS_I18N.setText(status,`Step ${idx + 1} of ${total}`);
    const buttons = Array.from(controls.querySelectorAll('button'));
    const prev = buttons.find(b => /previous/i.test(window.OMICS_I18N.sourceText(b) || ''));
    const next = buttons.find(b => /next|all steps/i.test(window.OMICS_I18N.sourceText(b) || ''));
    if(prev){
      const atStart = idx <= 0;
      prev.disabled = atStart;
      prev.setAttribute('aria-disabled', atStart ? 'true' : 'false');
      prev.classList.toggle('disabled', atStart);
    }
    if(next){
      const atEnd = idx >= total - 1;
      next.disabled = atEnd;
      next.setAttribute('aria-disabled', atEnd ? 'true' : 'false');
      next.classList.toggle('disabled', atEnd);
      window.OMICS_I18N.setText(next,atEnd ? 'All steps read ✓' : 'Next step ▶');
    }
    const hint = document.getElementById('storyScrollHint');
    if(hint){
      const hasOverflow = slideEl.scrollHeight > slideEl.clientHeight + 12;
      deckEl.classList.toggle('storyHasOverflow', hasOverflow);
      const nearBottom = slideEl.scrollTop + slideEl.clientHeight >= slideEl.scrollHeight - 18;
      window.OMICS_I18N.setText(hint,hasOverflow ? (nearBottom ? 'End of this step — use Next step to continue ✓' : 'More in this step: scroll inside the panel ↓') : 'All content for this step is visible — use Next step to continue');
    }
  }
  function scheduleSync(){ [0, 50, 150, 350, 700].forEach(ms => setTimeout(syncStoryControls, ms)); }

  function specificMiniAnswer(question, lesson=null, slide=null){
    const q = lower(question || (slide && slide.check));
    const title = lower(slide && slide.title);
    const concept = String((lesson && lesson.concept) || '');
    if(q.includes('which value is the mode in 4, 4, 6, 7, 7, 7') || (q.includes('4, 4, 6, 7, 7, 7') && q.includes('mode'))) return 'The mode is 7 because 7 appears three times. 4 appears twice and 6 appears once.';
    if(q.includes('wearable baseline') && q.includes('median') && q.includes('mean')) return 'A wearable baseline might use the median because one unusually high or low reading can pull the mean away from the person’s usual level. The median stays near the middle of the normal readings, so it better represents a typical baseline when there are spikes or outliers.';
    if(q.includes('values sum to 30') && q.includes('5 values')) return 'The mean is 6 because 30 divided by 5 equals 6.';
    if(q.includes('before finding a median') || q.includes('before finding the median')) return 'Sort the values from low to high first. The median is based on the middle position after the values are ordered.';
    if(q.includes('center measure describe')) return 'A center measure describes the usual middle area of a dataset with one helpful summary number.';
    if(q.includes('decide whether to use mean') || (q.includes('mean') && q.includes('median') && q.includes('mode') && q.includes('decide'))) return 'Use the mean when every value should contribute, the median when spikes or outliers might pull the mean, and the mode when the most common value or category matters.';
    if(q.includes('single sensor spike') || q.includes('sensor spike')) return 'Check the strange value and the sensor or sample quality first. An outlier might be an error, but it might also be a real signal.';
    if(q.includes('always delete') && q.includes('outlier')) return 'No. Investigate it first. An outlier may be an error, a technical artifact, rare biology, or an important clinical signal.';
    if(q.includes('extreme value') && q.includes('min-max')) return 'Because the smallest and largest values set the 0-to-1 scale. If one value is extreme, it can stretch the ruler and squeeze the other values closer together.';
    if(q.includes('legend') || q.includes('color key') || q.includes('heatmap colors')) return 'Check the legend or color key first. Ask whether the colors show raw values, normalized values, or higher/lower values relative to a baseline.';
    if(q.includes('strong color block') || q.includes('heatmap block')) return 'A block can suggest a biological pattern, but it still needs normalization, metadata, batch checks, and follow-up evidence before you trust it.';
    if(q.includes('cluster label') || (q.includes('cluster') && q.includes('evidence'))) return 'A trustworthy cluster label comes from marker genes, metadata, sample labels, and biology — not from color or shape alone.';
    if(q.includes('umap-1') || q.includes('umap axes')) return 'UMAP axes are layout coordinates. They help place dots on the screen, but they are not direct biological measurements.';
    if(q.includes('pca') && (q.includes('major variation') || q.includes('biological answer') || q.includes('biggest pattern'))) return 'PCA shows the biggest patterns of variation. That pattern may be biology, but it may also be batch, quality, sequencing depth, or another hidden difference.';
    if(q.includes('collection day') || q.includes('sequencing day') || q.includes('technical label')) return 'Treat it as a possible batch effect. Check metadata and data quality before claiming the separation is biological.';
    if(q.includes('statistical evidence') && q.includes('volcano')) return 'In a volcano plot, height shows statistical support. Higher points usually have smaller p-values or adjusted p-values.';
    if(q.includes('fdr')) return 'FDR helps control false discoveries when many genes are tested, so the follow-up list is less likely to be full of random false alarms.';
    if(q.includes('far from center') && q.includes('high')) return 'Those points usually combine meaningful effect size with strong statistical support. They are good follow-up candidates, not automatic proof.';
    if(concept === 'central_tendency' && (title.includes('mode') || q.includes('mode'))) return 'The mode is the value that appears most often. In 4, 4, 6, 7, 7, 7, the mode is 7 because it appears three times.';
    return '';
  }

  const baseMiniAnswer = (typeof miniCheckAnswerForScaffold === 'function') ? miniCheckAnswerForScaffold : null;
  if(baseMiniAnswer){
    miniCheckAnswerForScaffold = function(lesson, slide, idx){
      const specific = specificMiniAnswer(slide && slide.check, lesson, slide);
      if(specific) return specific;
      return baseMiniAnswer.apply(this, arguments);
    };
  }

  const baseGetRichScaffoldDeck = (typeof getRichScaffoldDeck === 'function') ? getRichScaffoldDeck : null;
  if(baseGetRichScaffoldDeck){
    getRichScaffoldDeck = function(lesson){
      const base = baseGetRichScaffoldDeck.apply(this, arguments);
      if(!lesson) return base;
      if(lesson.concept === 'central_tendency'){
        return [
          {
            title:'What does center mean?',
            body:'A center measure is one number that helps describe the usual middle area of a group of values. Mean, median, and mode are three different center tools.',
            why:'This keeps students from treating mean, median, and mode as vocabulary only. They are choices for answering different questions.',
            visual: vizFlow([vizCard('Dataset','many values','📋','blue'), vizCard('Center','one helpful summary','🎯','purple'), vizCard('Question','which center fits?','❓','green')], 'The center is a summary of where values usually sit.'),
            example:'For resting heart rate, a center value can help describe a patient baseline.',
            takeaway:'Center means the usual middle area, not every detail in the data.',
            check:'In plain language, what does a center measure describe?',
            answer:'A center measure describes the usual middle area of a dataset with one helpful summary number.'
          },
          {
            title:'Mean: the average / balance point',
            body:'Add all values and divide by how many values you have. The mean uses every value, so it is useful when every value should help set the balance.',
            why:'The mean is powerful, but because it uses every value, one extreme value can pull it.',
            visual: vizSplit(`<div class="vizStoryTitle">Example values</div><div class="vizChipRow"><span class="vizChip tone-blue">4</span><span class="vizChip tone-blue">4</span><span class="vizChip tone-blue">6</span><span class="vizChip tone-blue">7</span><span class="vizChip tone-blue">7</span><span class="vizChip tone-blue">7</span></div><div class="vizPanelNote">Sum = 35</div>`, `<div class="vizStoryTitle">Mean</div>${vizCard('35 ÷ 6 ≈ 5.83','The average uses all six values.','⚖️','blue')}`, 'Mean = total divided by count.'),
            example:'For values 4, 4, 6, 7, 7, 7, the mean is 35 ÷ 6, which is about 5.83.',
            takeaway:'Mean = average; it uses the whole dataset.',
            check:'If the values sum to 30 and there are 5 values, what is the mean?',
            answer:'The mean is 6 because 30 divided by 5 equals 6.'
          },
          {
            title:'Median: the middle after sorting',
            body:'Sort the values first. The median is the middle value, or the average of the two middle values when the count is even.',
            why:'Because the median depends on position, it often stays steadier when an unusually high or low value appears.',
            visual: vizFlow([vizCard('Sort','4, 4, 6, 7, 7, 7','🔢','purple'), vizCard('Middle pair','6 and 7','🎯','green'), vizCard('Median','(6 + 7) ÷ 2 = 6.5','🧮','blue')], 'Once the values are ordered, the middle tells you the median.'),
            example:'In 4, 4, 6, 7, 7, 7, the two middle values are 6 and 7, so the median is 6.5.',
            takeaway:'Median = the middle after sorting.',
            check:'What must you do before finding a median?',
            answer:'Sort the values from low to high first. The median is based on the middle position after the values are ordered.'
          },
          {
            title:'Mode: the repeat winner',
            body:'The mode is the value that appears most often. It is useful when repeated values or categories matter.',
            why:'Mode answers “what shows up most?” Some datasets have no mode, and some have more than one mode.',
            visual: vizSplit(`<div class="vizStoryTitle">Example values</div><div class="vizChipRow"><span class="vizChip tone-gold">4</span><span class="vizChip tone-gold">4</span><span class="vizChip tone-blue">6</span><span class="vizChip tone-red">7</span><span class="vizChip tone-red">7</span><span class="vizChip tone-red">7</span></div>`, `<div class="vizStoryTitle">Mode</div>${vizCard('Mode = 7','7 appears three times.','🏆','gold')}`, 'Mode is the most frequent value.'),
            example:'In 4, 4, 6, 7, 7, 7, the mode is 7 because 7 repeats the most.',
            takeaway:'Mode helps when the most common value or category matters.',
            check:'Which value is the mode in 4, 4, 6, 7, 7, 7?',
            answer:'The mode is 7 because 7 appears three times. 4 appears twice and 6 appears once.'
          },
          {
            title:'Choose the center for the question',
            body:'Use the mean when every value should help set the balance. Use the median when one unusual value might pull the mean. Use the mode when the most common value or category matters.',
            why:'This turns the lesson from definitions into decision-making.',
            visual: `<div class="figureSupportGrid"><div class="plotFigureCard"><div class="plotFigureTitle">Center chooser</div>${vizTable(['Measure','Best when...','Watch out for...'], [['Mean','Every value should count','Extremes can pull it'],['Median','Spikes, skew, or outliers may appear','It ignores how far extremes are'],['Mode','Repeats or categories matter','There may be no mode or more than one']], 'Choose the measure that answers the question.')}</div></div>`,
            example:'For a favorite fruit survey, mode may be best. For a wearable baseline with one spike, median may be best.',
            takeaway:'Choose mean, median, or mode based on the data situation.',
            check:'How do you decide whether to use mean, median, or mode?',
            answer:'Use the mean when every value should contribute, the median when outliers or spikes might pull the mean, and the mode when the most common value or category matters.'
          },
          {
            title:'Wearable baseline example',
            body:'Most days look similar, but one day is unusually high. The mean is pulled upward by that spike, while the median stays closer to the usual day.',
            why:'This directly explains why a real baseline might use median instead of only mean.',
            visual: vizTable(['Day','Resting HR'], [['Mon','70'],['Tue','71'],['Wed','72'],['Thu','72'],['Fri','73'],['Sat','74'],['Sun spike','110']], 'Mean ≈ 77.4, but median = 72. The spike pulls the mean upward.'),
            example:'A resting heart-rate baseline might use the median to reduce the effect of one unusual reading.',
            takeaway:'The mean can be affected by an unusual value; the median can better represent the usual pattern.',
            check:'Why might a wearable baseline use the median instead of only the mean?',
            answer:'A wearable baseline might use the median because one unusually high or low reading can pull the mean away from the person’s usual level. The median stays near the middle of the normal readings, so it better represents a typical baseline when there are spikes or outliers.'
          }
        ];
      }
      if(!Array.isArray(base)) return base;
      let deck = base.map(s => (s && typeof s === 'object' && !Array.isArray(s)) ? {...s} : s);
      if(lesson.concept === 'outliers' && !deck.some(s => lower(s.title).includes('investigate'))){
        deck.push({title:'Investigate before deleting', body:'An outlier may be a mistake, a sensor glitch, a rare cell population, or the most important discovery. Do not delete it just because it is far away.', why:'This is a core omics habit: strange values need context.', visual:vizFlow([vizCard('Notice','far from group','👀','gold'), vizCard('Check','labels and quality','🔎','blue'), vizCard('Decide','keep, fix, or remove','✅','green')], 'Outlier handling is a decision, not a reflex.'), example:'A one-day wearable spike could be a sensor error or a real health warning.', takeaway:'Investigate outliers before trusting or removing them.', check:'Should we always delete an outlier?', answer:'No. Investigate it first. An outlier may be an error, a technical artifact, rare biology, or an important clinical signal.'});
      }
      if(lesson.concept === 'normalization' && !deck.some(s => lower(s.title).includes('extreme value'))){
        deck.splice(Math.max(0, deck.length - 1), 0, {title:'Watch for extreme values', body:'Min-max normalization uses the minimum and maximum to set the 0-to-1 ruler. One extreme value can stretch the ruler and squeeze the other values closer together.', why:'Normalization helps with scale, but it does not remove the need for data-quality checks.', visual:vizFlow([vizCard('Minimum','sets 0','⬇️','blue'), vizCard('Maximum','sets 1','⬆️','red'), vizCard('Extreme','can stretch scale','⚠️','gold')], 'Normalize, then still check outliers.'), example:'If 180 is accidentally entered as 1800, most other normalized values may be squeezed toward 0.', takeaway:'One extreme can distort a simple 0-to-1 scale.', check:'Why can one extreme value make min-max scaling tricky?', answer:'Because the smallest and largest values set the scale. If one value is extreme, it can stretch the ruler and squeeze the other values closer together.'});
      }
      if(lesson.concept === 'gene_heatmap'){
  deck = deck.map(s => lower(s.title) === 'color is the signal' ? {
    ...s,
    body:'Color shows how high or low the value is on this plot’s scale. Always check the legend before interpreting the pattern, and ask whether the color means raw expression, normalized expression, or relative high/low.',
    takeaway:'Always read the color scale before interpreting a heatmap.',
    answer:'Check the color key and ask what the colors mean: raw values, normalized values, or higher/lower values relative to a baseline.'
  } : s);
}
      if(lesson.concept === 'umap'){
        deck = deck.map(s => lower(s.title).includes('read local neighborhoods') ? {...s, body:'Tight groups suggest possible neighborhoods of similar cells or samples. They are useful clues, but they are not proof by themselves.', takeaway:'UMAP neighborhoods are clues that need evidence.'} : s);
      }
      if(lesson.concept === 'pca' && !deck.some(s => lower(s.title).includes('not always biology'))){
        deck.splice(1, 0, {title:'Biggest pattern is not always biology', body:'The largest variation may come from treatment or disease, but it may also come from batch, sample quality, sequencing depth, site, or another hidden difference.', why:'This prevents students from treating PC1 separation as an automatic discovery.', visual:vizFlow([vizCard('Could be biology','treatment or disease','🧬','green'), vizCard('Could be technical','batch or machine','🛠️','gold'), vizCard('Check metadata','explain the split','🏷️','purple')], 'PCA is a clue that needs metadata.'), example:'If samples separate by collection day, that may be a batch effect rather than the biology being studied.', takeaway:'Use metadata to explain PCA separation.', check:'If PC1 separates samples, does that always mean we found the biological answer?', answer:'No. PC1 shows a big pattern of variation. We still need to check whether that pattern matches biology, batch, quality, or another hidden difference.'});
      }
      if(lesson.concept === 'volcano'){
        deck = deck.map(s => lower(s.title).includes('read the whole volcano') ? {...s, body:'The strongest follow-up candidates are usually far from the center and high on the plot: meaningful change plus strong statistical support.', takeaway:'Look for both effect size and statistical support; then follow up.', answer:'Those points usually combine meaningful effect size with strong statistical support. They are good follow-up candidates, not automatic proof.'} : s);
      }
      return deck;
    };
  }

  function updateRuntimeLessonCopy(){
    try {
      if(typeof LESSONS !== 'object' || !LESSONS) return;
      const c = LESSONS.lina_central_tendency;
      if(c){
        c.short = 'Mean, median, and mode are three ways to describe a typical value. Mean is the average, median is the middle after sorting, and mode is the most common value. Choose the center that fits the question and the data.';
        c.bullets = [
          'Mean = average: add the values and divide by the count. It uses every value, so extremes can pull it.',
          'Median = middle after sorting. It is often safer for baselines when there are spikes, skew, or outliers.',
          'Mode = most common value. It is useful when repeated values or categories matter; there may be no mode or more than one mode.',
          'Choose the center measure based on the question, not by habit.'
        ];
      }
    } catch(e) {}
  }

  function repairVisibleMiniCheckAnswers(){
    if(!isStory1Lesson()) return;
    const {lesson, deck} = storyDeckInfo();
    const slide = deck[Math.max(0, Number(activeSlideIndex || 0))] || null;
    document.querySelectorAll('.slideMiniQuiz').forEach((quiz, idx) => {
      const clone = quiz.cloneNode(true);
      clone.querySelectorAll('button,.miniAnswerBox,.miniAnswerBoxV115,.miniAnswerBoxV116,.miniAnswerBoxV117,.miniAnswerBoxV118,.miniAnswerBtn,.miniAnswerBtnV115,.miniAnswerBtnV116,.miniAnswerBtnV117,.miniAnswerBtnV118').forEach(n => n.remove());
      const question = (window.OMICS_I18N.sourceText(clone) || '').replace(/^\s*Mini-check:\s*/i,'').replace(/\s+/g,' ').trim();
      const answer = specificMiniAnswer(question, lesson, slide);
      if(!answer) return;
      const box = quiz.querySelector('.miniAnswerBox,.miniAnswerBoxV115,.miniAnswerBoxV116,.miniAnswerBoxV117,.miniAnswerBoxV118');
      if(box){
        const old = (window.OMICS_I18N.sourceText(box) || '').replace(/\s+/g,' ').trim();
        if(old !== `Suggested answer: ${answer}`){
          box.innerHTML = window.OMICS_I18N.html(`<b>Suggested answer:</b> ${esc(answer)}`);
        }
      }
    });
  }

  const baseRenderScaffold = (typeof renderScaffoldSlide === 'function') ? renderScaffoldSlide : null;
  if(baseRenderScaffold){
    renderScaffoldSlide = function(){
      const result = baseRenderScaffold.apply(this, arguments);
      const slide = document.getElementById('scaffoldSlide');
      if(slide) slide.scrollTop = 0;
      setTimeout(()=>{ syncStoryControls(); repairVisibleMiniCheckAnswers(); }, 0);
      setTimeout(()=>{ syncStoryControls(); repairVisibleMiniCheckAnswers(); }, 160);
      return result;
    };
  }
  const baseShowLessonPage = window.showLessonPage;
  if(typeof baseShowLessonPage === 'function'){
    window.showLessonPage = function(page){
      const result = baseShowLessonPage.apply(this, arguments);
      updateRuntimeLessonCopy();
      setTimeout(()=>{ addNumberedTabs(); syncStoryControls(); repairVisibleMiniCheckAnswers(); }, 0);
      setTimeout(()=>{ addNumberedTabs(); syncStoryControls(); repairVisibleMiniCheckAnswers(); }, 180);
      return result;
    };
  }
  ['nextScaffoldSlide','prevScaffoldSlide','previousScaffoldSlide'].forEach(name => {
    const oldFn = window[name];
    if(typeof oldFn === 'function'){
      window[name] = function(){
        const result = oldFn.apply(this, arguments);
        scheduleSync();
        setTimeout(repairVisibleMiniCheckAnswers, 80);
        return result;
      };
    }
  });
  document.addEventListener('scroll', ev => { if(ev.target && ev.target.id === 'scaffoldSlide') syncStoryControls(); }, true);
  document.addEventListener('click', ev => { if(ev.target && ev.target.closest && ev.target.closest('.lessonTab,.scaffoldControls')) scheduleSync(); }, true);
  if(window.MutationObserver && document.documentElement){
    const observer = new MutationObserver(() => { addNumberedTabs(); syncStoryControls(); repairVisibleMiniCheckAnswers(); });
    observer.observe(document.documentElement, {childList:true, subtree:true});
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { updateRuntimeLessonCopy(); scheduleSync(); });
  else { updateRuntimeLessonCopy(); scheduleSync(); }
})();
