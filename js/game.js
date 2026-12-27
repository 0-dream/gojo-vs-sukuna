window.JJK = window.JJK || {};

(function (JJK) {
  class InputManager {
    constructor() {
      this.down = new Set();
      this.justPressed = new Set();
      window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
          e.preventDefault();
        }
        if (!this.down.has(e.code)) {
          this.justPressed.add(e.code);
        }
        this.down.add(e.code);
      });
      window.addEventListener('keyup', (e) => {
        this.down.delete(e.code);
      });
      window.addEventListener('blur', () => {
        this.down.clear();
        this.justPressed.clear();
      });
    }

    isDown(codes) {
      return codes.some((c) => this.down.has(c));
    }

    wasPressed(codes) {
      return codes.some((c) => this.justPressed.has(c));
    }

    readPlayer(bindings) {
      return {
        left: this.isDown(bindings.left),
        right: this.isDown(bindings.right),
        up: this.isDown(bindings.up),
        down: this.isDown(bindings.down),
        attackDown: this.isDown(bindings.attack),
        jumpDown: this.isDown(bindings.jump),
        attackPressed: this.wasPressed(bindings.attack),
        jumpPressed: this.wasPressed(bindings.jump),
        dashPressed: this.wasPressed(bindings.dash),
        rangedPressed: this.wasPressed(bindings.ranged),
        specialPressed: this.wasPressed(bindings.special),
        ultPressed: this.wasPressed(bindings.ult),
      };
    }

    endFrame() {
      this.justPressed.clear();
    }
  }

  class Game {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.input = new InputManager();
      this.stage = new JJK.Stage();
      this.vfx = new JJK.VFXManager();
      this.ai = new JJK.AIController('normal');

      this.mode = 'cpu';
      this.p1Char = 'gojo';
      this.difficulty = 'normal';

      this.screen = 'title';
      this.paused = false;
      this.roundNumber = 1;
      this.roundPhase = 'intro';
      this.phaseTimer = 0;
      this.roundTimer = JJK.ROUND_TIME;
      this.timerFrames = 0;

      this.camX = (JJK.STAGE_W - JJK.GAME_W) / 2;
      this.shakeMag = 0;
      this.hitstop = 0;
      this.cutin = null;
      this.domain = null;

      this.p1 = null;
      this.p2 = null;

      this.p1LagHp = 1000;
      this.p2LagHp = 1000;
      this.p1PortraitForm = null;
      this.p2PortraitForm = null;

      this.cacheDOM();
      JJK.Sprites.init();
      this.renderTitlePreviews();
      this.bindUI();
      this.lastTime = performance.now();
      this.accum = 0;
      requestAnimationFrame((t) => this.loop(t));
    }

    cacheDOM() {
      this.el = {
        hud: document.getElementById('battle-hud'),
        title: document.getElementById('title-screen'),
        result: document.getElementById('result-screen'),
        movelist: document.getElementById('movelist-modal'),
        diffCard: document.getElementById('diff-card'),

        p1Portrait: document.getElementById('p1-portrait'),
        p2Portrait: document.getElementById('p2-portrait'),
        p1Name: document.getElementById('p1-name'),
        p2Name: document.getElementById('p2-name'),
        p2Badge: document.getElementById('p2-badge'),
        p1Rounds: document.getElementById('p1-rounds'),
        p2Rounds: document.getElementById('p2-rounds'),
        p1HpFill: document.getElementById('p1-hp-fill'),
        p1HpLag: document.getElementById('p1-hp-lag'),
        p1HpText: document.getElementById('p1-hp-text'),
        p2HpFill: document.getElementById('p2-hp-fill'),
        p2HpLag: document.getElementById('p2-hp-lag'),
        p2HpText: document.getElementById('p2-hp-text'),
        p1Guard: document.getElementById('p1-guard-fill'),
        p2Guard: document.getElementById('p2-guard-fill'),
        timer: document.getElementById('hud-timer'),
        roundLabel: document.getElementById('hud-round-label'),

        p1Combo: document.getElementById('p1-combo'),
        p2Combo: document.getElementById('p2-combo'),

        domainBanner: document.getElementById('domain-banner'),
        domainBannerText: document.getElementById('domain-banner-text'),
        domainTimerFill: document.getElementById('domain-timer-fill'),

        announceBanner: document.getElementById('announce-banner'),
        announceMain: document.getElementById('announce-main'),
        announceSub: document.getElementById('announce-sub'),

        p1QiLv: document.getElementById('p1-qi-lv'),
        p2QiLv: document.getElementById('p2-qi-lv'),
        p1TransformHint: document.getElementById('p1-transform-hint'),
        p2TransformHint: document.getElementById('p2-transform-hint'),
        p1QiSegs: [0, 1, 2].map((i) => document.getElementById(`p1-qi-${i}`)),
        p2QiSegs: [0, 1, 2].map((i) => document.getElementById(`p2-qi-${i}`)),
        p1CdU: document.getElementById('p1-cd-u'),
        p1CdI: document.getElementById('p1-cd-i'),
        p1CdO: document.getElementById('p1-cd-o'),
        p2CdU: document.getElementById('p2-cd-u'),
        p2CdI: document.getElementById('p2-cd-i'),
        p2CdO: document.getElementById('p2-cd-o'),

        resultTitle: document.getElementById('result-title'),
        resultQuote: document.getElementById('result-quote'),
      };
    }

    renderTitlePreviews() {
      const drawDualPreview = (canvasId, charId) => {
        const c = document.getElementById(canvasId);
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.save();
        ctx.globalAlpha = 0.42;
        const form2 = JJK.Sprites.getFrame(charId, true, 'idle0');
        ctx.drawImage(form2, 16, 0, 74, 74);
        ctx.restore();
        const form1 = JJK.Sprites.getFrame(charId, false, 'idle0');
        ctx.drawImage(form1, 0, 4, 80, 80);
      };
      drawDualPreview('preview-gojo', 'gojo');
      drawDualPreview('preview-sukuna', 'sukuna');
    }

    bindUI() {
      document.querySelectorAll('#mode-group .sel-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('#mode-group .sel-btn').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          this.mode = btn.dataset.mode;
          this.el.diffCard.classList.toggle('hidden', this.mode !== 'cpu');
        });
      });

      document.querySelectorAll('#char-group .char-card').forEach((card) => {
        card.addEventListener('click', () => {
          document.querySelectorAll('#char-group .char-card').forEach((c) => c.classList.remove('active'));
          card.classList.add('active');
          this.p1Char = card.dataset.char;
        });
      });

      document.querySelectorAll('#diff-group .sel-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('#diff-group .sel-btn').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          this.difficulty = btn.dataset.diff;
          this.ai.setDifficulty(this.difficulty);
        });
      });

      document.getElementById('btn-start-game').addEventListener('click', () => this.startMatch());
      document.getElementById('btn-rematch').addEventListener('click', () => this.startMatch());
      document.getElementById('btn-back-menu').addEventListener('click', () => this.showTitle());

      const toggleMoves = () => {
        const wasHidden = this.el.movelist.classList.contains('hidden');
        this.el.movelist.classList.toggle('hidden', !wasHidden);
        if (this.screen === 'battle') {
          this.paused = wasHidden;
        }
      };

      document.getElementById('btn-movelist').addEventListener('click', toggleMoves);
      document.getElementById('btn-title-moves').addEventListener('click', toggleMoves);
      document.getElementById('btn-close-moves').addEventListener('click', () => {
        this.el.movelist.classList.add('hidden');
        this.paused = false;
      });
      document.getElementById('btn-pause').addEventListener('click', () => {
        if (this.screen === 'battle') this.showTitle();
      });

      window.addEventListener('keydown', (e) => {
        if (e.code === 'KeyH') {
          toggleMoves();
        } else if (e.code === 'KeyR' && this.screen === 'battle' && this.mode === 'training') {
          // Quick reset forms in training mode!
          this.p1.transformed = false;
          this.p2.transformed = false;
          this.refreshFighterMeta(this.p1);
          this.refreshFighterMeta(this.p2);
          this.vfx.addFloatText(this.p1.x, this.p1.y - 135, '重置为一形态', '#cbd5e1', 16);
        } else if (e.code === 'Escape') {
          if (!this.el.movelist.classList.contains('hidden')) {
            this.el.movelist.classList.add('hidden');
            this.paused = false;
          } else if (this.screen === 'battle') {
            this.showTitle();
          }
        }
      });
    }

    showTitle() {
      this.screen = 'title';
      this.paused = false;
      this.domain = null;
      this.cutin = null;
      this.el.title.classList.remove('hidden');
      this.el.hud.classList.add('hidden');
      this.el.result.classList.add('hidden');
      this.el.movelist.classList.add('hidden');
    }

    startMatch() {
      const p2Char = this.p1Char === 'gojo' ? 'sukuna' : 'gojo';
      this.ai.setDifficulty(this.difficulty);
      this.p1 = new JJK.Fighter(1, this.p1Char, JJK.STAGE_W / 2 - 220, 1);
      this.p2 = new JJK.Fighter(2, p2Char, JJK.STAGE_W / 2 + 220, -1);
      this.p1.qi = this.mode === 'training' ? JJK.MAX_QI : 100;
      this.p2.qi = this.mode === 'training' ? JJK.MAX_QI : 100;
      this.roundNumber = 1;

      this.screen = 'battle';
      this.paused = false;
      this.el.title.classList.add('hidden');
      this.el.result.classList.add('hidden');
      this.el.movelist.classList.add('hidden');
      this.el.hud.classList.remove('hidden');

      this.setupHUDMeta();
      this.startRound();
    }

    refreshFighterMeta(f) {
      const moves = f.getMoveLabels();
      if (f.slot === 1) {
        this.el.p1Name.textContent = f.getDisplayName();
        this.el.p1CdU.textContent = moves.uLabel;
        this.el.p1CdI.textContent = moves.iLabel;
        this.el.p1CdO.textContent = moves.oLabel;
        this.drawHUDPortrait(this.el.p1Portrait, f.charId, f.transformed);
        this.p1PortraitForm = f.transformed;
      } else {
        this.el.p2Name.textContent = f.getDisplayName();
        this.el.p2CdU.textContent = moves.uLabel;
        this.el.p2CdI.textContent = moves.iLabel;
        this.el.p2CdO.textContent = moves.oLabel;
        this.drawHUDPortrait(this.el.p2Portrait, f.charId, f.transformed);
        this.p2PortraitForm = f.transformed;
      }
    }

    setupHUDMeta() {
      this.el.p2Badge.textContent = this.mode === 'pvp' ? '2P' : (this.mode === 'training' ? '木桩' : 'CPU');
      this.refreshFighterMeta(this.p1);
      this.refreshFighterMeta(this.p2);
    }

    drawHUDPortrait(canvas, charId, transformed) {
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const img = JJK.Sprites.getPortrait(charId, transformed);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    }

    startRound() {
      this.vfx.clear();
      this.domain = null;
      this.cutin = null;
      this.hitstop = 0;
      this.shakeMag = 0;

      this.p1.resetForRound(JJK.STAGE_W / 2 - 210, 1);
      this.p2.resetForRound(JJK.STAGE_W / 2 + 210, -1);
      if (this.mode === 'training') {
        this.p1.qi = JJK.MAX_QI;
        this.p2.qi = JJK.MAX_QI;
      }
      this.refreshFighterMeta(this.p1);
      this.refreshFighterMeta(this.p2);
      this.p1LagHp = this.p1.maxHp;
      this.p2LagHp = this.p2.maxHp;

      this.roundTimer = JJK.ROUND_TIME;
      this.timerFrames = 0;
      this.roundPhase = 'intro';
      this.phaseTimer = 76;

      this.el.roundLabel.textContent = this.mode === 'training' ? 'TRAINING' : `ROUND ${this.roundNumber}`;
      this.showAnnouncement(
        this.mode === 'training' ? 'TRAINING' : `ROUND ${this.roundNumber}`,
        this.mode === 'training' ? '按 J+K 体验二段变身 · 按 R 重置形态' : '新宿人外魔境决战'
      );
      this.updateHUD();
    }

    showAnnouncement(main, sub) {
      this.el.announceMain.textContent = main;
      this.el.announceSub.textContent = sub || '';
      this.el.announceBanner.classList.remove('hidden');
    }

    hideAnnouncement() {
      this.el.announceBanner.classList.add('hidden');
    }

    addShake(amount) {
      this.shakeMag = Math.max(this.shakeMag, amount);
    }

    triggerCutin(fighter, title, subtitle, isTransform) {
      this.cutin = {
        fighter,
        charId: fighter.charId,
        transformed: fighter.transformed || !!isTransform,
        isTransform: !!isTransform,
        title,
        subtitle,
        timer: isTransform ? 50 : 44,
        maxTimer: isTransform ? 50 : 44,
      };
      this.vfx.flash(fighter.cfg.themeColor, 0.55);
    }

    activateDomain(type, owner, isFull) {
      const wasEnemyDomain = this.domain && this.domain.owner !== owner;
      const duration = type === 'void'
        ? (isFull ? 350 : 185)
        : (isFull ? 410 : 340);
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
      if (wasEnemyDomain) {
        this.vfx.addFloatText(owner.x, owner.y - 148, '领域压制 !!', '#fde047', 26);
      }
      this.el.domainBanner.classList.remove('hidden');
      if (type === 'void') {
        this.el.domainBannerText.textContent = isFull
          ? '完全领域展开 · 无量空处 (UNLIMITED VOID)'
          : '0.2秒领域 · 无量空处';
      } else {
        this.el.domainBannerText.textContent = isFull
          ? '真·领域展开 · 伏魔御厨子 (HEIAN SHRINE)'
          : '领域展开 · 伏魔御厨子 (MALEVOLENT SHRINE)';
      }
    }

    updateDomain() {
      if (!this.domain) {
        this.el.domainBanner.classList.add('hidden');
        return;
      }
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
        // True Form Shrine finale: Detonate Thermobaric Fuga fire pillar right as Domain ends!
        if (this.domain.isFull && this.domain.timer === 18 && foe.state !== 'ko') {
          this.vfx.addFloatText(this.domain.owner.x, this.domain.owner.y - 140, '终焉·灶「开」!!', '#f97316', 26);
          this.vfx.spawnFugaPillar(this.domain.owner, foe.x, this.domain.owner.facing, this, true);
        }
      }

      const pct = Math.max(0, (this.domain.timer / this.domain.maxTimer) * 100);
      this.el.domainTimerFill.style.width = `${pct}%`;

      if (this.domain.timer <= 0 || this.roundPhase !== 'fight') {
        this.domain = null;
        this.el.domainBanner.classList.add('hidden');
      }
    }

    onFighterKO(loser, winner) {
      if (this.mode === 'training') {
        loser.hp = loser.maxHp;
        loser.state = 'hitstun';
        loser.stateTimer = 20;
        return;
      }
      if (this.roundPhase !== 'fight') return;
      this.roundPhase = 'ko';
      this.phaseTimer = 115;
      this.hitstop = 18;
      this.addShake(16);
      this.vfx.flash('#ffffff', 0.65);

      const champ = winner || (loser === this.p1 ? this.p2 : this.p1);
      champ.roundsWon++;
      if (champ.state !== 'ko') champ.state = 'win';

      this.showAnnouncement('K.O.!!', `${champ.getDisplayName()} 胜出!`);
      this.updateHUD();
    }

    finishRoundByTimeout() {
      if (this.roundPhase !== 'fight') return;
      this.roundPhase = 'ko';
      this.phaseTimer = 110;
      const winner = this.p1.hp >= this.p2.hp ? this.p1 : this.p2;
      winner.roundsWon++;
      winner.state = 'win';
      this.showAnnouncement('TIME UP!', `${winner.getDisplayName()} 判定胜出!`);
      this.updateHUD();
    }

    step() {
      this.stage.update();

      if (this.screen !== 'battle' || this.paused) {
        this.input.endFrame();
        return;
      }

      if (this.cutin) {
        this.cutin.timer--;
        if (this.cutin.timer <= 0) this.cutin = null;
        this.input.endFrame();
        return;
      }

      if (this.hitstop > 0) {
        this.hitstop--;
        if (this.shakeMag > 0) this.shakeMag *= 0.85;
        this.input.endFrame();
        return;
      }

      if (this.roundPhase === 'intro') {
        this.phaseTimer--;
        if (this.phaseTimer === 26) {
          this.showAnnouncement('FIGHT!!', '咒力全开');
        } else if (this.phaseTimer <= 0) {
          this.roundPhase = 'fight';
          this.hideAnnouncement();
        }
      } else if (this.roundPhase === 'fight') {
        if (this.mode === 'training') {
          this.p1.qi = JJK.MAX_QI;
          this.p2.qi = JJK.MAX_QI;
          if (this.p2.state === 'idle' && this.p2.hp < this.p2.maxHp) {
            this.p2.hp = Math.min(this.p2.maxHp, this.p2.hp + 8);
          }
          if (this.p1.state === 'idle' && this.p1.hp < this.p1.maxHp) {
            this.p1.hp = Math.min(this.p1.maxHp, this.p1.hp + 8);
          }
        } else {
          this.timerFrames++;
          if (this.timerFrames >= 60) {
            this.timerFrames = 0;
            this.roundTimer = Math.max(0, this.roundTimer - 1);
            if (this.roundTimer === 0) this.finishRoundByTimeout();
          }
        }
      } else if (this.roundPhase === 'ko') {
        this.phaseTimer--;
        if (this.phaseTimer <= 0) {
          if (this.p1.roundsWon >= JJK.WINS_NEEDED || this.p2.roundsWon >= JJK.WINS_NEEDED) {
            this.showMatchResult();
          } else {
            this.roundNumber++;
            this.startRound();
          }
        }
      }

      const p1Input = this.input.readPlayer(JJK.P1_KEYS);
      let p2Input;
      if (this.mode === 'pvp') {
        p2Input = this.input.readPlayer(JJK.P2_KEYS);
      } else if (this.mode === 'training') {
        p2Input = {
          left: false, right: false, up: false, down: false,
          attackDown: false, jumpDown: false,
          attackPressed: false, jumpPressed: false, dashPressed: false,
          rangedPressed: false, specialPressed: false, ultPressed: false,
        };
      } else {
        p2Input = this.ai.getInput(this.p2, this.p1, this);
      }

      this.p1.update(p1Input, this.p2, this);
      this.p2.update(p2Input, this.p1, this);
      this.updateDomain();
      this.vfx.update([this.p1, this.p2], this);

      const midX = (this.p1.x + this.p2.x) * 0.5;
      const targetCam = Math.max(0, Math.min(JJK.STAGE_W - JJK.GAME_W, midX - JJK.GAME_W * 0.5));
      this.camX += (targetCam - this.camX) * 0.14;

      if (this.shakeMag > 0.2) this.shakeMag *= 0.84;
      else this.shakeMag = 0;

      if (this.p1LagHp > this.p1.hp) this.p1LagHp = Math.max(this.p1.hp, this.p1LagHp - 6);
      else this.p1LagHp = this.p1.hp;
      if (this.p2LagHp > this.p2.hp) this.p2LagHp = Math.max(this.p2.hp, this.p2LagHp - 6);
      else this.p2LagHp = this.p2.hp;

      this.updateHUD();
      this.input.endFrame();
    }

    showMatchResult() {
      this.roundPhase = 'matchOver';
      this.screen = 'result';
      this.hideAnnouncement();
      const winner = this.p1.roundsWon >= this.p2.roundsWon ? this.p1 : this.p2;
      this.el.resultTitle.textContent = `${winner.getDisplayName()} (${winner.slot === 1 ? '1P' : this.el.p2Badge.textContent}) 获胜!`;
      this.el.resultTitle.style.color = winner.cfg.themeColor;
      this.el.resultQuote.textContent = winner.transformed ? winner.cfg.awakenedWinQuote : winner.cfg.winQuote;
      this.el.result.classList.remove('hidden');
    }

    updateHUD() {
      if (!this.p1 || !this.p2) return;

      const updateFighterHUD = (f, lagHp, hpFill, hpLag, hpText, guardFill, qiLv, transformHint, qiSegs, roundsEl, comboEl, cdU, cdI, cdO, portraitEl) => {
        const hpPct = (f.hp / f.maxHp) * 100;
        const lagPct = (lagHp / f.maxHp) * 100;
        hpFill.style.width = `${hpPct}%`;
        hpFill.classList.toggle('low', hpPct < 25);
        hpLag.style.width = `${lagPct}%`;
        hpText.textContent = `${Math.ceil(f.hp)} / ${f.maxHp}`;
        guardFill.style.width = `${(f.guard / JJK.MAX_GUARD) * 100}%`;

        const lv = Math.floor(f.qi / JJK.QI_BAR);
        qiLv.textContent = f.transformed ? (lv >= 3 ? '二段·MAX!' : `二段 LV.${lv}`) : (lv >= 3 ? 'MAX!' : `LV.${lv}`);
        qiLv.classList.toggle('max', lv >= 3 || f.transformed);

        // Pulsing J+K Transform prompt when MAX Qi & still Form 1!
        const showTransform = f.canTransform();
        transformHint.classList.toggle('hidden', !showTransform);

        for (let i = 0; i < 3; i++) {
          const fill = Math.max(0, Math.min(100, f.qi - i * JJK.QI_BAR));
          qiSegs[i].style.width = `${fill}%`;
          qiSegs[i].classList.toggle('full', fill >= 100);
        }

        // Keep portrait synced with Form 1 / Form 2
        if (f.slot === 1 && this.p1PortraitForm !== f.transformed) {
          this.p1PortraitForm = f.transformed;
          this.drawHUDPortrait(portraitEl, f.charId, f.transformed);
        } else if (f.slot === 2 && this.p2PortraitForm !== f.transformed) {
          this.p2PortraitForm = f.transformed;
          this.drawHUDPortrait(portraitEl, f.charId, f.transformed);
        }

        cdU.classList.toggle('ready', f.uCooldown <= 0);
        cdI.classList.toggle('ready', f.iCooldown <= 0 && f.qi >= 100);
        cdO.classList.toggle('ult-ready', f.qi >= 300);

        const orbs = roundsEl.querySelectorAll('.orb');
        orbs.forEach((orb, idx) => orb.classList.toggle('won', idx < f.roundsWon));

        if (f.comboCount >= 2) {
          comboEl.classList.remove('hidden');
          comboEl.querySelector('.combo-num').textContent = f.comboCount;
          comboEl.querySelector('.combo-sub').textContent = f.comboLabel || '';
        } else {
          comboEl.classList.add('hidden');
        }
      };

      updateFighterHUD(
        this.p1, this.p1LagHp,
        this.el.p1HpFill, this.el.p1HpLag, this.el.p1HpText, this.el.p1Guard,
        this.el.p1QiLv, this.el.p1TransformHint, this.el.p1QiSegs, this.el.p1Rounds, this.el.p1Combo,
        this.el.p1CdU, this.el.p1CdI, this.el.p1CdO, this.el.p1Portrait
      );
      updateFighterHUD(
        this.p2, this.p2LagHp,
        this.el.p2HpFill, this.el.p2HpLag, this.el.p2HpText, this.el.p2Guard,
        this.el.p2QiLv, this.el.p2TransformHint, this.el.p2QiSegs, this.el.p2Rounds, this.el.p2Combo,
        this.el.p2CdU, this.el.p2CdI, this.el.p2CdO, this.el.p2Portrait
      );

      this.el.timer.textContent = this.mode === 'training' ? '∞' : String(this.roundTimer).padStart(2, '0');
    }

    renderCutinOverlay(ctx) {
      if (!this.cutin) return;
      const c = this.cutin;
      const W = JJK.GAME_W;
      const H = JJK.GAME_H;
      const progress = 1 - c.timer / c.maxTimer;
      const slideIn = Math.min(1, progress * 5.2);

      ctx.save();
      ctx.fillStyle = c.isTransform ? 'rgba(4, 6, 16, 0.86)' : 'rgba(3, 5, 12, 0.78)';
      ctx.fillRect(0, 0, W, H);

      const bandY = H * 0.32;
      const bandH = 166;
      const theme = c.isTransform ? '#fde047' : (c.charId === 'gojo' ? '#38bdf8' : '#f43f5e');
      const accent = c.charId === 'gojo' ? '#4c1d95' : '#991b1b';

      const grad = ctx.createLinearGradient(0, bandY, W, bandY + bandH);
      grad.addColorStop(0, '#070912');
      grad.addColorStop(0.5, accent);
      grad.addColorStop(1, '#070912');
      ctx.fillStyle = grad;
      ctx.fillRect(0, bandY, W, bandH);

      ctx.fillStyle = theme;
      ctx.fillRect(0, bandY, W, 5);
      ctx.fillRect(0, bandY + bandH - 5, W, 5);

      // Dramatic cel-shaded anime close-up cut-in banner!
      const banner = JJK.Sprites.getCutin(c.charId, c.transformed);
      const drawW = 420;
      const drawH = 156;
      const startX = c.fighter.slot === 1 ? -drawW : W;
      const targetX = c.fighter.slot === 1 ? 30 : W - drawW - 30;
      const bx = startX + (targetX - startX) * slideIn;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(banner, bx, bandY + 5, drawW, drawH);

      // Tag + Title + Subtitle
      const textX = c.fighter.slot === 1 ? 470 : 42;
      ctx.textAlign = 'left';
      if (c.isTransform) {
        ctx.font = '900 14px "Microsoft YaHei", sans-serif';
        ctx.fillStyle = '#fde047';
        ctx.fillText('⚡ AWAKENING · 二段变身觉醒 ⚡', textX, bandY + 38);
      }
      ctx.font = '900 italic 38px "Microsoft YaHei", sans-serif';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#000000';
      ctx.strokeText(c.title, textX, bandY + 86);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(c.title, textX, bandY + 86);

      ctx.font = '700 17px "Microsoft YaHei", sans-serif';
      ctx.fillStyle = c.charId === 'gojo' ? '#bae6fd' : '#fecdd3';
      ctx.fillText(c.subtitle, textX + 2, bandY + 124);
      ctx.restore();
    }

    render() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, JJK.GAME_W, JJK.GAME_H);

      this.stage.renderSkyAndDomains(ctx, this.camX, this.domain);

      if (this.screen === 'title') {
        ctx.save();
        ctx.translate(-this.camX, 0);
        this.stage.renderWorldGround(ctx, null);
        ctx.restore();
        return;
      }

      const sx = this.shakeMag > 0 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;
      const sy = this.shakeMag > 0 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;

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

      if (this.vfx.flashAlpha > 0) {
        ctx.save();
        ctx.globalAlpha = this.vfx.flashAlpha;
        ctx.fillStyle = this.vfx.flashColor;
        ctx.fillRect(0, 0, JJK.GAME_W, JJK.GAME_H);
        ctx.restore();
      }

      if (this.cutin) {
        this.renderCutinOverlay(ctx);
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
