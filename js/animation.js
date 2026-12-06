export class ReactionEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.activeReaction = null;
    this.intensity = 1.0;
    this.running = false;
    this.lastTime = 0;
    
    this.resize = this.resize.bind(this);
    window.addEventListener('resize', this.resize);
    this.resize();
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    this.ctx.scale(dpr, dpr);
    this.width = rect.width;
    this.height = rect.height;
  }

  setIntensity(val) {
    this.intensity = val / 100;
  }

  start(reactionName, x, y) {
    this.activeReaction = reactionName;
    this.running = true;
    this.spawn(x || this.width / 2, y || this.height / 2, reactionName);
  }

  stop() {
    this.running = false;
    this.activeReaction = null;
    this.particles = [];
    this.ctx.clearRect(0, 0, this.width, this.height);
  }

  spawn(cx, cy, type) {
    const count = Math.floor(20 * this.intensity);
    const colors = {
      'Open Palm': ['#84b89a', '#a3e6c8', '#ffffff', '#6a9c7e'],
      'Victory': ['#84b89a', '#a3e6c8', '#ffb3c6'],
      'Closed Fist': ['#a3e6c8', '#ffffff', '#84b89a'],
      'Heart': ['#ff6b6b', '#ff9f9f'],
      'OK Sign': ['#84b89a', '#a3e6c8']
    };
    const palette = colors[type] || ['#84b89a', '#ffffff'];

    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: cx + (Math.random() - 0.5) * 100,
        y: cy + (Math.random() - 0.5) * 100,
        vx: (Math.random() - 0.5) * 8 * this.intensity,
        vy: (Math.random() - 0.5) * 8 * this.intensity - 2,
        life: 1.0,
        decay: 0.01 + Math.random() * 0.02,
        size: Math.random() * 6 + 2,
        color: palette[Math.floor(Math.random() * palette.length)],
        type: type
      });
    }
  }

  draw(time) {
    if (!this.running) return;
    
    this.ctx.clearRect(0, 0, this.width, this.height);
    
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.15; // gravity
      p.life -= p.decay;
      
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      this.ctx.globalAlpha = p.life;
      this.ctx.fillStyle = p.color;
      
      if (p.type === 'Heart') {
        this.ctx.font = `${p.size * 3}px Arial`;
        this.ctx.fillText('❤', p.x, p.y);
      } else {
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }
    
    this.ctx.globalAlpha = 1.0;

    // Emit terus-menerus jika gesture masih aktif
    if (this.activeReaction && this.particles.length < 100 * this.intensity) {
       this.spawn(this.width/2, this.height/2, this.activeReaction);
    }

    requestAnimationFrame(this.draw.bind(this));
  }

  destroy() {
    window.removeEventListener('resize', this.resize);
    this.stop();
  }
}
