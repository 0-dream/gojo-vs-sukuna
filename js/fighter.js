window.JJK = window.JJK || {};

(function (JJK) {
  class Fighter {
    constructor(slot, charId, x, facing) {
      this.slot = slot;
      this.charId = charId;
      this.cfg = JJK.ROSTER[charId];
      this.roundsWon = 0;
      this.resetForRound(x, facing);
    }

    resetForRound(x, facing) {
      this.x = x;
      this.y = JJK.GROUND_Y;
      this.vx = 0;
      this.vy = 0;
      this.facing = facing;
      this.onGround = true;
      this.jumpsLeft = 2;

      this.hp = this.cfg.maxHp;
      this.maxHp = this.cfg.maxHp;
      this.guard = JJK.MAX_GUARD;
      this.qi = Math.max(this.qi || 100, 100);
      if (this.qi > JJK.MAX_QI) this.qi = JJK.MAX_QI;

      // Form 2 Awakening state (J+K when Qi == 300)
      this.transformed = false;

      this.state = 'idle'; // idle, run, jump, dash, guard, attack, transform, hitstun, domainStun, ko, win
      this.stateTimer = 0;
      this.animTick = 0;

      // Attack tracking
      this.currentMoveKey = null;
      this.currentMove = null;
      this.moveFrame = 0;
      this.moveHitApplied = false;
      this.moveProjectileFired = false;
      this.queuedChain = null;

      // Forgiving J+K simultaneous press grace buffer
      this.jkGraceTimer = 0;
      this.jkGraceKey = null; // 'attack' or 'jump'

      // Status timers
      this.invulnTimer = 0;
      this.dashCooldown = 0;
      this.uCooldown = 0;
      this.iCooldown = 0;
      this.hitFlashTimer = 0;
      this.guardBrokenTimer = 0;

      // Combo tracking
      this.comboCount = 0;
      this.comboTimer = 0;
      this.comboLabel = '';
    }

    getAttacksTable() {
      return this.transformed ? this.cfg.awakenedAttacks : this.cfg.attacks;
    }

    getMoveLabels() {
      return this.transformed ? this.cfg.awakenedMoves : this.cfg.moves;
    }

    getDisplayName() {
      return this.transformed ? this.cfg.awakenedName : this.cfg.name;
    }

    getMoveSpeed() {
      return this.transformed ? this.cfg.awakenedSpeed : this.cfg.speed;
    }

    getDashSpeed() {
      return this.transformed ? this.cfg.awakenedDashSpeed : this.cfg.dashSpeed;
    }

    addQi(amount) {
      this.qi = Math.min(JJK.MAX_QI, Math.max(0, this.qi + amount));
    }

    canTransform() {
      return !this.transformed && this.qi >= JJK.MAX_QI;
    }

    startTransform(opponent, game) {
      if (!this.canTransform()) return false;
      this.qi = Math.max(0, this.qi - JJK.MAX_QI);
      this.transformed = true;
      this.state = 'transform';
      this.stateTimer = 28;
      this.invulnTimer = 52;
      this.vx = 0;
      this.vy = 0;
      this.currentMove = null;
      this.currentMoveKey = null;
      this.hp = Math.min(this.maxHp, this.hp + 80); // Awakening vitality surge!
      this.guard = JJK.MAX_GUARD;

      // Trigger dramatic BVN Transformation Cut-in & Burst!
      game.triggerCutin(this, this.cfg.transformTitle, this.cfg.transformSub, true);
      game.vfx.spawnTransformBurst(this.x, this.y, this.charId);
      game.addShake(16);

      // Pushback shockwave on close opponent (classic BVN transform wave!)
      if (opponent && opponent.state !== 'ko' && Math.hypot(opponent.x - this.x, opponent.y - this.y) < 175) {
        const pushDir = opponent.x >= this.x ? 1 : -1;
        opponent.receiveHit({
          attacker: this,
          damage: 30,
          chip: 10,
          hitstun: 28,
          blockstun: 14,
          kbX: pushDir * 14,
          kbY: -7.5,
          hitstop: 6,
          unblockable: true,
          sparkColor: this.cfg.themeColor,
          heavy: true,
          moveName: '咒力觉醒冲击',
        }, game);
      }

      game.refreshFighterMeta(this);
      return true;
    }

    getAttackBox(move) {
      const w = move.rangeX || 82;
      const h = move.rangeY || 62;
      const cy = this.y + (move.offsetY || -56);
      const x0 = this.facing > 0 ? this.x + 6 : this.x - 6 - w;
      return { x: x0, y: cy - h / 2, w, h };
    }

    getHurtBox() {
      const h = (this.charId === 'sukuna' && this.transformed) ? 122 : 112;
      return { x: this.x - 25, y: this.y - h, w: 50, h };
    }

    intersects(a, b) {
      return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    }

    getPoseName() {
      if (this.state === 'ko') return 'ko';
      if (this.state === 'win') return 'win';
      if (this.state === 'transform') return 'transform';
      if (this.state === 'hitstun' || this.state === 'domainStun') return 'hit';
      if (this.state === 'guard') return 'guard';
      if (this.state === 'dash') return 'dash';
      if (this.state === 'attack' && this.currentMoveKey) {
        if (this.currentMoveKey === 'airJ') return 'j3';
        if (this.currentMoveKey === 'wu') {
          if (this.charId === 'sukuna' && this.transformed) return 'wu_kamutoke';
          return this.charId === 'gojo' ? 'j3' : 'u';
        }
        return this.currentMoveKey;
      }
      if (!this.onGround) return this.vy < 0 ? 'jump' : 'fall';
      if (this.state === 'run') {
        const idx = Math.floor(this.animTick / 6) % 3;
        return 'run' + idx;
      }
      const idleIdx = Math.floor(this.animTick / 16) % 3;
      return 'idle' + idleIdx;
    }

    startAttack(moveKey, opponent, game) {
      const move = this.getAttacksTable()[moveKey];
      if (!move) return false;
      if (move.qiCost && this.qi < move.qiCost) return false;
      if ((moveKey === 'u' || moveKey === 'wu') && this.uCooldown > 0) return false;
      if ((moveKey === 'i' || moveKey === 'si') && this.iCooldown > 0) return false;

      if (move.qiCost) this.qi -= move.qiCost;
      if (moveKey === 'u' || moveKey === 'wu') this.uCooldown = move.cooldown || 60;
      if (moveKey === 'i' || moveKey === 'si') this.iCooldown = move.cooldown || 45;

      if (opponent) {
        this.facing = opponent.x >= this.x ? 1 : -1;
      }

      this.state = 'attack';
      this.currentMoveKey = moveKey;
      this.currentMove = move;
      this.moveFrame = 0;
      this.moveHitApplied = false;
      this.moveProjectileFired = false;
      this.queuedChain = null;

      if (moveKey === 'j1' || moveKey === 'j2' || moveKey === 'j3') {
        this.vx = this.facing * (moveKey === 'j3' ? 5.6 : 3.4);
      } else if (moveKey === 'wj') {
        this.vx = this.facing * 2.6;
        if (this.onGround) {
          this.vy = -8.8;
          this.onGround = false;
        }
      } else if (move.type === 'infinity_barrier') {
        this.invulnTimer = 28;
        this.vx = 0;
        game.vfx.addFloatText(this.x, this.y - 128, '无下限·不可侵', '#38bdf8', 18);
      } else if (move.type === 'rct_heal_burst') {
        this.invulnTimer = 24;
        this.vx = 0;
        this.hp = Math.min(this.maxHp, this.hp + 120);
        game.vfx.spawnRCTHeal(this.x, this.y);
      } else if (moveKey === 'o' || moveKey === 'wo') {
        this.invulnTimer = 46;
        this.vx = 0;
        game.triggerCutin(this, move.cutinTitle || move.name, move.cutinSub || '', false);
      }

      if (['u', 'wu', 'i', 'si'].includes(moveKey) && move.type !== 'rct_heal_burst' && move.type !== 'infinity_barrier') {
        game.vfx.addFloatText(this.x, this.y - 128, move.name, this.cfg.themeColor, 17);
      }

      return true;
    }

    startDash(dir, game) {
      if (this.dashCooldown > 0) return false;
      if (dir !== 0) this.facing = dir > 0 ? 1 : -1;
      this.state = 'dash';
      this.stateTimer = 11;
      this.dashCooldown = this.transformed ? 16 : 20;
      this.invulnTimer = 9;
      this.vx = this.facing * this.getDashSpeed();
      this.vy = 0;
      this.currentMove = null;
      this.currentMoveKey = null;
      game.vfx.addRing(this.x, this.y - 54, 44, this.cfg.themeColor, 3, 10);
      return true;
    }

    checkTransformTrigger(input, opponent, game) {
      if (!this.canTransform() || game.roundPhase !== 'fight') return false;
      // Direct simultaneous press (both held & at least one just pressed)
      if (input.attackDown && input.jumpDown && (input.attackPressed || input.jumpPressed)) {
        return this.startTransform(opponent, game);
      }
      // 6-frame grace window so pressing J then K (or K then J) within ~100ms triggers smoothly!
      if (this.jkGraceTimer > 0) {
        if ((this.jkGraceKey === 'attack' && input.jumpPressed) ||
            (this.jkGraceKey === 'jump' && input.attackPressed)) {
          this.jkGraceTimer = 0;
          return this.startTransform(opponent, game);
        }
      }
      if (input.attackPressed) {
        this.jkGraceTimer = 6;
        this.jkGraceKey = 'attack';
      } else if (input.jumpPressed) {
        this.jkGraceTimer = 6;
        this.jkGraceKey = 'jump';
      }
      return false;
    }

    update(input, opponent, game) {
      this.animTick++;
      if (this.invulnTimer > 0) this.invulnTimer--;
      if (this.dashCooldown > 0) this.dashCooldown--;
      if (this.uCooldown > 0) this.uCooldown--;
      if (this.iCooldown > 0) this.iCooldown--;
      if (this.hitFlashTimer > 0) this.hitFlashTimer--;
      if (this.guardBrokenTimer > 0) this.guardBrokenTimer--;
      if (this.jkGraceTimer > 0) this.jkGraceTimer--;

      if (this.comboTimer > 0) {
        this.comboTimer--;
        if (this.comboTimer === 0) {
          this.comboCount = 0;
          this.comboLabel = '';
        }
      }

      if (game.roundPhase === 'fight' && this.state !== 'ko') {
        this.addQi(this.transformed ? 0.16 : 0.12);
        if (this.state !== 'guard' && this.guard < JJK.MAX_GUARD) {
          this.guard = Math.min(JJK.MAX_GUARD, this.guard + 0.3);
        }
      }

      if (this.state === 'ko' || this.state === 'win') {
        this.applyPhysics(opponent);
        return;
      }

      if (this.state === 'transform') {
        this.stateTimer--;
        if (this.stateTimer <= 0) {
          this.state = this.onGround ? 'idle' : 'jump';
        }
        this.applyPhysics(opponent);
        return;
      }

      if (this.state === 'hitstun' || this.state === 'domainStun') {
        this.stateTimer--;
        if (this.stateTimer <= 0) {
          this.state = this.onGround ? 'idle' : 'jump';
        }
        this.applyPhysics(opponent);
        return;
      }

      // Allow J+K transform even during first few startup frames of j1/jump!
      if (this.state === 'idle' || this.state === 'run' || this.state === 'jump' ||
          (this.state === 'attack' && this.moveFrame <= 5 && this.currentMoveKey === 'j1')) {
        if (this.checkTransformTrigger(input, opponent, game)) {
          this.applyPhysics(opponent);
          return;
        }
      }

      if (this.state === 'dash') {
        this.stateTimer--;
        if (this.stateTimer % 2 === 0) {
          const spr = JJK.Sprites.getFrame(this.charId, this.transformed, this.getPoseName());
          game.vfx.addAfterimage(spr, this.x, this.y, this.facing, this.cfg.themeColor);
        }
        if (input.attackPressed) {
          this.startAttack(this.onGround ? 'j1' : 'airJ', opponent, game);
        } else if (this.stateTimer <= 0) {
          this.vx *= 0.4;
          this.state = this.onGround ? 'idle' : 'jump';
        }
        this.applyPhysics(opponent);
        return;
      }

      if (this.state === 'attack' && this.currentMove) {
        this.updateAttackState(input, opponent, game);
        this.applyPhysics(opponent);
        return;
      }

      // ==================== NEUTRAL INPUTS ====================
      if (game.roundPhase !== 'fight') {
        this.vx *= 0.78;
        this.state = 'idle';
        this.applyPhysics(opponent);
        return;
      }

      if (input.down && this.onGround && this.guardBrokenTimer <= 0 && !input.specialPressed && !input.dashPressed) {
        this.state = 'guard';
        this.vx *= 0.7;
        if (opponent) this.facing = opponent.x >= this.x ? 1 : -1;
        this.applyPhysics(opponent);
        return;
      }

      if (input.ultPressed) {
        const key = input.up ? 'wo' : 'o';
        if (this.startAttack(key, opponent, game)) {
          this.applyPhysics(opponent);
          return;
        }
      }

      if (input.specialPressed) {
        const key = input.down ? 'si' : 'i';
        if (this.startAttack(key, opponent, game)) {
          this.applyPhysics(opponent);
          return;
        }
      }

      if (input.rangedPressed) {
        const key = input.up ? 'wu' : 'u';
        if (this.startAttack(key, opponent, game)) {
          this.applyPhysics(opponent);
          return;
        }
      }

      if (input.dashPressed) {
        const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        if (this.startDash(dir, game)) {
          this.applyPhysics(opponent);
          return;
        }
      }

      if (input.attackPressed) {
        const key = !this.onGround ? 'airJ' : (input.up ? 'wj' : 'j1');
        if (this.startAttack(key, opponent, game)) {
          this.applyPhysics(opponent);
          return;
        }
      }

      if (input.jumpPressed && this.jumpsLeft > 0) {
        this.vy = this.cfg.jumpPower;
        this.onGround = false;
        this.jumpsLeft--;
        this.state = 'jump';
        game.vfx.addRing(this.x, this.y - 6, 32, '#e2e8f0', 2, 10);
      }

      const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (moveDir !== 0) {
        this.vx = moveDir * this.getMoveSpeed();
        this.facing = moveDir;
        if (this.onGround) this.state = 'run';
      } else {
        this.vx *= 0.72;
        if (Math.abs(this.vx) < 0.3) this.vx = 0;
        if (this.onGround) this.state = 'idle';
      }

      this.applyPhysics(opponent);
    }

    updateAttackState(input, opponent, game) {
      const mv = this.currentMove;
      const key = this.currentMoveKey;
      this.moveFrame++;

      if (mv.canChain && input.attackPressed && this.moveFrame >= mv.startup) {
        this.queuedChain = mv.canChain;
      }

      // BVN Hit-Confirm Cancel into Dash / Specials / Ultimates!
      if (this.moveHitApplied && ['j1', 'j2', 'j3', 'wj'].includes(key)) {
        if (input.dashPressed) {
          const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
          if (this.startDash(dir || this.facing, game)) return;
        }
        if (input.rangedPressed && this.uCooldown <= 0) {
          if (this.startAttack(input.up ? 'wu' : 'u', opponent, game)) return;
        }
        if (input.specialPressed && this.iCooldown <= 0 && this.qi >= 100) {
          if (this.startAttack(input.down ? 'si' : 'i', opponent, game)) return;
        }
        if (input.ultPressed && this.qi >= 300) {
          if (this.startAttack(input.up ? 'wo' : 'o', opponent, game)) return;
        }
      }

      // Special movement / state behaviors
      if (mv.type === 'teleport_strike' || mv.type === 'teleport_strike_max') {
        const isMax = mv.type === 'teleport_strike_max';
        if (this.moveFrame === mv.startup - 2 && opponent) {
          const spr = JJK.Sprites.getFrame(this.charId, this.transformed, 'dash');
          game.vfx.addAfterimage(spr, this.x, this.y, this.facing, '#38bdf8');
          if (isMax) {
            // Multiple Shinjuku high-speed afterimage decoys!
            game.vfx.addAfterimage(spr, opponent.x + opponent.facing * 64, opponent.y, -opponent.facing, '#7dd3fc');
            game.vfx.addAfterimage(spr, opponent.x, opponent.y - 72, this.facing, '#38bdf8');
          }
          game.vfx.addRing(this.x, this.y - 54, 52, '#38bdf8', 3, 12);
          const behindDir = opponent.facing;
          this.x = Math.max(50, Math.min(JJK.STAGE_W - 50, opponent.x - behindDir * 58));
          this.y = Math.min(opponent.y - 44, JJK.GROUND_Y - 44);
          this.onGround = false;
          this.facing = opponent.x >= this.x ? 1 : -1;
          this.vx = this.facing * (isMax ? 5.8 : 4.2);
          this.vy = 2.5;
          game.vfx.addRing(this.x, this.y - 54, 58, '#38bdf8', 4, 14);
        }
      } else if (mv.type === 'rush_cleave' || mv.type === 'rush_cleave_max') {
        const isMax = mv.type === 'rush_cleave_max';
        if (this.moveFrame >= mv.startup && this.moveFrame < mv.startup + mv.active) {
          this.vx = this.facing * (isMax ? 17.5 : 14.8);
          if (this.moveFrame % 2 === 0) {
            const spr = JJK.Sprites.getFrame(this.charId, this.transformed, 'i');
            game.vfx.addAfterimage(spr, this.x, this.y, this.facing, '#f43f5e');
          }
          if (!this.moveHitApplied && opponent && opponent.state !== 'ko') {
            if (Math.abs(opponent.x - this.x) < 82 && Math.abs(opponent.y - this.y) < 92) {
              this.moveHitApplied = true;
              this.vx = 0;
              game.vfx.spawnCleaveLattice(opponent.x, opponent.y - 58, isMax);
              game.addShake(isMax ? 14 : 10);
              opponent.receiveHit({
                attacker: this,
                damage: isMax ? 155 : 118,
                chip: isMax ? 48 : 34,
                hitstun: isMax ? 42 : 36,
                blockstun: 22,
                kbX: this.facing * (isMax ? 11.5 : 9.5),
                kbY: -6.8,
                hitstop: isMax ? 12 : 10,
                guardDamage: isMax ? 100 : 58,
                sparkColor: '#f43f5e',
                heavy: true,
                moveName: isMax ? '四手「捌」·绝命撕裂' : '斩击「捌」',
              }, game);
            }
          }
        }
      } else if (mv.type === 'infinity_barrier' || mv.type === 'rct_heal_burst') {
        const isHeal = mv.type === 'rct_heal_burst';
        if (this.moveFrame === mv.startup) {
          const col = isHeal ? '#34d399' : '#38bdf8';
          game.vfx.addRing(this.x, this.y - 54, 145, col, 7, 20);
          game.vfx.addRing(this.x, this.y - 54, 96, '#ffffff', 4, 16);
        }
        if (this.moveFrame >= mv.startup && this.moveFrame <= mv.startup + 12 && !this.moveHitApplied && opponent) {
          if (Math.hypot(opponent.x - this.x, opponent.y - this.y) < 146) {
            this.moveHitApplied = true;
            const pushDir = opponent.x >= this.x ? 1 : -1;
            opponent.receiveHit({
              attacker: this,
              damage: mv.damage,
              chip: mv.chip,
              hitstun: mv.hitstun,
              blockstun: mv.blockstun,
              kbX: pushDir * mv.kbX,
              kbY: mv.kbY,
              hitstop: mv.hitstop,
              sparkColor: isHeal ? '#34d399' : '#38bdf8',
              heavy: true,
              moveName: mv.name,
            }, game);
          }
        }
      } else if (this.moveFrame === mv.startup && !this.moveProjectileFired && mv.type) {
        this.moveProjectileFired = true;
        this.fireSpecialEffect(mv, opponent, game);
      }

      // Standard melee hitbox check
      if (!mv.type || mv.type === 'teleport_strike' || mv.type === 'teleport_strike_max') {
        if (!this.moveHitApplied && this.moveFrame >= mv.startup && this.moveFrame < mv.startup + mv.active && opponent && opponent.state !== 'ko') {
          const atkBox = this.getAttackBox(mv);
          const hurtBox = opponent.getHurtBox();
          if (this.intersects(atkBox, hurtBox)) {
            this.moveHitApplied = true;
            let dmg = mv.damage;
            let isBlackFlash = false;
            if (mv.blackFlashChance && Math.random() < mv.blackFlashChance) {
              isBlackFlash = true;
              dmg = Math.round(dmg * 1.65);
            }
            this.addQi(mv.qiGain || 11);
            opponent.receiveHit({
              attacker: this,
              damage: dmg,
              chip: mv.chip || 5,
              hitstun: mv.hitstun || 20,
              blockstun: mv.blockstun || 10,
              kbX: this.facing * (mv.kbX || 4),
              kbY: mv.kbY || -2,
              hitstop: isBlackFlash ? 14 : (mv.hitstop || 5),
              sparkColor: this.cfg.themeColor,
              heavy: !!mv.heavy || isBlackFlash,
              blackFlash: isBlackFlash,
              moveName: mv.name,
            }, game);
          }
        }
      }

      if (this.onGround && mv.type !== 'rush_cleave' && mv.type !== 'rush_cleave_max') {
        this.vx *= 0.8;
      }

      if (this.queuedChain && this.moveFrame >= mv.startup + mv.active + 1) {
        const next = this.queuedChain;
        this.queuedChain = null;
        this.startAttack(next, opponent, game);
        return;
      }

      const total = mv.startup + mv.active + mv.recovery;
      if (this.moveFrame >= total) {
        this.currentMove = null;
        this.currentMoveKey = null;
        this.state = this.onGround ? 'idle' : 'jump';
      }
    }

    fireSpecialEffect(mv, opponent, game) {
      const sx = this.x + this.facing * 46;
      const sy = this.y - 58;
      const vfx = game.vfx;

      switch (mv.type) {
        case 'projectile_blue':
          this.addQi(mv.qiGain || 12);
          vfx.spawnProjectile({
            kind: 'blue',
            owner: this,
            x: sx, y: sy,
            vx: this.facing * 8.4, vy: 0,
            facing: this.facing,
            radius: 34,
            damage: 22, chip: 4, hitstun: 20, blockstun: 10,
            kbX: 1.2, kbY: -2.2, hitstop: 3,
            multiHitInterval: 9, maxHits: 4, life: 74,
            sparkColor: '#38bdf8', moveName: '术式顺转「苍」',
          });
          break;

        case 'projectile_blue_max':
          this.addQi(mv.qiGain || 15);
          vfx.addRing(sx, sy, 85, '#38bdf8', 5, 16);
          vfx.spawnProjectile({
            kind: 'blue_max',
            owner: this,
            x: sx, y: sy - 8,
            vx: this.facing * 7.2, vy: 0,
            facing: this.facing,
            radius: 48,
            damage: 26, chip: 6, hitstun: 22, blockstun: 12,
            kbX: 1.0, kbY: -2.4, hitstop: 3,
            multiHitInterval: 8, maxHits: 6, life: 96,
            sparkColor: '#7dd3fc', heavy: true, moveName: '苍·最大输出',
          });
          break;

        case 'projectile_red':
          game.addShake(10);
          vfx.addRing(sx, sy, 68, '#ef4444', 5, 14);
          vfx.spawnProjectile({
            kind: 'red',
            owner: this,
            x: sx, y: sy,
            vx: this.facing * 18.0, vy: 0,
            facing: this.facing,
            radius: 30,
            damage: 115, chip: 22, hitstun: 36, blockstun: 18,
            kbX: 17.5, kbY: -7.5, hitstop: 10,
            maxHits: 1, life: 62,
            sparkColor: '#ef4444', heavy: true, moveName: '术式反转「赫」',
          });
          break;

        case 'projectile_red_homing':
          // Shinjuku Curved Homing Red! Fires upward-forward then curves right back into the foe!
          game.addShake(11);
          vfx.addRing(sx, sy, 76, '#ef4444', 6, 16);
          vfx.spawnProjectile({
            kind: 'red_homing',
            owner: this,
            x: sx, y: sy - 10,
            vx: this.facing * 14.0, vy: -7.5,
            facing: this.facing,
            radius: 34,
            damage: 138, chip: 28, hitstun: 40, blockstun: 20,
            kbX: 18.5, kbY: -8.5, hitstop: 12,
            maxHits: 1, life: 74,
            sparkColor: '#ef4444', heavy: true, moveName: '回旋·术式反转「赫」',
          });
          break;

        case 'ult_purple':
          game.addShake(16);
          vfx.flash('#a855f7', 0.55);
          vfx.addRing(sx - 18, sy, 88, '#38bdf8', 6, 18);
          vfx.addRing(sx + 18, sy, 88, '#ef4444', 6, 18);
          vfx.addRing(sx, sy, 155, '#a855f7', 9, 24);
          vfx.spawnProjectile({
            kind: 'purple',
            owner: this,
            x: sx + this.facing * 26, y: sy - 4,
            vx: this.facing * 11.8, vy: 0,
            facing: this.facing,
            radius: 78,
            damage: 44, chip: 12, hitstun: 34, blockstun: 18,
            kbX: 8.5, kbY: -5.5, hitstop: 5,
            multiHitInterval: 6, maxHits: 6, pierce: true, life: 96,
            sparkColor: '#c084fc', heavy: true, moveName: '虚式「茈」',
          });
          break;

        case 'ult_purple_unlimited': {
          // Shinjuku Climax: Blue + Red converge midair near the enemy and detonate into a Supernova!
          const targetX = opponent
            ? Math.max(140, Math.min(JJK.STAGE_W - 140, (this.x + opponent.x) * 0.5 + this.facing * 50))
            : sx + this.facing * 180;
          vfx.spawnUnlimitedPurpleConvergence(this, targetX, JJK.GROUND_Y - 125, game);
          break;
        }

        case 'domain_void_short':
          game.activateDomain('void', this, false);
          break;

        case 'domain_void_full':
          game.activateDomain('void', this, true);
          break;

        case 'projectile_dismantle':
          this.addQi(mv.qiGain || 12);
          for (let k = 0; k < 2; k++) {
            vfx.spawnProjectile({
              kind: 'dismantle',
              owner: this,
              x: sx + this.facing * (k * 30),
              y: sy + (k === 0 ? -14 : 14),
              vx: this.facing * 16.0, vy: 0,
              facing: this.facing,
              radius: 26,
              damage: 34, chip: 6, hitstun: 20, blockstun: 10,
              kbX: 4.5, kbY: -2.2, hitstop: 4,
              maxHits: 1, life: 48,
              sparkColor: '#f43f5e', moveName: '斩击「解」',
            });
          }
          break;

        case 'projectile_dismantle_chant':
          // Heian Form 2: 3 huge chanted crescent slashes!
          this.addQi(mv.qiGain || 14);
          vfx.addRing(sx, sy, 68, '#ff1e42', 4, 12);
          [-18, 0, 18].forEach((oy, idx) => {
            vfx.spawnProjectile({
              kind: 'dismantle_chant',
              owner: this,
              x: sx + this.facing * (idx * 26),
              y: sy + oy,
              vx: this.facing * 18.5, vy: oy * 0.06,
              facing: this.facing,
              radius: 34,
              damage: 38, chip: 9, hitstun: 22, blockstun: 12,
              kbX: 5.5, kbY: -2.8, hitstop: 4,
              maxHits: 1, life: 54,
              sparkColor: '#ff1e42', heavy: true, moveName: '咏唱强化「解」',
            });
          });
          break;

        case 'projectile_dismantle_air':
          this.addQi(mv.qiGain || 12);
          [-0.45, -0.78, -1.1].forEach((ang) => {
            vfx.spawnProjectile({
              kind: 'dismantle',
              owner: this,
              x: sx, y: sy - 10,
              vx: Math.cos(ang) * 15.0 * this.facing,
              vy: Math.sin(ang) * 15.0,
              facing: this.facing,
              radius: 25,
              damage: 32, chip: 5, hitstun: 22, blockstun: 10,
              kbX: 4.2, kbY: -5.2, hitstop: 4,
              maxHits: 1, life: 44,
              sparkColor: '#f43f5e', moveName: '对空「解」',
            });
          });
          break;

        case 'kamutoke_lightning': {
          // Heian Form 2: Kamutoke sky lightning directly over opponent!
          this.addQi(mv.qiGain || 15);
          const tx = opponent ? opponent.x : (this.x + this.facing * 240);
          vfx.spawnKamutokeLightning(this, tx, game);
          break;
        }

        case 'projectile_fuga':
        case 'projectile_fuga_max': {
          const isMax = mv.type === 'projectile_fuga_max';
          game.addShake(isMax ? 12 : 8);
          vfx.addRing(sx, sy, isMax ? 84 : 62, '#f97316', 6, 16);
          vfx.spawnProjectile({
            kind: isMax ? 'fuga_max' : 'fuga',
            owner: this,
            x: sx, y: sy,
            vx: this.facing * (isMax ? 19.0 : 16.5), vy: 0,
            facing: this.facing,
            radius: isMax ? 36 : 28,
            damage: isMax ? 46 : 36, chip: 10, hitstun: 24, blockstun: 12,
            kbX: 4, kbY: -3, hitstop: 5,
            maxHits: 1, life: 44,
            sparkColor: '#f97316', heavy: true,
            moveName: isMax ? '灶「开」·热压大爆炎' : '灶「开」',
          });
          break;
        }

        case 'domain_shrine':
          game.activateDomain('shrine', this, false);
          break;

        case 'domain_shrine_full':
          game.activateDomain('shrine', this, true);
          break;

        case 'ult_dismantle_net':
          // Giant Waffle Dismantle Grid!
          game.addShake(15);
          vfx.flash('#f43f5e', 0.5);
          vfx.spawnProjectile({
            kind: 'dismantle_net',
            owner: this,
            x: sx + this.facing * 32,
            y: JJK.GROUND_Y - 120,
            vx: this.facing * 15.5, vy: 0,
            facing: this.facing,
            radius: 56,
            damage: 58, chip: 18, hitstun: 34, blockstun: 18,
            kbX: 11, kbY: -6.5, hitstop: 6,
            multiHitInterval: 7, maxHits: 4, pierce: true, life: 56,
            sparkColor: '#f43f5e', heavy: true, moveName: '解·巨型斩击网',
          });
          break;

        case 'ult_world_slash':
          // Heian Form 2 Unblockable World Cutting Slash!
          game.addShake(20);
          vfx.flash('#ff1e42', 0.65);
          vfx.addSlashLine(this.x - 220, this.y - 280, this.x + this.facing * 560, this.y + 190, '#ff1e42', '#000000', 18, 24);
          vfx.spawnProjectile({
            kind: 'world_slash',
            owner: this,
            x: sx + this.facing * 24, y: sy - 10,
            vx: this.facing * 25, vy: 0,
            facing: this.facing,
            radius: 74,
            damage: 285, chip: 285, hitstun: 48, blockstun: 24,
            kbX: 19, kbY: -9.5, hitstop: 15,
            unblockable: true, maxHits: 1, pierce: true, life: 48,
            sparkColor: '#ff1e42', heavy: true, moveName: '扩展术式「世界斩」',
          });
          break;
      }
    }

    receiveHit(hit, game) {
      if (this.state === 'ko' || this.invulnTimer > 0) return;

      const attacker = hit.attacker;
      const hitX = this.x;
      const hitY = this.y - 56;

      const isFacingAttacker = !attacker || (this.facing === 1 ? attacker.x >= this.x - 14 : attacker.x <= this.x + 14);
      const blocked = this.state === 'guard' && isFacingAttacker && !hit.unblockable;

      if (blocked) {
        const guardCost = hit.guardDamage || Math.max(12, Math.round(hit.damage * 0.35));
        this.guard = Math.max(0, this.guard - guardCost);
        this.hp = Math.max(1, this.hp - (hit.chip || 5));
        this.vx = (hit.kbX || 0) * 0.45;
        this.addQi(6);
        game.vfx.spawnHitSparks(hitX + this.facing * 18, hitY, '#94a3b8', 8, false);
        game.hitstop = Math.max(game.hitstop, Math.round((hit.hitstop || 4) * 0.6));

        if (this.guard <= 0) {
          this.guard = 0;
          this.guardBrokenTimer = 120;
          this.state = 'hitstun';
          this.stateTimer = 48;
          game.vfx.addFloatText(this.x, this.y - 124, '破 防 !!', '#fde047', 24);
          game.vfx.addRing(hitX, hitY, 85, '#fde047', 6, 16);
          game.addShake(9);
        }
        return;
      }

      const comboN = attacker ? attacker.comboCount : 0;
      const scale = Math.max(0.45, 1 - comboN * 0.055);
      const finalDmg = Math.max(4, Math.round(hit.damage * scale));

      this.hp = Math.max(0, this.hp - finalDmg);
      this.hitFlashTimer = 8;
      this.addQi(Math.min(20, Math.round(finalDmg * 0.24)));
      this.currentMove = null;
      this.currentMoveKey = null;

      if (attacker) {
        attacker.comboCount++;
        attacker.comboTimer = 88;
        attacker.comboLabel = hit.blackFlash ? '黑闪暴击!!' : (hit.moveName || '');
      }

      if (hit.blackFlash) {
        game.vfx.spawnBlackFlash(hitX, hitY);
        game.addShake(15);
      } else {
        game.vfx.spawnHitSparks(hitX, hitY, hit.sparkColor || '#fde047', hit.heavy ? 18 : 10, !!hit.heavy);
        if (hit.heavy) game.addShake(8);
      }

      game.hitstop = Math.max(game.hitstop, hit.hitstop || 5);

      if (this.hp <= 0) {
        this.state = 'ko';
        this.vx = (hit.kbX || (attacker ? attacker.facing * 8 : 8)) * 1.15;
        this.vy = -8.5;
        this.onGround = false;
        game.onFighterKO(this, attacker);
        return;
      }

      this.state = hit.domainStun ? 'domainStun' : 'hitstun';
      this.stateTimer = hit.hitstun || 20;
      this.vx = hit.kbX || 0;
      if (hit.kbY && (hit.kbY < -3 || !this.onGround)) {
        this.vy = hit.kbY;
        this.onGround = false;
      }
    }

    applyPhysics(opponent) {
      if (!this.onGround) this.vy += JJK.GRAVITY;

      this.x += this.vx;
      this.y += this.vy;

      if (this.y >= JJK.GROUND_Y) {
        this.y = JJK.GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        this.jumpsLeft = 2;
        if (this.state === 'jump') this.state = 'idle';
        if (this.state === 'hitstun' || this.state === 'ko') this.vx *= 0.82;
      }

      if (this.x < 36) {
        this.x = 36;
        if (this.vx < 0) this.vx = 0;
      } else if (this.x > JJK.STAGE_W - 36) {
        this.x = JJK.STAGE_W - 36;
        if (this.vx > 0) this.vx = 0;
      }

      if (opponent && this.state !== 'dash' && opponent.state !== 'dash' && this.state !== 'ko' && opponent.state !== 'ko') {
        const dx = this.x - opponent.x;
        const dy = Math.abs(this.y - opponent.y);
        if (Math.abs(dx) < 44 && dy < 72) {
          const push = (44 - Math.abs(dx)) * 0.25;
          const dir = dx >= 0 ? 1 : -1;
          this.x = Math.max(36, Math.min(JJK.STAGE_W - 36, this.x + dir * push));
        }
      }
    }

    render(ctx) {
      const pose = this.getPoseName();
      const sprite = JJK.Sprites.getFrame(this.charId, this.transformed, pose);
      // Draw crisp 180x180 cel-shaded anime BVN sprite
      const scale = (this.charId === 'sukuna' && this.transformed) ? 0.98 : 0.92;

      // Ground shadow
      const shadowScale = Math.max(0.35, 1 - (JJK.GROUND_Y - this.y) / 280);
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
      ctx.beginPath();
      ctx.ellipse(this.x, JJK.GROUND_Y + 3, 32 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Continuous Awakening Aura (Form 2!) or MAX Qi Glow!
      if ((this.transformed || this.qi >= JJK.MAX_QI) && this.state !== 'ko') {
        ctx.save();
        const pulse = (this.transformed ? 0.3 : 0.2) + 0.14 * Math.sin(this.animTick * 0.22);
        const R = this.transformed ? 78 : 66;
        const grad = ctx.createRadialGradient(this.x, this.y - 58, 8, this.x, this.y - 58, R);
        grad.addColorStop(0, this.charId === 'gojo'
          ? `rgba(56, 189, 248, ${pulse})`
          : `rgba(244, 63, 94, ${pulse})`);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(this.x, this.y - 58, R, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Unlimited Void sensory-overload halo if domainStunned
      if (this.state === 'domainStun') {
        ctx.save();
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.9)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(this.x, this.y - 72, 44, 16, Math.sin(this.animTick * 0.1) * 0.22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw high-craft 180x180 BVN anime sprite
      ctx.save();
      ctx.translate(Math.round(this.x), Math.round(this.y));
      ctx.scale(this.facing, 1);
      ctx.imageSmoothingEnabled = true;
      if (this.hitFlashTimer > 0 && this.hitFlashTimer % 2 === 0) {
        ctx.filter = 'brightness(2.2) contrast(1.3)';
      } else if (this.invulnTimer > 0 && this.state !== 'dash' && this.invulnTimer % 4 < 2) {
        ctx.globalAlpha = 0.74;
      }
      ctx.drawImage(sprite, -90 * scale, -164 * scale, 180 * scale, 180 * scale);
      ctx.restore();

      // Overhead 1P / 2P marker
      if (this.state !== 'ko') {
        ctx.save();
        ctx.fillStyle = this.transformed ? '#fde047' : (this.slot === 1 ? '#38bdf8' : '#fb7185');
        const iy = this.y - ((this.charId === 'sukuna' && this.transformed) ? 142 : 132);
        ctx.beginPath();
        ctx.moveTo(this.x - 6, iy - 7);
        ctx.lineTo(this.x + 6, iy - 7);
        ctx.lineTo(this.x, iy);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
  }

  JJK.Fighter = Fighter;
})(window.JJK);
