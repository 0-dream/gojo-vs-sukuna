window.JJK = window.JJK || {};

(function (JJK) {
  // 1:1 MAPPA Jujutsu Kaisen Anime Sakuga VFX Engine (60fps HTML5 Canvas 2D)
  class VFXManager {
    constructor() {
      this.particles = [];
      this.afterimages = [];
      this.projectiles = [];
      this.slashes = [];
      this.dashedCuts = [];
      this.bolts = [];
      this.floatTexts = [];
      this.rings = [];
      this.pillars = [];
      this.helices = [];
      this.groundRings = [];
      this.flashAlpha = 0;
      this.flashColor = '#ffffff';

      // Reusable 220x220 offscreen scratch canvas for crisp zero-GC tinted afterimage silhouettes
      this._tintCanvas = document.createElement('canvas');
      this._tintCanvas.width = 220;
      this._tintCanvas.height = 220;
      this._tintCtx = this._tintCanvas.getContext('2d');
    }

    clear() {
      this.particles.length = 0;
      this.afterimages.length = 0;
      this.projectiles.length = 0;
      this.slashes.length = 0;
      this.dashedCuts.length = 0;
      this.bolts.length = 0;
      this.floatTexts.length = 0;
      this.rings.length = 0;
      this.pillars.length = 0;
      this.helices.length = 0;
      this.groundRings.length = 0;
      this.flashAlpha = 0;
    }

    flash(color, alpha) {
      this.flashColor = color || '#ffffff';
      this.flashAlpha = Math.max(this.flashAlpha, alpha || 0.45);
    }

    // Updated signature: (sheet, frameIdx, x, y, facing, tintColor, scale)
    // Also gracefully handles legacy (canvas, x, y, facing, tintColor, scale) if ever called.
    addAfterimage(sheet, frameIdx, x, y, facing, tintColor, scale) {
      if (typeof frameIdx === 'number' && typeof x === 'number' && typeof y === 'number' && typeof facing === 'number') {
        this.afterimages.push({
          sheet,
          frameIdx,
          x, y, facing,
          tint: tintColor || '#38bdf8',
          scale: scale || 0.76,
          alpha: 0.62,
          life: 14,
          maxLife: 14,
        });
      } else {
        // Legacy fallback: (spriteCanvas, x, y, facing, tintColor, scale)
        this.afterimages.push({
          sheet: sheet && sheet.sheet ? sheet.sheet : sheet,
          frameIdx: sheet && typeof sheet.frameIdx === 'number' ? sheet.frameIdx : 0,
          isSingleCanvas: !(sheet && sheet.sheet),
          x: frameIdx,
          y: x,
          facing: y,
          tint: facing || '#38bdf8',
          scale: tintColor || 0.76,
          alpha: 0.62,
          life: 14,
          maxLife: 14,
        });
      }
    }

    addRing(x, y, maxR, color, lineWidth, life) {
      this.rings.push({
        x, y, r: 8, maxR: maxR || 70,
        color: color || '#38bdf8',
        lineWidth: lineWidth || 4,
        life: life || 16,
        maxLife: life || 16,
      });
    }

    addGroundRing(x, y, maxRx, maxRy, color, lineWidth, life) {
      this.groundRings.push({
        x, y,
        rx: 10, ry: 4,
        maxRx: maxRx || 140,
        maxRy: maxRy || 26,
        color: color || '#fde047',
        lineWidth: lineWidth || 4,
        life: life || 20,
        maxLife: life || 20,
      });
    }

    addPillar(x, width, color, coreColor, life) {
      this.pillars.push({
        x, width: width || 120,
        color: color || '#38bdf8',
        coreColor: coreColor || '#ffffff',
        life: life || 26,
        maxLife: life || 26,
      });
    }

    addFloatText(x, y, text, color, size, strokeColor) {
      this.floatTexts.push({
        x, y, vy: -1.55,
        text,
        color: color || '#fde047',
        strokeColor: strokeColor || '#000000',
        size: size || 20,
        life: 50,
        maxLife: 50,
      });
    }

    addSlashLine(x0, y0, x1, y1, color, coreColor, width, life) {
      this.slashes.push({
        x0, y0, x1, y1,
        color: color || '#f43f5e',
        coreColor: coreColor || '#ffffff',
        width: width || 6,
        life: life || 14,
        maxLife: life || 14,
      });
    }

    addDashedCut(x0, y0, x1, y1, life) {
      this.dashedCuts.push({
        x0, y0, x1, y1,
        life: life || 20,
        maxLife: life || 20,
      });
    }

    addLightningBolt(x0, y0, x1, y1, color, coreColor, width, life, jaggedness, segCount) {
      const segs = segCount || 9;
      const pts = [{ x: x0, y: y0 }];
      const jag = jaggedness || 24;
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / len;
      const ny = dx / len;
      for (let i = 1; i < segs; i++) {
        const t = i / segs;
        const offset = (Math.random() - 0.5) * jag * (1.15 - Math.abs(t - 0.5));
        pts.push({
          x: x0 + dx * t + nx * offset,
          y: y0 + dy * t + ny * offset,
        });
      }
      pts.push({ x: x1, y: y1 });
      this.bolts.push({
        pts,
        color: color || '#fde047',
        coreColor: coreColor || '#ffffff',
        width: width || 7,
        life: life || 16,
        maxLife: life || 16,
      });
    }

    spawnHitSparks(x, y, color, count, heavy) {
      const n = count || (heavy ? 20 : 12);
      this.addRing(x, y, heavy ? 82 : 46, color, heavy ? 5.5 : 3.2, heavy ? 16 : 11);
      if (heavy) {
        this.addRing(x, y, 52, '#ffffff', 3, 10);
      }
      for (let i = 0; i < n; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = (heavy ? 5.2 : 3.0) + Math.random() * (heavy ? 9.5 : 5.5);
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.2,
          size: 2.8 + Math.random() * (heavy ? 4.8 : 2.8),
          color: i % 3 === 0 ? '#ffffff' : color,
          shape: i % 2 === 0 ? 'streak' : 'diamond',
          additive: true,
          life: 13 + Math.floor(Math.random() * 14),
          maxLife: 27,
          gravity: 0.16,
        });
      }
      const len = heavy ? 58 : 32;
      const a = Math.random() * Math.PI;
      this.addSlashLine(
        x - Math.cos(a) * len, y - Math.sin(a) * len,
        x + Math.cos(a) * len, y + Math.sin(a) * len,
        color, '#ffffff', heavy ? 6 : 3.5, 11
      );
    }

    // ==================== MAPPA BLACK FLASH (黑闪) ====================
    spawnBlackFlash(x, y) {
      // Iconic brief dark negative flash
      this.flash('#0c0005', 0.78);
      this.addRing(x, y, 175, '#ff1e42', 10, 24);
      this.addRing(x, y, 125, '#050507', 14, 20);
      this.addRing(x, y, 76, '#ffffff', 4, 12);
      this.addFloatText(x, y - 62, '黑 闪 !!', '#ff1e42', 36, '#050205');

      // 12 wild jagged pitch-black lightning bolts rimmed in neon crimson!
      for (let i = 0; i < 12; i++) {
        const ang = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.42;
        const dist = 85 + Math.random() * 135;
        const ex = x + Math.cos(ang) * dist;
        const ey = y + Math.sin(ang) * dist;
        this.addLightningBolt(x, y, ex, ey, '#ff1e42', '#050408', 9.5, 22, 42, 10);
        // Secondary sub-branch
        if (i % 2 === 0) {
          const midX = x + Math.cos(ang) * dist * 0.52;
          const midY = y + Math.sin(ang) * dist * 0.52;
          const bAng = ang + (Math.random() > 0.5 ? 0.55 : -0.55);
          this.addLightningBolt(midX, midY, midX + Math.cos(bAng) * 58, midY + Math.sin(bAng) * 58, '#dc2626', '#050408', 5, 16, 22, 6);
        }
      }

      // Asymmetric pitch-black & neon-scarlet cursed sparks
      for (let i = 0; i < 40; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 4.2 + Math.random() * 14.5;
        const isBlack = i % 2 === 0;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 4 + Math.random() * 5.5,
          color: isBlack ? '#080408' : (i % 5 === 0 ? '#ffffff' : '#ff1e42'),
          shape: isBlack ? 'shard' : 'streak',
          additive: !isBlack,
          life: 18 + Math.floor(Math.random() * 16),
          maxLife: 34,
          gravity: 0.05,
        });
      }
    }

    // ==================== CLEAVE (斩击「捌」) ====================
    spawnCleaveLattice(x, y, dense) {
      // Iconic JJK manga white dashed scissor-cut grid (- - -) flashing across target!
      const gridLines = dense ? 6 : 4;
      for (let i = 0; i < gridLines; i++) {
        const t = (i / Math.max(1, gridLines - 1)) - 0.5;
        // Horizontal-tilted dashed cut
        this.addDashedCut(x - 62, y + t * 88 - 10, x + 62, y + t * 88 + 10, 22);
        // Vertical-tilted dashed cut
        this.addDashedCut(x + t * 76 - 10, y - 64, x + t * 76 + 10, y + 64, 22);
      }

      // Ferocious multi-angle crimson-black katana cross-slashes
      const count = dense ? 12 : 7;
      for (let i = 0; i < count; i++) {
        const ox = (Math.random() - 0.5) * 72;
        const oy = (Math.random() - 0.5) * 90;
        const ang = (i % 2 === 0 ? 0.62 : -0.62) + (Math.random() - 0.5) * 0.45;
        const len = 54 + Math.random() * 42;
        const x0 = x + ox - Math.cos(ang) * len;
        const y0 = y + oy - Math.sin(ang) * len;
        const x1 = x + ox + Math.cos(ang) * len;
        const y1 = y + oy + Math.sin(ang) * len;
        // Outer pitch-black cursed slash backing + scarlet-white razor line
        this.addSlashLine(x0, y0, x1, y1, '#090306', '#ff1e42', dense ? 9 : 7, 15);
        this.addSlashLine(x0, y0, x1, y1, '#e11d48', '#ffffff', dense ? 4.5 : 3.5, 13);
      }

      // Bursting blood-red sparks
      this.spawnHitSparks(x, y, '#ff1e42', dense ? 26 : 16, true);
    }

    // ==================== REVERSE CURSED TECHNIQUE (反转术式) ====================
    spawnRCTHeal(x, y) {
      this.addRing(x, y - 58, 128, '#34d399', 6, 22);
      this.addRing(x, y - 58, 86, '#ecfdf5', 4, 16);
      this.addGroundRing(x, JJK.GROUND_Y + 2, 105, 20, '#34d399', 4, 24);
      this.addPillar(x, 82, '#10b981', '#ecfdf5', 26);
      this.addFloatText(x, y - 138, '反转术式 +120 HP', '#34d399', 21);

      // Radiant emerald-white positive energy double helix rising around Gojo!
      this.helices.push({
        x,
        baseY: y + 4,
        height: 165,
        radius: 44,
        life: 32,
        maxLife: 32,
      });

      // Glowing 4-point cross-star positive energy sparkles
      for (let i = 0; i < 28; i++) {
        this.particles.push({
          x: x + (Math.random() - 0.5) * 86,
          y: y - Math.random() * 110,
          vx: (Math.random() - 0.5) * 1.8,
          vy: -2.2 - Math.random() * 4.2,
          size: 4.5 + Math.random() * 5.5,
          color: i % 2 === 0 ? '#6ee7b7' : '#ffffff',
          shape: 'star',
          additive: true,
          life: 24 + Math.floor(Math.random() * 16),
          maxLife: 40,
          gravity: -0.04,
        });
      }
    }

    spawnTransformBurst(x, y, charId) {
      const col = charId === 'gojo' ? '#38bdf8' : '#ff1e42';
      const core = charId === 'gojo' ? '#e0f2fe' : '#fde047';
      this.flash(col, 0.72);
      this.addPillar(x, 175, col, core, 36);
      this.addRing(x, y - 64, 225, col, 11, 28);
      this.addRing(x, y - 64, 152, core, 6, 22);
      this.addGroundRing(x, JJK.GROUND_Y + 2, 190, 34, col, 6, 28);
      for (let i = 0; i < 8; i++) {
        const ang = (Math.PI * 2 * i) / 8;
        this.addLightningBolt(x, y - 64, x + Math.cos(ang) * 165, y - 64 + Math.sin(ang) * 135, col, core, 7, 22, 32);
      }
      for (let i = 0; i < 46; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 4.5 + Math.random() * 13;
        this.particles.push({
          x, y: y - 58,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 2,
          size: 4 + Math.random() * 6,
          color: i % 3 === 0 ? '#ffffff' : col,
          shape: i % 2 === 0 ? 'streak' : 'star',
          additive: true,
          life: 24 + Math.floor(Math.random() * 16),
          maxLife: 40,
          gravity: 0.05,
        });
      }
    }

    // ==================== KAMUTOKE SKY LIGHTNING (咒具「神武解」天雷) ====================
    spawnKamutokeLightning(owner, targetX, game) {
      game.addShake(15);
      this.flash('#fef08a', 0.48);
      const topY = 26;
      const botY = JJK.GROUND_Y;

      // Blinding multi-branched golden-white thunderbolt slamming straight into the ground
      this.addLightningBolt(targetX - 10, topY, targetX, botY, '#f59e0b', '#ffffff', 18, 24, 48, 12);
      this.addLightningBolt(targetX + 18, topY + 6, targetX + 6, botY, '#fde047', '#ffffff', 9, 20, 38, 11);
      // Forking side lightning branches
      this.addLightningBolt(targetX - 4, 155, targetX - 78, 295, '#fbbf24', '#ffffff', 5.5, 18, 28, 7);
      this.addLightningBolt(targetX + 6, 195, targetX + 86, 330, '#fbbf24', '#ffffff', 5.5, 18, 28, 7);
      this.addLightningBolt(targetX, 310, targetX - 62, botY, '#fde047', '#ffffff', 4.5, 16, 22, 6);
      this.addLightningBolt(targetX, 325, targetX + 68, botY, '#fde047', '#ffffff', 4.5, 16, 22, 6);

      // Electrified golden ground fracture rings + sky impact pillar
      this.addGroundRing(targetX, botY + 2, 168, 30, '#f59e0b', 7, 24);
      this.addGroundRing(targetX, botY + 2, 112, 20, '#fef08a', 4.5, 18);
      this.addRing(targetX, botY - 12, 138, '#fde047', 6, 20);
      this.addPillar(targetX, 102, '#f59e0b', '#fefce8', 20);

      for (let i = 0; i < 26; i++) {
        const ang = -Math.PI * Math.random();
        const spd = 4 + Math.random() * 11;
        this.particles.push({
          x: targetX + (Math.random() - 0.5) * 44,
          y: botY - 6,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 2,
          size: 3.5 + Math.random() * 4.5,
          color: i % 2 === 0 ? '#ffffff' : '#fde047',
          shape: 'streak',
          additive: true,
          life: 16 + Math.floor(Math.random() * 14),
          maxLife: 30,
          gravity: 0.2,
        });
      }

      this.spawnProjectile({
        kind: 'kamutoke_zone',
        owner,
        x: targetX,
        y: botY - 140,
        vx: 0, vy: 0,
        facing: owner.facing,
        radius: 64,
        damage: 32, chip: 8, hitstun: 28, blockstun: 14,
        kbX: 4.5, kbY: -7.5, hitstop: 5,
        multiHitInterval: 6, maxHits: 3, pierce: true, life: 20,
        sparkColor: '#fde047', heavy: true, moveName: '神武解·天雷',
      });
    }

    // ==================== UNLIMITED HOLLOW PURPLE (无限制·虚式「茈」) ====================
    // FINITE BUG-FIX PRESERVED: Blue & Red converge once -> splice converge IMMEDIATELY -> single finite explosion!
    spawnUnlimitedPurpleConvergence(owner, cx, cy, game) {
      if (this.projectiles.some((p) => p.owner === owner && (p.kind === 'purple_converge' || p.kind === 'purple_supernova'))) {
        return;
      }
      this.spawnProjectile({
        kind: 'purple_converge',
        owner,
        x: cx,
        y: cy,
        vx: 0, vy: 0,
        facing: owner.facing,
        radius: 50,
        damage: 0,
        life: 24,
        convergeDist: 165,
      });
      game.addShake(9);
    }

    spawnProjectile(proj) {
      // Dramatic World Cutting Slash chant callout & dark contrast impact flash on spawn!
      if (proj.kind === 'world_slash') {
        this.flash('#080006', 0.76);
        const casterX = proj.owner ? proj.owner.x : proj.x;
        const casterY = proj.owner ? proj.owner.y - 150 : proj.y - 80;
        this.addFloatText(casterX, casterY, '龙鳞 · 反发 · 成双之流星', '#ff1e42', 22, '#050105');
      }
      this.projectiles.push({
        age: 0,
        hitCooldown: 0,
        hitsDone: 0,
        dead: false,
        ...proj,
      });
    }

    update(fighters, game) {
      if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - 0.052);

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity || 0;
        p.vx *= 0.96;
        p.life--;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.afterimages.length - 1; i >= 0; i--) {
        const a = this.afterimages[i];
        a.life--;
        a.alpha = (a.life / a.maxLife) * 0.58;
        if (a.life <= 0) this.afterimages.splice(i, 1);
      }

      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life--;
        const t = 1 - r.life / r.maxLife;
        r.r = 8 + (r.maxR - 8) * (1 - Math.pow(1 - t, 3));
        if (r.life <= 0) this.rings.splice(i, 1);
      }

      for (let i = this.groundRings.length - 1; i >= 0; i--) {
        const gr = this.groundRings[i];
        gr.life--;
        const t = 1 - gr.life / gr.maxLife;
        const ease = 1 - Math.pow(1 - t, 3);
        gr.rx = 12 + (gr.maxRx - 12) * ease;
        gr.ry = 4 + (gr.maxRy - 4) * ease;
        if (gr.life <= 0) this.groundRings.splice(i, 1);
      }

      for (let i = this.helices.length - 1; i >= 0; i--) {
        this.helices[i].life--;
        if (this.helices[i].life <= 0) this.helices.splice(i, 1);
      }

      for (let i = this.pillars.length - 1; i >= 0; i--) {
        this.pillars[i].life--;
        if (this.pillars[i].life <= 0) this.pillars.splice(i, 1);
      }

      for (let i = this.slashes.length - 1; i >= 0; i--) {
        this.slashes[i].life--;
        if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
      }

      for (let i = this.dashedCuts.length - 1; i >= 0; i--) {
        this.dashedCuts[i].life--;
        if (this.dashedCuts[i].life <= 0) this.dashedCuts.splice(i, 1);
      }

      for (let i = this.bolts.length - 1; i >= 0; i--) {
        this.bolts[i].life--;
        if (this.bolts[i].life <= 0) this.bolts.splice(i, 1);
      }

      for (let i = this.floatTexts.length - 1; i >= 0; i--) {
        const f = this.floatTexts[i];
        f.y += f.vy;
        f.vy *= 0.94;
        f.life--;
        if (f.life <= 0) this.floatTexts.splice(i, 1);
      }

      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.age++;
        pr.x += pr.vx;
        pr.y += pr.vy;
        if (pr.hitCooldown > 0) pr.hitCooldown--;

        const foe = fighters.find((f) => f !== pr.owner);

        if (pr.kind === 'blue' || pr.kind === 'blue_max') {
          const isMax = pr.kind === 'blue_max';
          pr.vx *= isMax ? 0.96 : 0.955;
          if (isMax && foe && foe.state !== 'ko') {
            const dx = foe.x - pr.x;
            const dy = (foe.y - 60) - pr.y;
            const d = Math.max(1, Math.hypot(dx, dy));
            pr.x += (dx / d) * 2.2;
            pr.y += (dy / d) * 1.4;
          }
          if (pr.age % 2 === 0) {
            const ang = Math.random() * Math.PI * 2;
            const dist = pr.radius + (isMax ? 68 : 40);
            this.particles.push({
              x: pr.x + Math.cos(ang) * dist,
              y: pr.y + Math.sin(ang) * dist,
              vx: -Math.cos(ang) * (isMax ? 6.5 : 4.8) + Math.sin(ang) * 1.5,
              vy: -Math.sin(ang) * (isMax ? 6.5 : 4.8) - Math.cos(ang) * 1.5,
              size: isMax ? 4.8 : 3.8,
              color: Math.random() > 0.35 ? '#38bdf8' : '#e0f2fe',
              shape: 'streak',
              additive: true,
              life: 11, maxLife: 11, gravity: 0,
            });
          }
          if (isMax && pr.age % 7 === 0) {
            const ang = Math.random() * Math.PI * 2;
            this.addLightningBolt(
              pr.x + Math.cos(ang) * pr.radius * 0.5,
              pr.y + Math.sin(ang) * pr.radius * 0.5,
              pr.x + Math.cos(ang + 0.8) * pr.radius * 1.35,
              pr.y + Math.sin(ang + 0.8) * pr.radius * 1.35,
              '#38bdf8', '#e0f2fe', 3.5, 7, 16, 5
            );
          }
          if (foe && foe.state !== 'ko') {
            const dx = pr.x - foe.x;
            const dy = pr.y - (foe.y - 54);
            const dist = Math.hypot(dx, dy);
            const pullRange = isMax ? 300 : 225;
            if (dist < pullRange && dist > 14) {
              foe.x += (dx / dist) * (isMax ? 4.2 : 3.2);
              foe.x = Math.max(40, Math.min(JJK.STAGE_W - 40, foe.x));
            }
          }
        } else if (pr.kind === 'red' || pr.kind === 'red_homing') {
          if (pr.kind === 'red_homing' && foe && foe.state !== 'ko' && pr.age > 6 && pr.age < 42) {
            const tx = foe.x;
            const ty = foe.y - 58;
            const dx = tx - pr.x;
            const dy = ty - pr.y;
            const d = Math.max(1, Math.hypot(dx, dy));
            pr.vx += (dx / d) * 1.45;
            pr.vy += (dy / d) * 1.45;
            const spd = Math.hypot(pr.vx, pr.vy);
            if (spd > 18) {
              pr.vx = (pr.vx / spd) * 18;
              pr.vy = (pr.vy / spd) * 18;
            }
            pr.facing = pr.vx >= 0 ? 1 : -1;
          }
          if (pr.age % 2 === 0) {
            this.particles.push({
              x: pr.x - pr.vx * 0.5,
              y: pr.y + (Math.random() - 0.5) * 20,
              vx: -pr.vx * 0.22,
              vy: (Math.random() - 0.5) * 2.8,
              size: 4.5,
              color: Math.random() > 0.35 ? '#ef4444' : '#fef08a',
              shape: 'streak',
              additive: true,
              life: 13, maxLife: 13, gravity: 0,
            });
          }
        } else if (pr.kind === 'purple') {
          for (let k = 0; k < 4; k++) {
            this.particles.push({
              x: pr.x + (Math.random() - 0.5) * pr.radius * 1.5,
              y: pr.y + (Math.random() - 0.5) * pr.radius * 1.5,
              vx: -pr.facing * (3.5 + Math.random() * 5.5),
              vy: (Math.random() - 0.5) * 4.5,
              size: 4.5 + Math.random() * 5.5,
              color: k === 0 ? '#f0abfc' : (k === 1 ? '#9333ea' : (k === 2 ? '#38bdf8' : '#ef4444')),
              shape: k === 0 ? 'streak' : 'diamond',
              additive: true,
              life: 18, maxLife: 18, gravity: 0,
            });
          }
          if (pr.age % 4 === 0) {
            const a = Math.random() * Math.PI * 2;
            this.addLightningBolt(
              pr.x + Math.cos(a) * pr.radius * 0.4,
              pr.y + Math.sin(a) * pr.radius * 0.4,
              pr.x + Math.cos(a + 0.5) * pr.radius * 1.35,
              pr.y + Math.sin(a + 0.5) * pr.radius * 1.35,
              '#a855f7', '#fdf4ff', 4.5, 7, 22, 6
            );
          }
          if (pr.age % 5 === 0) game.addShake(6);
        } else if (pr.kind === 'purple_converge') {
          const t = pr.age / pr.life;
          pr.convergeDist = Math.max(0, 165 * (1 - t * t));
          if (pr.age % 3 === 0) {
            this.addRing(pr.x, pr.y, 48 + t * 90, t > 0.5 ? '#c084fc' : '#38bdf8', 3.2, 10);
            this.addLightningBolt(
              pr.x - pr.convergeDist, pr.y + (Math.random() - 0.5) * 18,
              pr.x + pr.convergeDist, pr.y + (Math.random() - 0.5) * 18,
              '#e879f9', '#ffffff', 5.5, 6, 30, 8
            );
          }
          if (pr.age >= pr.life) {
            // CRITICAL FINITE BUG-FIX: Splice converge projectile IMMEDIATELY so supernova fires ONCE!
            this.projectiles.splice(i, 1);
            game.addShake(20);
            this.flash('#1e0533', 0.78);
            this.addRing(pr.x, pr.y, 285, '#a855f7', 13, 28);
            this.addRing(pr.x, pr.y, 210, '#f0abfc', 8, 22);
            this.addRing(pr.x, pr.y, 145, '#ffffff', 5.5, 16);
            this.addGroundRing(pr.x, JJK.GROUND_Y + 2, 260, 42, '#c084fc', 7, 26);
            for (let k = 0; k < 12; k++) {
              const ang = (Math.PI * 2 * k) / 12 + (Math.random() - 0.5) * 0.2;
              this.addLightningBolt(
                pr.x, pr.y,
                pr.x + Math.cos(ang) * 235,
                pr.y + Math.sin(ang) * 195,
                k % 2 === 0 ? '#c084fc' : '#7e22ce',
                '#ffffff', 8, 24, 38, 10
              );
            }
            // Single finite Supernova (32 frames, max 5 hits)
            this.spawnProjectile({
              kind: 'purple_supernova',
              owner: pr.owner,
              x: pr.x,
              y: pr.y,
              vx: 0, vy: 0,
              facing: pr.facing,
              radius: 195,
              damage: 46,
              chip: 14,
              guardDamage: 38,
              hitstun: 34,
              blockstun: 18,
              kbX: 11.5,
              kbY: -7.0,
              hitstop: 4,
              multiHitInterval: 6,
              maxHits: 5,
              pierce: true,
              unblockable: false,
              life: 32,
              sparkColor: '#d946ef',
              heavy: true,
              moveName: '无限制·虚式「茈」',
            });
          }
          continue;
        } else if (pr.kind === 'purple_supernova') {
          if (pr.age % 5 === 0) {
            game.addShake(8);
            const ang = Math.random() * Math.PI * 2;
            this.addLightningBolt(
              pr.x, pr.y,
              pr.x + Math.cos(ang) * pr.radius * 1.05,
              pr.y + Math.sin(ang) * pr.radius * 0.85,
              '#e879f9', '#ffffff', 5.5, 10, 34, 8
            );
          }
        } else if (pr.kind === 'kamutoke_zone') {
          if (pr.age % 5 === 0) {
            this.addLightningBolt(
              pr.x + (Math.random() - 0.5) * 34, 42,
              pr.x + (Math.random() - 0.5) * 44, JJK.GROUND_Y,
              '#fbbf24', '#ffffff', 7, 8, 36, 9
            );
          }
        } else if (pr.kind === 'fuga' || pr.kind === 'fuga_max') {
          if (pr.age % 4 === 0) {
            this.addRing(pr.x - pr.facing * 12, pr.y, pr.kind === 'fuga_max' ? 54 : 38, '#f97316', 3.5, 10);
          }
          for (let k = 0; k < 4; k++) {
            this.particles.push({
              x: pr.x - pr.facing * 16,
              y: pr.y + (Math.random() - 0.5) * 20,
              vx: -pr.facing * (2.8 + Math.random() * 5),
              vy: -1 - Math.random() * 2.5,
              size: 4.5 + Math.random() * 5,
              color: k === 0 ? '#f97316' : (k === 1 ? '#fef08a' : '#dc2626'),
              shape: 'streak',
              additive: true,
              life: 14, maxLife: 14, gravity: -0.05,
            });
          }
        } else if (pr.kind === 'fuga_pillar') {
          for (let k = 0; k < 6; k++) {
            const isAsh = k === 0;
            this.particles.push({
              x: pr.x + (Math.random() - 0.5) * pr.radius * 1.9,
              y: JJK.GROUND_Y - Math.random() * 340,
              vx: (Math.random() - 0.5) * 4.2,
              vy: -6.5 - Math.random() * 7.5,
              size: isAsh ? (7 + Math.random() * 7) : (4.5 + Math.random() * 6),
              color: isAsh ? '#181416' : (k % 2 === 0 ? '#f97316' : '#fef08a'),
              shape: isAsh ? 'shard' : 'streak',
              additive: !isAsh,
              life: 18, maxLife: 18, gravity: -0.06,
            });
          }
        } else if (pr.kind === 'world_slash') {
          if (pr.age % 2 === 0) {
            this.particles.push({
              x: pr.x + (Math.random() - 0.5) * 44,
              y: pr.y + (Math.random() - 0.5) * 320,
              vx: -pr.facing * (3 + Math.random() * 5),
              vy: (Math.random() - 0.5) * 3,
              size: 5 + Math.random() * 5,
              color: pr.age % 4 === 0 ? '#050205' : '#ff1e42',
              shape: 'shard',
              additive: pr.age % 4 !== 0,
              life: 14, maxLife: 14, gravity: 0,
            });
          }
        }

        // Collision check (100% preserved combat logic)
        if (foe && foe.state !== 'ko' && pr.hitCooldown <= 0 && !pr.dead && pr.damage > 0) {
          const hitX = foe.x;
          const hitY = foe.y - 54;
          let hit = false;
          if (pr.kind === 'fuga_pillar' || pr.kind === 'kamutoke_zone') {
            hit = Math.abs(hitX - pr.x) < pr.radius + 26 && foe.y > JJK.GROUND_Y - 340;
          } else if (pr.kind === 'world_slash' || pr.kind === 'dismantle_net') {
            hit = Math.abs(hitX - pr.x) < pr.radius + 26;
          } else {
            hit = Math.hypot(hitX - pr.x, hitY - pr.y) < pr.radius + 30;
          }

          if (hit) {
            const kbDir = pr.kind === 'purple_supernova'
              ? (foe.x >= pr.x ? 1 : -1)
              : pr.facing;
            foe.receiveHit({
              attacker: pr.owner,
              damage: pr.damage,
              chip: pr.chip || Math.round(pr.damage * 0.2),
              guardDamage: pr.guardDamage,
              hitstun: pr.hitstun || 22,
              blockstun: pr.blockstun || 12,
              kbX: pr.kbX * kbDir,
              kbY: pr.kbY || -3,
              hitstop: pr.hitstop || 5,
              unblockable: !!pr.unblockable,
              sparkColor: pr.sparkColor || '#38bdf8',
              heavy: !!pr.heavy,
              moveName: pr.moveName,
            }, game);

            if (pr.kind === 'dismantle_net' || pr.kind === 'world_slash') {
              this.spawnCleaveLattice(foe.x, foe.y - 56, true);
            }

            pr.hitsDone++;
            pr.hitCooldown = pr.multiHitInterval || 999;

            if (pr.kind === 'fuga' || pr.kind === 'fuga_max') {
              pr.dead = true;
              this.spawnFugaPillar(pr.owner, pr.x, pr.facing, game, pr.kind === 'fuga_max');
            } else if (!pr.pierce && pr.hitsDone >= (pr.maxHits || 1)) {
              if (pr.kind === 'blue' || pr.kind === 'blue_max') {
                this.addRing(pr.x, pr.y, pr.kind === 'blue_max' ? 155 : 118, '#38bdf8', 7, 18);
                this.spawnHitSparks(pr.x, pr.y, '#38bdf8', 22, true);
              } else if (pr.kind === 'red' || pr.kind === 'red_homing') {
                this.addRing(pr.x, pr.y, pr.kind === 'red_homing' ? 175 : 138, '#ef4444', 9, 22);
                this.spawnHitSparks(pr.x, pr.y, '#ef4444', 26, true);
                game.addShake(12);
              }
              pr.dead = true;
            }
          }
        }

        if (pr.age >= pr.life || pr.x < -180 || pr.x > JJK.STAGE_W + 180 || pr.dead) {
          if ((pr.kind === 'fuga' || pr.kind === 'fuga_max') && !pr.dead) {
            this.spawnFugaPillar(pr.owner, pr.x, pr.facing, game, pr.kind === 'fuga_max');
          } else if ((pr.kind === 'blue' || pr.kind === 'blue_max') && !pr.dead) {
            this.addRing(pr.x, pr.y, 110, '#38bdf8', 6, 16);
          }
          this.projectiles.splice(i, 1);
        }
      }
    }

    spawnFugaPillar(owner, x, facing, game, isMax) {
      game.addShake(isMax ? 19 : 14);
      this.flash('#f97316', isMax ? 0.56 : 0.4);
      this.addRing(x, JJK.GROUND_Y - 24, isMax ? 225 : 165, '#f97316', 11, 24);
      this.addRing(x, JJK.GROUND_Y - 24, isMax ? 155 : 108, '#fef08a', 6, 18);
      this.addGroundRing(x, JJK.GROUND_Y + 2, isMax ? 240 : 175, isMax ? 42 : 30, '#f97316', 7, 28);
      this.spawnProjectile({
        kind: 'fuga_pillar',
        owner,
        x,
        y: JJK.GROUND_Y - 120,
        vx: 0, vy: 0,
        facing,
        radius: isMax ? 110 : 78,
        damage: isMax ? 30 : 24,
        chip: isMax ? 10 : 6,
        hitstun: 28, blockstun: 14,
        kbX: 5.5, kbY: -9.0, hitstop: 4,
        multiHitInterval: 6, maxHits: isMax ? 6 : 5, pierce: true,
        life: isMax ? 44 : 36,
        sparkColor: '#f97316', heavy: true,
        moveName: isMax ? '灶「开」·热压大爆炎' : '灶「开」',
      });
    }

    // ==================== BACKGROUND LAYER (BEHIND FIGHTERS) ====================
    render(ctx) {
      // 1. Ground fracture / shockwave perspective rings
      for (const gr of this.groundRings) {
        const alpha = gr.life / gr.maxLife;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = gr.color;
        ctx.lineWidth = gr.lineWidth * (0.5 + 0.5 * alpha);
        ctx.beginPath();
        ctx.ellipse(gr.x, gr.y, gr.rx, gr.ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.5, gr.lineWidth * 0.35);
        ctx.beginPath();
        ctx.ellipse(gr.x, gr.y, gr.rx * 0.92, gr.ry * 0.92, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 2. Energy light pillars
      for (const pl of this.pillars) {
        const alpha = pl.life / pl.maxLife;
        const w = pl.width * (0.65 + 0.35 * alpha);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const grad = ctx.createLinearGradient(pl.x - w, 0, pl.x + w, 0);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(0.24, pl.color);
        grad.addColorStop(0.5, pl.coreColor);
        grad.addColorStop(0.76, pl.color);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = alpha * 0.78;
        ctx.fillStyle = grad;
        ctx.fillRect(pl.x - w, 0, w * 2, JJK.GROUND_Y + 12);
        ctx.restore();
      }

      // 3. Clean tinted silhouette ghost afterimages from 220x220 BVN sprite strips
      const S = JJK.Sprites.FRAME_SIZE || 220;
      const FOOT_Y = JJK.Sprites.FOOT_Y || 206;
      const tCtx = this._tintCtx;

      for (const a of this.afterimages) {
        if (!a.sheet) continue;
        if (!a.isSingleCanvas && !JJK.Sprites.isReady(a.sheet)) continue;

        tCtx.globalCompositeOperation = 'source-over';
        tCtx.clearRect(0, 0, S, S);
        if (a.isSingleCanvas) {
          tCtx.drawImage(a.sheet, 0, 0, S, S);
        } else {
          tCtx.drawImage(a.sheet, a.frameIdx * S, 0, S, S, 0, 0, S, S);
        }
        tCtx.globalCompositeOperation = 'source-atop';
        tCtx.fillStyle = a.tint;
        tCtx.globalAlpha = 0.85;
        tCtx.fillRect(0, 0, S, S);
        tCtx.globalAlpha = 1;
        tCtx.globalCompositeOperation = 'source-over';

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a.alpha;
        ctx.translate(Math.round(a.x), Math.round(a.y));
        ctx.scale(a.facing, 1);
        const dw = S * a.scale;
        const dh = S * a.scale;
        ctx.drawImage(this._tintCanvas, -dw * 0.5, -FOOT_Y * a.scale, dw, dh);
        ctx.restore();
      }
    }

    // Razor-sharp tapered anime crescent shockwave blade (black cursed core + scarlet flame rim + white edge gleam)
    drawDismantleBlade(ctx, r, thickness, isChant) {
      // 1. Outer additive scarlet flame rim
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.beginPath();
      ctx.arc(-thickness * 0.25, 0, r * 1.08, -1.16, 1.16, false);
      ctx.arc(-thickness * 1.45, 0, r * 0.94, 1.06, -1.06, true);
      ctx.closePath();
      ctx.fillStyle = isChant ? 'rgba(255, 30, 66, 0.88)' : 'rgba(225, 29, 72, 0.78)';
      ctx.fill();
      ctx.restore();

      // 2. Pitch-black cursed blade core edge
      ctx.beginPath();
      ctx.arc(-thickness * 0.38, 0, r * 0.98, -1.04, 1.04, false);
      ctx.arc(-thickness * 1.12, 0, r * 0.91, 0.96, -0.96, true);
      ctx.closePath();
      ctx.fillStyle = '#090308';
      ctx.fill();

      // 3. Blinding pure-white leading razor gleam
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.beginPath();
      ctx.arc(-thickness * 0.12, 0, r, -0.98, 0.98, false);
      ctx.arc(-thickness * 0.44, 0, r * 0.95, 0.9, -0.9, true);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      // 4. Trailing wind-cut streaks peeling from wingtips
      ctx.strokeStyle = 'rgba(254, 205, 211, 0.75)';
      ctx.lineWidth = isChant ? 2.4 : 1.6;
      for (const s of [-1, 1]) {
        const ty = s * r * 0.82;
        ctx.beginPath();
        ctx.moveTo(-thickness * 0.5, ty);
        ctx.lineTo(-thickness * 2.4 - (isChant ? 18 : 8), ty + s * 4);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawFourPointStar(ctx, x, y, r, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.quadraticCurveTo(x + r * 0.16, y - r * 0.16, x + r, y);
      ctx.quadraticCurveTo(x + r * 0.16, y + r * 0.16, x, y + r);
      ctx.quadraticCurveTo(x - r * 0.16, y + r * 0.16, x - r, y);
      ctx.quadraticCurveTo(x - r * 0.16, y - r * 0.16, x, y - r);
      ctx.closePath();
      ctx.fill();
    }

    // ==================== FOREGROUND SAKUGA VFX LAYER ====================
    renderForeground(ctx) {
      // 1. RCT Radiant Emerald-White Positive Energy Double Helix
      for (const h of this.helices) {
        const prog = 1 - h.life / h.maxLife;
        const alpha = Math.sin(prog * Math.PI);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.min(1, alpha * 1.25);

        for (let strand = 0; strand < 2; strand++) {
          const phaseOff = strand * Math.PI;
          ctx.beginPath();
          const steps = 28;
          for (let s = 0; s <= steps; s++) {
            const f = s / steps;
            const py = h.baseY - f * h.height * (0.55 + 0.55 * prog);
            const ang = f * Math.PI * 4.5 - prog * 9.5 + phaseOff;
            const px = h.x + Math.cos(ang) * h.radius * (1 - f * 0.25);
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = strand === 0 ? '#34d399' : '#6ee7b7';
          ctx.lineWidth = 6.5;
          ctx.lineCap = 'round';
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.4;
          ctx.stroke();
        }
        ctx.restore();
      }

      // 2. Projectiles & Sakuga Techniques
      for (const pr of this.projectiles) {
        ctx.save();

        if (pr.kind === 'blue' || pr.kind === 'blue_max') {
          // ==================== 术式顺转「苍」 / 「苍·最大输出」 ====================
          const isMax = pr.kind === 'blue_max';
          const R = pr.radius;

          // Electric azure additive corona
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const corona = ctx.createRadialGradient(pr.x, pr.y, R * 0.2, pr.x, pr.y, R * 2.05);
          corona.addColorStop(0, 'rgba(224, 242, 254, 0.95)');
          corona.addColorStop(0.32, 'rgba(56, 189, 248, 0.85)');
          corona.addColorStop(0.65, 'rgba(37, 99, 235, 0.42)');
          corona.addColorStop(1, 'rgba(2, 132, 199, 0)');
          ctx.fillStyle = corona;
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, R * 2.05, 0, Math.PI * 2);
          ctx.fill();

          // Spiraling Bezier accretion suction arcs
          ctx.translate(pr.x, pr.y);
          ctx.rotate(pr.age * 0.26);
          const armCount = isMax ? 5 : 4;
          for (let k = 0; k < armCount; k++) {
            ctx.rotate((Math.PI * 2) / armCount);
            ctx.strokeStyle = k % 2 === 0 ? '#e0f2fe' : '#38bdf8';
            ctx.lineWidth = isMax ? 3.8 : 2.6;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(R * 1.65, 0);
            ctx.bezierCurveTo(R * 1.25, R * 0.95, R * 0.45, R * 0.85, R * 0.28, R * 0.16);
            ctx.stroke();
          }

          // Inward spatial warp suction lines
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
          ctx.lineWidth = 1.6;
          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * Math.PI * 2 - pr.age * 0.12;
            const d0 = R * (1.2 + ((pr.age * 0.08 + k * 0.3) % 1) * 0.9);
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * d0, Math.sin(a) * d0);
            ctx.lineTo(Math.cos(a) * (d0 - R * 0.42), Math.sin(a) * (d0 - R * 0.42));
            ctx.stroke();
          }
          ctx.restore();

          // Deep pitch-black-indigo gravitational singularity core (normal composite so it cuts dark!)
          const core = ctx.createRadialGradient(pr.x, pr.y, 1, pr.x, pr.y, R * 0.58);
          core.addColorStop(0, '#01030a');
          core.addColorStop(0.58, '#081838');
          core.addColorStop(0.84, '#38bdf8');
          core.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = core;
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, R * 0.58, 0, Math.PI * 2);
          ctx.fill();

          // Swirling crushed concrete debris orbiting inward
          ctx.translate(pr.x, pr.y);
          const debrisCount = isMax ? 8 : 5;
          for (let k = 0; k < debrisCount; k++) {
            const a = pr.age * 0.21 + k * (Math.PI * 2 / debrisCount);
            const d = R * (0.78 + 0.48 * Math.abs(Math.sin(pr.age * 0.16 + k)));
            ctx.save();
            ctx.translate(Math.cos(a) * d, Math.sin(a) * d);
            ctx.rotate(a * 2.2);
            ctx.fillStyle = k % 2 === 0 ? '#1e293b' : '#475569';
            ctx.strokeStyle = '#7dd3fc';
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(-4, -3);
            ctx.lineTo(5, -2);
            ctx.lineTo(3, 4);
            ctx.lineTo(-4, 3);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        } else if (pr.kind === 'red' || pr.kind === 'red_homing') {
          // ==================== 术式反转「赫」 / 「回旋·赫」 ====================
          const R = pr.radius;
          const ang = Math.atan2(pr.vy, pr.vx);
          ctx.translate(pr.x, pr.y);
          ctx.rotate(ang);
          ctx.globalCompositeOperation = 'lighter';

          // Scorching crimson plasma wake ribbon
          const wakeGrad = ctx.createLinearGradient(-R * 3.8, 0, R * 0.4, 0);
          wakeGrad.addColorStop(0, 'rgba(185, 28, 28, 0)');
          wakeGrad.addColorStop(0.55, 'rgba(239, 68, 68, 0.55)');
          wakeGrad.addColorStop(1, 'rgba(254, 240, 138, 0.92)');
          ctx.fillStyle = wakeGrad;
          ctx.beginPath();
          ctx.moveTo(R * 0.4, -R * 0.35);
          ctx.quadraticCurveTo(-R * 1.4, -R * 0.72, -R * 3.8, 0);
          ctx.quadraticCurveTo(-R * 1.4, R * 0.72, R * 0.4, R * 0.35);
          ctx.closePath();
          ctx.fill();

          // Incandescent white-gold-crimson compressed plasma sphere
          const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, R * 1.95);
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.22, '#fef08a');
          grad.addColorStop(0.46, '#ef4444');
          grad.addColorStop(0.76, 'rgba(185, 28, 28, 0.55)');
          grad.addColorStop(1, 'rgba(185, 28, 28, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, R * 1.95, 0, Math.PI * 2);
          ctx.fill();

          // Dramatic anime 4-point cross lens flare
          const flarePulse = 1 + Math.sin(pr.age * 0.7) * 0.14;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.ellipse(0, 0, R * 2.1 * flarePulse, 3.2, 0, 0, Math.PI * 2);
          ctx.ellipse(0, 0, 3.2, R * 1.75 * flarePulse, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(254, 240, 138, 0.75)';
          ctx.save();
          ctx.rotate(Math.PI * 0.25);
          ctx.beginPath();
          ctx.ellipse(0, 0, R * 1.15, 2.0, 0, 0, Math.PI * 2);
          ctx.ellipse(0, 0, 2.0, R * 1.15, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Twin translucent supersonic Mach shockwave cones
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(-4, 0, R * 1.05, -0.98, 0.98);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(254, 202, 202, 0.78)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(-18, 0, R * 1.48, -0.88, 0.88);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(239, 68, 68, 0.58)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(-34, 0, R * 1.85, -0.74, 0.74);
          ctx.stroke();
        } else if (pr.kind === 'purple') {
          // ==================== 虚式「茈」 (HOLLOW PURPLE) ====================
          const pulse = 1 + Math.sin(pr.age * 0.52) * 0.08;
          const R = pr.radius * pulse;

          // Dark erasure void rim behind core
          const voidRim = ctx.createRadialGradient(pr.x, pr.y, R * 0.4, pr.x, pr.y, R * 1.35);
          voidRim.addColorStop(0, 'rgba(15, 2, 32, 0.88)');
          voidRim.addColorStop(0.65, 'rgba(88, 28, 135, 0.52)');
          voidRim.addColorStop(1, 'rgba(15, 2, 32, 0)');
          ctx.fillStyle = voidRim;
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, R * 1.35, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalCompositeOperation = 'lighter';
          // Blazing violet-white erasure orb
          const grad = ctx.createRadialGradient(pr.x, pr.y, 8, pr.x, pr.y, R * 1.78);
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.24, '#f5d0fe');
          grad.addColorStop(0.52, '#a855f7');
          grad.addColorStop(0.78, 'rgba(107, 33, 168, 0.65)');
          grad.addColorStop(1, 'rgba(20, 5, 45, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, R * 1.78, 0, Math.PI * 2);
          ctx.fill();

          // DNA-like spiraling cyan (苍) & crimson (赫) plasma ribbons trailing behind
          for (let strand = 0; strand < 2; strand++) {
            const sign = strand === 0 ? 1 : -1;
            ctx.beginPath();
            for (let s = 0; s <= 18; s++) {
              const f = s / 18;
              const tx = pr.x - pr.facing * f * R * 2.4;
              const ty = pr.y + Math.sin(pr.age * 0.36 + f * 5.2) * R * 0.78 * sign * (1 - f * 0.35);
              if (s === 0) ctx.moveTo(tx, ty);
              else ctx.lineTo(tx, ty);
            }
            ctx.strokeStyle = strand === 0 ? 'rgba(56, 189, 248, 0.85)' : 'rgba(239, 68, 68, 0.85)';
            ctx.lineWidth = 6.5;
            ctx.lineCap = 'round';
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2.2;
            ctx.stroke();
          }

          // Orbiting twin Blue & Red energy spheres
          const orbAng = pr.age * 0.35;
          const bx = pr.x + Math.cos(orbAng) * (R * 1.02);
          const by = pr.y + Math.sin(orbAng) * (R * 0.74);
          const rx = pr.x - Math.cos(orbAng) * (R * 1.02);
          const ry = pr.y - Math.sin(orbAng) * (R * 0.74);

          const drawMiniOrb = (ox, oy, c) => {
            const mg = ctx.createRadialGradient(ox, oy, 2, ox, oy, 24);
            mg.addColorStop(0, '#ffffff');
            mg.addColorStop(0.45, c);
            mg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = mg;
            ctx.beginPath();
            ctx.arc(ox, oy, 24, 0, Math.PI * 2);
            ctx.fill();
          };
          drawMiniOrb(bx, by, '#38bdf8');
          drawMiniOrb(rx, ry, '#ef4444');

          // Dual tilted erasure distortion rings
          ctx.strokeStyle = '#f5d0fe';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.ellipse(pr.x, pr.y, R * 1.22, R * 0.42, pr.age * 0.14, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(168, 85, 247, 0.85)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(pr.x, pr.y, R * 1.08, R * 0.36, -pr.age * 0.16, 0, Math.PI * 2);
          ctx.stroke();
        } else if (pr.kind === 'purple_converge') {
          // ==================== 无限制·虚式「茈」 CONVERGENCE ====================
          const d = pr.convergeDist;
          const prog = pr.age / pr.life;
          ctx.globalCompositeOperation = 'lighter';

          const drawOrb = (ox, oy, c1, c2) => {
            const g = ctx.createRadialGradient(ox, oy, 6, ox, oy, 74);
            g.addColorStop(0, '#ffffff');
            g.addColorStop(0.32, c1);
            g.addColorStop(0.68, c2);
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(ox, oy, 74, 0, Math.PI * 2);
            ctx.fill();
          };
          drawOrb(pr.x - d, pr.y, '#38bdf8', 'rgba(2, 132, 199, 0.45)');
          drawOrb(pr.x + d, pr.y, '#ef4444', 'rgba(220, 38, 38, 0.45)');

          // Growing violet singularity spark at exact midpoint
          const midR = 24 + prog * 68;
          const mg = ctx.createRadialGradient(pr.x, pr.y, 4, pr.x, pr.y, midR);
          mg.addColorStop(0, '#ffffff');
          mg.addColorStop(0.4, '#e879f9');
          mg.addColorStop(1, 'rgba(147, 51, 234, 0)');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, midR, 0, Math.PI * 2);
          ctx.fill();

          // Curved converging plasma ribbons
          ctx.strokeStyle = '#f0abfc';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(pr.x - d, pr.y);
          ctx.quadraticCurveTo(pr.x, pr.y - 42 * (1 - prog * 0.6), pr.x + d, pr.y);
          ctx.moveTo(pr.x - d, pr.y);
          ctx.quadraticCurveTo(pr.x, pr.y + 42 * (1 - prog * 0.6), pr.x + d, pr.y);
          ctx.stroke();
        } else if (pr.kind === 'purple_supernova') {
          // ==================== 无限制·虚式「茈」 FINITE SUPERNOVA ====================
          const alpha = Math.min(1, (pr.life - pr.age) / 11);
          const R = pr.radius * (0.88 + 0.14 * Math.sin(pr.age * 0.55));

          // Deep purple-black void eclipse core
          const darkCore = ctx.createRadialGradient(pr.x, pr.y, R * 0.15, pr.x, pr.y, R * 1.15);
          darkCore.addColorStop(0, `rgba(12, 2, 28, ${alpha * 0.92})`);
          darkCore.addColorStop(0.6, `rgba(59, 7, 100, ${alpha * 0.72})`);
          darkCore.addColorStop(1, 'rgba(12, 2, 28, 0)');
          ctx.fillStyle = darkCore;
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, R * 1.15, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalCompositeOperation = 'lighter';

          // Anime starburst rays radiating dramatically outward
          ctx.save();
          ctx.translate(pr.x, pr.y);
          ctx.rotate(pr.age * 0.04);
          for (let k = 0; k < 16; k++) {
            const ang = (k / 16) * Math.PI * 2;
            const rayLen = R * (k % 2 === 0 ? 1.55 : 1.18);
            ctx.fillStyle = k % 3 === 0
              ? `rgba(255, 255, 255, ${alpha * 0.55})`
              : `rgba(216, 180, 254, ${alpha * 0.36})`;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(ang - 0.045) * rayLen, Math.sin(ang - 0.045) * rayLen);
            ctx.lineTo(Math.cos(ang + 0.045) * rayLen, Math.sin(ang + 0.045) * rayLen);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();

          // Blazing violet-white supernova core
          const grad = ctx.createRadialGradient(pr.x, pr.y, 12, pr.x, pr.y, R * 1.28);
          grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
          grad.addColorStop(0.26, `rgba(245, 208, 254, ${alpha * 0.95})`);
          grad.addColorStop(0.55, `rgba(168, 85, 247, ${alpha * 0.82})`);
          grad.addColorStop(0.84, `rgba(88, 28, 135, ${alpha * 0.48})`);
          grad.addColorStop(1, 'rgba(15, 5, 35, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, R * 1.28, 0, Math.PI * 2);
          ctx.fill();

          // 3 concentric shattering tilted void rings
          ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
          ctx.lineWidth = 5.5;
          ctx.beginPath();
          ctx.ellipse(pr.x, pr.y, R * 1.12, R * 0.36, pr.age * 0.09, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = `rgba(56, 189, 248, ${alpha * 0.85})`;
          ctx.lineWidth = 3.8;
          ctx.beginPath();
          ctx.ellipse(pr.x, pr.y, R * 0.98, R * 0.32, -pr.age * 0.11, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = `rgba(239, 68, 68, ${alpha * 0.72})`;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.ellipse(pr.x, pr.y, R * 1.24, R * 0.44, pr.age * 0.05 + 1.1, 0, Math.PI * 2);
          ctx.stroke();
        } else if (pr.kind === 'kamutoke_zone') {
          // ==================== 咒具「神武解」 DARK STORM VORTEX OVERHEAD ====================
          const alpha = Math.min(1, (pr.life - pr.age) / 7);
          const vx = pr.x;
          const vy = 46;
          // Swirling dark storm cloud
          const sg = ctx.createRadialGradient(vx, vy, 12, vx, vy, 135);
          sg.addColorStop(0, `rgba(12, 10, 18, ${0.9 * alpha})`);
          sg.addColorStop(0.55, `rgba(38, 28, 22, ${0.72 * alpha})`);
          sg.addColorStop(1, 'rgba(12, 10, 18, 0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.ellipse(vx, vy, 135, 42, 0, 0, Math.PI * 2);
          ctx.fill();

          // Electrified golden spiral eye inside the storm vortex
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = `rgba(253, 224, 71, ${0.85 * alpha})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(vx, vy, 86, 20, Math.sin(pr.age * 0.3) * 0.08, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = `rgba(255, 255, 255, ${0.85 * alpha})`;
          ctx.beginPath();
          ctx.ellipse(vx, vy, 34, 10, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (pr.kind === 'dismantle' || pr.kind === 'dismantle_chant') {
          // ==================== 斩击「解」 / 「咏唱强化·解」 ====================
          const isChant = pr.kind === 'dismantle_chant';
          ctx.translate(pr.x, pr.y);
          ctx.rotate(Math.atan2(pr.vy, pr.vx));
          this.drawDismantleBlade(ctx, pr.radius * (isChant ? 1.32 : 1.12), isChant ? 24 : 17, isChant);
        } else if (pr.kind === 'dismantle_net') {
          // ==================== 解·巨型斩击网 (WAFFLE DISMANTLE GRID) ====================
          ctx.translate(pr.x, pr.y);
          const H = 195;
          const W = 58;
          // Dark crimson mist backdrop for contrast
          const ng = ctx.createLinearGradient(-W * 1.4, 0, W * 1.4, 0);
          ng.addColorStop(0, 'rgba(15, 2, 8, 0)');
          ng.addColorStop(0.5, 'rgba(15, 2, 8, 0.52)');
          ng.addColorStop(1, 'rgba(15, 2, 8, 0)');
          ctx.fillStyle = ng;
          ctx.fillRect(-W * 1.4, -H, W * 2.8, H * 2);

          // Razor grid bars: black core -> scarlet glow -> white blade edge
          for (let dy = -H; dy <= H; dy += 34) {
            ctx.strokeStyle = '#090206';
            ctx.lineWidth = 10;
            ctx.beginPath();
            ctx.moveTo(-W, dy - 18);
            ctx.lineTo(W, dy + 18);
            ctx.stroke();

            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = '#ff1e42';
            ctx.lineWidth = 6.5;
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2.4;
            ctx.stroke();
            ctx.restore();
          }
          for (let dx = -W + 10; dx <= W - 10; dx += 28) {
            ctx.strokeStyle = '#090206';
            ctx.lineWidth = 9;
            ctx.beginPath();
            ctx.moveTo(dx - 12, -H);
            ctx.lineTo(dx + 12, H);
            ctx.stroke();

            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = '#e11d48';
            ctx.lineWidth = 5.5;
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2.1;
            ctx.stroke();
            ctx.restore();
          }
        } else if (pr.kind === 'fuga' || pr.kind === 'fuga_max') {
          // ==================== 灶「开」 DIVINE FIRE ARROW ====================
          const s = pr.kind === 'fuga_max' ? 1.42 : 1.08;
          ctx.translate(pr.x, pr.y);
          ctx.scale(pr.facing * s, s);
          ctx.globalCompositeOperation = 'lighter';

          // Surrounding solar heat aura
          const ag = ctx.createRadialGradient(8, 0, 4, 0, 0, 56);
          ag.addColorStop(0, '#ffffff');
          ag.addColorStop(0.32, '#fef08a');
          ag.addColorStop(0.68, 'rgba(249, 115, 22, 0.72)');
          ag.addColorStop(1, 'rgba(220, 38, 38, 0)');
          ctx.fillStyle = ag;
          ctx.beginPath();
          ctx.arc(4, 0, 56, 0, Math.PI * 2);
          ctx.fill();

          // Blazing spearhead flame envelope
          const grad = ctx.createLinearGradient(-72, 0, 46, 0);
          grad.addColorStop(0, 'rgba(220, 38, 38, 0)');
          grad.addColorStop(0.38, '#ea580c');
          grad.addColorStop(0.8, '#fef08a');
          grad.addColorStop(1, '#ffffff');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(48, 0);
          ctx.quadraticCurveTo(10, -24, -68, -18);
          ctx.lineTo(-34, 0);
          ctx.lineTo(-68, 18);
          ctx.quadraticCurveTo(10, 24, 48, 0);
          ctx.closePath();
          ctx.fill();

          // Incandescent white-gold core shaft
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.ellipse(16, 0, 26, 5.5, 0, 0, Math.PI * 2);
          ctx.fill();

          // Shockwave flame ring trailing mid-arrow
          ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(-18, 0, 8, 22, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (pr.kind === 'fuga_pillar') {
          // ==================== 灶「开」 THERMOBARIC FIRE TORNADO / MUSHROOM PILLAR ====================
          const alpha = Math.min(1, (pr.life - pr.age) / 11);
          const w = pr.radius * (1.26 + Math.sin(pr.age * 0.55) * 0.12);
          const topY = JJK.GROUND_Y - 430;

          // 1. Dark charcoal ash & soot outer rings (normal composite for stark anime contrast!)
          ctx.save();
          ctx.globalAlpha = 0.58 * alpha;
          for (let c = 0; c < 3; c++) {
            const cy = JJK.GROUND_Y - 50 - ((pr.age * 11 + c * 135) % 350);
            ctx.strokeStyle = '#181416';
            ctx.lineWidth = 14;
            ctx.beginPath();
            ctx.ellipse(pr.x, cy, w * 1.15, 20, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          // Dark mushroom cap rim at top
          const ashCap = ctx.createRadialGradient(pr.x, topY + 60, w * 0.25, pr.x, topY + 60, w * 1.9);
          ashCap.addColorStop(0, `rgba(249, 115, 22, ${0.75 * alpha})`);
          ashCap.addColorStop(0.55, `rgba(127, 29, 29, ${0.65 * alpha})`);
          ashCap.addColorStop(0.82, `rgba(24, 20, 22, ${0.55 * alpha})`);
          ashCap.addColorStop(1, 'rgba(24, 20, 22, 0)');
          ctx.fillStyle = ashCap;
          ctx.beginPath();
          ctx.ellipse(pr.x, topY + 60, w * 1.9, 95, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // 2. Blinding white-gold superheated core + orange-crimson inferno column
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const grad = ctx.createLinearGradient(pr.x - w * 1.2, 0, pr.x + w * 1.2, 0);
          grad.addColorStop(0, 'rgba(185, 28, 28, 0)');
          grad.addColorStop(0.18, `rgba(220, 38, 38, ${0.86 * alpha})`);
          grad.addColorStop(0.36, `rgba(249, 115, 22, ${0.94 * alpha})`);
          grad.addColorStop(0.5, `rgba(255, 255, 235, ${alpha})`);
          grad.addColorStop(0.64, `rgba(249, 115, 22, ${0.94 * alpha})`);
          grad.addColorStop(0.82, `rgba(220, 38, 38, ${0.86 * alpha})`);
          grad.addColorStop(1, 'rgba(185, 28, 28, 0)');
          ctx.fillStyle = grad;
          ctx.fillRect(pr.x - w * 1.2, topY + 35, w * 2.4, 410);

          // 3. Churning spiral flame sheets twisting up the tornado!
          for (let strand = 0; strand < 2; strand++) {
            const pOff = strand * Math.PI;
            ctx.beginPath();
            for (let s = 0; s <= 22; s++) {
              const f = s / 22;
              const py = JJK.GROUND_Y - f * 390;
              const px = pr.x + Math.sin(f * 10 - pr.age * 0.45 + pOff) * w * (0.82 + f * 0.28);
              if (s === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.strokeStyle = strand === 0
              ? `rgba(254, 240, 138, ${0.88 * alpha})`
              : `rgba(251, 146, 60, ${0.82 * alpha})`;
            ctx.lineWidth = 10;
            ctx.lineCap = 'round';
            ctx.stroke();
          }

          // 4. Rising incandescent thermobaric shock rings
          for (let rIdx = 0; rIdx < 3; rIdx++) {
            const ry = JJK.GROUND_Y - ((pr.age * 16 + rIdx * 135) % 385);
            ctx.strokeStyle = `rgba(254, 249, 195, ${0.86 * alpha})`;
            ctx.lineWidth = 4.5;
            ctx.beginPath();
            ctx.ellipse(pr.x, ry, w * 1.02, 18, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        } else if (pr.kind === 'world_slash') {
          // ==================== 扩展术式「世界斩」 (WORLD CUTTING SLASH RIFT) ====================
          const xTop = pr.x - pr.facing * 96;
          const xBot = pr.x + pr.facing * 96;
          const jitter = Math.sin(pr.age * 1.7) * 6;

          const buildRiftPath = () => {
            ctx.beginPath();
            ctx.moveTo(xTop, pr.y - 340);
            ctx.lineTo(pr.x - pr.facing * 42 + jitter, pr.y - 165);
            ctx.lineTo(pr.x - pr.facing * 12 - jitter, pr.y - 54);
            ctx.lineTo(pr.x + pr.facing * 26 + jitter, pr.y + 42);
            ctx.lineTo(pr.x + pr.facing * 54 - jitter, pr.y + 155);
            ctx.lineTo(xBot, pr.y + 340);
          };

          // 1. Glowing crimson spatial tear outer aura
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.lineCap = 'square';
          ctx.lineJoin = 'miter';
          buildRiftPath();
          ctx.strokeStyle = 'rgba(255, 30, 66, 0.9)';
          ctx.lineWidth = 52;
          ctx.stroke();
          ctx.restore();

          // 2. Terrifying jagged pitch-black spatial void rift tearing the screen!
          ctx.lineCap = 'square';
          ctx.lineJoin = 'miter';
          buildRiftPath();
          ctx.strokeStyle = '#030105';
          ctx.lineWidth = 34;
          ctx.stroke();

          // 3. Blazing jagged crimson & pure-white reality-edge cracks
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          buildRiftPath();
          ctx.strokeStyle = '#ff1e42';
          ctx.lineWidth = 10;
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3.6;
          ctx.stroke();

          // Branching jagged space-fracture cracks along the rift
          ctx.strokeStyle = '#ff1e42';
          ctx.lineWidth = 3;
          for (let c = -2; c <= 2; c++) {
            const cy = pr.y + c * 82;
            const cx = pr.x + pr.facing * c * 22;
            const dir = c % 2 === 0 ? 1 : -1;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + dir * 36, cy - 14);
            ctx.lineTo(cx + dir * 64, cy + 8);
            ctx.stroke();
          }
          ctx.restore();
        }
        ctx.restore();
      }

      // 3. Expanding energy rings
      for (const r of this.rings) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = r.life / r.maxLife;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.lineWidth;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Iconic JJK Manga White Dashed Scissor-Cut Lines (- - -)
      for (const dc of this.dashedCuts) {
        const a = dc.life / dc.maxLife;
        ctx.save();
        ctx.globalAlpha = a;
        // Thin dark contrast outline so white dashes pop on any bright background
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.72)';
        ctx.lineWidth = 4.5;
        ctx.setLineDash([9, 6]);
        ctx.beginPath();
        ctx.moveTo(dc.x0, dc.y0);
        ctx.lineTo(dc.x1, dc.y1);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.setLineDash([]);
        // Small white cut-guide ticks at endpoints
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(dc.x0 - 2, dc.y0 - 2, 4, 4);
        ctx.fillRect(dc.x1 - 2, dc.y1 - 2, 4, 4);
        ctx.restore();
      }

      // 5. Crackling Anime Lightning Bolts (Black Flash, Kamutoke, Hollow Purple, Awakening)
      for (const b of this.bolts) {
        const a = b.life / b.maxLife;
        const isBlackCore = b.coreColor === '#050408' || b.coreColor === '#09090b';
        ctx.save();
        ctx.globalAlpha = a;
        ctx.lineJoin = 'miter';
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(b.pts[0].x, b.pts[0].y);
        for (let i = 1; i < b.pts.length; i++) ctx.lineTo(b.pts[i].x, b.pts[i].y);

        // Glowing neon outer rim
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = b.color;
        ctx.lineWidth = b.width * 1.25;
        ctx.stroke();
        ctx.restore();

        // Crisp core (pitch-black for Black Flash or white-hot for Kamutoke/Purple)
        if (!isBlackCore) ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = b.coreColor;
        ctx.lineWidth = Math.max(2, b.width * (isBlackCore ? 0.54 : 0.44));
        ctx.stroke();
        ctx.restore();
      }

      // 6. High-speed anime slash lines
      for (const s of this.slashes) {
        const isDarkOuter = s.color === '#090306' || s.color === '#000000';
        ctx.save();
        ctx.globalAlpha = s.life / s.maxLife;
        if (!isDarkOuter) ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.width;
        ctx.beginPath();
        ctx.moveTo(s.x0, s.y0);
        ctx.lineTo(s.x1, s.y1);
        ctx.stroke();

        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = s.coreColor;
        ctx.lineWidth = Math.max(1.6, s.width * 0.42);
        ctx.beginPath();
        ctx.moveTo(s.x0, s.y0);
        ctx.lineTo(s.x1, s.y1);
        ctx.stroke();
        ctx.restore();
      }

      // 7. Styled Sakuga Particles (streaks, 4-point cross-stars, shards, diamonds)
      for (const p of this.particles) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, p.life / (p.maxLife * 0.45));
        if (p.additive) ctx.globalCompositeOperation = 'lighter';

        if (p.shape === 'streak') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1.8, p.size * 0.55);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
          ctx.stroke();
        } else if (p.shape === 'star') {
          this.drawFourPointStar(ctx, p.x, p.y, p.size * 1.45, p.color);
        } else if (p.shape === 'diamond') {
          ctx.fillStyle = p.color;
          ctx.translate(p.x, p.y);
          ctx.rotate(Math.PI * 0.25);
          const sz = p.size;
          ctx.fillRect(-sz * 0.5, -sz * 0.5, sz, sz);
        } else if (p.shape === 'shard') {
          ctx.fillStyle = p.color;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.life * 0.25);
          const sz = p.size;
          ctx.beginPath();
          ctx.moveTo(-sz * 0.6, -sz * 0.4);
          ctx.lineTo(sz * 0.7, -sz * 0.2);
          ctx.lineTo(sz * 0.3, sz * 0.6);
          ctx.lineTo(-sz * 0.5, sz * 0.4);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillStyle = p.color;
          const sz = Math.round(p.size);
          ctx.fillRect(Math.round(p.x - sz / 2), Math.round(p.y - sz / 2), sz, sz);
        }
        ctx.restore();
      }

      // 8. Stylized Anime Combat Callouts (Black Flash, World Slash Chant, Skill Names)
      for (const f of this.floatTexts) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, f.life / 12);
        ctx.font = `900 italic ${f.size}px "Microsoft YaHei", sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineJoin = 'round';
        ctx.lineWidth = Math.max(4.5, f.size * 0.18);
        ctx.strokeStyle = f.strokeColor || '#000000';
        ctx.strokeText(f.text, f.x, f.y);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      }
    }
  }

  JJK.VFXManager = VFXManager;
})(window.JJK);
