/* ==========================================================================
   SENTINEL PROCTORING ENGINE  ·  v3.0
   --------------------------------------------------------------------------
     • Face presence / multi-face / head-pose + gaze      (BlazeFace)
     • Suspicious object detection with temporal voting   (COCO-SSD)
     • Speech detection with adaptive noise calibration   (Web Audio API)
     • Virtual camera, multi-screen, anti-cheat guards
   All v2 exports are preserved (backwards compatible).
   ========================================================================== */

import * as tf from '@tensorflow/tfjs';
import '@tensorflow/tfjs-backend-webgl';
import '@tensorflow/tfjs-backend-cpu';
import * as blazeface from '@tensorflow-models/blazeface';
import * as cocoSsd from '@tensorflow-models/coco-ssd';

let faceModel = null;
let objectModel = null;

const SUSPICIOUS_OBJECTS = {
    'cell phone': 'object_phone',
    'book': 'object_book',
    'laptop': 'object_laptop',
    'tv': 'object_screen',
    'remote': 'object_device',
    'keyboard': 'object_device',
    'mouse': 'object_device',
};

/* per-label confidence floor: phones are small, books/laptops are large */
const OBJECT_MIN_CONF = {
    'cell phone': 0.42,
    'book': 0.55,
    'laptop': 0.55,
    'tv': 0.55,
    'remote': 0.5,
    'keyboard': 0.6,
    'mouse': 0.6,
};

export const VIOLATION_META = {
    no_face: { label: 'Face not visible', severity: 'high' },
    multiple_face: { label: 'Multiple faces', severity: 'critical' },
    head_turn: { label: 'Looking away', severity: 'medium' },
    gaze_away: { label: 'Gaze off-screen', severity: 'medium' },
    speech_detected: { label: 'Speech detected', severity: 'high' },
    object_phone: { label: 'Phone detected', severity: 'critical' },
    object_book: { label: 'Book detected', severity: 'high' },
    object_laptop: { label: 'Second device', severity: 'critical' },
    object_screen: { label: 'Extra screen', severity: 'critical' },
    object_device: { label: 'Device detected', severity: 'medium' },
    tab_switch: { label: 'Tab switch', severity: 'high' },
    virtual_camera: { label: 'Virtual camera', severity: 'critical' },
    multi_screen: { label: 'Multiple displays', severity: 'critical' },
    biometric_fail: { label: 'Identity mismatch', severity: 'critical' },
    screenshot_attempt: { label: 'Screenshot attempt', severity: 'medium' },
};

export const getViolationMeta = (type) =>
    VIOLATION_META[type] || { label: type, severity: 'medium' };

/* ══════════════ MODEL LOADING ══════════════ */
let _faceModelPromise = null;
let _objectModelPromise = null;

export const loadFaceModel = async () => {
    if (faceModel) return faceModel;
    if (!_faceModelPromise) {
        _faceModelPromise = (async () => {
            await tf.ready();
            try { await tf.setBackend('webgl'); } catch { await tf.setBackend('cpu'); }
            faceModel = await blazeface.load();
            return faceModel;
        })().catch((err) => { _faceModelPromise = null; throw err; });
    }
    return _faceModelPromise;
};

export const loadObjectModel = async () => {
    if (objectModel) return objectModel;
    if (!_objectModelPromise) {
        _objectModelPromise = cocoSsd
            .load({ base: 'lite_mobilenet_v2' })
            .then((model) => { objectModel = model; return model; })
            .catch((err) => { _objectModelPromise = null; throw err; });
    }
    return _objectModelPromise;
};

export const modelsReady = () => ({ face: !!faceModel, object: !!objectModel });

/* ══════════════ FACE + HEAD POSE / GAZE ══════════════ */
export const detectFaces = async (videoEl) => {
    if (!faceModel || !videoEl || videoEl.readyState < 2) return [];
    try {
        return await faceModel.estimateFaces(videoEl, false);
    } catch (e) {
        console.error('Face detect error:', e);
        return [];
    }
};

