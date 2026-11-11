import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { openSync } from 'fontkit';
import { decompress } from 'wawoff2';

// Bake the existing paper geometry into portable 2D Lottie paths. No runtime
// expressions, 3D layers, image assets or effects are required. Only the greeting
// remains live text and needs the accompanying Inter font at playback.
const source = readFileSync(new URL('../src/components/letterScene.js', import.meta.url), 'utf8');
const math = source.slice(source.indexOf('const clamp'), source.indexOf('export function createLetterScene'))
  .replace('export function foldedPoint', 'function foldedPoint');
const foldedPoint = vm.runInNewContext(`${math}\nfoldedPoint`);
const frames = 120, width = 600, height = 900, paperHeight = 480, paperWidth = 380;
const panelHeight = paperHeight / 3;
const camera = 0.8 / Math.tan(24 * Math.PI / 360);
const round = n => Math.round(n * 1000) / 1000;
const fixed = k => ({ a: 0, k });
const smooth = n => { const t = Math.max(0, Math.min(1, n)); return t * t * (3 - 2 * t); };
const font = openSync(fileURLToPath(new URL('../assets/fonts/inter-latin-variable.woff2', import.meta.url)));
const community = process.argv.includes('--community');
const recipient = community ? null : process.argv[2] || 'Recipient';
const cover = readFileSync(new URL('../src/components/ReportSections.jsx', import.meta.url), 'utf8');
const noteBlocks = cover.split("{report.mode === 'personal' ? <>")[1]?.split('</> : <>');
const personalBlock = community ? noteBlocks?.[1]?.split('</>}')[0] : noteBlocks?.[0];
const paragraphs = [...(personalBlock || '').matchAll(/<p>([^<]+)<\/p>/g)].map(match => match[1]);
if (paragraphs.length !== 2) throw new Error('Could not find the two personal-note paragraphs.');
const greetingSource = community ? 'To the Mercor community,' : 'Hi Recipient,';
const note = [greetingSource, ...paragraphs, 'Brendan Foody', 'CEO, Mercor'];
const fontSize = 15, lineHeight = 22.5, fontScale = fontSize / font.unitsPerEm;
const textWidth = text => font.layout(text).positions.reduce((sum, p) => sum + p.xAdvance, 0) * fontScale;
const lines = [];
let baseline = 43;
for (const [paragraphIndex, paragraph] of note.entries()) {
  const wrapped = [];
  let line = '';
  for (const word of paragraph.split(' ')) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && textWidth(candidate) > paperWidth - 64) { wrapped.push(line); line = word; }
    else line = candidate;
  }
  if (line) wrapped.push(line);
  for (const text of wrapped) {
    // Leave a small clear crease so a glyph never straddles two hinges.
    for (const crease of [panelHeight, panelHeight * 2]) if (baseline - fontSize < crease + 3 && baseline + 4 > crease - 3) baseline = crease + fontSize + 4;
    lines.push({ text, baseline, panel: Math.floor((baseline - fontSize / 2) / panelHeight), signature: paragraphIndex === 3, dynamic: !community && paragraphIndex === 0 });
    baseline += lineHeight;
  }
  if (paragraphIndex < 3) baseline += paragraphIndex === 0 ? 6 : 13;
}
if (baseline > paperHeight - 10 || lines.some(line => line.panel > 2)) throw new Error('Personal note overflows the paper. Adjust layout before exporting.');

