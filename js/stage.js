window.JJK = window.JJK || {};

(function (JJK) {
  // Widescreen 16:9 Anime Stage & Domain Renderer (Shinjuku, Unlimited Void, Malevolent Shrine)
  class Stage {
    constructor() {
      this.time = 0;

      // Drifting world-space battle embers / cosmic sparks
      this.embers = [];
      for (let i = 0; i < 64; i++) {
        this.embers.push({
          x: Math.random() * JJK.STAGE_W,
          y: Math.random() * (JJK.GROUND_Y + 30),
          vx: -0.35 - Math.random() * 0.65,
          vy: -0.25 - Math.random() * 0.7,
          size: 1.8 + Math.random() * 2.8,
          phase: Math.random() * Math.PI * 2,
          bright: i % 3 === 0,
        });
      }

      // Cosmic stars & drifting information motes for Unlimited Void
      this.stars = [];
      for (let i = 0; i < 120; i++) {
        this.stars.push({
          x: Math.random() * JJK.GAME_W,
          y: Math.random() * (JJK.GROUND_Y + 10),
          r: 0.9 + Math.random() * 2.1,
          twinkle: Math.random() * Math.PI * 2,
          speed: 0.04 + Math.random() * 0.06,
          col: i % 4 === 0 ? '#c084fc' : (i % 3 === 0 ? '#7dd3fc' : '#ffffff'),
        });
      }

      // Drifting low atmospheric mist puffs
      this.mists = [];
      for (let i = 0; i < 10; i++) {
        this.mists.push({
          x: Math.random() * (JJK.GAME_W + 300) - 150,
          y: 350 + Math.random() * 115,
          rx: 130 + Math.random() * 150,
          ry: 24 + Math.random() * 28,
          vx: 0.25 + Math.random() * 0.45,
          alpha: 0.06 + Math.random() * 0.07,
        });
      }
    }

    update() {
      this.time++;
      for (const e of this.embers) {
        e.x += e.vx;
        e.y += e.vy + Math.sin(this.time * 0.04 + e.phase) * 0.28;
        if (e.x < 0) e.x = JJK.STAGE_W;
        if (e.y < -10) {
          e.y = JJK.GROUND_Y + 15;
          e.x = Math.random() * JJK.STAGE_W;
        }
      }
      for (const m of this.mists) {
        m.x += m.vx;
        if (m.x - m.rx > JJK.GAME_W + 60) {
          m.x = -m.rx - 40;
        }
      }
    }

    drawParallaxArtwork(ctx, img, camX, drawYOffset, fallbackFn) {
      const W = JJK.GAME_W;
      const H = JJK.GAME_H;
      const maxCam = Math.max(1, JJK.STAGE_W - W); // 520px
      const camRatio = Math.max(0, Math.min(1, camX / maxCam));

      if (JJK.Sprites.isReady(img)) {
        // 16:9 oversized draw rect for silky horizontal parallax across the 1480px arena
        const drawW = 1136;
        const drawH = 639; // 1136 / 639 = 16:9
        const panRange = drawW - W; // 176px
        const dx = -camRatio * panRange;
        const dy = drawYOffset;

        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, dx, dy, drawW, drawH);
        ctx.restore();
        return { dx, dy, drawW, drawH, camRatio };
      }

      if (fallbackFn) fallbackFn(ctx, W, H);
      return { dx: 0, dy: 0, drawW: W, drawH: H, camRatio };
    }

    renderVignette(ctx, edgeColor) {
      const W = JJK.GAME_W;
      const H = JJK.GAME_H;
      const vig = ctx.createRadialGradient(W * 0.5, H * 0.46, W * 0.24, W * 0.5, H * 0.5, W * 0.72);
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(0.7, 'rgba(0, 0, 0, 0.14)');
      vig.addColorStop(1, edgeColor || 'rgba(4, 5, 14, 0.54)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
    }

    renderSkyAndDomains(ctx, camX, domain) {
      const W = JJK.GAME_W;
      const H = JJK.GAME_H;
      const t = this.time;

      // ==================== 1. UNLIMITED VOID (无量空处) ====================
      if (domain && domain.type === 'void') {
        const img = JJK.Sprites.getStage('void');
        const layout = this.drawParallaxArtwork(ctx, img, camX, -48, (c, w, h) => {
          const g = c.createRadialGradient(w * 0.5, h * 0.4, 20, w * 0.5, h * 0.4, w * 0.72);
          g.addColorStop(0, '#020617');
          g.addColorStop(0.26, '#38bdf8');
          g.addColorStop(0.55, '#3b0764');
          g.addColorStop(1, '#020308');
          c.fillStyle = g;
          c.fillRect(0, 0, w, h);
        });

        // Black hole center tracks the parallaxed artwork cleanly
        const cx = layout.dx + layout.drawW * 0.5;
        const cy = layout.dy + layout.drawH * 0.415;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // Pulsing cosmic corona around event horizon
        const pulse = 1 + Math.sin(t * 0.06) * 0.06;
        const halo = ctx.createRadialGradient(cx, cy, 56, cx, cy, 210 * pulse);
        halo.addColorStop(0, 'rgba(255, 255, 255, 0)');
        halo.addColorStop(0.32, 'rgba(224, 242, 254, 0.28)');
        halo.addColorStop(0.54, 'rgba(56, 189, 248, 0.22)');
        halo.addColorStop(0.78, 'rgba(168, 85, 247, 0.14)');
        halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, 210 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Animated rotating tilted accretion light rings
        ctx.save();
        ctx.translate(cx, cy);
        for (let r = 0; r < 3; r++) {
          const rot = (r === 0 ? -0.14 : (r === 1 ? 0.12 : 0)) + Math.sin(t * 0.015 + r) * 0.05;
          const rx = (155 + r * 46) * pulse;
          const ry = 24 + r * 11;
          ctx.save();
          ctx.rotate(rot);
          ctx.strokeStyle = r === 0
            ? 'rgba(224, 242, 254, 0.52)'
            : (r === 1 ? 'rgba(56, 189, 248, 0.36)' : 'rgba(192, 132, 252, 0.3)');
          ctx.lineWidth = r === 0 ? 2.6 : 1.8;
          ctx.beginPath();
          const a0 = t * (0.018 + r * 0.008) * (r % 2 === 0 ? 1 : -1);
          ctx.ellipse(0, 0, rx, ry, 0, a0, a0 + Math.PI * 1.45);
          ctx.stroke();
          ctx.restore();
        }

        // Rotating radial lensing streaks
        for (let i = 0; i < 16; i++) {
          const ang = (i / 16) * Math.PI * 2 + t * 0.0045;
          ctx.strokeStyle = i % 2 === 0 ? 'rgba(186, 230, 253, 0.16)' : 'rgba(192, 132, 252, 0.14)';
          ctx.lineWidth = i % 4 === 0 ? 2.2 : 1.1;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * 92, Math.sin(ang) * 92);
          ctx.lineTo(Math.cos(ang + 0.14) * 320, Math.sin(ang + 0.14) * 320);
          ctx.stroke();
        }
        ctx.restore();

        // Twinkling cosmic stars
        for (const s of this.stars) {
          const a = 0.2 + 0.7 * Math.abs(Math.sin(t * s.speed + s.twinkle));
          ctx.globalAlpha = a;
          ctx.fillStyle = s.col;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        this.renderVignette(ctx, 'rgba(6, 10, 32, 0.56)');
        return;
      }

      // ==================== 2. MALEVOLENT SHRINE (伏魔御厨子) ====================
      if (domain && domain.type === 'shrine') {
        const img = JJK.Sprites.getStage('shrine');
        const layout = this.drawParallaxArtwork(ctx, img, camX, -62, (c, w, h) => {
          const g = c.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, '#0c0104');
          g.addColorStop(0.55, '#450a14');
          g.addColorStop(1, '#1a0408');
          c.fillStyle = g;
          c.fillRect(0, 0, w, h);
        });

        const shrineX = layout.dx + layout.drawW * 0.5;
        const mawY = layout.dy + layout.drawH * 0.55;
        const eclipseX = layout.dx + layout.drawW * 0.635;
        const eclipseY = layout.dy + layout.drawH * 0.14;
        const pulse = 0.72 + 0.28 * Math.sin(t * 0.085);

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // Pulsing blood-eclipse corona glow
        const ec = ctx.createRadialGradient(eclipseX, eclipseY, 16, eclipseX, eclipseY, 165 * (0.94 + pulse * 0.08));
        ec.addColorStop(0, `rgba(254, 202, 202, ${0.22 * pulse})`);
        ec.addColorStop(0.38, `rgba(239, 68, 68, ${0.32 * pulse})`);
        ec.addColorStop(0.75, `rgba(153, 27, 27, ${0.14 * pulse})`);
        ec.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = ec;
        ctx.beginPath();
        ctx.arc(eclipseX, eclipseY, 175, 0, Math.PI * 2);
        ctx.fill();

        // Pulsing hellfire glow breathing from the shrine's gaping maw & base
        const hell = ctx.createRadialGradient(shrineX, mawY + 25, 18, shrineX, mawY + 25, 320);
        hell.addColorStop(0, `rgba(255, 30, 66, ${0.34 * pulse})`);
        hell.addColorStop(0.45, `rgba(185, 28, 28, ${0.24 * pulse})`);
        hell.addColorStop(0.8, `rgba(127, 29, 29, ${0.1 * pulse})`);
        hell.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = hell;
        ctx.beginPath();
        ctx.arc(shrineX, mawY + 25, 320, 0, Math.PI * 2);
        ctx.fill();

        // Rising crimson heat-haze curtains
        const bottomGlow = ctx.createLinearGradient(0, JJK.GROUND_Y - 120, 0, H);
        bottomGlow.addColorStop(0, 'rgba(0, 0, 0, 0)');
        bottomGlow.addColorStop(0.6, `rgba(220, 38, 38, ${0.16 * pulse})`);
        bottomGlow.addColorStop(1, `rgba(127, 29, 29, ${0.28 * pulse})`);
        ctx.fillStyle = bottomGlow;
        ctx.fillRect(0, JJK.GROUND_Y - 120, W, H - (JJK.GROUND_Y - 120));
        ctx.restore();

        // Rolling dark crimson battle mist along skull base
        ctx.save();
        for (const m of this.mists) {
          const mg = ctx.createRadialGradient(m.x, m.y, 10, m.x, m.y, m.rx);
          mg.addColorStop(0, `rgba(185, 28, 28, ${m.alpha * 1.4})`);
          mg.addColorStop(1, 'rgba(69, 10, 10, 0)');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.ellipse(m.x, m.y, m.rx, m.ry, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        this.renderVignette(ctx, 'rgba(18, 2, 6, 0.62)');
        return;
      }

      // ==================== 3. SHINJUKU DECISIVE BATTLE (新宿人外魔境) ====================
      const img = JJK.Sprites.getStage('shinjuku');
      this.drawParallaxArtwork(ctx, img, camX, -48, (c, w, h) => {
        const g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#090a18');
        g.addColorStop(0.5, '#2b163c');
        g.addColorStop(1, '#1d1226');
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
      });

      // Subtle animated twilight light rays streaming from upper-left broken clouds
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const rayPulse = 0.065 + 0.025 * Math.sin(t * 0.025);
      for (let i = 0; i < 3; i++) {
        const rx = 120 + i * 210 - (camX * 0.08);
        const rg = ctx.createLinearGradient(rx, 0, rx + 260, 420);
        rg.addColorStop(0, `rgba(251, 146, 60, ${rayPulse})`);
        rg.addColorStop(0.55, `rgba(244, 114, 182, ${rayPulse * 0.55})`);
        rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.moveTo(rx - 40, 0);
        ctx.lineTo(rx + 95, 0);
        ctx.lineTo(rx + 360, 440);
        ctx.lineTo(rx + 185, 440);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Subtle drifting war-smoke mist along ruined overpass horizon
      ctx.save();
      for (const m of this.mists) {
        const mg = ctx.createRadialGradient(m.x, m.y, 8, m.x, m.y, m.rx);
        mg.addColorStop(0, `rgba(203, 180, 210, ${m.alpha * 0.85})`);
        mg.addColorStop(1, 'rgba(30, 22, 44, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.ellipse(m.x, m.y, m.rx, m.ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      this.renderVignette(ctx, 'rgba(8, 6, 18, 0.52)');
    }

    renderWorldGround(ctx, domain) {
      const gy = JJK.GROUND_Y;
      const t = this.time;

      // Cohesive semi-transparent ground-plane integration (NEVER covers the illustrated floor!)
      ctx.save();
      if (domain && domain.type === 'void') {
        // Luminous translucent cosmic mirror reflection plane
        const fg = ctx.createLinearGradient(0, gy - 8, 0, gy + 96);
        fg.addColorStop(0, 'rgba(125, 211, 252, 0.24)');
        fg.addColorStop(0.18, 'rgba(15, 23, 56, 0.34)');
        fg.addColorStop(1, 'rgba(2, 6, 23, 0.56)');
        ctx.fillStyle = fg;
        ctx.fillRect(0, gy - 2, JJK.STAGE_W, 110);

        // Glowing cosmic horizon line
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
        ctx.fillRect(0, gy - 1, JJK.STAGE_W, 2);

        // Faint shimmering infinite-space perspective lines
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.16)';
        ctx.lineWidth = 1;
        for (let x = 0; x <= JJK.STAGE_W; x += 80) {
          ctx.beginPath();
          ctx.moveTo(x, gy);
          ctx.lineTo(x - 42, gy + 94);
          ctx.stroke();
        }
      } else if (domain && domain.type === 'shrine') {
        // Crimson blood-mist floor contact gradient over flagstones
        const fg = ctx.createLinearGradient(0, gy - 10, 0, gy + 96);
        fg.addColorStop(0, 'rgba(220, 38, 38, 0.18)');
        fg.addColorStop(0.24, 'rgba(24, 4, 10, 0.36)');
        fg.addColorStop(1, 'rgba(10, 2, 4, 0.62)');
        ctx.fillStyle = fg;
        ctx.fillRect(0, gy - 2, JJK.STAGE_W, 110);

        ctx.globalCompositeOperation = 'lighter';
        const lineA = 0.34 + 0.16 * Math.sin(t * 0.09);
        ctx.fillStyle = `rgba(244, 63, 94, ${lineA})`;
        ctx.fillRect(0, gy - 1, JJK.STAGE_W, 2);
      } else {
        // Shinjuku subtle road contact shading so fighters sit firmly on the illustrated asphalt
        const fg = ctx.createLinearGradient(0, gy - 8, 0, gy + 96);
        fg.addColorStop(0, 'rgba(12, 10, 22, 0.0)');
        fg.addColorStop(0.14, 'rgba(16, 13, 28, 0.24)');
        fg.addColorStop(0.55, 'rgba(10, 8, 18, 0.38)');
        fg.addColorStop(1, 'rgba(5, 4, 12, 0.62)');
        ctx.fillStyle = fg;
        ctx.fillRect(0, gy - 8, JJK.STAGE_W, 112);

        // Subtle atmospheric contact horizon seam
        ctx.fillStyle = 'rgba(251, 191, 36, 0.14)';
        ctx.fillRect(0, gy, JJK.STAGE_W, 1.5);
      }
      ctx.restore();

      // Subtle translucent arena corner cursed-energy boundary markers
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const wallCol = domain && domain.type === 'void'
        ? 'rgba(56, 189, 248, 0.35)'
        : 'rgba(244, 63, 94, 0.32)';
      const drawWall = (wx, dir) => {
        const wg = ctx.createLinearGradient(wx, 0, wx + dir * 24, 0);
        wg.addColorStop(0, wallCol);
        wg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = wg;
        ctx.fillRect(dir > 0 ? wx : wx - 24, gy - 270, 24, 276);
      };
      drawWall(0, 1);
      drawWall(JJK.STAGE_W, -1);
      ctx.restore();

      // Drifting glowing embers / cosmic particles across the arena
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const e of this.embers) {
        const flicker = 0.35 + 0.55 * Math.abs(Math.sin(t * 0.07 + e.phase));
        ctx.globalAlpha = flicker;
        if (domain && domain.type === 'void') {
          ctx.fillStyle = e.bright ? '#ffffff' : '#7dd3fc';
        } else if (domain && domain.type === 'shrine') {
          ctx.fillStyle = e.bright ? '#fef08a' : '#ff1e42';
        } else {
          ctx.fillStyle = e.bright ? '#fde047' : '#fb923c';
        }
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  JJK.Stage = Stage;
})(window.JJK);