/** Rich analysis: count, yaw/roll, gaze offset, distance. */
export const analyzeFace = async (videoEl) => {
    const faces = await detectFaces(videoEl);
    const result = {
        count: faces.length, primary: null, yaw: 0, roll: 0, gazeOffset: 0,
        lookingAway: false, tooFar: false, tooClose: false, faces,
    };
    if (!faces.length) return result;

    const area = (f) => (f.bottomRight[0] - f.topLeft[0]) * (f.bottomRight[1] - f.topLeft[1]);
    const primary = faces.reduce((a, b) => (area(b) > area(a) ? b : a));
    result.primary = primary;

    const vw = videoEl.videoWidth || 320;
    const vh = videoEl.videoHeight || 240;
    const boxW = Math.abs(primary.bottomRight[0] - primary.topLeft[0]);

    result.tooFar = boxW / vw < 0.12;
    result.tooClose = boxW / vw > 0.75;

    const lm = primary.landmarks;
    if (lm && lm.length >= 6) {
        const [rightEye, leftEye, nose] = lm;
        const eyeMidX = (rightEye[0] + leftEye[0]) / 2;
        const eyeMidY = (rightEye[1] + leftEye[1]) / 2;
        result.yaw = boxW ? (nose[0] - eyeMidX) / boxW : 0;
        const dx = leftEye[0] - rightEye[0];
        const dy = leftEye[1] - rightEye[1];
        result.roll = dx ? Math.atan2(dy, dx) * (180 / Math.PI) : 0;
        result.gazeOffset = Math.abs(eyeMidX / vw - 0.5) * 2;
        result.eyeLevel = eyeMidY / vh;
    }

    result.lookingAway =
        Math.abs(result.yaw) > 0.22 || Math.abs(result.roll) > 28 || result.gazeOffset > 0.55;

    return result;
};

/* ══════════════ OBJECT DETECTION (temporal voting) ══════════════ */
const _objHistory = new Map();

/** Raw multi-object detection with bounding boxes (for HUD overlays). */
export const detectObjects = async (videoEl) => {
    if (!objectModel || !videoEl || videoEl.readyState < 2) return [];
    try {
        const preds = await objectModel.detect(videoEl, 12, 0.35);
        return preds
            .map((p) => {
                const label = p.class.toLowerCase();
                const type = SUSPICIOUS_OBJECTS[label];
                if (!type) return null;
                if (p.score < (OBJECT_MIN_CONF[label] ?? 0.5)) return null;
                return { type, label: p.class, confidence: Math.round(p.score * 100), bbox: p.bbox };
            })
            .filter(Boolean)
            .sort((a, b) => b.confidence - a.confidence);
    } catch (e) {
        console.error('Object detect error:', e);
        return [];
    }
};

/** Confirmed detection: object must persist across `minHits` passes. */
export const detectSuspiciousObjects = async (videoEl, minHits = 2) => {
    const found = await detectObjects(videoEl);
    const seen = new Set(found.map((f) => f.type));
    for (const key of _objHistory.keys()) if (!seen.has(key)) _objHistory.set(key, 0);

    for (const obj of found) {
        const hits = (_objHistory.get(obj.type) || 0) + 1;
        _objHistory.set(obj.type, hits);
        if (hits >= minHits) {
            _objHistory.set(obj.type, 0);
            return obj;
        }
    }
    return null;
};

export const resetObjectHistory = () => _objHistory.clear();

/* ══════════════ CAPTURE ══════════════ */
export const captureScreenshot = (videoEl, quality = 0.7) => {
    try {
        const canvas = document.createElement('canvas');
        canvas.width = videoEl.videoWidth || 320;
        canvas.height = videoEl.videoHeight || 240;
        canvas.getContext('2d').drawImage(videoEl, 0, 0);
        return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/jpeg', quality));
    } catch (e) {
        console.error('Screenshot error:', e);
        return null;
    }
};

export const captureFrameBase64 = (videoEl, width = 240, height = 180, quality = 0.25) => {
    try {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d').drawImage(videoEl, 0, 0, width, height);
        return canvas.toDataURL('image/jpeg', quality);
    } catch (e) {
        return null;
    }
};

/* ══════════════ TRUST SCORE ══════════════ */
const DEDUCTIONS = {
    tab_switch: 10, no_face: 8, multiple_face: 15, head_turn: 4, gaze_away: 4,
    object_phone: 20, object_book: 15, object_laptop: 20, object_screen: 18,
    object_device: 12, speech_detected: 12, virtual_camera: 30, multi_screen: 20,
    biometric_fail: 18, screenshot_attempt: 8,
};

