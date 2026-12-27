window.JJK = window.JJK || {};

(function (JJK) {
  class AIController {
    constructor(difficulty) {
      this.setDifficulty(difficulty || 'normal');
      this.thinkCooldown = 0;
      this.intent = 'idle';
      this.intentTimer = 0;
    }

    setDifficulty(diff) {
      this.difficulty = diff;
      if (diff === 'easy') {
        this.reactionRate = 0.28;
        this.aggression = 0.36;
        this.guardChance = 0.22;
        this.ultChance = 0.25;
        this.transformChance = 0.4;
        this.thinkDelay = 20;
      } else if (diff === 'hard') {
        this.reactionRate = 0.84;
        this.aggression = 0.80;
        this.guardChance = 0.68;
        this.ultChance = 0.78;
        this.transformChance = 0.92;
        this.thinkDelay = 6;
      } else {
        this.reactionRate = 0.56;
        this.aggression = 0.58;
        this.guardChance = 0.45;
        this.ultChance = 0.52;
        this.transformChance = 0.72;
        this.thinkDelay = 12;
      }
    }

    getInput(me, foe, game) {
      const inp = {
        left: false, right: false, up: false, down: false,
        attackDown: false, jumpDown: false,
        attackPressed: false, jumpPressed: false, dashPressed: false,
        rangedPressed: false, specialPressed: false, ultPressed: false,
      };

      if (game.roundPhase !== 'fight' || me.state === 'ko' || foe.state === 'ko') {
        return inp;
      }

      const dx = foe.x - me.x;
      const absDx = Math.abs(dx);
      const dirToFoe = dx >= 0 ? 1 : -1;

      // Continue combo chain if already attacking & landed hit
      if (me.state === 'attack' && me.currentMove && me.currentMove.canChain && me.moveHitApplied) {
        if (Math.random() < this.reactionRate) {
          inp.attackPressed = true;
          inp.attackDown = true;
          return inp;
        }
      }

      // Check incoming projectiles for defense
      const incomingProj = game.vfx.projectiles.find(
        (pr) => pr.owner === foe && pr.damage > 0 && Math.abs(pr.x - me.x) < 185
      );
      if (incomingProj && me.onGround && me.guardBrokenTimer <= 0) {
        if (incomingProj.unblockable) {
          inp.jumpPressed = true;
          inp.jumpDown = true;
          return inp;
        }
        if (Math.random() < this.guardChance) {
          inp.down = true;
          return inp;
        } else if (Math.random() < 0.25) {
          inp.jumpPressed = true;
          inp.jumpDown = true;
          return inp;
        }
      }

      if (foe.state === 'attack' && absDx < 128 && me.onGround && me.guardBrokenTimer <= 0) {
        if (Math.random() < this.guardChance * 0.7) {
          this.intent = 'guard';
          this.intentTimer = 14;
        }
      }

      if (this.intentTimer > 0) {
        this.intentTimer--;
        if (this.intent === 'guard') {
          inp.down = true;
          return inp;
        }
        if (this.intent === 'approach') {
          if (dirToFoe > 0) inp.right = true;
          else inp.left = true;
        } else if (this.intent === 'retreat') {
          if (dirToFoe > 0) inp.left = true;
          else inp.right = true;
        }
      }

      this.thinkCooldown--;
      if (this.thinkCooldown > 0) return inp;
      this.thinkCooldown = this.thinkDelay + Math.floor(Math.random() * 8);

      // 0. J+K Form 2 Awakening Transformation when Qi is MAX!
      if (me.canTransform() && Math.random() < this.transformChance) {
        inp.attackDown = true;
        inp.jumpDown = true;
        inp.attackPressed = true;
        inp.jumpPressed = true;
        return inp;
      }

      // 1. Ultimate / Domain at 3 bars
      if (me.qi >= JJK.MAX_QI && Math.random() < this.ultChance) {
        if (Math.random() < 0.5 && !game.domain) {
          inp.up = me.charId === 'gojo';
          inp.ultPressed = true;
          return inp;
        } else if (absDx < 480) {
          inp.up = me.charId === 'sukuna';
          inp.ultPressed = true;
          return inp;
        }
      }

      // 2. Awakened Gojo uses S+I RCT Heal when hurt!
      if (me.charId === 'gojo' && me.transformed && me.hp < 550 && me.qi >= 100 && me.iCooldown <= 0 && Math.random() < 0.45) {
        inp.down = true;
        inp.specialPressed = true;
        return inp;
      }

      // 3. Close range
      if (absDx < 102) {
        const roll = Math.random();
        if (me.qi >= 100 && me.iCooldown <= 0 && roll < 0.24) {
          if (me.charId === 'gojo' && !me.transformed && foe.state === 'attack') {
            inp.down = true;
          }
          inp.specialPressed = true;
        } else if (roll < 0.70) {
          if (foe.y < JJK.GROUND_Y - 40 && Math.random() < 0.5) inp.up = true;
          inp.attackPressed = true;
          inp.attackDown = true;
        } else if (roll < 0.84 && me.dashCooldown <= 0) {
          if (dirToFoe > 0) inp.left = true;
          else inp.right = true;
          inp.dashPressed = true;
        } else {
          this.intent = 'guard';
          this.intentTimer = 16;
          inp.down = true;
        }
        return inp;
      }

      // 4. Mid range
      if (absDx < 320) {
        const roll = Math.random();
        if (me.qi >= 100 && me.iCooldown <= 0 && roll < 0.30 * this.aggression) {
          if (me.charId === 'sukuna' && absDx > 165 && Math.random() < 0.45) {
            inp.down = true;
          }
          inp.specialPressed = true;
        } else if (me.uCooldown <= 0 && roll < 0.56) {
          if (foe.y < JJK.GROUND_Y - 50 || Math.random() < 0.35) inp.up = true;
          inp.rangedPressed = true;
        } else if (me.dashCooldown <= 0 && roll < 0.80) {
          if (dirToFoe > 0) inp.right = true;
          else inp.left = true;
          inp.dashPressed = true;
        } else {
          this.intent = 'approach';
          this.intentTimer = 22;
        }
        return inp;
      }

      // 5. Long range
      const roll = Math.random();
      if (me.uCooldown <= 0 && roll < 0.42) {
        if ((me.charId === 'gojo' || me.transformed) && Math.random() < 0.6) inp.up = true;
        inp.rangedPressed = true;
      } else if (me.dashCooldown <= 0 && roll < 0.75) {
        if (dirToFoe > 0) inp.right = true;
        else inp.left = true;
        inp.dashPressed = true;
      } else {
        this.intent = 'approach';
        this.intentTimer = 30;
      }
      return inp;
    }
  }

  JJK.AIController = AIController;
})(window.JJK);
