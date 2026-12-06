import { FilesetResolver, HandLandmarker } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3";
import { CameraManager } from './camera.js';
import { GestureDetector } from './gesture.js';
import { ReactionEngine } from './animation.js';

// DOM Elements
const video = document.getElementById('video');
const lmCanvas = document.getElementById('landmarksCanvas');
const fxCanvas = document.getElementById('fxCanvas');
const lmCtx = lmCanvas.getContext('2d');

const btnStart = document.getElementById('btnStart');
const btnStartPanel = document.getElementById('btnStartPanel');
const btnStop = document.getElementById('btnStop');
const btnFlip = document.getElementById('btnFlip');
const btnFullscreen = document.getElementById('btnFullscreen');
const placeholder = document.getElementById('placeholder');
const errorPanel = document.getElementById('errorPanel');
const errorTitle = document.getElementById('errorTitle');
const errorDesc = document.getElementById('errorDesc');
const toast = document.getElementById('toast');

const badgeCamera = document.getElementById('badgeCamera');
const badgeTracking = document.getElementById('badgeTracking');
const gestureLabel = document.getElementById('gestureLabel');
const gestureName = document.getElementById('gestureName');

const reactionList = document.getElementById('reactionList');
const rngIntensity = document.getElementById('rngIntensity');
const valIntensity = document.getElementById('valIntensity');
const rngSens = document.getElementById('rngSens');
const valSens = document.getElementById('valSens');

// State
let camera = null;
let gestureDetector = null;
let reactionEngine = null;
let handLandmarker = null;
let isRunning = false;
let lastVideoTime = -1;
let lastDetectedGesture = null;

let enabledReactions = {
  'Thumbs Up': true, 'Thumbs Down': true, 'Heart': true, 'I Love You': true
};

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('is-visible');
  setTimeout(() => toast.classList.remove('is-visible'), 3000);
}

function showError(title, desc) {
  errorTitle.textContent = title;
  errorDesc.textContent = desc;
  errorPanel.hidden = false;
  placeholder.hidden = true;
}

// Inisialisasi UI Reactions
const reactionConfigs = [
  { id: 'Thumbs Up', effect: 'Fireworks' }, 
  { id: 'Thumbs Down', effect: 'Rain & Thunder' },
  { id: 'Heart', effect: 'Floating Hearts' }, 
  { id: 'I Love You', effect: 'Club Lights' }
];

reactionList.innerHTML = '';
reactionConfigs.forEach(cfg => {
  const label = document.createElement('label');
  label.className = 'reaction-toggle';
  label.innerHTML = `
    <div class="reaction-toggle__info">
      <div class="reaction-toggle__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/></svg></div>
      <div class="reaction-toggle__text">
        <span class="reaction-toggle__name">${cfg.id}</span>
        <span class="reaction-toggle__effect">→ ${cfg.effect}</span>
      </div>
    </div>
    <div class="switch">
      <input type="checkbox" checked data-gesture="${cfg.id}">
      <span class="switch__track"></span>
    </div>
  `;
  reactionList.appendChild(label);
});

reactionList.addEventListener('change', (e) => {
  if (e.target.type === 'checkbox') {
    enabledReactions[e.target.dataset.gesture] = e.target.checked;
  }
});

rngIntensity.addEventListener('input', (e) => {
  valIntensity.textContent = e.target.value + '%';
  if (reactionEngine) reactionEngine.setIntensity(parseInt(e.target.value));
});

rngSens.addEventListener('input', (e) => {
  const val = parseInt(e.target.value);
  valSens.textContent = val === 1 ? 'Low' : val === 2 ? 'Balanced' : 'High';
  if (gestureDetector) gestureDetector.historySize = val === 1 ? 8 : val === 2 ? 5 : 3;
});

// Start Camera Flow
async function startSession() {
  try {
    btnStart.disabled = true;
    btnStartPanel.disabled = true;
    errorPanel.hidden = true;

    if (!camera) camera = new CameraManager(video);
    await camera.start();
    
    badgeCamera.classList.add('is-on');
    badgeCamera.innerHTML = '<span class="dot"></span>Camera on';
    btnStop.disabled = false;
    btnFlip.disabled = false;
    placeholder.hidden = true;

    // Pastikan canvas punya ukuran sebelum AI jalan
    if (lmCanvas.width === 0 || lmCanvas.height === 0) {
      lmCanvas.width = video.videoWidth || 640;
      lmCanvas.height = video.videoHeight || 480;
    }
    if (fxCanvas.width === 0 || fxCanvas.height === 0) {
      const rect = fxCanvas.parentElement.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      fxCanvas.width = rect.width * dpr;
      fxCanvas.height = rect.height * dpr;
    }

    if (!gestureDetector) gestureDetector = new GestureDetector();
    if (!reactionEngine) {
      reactionEngine = new ReactionEngine(fxCanvas);
      reactionEngine.setIntensity(parseInt(rngIntensity.value));
    }
    reactionEngine.resize();

    if (!handLandmarker) {
      badgeTracking.innerHTML = '<span class="dot"></span>Loading AI...';
      const vision = await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm");
      handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
          delegate: "GPU"
        },
        runningMode: "VIDEO",
        numHands: 1
      });
    }

    badgeTracking.classList.add('is-on');
    badgeTracking.innerHTML = '<span class="dot"></span>Tracking active';
    isRunning = true;
    
    // Beri jeda sedikit sebelum render animation loop agar video siap
    setTimeout(() => {
      reactionEngine.running = true;
      reactionEngine.draw();
      predictLoop();
    }, 300);

  } catch (err) {
    btnStart.disabled = false;
    btnStartPanel.disabled = false;
    if (err.message === 'PERMISSION_DENIED') {
      showError('Camera Access Denied', 'Please allow camera access in your browser settings and try again.');
    } else if (err.message === 'NO_CAMERA') {
      showError('Camera Not Found', 'We couldn\'t find a camera on your device.');
    } else {
      showError('Initialization Failed', 'Check your internet connection or try a different browser.');
    }
  }
}