export const calcTrustScore = (violations = []) => {
    const total = violations.reduce((sum, v) => sum + (DEDUCTIONS[v.type] || 10), 0);
    return Math.max(0, 100 - total);
};

export const getTrustColor = (score) => {
    if (score >= 80) return '#10b981';
    if (score >= 60) return '#f59e0b';
    if (score >= 40) return '#f43f5e';
    return '#9f1239';
};

export const getTrustLabel = (score) => {
    if (score >= 80) return 'Safe';
    if (score >= 60) return 'Caution';
    if (score >= 40) return 'At Risk';
    return 'Critical';
};

/* ══════════════ ANTI-CHEAT GUARDS ══════════════ */
let _acListeners = [];

export const enableAntiCheat = (onScreenshot) => {
    const blockKeys = (e) => {
        if (e.ctrlKey && ['c', 'v', 'x', 'a', 'u', 's', 'p'].includes(e.key.toLowerCase())) {
            e.preventDefault();
            e.stopPropagation();
            return false;
        }
        if (e.key === 'PrintScreen') {
            e.preventDefault();
            onScreenshot && onScreenshot('screenshot_attempt');
        }
        if (e.key === 'F12') e.preventDefault();
        if (e.ctrlKey && e.shiftKey && ['i', 'j', 'c'].includes(e.key.toLowerCase())) e.preventDefault();
    };
    const blockMenu = (e) => e.preventDefault();
    const blockCopy = (e) => e.preventDefault();

    document.addEventListener('keydown', blockKeys, true);
    document.addEventListener('contextmenu', blockMenu, true);
    document.addEventListener('copy', blockCopy, true);
    document.addEventListener('cut', blockCopy, true);
    document.addEventListener('paste', blockCopy, true);

    document.body.style.userSelect = 'none';
    document.body.style.webkitUserSelect = 'none';

    _acListeners = [
        ['keydown', blockKeys, true],
        ['contextmenu', blockMenu, true],
        ['copy', blockCopy, true],
        ['cut', blockCopy, true],
        ['paste', blockCopy, true],
    ];
};

export const disableAntiCheat = () => {
    _acListeners.forEach(([ev, fn, cap]) => document.removeEventListener(ev, fn, cap));
    _acListeners = [];
    document.body.style.userSelect = '';
    document.body.style.webkitUserSelect = '';
};

/* ══════════════ MULTI-SCREEN ══════════════ */
export const detectMultiScreen = () => {
    if (typeof window.screen.isExtended !== 'undefined') return window.screen.isExtended;
    return window.screenX > window.screen.width || window.screenY > window.screen.height;
};

export const startMultiScreenMonitor = (onDetected) => {
    const check = () => { if (detectMultiScreen()) onDetected('multi_screen'); };
    const interval = setInterval(check, 15000);
    check();
    return () => clearInterval(interval);
};

/* ══════════════ VIRTUAL CAMERA ══════════════ */
const VIRTUAL_KEYWORDS = [
    'obs', 'manycam', 'xsplit', 'virtual', 'vcam', 'snap camera',
    'mmhmm', 'droidcam', 'iriun', 'ivcam', 'epoccam', 'camo', 'splitcam',
];

export const detectVirtualCamera = (track) => {
    if (!track) return false;
    const label = (track.label || '').toLowerCase();
    return VIRTUAL_KEYWORDS.some((k) => label.includes(k));
};

/* ══════════════ SPEECH DETECTION (adaptive) ══════════════
   v2 thresholded raw energy at a fixed value: noisy rooms fired constantly,
   quiet rooms never fired. v3 calibrates the room noise floor, then requires
   sustained voice-band energy above (floor + margin) with a speech-like
   zero-crossing rate, so fans/keyboard/hum no longer trigger violations.

   startSpeechDetection(stream, onSpeech, options?)
     onSpeech(type, meta)       meta = { level, db, durationMs, confidence }
     options.onLevel(level, db) live meter callback for the HUD
   ═══════════════════════════════════════════════════════ */
let _audioCtx = null;
let _audioRaf = null;
let _speechState = null;

