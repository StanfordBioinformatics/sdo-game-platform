// Synchronous content loader for the legacy non-module engine.
// It keeps index.html stable: add modules in manifest.js, not in HTML.
// v2.73: cache-bust dynamic content modules too, so edited lesson/story files
// are not hidden behind an old browser/service-worker cache.
(function(){
  const manifest = window.OMICS_CONTENT_MANIFEST;
  if (!manifest) throw new Error('Missing OMICS_CONTENT_MANIFEST. Load public/content/manifest.js first.');
  const cacheVersion = String(window.OMICS_CONTENT_VERSION || '2.87-story2-tent-music-on-entry-v1');
  const files = []
    .concat(manifest.shared || [])
    .concat(manifest.heroes || [])
    .concat((manifest.stories || []).flatMap(story => story.files || []))
    .concat(['register.js']);
  for (const file of files) {
    const sep = String(file).includes('?') ? '&' : '?';
    document.write('<script src="content/' + file + sep + 'v=' + encodeURIComponent(cacheVersion) + '"><\/script>');
  }
})();
