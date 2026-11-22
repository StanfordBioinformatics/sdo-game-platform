# Images, sprites and music

## Included from the source
The one-time export gathers image/audio references from the selected Story 1 configuration, lessons, teachers, two heroes, life examples and relevant mini-games. It also includes native renderer dependencies such as the selector/landing artwork, Grand Hall images, two volcano teaching figures, menu soundtrack and Story 1 soundtrack.

Hero sprite paths constructed from `spriteSet` are resolved explicitly. Story 1 ambient-actor and guard audio are included when configured. No media is fetched from GCP during gameplay. Missing required source files stop the export instead of silently substituting placeholder artwork.

Some old NPC records refer to unused `sceneArt`, `sceneOverlay`, `cutout` or `shopOverlay` files that were already absent in the reviewed source. These specific optional fields may be omitted and are recorded in provenance warnings. They are not used to claim the missing originals exist.

## Image normalization
PNG textual/EXIF-like ancillary chunks and JPEG EXIF/IPTC/comment segments are removed without re-encoding pixels. Rendering/color chunks are retained where supported. MP3 ID3/APE metadata is removed without re-encoding audio frames. This reduces common metadata leakage; it does not inspect what is visible in pixels, audible in a recording, or hidden by steganography. Visual, listening, copyright and branding review remain manual.

The exporter supports the PNG/JPEG/MP3 formats used by this source. Unexpected formats fail rather than being included automatically. Original media files are never changed.

## Animation
The original engine renders backgrounds, walking lanes, characters and ambient actors on a canvas. Hero records provide `spriteSet` and `frameCount`; the shared engine contains walking-phase and draw-size settings. Teacher records and scene actors supply their sprite images and placement. Replace a sprite sheet only with a sheet whose frame layout agrees with those settings, or update the settings and browser tests together.

## Audio
`MUSIC_TRACKS` and `MUSIC_BY_STORY_ID` in `game.js` retain the menu and Story 1 track groups. Actor sound fields remain in the story configuration. Keep audio under `public/assets/audio/` and update the media manifest when adding a track. Hosted servers must serve MP3 with `audio/mpeg`; the supplied server supports byte ranges for playback/seeking.

## Before public sharing
Approve distribution terms for every image, soundtrack, sound effect and logo. Permission to test locally is not a blanket public license. Do not describe all media as MIT simply because a software license is selected. Keep required attribution in a public rights/credit notice when metadata is removed.

## AI-assisted media provenance
The illustrations and sprites were generated for the project with OpenAI GPT-5.5 and selected/integrated by Stanford Deep Data Research Center. The music was generated with Mozart AI before June 20, 2026 according to the project team and falls within the Vested Output date window in Section 6.1 of the provider's terms, pending confirmation of generation records. Animal sound-effect provenance remains to be checked separately. Media credits and downstream reuse status are documented in `MEDIA-LICENSE.md` and `MEDIA-CREDITS.md`; the code MIT license does not cover these assets.