export const startSpeechDetection = async (stream, onSpeech, options = {}) => {
    const {
        onLevel = null,
        calibrationMs = 2000,
        marginDb = 12,
        sustainMs = 700,
        cooldownMs = 6000,
    } = options;

    try {
        if (!stream || !stream.getAudioTracks || stream.getAudioTracks().length === 0) return null;

        stopSpeechDetection();

        _audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (_audioCtx.state === 'suspended') await _audioCtx.resume();

        const analyser = _audioCtx.createAnalyser();
        analyser.fftSize = 2048;
        analyser.smoothingTimeConstant = 0.75;
        _audioCtx.createMediaStreamSource(stream).connect(analyser);

        const freq = new Uint8Array(analyser.frequencyBinCount);
        const time = new Float32Array(analyser.fftSize);

        const state = {
            startedAt: performance.now(), noiseSamples: [], floorDb: -70,
            calibrated: false, voiceSince: 0, lastFire: 0, level: 0, speaking: false,
        };
        _speechState = state;

        const nyquist = _audioCtx.sampleRate / 2;
        const binOf = (hz) => Math.min(freq.length - 1, Math.max(0, Math.floor((hz / nyquist) * freq.length)));
        const voiceLo = binOf(300);
        const voiceHi = binOf(3400);

        const tick = () => {
            if (!_audioCtx || _speechState !== state) return;
            _audioRaf = requestAnimationFrame(tick);

            analyser.getByteFrequencyData(freq);
            analyser.getFloatTimeDomainData(time);

            let sum = 0;
            for (let i = voiceLo; i <= voiceHi; i++) sum += freq[i];
            const avg = sum / Math.max(1, voiceHi - voiceLo + 1);
            const db = 20 * Math.log10(Math.max(avg, 1) / 255);

            let rms = 0;
            for (let i = 0; i < time.length; i++) rms += time[i] * time[i];
            rms = Math.sqrt(rms / time.length);
            state.level = Math.min(1, rms * 6);
            onLevel && onLevel(state.level, db);

            let zc = 0;
            for (let i = 1; i < time.length; i++) {
                if ((time[i - 1] < 0 && time[i] >= 0) || (time[i - 1] >= 0 && time[i] < 0)) zc++;
            }
            const zcr = zc / time.length;

            const now = performance.now();

            if (!state.calibrated) {
                state.noiseSamples.push(db);
                if (now - state.startedAt >= calibrationMs) {
                    const sorted = [...state.noiseSamples].sort((a, b) => a - b);
                    state.floorDb = sorted[Math.floor(sorted.length * 0.6)] ?? -60;
                    state.calibrated = true;
                }
                return;
            }

            const isVoice = db > state.floorDb + marginDb && zcr > 0.01 && zcr < 0.28;

            if (isVoice) {
                if (!state.voiceSince) state.voiceSince = now;
                const duration = now - state.voiceSince;
                state.speaking = true;

                if (duration >= sustainMs && now - state.lastFire > cooldownMs) {
                    state.lastFire = now;
                    state.voiceSince = 0;
                    const confidence = Math.min(
                        99,
                        Math.round(50 + (db - state.floorDb - marginDb) * 3 + duration / 40),
                    );
                    onSpeech && onSpeech('speech_detected', {
                        level: state.level,
                        db: Math.round(db),
                        durationMs: Math.round(duration),
                        confidence,
                    });
                }
            } else {
                state.speaking = false;
                state.voiceSince = 0;
                state.floorDb = state.floorDb * 0.995 + db * 0.005;
            }
        };

        _audioRaf = requestAnimationFrame(tick);
        return {
            recalibrate: () => {
                state.calibrated = false;
                state.noiseSamples = [];
                state.startedAt = performance.now();
            },
        };
    } catch (e) {
        console.warn('Speech detection failed:', e.message);
        return null;
    }
};

export const getSpeechLevel = () => (_speechState ? _speechState.level : 0);
export const isSpeaking = () => !!(_speechState && _speechState.speaking);

export const stopSpeechDetection = () => {
    if (_audioRaf) cancelAnimationFrame(_audioRaf);
    _audioRaf = null;
    _speechState = null;
    if (_audioCtx) {
        _audioCtx.close().catch(() => {});
        _audioCtx = null;
    }
};