// Convert TrueType quadratic curves into ordinary cubic Lottie shape paths.
// Letter contours stay static; small line groups carry the baked perspective.
function letterContours(text) {
  const run = font.layout(text), contours = [];
  let advance = 0;
  for (let g = 0; g < run.glyphs.length; g++) {
    const pos = run.positions[g];
    const point = (x, y) => [round((advance + pos.xOffset + x) * fontScale), round(-(pos.yOffset + y) * fontScale)];
    let path;
    const add = v => { path.v.push(v); path.i.push([0, 0]); path.o.push([0, 0]); };
    for (const { command, args } of run.glyphs[g].path.commands) {
      if (command === 'moveTo') { path = { v: [], i: [], o: [], c: true }; contours.push(path); add(point(...args)); }
      else if (command === 'lineTo') add(point(...args));
      else if (command === 'quadraticCurveTo' || command === 'bezierCurveTo') {
        const previous = path.v.at(-1);
        let c1, c2, end;
        if (command === 'quadraticCurveTo') {
          const q = point(args[0], args[1]); end = point(args[2], args[3]);
          c1 = previous.map((v, i) => v + 2 / 3 * (q[i] - v));
          c2 = end.map((v, i) => v + 2 / 3 * (q[i] - v));
        } else { c1 = point(args[0], args[1]); c2 = point(args[2], args[3]); end = point(args[4], args[5]); }
        path.o[path.o.length - 1] = c1.map((v, i) => round(v - previous[i]));
        add(end); path.i[path.i.length - 1] = c2.map((v, i) => round(v - end[i]));
      } else if (command === 'closePath' && path.v.length > 1) {
        if (path.v.at(-1).every((v, i) => v === path.v[0][i])) {
          path.i[0] = path.i.pop(); path.v.pop(); path.o.pop();
        }
      }
    }
    advance += pos.xAdvance;
  }
  return contours.filter(path => path.v.length > 1);
}
function project(x, y, panel, p) {
  let [X, Y, Z] = foldedPoint(x, y, panel, p);
  const rx = -.025 * (1 - p), rz = .012 * (1 - p);
  const y1 = Y * Math.cos(rx) - Z * Math.sin(rx);
  Z = Y * Math.sin(rx) + Z * Math.cos(rx);
  const x1 = X * Math.cos(rz) - y1 * Math.sin(rz);
  Y = X * Math.sin(rz) + y1 * Math.cos(rz);
  const perspective = camera / (camera - Z);
  return [round(width / 2 + paperHeight * x1 * perspective), round(height / 2 - paperHeight * Y * perspective)];
}
function outline(panel, p, shadow = 0) {
  const top = .5 - panel / 3, bottom = top - 1 / 3;
  const points = [];
  for (let i = 0; i <= 8; i++) points.push(project(-paperWidth / paperHeight / 2, top + (bottom - top) * i / 8, panel, p));
  for (let i = 8; i >= 0; i--) points.push(project(paperWidth / paperHeight / 2, top + (bottom - top) * i / 8, panel, p));
  if (shadow) for (const point of points) {
    point[0] = round(300 + (point[0] - 300) * (1 + shadow / 500));
    point[1] = round(point[1] + shadow * 1.4);
  }
  return { i: points.map(() => [0, 0]), o: points.map(() => [0, 0]), v: points, c: true };
}
function animate(getValue) {
  const values = Array.from({ length: frames / 2 + 1 }, (_, frame) => getValue(frame * 2 / frames));
  return { a: 1, k: values.map((value, frame) => frame === frames / 2
    ? { t: frame * 2, s: value }
    : { t: frame * 2, s: value, o: { x: .333, y: .333 }, i: { x: .667, y: .667 } }) };
}
function paperColor(panel, p) {
  const a = (1 - smooth(p / .57)) * Math.PI;
  const b = (1 - smooth((p - .43) / .57)) * Math.PI;
  const angle = panel === 0 ? 0 : panel === 1 ? a : a + b;
  const tone = 1 - .13 * Math.abs(Math.sin(angle)) - (Math.cos(angle) < 0 ? .035 : 0);
  return [round(tone), round(tone * .997), round(tone * .985), 1];
}
let index = 0;
const groupTransform = () => ({ ty: 'tr', p: fixed([0, 0]), a: fixed([0, 0]), s: fixed([100, 100]), r: fixed(0), o: fixed(100), sk: fixed(0), sa: fixed(0) });
function textPose(line, p) {
  const x = (-paperWidth / 2 + 32) / paperHeight, y = .5 - line.baseline / paperHeight;
  const origin = project(x, y, line.panel, p);
  const right = project(x + 1 / paperHeight, y, line.panel, p).map((v, i) => v - origin[i]);
  const down = project(x, y - 1 / paperHeight, line.panel, p).map((v, i) => v - origin[i]);
  const sx = Math.hypot(...right), determinant = right[0] * down[1] - right[1] * down[0];
  return { origin, scale: [round(sx * 100), round(Math.abs(determinant / sx) * 100)], rotation: round(Math.atan2(right[1], right[0]) * 180 / Math.PI), front: determinant > 0 };
}
function greetingLayer() {
  const line = lines.find(line => line.dynamic);
  return { ddd: 0, ind: ++index, ty: 5, nm: 'RecipientGreeting', sr: 1,
    ks: { o: fixed(100), a: fixed([0, 0, 0]),
      p: animate(p => [...textPose(line, p).origin, 0]),
      s: animate(p => [...textPose(line, p).scale, 100]),
      r: animate(p => [textPose(line, p).rotation]) },
    t: { d: { k: [{ t: 0, s: { t: greetingSource, f: font.postscriptName, s: fontSize,
      j: 0, tr: 0, lh: lineHeight, ls: 0, fc: [.18, .16, .21] } }] },
      p: {}, m: { g: 1, a: fixed([0, 0]) }, a: [] },
    ao: 0, ip: 0, op: frames + 1, st: 0, bm: 0 };
}
function inkLayer(panel, name, ip, op) {
  const groups = lines.filter(line => line.panel === panel && !line.dynamic).map(line => {
    const pose = p => textPose(line, p);
    const visibility = animate(p => [pose(p).front ? 100 : 0]);
    visibility.k.forEach(key => { key.h = 1; delete key.i; delete key.o; });
    const items = letterContours(line.text).map(contour => ({ ty: 'sh', ks: fixed(contour) }));
    items.push({ ty: 'fl', c: fixed([.18, .16, .21, 1]), o: fixed(100), r: 1 });
    if (line.signature) items.push({ ty: 'st', c: fixed([.18, .16, .21, 1]), o: fixed(100), w: fixed(.3), lc: 1, lj: 1 });
    items.push({ ...groupTransform(), p: animate(p => pose(p).origin), s: animate(p => pose(p).scale), r: animate(p => [pose(p).rotation]), o: visibility });
    return { ty: 'gr', nm: line.text, it: items };
  });
  return { ddd: 0, ind: ++index, ty: 4, nm: `${name} • printed ${community ? 'community' : 'personal'} note`, sr: 1,
    ks: { o: fixed(100), r: fixed(0), p: fixed([0, 0, 0]), a: fixed([0, 0, 0]), s: fixed([100, 100, 100]) },
    ao: 0, shapes: groups, ip, op, st: 0, bm: 0 };
}
function layer(panel, name, ip = 0, op = frames + 1) {
  const shapes = [];
  for (const spread of [7]) shapes.push({ ty: 'gr', nm: `Soft shadow ${spread}`, it: [
    { ty: 'sh', ks: animate(p => [outline(panel, p, spread)]), nm: 'Shadow silhouette' },
    { ty: 'fl', c: fixed([.11, .09, .24, 1]), o: animate(p => [round(3 * (1 - p))]), r: 1 },
    groupTransform(),
  ] });
  shapes.push({ ty: 'gr', nm: 'Paper surface', it: [
    { ty: 'sh', ks: animate(p => [outline(panel, p)]), nm: 'Projected paper' },
    { ty: 'fl', c: animate(p => paperColor(panel, p)), o: fixed(100), r: 1 },
    { ty: 'st', c: fixed([.7, .69, .75, 1]), o: fixed(23), w: fixed(.7), lc: 1, lj: 1 },
    groupTransform(),
  ] });
  const ink = inkLayer(panel, name, ip, op);
  return [ink, { ddd: 0, ind: ++index, ty: 4, nm: name, sr: 1, ks: {
    o: fixed(100), r: fixed(0), p: fixed([0, 0, 0]), a: fixed([0, 0, 0]), s: fixed([100, 100, 100]),
  }, ao: 0, shapes, ip, op, st: 0, bm: 0 }];
}
// Painter order changes when the first hinge passes its midpoint. Splitting
// the middle panel's visibility avoids unsupported animated z-order.
const swap = Math.ceil(.285 * frames);
const layers = [layer(1, 'Middle • folded side', 0, swap), layer(2, 'Bottom panel'), layer(1, 'Middle • open side', swap), [...(community ? [] : [greetingLayer()]), ...layer(0, 'Top panel')]].flat();
const animation = {
  v: '5.13.0', fr: 60, ip: 0, op: frames + 1, w: width, h: height,
  nm: community ? 'Mercor — community note' : 'Mercor — personal note with editable greeting', ddd: 0, assets: [],
  ...(community ? {} : { fonts: { list: [{ fName: font.postscriptName, fFamily: font.familyName, fStyle: 'Regular', ascent: round(font.ascent / font.unitsPerEm * 100) }] } }),
  layers,
  markers: [{ tm: 0, cm: 'folded', dr: 0 }, { tm: 34.2, cm: 'first-hinge', dr: 0 }, { tm: 85.8, cm: 'second-hinge', dr: 0 }, { tm: 120, cm: 'open', dr: 0 }],
};
const destination = new URL('../public/prototypes/letter-lottie/', import.meta.url);
mkdirSync(destination, { recursive: true });
writeFileSync(new URL(community ? 'mercor-community-note.json' : 'mercor-letter.json', destination), JSON.stringify(animation));
writeFileSync(new URL(community ? 'community-geometry.json' : 'geometry.json', destination), JSON.stringify({ width, height, paper: { x: (width - paperWidth) / 2, y: (height - paperHeight) / 2, width: paperWidth, height: paperHeight }, firstFrame: 0, lastFrame: frames, frameRate: 60 }, null, 2));
writeFileSync(new URL(community ? 'community-note.json' : 'personal-note.json', destination), JSON.stringify({ recipient, paragraphs: note,
  greeting: community ? null : { layerName: 'RecipientGreeting', sourceText: greetingSource, fontFamily: font.familyName, fontPostscriptName: font.postscriptName, fontSize, maxWidth: paperWidth - 64, supportedCodePoints: font.characterSet },
  lines: lines.map(({ text, baseline, panel, dynamic }) => ({ text, baseline, panel, dynamic })) }, null, 2));
if (!community) writeFileSync(new URL('Inter-Regular.ttf', destination), await decompress(readFileSync(new URL('../assets/fonts/inter-latin-variable.woff2', import.meta.url))));
console.log(`Generated ${animation.layers.length} layers, ${frames / 2 + 1} keyed poses, ${(JSON.stringify(animation).length / 1024).toFixed(0)} KiB.`);