function stopSession() {
  isRunning = false;
  lastDetectedGesture = null;
  if (camera) camera.stop();
  if (reactionEngine) reactionEngine.stop();
  if (gestureDetector) gestureDetector.reset();
  
  lmCtx.clearRect(0, 0, lmCanvas.width, lmCanvas.height);
  
  badgeCamera.classList.remove('is-on');
  badgeCamera.innerHTML = '<span class="dot"></span>Camera idle';
  badgeTracking.classList.remove('is-on');
  badgeTracking.innerHTML = '<span class="dot"></span>Tracking idle';
  
  gestureLabel.classList.remove('is-active');
  gestureName.textContent = '—';
  
  btnStart.disabled = false;
  btnStartPanel.disabled = false;
  btnStop.disabled = true;
  btnFlip.disabled = true;
  placeholder.hidden = false;
}

async function predictLoop() {
  if (!isRunning) return;

  if (video.currentTime !== lastVideoTime && video.readyState >= 2) {
    lastVideoTime = video.currentTime;
    
    if (lmCanvas.width !== video.videoWidth && video.videoWidth > 0) {
      lmCanvas.width = video.videoWidth;
      lmCanvas.height = video.videoHeight;
    }

    const results = handLandmarker.detectForVideo(video, performance.now());
    drawLandmarks(results);

    if (results.landmarks && results.landmarks.length > 0) {
      const hand = results.landmarks[0];
      const gesture = gestureDetector.classify(hand);
      
      if (gesture.name !== '—' && enabledReactions[gesture.name]) {
        if (lastDetectedGesture !== gesture.name) {
          lastDetectedGesture = gesture.name;
          gestureLabel.classList.add('is-active');
          gestureName.textContent = gesture.name;
          
          const cx = (1 - hand[9].x) * fxCanvas.width / (window.devicePixelRatio||1);
          const cy = hand[9].y * fxCanvas.height / (window.devicePixelRatio||1);
          
          reactionEngine.start(gesture.name, cx, cy);
        }
      } else {
        if (lastDetectedGesture !== null) {
          lastDetectedGesture = null;
          gestureLabel.classList.remove('is-active');
          gestureName.textContent = '—';
          reactionEngine.activeReaction = null;
          const stage = document.getElementById('stage');
          if (stage) stage.classList.remove('is-dark');
        }
      }
    } else {
      if (lastDetectedGesture !== null) {
        lastDetectedGesture = null;
        gestureLabel.classList.remove('is-active');
        reactionEngine.activeReaction = null;
        const stage = document.getElementById('stage');
        if (stage) stage.classList.remove('is-dark');
      }
    }
  }
  requestAnimationFrame(predictLoop);
}

function drawLandmarks(results) {
  lmCtx.clearRect(0, 0, lmCanvas.width, lmCanvas.height);
  if (!results.landmarks) return;

  for (const landmarks of results.landmarks) {
    lmCtx.fillStyle = '#b0e3cc';
    for (const lm of landmarks) {
      const x = (1 - lm.x) * lmCanvas.width;
      const y = lm.y * lmCanvas.height;
      lmCtx.beginPath();
      lmCtx.arc(x, y, 4, 0, Math.PI * 2);
      lmCtx.fill();
    }
    
    lmCtx.strokeStyle = 'rgba(136, 184, 158, 0.5)';
    lmCtx.lineWidth = 2;
    const connections = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
    
    for (const [i, j] of connections) {
      lmCtx.beginPath();
      lmCtx.moveTo((1 - landmarks[i].x) * lmCanvas.width, landmarks[i].y * lmCanvas.height);
      lmCtx.lineTo((1 - landmarks[j].x) * lmCanvas.width, landmarks[j].y * lmCanvas.height);
      lmCtx.stroke();
    }
  }
}

// Event Listeners
btnStart.addEventListener('click', startSession);
btnStartPanel.addEventListener('click', startSession);
btnStop.addEventListener('click', stopSession);

btnFlip.addEventListener('click', async () => {
  if (!camera || !camera.isActive()) return;
  try {
    await camera.toggleCamera();
    showToast('Camera switched');
  } catch (err) {
    showToast('Failed to switch camera');
  }
});

btnFullscreen.addEventListener('click', () => {
  if (!document.fullscreenElement) {
    document.getElementById('stage').requestFullscreen().catch(() => showToast('Fullscreen not supported'));
  } else {
    document.exitFullscreen();
  }
});

document.getElementById('btnRetry').addEventListener('click', () => {
  errorPanel.hidden = true;
  startSession();
});
