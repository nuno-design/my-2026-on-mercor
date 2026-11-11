MERCOR COMMUNITY NOTE — UNFOLDING LOTTIE

mercor-community-note.json is the community version of the personal-note
animation. It uses the existing report's community copy beginning
"To the Mercor community," and ends with Brendan Foody / CEO, Mercor.

All text, including the greeting and signature, is baked into vector paths.
No custom-name provider, font registration or external image assets are needed.
The existing personal-note export retains its editable greeting independently.

Composition: 600 x 900, 60 fps, frames 0–120 inclusive, out-point 121.
Paper: x110, y210, width380, height480. Eight vector shape layers.
Same three-panel unfolding, timing and compact bottom margin as the personal note.
Disable autoplay and looping for scroll control; map progress to frame 120 * p.
For playback, play once from frame 0 to 120. Reduce Motion: show frame 120.
Use community-note.json for a separate accessible native text copy.

Swift/iOS: add mercor-community-note.json to Copy Bundle Resources and load
with the app's Lottie player using the resource name mercor-community-note.
Android: add to the app's Lottie assets and use the same frame mapping.
No name configuration is required on either platform.
Browser rendering has been checked; native devices have not been tested here.

Preview: /prototypes/letter-lottie/index.html?mode=community
Build: node scripts/build-letter-lottie.mjs --community
The generator reads the community paragraphs from ReportSections.jsx.
