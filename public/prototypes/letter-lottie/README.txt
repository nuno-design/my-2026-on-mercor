MERCOR — PERSONAL NOTE WITH AN EDITABLE GREETING

WHAT CHANGED
One JSON now works for different recipients. The greeting is a real Lottie
text layer named RecipientGreeting. The body and signature remain baked vector
outlines. The name moves with the top panel and is correctly occluded by folds.
The default text is "Hi Recipient,". Set the recipient before starting playback.
Changing a name does not require regenerating the animation or resetting its frame.

DESKTOP PACKAGE
mercor-personal-note.json — animation (same bytes as preview mercor-letter.json)
Inter-Regular.ttf — matching font, required for the editable greeting
personal-note.json — greeting settings, font coverage, accessible copy
RecipientGreeting.swift — iOS integration example
RecipientGreeting.kt — Android integration example
README.txt — this guide

PREVIEW
Run npm run dev in the project; open /prototypes/letter-lottie/index.html on
its printed server URL. Change Recipient's first name and scrub or play.
The preview calls Lottie Web's updateDocumentData API on RecipientGreeting.
Only the greeting is editable. All remaining visible lettering is vector paths.

IOS
Add the JSON, metadata and font to the app target's Copy Bundle Resources.
Register Inter-Regular.ttf under Info.plist UIAppFonts (Fonts provided by
application). Its PostScript name is Inter-Regular; its family is Inter.
Load mercor-personal-note.json using the app's LottieAnimationView setup.
Construct RecipientGreetingController(view: animationView) once, then call
try controller.setName(user.firstName) before playback or on recipient changes.
The example installs the matching font provider and uses:
  animationView.textProvider = DictionaryTextProvider([
    "RecipientGreeting": "Hi Alexandra,"
  ])
Call these APIs on the main thread. Preserve your existing scroll controller.

ANDROID
Place Inter-Regular.ttf and personal-note.json in app/src/main/assets/.
Load mercor-personal-note.json from assets or res/raw with LottieAnimationView.
Construct RecipientGreetingController(context, animationView), then call
controller.setName(user.firstName) on the UI thread.
The example installs a FontAssetDelegate and a TextDelegate that replaces text
only on the RecipientGreeting layer. Keep the controller with its view.
If using Compose, adapt this logic to the team's chosen Lottie Compose version
or host LottieAnimationView in AndroidView; the example targets the View API.

NAME POLICY
The provided helpers normalize to NFC, trim and collapse whitespace, use
"Hi Recipient," for an empty name, and shorten overly wide greetings with an
ellipsis. Text is measured at 15 composition units with a maximum width of 316.
Use actual font measurement, not a character-count limit. Keep the complete
name in the accessible copy even when its visible version is shortened.
The bundled font is the project's Latin subset, including common accents.
The preview rejects unsupported characters and keeps the previous greeting.
Native helpers report an error that the app must handle before playback.
For names in additional scripts, supply a font with the required coverage and
update the font provider and supportedCodePoints policy accordingly. Test its
metrics and shaping. Do not silently use a fallback font with different metrics.

SCROLL CONTRACT
Composition: 600 x 900. 60 fps. Frames 0–120 inclusive; out-point 121.
Nine layers: eight vector shape layers plus the editable greeting text layer.
Disable autoplay and looping. Derive p from native scroll offset:
  p = clamp((scrollOffset - openingStart) / openingDistance, 0, 1)
iOS: animationView.currentFrame = 120 * p
Android: animationView.setFrame(round(120 * p))
For subframe playback, map runtime progress to actual frame bounds.
Optional smoothing: displayed += (target - displayed) * (1 - exp(-14 * dt)).
Snap within 0.0002; snap scroll endpoints within one logical pixel.
Changing the name must preserve this displayed progress.

The app owns arrival translation, title animation, reading hold, exit, sounds,
and accessibility. Open paper rectangle: x110, y210, width380, height480.
Do not fade in a visible text overlay at the end: the text is already present.
Provide one accessible native copy of the note and a readable native alternative
for enlarged text. Reduce Motion can show the final pose or a native note.

BUILD AND SOURCE
npm install
node scripts/build-letter-lottie.mjs
The optional first command argument sets the preview's initial name only.
The exported JSON is generic regardless of that preview name.
The generator reads personal copy from src/components/ReportSections.jsx,
converts body and signature to outlines using fontkit, and decompresses the
bundled font with wawoff2 for native use. These are build-only dependencies.
The source is the generator; no After Effects project is included.

VALIDATION
The browser prototype has been checked with Lottie Web 5.13.0's SVG renderer.
Native Swift/Kotlin examples have NOT been compiled or tested on devices here.
Validate against the app's pinned Lottie versions before shipping, including:
font registration, greeting metrics, changing names at a fixed frame, empty and
long names, supported scripts, fast reverse scrolling and layers at frames 34–35.
The fold is a baked 2D approximation. The browser adds an ambient CSS shadow;
internal fold shading is in the JSON.

REFERENCES
https://github.com/airbnb/lottie-ios/blob/master/Sources/Public/TextProvider/AnimationTextProvider.swift
https://github.com/airbnb/lottie-ios/blob/master/Sources/Public/FontProvider/AnimationFontProvider.swift
https://github.com/airbnb/lottie-android/blob/master/lottie/src/main/java/com/airbnb/lottie/TextDelegate.java
https://github.com/airbnb/lottie-android/blob/master/lottie/src/main/java/com/airbnb/lottie/FontAssetDelegate.java
