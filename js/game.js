window.JJK = window.JJK || {};

(function (JJK) {
  const BRUSH = '"Ma Shan Zheng","STKaiti","KaiTi","FangSong",cursive';
  const UIF = '"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif';

  // Combined Keyboard + Multi-Touch Mobile Input Manager
  class InputManager {
    constructor() {
      this.down = new Set();
      this.justPressed = new Set();
      // Virtual touch controls state (maps to 1P)
      this.touchDown = new Set();
      this.touchPressed = new Set();
      this.activePointers = new Map(); // pointerId -> actionName

      window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
          e.preventDefault();
        }
        if (!this.down.has(e.code)) this.justPressed.add(e.code);
        this.down.add(e.code);
      });
      window.addEventListener('keyup', (e) => {
        this.down.delete(e.code);
      });
      window.addEventListener('blur', () => {
        this.down.clear();
        this.justPressed.clear();
        this.touchDown.clear();
        this.touchPressed.clear();
        this.activePointers.clear();
      });

      this.bindTouchPad();
    }

    bindTouchPad() {
      const pad = document.getElementById('touch');
      if (!pad) return;
      const buttons = pad.querySelectorAll('button[data-k]');

      const pressBtn = (btn, pid) => {
        const k = btn.dataset.k;
        btn.classList.add('dn');
        this.activePointers.set(pid, { k, btn });
        if (k === 'awaken') {
          this.touchDown.add('attack');
          this.touchDown.add('jump');
          this.touchPressed.add('attack');
          this.touchPressed.add('jump');
        } else {
          if (!this.touchDown.has(k)) this.touchPressed.add(k);
          this.touchDown.add(k);
        }
      };

      const releasePointer = (pid) => {
        const rec = this.activePointers.get(pid);
        if (!rec) return;
        rec.btn.classList.remove('dn');
        this.activePointers.delete(pid);
        const k = rec.k;
        if (k === 'awaken') {
          this.touchDown.delete('attack');
          this.touchDown.delete('jump');
        } else {
          // Only release if no other pointer holds same key
          let stillHeld = false;
          for (const v of this.activePointers.values()) {
            if (v.k === k) stillHeld = true;
          }
          if (!stillHeld) this.touchDown.delete(k);
        }
      };

      buttons.forEach((btn) => {
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          try { btn.setPointerCapture(e.pointerId); } catch (_) {}
          pressBtn(btn, e.pointerId);
        });
        btn.addEventListener('pointerup', (e) => {
          e.preventDefault();
          releasePointer(e.pointerId);
        });
        btn.addEventListener('pointercancel', (e) => releasePointer(e.pointerId));
      });
    }

    isDown(codes) {
      return codes.some((c) => this.down.has(c));
    }

    wasPressed(codes) {
      return codes.some((c) => this.justPressed.has(c));
    }

    readPlayer(bindings, includeTouch) {
      const td = includeTouch ? this.touchDown : null;
      const tp = includeTouch ? this.touchPressed : null;
      return {
        left: this.isDown(bindings.left) || !!(td && td.has('left')),
        right: this.isDown(bindings.right) || !!(td && td.has('right')),
        up: this.isDown(bindings.up) || !!(td && td.has('up')),
        down: this.isDown(bindings.down) || !!(td && td.has('down')),
        attackDown: this.isDown(bindings.attack) || !!(td && td.has('attack')),
        jumpDown: this.isDown(bindings.jump) || !!(td && td.has('jump')),
        attackPressed: this.wasPressed(bindings.attack) || !!(tp && tp.has('attack')),
        jumpPressed: this.wasPressed(bindings.jump) || !!(tp && tp.has('jump')),
        dashPressed: this.wasPressed(bindings.dash) || !!(tp && tp.has('dash')),
        rangedPressed: this.wasPressed(bindings.ranged) || !!(tp && tp.has('ranged')),
        specialPressed: this.wasPressed(bindings.special) || !!(tp && tp.has('special')),
        ultPressed: this.wasPressed(bindings.ult) || !!(tp && tp.has('ult')),
      };
    }

    endFrame() {
      this.justPressed.clear();
      this.touchPressed.clear();
    }
  }

  // Canvas helpers matching tide-vs-forge crisp calligraphy & slanted bar aesthetics
  function para(ctx, x, y, w, h, skew, col) {
    if (w <= 0.4) return;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x + skew, y);
    ctx.lineTo(x + w + skew, y);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();
  }

  function txt(ctx, str, x, y, size, col, opt) {
    const o = opt || {};
    ctx.font = `${o.brush ? 400 : 900} ${size}px ${o.brush ? BRUSH : UIF}`;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.base || 'alphabetic';
    if (o.line !== 0) {
      ctx.lineJoin = 'round';
      ctx.lineWidth = o.lw || Math.max(3, size * 0.16);
      ctx.strokeStyle = o.line || '#070b14';
      ctx.strokeText(str, x, y);
    }
    ctx.fillStyle = col;
    ctx.fillText(str, x, y);
  }

  class Game {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.input = new InputManager();
      this.stage = new JJK.Stage();
      this.vfx = new JJK.VFXManager();
      this.ai1 = new JJK.AIController('hard');
      this.ai2 = new JJK.AIController('normal');

      this.mode = 'cpu'; // cpu, pvp, training, watch
      this.p1Char = 'gojo';
      this.difficulty = 'normal';
      this.previewForm2 = false;

      // UI state: 'title' | 'select' | 'fight' | 'pause' | 'result'
      this.ui = 'title';
      this.paused = false;
      this.tickCount = 0;

      // Opening Explosive Clash Sequence right on entry!
      this.entryClash = null;

      // Match flow
      this.roundNumber = 1;
      this.roundPhase = 'fight';
      this.phaseTimer = 0;
      this.roundTimer = JJK.ROUND_TIME;
      this.timerFrames = 0;
      this.roundWinner = null;
      this.timeup = false;

      // Camera, Dynamic Zoom & KO Slow-Motion
      this.camX = (JJK.STAGE_W - JJK.GAME_W) / 2;
      this.camOff = 0;
      this.zoom = 1;
      this.zoomX = JJK.GAME_W / 2;
      this.zoomY = 300;
      this.shakeMag = 0;
      this.hitstop = 0;
      this.slowTimer = 0;

      // Cut-in & Domain & Side Toasts
      this.cutin = null;
      this.domain = null;
      this.toasts = [];

      // Juicy HP Bar Drain State & Shatter Particles!
      this.hpFX = {
        1: { lag: 1000, flash: 0, shake: 0 },
        2: { lag: 1000, flash: 0, shake: 0 },
      };
      this.hudSparks = [];

      this.p1 = null;
      this.p2 = null;

      this.cacheDOM();
      JJK.Sprites.init();
      this.bindUI();
      this.startTitleAttractClash();

      this.lastTime = performance.now();
      this.accum = 0;
      requestAnimationFrame((t) => this.loop(t));
    }

    cacheDOM() {
      this.el = {
        title: document.getElementById('title'),
        select: document.getElementById('select'),
        pause: document.getElementById('pause'),
        result: document.getElementById('result'),
        pauseBtn: document.getElementById('pauseBtn'),
        touchAwaken: document.getElementById('touch-awaken'),

        btnFormPreview: document.getElementById('btn-form-preview'),
        cardGojoImg: document.getElementById('card-gojo-img'),
        cardSukunaImg: document.getElementById('card-sukuna-img'),
        cardGojoName: document.getElementById('card-gojo-name'),
        cardSukunaName: document.getElementById('card-sukuna-name'),
        cardGojoSub: document.getElementById('card-gojo-sub'),
        cardSukunaSub: document.getElementById('card-sukuna-sub'),
        pickInfo: document.getElementById('pickInfo'),
        levels: document.getElementById('levels'),

        rArt: document.getElementById('rArt'),
        rTitle: document.getElementById('rTitle'),
        rSub: document.getElementById('rSub'),
      };
    }

    setUI(name) {
      this.ui = name;
      document.body.dataset.ui = name;
      ['title', 'select', 'pause', 'result'].forEach((k) => {
        this.el[k].classList.toggle('on', k === name);
      });
    }

    bindUI() {
      // Title Menu
      document.querySelectorAll('#title-menu button').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.mode = btn.dataset.mode;
          this.openSelect();
        });
      });

      // Character Select Cards
      document.querySelectorAll('#char-group .card').forEach((card) => {
        card.addEventListener('click', () => {
          this.p1Char = card.dataset.char;
          this.syncSelect();
        });
      });

      this.el.btnFormPreview.addEventListener('click', () => {
        this.previewForm2 = !this.previewForm2;
        this.syncSelect();
      });

      // Difficulty
      document.querySelectorAll('#levels button').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.difficulty = btn.dataset.diff;
          this.ai2.setDifficulty(this.difficulty);
          this.syncSelect();
        });
      });

      document.getElementById('go').addEventListener('click', () => this.startMatch());
      document.getElementById('back').addEventListener('click', () => this.returnToTitle());

      // Pause / Result
      this.el.pauseBtn.addEventListener('click', () => this.togglePause());
      document.getElementById('resume').addEventListener('click', () => this.togglePause());
      document.getElementById('btn-reset-form').addEventListener('click', () => {
        if (this.p1 && this.p2) {
          this.p1.transformed = false;
          this.p2.transformed = false;
          this.addToast(this.p1, '重置一形态');
        }
        this.togglePause();
      });
      document.getElementById('again').addEventListener('click', () => this.startMatch());
      document.querySelectorAll('[data-quit]').forEach((btn) => {
        btn.addEventListener('click', () => this.returnToTitle());
      });

      window.addEventListener('keydown', (e) => {
        if (e.code === 'Escape' || e.code === 'KeyH') {
          if (this.ui === 'fight' || this.ui === 'pause') {
            this.togglePause();
          } else if (this.ui === 'select') {
            this.returnToTitle();
          }
        } else if (e.code === 'KeyR' && this.ui === 'fight' && this.mode === 'training') {
          this.p1.transformed = false;
          this.p2.transformed = false;
          this.addToast(this.p1, '重置一形态');
        }
      });
    }

    syncSelect() {
      const p2Char = this.p1Char === 'gojo' ? 'sukuna' : 'gojo';
      const f2 = this.previewForm2;
      const suffix = f2 ? 'awakened' : 'base';

      this.el.btnFormPreview.classList.toggle('active', f2);
      this.el.btnFormPreview.textContent = f2 ? '当前预览：二段真身' : '预览二段真身';

      this.el.cardGojoImg.src = `assets/portraits/gojo_${suffix}_bust.png`;
      this.el.cardSukunaImg.src = `assets/portraits/sukuna_${suffix}_bust.png`;
      this.el.cardGojoName.textContent = f2 ? '五条悟·六眼' : '五条悟';
      this.el.cardSukunaName.textContent = f2 ? '宿傩·四手真身' : '两面宿傩';
      this.el.cardGojoSub.textContent = f2 ? '摘眼罩 · 最大苍 / 回旋赫 / 反转自愈 / 无限制茈' : '现代最强 · 苍 / 赫 / 虚式茈 / 无量空处';
      this.el.cardSukunaSub.textContent = f2 ? '平安真身 · 咏唱解 / 神武解天雷 / 四手捌 / 世界斩' : '诅咒之王 · 解 / 捌 / 灶开 / 伏魔御厨子';

      document.querySelectorAll('#char-group .card').forEach((c) => {
        c.setAttribute('aria-pressed', String(c.dataset.char === this.p1Char));
      });
      document.querySelectorAll('#levels button').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.diff === this.difficulty));
      });

      this.el.levels.hidden = this.mode !== 'cpu';
      const mText = this.mode === 'cpu' ? '单人对战电脑' : (this.mode === 'pvp' ? '同屏双人对战' : '无限咒力训练场');
      const n1 = JJK.ROSTER[this.p1Char].name;
      const n2 = JJK.ROSTER[p2Char].name;
      this.el.pickInfo.textContent = `${mText}\n1P：${n1}\n对手：${n2}\n\n满 3 格咒力同时按 J+K 即可觉醒二段形态。`;
    }

    openSelect() {
      this.setUI('select');
      this.syncSelect();
    }

    togglePause() {
      if (this.ui === 'fight') {
        this.paused = true;
        this.setUI('pause');
      } else if (this.ui === 'pause') {
        this.paused = false;
        this.setUI('fight');
      }
    }

    returnToTitle() {
      this.paused = false;
      this.startTitleAttractClash();
    }

    // ==================== EXPLOSIVE OPENING CLASH + LIVE AI DEMO ON TITLE ====================
    startTitleAttractClash() {
      this.mode = 'watch';
      this.paused = false;
      this.vfx.clear();
      this.domain = null;
      this.cutin = null;
      this.toasts = [];
      this.hudSparks = [];
      this.hitstop = 0;
      this.slowTimer = 0;
      this.zoom = 1.12;

      // Position fighters right of center so left 30% frames clean brush title & menu!
      const cx = JJK.STAGE_W * 0.5 + 115;
      this.p1 = new JJK.Fighter(1, 'gojo', cx - 280, 1);
      this.p2 = new JJK.Fighter(2, 'sukuna', cx + 280, -1);
      // Showcase iconic awakened forms or base forms clashing!
      this.p1.transformed = true;
      this.p2.transformed = true;
      this.p1.qi = 200;
      this.p2.qi = 200;
      this.roundPhase = 'fight';
      this.camOff = -125; // Shifts live battle smoothly into right 68% of the screen!
      this.camX = Math.max(0, Math.min(JJK.STAGE_W - JJK.GAME_W, cx - JJK.GAME_W * 0.5 - this.camOff));

      // Explosive opening clash sequence (frames 0..42): Dash in -> Massive Blue x Red Clash Shockwave!
      this.entryClash = {
        timer: 0,
        cx,
        collided: false,
      };

      this.setUI('title');
    }

    startMatch() {
      const p2Char = this.p1Char === 'gojo' ? 'sukuna' : 'gojo';
      this.ai2.setDifficulty(this.difficulty);
      this.p1 = new JJK.Fighter(1, this.p1Char, JJK.STAGE_W / 2 - 220, 1);
      this.p2 = new JJK.Fighter(2, p2Char, JJK.STAGE_W / 2 + 220, -1);
      this.p1.qi = this.mode === 'training' ? JJK.MAX_QI : 100;
      this.p2.qi = this.mode === 'training' ? JJK.MAX_QI : 100;
      this.roundNumber = 1;
      this.camOff = 0;
      this.entryClash = null;
      this.paused = false;

      this.setUI('fight');
      this.startRound();
    }

    startRound() {
      this.vfx.clear();
      this.domain = null;
      this.cutin = null;
      this.toasts = [];
      this.hudSparks = [];
      this.hitstop = 0;
      this.slowTimer = 0;
      this.shakeMag = 0;
      this.zoom = 1;
      this.roundWinner = null;
      this.timeup = false;

      this.p1.resetForRound(JJK.STAGE_W / 2 - 200, 1);
      this.p2.resetForRound(JJK.STAGE_W / 2 + 200, -1);
      if (this.mode === 'training') {
        this.p1.qi = JJK.MAX_QI;
        this.p2.qi = JJK.MAX_QI;
      }
      this.hpFX[1] = { lag: this.p1.maxHp, flash: 0, shake: 0 };
      this.hpFX[2] = { lag: this.p2.maxHp, flash: 0, shake: 0 };

      this.roundTimer = JJK.ROUND_TIME;
      this.timerFrames = 0;
      this.roundPhase = this.mode === 'training' ? 'fight' : 'intro';
      this.phaseTimer = 0;
    }

    // Compatible hook for fighter.js
    refreshFighterMeta() {}

    addShake(amount) {
      this.shakeMag = Math.max(this.shakeMag, amount);
    }

    addToast(fighter, text) {
      if (this.ui !== 'fight') return;
      this.toasts = this.toasts.filter((t) => t.fighter !== fighter);
      this.toasts.push({ fighter, text, t: 0 });
    }

    // ==================== JUICY HP BAR DRAIN VFX ENGINE ====================
    onHPDrain(victim, dmg, heavy, blackFlash) {
      if (this.ui !== 'fight') return;
      const fx = this.hpFX[victim.slot];
      if (!fx) return;
      fx.flash = blackFlash ? 14 : (heavy ? 10 : 6);
      fx.shake = Math.min(10, fx.shake + (blackFlash ? 9 : (heavy ? 6 : 3.2)));

      // Spawn shatter sparks bursting directly off the receding HP bar tip!
      const BX = 108;
      const BW = 316;
      const pct = Math.max(0, victim.hp / victim.maxHp);
      const localTipX = BX + 4 + (BW - 4) * (1 - pct);
      const screenX = victim.slot === 1 ? localTipX : (JJK.GAME_W - localTipX);
      const screenY = 34;
      const count = blackFlash ? 18 : (heavy ? 12 : 6);
      const col = blackFlash ? '#ff1e42' : (victim.slot === 1 ? '#52d1ff' : '#ff4769');

      for (let i = 0; i < count; i++) {
        const dir = victim.slot === 1 ? -1 : 1;
        this.hudSparks.push({
          x: screenX + (Math.random() - 0.5) * 10,
          y: screenY + (Math.random() - 0.5) * 16,
          vx: dir * (1.8 + Math.random() * 5.2) + (Math.random() - 0.5) * 2.5,
          vy: -2.5 - Math.random() * 4.5,
          size: 3 + Math.random() * (heavy ? 4 : 2.5),
          color: i % 2 === 0 ? '#fff9e6' : col,
          life: 16 + Math.floor(Math.random() * 14),
          maxLife: 30,
        });
      }
    }

    triggerCutin(fighter, title, subtitle, isTransform) {
      if (this.mode === 'watch') return; // Keep title background nonstop fluid!
      this.cutin = {
        fighter,
        charId: fighter.charId,
        transformed: fighter.transformed || !!isTransform,
        isTransform: !!isTransform,
        title,
        subtitle,
        t: 0,
        dur: isTransform ? 46 : 40,
      };
      this.vfx.flash(fighter.cfg.themeColor, 0.5);
    }

    activateDomain(type, owner, isFull) {
      const wasEnemyDomain = this.domain && this.domain.owner !== owner;
      const duration = type === 'void'
        ? (isFull ? 340 : 180)
        : (isFull ? 400 : 330);
      this.domain = {
        type,
        owner,
        isFull: !!isFull,
        timer: duration,
        maxTimer: duration,
        tick: 0,
      };
      this.addShake(16);
      this.vfx.flash(type === 'void' ? '#38bdf8' : '#dc2626', 0.72);
      if (wasEnemyDomain) this.addToast(owner, '领域压制');
    }

    updateDomain() {
      if (!this.domain) return;
      this.domain.timer--;
      this.domain.tick++;
      const foe = this.domain.owner === this.p1 ? this.p2 : this.p1;

      if (this.domain.type === 'void') {
        const interval = this.domain.isFull ? 20 : 24;
        if (foe.state !== 'ko' && this.domain.tick % interval === 1) {
          foe.receiveHit({
            attacker: this.domain.owner,
            damage: this.domain.isFull ? 28 : 22,
            chip: 24,
            hitstun: 36,
            kbX: 0, kbY: 0, hitstop: 0,
            unblockable: true,
            domainStun: true,
            sparkColor: '#38bdf8',
            moveName: this.domain.isFull ? '无量空处' : '0.2秒·无量空处',
          }, this);
          this.vfx.addRing(foe.x, foe.y - 62, 82, '#bae6fd', 3, 18);
        }
      } else if (this.domain.type === 'shrine') {
        const slashFreq = this.domain.isFull ? 2 : 4;
        if (this.domain.tick % slashFreq === 0) {
          const sx = this.camX + Math.random() * JJK.GAME_W;
          const sy = 120 + Math.random() * 320;
          const ang = (Math.random() - 0.5) * Math.PI;
          this.vfx.addSlashLine(
            sx - Math.cos(ang) * 52, sy - Math.sin(ang) * 52,
            sx + Math.cos(ang) * 52, sy + Math.sin(ang) * 52,
            '#dc2626', '#ffffff', 3.5, 9
          );
        }
        const hitInterval = this.domain.isFull ? 13 : 16;
        if (foe.state !== 'ko' && this.domain.tick % hitInterval === 1) {
          this.vfx.spawnCleaveLattice(foe.x, foe.y - 56, this.domain.isFull);
          this.addShake(this.domain.isFull ? 7 : 5);
          foe.receiveHit({
            attacker: this.domain.owner,
            damage: this.domain.isFull ? 26 : 22,
            chip: 13,
            hitstun: 18,
            blockstun: 10,
            kbX: 0, kbY: 0, hitstop: 2,
            sparkColor: '#f43f5e',
            moveName: this.domain.isFull ? '真·伏魔御厨子' : '伏魔御厨子',
          }, this);
        }
        if (this.domain.isFull && this.domain.timer === 18 && foe.state !== 'ko') {
          this.addToast(this.domain.owner, '终焉·灶「开」');
          this.vfx.spawnFugaPillar(this.domain.owner, foe.x, this.domain.owner.facing, this, true);
        }
      }

      if (this.domain.timer <= 0 || this.roundPhase !== 'fight') {
        this.domain = null;
      }
    }

    onFighterKO(loser, winner) {
      if (this.mode === 'training' || this.mode === 'watch') {
        loser.hp = loser.maxHp;
        loser.state = 'hitstun';
        loser.stateTimer = 22;
        return;
      }
      if (this.roundPhase !== 'fight') return;
      this.roundPhase = 'ko';
      this.phaseTimer = 0;
      this.slowTimer = 64; // Epic 1/3-speed KO slow-motion!
      this.hitstop = 14;
      this.addShake(16);
      this.vfx.flash('#fff4dc', 0.72);
      this.roundWinner = winner || (loser === this.p1 ? this.p2 : this.p1);
    }

    finishRoundByTimeout() {
      if (this.roundPhase !== 'fight') return;
      this.roundPhase = 'ko';
      this.phaseTimer = 0;
      this.timeup = true;
      this.roundWinner = this.p1.hp >= this.p2.hp ? this.p1 : this.p2;
    }

    stepEntryClash() {
      const c = this.entryClash;
      c.timer++;
      const p1 = this.p1;
      const p2 = this.p2;
      const s1 = JJK.Sprites.getSpriteSheet(p1.charId, p1.transformed);
      const s2 = JJK.Sprites.getSpriteSheet(p2.charId, p2.transformed);

      if (c.timer < 14) {
        // High-speed converging rush with afterimage trails!
        p1.state = 'dash';
        p2.state = 'dash';
        p1.x += 18;
        p2.x -= 18;
        if (c.timer % 2 === 0) {
          this.vfx.addAfterimage(s1, 1, p1.x, p1.y, 1, '#52d1ff', p1.getSpriteScale());
          this.vfx.addAfterimage(s2, 1, p2.x, p2.y, -1, '#ff4769', p2.getSpriteScale());
        }
        this.zoom += (1.16 - this.zoom) * 0.14;
        this.zoomX = c.cx - this.camX;
        this.zoomY = JJK.GROUND_Y - 78;
      } else if (!c.collided) {
        // MASSIVE EXPLOSIVE ENTRY CLASH IMPACT!!
        c.collided = true;
        const mx = (p1.x + p2.x) * 0.5;
        const my = JJK.GROUND_Y - 76;
        p1.state = 'attack';
        p1.currentMoveKey = 'j3';
        p2.state = 'attack';
        p2.currentMoveKey = 'j3';
        this.hitstop = 14;
        this.addShake(20);
        this.vfx.flash('#ffffff', 0.85);
        this.vfx.addRing(mx, my, 240, '#52d1ff', 10, 26);
        this.vfx.addRing(mx, my, 195, '#ff4769', 9, 24);
        this.vfx.addRing(mx, my, 130, '#fef08a', 6, 18);
        for (let i = 0; i < 10; i++) {
          const ang = (Math.PI * 2 * i) / 10;
          const col = i % 2 === 0 ? '#52d1ff' : '#ff4769';
          this.vfx.addLightningBolt(mx, my, mx + Math.cos(ang) * 230, my + Math.sin(ang) * 190, col, '#ffffff', 8, 22, 34);
        }
        this.vfx.spawnHitSparks(mx, my, '#fef08a', 34, true);
        p1.vx = -11.5;
        p2.vx = 11.5;
      } else if (c.timer < 38) {
        // Dramatic recoil separation after clash!
        p1.x += p1.vx;
        p2.x += p2.vx;
        p1.vx *= 0.86;
        p2.vx *= 0.86;
        this.zoom += (1.0 - this.zoom) * 0.1;
      } else {
        // Transition seamlessly into nonstop live AI demo battle!
        p1.state = 'idle';
        p2.state = 'idle';
        p1.currentMoveKey = null;
        p2.currentMoveKey = null;
        this.entryClash = null;
      }
      this.vfx.update([p1, p2], this);
    }

    step() {
      this.tickCount++;
      this.stage.update();

      if (this.paused || this.ui === 'select' || this.ui === 'result') {
        this.input.endFrame();
        return;
      }

      // HUD shatter sparks update
      for (let i = this.hudSparks.length - 1; i >= 0; i--) {
        const sp = this.hudSparks[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vy += 0.28;
        sp.life--;
        if (sp.life <= 0) this.hudSparks.splice(i, 1);
      }

      for (const t of this.toasts) t.t++;
      this.toasts = this.toasts.filter((t) => t.t < 68);

      // Update HP bar shake/flash & smart combo lag drain (holds during active hitstun!)
      if (this.p1 && this.p2) {
        [this.p1, this.p2].forEach((f) => {
          const fx = this.hpFX[f.slot];
          if (fx.flash > 0) fx.flash--;
          if (fx.shake > 0.15) fx.shake *= 0.82;
          else fx.shake = 0;
          const inHit = f.state === 'hitstun' || f.state === 'domainStun';
          const rate = inHit ? 0.012 : 0.10;
          fx.lag += (f.hp - fx.lag) * rate;
          if (Math.abs(fx.lag - f.hp) < 0.8) fx.lag = f.hp;
        });

        // Toggle mobile glowing "觉" Awakening touch button!
        if (this.el.touchAwaken) {
          this.el.touchAwaken.classList.toggle('hidden', !this.p1.canTransform());
        }
      }

      // Diagonal Cut-in Freeze with Smooth Camera Zoom on caster!
      if (this.cutin) {
        this.cutin.t++;
        const cf = this.cutin.fighter;
        this.zoom += (1.24 - this.zoom) * 0.16;
        this.zoomX += (Math.max(120, Math.min(JJK.GAME_W - 120, cf.x - this.camX)) - this.zoomX) * 0.18;
        this.zoomY += ((cf.y - 78) - this.zoomY) * 0.18;
        if (this.cutin.t >= this.cutin.dur) this.cutin = null;
        this.input.endFrame();
        return;
      }

      // Hitstop freeze frames
      if (this.hitstop > 0) {
        this.hitstop--;
        if (this.shakeMag > 0) this.shakeMag *= 0.86;
        this.input.endFrame();
        return;
      }

      // Opening Entry Clash right on page load!
      if (this.entryClash) {
        this.stepEntryClash();
        this.input.endFrame();
        return;
      }

      // Epic K.O. Slow-Motion!
      if (this.slowTimer > 0) {
        this.slowTimer--;
        this.zoom += (1.18 - this.zoom) * 0.08;
        if (this.tickCount % 3 !== 0) {
          this.input.endFrame();
          return;
        }
      } else {
        this.zoom += (1.0 - this.zoom) * 0.14;
      }

      // Round flow
      this.phaseTimer++;
      if (this.roundPhase === 'intro') {
        if (this.phaseTimer >= 104) {
          this.roundPhase = 'fight';
          this.phaseTimer = 0;
        }
      } else if (this.roundPhase === 'fight' && this.mode !== 'training' && this.mode !== 'watch') {
        this.timerFrames++;
        if (this.timerFrames >= 60) {
          this.timerFrames = 0;
          this.roundTimer = Math.max(0, this.roundTimer - 1);
          if (this.roundTimer === 0) this.finishRoundByTimeout();
        }
      } else if (this.roundPhase === 'fight' && this.mode === 'training') {
        this.p1.qi = JJK.MAX_QI;
        this.p2.qi = JJK.MAX_QI;
        if (this.p2.state === 'idle' && this.p2.hp < this.p2.maxHp) this.p2.hp = Math.min(this.p2.maxHp, this.p2.hp + 10);
        if (this.p1.state === 'idle' && this.p1.hp < this.p1.maxHp) this.p1.hp = Math.min(this.p1.maxHp, this.p1.hp + 8);
      } else if (this.roundPhase === 'ko') {
        if (this.phaseTimer === 60 && this.roundWinner && this.roundWinner.state !== 'ko') {
          this.roundWinner.state = 'win';
          this.roundWinner.vx = 0;
        }
        if (this.phaseTimer >= 158) {
          if (this.roundWinner) this.roundWinner.roundsWon++;
          if (this.p1.roundsWon >= JJK.WINS_NEEDED || this.p2.roundsWon >= JJK.WINS_NEEDED) {
            this.showMatchResult();
            this.input.endFrame();
            return;
          }
          this.roundNumber++;
          this.startRound();
        }
      }

      // Gather inputs
      let p1Input;
      let p2Input;
      if (this.mode === 'watch') {
        p1Input = this.ai1.getInput(this.p1, this.p2, this);
        p2Input = this.ai2.getInput(this.p2, this.p1, this);
      } else {
        p1Input = this.input.readPlayer(JJK.P1_KEYS, true);
        if (this.mode === 'pvp') {
          p2Input = this.input.readPlayer(JJK.P2_KEYS, false);
        } else if (this.mode === 'training') {
          p2Input = {
            left: false, right: false, up: false, down: false,
            attackDown: false, jumpDown: false,
            attackPressed: false, jumpPressed: false, dashPressed: false,
            rangedPressed: false, specialPressed: false, ultPressed: false,
          };
        } else {
          p2Input = this.ai2.getInput(this.p2, this.p1, this);
        }
      }

      this.p1.update(p1Input, this.p2, this);
      this.p2.update(p2Input, this.p1, this);
      this.updateDomain();
      this.vfx.update([this.p1, this.p2], this);

      // Smooth Camera Tracking
      const midX = (this.p1.x + this.p2.x) * 0.5;
      const targetCam = Math.max(0, Math.min(JJK.STAGE_W - JJK.GAME_W, midX - JJK.GAME_W * 0.5 - this.camOff));
      this.camX += (targetCam - this.camX) * 0.14;

      if (this.shakeMag > 0.2) this.shakeMag *= 0.84;
      else this.shakeMag = 0;

      this.input.endFrame();
    }

    showMatchResult() {
      this.roundPhase = 'over';
      const winner = this.p1.roundsWon >= this.p2.roundsWon ? this.p1 : this.p2;
      const suffix = winner.transformed ? 'awakened' : 'base';
      this.el.rArt.src = `assets/portraits/${winner.charId}_${suffix}_bust.png`;
      this.el.rTitle.textContent = `${winner.getDisplayName()} 胜`;
      this.el.rSub.textContent = winner.transformed ? winner.cfg.awakenedWinQuote : winner.cfg.winQuote;
      this.setUI('result');
    }

    // ==================== DIAGONAL ANIME CUT-IN (TIDE-VS-FORGE STYLE) ====================
    renderCutin(ctx) {
      const c = this.cutin;
      if (!c) return;
      const W = JJK.GAME_W;
      const H = JJK.GAME_H;
      const L = c.fighter.slot === 1 ? 1 : -1;
      const inn = 1 - Math.pow(1 - Math.min(1, c.t / 9), 3);
      const out = Math.min(1, (c.dur - c.t) / 7);
      const k = Math.min(inn, out);
      const cy = 262;
      const hh = (c.isTransform ? 106 : 88) * k;
      const sl = 42;
      const theme = c.isTransform ? '#ffe08a' : c.fighter.cfg.themeColor;
      const deep = c.charId === 'gojo' ? '#071b33' : '#2d0610';

      ctx.save();
      ctx.fillStyle = `rgba(5, 8, 16, ${0.65 * k})`;
      ctx.fillRect(0, 0, W, H);

      // Slanted outer glowing frame
      ctx.beginPath();
      ctx.moveTo(0, cy - hh + sl);
      ctx.lineTo(W, cy - hh - sl);
      ctx.lineTo(W, cy + hh - sl);
      ctx.lineTo(0, cy + hh + sl);
      ctx.closePath();
      ctx.fillStyle = theme;
      ctx.fill();

      // Inner clipped dark diagonal band
      ctx.beginPath();
      ctx.moveTo(0, cy - hh + sl + 5);
      ctx.lineTo(W, cy - hh - sl + 5);
      ctx.lineTo(W, cy + hh - sl - 5);
      ctx.lineTo(0, cy + hh + sl - 5);
      ctx.closePath();
      ctx.fillStyle = deep;
      ctx.fill();
      ctx.clip();

      // High-speed anime speedlines
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      for (let i = 0; i < 20; i++) {
        const yy = cy - 140 + ((i * 37) % 280);
        const xx = ((i * 197 + c.t * 36) % 1260) - 180;
        ctx.fillRect(L > 0 ? W - xx : xx, yy, 180, 2 + (i % 4));
      }

      // MAPPA Anime Eye Close-Up Cut-In sliding in!
      const img = JJK.Sprites.getCutin(c.charId, c.transformed);
      if (JJK.Sprites.isReady(img)) {
        const pw = 520;
        const ph = 190;
        const px = L > 0 ? (-360 + inn * 380 + c.t * 0.5) : (W + 360 - inn * 380 - pw - c.t * 0.5);
        ctx.drawImage(img, px, cy - ph * 0.5, pw, ph);
      }
      ctx.restore();

      // Bold Calligraphy Move Name!
      const tx = L > 0 ? (1080 - inn * 175) : (-120 + inn * 175);
      const al = L > 0 ? 'right' : 'left';
      ctx.save();
      ctx.globalAlpha = k;
      txt(ctx, c.isTransform ? '二段觉醒' : '奥义', tx, cy - 42, 30, theme, { align: al, lw: 6 });
      txt(ctx, c.title, tx, cy + 44, 78, '#fffdf0', { brush: 1, align: al, lw: 11 });
      ctx.restore();
    }

    // ==================== CLEAN CANVAS BATTLE HUD + HP DRAIN VFX ====================
    renderHUD(ctx) {
      if (!this.p1 || !this.p2) return;
      const W = JJK.GAME_W;

      for (const f of [this.p1, this.p2]) {
        const side = f.slot === 2 ? 1 : 0;
        const fx = this.hpFX[f.slot];
        const col = f.cfg.themeColor;
        const deep = f.charId === 'gojo' ? '#08223d' : '#350914';
        const hp = Math.max(0, f.hp / f.maxHp);
        const lag = Math.max(hp, fx.lag / f.maxHp);
        const jx = fx.shake > 0.3 ? (Math.random() - 0.5) * fx.shake : 0;
        const jy = fx.shake > 0.3 ? (Math.random() - 0.5) * fx.shake * 0.7 : 0;

        ctx.save();
        if (side) {
          ctx.translate(W, 0);
          ctx.scale(-1, 1);
        }

        const BX = 108;
        const BW = 316;

        // 1. Slanted Portrait Frame + Real MAPPA Anime Avatar
        para(ctx, 14, 12, 90, 72, 13, '#070b14');
        para(ctx, 18, 15, 83, 66, 12, deep);
        const port = JJK.Sprites.getPortrait(f.charId, f.transformed);
        if (JJK.Sprites.isReady(port)) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(30, 15);
          ctx.lineTo(113, 15);
          ctx.lineTo(101, 81);
          ctx.lineTo(18, 81);
          ctx.closePath();
          ctx.clip();
          ctx.drawImage(port, 16, 12, 92, 92);
          ctx.restore();
        }

        // 2. Juicy HP Bar with Recoil Jitter, Delayed Cream-Gold Trail & White Impact Flash!
        ctx.save();
        ctx.translate(jx, jy);
        para(ctx, BX, 20, BW + 8, 28, 10, '#070b14');
        para(ctx, BX + 5, 25, BW - 2, 18, 7, '#1e2430');
        // Delayed damage chunk trail (cream-gold -> bright white on impact)
        if (lag > 0.002) {
          para(ctx, BX + 5 + (BW - 2) * (1 - lag), 25, (BW - 2) * lag, 18, 7, fx.flash > 0 ? '#ffffff' : '#f7ead2');
        }
        // Active HP fill + top specular shine
        if (hp > 0.002) {
          const w = (BW - 2) * hp;
          const a = BX + 5 + (BW - 2) * (1 - hp);
          const low = hp < 0.28 && this.tickCount % 22 < 11;
          para(ctx, a, 25, w, 18, 7, fx.flash > 4 ? '#ffffff' : (low ? '#ff4a4a' : col));
          para(ctx, a + 3, 25, Math.max(0, w - 1), 6, 2.5, 'rgba(255,255,255,0.42)');
        }
        ctx.restore();

        // 3. Guard / Stamina Bar
        para(ctx, BX - 2, 52, 184, 12, 5, '#070b14');
        para(ctx, BX + 1, 55, 176 * (f.guard / JJK.MAX_GUARD), 6, 2.4, f.guard < 25 ? '#ef4444' : '#e9dfa8');

        // 4. Diamond Round-Win Orbs
        for (let i = 0; i < 2; i++) {
          const ox = 408 - i * 24;
          ctx.fillStyle = '#070b14';
          ctx.beginPath();
          ctx.moveTo(ox, 52); ctx.lineTo(ox + 11, 61); ctx.lineTo(ox, 70); ctx.lineTo(ox - 11, 61);
          ctx.fill();
          ctx.fillStyle = i < f.roundsWon ? '#ffe08a' : '#323a46';
          ctx.beginPath();
          ctx.moveTo(ox, 56); ctx.lineTo(ox + 6.5, 61); ctx.lineTo(ox, 66); ctx.lineTo(ox - 6.5, 61);
          ctx.fill();
        }

        // 5. Clean Bottom 3-Segment Slanted Qi Gauge
        const lv = Math.floor(f.qi / JJK.QI_BAR);
        for (let i = 0; i < 3; i++) {
          const v = Math.max(0, Math.min(1, f.qi / JJK.QI_BAR - i));
          const ax = 76 + i * 84;
          para(ctx, ax, 504, 80, 18, 7, '#070b14');
          para(ctx, ax + 4, 508, 72, 10, 4, '#1e2430');
          if (v > 0.01) {
            const barCol = v < 1 ? 'rgba(255,255,255,0.45)' : (lv === 3 && this.tickCount % 20 < 10 ? '#fffbe2' : col);
            para(ctx, ax + 4, 508, 72 * v, 10, 4, barCol);
          }
        }
        ctx.restore();

        // Un-mirrored Crisp Calligraphy & Numerical Text
        const X = (a) => (side ? W - a : a);
        const al = side ? 'right' : 'left';

        txt(ctx, f.getDisplayName(), X(114), 81, 22, '#fffdf0', { brush: 1, align: al, lw: 5 });
        txt(ctx, String(lv), X(42), 526, 46, lv ? col : '#6e7c8a', { align: 'center', lw: 7 });

        // Minimal contextual prompt above Qi bar
        if (f.canTransform()) {
          const hint = side ? '1+2 变身二段' : 'J+K 变身二段';
          txt(ctx, hint, X(80), 497, 16, this.tickCount % 32 < 20 ? '#ffe08a' : '#ffffff', { align: al, lw: 4 });
        } else if (lv >= 3) {
          const hint = side ? '6 / ↑+6 奥义' : 'O / W+O 奥义';
          txt(ctx, hint, X(80), 497, 15, this.tickCount % 36 < 22 ? '#fffbe2' : col, { align: al, lw: 4 });
        }

        // Dynamic Bouncing Combo Counter + Total Damage
        if (f.comboCount >= 2 && f.comboTimer > 0) {
          const pop = f.comboTimer > 80 ? 1 + (f.comboTimer - 80) * 0.07 : 1;
          const cy = 186;
          ctx.save();
          ctx.globalAlpha = Math.min(1, f.comboTimer / 14);
          const s = String(f.comboCount);
          txt(ctx, s, X(38), cy, 72 * pop, col, { align: al, lw: 9 });
          ctx.font = `900 72px ${UIF}`;
          const wd = ctx.measureText(s).width + 44;
          txt(ctx, '连击', X(wd), cy - 4, 30, '#fffdf0', { align: al, lw: 6 });
          txt(ctx, `伤害 ${f.comboDamage}`, X(40), cy + 28, 19, '#ffe08a', { align: al, lw: 4 });
          ctx.restore();
        }
      }

      // Flying HP-Edge Shatter Sparks (drawn over HUD!)
      for (const sp of this.hudSparks) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, sp.life / (sp.maxLife * 0.4));
        ctx.fillStyle = sp.color;
        const sz = Math.round(sp.size);
        ctx.fillRect(Math.round(sp.x - sz * 0.5), Math.round(sp.y - sz * 0.5), sz, sz);
        ctx.restore();
      }

      // Calligraphy Move Toasts sliding cleanly from the side
      for (const toast of this.toasts) {
        const a = Math.min(1, toast.t / 6, (68 - toast.t) / 14);
        const side = toast.fighter.slot === 2 ? 1 : 0;
        const hasCombo = toast.fighter.comboCount >= 2 && toast.fighter.comboTimer > 0;
        ctx.save();
        ctx.globalAlpha = Math.max(0, a);
        txt(
          ctx,
          toast.text,
          side ? W - 28 + (1 - a) * 36 : 28 - (1 - a) * 36,
          126 + (hasCombo ? 116 : 0),
          36,
          '#fffdf0',
          { brush: 1, align: side ? 'right' : 'left', lw: 6 }
        );
        ctx.restore();
      }

      // Active Domain Minimal Top Ribbon
      if (this.domain) {
        const pct = Math.max(0, this.domain.timer / this.domain.maxTimer);
        const label = this.domain.type === 'void' ? '领域展开 · 无量空处' : '领域展开 · 伏魔御厨子';
        const dCol = this.domain.type === 'void' ? '#52d1ff' : '#ff4769';
        para(ctx, 350, 96, 260, 26, 8, 'rgba(7,11,20,0.82)');
        para(ctx, 354, 118, 252 * pct, 3, 2, dCol);
        txt(ctx, label, 480, 114, 16, '#fffdf0', { align: 'center', lw: 3 });
      }

      // Central Hexagonal Arcade Timer
      ctx.fillStyle = '#070b14';
      ctx.beginPath();
      ctx.moveTo(480, 8);
      ctx.lineTo(518, 28);
      ctx.lineTo(518, 58);
      ctx.lineTo(480, 80);
      ctx.lineTo(442, 58);
      ctx.lineTo(442, 28);
      ctx.closePath();
      ctx.fill();
      const tStr = (this.mode === 'training' || this.mode === 'watch') ? '∞' : String(this.roundTimer).padStart(2, '0');
      txt(ctx, tStr, 480, 56, 38, this.roundTimer <= 10 && this.mode !== 'training' ? '#ff5a46' : '#fff6d8', { align: 'center', line: 0 });

      // Huge Calligraphy Round / FIGHT / K.O. Announcements
      const bigAnnounce = (s, sc, col) => {
        ctx.save();
        ctx.translate(480, 262);
        ctx.scale(sc, sc);
        txt(ctx, s, 0, 34, 114, col, { brush: 1, align: 'center', lw: 14 });
        ctx.restore();
      };

      if (this.roundPhase === 'intro') {
        const p = this.phaseTimer;
        if (p > 8 && p < 68) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, (p - 8) / 8, (68 - p) / 8);
          bigAnnounce(['第一回合', '第二回合', '决胜回合'][Math.min(2, this.roundNumber - 1)], 1 + Math.max(0, 18 - p) * 0.04, '#fffdf0');
          ctx.restore();
        } else if (p >= 70) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, (104 - p) / 10);
          bigAnnounce('开战', 1 + Math.max(0, 78 - p) * 0.09, '#ffe08a');
          ctx.restore();
        }
      } else if (this.roundPhase === 'ko' && this.phaseTimer > 6) {
        const p = this.phaseTimer;
        if (p < 88) {
          bigAnnounce(this.timeup ? '时间到' : '击破', 1 + Math.max(0, 16 - p) * 0.12, '#ffe08a');
        } else {
          ctx.save();
          ctx.globalAlpha = Math.min(1, (p - 88) / 10);
          const w = this.roundWinner;
          bigAnnounce(w ? `${w.cfg.name} 胜` : '平局', 0.82, w ? w.cfg.themeColor : '#fffdf0');
          ctx.restore();
        }
      }
    }

    render() {
      const ctx = this.ctx;
      const W = JJK.GAME_W;
      const H = JJK.GAME_H;
      ctx.clearRect(0, 0, W, H);

      const sx = this.shakeMag > 0 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;
      const sy = this.shakeMag > 0 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;

      // Dynamic Camera Zoom Transform!
      ctx.save();
      if (this.zoom > 1.003) {
        ctx.translate(this.zoomX, this.zoomY);
        ctx.scale(this.zoom, this.zoom);
        ctx.translate(-this.zoomX, -this.zoomY);
      }

      this.stage.renderSkyAndDomains(ctx, this.camX, this.domain);

      ctx.save();
      ctx.translate(Math.round(-this.camX + sx), Math.round(sy));
      this.stage.renderWorldGround(ctx, this.domain);
      this.vfx.render(ctx);

      if (this.p1 && this.p2) {
        if (this.p1.state === 'attack' && this.p2.state !== 'attack') {
          this.p2.render(ctx);
          this.p1.render(ctx);
        } else {
          this.p1.render(ctx);
          this.p2.render(ctx);
        }
      }

      this.vfx.renderForeground(ctx);
      ctx.restore();
      ctx.restore();

      // Screen impact flash
      if (this.vfx.flashAlpha > 0) {
        ctx.save();
        ctx.globalAlpha = this.vfx.flashAlpha;
        ctx.fillStyle = this.vfx.flashColor;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      // Draw Cut-in & Clean Minimal Canvas HUD only during actual battle!
      if (this.ui === 'fight' || this.ui === 'pause') {
        if (this.cutin) this.renderCutin(ctx);
        this.renderHUD(ctx);
      }
    }

    loop(now) {
      const dt = Math.min(50, now - this.lastTime);
      this.lastTime = now;
      this.accum += dt;

      const stepMs = 1000 / 60;
      while (this.accum >= stepMs) {
        this.step();
        this.accum -= stepMs;
      }

      this.render();
      requestAnimationFrame((t) => this.loop(t));
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    window.game = new Game();
  });
})(window.JJK);
