// Optional camera: reads body language on the candidate's own device.
// The video never leaves the browser. MediaPipe (Apache-2.0) finds face and shoulder points a few times per second,
// and only small per-answer percentages ("looked at the screen 80% of the time") go on to the interviewer.
// What is measured: gaze direction, smiling, posture, hand near the face, gestures, restlessness, nodding and
// whether the person is in the frame. Nothing about identity, looks, age or the room is computed.

const LIB = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/";
const MODELS = "https://storage.googleapis.com/mediapipe-models/";
const FACE = MODELS + "face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const POSE = MODELS + "pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
const EVERY = 220; // ms between looks

const DEG = 180 / Math.PI;
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const pct = (n, d) => (d ? Math.round((100 * n) / d) : 0);

let models = null;
async function loadModels() {
  const { FilesetResolver, FaceLandmarker, PoseLandmarker } = await import(LIB + "vision_bundle.mjs");
  const files = await FilesetResolver.forVisionTasks(LIB + "wasm");
  // CPU on purpose: as fast as the GPU path for models this small (about 45 ms for both), without its long first start
  const make = (Cls, path, more) => Cls.createFromOptions(files, { baseOptions: { modelAssetPath: path, delegate: "CPU" }, runningMode: "VIDEO", ...more });
  const face = await make(FaceLandmarker, FACE, { numFaces: 1, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true });
  const pose = await make(PoseLandmarker, POSE, { numPoses: 1 });
  return { face, pose };
}

let stream = null, video = null, timer = null, session = 0, notify = null;
let base = null, win = null, track = null;

const fresh = () => ({ n: 0, seen: 0, look: 0, smile: 0, posed: 0, slouch: 0, handface: 0, gesture: 0, move: 0, moves: 0, nods: 0, t0: performance.now() });

/** One look at the video: returns plain numbers, or null for "nobody there". */
function read(now) {
  const f = models.face.detectForVideo(video, now), p = models.pose.detectForVideo(video, now);
  const m = f.facialTransformationMatrixes?.[0]?.data, r = { face: !!m, pose: false };
  if (m) {
    r.yaw = Math.atan2(m[8], m[10]) * DEG; r.pitch = Math.atan2(-m[9], Math.hypot(m[8], m[10])) * DEG;
    const b = {}; (f.faceBlendshapes?.[0]?.categories || []).forEach((c) => (b[c.categoryName] = c.score));
    r.smile = ((b.mouthSmileLeft || 0) + (b.mouthSmileRight || 0)) / 2;
    r.down = ((b.eyeLookDownLeft || 0) + (b.eyeLookDownRight || 0)) / 2;
    r.up = ((b.eyeLookUpLeft || 0) + (b.eyeLookUpRight || 0)) / 2;
    r.side = Math.max((b.eyeLookOutLeft || 0) + (b.eyeLookInRight || 0), (b.eyeLookInLeft || 0) + (b.eyeLookOutRight || 0)) / 2;
    const n = f.faceLandmarks[0][1]; r.nx = n.x; r.ny = n.y;
    r.fw = Math.abs(f.faceLandmarks[0][454].x - f.faceLandmarks[0][234].x) || 0.1;
  }
  const q = p.landmarks?.[0], ok = (i, min = 0.6) => q && (q[i].visibility ?? 1) > min;
  if (ok(11) && ok(12)) {
    const w = Math.abs(q[11].x - q[12].x), asp = video.videoHeight / video.videoWidth || 0.75;
    if (w > 0.08) {
      r.pose = true; r.w = w;
      r.neck = (((q[11].y + q[12].y) / 2 - q[0].y) * asp) / w;
      r.hands = [15, 16].filter((i) => ok(i, 0.75) && q[i].y < 0.97 && q[i].x > 0.02 && q[i].x < 0.98).map((i) => ({ i, x: q[i].x, y: q[i].y * asp, d: Math.hypot(q[i].x - q[0].x, (q[i].y - q[0].y) * asp) / w }));
    }
  }
  return r;
}

