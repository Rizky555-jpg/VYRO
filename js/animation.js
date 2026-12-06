export class ReactionEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: true }); 
    this.particles = [];
    this.activeReaction = null;
    this.intensity = 1.0;
    this.running = false;
    this.frameId = null;
    this.time = 0;
    this.lightningTimer = 0;
    this.lightningStrike = false;
    
    this.resize = this.resize.bind(this);
    window.addEventListener('resize', this.resize);
    this.resize();
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    
    // Reset scale tiap kali resize biar ga dobel-dobel
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.scale(dpr, dpr);
    
    this.width = rect.width;
    this.height = rect.height;
  }

  setIntensity(val) {
    this.intensity = val / 100;
  }

  start(reactionName, x, y) {
    if (this.activeReaction === reactionName && this.running) return;

    this.activeReaction = reactionName;
    this.particles = [];
    
    const stage = document.getElementById('stage');
    if (stage) {
      if (reactionName === 'Thumbs Down') stage.classList.add('is-dark');
      else stage.classList.remove('is-dark');
    }

    this.spawnEffects(x || this.width / 2, y || this.height / 2);

    if (!this.running) {
      this.running = true;
      this.loop();
    }
  }

  // Fungsi ini WAJIB dipanggil pas gesture hilang
  stopAnimation() {
    this.activeReaction = null;
    this.particles = [];
    
    if (this.frameId) {
      cancelAnimationFrame(this.frameId);
      this.frameId = null;
    }
    
    this.running = false;
    
    // Bersihin canvas total biar kamera terang
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    const stage = document.getElementById('stage');
    if (stage) stage.classList.remove('is-dark');
  }

  // Fungsi total matiin (pas tombol Stop diklik)
  stop() {
    this.stopAnimation();
  }

  spawnEffects(cx, cy) {
    if (!this.activeReaction) return;
    const count = Math.floor(30 * this.intensity);

    if (this.activeReaction === 'Thumbs Up') { 
      // Kembang Api
      const colors = ['#ffd700', '#ff8c00', '#ff4500', '#a3e6c8', '#ffffff'];
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (Math.random() * 12 + 4) * this.intensity;
        this.particles.push({
          x: cx, y: cy, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
          life: 1.0, decay: 0.015, size: Math.random() * 3 + 2,
          color: colors[Math.floor(Math.random() * colors.length)], type: 'firework'
        });
      }
    } 
    else if (this.activeReaction === 'Thumbs Down') { 
      // Hujan (Biru Air)
      const rainCount = Math.floor(15 * this.intensity); 
      for (let i = 0; i < rainCount; i++) {
        this.particles.push({
          x: Math.random() * this.width, 
          y: -20, 
          vx: (Math.random() - 0.5) * 2,
          vy: Math.random() * 15 + 15, 
          life: 1.0, 
          decay: 0.03, 
          size: Math.random() * 15 + 5, 
          color: 'rgba(180, 220, 255, 0.4)', 
          type: 'rain'
        });
      }
    }
    else if (this.activeReaction === 'Heart') { 
      // Hati Terbang
      const countHeart = Math.floor(10 * this.intensity);
      for (let i = 0; i < countHeart; i++) {
        this.particles.push({
          x: cx + (Math.random() - 0.5) * 200, y: cy + (Math.random() - 0.5) * 200,
          vx: (Math.random() - 0.5) * 2, vy: -Math.random() * 3 - 1,
          life: 1.0, decay: 0.01, size: Math.random() * 20 + 20,
          color: Math.random() > 0.5 ? '#ff4d4d' : '#ff80b3', type: 'heart',
          rot: (Math.random() - 0.5) * 0.5, rotSpeed: (Math.random() - 0.5) * 0.05
        });
      }
    }
  }

  loop() {
    if (!this.running) return;

    // === KUNCI PERBAIKAN ===
    // Reset transform, alpha, dan composite operation tiap frame
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.globalAlpha = 1;
    this.ctx.globalCompositeOperation = 'source-over';
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height); 
    // =======================

    if (!this.activeReaction) {
      this.running = false;
      return;
    }

    // Scale ulang DPR setelah setTransform
    const dpr = window.devicePixelRatio || 1;
    this.ctx.scale(dpr, dpr);

    this.time += 0.05;

    // 1. ILY: Lampu Sorot Club
    if (this.activeReaction === 'I Love You') {
      const rays = 6;
      const centerX = this.width / 2;
      const centerY = this.height + 100;
      
      this.ctx.save();
      this.ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < rays; i++) {
        const angle = (Math.PI / rays) * i;
        const swing = Math.sin(this.time + i) * 0.5;
        const targetX = centerX + Math.cos(angle + swing) * this.width;
        const targetY = centerY + Math.sin(angle + swing) * this.height * 1.5;
        const grad = this.ctx.createLinearGradient(centerX, centerY, targetX, targetY);
        grad.addColorStop(0, 'rgba(163, 230, 200, 0.6)');
        grad.addColorStop(0.5, 'rgba(132, 184, 154, 0.2)');
        grad.addColorStop(1, 'transparent');
        this.ctx.fillStyle = grad;
        this.ctx.beginPath();
        this.ctx.moveTo(centerX, centerY);
        this.ctx.lineTo(targetX - 50, targetY);
        this.ctx.lineTo(targetX + 50, targetY);
        this.ctx.fill();
      }
      this.ctx.restore();
    }

    // 2. Thumbs Down: Petir
    if (this.activeReaction === 'Thumbs Down') {
      this.lightningTimer -= 1;
      if (this.lightningTimer <= 0) {
        this.lightningStrike = true;
        this.lightningTimer = Math.random() * 100 + 50;
        setTimeout(() => { this.lightningStrike = false; }, 150);
      }
      if (this.lightningStrike) {
        this.ctx.save();
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        this.ctx.fillRect(0, 0, this.width, this.height);
        this.ctx.strokeStyle = '#fff';
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        let lx = this.width / 2 + (Math.random() - 0.5) * 100;
        let ly = 0;
        this.ctx.moveTo(lx, ly);
        while (ly < this.height / 2) {
          lx += (Math.random() - 0.5) * 50;
          ly += Math.random() * 30;
          this.ctx.lineTo(lx, ly);
        }
        this.ctx.stroke();
        this.ctx.restore();
      }
    }

    // 3. Render Partikel (Kembang Api, Hujan, Hati)
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx; p.y += p.vy; p.life -= p.decay;
      
      if (p.type === 'heart') p.rot += p.rotSpeed || 0;
      else if (p.type === 'firework') { p.vx *= 0.96; p.vy += 0.1; }

      if (p.life <= 0) { this.particles.splice(i, 1); continue; }

      this.ctx.save(); 
      this.ctx.globalAlpha = Math.max(0, p.life);
      
      if (p.type === 'firework') {
        this.ctx.fillStyle = p.color;
        this.ctx.beginPath(); this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); this.ctx.fill();
      } else if (p.type === 'rain') {
        this.ctx.strokeStyle = p.color; this.ctx.lineWidth = 1.5;
        this.ctx.beginPath(); this.ctx.moveTo(p.x, p.y); this.ctx.lineTo(p.x - p.vx * 2, p.y - p.vy * 2); this.ctx.stroke();
      } else if (p.type === 'heart') {
        this.ctx.translate(p.x, p.y); this.ctx.rotate(p.rot);
        this.ctx.fillStyle = p.color; this.ctx.font = `${p.size}px Arial`;
        this.ctx.textAlign = 'center'; this.ctx.textBaseline = 'middle';
        this.ctx.fillText('❤️', 0, 0);
      }
      this.ctx.restore(); 
    }

    // Spawn partikel berkelanjutan (Hujan & Kembang Api)
    if (this.activeReaction && (this.activeReaction === 'Thumbs Down' || this.activeReaction === 'Thumbs Up')) {
      if (this.particles.length < 100 * this.intensity) {
        this.spawnEffects(this.width / 2, this.height / 2);
      }
    }

    this.frameId = requestAnimationFrame(this.loop.bind(this));
  }

  destroy() {
    window.removeEventListener('resize', this.resize);
    this.stop();
  }
                          }
