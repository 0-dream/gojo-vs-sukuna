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

      // Status timers & smooth animation state
      this.invulnTimer = 0;
      this.dashCooldown = 0;
      this.uCooldown = 0;
      this.iCooldown = 0;
      this.hitFlashTimer = 0;
      this.guardBrokenTimer = 0;
      this.landTimer = 0;
      this.jumpStretchTimer = 0;
      this.bounced = false;

      // Smoothed motion curves (eliminates stiff snaps!)
      this.visScaleX = 1;
      this.visScaleY = 1;
      this.visRot = 0;
      this.visOffX = 0;
      this.visOffY = 0;

      // Combo tracking
      this.comboCount = 0;
      this.comboDamage = 0;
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
        game.addToast(this, move.name);
      } else if (move.type === 'infinity_barrier' || move.type === 'rct_heal_burst') {
        game.addToast(this, move.name);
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

      if (this.landTimer > 0) this.landTimer--;
      if (this.jumpStretchTimer > 0) this.jumpStretchTimer--;

      if (this.comboTimer > 0) {
        this.comboTimer--;
        if (this.comboTimer === 0) {
          this.comboCount = 0;
          this.comboDamage = 0;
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
        this.applyPhysics(opponent, game);
        return;
      }

      if (this.state === 'transform') {
        this.stateTimer--;
        if (this.stateTimer <= 0) {
          this.state = this.onGround ? 'idle' : 'jump';
        }
        this.applyPhysics(opponent, game);
        return;
      }

      if (this.state === 'hitstun' || this.state === 'domainStun') {
        // BVN / tide-vs-forge Burst Escape: press L (Dash) with 1 Qi bar while getting hit!
        if (this.state === 'hitstun' && input.dashPressed && this.qi >= 100 && opponent && game.roundPhase === 'fight') {
          this.qi -= 100;
          const sheet = JJK.Sprites.getSpriteSheet(this.charId, this.transformed);
          game.vfx.addAfterimage(sheet, 1, this.x, this.y, this.facing, this.cfg.themeColor, this.getSpriteScale());
          game.vfx.addRing(this.x, this.y - 58, 72, '#ffffff', 5, 14);
          this.x = Math.max(52, Math.min(JJK.STAGE_W - 52, opponent.x - opponent.facing * 72));
          this.y = JJK.GROUND_Y;
          this.vx = 0;
          this.vy = 0;
          this.onGround = true;
          this.invulnTimer = 28;
          this.state = 'idle';
          this.facing = opponent.x >= this.x ? 1 : -1;
          game.vfx.addRing(this.x, this.y - 58, 64, this.cfg.themeColor, 4, 14);
          game.addToast(this, '瞬步·脱身');
          this.applyPhysics(opponent, game);
          return;
        }
        this.stateTimer--;
        if (this.stateTimer <= 0) {
          this.state = this.onGround ? 'idle' : 'jump';
          this.bounced = false;
        }
        this.applyPhysics(opponent, game);
        return;
      }

      // Allow J+K transform even during first few startup frames of j1/jump!
      if (this.state === 'idle' || this.state === 'run' || this.state === 'jump' ||
          (this.state === 'attack' && this.moveFrame <= 5 && this.currentMoveKey === 'j1')) {
        if (this.checkTransformTrigger(input, opponent, game)) {
          this.applyPhysics(opponent, game);
          return;
        }
      }

      if (this.state === 'dash') {
        this.stateTimer--;
        if (this.stateTimer % 2 === 0) {
          const sheet = JJK.Sprites.getSpriteSheet(this.charId, this.transformed);
          const frameIdx = JJK.Sprites.getPoseFrameIndex(this.getPoseName());
          const sprScale = (this.charId === 'sukuna' && this.transformed) ? 0.82 : 0.76;
          game.vfx.addAfterimage(sheet, frameIdx, this.x, this.y, this.facing, this.cfg.themeColor, sprScale);
        }
        if (input.attackPressed) {
          this.startAttack(this.onGround ? 'j1' : 'airJ', opponent, game);
        } else if (this.stateTimer <= 0) {
          this.vx *= 0.4;
          this.state = this.onGround ? 'idle' : 'jump';
        }
        this.applyPhysics(opponent, game);
        return;
      }

      if (this.state === 'attack' && this.currentMove) {
        this.updateAttackState(input, opponent, game);
        this.applyPhysics(opponent, game);
        return;
      }

      // ==================== NEUTRAL INPUTS ====================
      if (game.roundPhase !== 'fight') {
        this.vx *= 0.78;
        this.state = 'idle';
        this.applyPhysics(opponent, game);
        return;
      }

      if (input.down && this.onGround && this.guardBrokenTimer <= 0 && !input.specialPressed && !input.dashPressed) {
        this.state = 'guard';
        this.vx *= 0.7;
        if (opponent) this.facing = opponent.x >= this.x ? 1 : -1;
        this.applyPhysics(opponent, game);
        return;
      }

      if (input.ultPressed) {
        const key = input.up ? 'wo' : 'o';
        if (this.startAttack(key, opponent, game)) {
          this.applyPhysics(opponent, game);
          return;
        }
      }

      if (input.specialPressed) {
        const key = input.down ? 'si' : 'i';
        if (this.startAttack(key, opponent, game)) {
          this.applyPhysics(opponent, game);
          return;
        }
      }

      if (input.rangedPressed) {
        const key = input.up ? 'wu' : 'u';
        if (this.startAttack(key, opponent, game)) {
          this.applyPhysics(opponent, game);
          return;
        }
      }

      if (input.dashPressed) {
        const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        if (this.startDash(dir, game)) {
          this.applyPhysics(opponent, game);
          return;
        }
      }

      if (input.attackPressed) {
        const key = !this.onGround ? 'airJ' : (input.up ? 'wj' : 'j1');
        if (this.startAttack(key, opponent, game)) {
          this.applyPhysics(opponent, game);
          return;
        }
      }

      if (input.jumpPressed && this.jumpsLeft > 0) {
        this.vy = this.cfg.jumpPower;
        this.onGround = false;
        this.jumpsLeft--;
        this.jumpStretchTimer = 8;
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

      this.applyPhysics(opponent, game);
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
        // Jump-chase follow-up right after landing W+J launcher!
        if (key === 'wj' && input.jumpPressed && opponent && !opponent.onGround) {
          this.currentMove = null;
          this.currentMoveKey = null;
          this.facing = opponent.x >= this.x ? 1 : -1;
          this.vx = Math.max(-7, Math.min(7, (opponent.x - this.facing * 42 - this.x) / 10));
          this.vy = Math.max(-14, Math.min(-7, opponent.vy - 2.5));
          this.onGround = false;
          this.jumpStretchTimer = 8;
          this.state = 'jump';
          const sheet = JJK.Sprites.getSpriteSheet(this.charId, this.transformed);
          game.vfx.addAfterimage(sheet, 5, this.x, this.y, this.facing, this.cfg.themeColor, this.getSpriteScale());
          game.vfx.addRing(this.x, this.y - 30, 42, this.cfg.themeColor, 3, 10);
          return;
        }
      }

      // Special movement / state behaviors
      if (mv.type === 'teleport_strike' || mv.type === 'teleport_strike_max') {
        const isMax = mv.type === 'teleport_strike_max';
        if (this.moveFrame === mv.startup - 2 && opponent) {
          const sheet = JJK.Sprites.getSpriteSheet(this.charId, this.transformed);
          const frameIdx = JJK.Sprites.getPoseFrameIndex('dash');
          const sprScale = (this.charId === 'sukuna' && this.transformed) ? 0.82 : 0.76;
          game.vfx.addAfterimage(sheet, frameIdx, this.x, this.y, this.facing, '#38bdf8', sprScale);
          if (isMax) {
            // Multiple Shinjuku high-speed afterimage decoys!
            game.vfx.addAfterimage(sheet, frameIdx, opponent.x + opponent.facing * 64, opponent.y, -opponent.facing, '#7dd3fc', sprScale);
            game.vfx.addAfterimage(sheet, frameIdx, opponent.x, opponent.y - 72, this.facing, '#38bdf8', sprScale);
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
            const sheet = JJK.Sprites.getSpriteSheet(this.charId, this.transformed);
            const frameIdx = JJK.Sprites.getPoseFrameIndex('i');
            const sprScale = (this.charId === 'sukuna' && this.transformed) ? 0.82 : 0.76;
            game.vfx.addAfterimage(sheet, frameIdx, this.x, this.y, this.facing, '#f43f5e', sprScale);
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
        const chipDmg = hit.chip || 5;
        this.guard = Math.max(0, this.guard - guardCost);
        this.hp = Math.max(1, this.hp - chipDmg);
        game.onHPDrain(this, chipDmg, false, false);
        this.vx = (hit.kbX || 0) * 0.45;
        this.addQi(6);
        game.vfx.spawnHitSparks(hitX + this.facing * 18, hitY, '#94a3b8', 8, false);
        game.hitstop = Math.max(game.hitstop, Math.round((hit.hitstop || 4) * 0.6));

        if (this.guard <= 0) {
          this.guard = 0;
          this.guardBrokenTimer = 120;
          this.state = 'hitstun';
          this.stateTimer = 48;
          game.addToast(this, '破 防 !!');
          game.vfx.addRing(hitX, hitY, 85, '#fde047', 6, 16);
          game.addShake(9);
        }
        return;
      }

      const comboN = attacker ? attacker.comboCount : 0;
      const scale = Math.max(0.45, 1 - comboN * 0.055);
      const finalDmg = Math.max(4, Math.round(hit.damage * scale));

      this.hp = Math.max(0, this.hp - finalDmg);
      this.hitFlashTimer = hit.heavy ? 8 : 5;
      this.addQi(Math.min(20, Math.round(finalDmg * 0.24)));
      this.currentMove = null;
      this.currentMoveKey = null;

      // Trigger juicy HP bar drain VFX (recoil, white flash, flying HP shatter shards!)
      game.onHPDrain(this, finalDmg, !!hit.heavy, !!hit.blackFlash);
      game.vfx.addFloatText(
        hitX + (Math.random() - 0.5) * 26,
        hitY - 22,
        hit.blackFlash ? `-${finalDmg}!!` : `-${finalDmg}`,
        hit.blackFlash ? '#ff2a55' : (hit.heavy ? '#fde047' : '#ffffff'),
        hit.blackFlash ? 26 : (hit.heavy ? 21 : 16)
      );

      if (attacker) {
        if (attacker.comboCount === 0) attacker.comboDamage = 0;
        attacker.comboCount++;
        attacker.comboDamage += finalDmg;
        attacker.comboTimer = 88;
        attacker.comboLabel = hit.blackFlash ? '黑闪暴击' : (hit.moveName || '');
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

    applyPhysics(opponent, game) {
      const wasAir = !this.onGround;
      const impactVy = this.vy;
      if (!this.onGround) this.vy += JJK.GRAVITY;

      this.x += this.vx;
      this.y += this.vy;

      // Ground collision with crisp landing squash & heavy launch ground-bounce!
      if (this.y >= JJK.GROUND_Y) {
        this.y = JJK.GROUND_Y;
        if (wasAir && this.state === 'hitstun' && impactVy > 8.5 && !this.bounced) {
          this.bounced = true;
          this.vy = -Math.min(7.8, impactVy * 0.56);
          this.vx *= 0.65;
          if (game) {
            game.addShake(6);
            game.vfx.addRing(this.x, JJK.GROUND_Y - 4, 48, '#e2e8f0', 3, 12);
          }
        } else {
          if (wasAir && impactVy > 4.5 && this.state !== 'ko') {
            this.landTimer = 7;
            if (game) game.vfx.addRing(this.x, JJK.GROUND_Y - 2, 28, 'rgba(226,232,240,0.45)', 2, 9);
          }
          this.vy = 0;
          this.onGround = true;
          this.jumpsLeft = 2;
          if (this.state === 'jump') this.state = 'idle';
          if (this.state === 'hitstun' || this.state === 'ko') this.vx *= 0.82;
        }
      }

      // Arena walls with crisp wall-bounce on heavy knockback!
      if (this.x < 38) {
        this.x = 38;
        if (this.state === 'hitstun' && this.vx < -8.5 && !this.bounced) {
          this.bounced = true;
          this.vx = -this.vx * 0.45;
          this.vy = -7.8;
          this.onGround = false;
          if (game) {
            game.addShake(8);
            game.vfx.addRing(44, this.y - 56, 62, '#ffffff', 5, 14);
          }
        } else if (this.vx < 0) {
          this.vx = 0;
        }
      } else if (this.x > JJK.STAGE_W - 38) {
        this.x = JJK.STAGE_W - 38;
        if (this.state === 'hitstun' && this.vx > 8.5 && !this.bounced) {
          this.bounced = true;
          this.vx = -this.vx * 0.45;
          this.vy = -7.8;
          this.onGround = false;
          if (game) {
            game.addShake(8);
            game.vfx.addRing(JJK.STAGE_W - 44, this.y - 56, 62, '#ffffff', 5, 14);
          }
        } else if (this.vx > 0) {
          this.vx = 0;
        }
      }

      if (opponent && this.state !== 'dash' && opponent.state !== 'dash' && this.state !== 'ko' && opponent.state !== 'ko') {
        const dx = this.x - opponent.x;
        const dy = Math.abs(this.y - opponent.y);
        if (Math.abs(dx) < 44 && dy < 72) {
          const push = (44 - Math.abs(dx)) * 0.25;
          const dir = dx >= 0 ? 1 : -1;
          this.x = Math.max(38, Math.min(JJK.STAGE_W - 38, this.x + dir * push));
        }
      }
    }

    getSpriteScale() {
      return (this.charId === 'sukuna' && this.transformed) ? 0.82 : 0.76;
    }

    renderCursedAura(ctx, scale) {
      const isGojo = this.charId === 'gojo';
      const isAwakened = this.transformed;
      const t = this.animTick;
      const intensity = isAwakened ? 1.0 : 0.68;
      const auraH = (isAwakened ? 158 : 132) * (scale / 0.76);
      const auraW = (isAwakened ? 52 : 42) * (scale / 0.76);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Soft ambient cursed glow behind silhouette
      const pulse = 0.24 + 0.1 * Math.sin(t * 0.2);
      const radGrad = ctx.createRadialGradient(
        this.x, this.y - auraH * 0.45, 6,
        this.x, this.y - auraH * 0.45, auraH * 0.78
      );
      if (isGojo) {
        radGrad.addColorStop(0, `rgba(186, 230, 253, ${pulse * intensity})`);
        radGrad.addColorStop(0.45, `rgba(56, 189, 248, ${pulse * 0.85 * intensity})`);
        radGrad.addColorStop(0.75, `rgba(139, 92, 246, ${pulse * 0.55 * intensity})`);
        radGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      } else {
        radGrad.addColorStop(0, `rgba(254, 202, 202, ${pulse * 0.8 * intensity})`);
        radGrad.addColorStop(0.42, `rgba(244, 63, 94, ${pulse * 0.9 * intensity})`);
        radGrad.addColorStop(0.76, `rgba(153, 27, 27, ${pulse * 0.65 * intensity})`);
        radGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      }
      ctx.fillStyle = radGrad;
      ctx.beginPath();
      ctx.arc(this.x, this.y - auraH * 0.45, auraH * 0.78, 0, Math.PI * 2);
      ctx.fill();

      // Rising anime cursed flame tongues from feet
      const tongues = isAwakened ? 9 : 6;
      for (let i = 0; i < tongues; i++) {
        const phase = t * 0.16 + i * 1.37;
        const spread = ((i / (tongues - 1)) - 0.5) * 2; // -1..1
        const bx = this.x + spread * auraW * 0.82 + Math.sin(phase * 1.1) * 4;
        const by = this.y + 2;
        const hFactor = (1 - Math.abs(spread) * 0.34) * (0.76 + 0.24 * Math.sin(phase * 1.5));
        const fh = auraH * hFactor;
        const fw = (11 + (i % 3) * 4) * (isAwakened ? 1.15 : 0.95);
        const sway1 = Math.sin(phase) * 14;
        const sway2 = Math.cos(phase * 1.25) * 10;

        const fGrad = ctx.createLinearGradient(bx, by, bx + sway2, by - fh);
        if (isGojo) {
          fGrad.addColorStop(0, `rgba(14, 165, 233, ${0.52 * intensity})`);
          fGrad.addColorStop(0.45, i % 2 === 0 ? `rgba(56, 189, 248, ${0.42 * intensity})` : `rgba(168, 85, 247, ${0.38 * intensity})`);
          fGrad.addColorStop(0.82, `rgba(224, 242, 254, ${0.24 * intensity})`);
          fGrad.addColorStop(1, 'rgba(224, 242, 254, 0)');
        } else {
          fGrad.addColorStop(0, `rgba(153, 27, 27, ${0.62 * intensity})`);
          fGrad.addColorStop(0.45, i % 2 === 0 ? `rgba(225, 29, 72, ${0.48 * intensity})` : `rgba(249, 115, 22, ${0.36 * intensity})`);
          fGrad.addColorStop(0.84, `rgba(254, 205, 211, ${0.22 * intensity})`);
          fGrad.addColorStop(1, 'rgba(254, 205, 211, 0)');
        }

        ctx.fillStyle = fGrad;
        ctx.beginPath();
        ctx.moveTo(bx - fw * 0.65, by);
        ctx.quadraticCurveTo(bx - fw * 0.9 + sway1 * 0.5, by - fh * 0.48, bx + sway2, by - fh);
        ctx.quadraticCurveTo(bx + fw * 0.9 + sway1 * 0.5, by - fh * 0.45, bx + fw * 0.65, by);
        ctx.closePath();
        ctx.fill();
      }

      // Ground aura energy ring at feet
      ctx.strokeStyle = isGojo
        ? `rgba(125, 211, 252, ${0.48 * intensity})`
        : `rgba(251, 113, 133, ${0.48 * intensity})`;
      ctx.lineWidth = isAwakened ? 2.5 : 1.8;
      ctx.beginPath();
      ctx.ellipse(
        this.x,
        JJK.GROUND_Y + 2,
        auraW * (0.85 + 0.1 * Math.sin(t * 0.25)),
        9,
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();

      // Rising glowing aura sparks
      const sparkCount = isAwakened ? 7 : 4;
      for (let i = 0; i < sparkCount; i++) {
        const cycle = ((t * 2.4 + i * 23) % 100) / 100;
        const sx = this.x + Math.sin(i * 4.1 + t * 0.08) * auraW * 0.95;
        const sy = this.y - cycle * auraH * 1.05;
        const sa = Math.sin(cycle * Math.PI) * 0.85 * intensity;
        ctx.globalAlpha = sa;
        ctx.fillStyle = i % 2 === 0 ? '#ffffff' : (isGojo ? '#38bdf8' : '#fb7185');
        ctx.beginPath();
        ctx.arc(sx, sy, isAwakened ? 2.2 : 1.7, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    renderActionOverlays(ctx, pose, scale) {
      const isGojo = this.charId === 'gojo';
      const t = this.animTick;

      // 1. Glowing Melee Slash Arcs (j1, j2, j3, wj, airJ)
      if (this.state === 'attack' && this.currentMove && ['j1', 'j2', 'j3', 'wj', 'airJ'].includes(this.currentMoveKey)) {
        const mv = this.currentMove;
        const f = this.moveFrame;
        if (f >= Math.max(1, mv.startup - 1) && f <= mv.startup + mv.active + 2) {
          const prog = (f - (mv.startup - 1)) / (mv.active + 3);
          const alpha = Math.max(0, 1 - Math.abs(prog - 0.35) * 1.45);
          ctx.save();
          ctx.translate(Math.round(this.x), Math.round(this.y));
          ctx.scale(this.facing, 1);
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = Math.min(1, alpha);

          const outerCol = isGojo ? (this.transformed ? '#7dd3fc' : '#38bdf8') : '#ff1e42';
          const midCol = isGojo ? '#a855f7' : '#be123c';

          const drawArcSlash = (cx, cy, r, a0, a1, thick) => {
            ctx.beginPath();
            ctx.arc(cx, cy, r, a0, a1, false);
            ctx.arc(cx - thick * 0.7, cy, r * 0.86, a1, a0, true);
            ctx.closePath();
            ctx.fillStyle = outerCol;
            ctx.fill();

            ctx.beginPath();
            ctx.arc(cx + 2, cy, r * 0.97, a0 + 0.08, a1 - 0.08, false);
            ctx.arc(cx - thick * 0.25, cy, r * 0.91, a1 - 0.08, a0 + 0.08, true);
            ctx.closePath();
            ctx.fillStyle = '#ffffff';
            ctx.fill();
          };

          if (this.currentMoveKey === 'j1') {
            // Crisp forward Limitless / Claw jab impact flare
            const gx = 52 * scale;
            const gy = -72 * scale;
            const g = ctx.createRadialGradient(gx, gy, 2, gx, gy, 28);
            g.addColorStop(0, '#ffffff');
            g.addColorStop(0.45, outerCol);
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(gx, gy, 28, 0, Math.PI * 2);
            ctx.fill();
            drawArcSlash(22, -62, 54, -0.58, 0.52, 16);
          } else if (this.currentMoveKey === 'j2') {
            drawArcSlash(18, -66, 68, -0.82, 0.68, 22);
            if (!isGojo) {
              // Dual claw trail for Sukuna
              drawArcSlash(24, -56, 62, -0.68, 0.78, 13);
            }
          } else if (this.currentMoveKey === 'j3') {
            drawArcSlash(12, -64, 82, -1.05, 0.72, 28);
            ctx.strokeStyle = midCol;
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.arc(12, -64, 88, -0.95, 0.65);
            ctx.stroke();
          } else if (this.currentMoveKey === 'wj') {
            drawArcSlash(14, -74, 78, -1.78, -0.15, 26);
          } else {
            drawArcSlash(16, -54, 68, -0.35, 1.15, 22);
          }
          ctx.restore();
        }
      }

      // 2. Limitless / Crimson Guard Hexagon Shield Overlay
      if (this.state === 'guard') {
        ctx.save();
        ctx.translate(Math.round(this.x + this.facing * 24), Math.round(this.y - 68));
        ctx.scale(this.facing, 1);
        ctx.globalCompositeOperation = 'lighter';

        const pulse = 0.75 + 0.25 * Math.sin(t * 0.28);
        const primary = isGojo ? '#38bdf8' : '#f43f5e';
        const secondary = isGojo ? '#e0f2fe' : '#fecdd3';

        // Curved translucent shield aura
        const sg = ctx.createRadialGradient(-8, 0, 12, 8, 0, 58);
        sg.addColorStop(0, 'rgba(0,0,0,0)');
        sg.addColorStop(0.55, isGojo ? `rgba(56, 189, 248, ${0.22 * pulse})` : `rgba(244, 63, 94, ${0.24 * pulse})`);
        sg.addColorStop(0.9, isGojo ? `rgba(224, 242, 254, ${0.42 * pulse})` : `rgba(255, 30, 66, ${0.45 * pulse})`);
        sg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.ellipse(8, 0, 26, 56, 0, -Math.PI * 0.55, Math.PI * 0.55);
        ctx.fill();

        // Honeycomb hexagon barrier cells
        const drawHex = (hx, hy, hr) => {
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (Math.PI / 3) * k + Math.PI / 6;
            const px = hx + Math.cos(a) * hr;
            const py = hy + Math.sin(a) * hr;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        };

        ctx.strokeStyle = primary;
        ctx.lineWidth = 1.8;
        ctx.globalAlpha = 0.72 * pulse;
        drawHex(14, -26, 12);
        drawHex(20, -6, 13);
        drawHex(20, 16, 13);
        drawHex(12, 34, 11);
        drawHex(3, -15, 11);
        drawHex(3, 8, 11);

        // Crisp curved barrier rim
        ctx.globalAlpha = 0.92;
        ctx.strokeStyle = primary;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(-14, 0, 54, -0.92, 0.92);
        ctx.stroke();
        ctx.strokeStyle = secondary;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }

      // 3. Raised Golden Vajra 神武解 (Kamutoke) Lightning Gleam on wu_kamutoke
      if (pose === 'wu_kamutoke') {
        const vx = this.x + this.facing * 26;
        const vy = this.y - 128;
        ctx.save();
        ctx.translate(vx, vy);
        ctx.globalCompositeOperation = 'lighter';

        // Golden corona
        const kg = ctx.createRadialGradient(0, 0, 2, 0, 0, 46);
        kg.addColorStop(0, '#ffffff');
        kg.addColorStop(0.28, '#fef08a');
        kg.addColorStop(0.62, 'rgba(245, 158, 11, 0.55)');
        kg.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = kg;
        ctx.beginPath();
        ctx.arc(0, 0, 46, 0, Math.PI * 2);
        ctx.fill();

        // Ornate Golden Vajra silhouette
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#fbbf24';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -24);
        ctx.lineTo(7, -8);
        ctx.lineTo(3, 18);
        ctx.lineTo(-3, 18);
        ctx.lineTo(-7, -8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Side curved prongs
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-4, -2);
        ctx.quadraticCurveTo(-15, -12, -3, -22);
        ctx.moveTo(4, -2);
        ctx.quadraticCurveTo(15, -12, 3, -22);
        ctx.stroke();

        // Blazing 4-point star gleam + crackling arcs
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(0, -14, 24 + Math.sin(t * 0.9) * 6, 2.6, 0, 0, Math.PI * 2);
        ctx.ellipse(0, -14, 2.6, 28 + Math.cos(t * 0.9) * 6, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        for (let k = 0; k < 3; k++) {
          const a = t * 0.35 + k * 2.1;
          ctx.beginPath();
          ctx.moveTo(0, -12);
          ctx.lineTo(Math.cos(a) * 18, -12 + Math.sin(a) * 16);
          ctx.lineTo(Math.cos(a + 0.35) * 34, -12 + Math.sin(a + 0.35) * 28);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 4. Blazing Fire Bow (灶「开」) on Sukuna's 'si' pose
      if (!isGojo && pose === 'si') {
        const bx = this.x + this.facing * 26;
        const by = this.y - 74;
        const isMax = this.transformed;
        const bowScale = isMax ? 1.25 : 1.0;

        ctx.save();
        ctx.translate(bx, by);
        ctx.scale(this.facing * bowScale, bowScale);
        ctx.globalCompositeOperation = 'lighter';

        // Roaring flame glow around hands
        const fg = ctx.createRadialGradient(14, 0, 4, 14, 0, 56);
        fg.addColorStop(0, '#ffffff');
        fg.addColorStop(0.28, '#fef08a');
        fg.addColorStop(0.6, 'rgba(249, 115, 22, 0.72)');
        fg.addColorStop(1, 'rgba(220, 38, 38, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(14, 0, 56, 0, Math.PI * 2);
        ctx.fill();

        // Drawn Blazing Flame Bow Limbs
        const flicker = Math.sin(t * 0.9) * 3;
        ctx.strokeStyle = '#ea580c';
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(6, -42 - flicker);
        ctx.quadraticCurveTo(36, 0, 6, 42 + flicker);
        ctx.stroke();

        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 4;
        ctx.stroke();

        // Incandescent bowstring pulled back
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(6, -42 - flicker);
        ctx.lineTo(-18, 0);
        ctx.lineTo(6, 42 + flicker);
        ctx.stroke();

        // Nocked Solar Fire Arrow
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(-18, 0);
        ctx.lineTo(42, 0);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3.2;
        ctx.stroke();

        // Blazing spearhead flare
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(52, 0);
        ctx.lineTo(30, -9);
        ctx.lineTo(35, 0);
        ctx.lineTo(30, 9);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 5. Gojo Special Cast Hand Charge Glow (u / i / o / wo / si)
      if (isGojo && this.state === 'attack' && ['u', 'i', 'si', 'o', 'wo'].includes(pose)) {
        const hx = this.x + this.facing * 42;
        const hy = this.y - 78;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        let c1 = '#38bdf8';
        let r = 24;
        if (pose === 'i') { c1 = '#ef4444'; r = 28; }
        else if (pose === 'si') { c1 = this.transformed ? '#34d399' : '#38bdf8'; r = 34; }
        else if (pose === 'o') { c1 = '#a855f7'; r = 38; }
        else if (pose === 'wo') { c1 = '#7dd3fc'; r = 30; }

        const cg = ctx.createRadialGradient(hx, hy, 2, hx, hy, r);
        cg.addColorStop(0, '#ffffff');
        cg.addColorStop(0.4, c1);
        cg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(hx, hy, r * (0.9 + 0.14 * Math.sin(t * 0.6)), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    render(ctx) {
      const pose = this.getPoseName();
      const sheet = JJK.Sprites.getSpriteSheet(this.charId, this.transformed);
      const frameIdx = JJK.Sprites.getPoseFrameIndex(pose);
      const S = JJK.Sprites.FRAME_SIZE;
      const FOOT_Y = JJK.Sprites.FOOT_Y;
      const baseScale = this.getSpriteScale();
      const t = this.animTick;

      // 1. Dynamic Ground Shadow
      const shadowScale = Math.max(0.35, 1 - (JJK.GROUND_Y - this.y) / 280);
      const shadowW = (this.charId === 'sukuna' && this.transformed) ? 38 : 32;
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
      ctx.beginPath();
      ctx.ellipse(this.x, JJK.GROUND_Y + 3, shadowW * shadowScale, 8.5 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 2. Rising Anime Cursed Energy Aura Flames (Form 2 or MAX Qi)
      if ((this.transformed || this.qi >= JJK.MAX_QI) && this.state !== 'ko') {
        this.renderCursedAura(ctx, baseScale);
      }

      // 3. Unlimited Void Sensory-Overload Halo if domainStunned
      if (this.state === 'domainStun') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.92)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(this.x, this.y - 84, 46, 15, Math.sin(t * 0.1) * 0.22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.72)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(this.x, this.y - 84, 38, 12, -Math.sin(t * 0.12) * 0.28, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Smooth Fluid Combat Animation Curves (landing squash, jump stretch, anticipation, strike lunge, recoil)
      let tScaleX = 1;
      let tScaleY = 1;
      let tRot = 0;
      let tOffX = 0;
      let tOffY = 0;

      if (this.state === 'ko') {
        tRot = -Math.PI * 0.47;
        tOffY = -12;
      } else if (this.state === 'hitstun' || this.state === 'domainStun') {
        tOffX = Math.sin(t * 2.4) * 5.2;
        tOffY = Math.cos(t * 1.9) * 2.0;
        tRot = -0.11;
        tScaleX = 0.94;
        tScaleY = 1.05;
      } else if (this.state === 'dash') {
        tRot = 0.14;
        tScaleX = 1.12;
        tScaleY = 0.90;
      } else if (this.state === 'run') {
        const stride = Math.sin(t * 0.46);
        tRot = 0.075 + Math.abs(this.vx) * 0.008;
        tOffY = -Math.abs(stride) * 5.2;
        tScaleX = 1.03 + Math.abs(stride) * 0.04;
        tScaleY = 0.97 - Math.abs(stride) * 0.03;
      } else if (this.state === 'attack' && this.currentMove) {
        const mv = this.currentMove;
        const f = this.moveFrame;
        if (['j1', 'j2', 'j3', 'wj', 'airJ'].includes(this.currentMoveKey)) {
          if (f < mv.startup) {
            // Anticipation wind-up coil!
            tScaleX = 0.91;
            tScaleY = 1.07;
            tOffX = -6;
            tRot = -0.06;
          } else if (f < mv.startup + mv.active) {
            // Explosive strike follow-through!
            tScaleX = 1.13;
            tScaleY = 0.92;
            tOffX = 11;
            tRot = this.currentMoveKey === 'wj' ? -0.10 : 0.08;
          } else {
            tScaleX = 1.02;
            tScaleY = 0.98;
            tOffX = 3;
          }
        } else if (pose === 'o' || pose === 'wo') {
          tOffY = -5 - Math.sin(t * 0.3) * 3;
          tScaleX = 1.04;
          tScaleY = 1.04;
        } else {
          tScaleX = 1.05;
          tScaleY = 0.96;
          tOffX = 4;
        }
      } else if (this.state === 'transform') {
        tOffX = Math.sin(t * 2.1) * 3.0;
        tOffY = -6 - Math.sin(t * 0.35) * 3;
        tScaleX = 1.06;
        tScaleY = 1.06;
      } else if (!this.onGround) {
        const stretch = this.jumpStretchTimer > 0 ? 0.09 : Math.max(-0.04, Math.min(0.06, -this.vy * 0.005));
        tScaleY = 1 + stretch;
        tScaleX = 1 - stretch * 0.7;
        tRot = Math.max(-0.12, Math.min(0.12, this.vx * this.facing * 0.015));
      } else if (this.landTimer > 0) {
        // Elastic touchdown squash!
        const k = this.landTimer / 7;
        tScaleX = 1 + 0.14 * k;
        tScaleY = 1 - 0.14 * k;
      } else if (this.state === 'idle' || this.state === 'win') {
        const breath = Math.sin(t * 0.11);
        tScaleY = 1 + breath * 0.022;
        tScaleX = 1 - breath * 0.014;
      }

      // Smooth interpolation for fluid natural anime motion!
      const lerpAmt = (this.state === 'attack' || this.state === 'hitstun') ? 0.52 : 0.32;
      this.visScaleX += (tScaleX - this.visScaleX) * lerpAmt;
      this.visScaleY += (tScaleY - this.visScaleY) * lerpAmt;
      this.visRot += (tRot - this.visRot) * lerpAmt;
      this.visOffX += (tOffX - this.visOffX) * lerpAmt;
      this.visOffY += (tOffY - this.visOffY) * lerpAmt;

      const scaleX = this.visScaleX;
      const scaleY = this.visScaleY;
      const rot = this.visRot;
      const offsetX = this.visOffX;
      const offsetY = this.visOffY;

      // 5. Render Transparent 220x220 BVN Sprite Strip Frame
      if (JJK.Sprites.isReady(sheet)) {
        ctx.save();
        ctx.translate(Math.round(this.x + offsetX), Math.round(this.y + offsetY));
        ctx.scale(this.facing * scaleX, scaleY);
        if (rot !== 0) ctx.rotate(rot);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        if (this.hitFlashTimer > 0 && this.hitFlashTimer % 2 === 0) {
          ctx.filter = 'brightness(2.3) contrast(1.35)';
        } else if (this.invulnTimer > 0 && this.state !== 'dash' && this.invulnTimer % 4 < 2) {
          ctx.globalAlpha = 0.74;
        }

        const dw = S * baseScale;
        const dh = S * baseScale;
        ctx.drawImage(
          sheet,
          frameIdx * S, 0, S, S,
          -dw * 0.5, -FOOT_Y * baseScale, dw, dh
        );
        ctx.restore();
      }

      // 6. Combat Overlays (Slash Arcs, Guard Hex Shield, Kamutoke Vajra, Fuga Fire Bow)
      if (this.state !== 'ko') {
        this.renderActionOverlays(ctx, pose, baseScale);
      }

      // 7. Overhead 1P / 2P Marker
      if (this.state !== 'ko') {
        ctx.save();
        ctx.fillStyle = this.transformed ? '#fde047' : (this.slot === 1 ? '#38bdf8' : '#fb7185');
        const iy = this.y - ((this.charId === 'sukuna' && this.transformed) ? 168 : 156);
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
