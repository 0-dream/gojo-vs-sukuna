window.JJK = window.JJK || {};

(function (JJK) {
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
      this.flashAlpha = 0;
      this.flashColor = '#ffffff';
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
      this.flashAlpha = 0;
    }

    flash(color, alpha) {
      this.flashColor = color || '#ffffff';
      this.flashAlpha = Math.max(this.flashAlpha, alpha || 0.45);
    }

    addAfterimage(spriteCanvas, x, y, facing, tintColor, scale) {
      this.afterimages.push({
        sprite: spriteCanvas,
        x, y, facing,
        scale: scale || 0.94,
        tint: tintColor || '#38bdf8',
        alpha: 0.58,
        life: 13,
        maxLife: 13,
      });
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

    addPillar(x, width, color, coreColor, life) {
      this.pillars.push({
        x, width: width || 120,
        color: color || '#38bdf8',
        coreColor: coreColor || '#ffffff',
        life: life || 26,
        maxLife: life || 26,
      });
    }

    addFloatText(x, y, text, color, size) {
      this.floatTexts.push({
        x, y, vy: -1.65,
        text,
        color: color || '#fde047',
        size: size || 20,
        life: 48,
        maxLife: 48,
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
        life: life || 18,
        maxLife: life || 18,
      });
    }

    addLightningBolt(x0, y0, x1, y1, color, coreColor, width, life, jaggedness) {
      const segs = 9;
      const pts = [{ x: x0, y: y0 }];
      const jag = jaggedness || 24;
      for (let i = 1; i < segs; i++) {
        const t = i / segs;
        pts.push({
          x: x0 + (x1 - x0) * t + (Math.random() - 0.5) * jag,
          y: y0 + (y1 - y0) * t + (Math.random() - 0.5) * (jag * 0.5),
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
      const n = count || (heavy ? 18 : 10);
      this.addRing(x, y, heavy ? 74 : 42, color, heavy ? 5 : 3, heavy ? 16 : 11);
      for (let i = 0; i < n; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = (heavy ? 4.8 : 2.8) + Math.random() * (heavy ? 8.5 : 5);
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.2,
          size: 3 + Math.random() * (heavy ? 5 : 3),
          color: i % 3 === 0 ? '#ffffff' : color,
          life: 14 + Math.floor(Math.random() * 14),
          maxLife: 28,
          gravity: 0.16,
        });
      }
      const len = heavy ? 50 : 28;
      const a = Math.random() * Math.PI;
      this.addSlashLine(x - Math.cos(a) * len, y - Math.sin(a) * len, x + Math.cos(a) * len, y + Math.sin(a) * len, color, '#ffffff', heavy ? 5.5 : 3, 10);
    }

    spawnBlackFlash(x, y) {
      this.flash('#180008', 0.65);
      this.addRing(x, y, 145, '#dc2626', 9, 24);
      this.addRing(x, y, 102, '#09090b', 11, 20);
      this.addFloatText(x, y - 56, '黑 闪 !!', '#ff1e42', 32);
      for (let i = 0; i < 8; i++) {
        const ang = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.35;
        const dist = 78 + Math.random() * 95;
        this.addLightningBolt(x, y, x + Math.cos(ang) * dist, y + Math.sin(ang) * dist, '#ff1e42', '#09090b', 8, 20, 32);
      }
      for (let i = 0; i < 32; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 3.5 + Math.random() * 12;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 4 + Math.random() * 5,
          color: i % 2 === 0 ? '#09090b' : '#ef4444',
          life: 20 + Math.floor(Math.random() * 14),
          maxLife: 34,
          gravity: 0.06,
        });
      }
    }

    spawnCleaveLattice(x, y, dense) {
      const count = dense ? 10 : 6;
      for (let i = 0; i < count; i++) {
        const ox = (Math.random() - 0.5) * 68;
        const oy = (Math.random() - 0.5) * 86;
        const ang = (i % 2 === 0 ? 0.65 : -0.65) + (Math.random() - 0.5) * 0.4;
        const len = 48 + Math.random() * 34;
        const x0 = x + ox - Math.cos(ang) * len;
        const y0 = y + oy - Math.sin(ang) * len;
        const x1 = x + ox + Math.cos(ang) * len;
        const y1 = y + oy + Math.sin(ang) * len;
        this.addSlashLine(x0, y0, x1, y1, '#e11d48', '#ffffff', dense ? 6 : 4.5, 14);
        if (i % 2 === 0) this.addDashedCut(x0, y0, x1, y1, 20);
      }
      this.spawnHitSparks(x, y, '#f43f5e', dense ? 22 : 14, true);
    }

    spawnRCTHeal(x, y) {
      this.addRing(x, y - 55, 118, '#34d399', 6, 22);
      this.addRing(x, y - 55, 78, '#ffffff', 4, 16);
      this.addPillar(x, 86, '#10b981', '#ecfdf5', 22);
      this.addFloatText(x, y - 134, '反转术式 +120 HP', '#34d399', 20);
      for (let i = 0; i < 24; i++) {
        this.particles.push({
          x: x + (Math.random() - 0.5) * 72,
          y: y - Math.random() * 96,
          vx: (Math.random() - 0.5) * 2,
          vy: -2.5 - Math.random() * 4.5,
          size: 4 + Math.random() * 4,
          color: i % 2 === 0 ? '#6ee7b7' : '#ffffff',
          life: 24 + Math.floor(Math.random() * 14),
          maxLife: 38,
          gravity: -0.04,
        });
      }
    }

    spawnTransformBurst(x, y, charId) {
      const col = charId === 'gojo' ? '#38bdf8' : '#ef4444';
      const core = charId === 'gojo' ? '#e0f2fe' : '#fde047';
      this.flash(col, 0.7);
      this.addPillar(x, 165, col, core, 34);
      this.addRing(x, y - 60, 210, col, 10, 28);
      this.addRing(x, y - 60, 140, core, 6, 22);
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI * 2 * i) / 6;
        this.addLightningBolt(x, y - 60, x + Math.cos(ang) * 145, y - 60 + Math.sin(ang) * 125, col, core, 6, 22, 28);
      }
      for (let i = 0; i < 42; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 4 + Math.random() * 12;
        this.particles.push({
          x, y: y - 55,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 2,
          size: 4 + Math.random() * 6,
          color: i % 3 === 0 ? '#ffffff' : col,
          life: 24 + Math.floor(Math.random() * 16),
          maxLife: 40,
          gravity: 0.05,
        });
      }
    }

    spawnKamutokeLightning(owner, targetX, game) {
      game.addShake(14);
      this.flash('#fef08a', 0.4);
      const topY = 12;
      const botY = JJK.GROUND_Y;
      this.addLightningBolt(targetX - 12, topY, targetX, botY, '#f59e0b', '#ffffff', 16, 22, 44);
      this.addLightningBolt(targetX + 20, topY, targetX + 8, botY, '#fde047', '#ffffff', 8, 18, 36);
      this.addRing(targetX, botY - 12, 130, '#fde047', 7, 20);
      this.addPillar(targetX, 96, '#f59e0b', '#fef9c3', 18);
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

    // Unlimited Hollow Purple (FIXED & BALANCED): Blue & Red converge once -> single finite explosion!
    spawnUnlimitedPurpleConvergence(owner, cx, cy, game) {
      // Prevent duplicate active convergences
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
      this.projectiles.push({
        age: 0,
        hitCooldown: 0,
        hitsDone: 0,
        dead: false,
        ...proj,
      });
    }

    update(fighters, game) {
      if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - 0.048);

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
        a.alpha = (a.life / a.maxLife) * 0.55;
        if (a.life <= 0) this.afterimages.splice(i, 1);
      }

      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life--;
        const t = 1 - r.life / r.maxLife;
        r.r = 8 + (r.maxR - 8) * (1 - Math.pow(1 - t, 3));
        if (r.life <= 0) this.rings.splice(i, 1);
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
            const dist = pr.radius + (isMax ? 55 : 32);
            this.particles.push({
              x: pr.x + Math.cos(ang) * dist,
              y: pr.y + Math.sin(ang) * dist,
              vx: -Math.cos(ang) * (isMax ? 6 : 4.5),
              vy: -Math.sin(ang) * (isMax ? 6 : 4.5),
              size: isMax ? 5 : 4,
              color: Math.random() > 0.35 ? '#38bdf8' : '#e0f2fe',
              life: 11, maxLife: 11, gravity: 0,
            });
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
              x: pr.x - pr.vx * 0.6,
              y: pr.y + (Math.random() - 0.5) * 18,
              vx: -pr.vx * 0.2,
              vy: (Math.random() - 0.5) * 2.5,
              size: 5,
              color: Math.random() > 0.35 ? '#ef4444' : '#fef08a',
              life: 13, maxLife: 13, gravity: 0,
            });
          }
        } else if (pr.kind === 'purple') {
          for (let k = 0; k < 4; k++) {
            this.particles.push({
              x: pr.x + (Math.random() - 0.5) * pr.radius * 1.4,
              y: pr.y + (Math.random() - 0.5) * pr.radius * 1.4,
              vx: -pr.facing * (3 + Math.random() * 5),
              vy: (Math.random() - 0.5) * 4.5,
              size: 5 + Math.random() * 6,
              color: k === 0 ? '#f0abfc' : (k === 1 ? '#9333ea' : '#38bdf8'),
              life: 18, maxLife: 18, gravity: 0,
            });
          }
          if (pr.age % 5 === 0) game.addShake(6);
        } else if (pr.kind === 'purple_converge') {
          const t = pr.age / pr.life;
          pr.convergeDist = Math.max(0, 165 * (1 - t * t));
          if (pr.age % 4 === 0) {
            this.addRing(pr.x, pr.y, 45 + t * 80, t > 0.5 ? '#c084fc' : '#38bdf8', 3, 10);
          }
          if (pr.age >= pr.life) {
            // BUG FIX: Remove converge projectile IMMEDIATELY so it NEVER spawns infinitely!
            this.projectiles.splice(i, 1);
            game.addShake(18);
            this.flash('#e879f9', 0.72);
            this.addRing(pr.x, pr.y, 260, '#a855f7', 12, 26);
            this.addRing(pr.x, pr.y, 190, '#f0abfc', 7, 20);
            this.addRing(pr.x, pr.y, 130, '#ffffff', 5, 16);
            for (let k = 0; k < 8; k++) {
              const ang = (Math.PI * 2 * k) / 8;
              this.addLightningBolt(pr.x, pr.y, pr.x + Math.cos(ang) * 210, pr.y + Math.sin(ang) * 180, '#c084fc', '#ffffff', 8, 22, 34);
            }
            // Balanced single finite Supernova (~200-230 total dmg, finite 32 frames!)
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
          if (pr.age % 6 === 0) {
            game.addShake(8);
            const ang = Math.random() * Math.PI * 2;
            this.addLightningBolt(pr.x, pr.y, pr.x + Math.cos(ang) * pr.radius * 0.95, pr.y + Math.sin(ang) * pr.radius * 0.8, '#e879f9', '#ffffff', 5, 10, 30);
          }
        } else if (pr.kind === 'fuga' || pr.kind === 'fuga_max') {
          for (let k = 0; k < 3; k++) {
            this.particles.push({
              x: pr.x - pr.facing * 16,
              y: pr.y + (Math.random() - 0.5) * 18,
              vx: -pr.facing * (2.5 + Math.random() * 4.5),
              vy: -1 - Math.random() * 2.2,
              size: 5 + Math.random() * 5,
              color: k === 0 ? '#f97316' : (k === 1 ? '#fef08a' : '#dc2626'),
              life: 14, maxLife: 14, gravity: -0.05,
            });
          }
        } else if (pr.kind === 'fuga_pillar') {
          for (let k = 0; k < 5; k++) {
            this.particles.push({
              x: pr.x + (Math.random() - 0.5) * pr.radius * 1.8,
              y: JJK.GROUND_Y - Math.random() * 310,
              vx: (Math.random() - 0.5) * 3.5,
              vy: -6 - Math.random() * 7,
              size: 6 + Math.random() * 7,
              color: k === 0 ? '#18181b' : (k % 2 === 0 ? '#f97316' : '#fef08a'),
              life: 18, maxLife: 18, gravity: -0.06,
            });
          }
        }

        // Collision check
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
                this.addRing(pr.x, pr.y, pr.kind === 'blue_max' ? 145 : 110, '#38bdf8', 7, 18);
                this.spawnHitSparks(pr.x, pr.y, '#38bdf8', 20, true);
              } else if (pr.kind === 'red' || pr.kind === 'red_homing') {
                this.addRing(pr.x, pr.y, pr.kind === 'red_homing' ? 165 : 130, '#ef4444', 9, 22);
                this.spawnHitSparks(pr.x, pr.y, '#ef4444', 24, true);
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
            this.addRing(pr.x, pr.y, 105, '#38bdf8', 6, 16);
          }
          this.projectiles.splice(i, 1);
        }
      }
    }

    spawnFugaPillar(owner, x, facing, game, isMax) {
      game.addShake(isMax ? 18 : 13);
      this.flash('#f97316', isMax ? 0.5 : 0.35);
      this.addRing(x, JJK.GROUND_Y - 20, isMax ? 210 : 155, '#f97316', 10, 24);
      this.addRing(x, JJK.GROUND_Y - 20, isMax ? 145 : 100, '#fef08a', 6, 18);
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

    render(ctx) {
      for (const pl of this.pillars) {
        const alpha = pl.life / pl.maxLife;
        const w = pl.width * (0.65 + 0.35 * alpha);
        ctx.save();
        const grad = ctx.createLinearGradient(pl.x - w, 0, pl.x + w, 0);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(0.28, pl.color);
        grad.addColorStop(0.5, pl.coreColor);
        grad.addColorStop(0.72, pl.color);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = alpha * 0.72;
        ctx.fillStyle = grad;
        ctx.fillRect(pl.x - w, 0, w * 2, JJK.GROUND_Y + 12);
        ctx.restore();
      }

      // High-craft anime dash afterimages (180x180 sprites)
      for (const a of this.afterimages) {
        ctx.save();
        ctx.globalAlpha = a.alpha;
        ctx.translate(Math.round(a.x), Math.round(a.y));
        ctx.scale(a.facing, 1);
        const s = a.scale;
        ctx.filter = a.tint === '#38bdf8' ? 'brightness(1.6) hue-rotate(12deg)' : 'brightness(1.35) saturate(2)';
        ctx.drawImage(a.sprite, -90 * s, -164 * s, 180 * s, 180 * s);
        ctx.restore();
      }
    }

    // Tapered anime crescent slash blade (sharp needle tips, thick glowing center!)
    drawCrescentBlade(ctx, r, thickness, outerCol, innerCol) {
      ctx.beginPath();
      ctx.arc(-thickness * 0.3, 0, r, -1.05, 1.05, false);
      ctx.arc(-thickness * 1.15, 0, r * 0.92, 0.98, -0.98, true);
      ctx.closePath();
      ctx.fillStyle = outerCol;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-thickness * 0.2, 0, r * 0.96, -0.92, 0.92, false);
      ctx.arc(-thickness * 0.72, 0, r * 0.91, 0.86, -0.86, true);
      ctx.closePath();
      ctx.fillStyle = innerCol;
      ctx.fill();
    }

    renderForeground(ctx) {
      for (const pr of this.projectiles) {
        ctx.save();
        if (pr.kind === 'blue' || pr.kind === 'blue_max') {
          const isMax = pr.kind === 'blue_max';
          const R = pr.radius;
          // Deep gravitational singularity + glowing azure aura
          const grad = ctx.createRadialGradient(pr.x, pr.y, 2, pr.x, pr.y, R * 1.75);
          grad.addColorStop(0, '#020617');
          grad.addColorStop(0.18, '#0c4a6e');
          grad.addColorStop(0.34, '#e0f2fe');
          grad.addColorStop(0.55, '#38bdf8');
          grad.addColorStop(0.82, 'rgba(2, 132, 199, 0.45)');
          grad.addColorStop(1, 'rgba(2, 132, 199, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, R * 1.75, 0, Math.PI * 2);
          ctx.fill();
          // Swirling space-distortion energy ribbons
          ctx.translate(pr.x, pr.y);
          ctx.rotate(pr.age * 0.24);
          for (let k = 0; k < 3; k++) {
            ctx.rotate((Math.PI * 2) / 3);
            ctx.strokeStyle = k === 0 ? '#ffffff' : '#7dd3fc';
            ctx.lineWidth = isMax ? 3.5 : 2.5;
            ctx.beginPath();
            ctx.arc(0, 0, R * (0.68 + k * 0.2), 0, Math.PI * 0.95);
            ctx.stroke();
          }
          // Orbiting rubble chunks being crushed inward!
          ctx.fillStyle = '#1e293b';
          for (let k = 0; k < (isMax ? 6 : 4); k++) {
            const a = pr.age * 0.18 + k * 1.5;
            const d = R * (0.9 + 0.35 * Math.sin(pr.age * 0.2 + k));
            ctx.fillRect(Math.cos(a) * d - 3, Math.sin(a) * d - 3, 6, 6);
          }
        } else if (pr.kind === 'red' || pr.kind === 'red_homing') {
          const R = pr.radius;
          const ang = Math.atan2(pr.vy, pr.vx);
          ctx.translate(pr.x, pr.y);
          ctx.rotate(ang);
          const grad = ctx.createRadialGradient(0, 0, 3, 0, 0, R * 1.85);
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.24, '#fef08a');
          grad.addColorStop(0.5, '#ef4444');
          grad.addColorStop(0.78, 'rgba(185, 28, 28, 0.55)');
          grad.addColorStop(1, 'rgba(185, 28, 28, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, R * 1.85, 0, Math.PI * 2);
          ctx.fill();
          // Blazing anime cross lens-flare!
          ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
          ctx.beginPath();
          ctx.ellipse(0, 0, R * 1.5, 3, 0, 0, Math.PI * 2);
          ctx.ellipse(0, 0, 3, R * 1.35, 0, 0, Math.PI * 2);
          ctx.fill();
          // Supersonic Mach shock cones
          ctx.strokeStyle = 'rgba(254, 240, 138, 0.92)';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(-4, 0, R * 1.05, -0.95, 0.95);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(-18, 0, R * 1.4, -0.82, 0.82);
          ctx.stroke();
        } else if (pr.kind === 'purple') {
          const pulse = 1 + Math.sin(pr.age * 0.5) * 0.08;
          const R = pr.radius * pulse;
          const grad = ctx.createRadialGradient(pr.x, pr.y, 10, pr.x, pr.y, R * 1.65);
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.22, '#f5d0fe');
          grad.addColorStop(0.5, '#9333ea');
          grad.addColorStop(0.8, 'rgba(88, 28, 135, 0.72)');
          grad.addColorStop(1, 'rgba(20, 5, 45, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, R * 1.65, 0, Math.PI * 2);
          ctx.fill();
          // Spiraling twin Blue & Red orbiting cores + helix ribbons!
          const bx = pr.x + Math.cos(pr.age * 0.35) * (R * 0.96);
          const by = pr.y + Math.sin(pr.age * 0.35) * (R * 0.72);
          const rx = pr.x - Math.cos(pr.age * 0.35) * (R * 0.96);
          const ry = pr.y - Math.sin(pr.age * 0.35) * (R * 0.72);
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(bx, by, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(rx, ry, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#e879f9';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.ellipse(pr.x, pr.y, R * 1.1, R * 0.42, pr.age * 0.14, 0, Math.PI * 2);
          ctx.stroke();
        } else if (pr.kind === 'purple_converge') {
          const d = pr.convergeDist;
          const drawOrb = (ox, oy, c1, c2) => {
            const g = ctx.createRadialGradient(ox, oy, 6, ox, oy, 64);
            g.addColorStop(0, '#ffffff');
            g.addColorStop(0.38, c1);
            g.addColorStop(1, c2);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(ox, oy, 64, 0, Math.PI * 2);
            ctx.fill();
          };
          drawOrb(pr.x - d, pr.y, '#38bdf8', 'rgba(2,132,199,0)');
          drawOrb(pr.x + d, pr.y, '#ef4444', 'rgba(220,38,38,0)');
          ctx.strokeStyle = '#f0abfc';
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.moveTo(pr.x - d, pr.y);
          ctx.lineTo(pr.x + d, pr.y);
          ctx.stroke();
        } else if (pr.kind === 'purple_supernova') {
          const alpha = Math.min(1, (pr.life - pr.age) / 12);
          const R = pr.radius * (0.86 + 0.14 * Math.sin(pr.age * 0.55));
          const grad = ctx.createRadialGradient(pr.x, pr.y, 16, pr.x, pr.y, R * 1.25);
          grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
          grad.addColorStop(0.28, `rgba(240, 171, 252, ${alpha * 0.95})`);
          grad.addColorStop(0.58, `rgba(147, 51, 234, ${alpha * 0.85})`);
          grad.addColorStop(0.86, `rgba(59, 7, 100, ${alpha * 0.5})`);
          grad.addColorStop(1, 'rgba(15, 5, 35, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, R * 1.25, 0, Math.PI * 2);
          ctx.fill();
          // Tilted anime void shockwave rings
          ctx.strokeStyle = `rgba(245, 208, 254, ${alpha})`;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.ellipse(pr.x, pr.y, R * 1.05, R * 0.35, pr.age * 0.08, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = `rgba(56, 189, 248, ${alpha * 0.82})`;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.ellipse(pr.x, pr.y, R * 0.92, R * 0.3, -pr.age * 0.1, 0, Math.PI * 2);
          ctx.stroke();
        } else if (pr.kind === 'dismantle' || pr.kind === 'dismantle_chant') {
          const isChant = pr.kind === 'dismantle_chant';
          ctx.translate(pr.x, pr.y);
          ctx.rotate(Math.atan2(pr.vy, pr.vx));
          // Sharp tapered anime crescent katana wave!
          this.drawCrescentBlade(ctx, pr.radius * (isChant ? 1.25 : 1.05), isChant ? 22 : 16, isChant ? '#be123c' : '#e11d48', '#ffffff');
        } else if (pr.kind === 'dismantle_net') {
          ctx.translate(pr.x, pr.y);
          const H = 190;
          const W = 54;
          for (let dy = -H; dy <= H; dy += 36) {
            ctx.strokeStyle = '#e11d48';
            ctx.lineWidth = 7;
            ctx.beginPath();
            ctx.moveTo(-W, dy - 18);
            ctx.lineTo(W, dy + 18);
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2.6;
            ctx.stroke();
          }
          for (let dx = -W + 10; dx <= W - 10; dx += 30) {
            ctx.strokeStyle = '#be123c';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.moveTo(dx - 12, -H);
            ctx.lineTo(dx + 12, H);
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2.2;
            ctx.stroke();
          }
        } else if (pr.kind === 'fuga' || pr.kind === 'fuga_max') {
          const s = pr.kind === 'fuga_max' ? 1.38 : 1.05;
          ctx.translate(pr.x, pr.y);
          ctx.scale(pr.facing * s, s);
          const grad = ctx.createLinearGradient(-64, 0, 38, 0);
          grad.addColorStop(0, 'rgba(220, 38, 38, 0)');
          grad.addColorStop(0.42, '#f97316');
          grad.addColorStop(0.84, '#fef08a');
          grad.addColorStop(1, '#ffffff');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(40, 0);
          ctx.lineTo(-56, -20);
          ctx.lineTo(-30, 0);
          ctx.lineTo(-56, 20);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.ellipse(16, 0, 20, 5, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (pr.kind === 'fuga_pillar') {
          const alpha = Math.min(1, (pr.life - pr.age) / 12);
          const w = pr.radius * (1.22 + Math.sin(pr.age * 0.6) * 0.12);
          const grad = ctx.createLinearGradient(pr.x - w, 0, pr.x + w, 0);
          grad.addColorStop(0, 'rgba(185, 28, 28, 0)');
          grad.addColorStop(0.18, `rgba(234, 88, 12, ${0.88 * alpha})`);
          grad.addColorStop(0.5, `rgba(254, 249, 195, ${0.98 * alpha})`);
          grad.addColorStop(0.82, `rgba(234, 88, 12, ${0.88 * alpha})`);
          grad.addColorStop(1, 'rgba(185, 28, 28, 0)');
          ctx.fillStyle = grad;
          ctx.fillRect(pr.x - w, JJK.GROUND_Y - 410, w * 2, 415);
          // Swirling fire vortex rings!
          for (let rIdx = 0; rIdx < 2; rIdx++) {
            const ry = JJK.GROUND_Y - (((pr.age * 16 + rIdx * 170) % 360));
            ctx.strokeStyle = `rgba(254, 215, 170, ${0.82 * alpha})`;
            ctx.lineWidth = 4.5;
            ctx.beginPath();
            ctx.ellipse(pr.x, ry, w * 0.92, 16, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (pr.kind === 'world_slash') {
          const xTop = pr.x - pr.facing * 82;
          const xBot = pr.x + pr.facing * 82;
          ctx.lineCap = 'square';
          ctx.strokeStyle = '#000000';
          ctx.lineWidth = 34;
          ctx.beginPath();
          ctx.moveTo(xTop, pr.y - 290);
          ctx.lineTo(pr.x - pr.facing * 14, pr.y - 44);
          ctx.lineTo(pr.x + pr.facing * 20, pr.y + 44);
          ctx.lineTo(xBot, pr.y + 290);
          ctx.stroke();
          ctx.strokeStyle = '#ff1e42';
          ctx.lineWidth = 15;
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 5;
          ctx.stroke();
        }
        ctx.restore();
      }

      for (const r of this.rings) {
        ctx.save();
        ctx.globalAlpha = r.life / r.maxLife;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.lineWidth;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (const dc of this.dashedCuts) {
        ctx.save();
        ctx.globalAlpha = dc.life / dc.maxLife;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(dc.x0, dc.y0);
        ctx.lineTo(dc.x1, dc.y1);
        ctx.stroke();
        ctx.restore();
      }

      for (const b of this.bolts) {
        ctx.save();
        ctx.globalAlpha = b.life / b.maxLife;
        ctx.lineJoin = 'miter';
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(b.pts[0].x, b.pts[0].y);
        for (let i = 1; i < b.pts.length; i++) ctx.lineTo(b.pts[i].x, b.pts[i].y);
        ctx.strokeStyle = b.color;
        ctx.lineWidth = b.width;
        ctx.stroke();
        ctx.strokeStyle = b.coreColor;
        ctx.lineWidth = Math.max(2, b.width * 0.45);
        ctx.stroke();
        ctx.restore();
      }

      for (const s of this.slashes) {
        ctx.save();
        ctx.globalAlpha = s.life / s.maxLife;
        ctx.lineCap = 'round';
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.width;
        ctx.beginPath();
        ctx.moveTo(s.x0, s.y0);
        ctx.lineTo(s.x1, s.y1);
        ctx.stroke();
        ctx.strokeStyle = s.coreColor;
        ctx.lineWidth = Math.max(1.5, s.width * 0.42);
        ctx.beginPath();
        ctx.moveTo(s.x0, s.y0);
        ctx.lineTo(s.x1, s.y1);
        ctx.stroke();
        ctx.restore();
      }

      for (const p of this.particles) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, p.life / (p.maxLife * 0.45));
        ctx.fillStyle = p.color;
        const sz = Math.round(p.size);
        ctx.fillRect(Math.round(p.x - sz / 2), Math.round(p.y - sz / 2), sz, sz);
        ctx.restore();
      }

      for (const f of this.floatTexts) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, f.life / 12);
        ctx.font = `900 italic ${f.size}px "Microsoft YaHei", sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 4.5;
        ctx.strokeStyle = '#000000';
        ctx.strokeText(f.text, f.x, f.y);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      }
    }
  }

  JJK.VFXManager = VFXManager;
})(window.JJK);
