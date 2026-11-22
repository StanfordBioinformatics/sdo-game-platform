// Merge all isolated content modules into the legacy globals consumed by app/engine/game.js.
(function(){
  const manifest = window.OMICS_CONTENT_MANIFEST || {};
  const storyModules = window.OMICS_STORY_MODULES || {};
  const heroes = window.OMICS_HERO_MODULES || [];
  const npcs = window.OMICS_NPC_MODULES || {};
  const concepts = window.OMICS_SHARED_CONCEPTS || {};
  const buildings = window.OMICS_BUILDING_MODULES || [];
  const lessons = window.OMICS_LESSON_MODULES || {};
  const lifeExamples = window.OMICS_LIFE_EXAMPLE_MODULES || {};
  const minigames = window.OMICS_MINIGAME_MODULES || {};

  const storyIds = new Set();
  const stories = [];
  for (const entry of manifest.stories || []) {
    if (!entry || !entry.id) continue;
    if (storyIds.has(entry.id)) {
      console.warn('[content] duplicate story id in manifest:', entry.id);
      continue;
    }
    storyIds.add(entry.id);
    if (!storyModules[entry.id]) {
      console.warn('[content] manifest story missing module:', entry.id);
      continue;
    }
    stories.push(storyModules[entry.id]);
  }

  window.OMICS_CHARACTERS = heroes;
  window.OMICS_NPCS = npcs;
  window.OMICS_CONCEPTS = concepts;
  window.OMICS_STORIES = stories;
  window.OMICS_BUILDINGS = buildings;
  window.OMICS_LESSONS = lessons;
  window.OMICS_LIFE_EXAMPLES = lifeExamples;
  window.OMICS_MINIGAMES = minigames;

  window.OMICS_CONTENT_REGISTRY = {
    manifest,
    storyIds: stories.map(story => story.id),
    heroIds: heroes.map(hero => hero.id),
    npcIds: Object.keys(npcs),
    conceptIds: Object.keys(concepts),
    lessonIds: Object.keys(lessons),
    lifeExampleIds: Object.keys(lifeExamples),
    minigameIds: Object.keys(minigames)
  };
})();
