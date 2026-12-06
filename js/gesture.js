const GESTURE_NAMES = {
  OPEN_PALM: 'Open Palm',
  THUMBS_UP: 'Thumbs Up',
  THUMBS_DOWN: 'Thumbs Down',
  VICTORY: 'Victory',
  FIST: 'Closed Fist',
  HEART: 'Heart',
  POINTING: 'Pointing',
  OK: 'OK Sign',
  UNKNOWN: '—'
};

export class GestureDetector {
  constructor() {
    this.sensitivity = 2;
    this.history = [];
    this.historySize = 6;
    this.currentGesture = GESTURE_NAMES.UNKNOWN;
    this.confidence = 0;
  }

  dist(p1, p2) {
    return Math.hypot(p1.x - p2.x, p1.y - p2.y);
  }

  classify(lm) {
    if (!lm || lm.length < 21) return { name: GESTURE_NAMES.UNKNOWN, confidence: 0 };

    const isUp = (tip, pip) => tip.y < pip.y;
    const indexUp = isUp(lm[8], lm[6]);
    const middleUp = isUp(lm[12], lm[10]);
    const ringUp = isUp(lm[16], lm[14]);
    const pinkyUp = isUp(lm[20], lm[18]);

    const thumbIndexDist = this.dist(lm[4], lm[8]);
    const thumbPinkyDist = this.dist(lm[4], lm[20]);
    const indexMiddleDist = this.dist(lm[8], lm[12]);

    let detected = GESTURE_NAMES.UNKNOWN;

    // Logika Klasifikasi
    if (thumbIndexDist < 0.08 && middleUp && ringUp && pinkyUp) detected = GESTURE_NAMES.OK;
    else if (thumbIndexDist < 0.08 && !middleUp && !ringUp && !pinkyUp) detected = GESTURE_NAMES.HEART;
    else if (indexUp && middleUp && !ringUp && !pinkyUp && indexMiddleDist > 0.05) detected = GESTURE_NAMES.VICTORY;
    else if (indexUp && !middleUp && !ringUp && !pinkyUp) detected = GESTURE_NAMES.POINTING;
    else if (indexUp && middleUp && ringUp && pinkyUp && thumbPinkyDist > 0.15) detected = GESTURE_NAMES.OPEN_PALM;
    else if (!indexUp && !middleUp && !ringUp && !pinkyUp) {
       if (lm[4].y < lm[2].y) detected = GESTURE_NAMES.THUMBS_UP;
       else if (lm[4].y > lm[2].y && lm[4].y > lm[0].y) detected = GESTURE_NAMES.THUMBS_DOWN;
       else detected = GESTURE_NAMES.FIST;
    }

    // Smoothing
    this.history.push(detected);
    if (this.history.length > this.historySize) this.history.shift();

    const counts = {};
    let maxCount = 0, dominant = GESTURE_NAMES.UNKNOWN;
    for (const g of this.history) {
      counts[g] = (counts[g] || 0) + 1;
      if (counts[g] > maxCount) { maxCount = counts[g]; dominant = g; }
    }

    if (maxCount >= Math.ceil(this.historySize * 0.7) && dominant !== GESTURE_NAMES.UNKNOWN) {
      this.currentGesture = dominant;
      this.confidence = maxCount / this.historySize;
    } else if (dominant === GESTURE_NAMES.UNKNOWN) {
       this.currentGesture = GESTURE_NAMES.UNKNOWN;
       this.confidence = 0;
    }

    return { name: this.currentGesture, confidence: this.confidence };
  }

  reset() {
    this.history = [];
    this.currentGesture = GESTURE_NAMES.UNKNOWN;
    this.confidence = 0;
  }
}
