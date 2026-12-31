import { drawFighterSprite } from './sprites';
import { ARENA_HEIGHT, ARENA_WIDTH, GROUND_Y, GameEvent, MatchState } from './types';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  kind: 'spark' | 'ring' | 'dust' | 'energy' | 'ripple' | 'droplet';
}

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
}

const MAX_PARTICLES = 150;
const RAIN_COUNT = 70;

export class ArenaRenderer {
  private particles: Particle[] = [];
  private particleCursor = 0;
  private rain: RainDrop[] = [];
  private cameraX = ARENA_WIDTH * 0.5;
  private ambientTime = 0;
  private skyGrad: CanvasGradient | null = null;
  private floorGrad: CanvasGradient | null = null;

  constructor() {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 3,
        color: '#ffffff',
        alpha: 1,
        life: 0,
        maxLife: 0.3,
        gravity: 0,
        kind: 'spark',
      });
    }
    for (let i = 0; i < RAIN_COUNT; i++) {
      this.rain.push({
        x: Math.random() * ARENA_WIDTH,
        y: Math.random() * ARENA_HEIGHT,
        len: 14 + Math.random() * 20,
        speed: 620 + Math.random() * 340,
        alpha: 0.14 + Math.random() * 0.24,
      });
    }
  }

  private spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    color: string,
    maxLife: number,
    gravity: number,
    kind: Particle['kind']
  ): void {
    const p = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.size = size;
    p.color = color;
    p.alpha = 1;
    p.life = 0;
    p.maxLife = maxLife;
    p.gravity = gravity;
    p.kind = kind;
  }

  ingestEvents(events: GameEvent[]): void {
    for (let i = 0; i < events.length; i++) {
      const e = events[i];
      const x = e.x ?? ARENA_WIDTH * 0.5;
      const y = e.y ?? GROUND_Y - 80;

      if (e.type === 'hit' || e.type === 'heavy_hit') {
        const heavy = e.type === 'heavy_hit';
        const sparkCount = heavy ? 18 : 9;
        const dropCount = heavy ? 10 : 4;
        const color = e.color ?? '#fde68a';
        this.spawnParticle(x, y, 0, 0, heavy ? 46 : 24, color, heavy ? 0.2 : 0.14, 0, 'ring');
        // Directional metallic spark streaks
        for (let k = 0; k < sparkCount; k++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = (heavy ? 320 : 180) + Math.random() * (heavy ? 520 : 300);
          this.spawnParticle(
            x,
            y,
            Math.cos(ang) * spd,
            Math.sin(ang) * spd - 30,
            heavy ? 2.2 : 1.6,
            k % 2 === 0 ? '#fffbeb' : color,
            0.16 + Math.random() * 0.18,
            420,
            'spark'
          );
        }
        // Fine sweat / mist impact droplets
        for (let d = 0; d < dropCount; d++) {
          const ang = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
          const spd = (heavy ? 180 : 110) + Math.random() * (heavy ? 280 : 150);
          this.spawnParticle(
            x,
            y,
            Math.cos(ang) * spd * (Math.random() < 0.5 ? 1 : -1),
            Math.sin(ang) * spd - 40,
            heavy ? 3.2 : 2.2,
            'rgba(226, 232, 240, 0.85)',
            0.28 + Math.random() * 0.22,
            780,
            'droplet'
          );
        }
      } else if (e.type === 'block') {
        this.spawnParticle(x, y, 0, 0, 28, '#cbd5e1', 0.15, 0, 'ring');
        for (let k = 0; k < 10; k++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 220 + Math.random() * 320;
          this.spawnParticle(x, y, Math.cos(ang) * spd, Math.sin(ang) * spd, 1.8, '#e2e8f0', 0.14 + Math.random() * 0.09, 320, 'spark');
        }
      } else if (e.type === 'special' || e.type === 'shockwave') {
        const color = e.color ?? '#67e8f9';
        this.spawnParticle(x, y, 0, 0, 86, color, 0.3, 0, 'ring');
        for (let k = 0; k < 22; k++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 200 + Math.random() * 480;
          this.spawnParticle(
            x,
            y,
            Math.cos(ang) * spd,
            e.type === 'shockwave' ? -Math.abs(Math.sin(ang) * spd) - 90 : Math.sin(ang) * spd,
            3.2 + Math.random() * 2.4,
            k % 2 === 0 ? '#ffffff' : color,
            0.24 + Math.random() * 0.2,
            e.type === 'shockwave' ? 680 : 60,
            'energy'
          );
        }
      } else if (e.type === 'jump' || e.type === 'land') {
        for (let k = 0; k < 7; k++) {
          this.spawnParticle(
            x + (Math.random() * 42 - 21),
            GROUND_Y - 2,
            (Math.random() - 0.5) * 160,
            -28 - Math.random() * 58,
            6 + Math.random() * 6,
            'rgba(148, 163, 184, 0.55)',
            0.26 + Math.random() * 0.16,
            120,
            'dust'
          );
        }
      } else if (e.type === 'ko') {
        this.spawnParticle(x, y, 0, 0, 120, '#fef08a', 0.45, 0, 'ring');
        for (let k = 0; k < 26; k++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 260 + Math.random() * 580;
          this.spawnParticle(x, y, Math.cos(ang) * spd, Math.sin(ang) * spd - 90, 2.5, k % 2 === 0 ? '#fef3c7' : '#f87171', 0.34 + Math.random() * 0.28, 480, 'spark');
        }
        for (let d = 0; d < 14; d++) {
          const ang = -Math.PI * 0.8 + Math.random() * Math.PI * 0.6;
          const spd = 160 + Math.random() * 340;
          this.spawnParticle(x, y, Math.cos(ang) * spd * (Math.random() < 0.5 ? 1 : -1), Math.sin(ang) * spd - 60, 3.6, 'rgba(226, 232, 240, 0.9)', 0.42 + Math.random() * 0.3, 820, 'droplet');
        }
      }
    }
  }

  update(dt: number, state: MatchState | null): void {
    this.ambientTime += dt;

    // Smooth camera tracking slightly toward midpoint between fighters
    if (state) {
      const targetCamX = (state.fighters[0].x + state.fighters[1].x) * 0.5;
      const clamped = Math.max(ARENA_WIDTH * 0.42, Math.min(ARENA_WIDTH * 0.58, targetCamX));
      this.cameraX += (clamped - this.cameraX) * Math.min(1, dt * 6);
    } else {
      this.cameraX = ARENA_WIDTH * 0.5 + Math.sin(this.ambientTime * 0.35) * 46;
    }

    // Update rain particles
    for (let i = 0; i < this.rain.length; i++) {
      const r = this.rain[i];
      r.x -= r.speed * 0.22 * dt;
      r.y += r.speed * dt;
      if (r.y >= GROUND_Y + 6 + (i % 5) * 18) {
        if (Math.random() < 0.26) {
          this.spawnParticle(r.x, Math.min(ARENA_HEIGHT - 12, r.y), 0, 0, 10 + Math.random() * 10, '#67e8f9', 0.26, 0, 'ripple');
        }
        r.x = Math.random() * (ARENA_WIDTH + 220);
        r.y = -30 - Math.random() * 120;
      }
      if (r.x < -40) r.x += ARENA_WIDTH + 180;
    }

    // Update active particle pool
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha = 1 - p.life / p.maxLife;
    }
  }

  private drawBackdrop(ctx: CanvasRenderingContext2D, camOffset: number): void {
    const t = this.ambientTime;

    // 1. Twilight indigo night sky (cached)
    if (!this.skyGrad) {
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, '#070b17');
      sky.addColorStop(0.45, '#101831');
      sky.addColorStop(0.82, '#1d2140');
      sky.addColorStop(1, '#2a1d35');
      this.skyGrad = sky;
    }
    ctx.fillStyle = this.skyGrad;
    ctx.fillRect(0, 0, ARENA_WIDTH, GROUND_Y);

    // 2. Moon halo & soft crescent disc (far parallax 0.12)
    const moonX = 960 - camOffset * 0.12;
    const moonY = 148;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.06)';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 150, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(186, 230, 253, 0.11)';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 88, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0d152c';
    ctx.beginPath();
    ctx.arc(moonX - 16, moonY - 10, 36, 0, Math.PI * 2);
    ctx.fill();

    // 3. Far cyber-city skyline silhouette (parallax 0.22)
    const farShift = -camOffset * 0.22;
    const towers = [
      { x: -40, w: 92, h: 240, neon: '#06b6d4' },
      { x: 64, w: 72, h: 310, neon: '#ef4444' },
      { x: 148, w: 112, h: 220, neon: '#f59e0b' },
      { x: 278, w: 80, h: 365, neon: '#06b6d4' },
      { x: 376, w: 132, h: 255, neon: '#ef4444' },
      { x: 750, w: 108, h: 295, neon: '#06b6d4' },
      { x: 874, w: 88, h: 340, neon: '#f59e0b' },
      { x: 980, w: 120, h: 235, neon: '#ef4444' },
      { x: 1118, w: 98, h: 325, neon: '#06b6d4' },
      { x: 1228, w: 105, h: 260, neon: '#ef4444' },
    ];
    for (const tw of towers) {
      const tx = tw.x + farShift;
      const ty = GROUND_Y - tw.h;
      ctx.fillStyle = '#0d1324';
      ctx.fillRect(tx, ty, tw.w, tw.h);
      ctx.fillStyle = tw.neon;
      ctx.globalAlpha = 0.45;
      ctx.fillRect(tx, ty, 3, tw.h * 0.45);
      ctx.fillRect(tx + tw.w - 3, ty, 3, tw.h * 0.35);
      ctx.globalAlpha = 0.24;
      for (let wy = ty + 20; wy < GROUND_Y - 120; wy += 24) {
        for (let wx = tx + 14; wx < tx + tw.w - 16; wx += 18) {
          if ((wx + wy) % 3 !== 0) {
            ctx.fillRect(wx, wy, 7, 8);
          }
        }
      }
      ctx.globalAlpha = 1;
    }

    // 4. Distant grand multi-tier pagoda (center focal landmark, parallax 0.34)
    const pagodaX = ARENA_WIDTH * 0.5 - camOffset * 0.34;
    ctx.fillStyle = '#0b0f1e';
    for (let tier = 0; tier < 4; tier++) {
      const w = 230 - tier * 36;
      const h = 58;
      const y = GROUND_Y - 140 - tier * 64;
      ctx.fillRect(pagodaX - w * 0.38, y - h, w * 0.76, h);
      // Warm glowing tier windows
      ctx.fillStyle = 'rgba(245, 158, 11, 0.32)';
      ctx.fillRect(pagodaX - w * 0.24, y - h + 18, w * 0.48, 16);
      ctx.fillStyle = '#0b0f1e';
      // Swept curved roof eaves
      ctx.beginPath();
      ctx.moveTo(pagodaX - w * 0.62, y - h + 6);
      ctx.lineTo(pagodaX - w * 0.38, y - h - 18);
      ctx.lineTo(pagodaX + w * 0.38, y - h - 18);
      ctx.lineTo(pagodaX + w * 0.62, y - h + 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(pagodaX - w * 0.56, y - h + 3, w * 1.12, 3);
      ctx.fillStyle = '#0b0f1e';
    }
    // Spire
    ctx.fillRect(pagodaX - 4, GROUND_Y - 472, 8, 92);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(pagodaX - 2, GROUND_Y - 472, 4, 24);

    // 5. Cyber-dojo pavilion background wall & shoji screens (parallax 0.65)
    const midShift = -camOffset * 0.65;
    const dojoTop = 278;
    ctx.fillStyle = '#121526';
    ctx.fillRect(-120 + midShift, dojoTop, ARENA_WIDTH + 240, GROUND_Y - dojoTop);

    // Glowing shoji screen panels across rear wall
    const panelCount = 7;
    const panelW = 148;
    const panelGap = 36;
    const startX = -80 + midShift;
    for (let i = 0; i < panelCount; i++) {
      const px = startX + i * (panelW + panelGap);
      const py = dojoTop + 72;
      const ph = GROUND_Y - py - 24;

      ctx.fillStyle = 'rgba(251, 146, 60, 0.12)';
      ctx.fillRect(px, py, panelW, ph * 0.55);
      ctx.fillStyle = 'rgba(244, 63, 94, 0.08)';
      ctx.fillRect(px, py + ph * 0.55, panelW, ph * 0.45);

      // Wooden shoji lattice
      ctx.strokeStyle = '#1e2438';
      ctx.lineWidth = 4;
      ctx.strokeRect(px, py, panelW, ph);
      ctx.lineWidth = 2;
      for (let lx = px + panelW / 3; lx < px + panelW - 8; lx += panelW / 3) {
        ctx.beginPath();
        ctx.moveTo(lx, py);
        ctx.lineTo(lx, py + ph);
        ctx.stroke();
      }
      for (let ly = py + 48; ly < py + ph - 16; ly += 48) {
        ctx.beginPath();
        ctx.moveTo(px, ly);
        ctx.lineTo(px + panelW, ly);
        ctx.stroke();
      }
    }

    // Sweeping upper wooden dojo beam with cyan neon edge trim
    ctx.fillStyle = '#0c0f1b';
    ctx.fillRect(-140 + midShift, dojoTop - 16, ARENA_WIDTH + 280, 34);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(-140 + midShift, dojoTop + 14, ARENA_WIDTH + 280, 6);
    ctx.fillStyle = 'rgba(6, 182, 212, 0.55)';
    ctx.fillRect(-140 + midShift, dojoTop - 16, ARENA_WIDTH + 280, 2);

    // Vermilion structural pillars
    const pillarPositions = [110, 440, 840, 1170];
    for (const pxBase of pillarPositions) {
      const px = pxBase + midShift;
      ctx.fillStyle = '#2a0f18';
      ctx.fillRect(px - 18, dojoTop + 16, 36, GROUND_Y - dojoTop - 16);
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(px - 14, dojoTop + 16, 10, GROUND_Y - dojoTop - 16);
      // Dark metal base collar
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(px - 22, GROUND_Y - 38, 44, 38);
    }

    // 6. Hanging glowing cyber-lanterns swaying in the rain wind
    const lanternXs = [165, 365, 640, 915, 1115];
    lanternXs.forEach((baseX, idx) => {
      const lx = baseX + midShift * 1.15;
      const sway = Math.sin(t * 2.1 + idx * 1.4) * 5;
      const ly = dojoTop + 56 + (idx % 2 === 0 ? 10 : 28);
      const isCyan = idx === 2;
      const coreColor = isCyan ? '#67e8f9' : '#fbbf24';

      // Cord
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(lx, dojoTop + 18);
      ctx.lineTo(lx + sway, ly - 16);
      ctx.stroke();

      // Soft ambient glow halo (layered circles for zero per-frame gradient cost)
      ctx.fillStyle = isCyan ? 'rgba(6, 182, 212, 0.10)' : 'rgba(239, 68, 68, 0.11)';
      ctx.beginPath();
      ctx.arc(lx + sway, ly, 76, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isCyan ? 'rgba(103, 232, 249, 0.14)' : 'rgba(251, 191, 36, 0.14)';
      ctx.beginPath();
      ctx.arc(lx + sway, ly, 42, 0, Math.PI * 2);
      ctx.fill();

      // Lantern body
      ctx.fillStyle = '#070a12';
      ctx.beginPath();
      ctx.ellipse(lx + sway, ly, 18, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isCyan ? '#0891b2' : '#dc2626';
      ctx.beginPath();
      ctx.ellipse(lx + sway, ly, 15, 21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = coreColor;
      ctx.beginPath();
      ctx.ellipse(lx + sway, ly, 8, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      // Caps
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(lx + sway - 10, ly - 24, 20, 5);
      ctx.fillRect(lx + sway - 10, ly + 19, 20, 5);
    });

    // 7. Wet reflective dojo floor (cached)
    if (!this.floorGrad) {
      const floorGrad = ctx.createLinearGradient(0, GROUND_Y, 0, ARENA_HEIGHT);
      floorGrad.addColorStop(0, '#182035');
      floorGrad.addColorStop(0.12, '#0d1323');
      floorGrad.addColorStop(1, '#060912');
      this.floorGrad = floorGrad;
    }
    ctx.fillStyle = this.floorGrad;
    ctx.fillRect(0, GROUND_Y, ARENA_WIDTH, ARENA_HEIGHT - GROUND_Y);

    // Subtle horizontal deck edge highlight
    ctx.fillStyle = 'rgba(103, 232, 249, 0.36)';
    ctx.fillRect(0, GROUND_Y, ARENA_WIDTH, 2);

    // Perspective wooden floor seams
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 2;
    const vanishX = ARENA_WIDTH * 0.5 - camOffset * 0.3;
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(vanishX + i * 95, GROUND_Y);
      ctx.lineTo(vanishX + i * 240, ARENA_HEIGHT);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.09)';
    [GROUND_Y + 28, GROUND_Y + 66].forEach((ry) => {
      ctx.beginPath();
      ctx.moveTo(0, ry);
      ctx.lineTo(ARENA_WIDTH, ry);
      ctx.stroke();
    });

    // Reflected lantern shimmer streaks on wet floor (multi-band 16-bit reflection)
    lanternXs.forEach((baseX, idx) => {
      const lx = baseX + midShift * 1.15;
      const isCyan = idx === 2;
      ctx.fillStyle = isCyan ? 'rgba(6, 182, 212, 0.18)' : 'rgba(239, 68, 68, 0.16)';
      ctx.fillRect(lx - 26, GROUND_Y + 4, 52, 22);
      ctx.fillStyle = isCyan ? 'rgba(6, 182, 212, 0.10)' : 'rgba(239, 68, 68, 0.09)';
      ctx.fillRect(lx - 20, GROUND_Y + 30, 40, 26);
      ctx.fillStyle = isCyan ? 'rgba(6, 182, 212, 0.05)' : 'rgba(239, 68, 68, 0.04)';
      ctx.fillRect(lx - 14, GROUND_Y + 60, 28, 22);
    });
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D, state: MatchState): void {
    for (const p of state.projectiles) {
      const dir = Math.sign(p.vx) || 1;
      ctx.save();
      ctx.translate(p.x, p.y);

      // Sharp directional energy wave crescent + turbulent wake
      ctx.fillStyle = `${p.color}38`;
      ctx.beginPath();
      ctx.ellipse(-dir * 12, 0, p.radius * 1.9, p.radius * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();

      // Trailing plasma filaments
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(dir * 6, -p.radius * 0.65);
      ctx.lineTo(-dir * (p.radius * 2.5 + Math.sin(this.ambientTime * 36) * 10), -6);
      ctx.moveTo(dir * 6, p.radius * 0.65);
      ctx.lineTo(-dir * (p.radius * 2.2 + Math.cos(this.ambientTime * 34) * 8), 8);
      ctx.stroke();

      // Leading crackling crescent edge
      ctx.strokeStyle = p.colorLight;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-dir * 4, 0, p.radius * 0.92, dir === 1 ? -1.1 : Math.PI - 1.1, dir === 1 ? 1.1 : Math.PI + 1.1);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(-dir * 2, 0, p.radius * 0.95, dir === 1 ? -0.82 : Math.PI - 0.82, dir === 1 ? 0.82 : Math.PI + 0.82);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      if (p.kind === 'ring') {
        const progress = p.life / p.maxLife;
        const r = p.size * (0.28 + progress * 1.1);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1, 3.5 * (1 - progress));
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'ripple') {
        const progress = p.life / p.maxLife;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.size * (0.3 + progress * 1.4), p.size * 0.25 * (0.3 + progress * 1.4), 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'spark' || p.kind === 'energy') {
        // Gritty elongated metallic spark streak aligned to velocity vector
        const tailScale = p.kind === 'energy' ? 0.048 : 0.036;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * tailScale, p.y - p.vy * tailScale);
        ctx.stroke();
      } else if (p.kind === 'droplet') {
        // Faint translucent sweat/impact droplet
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.size * 0.85, p.size * 1.25, Math.atan2(p.vy, p.vx) + Math.PI * 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Soft dojo mist/dust puff
        const progress = p.life / p.maxLife;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.7 + progress * 0.9), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawRain(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.24)';
    ctx.beginPath();
    for (let i = 0; i < this.rain.length; i++) {
      const r = this.rain[i];
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - r.len * 0.22, r.y + r.len);
    }
    ctx.stroke();
    ctx.restore();
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D, state: MatchState): void {
    for (const ft of state.floatingTexts) {
      const progress = ft.life / ft.maxLife;
      const alpha = progress < 0.3 ? progress / 0.3 : 1;
      ctx.save();
      ctx.translate(ft.x, ft.y);
      ctx.scale(ft.scale, ft.scale);
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.textAlign = 'center';
      ctx.font = '900 28px "Impact", "Arial Narrow", ui-sans-serif, system-ui, sans-serif';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#070a12';
      ctx.strokeText(ft.text, 0, 0);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, 0, 0);

      if (ft.subtext) {
        ctx.font = '900 19px "Impact", "Arial Narrow", ui-sans-serif, system-ui, sans-serif';
        ctx.lineWidth = 5;
        ctx.strokeText(ft.subtext, 0, -28);
        ctx.fillStyle = '#fde047';
        ctx.fillText(ft.subtext, 0, -28);
      }
      ctx.restore();
    }
  }

  render(
    ctx: CanvasRenderingContext2D,
    canvasWidth: number,
    canvasHeight: number,
    state: MatchState | null,
    showcaseFighters?: [MatchState['fighters'][0], MatchState['fighters'][1]]
  ): void {
    ctx.save();
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // Cover-scale 1280x720 virtual arena cleanly across any viewport aspect ratio
    const scaleX = canvasWidth / ARENA_WIDTH;
    const scaleY = canvasHeight / ARENA_HEIGHT;
    const coverScale = Math.max(scaleX, scaleY);
    const offsetX = (canvasWidth - ARENA_WIDTH * coverScale) * 0.5;
    const offsetY = (canvasHeight - ARENA_HEIGHT * coverScale) * 0.5;

    ctx.translate(offsetX, offsetY);
    ctx.scale(coverScale, coverScale);

    if (state) {
      ctx.translate(state.shakeX, state.shakeY);
      if (state.koZoom > 1.005) {
        ctx.translate(state.koFocusX, state.koFocusY);
        ctx.scale(state.koZoom, state.koZoom);
        ctx.translate(-state.koFocusX, -state.koFocusY);
      }
    }

    const camOffset = this.cameraX - ARENA_WIDTH * 0.5;
    this.drawBackdrop(ctx, camOffset);

    const activeFighters = state ? state.fighters : showcaseFighters ?? null;

    if (activeFighters) {
      const [p1, p2] = activeFighters;

      // Reflective floor silhouettes underneath fighters
      drawFighterSprite(ctx, p1, { isReflection: true, alpha: 0.22, overrideY: GROUND_Y + 2 });
      drawFighterSprite(ctx, p2, { isReflection: true, alpha: 0.22, overrideY: GROUND_Y + 2 });

      // Ground contact shadows
      [p1, p2].forEach((f) => {
        const heightRatio = Math.max(0.32, 1 - (GROUND_Y - f.y) / 360);
        ctx.fillStyle = `rgba(0, 0, 0, ${0.52 * heightRatio})`;
        ctx.beginPath();
        ctx.ellipse(f.x, GROUND_Y + 4, 48 * heightRatio, 10 * heightRatio, 0, 0, Math.PI * 2);
        ctx.fill();
      });

      // Draw fighters sorted so the attacker renders cleanly in front
      const drawOrder: [MatchState['fighters'][0], MatchState['fighters'][1]] =
        p1.activeAttack && !p2.activeAttack ? [p2, p1] : [p1, p2];
      drawFighterSprite(ctx, drawOrder[0]);
      drawFighterSprite(ctx, drawOrder[1]);
    }

    if (state) {
      this.drawProjectiles(ctx, state);
    }

    this.drawParticles(ctx);
    this.drawRain(ctx);

    if (state) {
      this.drawFloatingTexts(ctx, state);
      // Impact / KO screen flash overlay
      if (state.flashAlpha > 0.01) {
        ctx.fillStyle = state.flashColor;
        ctx.globalAlpha = state.flashAlpha;
        ctx.fillRect(-40, -40, ARENA_WIDTH + 80, ARENA_HEIGHT + 80);
        ctx.globalAlpha = 1;
      }
    }

    ctx.restore();
  }
}