function step(now) {
  const r = read(now), k = track;
  // The first seconds (the interviewer's greeting) show how this person normally sits: everything is relative to that.
  if (r.face && k.cal.length < 40) { k.cal.push([r.yaw, r.pitch]); if (k.cal.length >= 6) { base.yaw = median(k.cal.map((x) => x[0])); base.pitch = median(k.cal.map((x) => x[1])); } }
  if (r.pose && k.necks.length < 40) { k.necks.push(r.neck); if (k.necks.length >= 6) base.neck = median(k.necks); }

  const dy = r.face ? r.yaw - (base.yaw ?? r.yaw) : 0, dp = r.face ? r.pitch - (base.pitch ?? r.pitch) : 0;
  const looking = r.face && Math.abs(dy) < 20 && Math.abs(dp) < 16 && r.down < 0.62 && r.up < 0.6 && r.side < 0.6;
  const smiling = r.face && r.smile > 0.42;
  const slouching = r.pose && base.neck && r.neck < base.neck * 0.8;
  const handface = r.pose && r.hands.some((h) => h.d < 0.42);
  let gesturing = false;
  if (r.pose) for (const h of r.hands) {
    // the points jitter by themselves, sideways above all when arms are crossed, so compare medians of three looks
    const a = (k.hands[h.i] ||= []); if (a.length && now - a[a.length - 1].t > 700) a.length = 0;
    a.push({ x: h.x, y: h.y, t: now }); if (a.length > 6) a.shift();
    if (a.length === 6) { const mid = (from, c) => median(a.slice(from, from + 3).map((q) => q[c])); if (Math.hypot(mid(0, "x") - mid(3, "x"), (mid(0, "y") - mid(3, "y")) * 1.5) / r.w > 0.25) gesturing = true; }
  }
  let moved = null;
  if (r.face && k.prev) moved = Math.hypot(r.nx - k.prev.x, r.ny - k.prev.y) / r.fw;
  k.prev = r.face ? { x: r.nx, y: r.ny } : null;

  // nodding: the head pitch swings there and back within about two seconds while the head stays straight
  k.pitches.push({ t: now, p: r.face ? r.pitch : null, y: r.face ? r.yaw : null }); k.pitches = k.pitches.filter((x) => now - x.t < 2000);
  const ps = k.pitches.filter((x) => x.p !== null);
  let nod = false;
  if (ps.length >= 6 && now - k.nodAt > 2500) {
    const a = ps.map((x) => x.p), y = ps.map((x) => x.y), mid = (Math.max(...a) + Math.min(...a)) / 2;
    let turns = 0; for (let i = 1; i < a.length; i++) if ((a[i] > mid) !== (a[i - 1] > mid)) turns++;
    if (Math.max(...a) - Math.min(...a) > 7 && Math.max(...y) - Math.min(...y) < 9 && turns >= 3) { nod = true; k.nodAt = now; }
  }

  if (win) {
    win.n++;
    if (r.face) { win.seen++; win.look += looking; win.smile += smiling; }
    if (r.pose) { win.posed++; win.slouch += !!slouching; win.handface += handface; win.gesture += gesturing; }
    if (moved !== null) { win.moves++; win.move += moved; }
    win.nods += nod;
  }

  // live hints for the avatar: a state has to last before it counts, and hints are rare
  const held = (name, on, ms) => { if (!on) { k.since[name] = 0; return false; } k.since[name] ||= now; return now - k.since[name] > ms; };
  const gone = held("gone", !r.face && !r.pose, 2500), smile = held("smile", smiling, 700), away = held("away", r.face && !looking, 5000), slouch = held("slouch", slouching, 6000);
  let hint = null;
  if (gone && !k.absent) { k.absent = true; hint = "gone"; }
  else if (k.absent && r.face) { k.absent = false; hint = "back"; }
  else if (now - k.hintAt > 14000) hint = nod ? "nod" : smile ? "smile" : away ? "away" : slouch ? "slouch" : gesturing ? "gesture" : null;
  if (hint) { k.hintAt = now; notify?.(hint); }
}

export const camera = {
  supported: () => !!navigator.mediaDevices?.getUserMedia && typeof WebAssembly !== "undefined",
  on: () => !!stream,
  /** Turn the camera on, showing it in the given <video>. Throws if the person says no. */
  async start(el, onNotice) {
    this.stop();
    const id = ++session;
    const s = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" }, audio: false });
    if (id !== session) { s.getTracks().forEach((x) => x.stop()); return false; }
    stream = s; video = el; notify = onNotice; el.srcObject = s; el.muted = true;
    await el.play().catch(() => {});
    base = {}; win = null;
    track = { cal: [], necks: [], hands: {}, prev: null, pitches: [], nodAt: 0, hintAt: performance.now(), since: {}, absent: false };
    models ||= loadModels().catch((e) => { models = null; throw e; });
    const ready = await models;
    if (id !== session) return false;
    models = ready;
    let last = 0;
    const loop = () => {
      if (id !== session) return;
      const now = performance.now();
      // once it knows how this person sits, it only looks while they answer: the voice needs the processor in between
      const needed = win || track.cal.length < 12;
      if (needed && el.readyState >= 2 && now > last) { last = now; try { step(now); } catch (e) { console.warn("camera reading skipped", e); } }
      timer = setTimeout(loop, Math.max(EVERY, (performance.now() - now) * 3)); // never more than a quarter of the time on slow devices
    };
    loop();
    return true;
  },
  stop() {
    session++; clearTimeout(timer); timer = null; win = null;
    stream?.getTracks().forEach((x) => x.stop()); stream = null;
    if (video) video.srcObject = null;
    video = null;
  },
  /** Start measuring an answer. */
  begin() { win = stream ? fresh() : null; },
  /** Finish measuring: percentages for this answer, or null if there is too little to go on. */
  end() {
    const w = win; win = null;
    if (!w || w.n < 8) return null;
    const restless = w.moves ? Math.min(100, Math.round((w.move / w.moves) * 900)) : 0;
    return {
      seen: pct(w.seen, w.n), look: pct(w.look, w.seen), smile: pct(w.smile, w.seen), posture: w.posed > 5 && base.neck ? 100 - pct(w.slouch, w.posed) : null,
      handface: pct(w.handface, w.posed), gesture: pct(w.gesture, w.posed), restless, nods: w.nods,
    };
  },
};
