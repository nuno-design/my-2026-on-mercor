MERCOR — VECTOR HERO LOTTIES

These replace the earlier image-sequence exports. Each animation is now
approximately 45–82 KiB of JSON. All seven together are about 450 KiB.
They contain vector contours, gradients and shared part transforms only.
No raster images, external assets, fonts, expressions or 3D layers are required.

The original SVG artwork is retained. Entrance spring timing, gesture delays
and motion amounts follow the original mechanisms, adapted to 2D transforms.
The briefcase body stays fixed while its front flap and clasp open around the top seam. Column sides extend without scaling
their top faces. The coin uses projected cylinder geometry with front/back faces and a
constant-thickness rim. Its gradients approximate the original 3D shading. Blurred shadows use translucent
vector fills. Both piggy-bank slot paths and the body are stationary; only
the projected coin inherits the lift animation.

FILES
mercor-hero-community-briefcase.json — Our year, together
mercor-hero-domain-expert.json — Your start
mercor-hero-project.json — Your field
mercor-hero-growth.json — How you worked
mercor-hero-work-activity.json — Your credentials
mercor-hero-referrals.json — People you brought in
mercor-hero-earnings.json — Your rank

PLAYBACK
520 x 520 transparent composition, 30 fps, frames 0–120, out-point 121.
Play once on section entry. Scrubbing: frame = 120 * clamped progress.
Reduce Motion: show frame 0. Motion has a clear margin within the composition.
The existing personal and community letter exports remain separate.
Add JSON to the native app bundle and load with Lottie; no image provider or
font registration is needed for these hero animations.
Browser playback and structural checks passed. Native Swift/iOS and
Kotlin/Android device playback and performance remain to be validated.

PREVIEW AND BUILD
Open hero-preview.html for the standalone preview, or use
/prototypes/hero-lotties/index.html in the running development server.
The preview has playback, frame scrubbing, compact view and JSON downloads.
Run node scripts/generate-hero-vectors.mjs to regenerate the vector files.
Run node scripts/build-hero-lotties.mjs to validate and update Desktop exports.
The packaging check requires no image assets, valid parent links, each file
below 100 KiB, and stationary transforms throughout the coin slot's ancestry.
Retain HERO-LOTTIE-LICENSE.txt with the bundled preview player.
