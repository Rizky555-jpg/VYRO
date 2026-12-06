export class CameraManager {
  constructor(videoElement) {
    this.video = videoElement;
    this.stream = null;
    this.facingMode = 'user';
  }

  async start() {
    if (this.stream) return true;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('UNSUPPORTED');

    try {
      const constraints = {
        video: { facingMode: this.facingMode, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } },
        audio: false
      };

      this.stream = await navigator.mediaDevices.getUserMedia(constraints);
      this.video.srcObject = this.stream;
      
      await new Promise((resolve) => {
        this.video.onloadedmetadata = () => { this.video.play(); resolve(); };
      });
      return true;
    } catch (err) {
      this.stop();
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') throw new Error('PERMISSION_DENIED');
      if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') throw new Error('NO_CAMERA');
      if (err.name === 'NotReadableError' || err.name === 'TrackStartError') throw new Error('CAMERA_IN_USE');
      throw new Error('UNKNOWN');
    }
  }

  stop() {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
    if (this.video) this.video.srcObject = null;
  }

  async toggleCamera() {
    this.facingMode = this.facingMode === 'user' ? 'environment' : 'user';
    this.stop();
    return await this.start();
  }

  isActive() {
    return this.stream !== null;
  }
}
