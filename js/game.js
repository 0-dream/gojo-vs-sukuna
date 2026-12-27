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

      this.mode = 'cpu'; // cpu, pvp, training
      this.p1Char = 'gojo';
      this.difficulty = 'normal';
      this.previewForm2 = false;

      // Screens: title -> select -> vs_splash -> battle -> result
      this.screen = 'title';
      this.uiTick = 0;
      this.selectAnim = 0;
      this.vsSplash = null;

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
      this.bindUI();
      this.syncSelectUI();
      this.lastTime = performance.now();
      this.accum = 0;
      requestAnimationFrame((t) => this.loop(t));
    }

    cacheDOM() {
      this.el = {
        hud: document.getElementById('battle-hud'),
        title: document.getElementById('title-screen'),
        select: document.getElementById('select-screen'),
        result: document.getElementById('result-screen'),
        movelist: document.getElementById('movelist-modal'),
        btnPause: document.getElementById('btn-pause'),
        diffCard: document.getElementById('diff-card'),
        selectModeTag: document.getElementById('select-mode-tag'),
        btnFormPreview: document.getElementById('btn-toggle-form-preview'),

        selP1Name: document.getElementById('sel-p1-name'),
        selP1Form: document.getElementById('sel-p1-form'),
        selP1Skills: document.getElementById('sel-p1-skills'),
        selP2Slot: document.getElementById('sel-p2-slot'),
        selP2Name: document.getElementById('sel-p2-name'),
        selP2Form: document.getElementById('sel-p2-form'),
        selP2Skills: document.getElementById('sel-p2-skills'),
        tileGojoImg: document.getElementById('tile-gojo-img'),
        tileSukunaImg: document.getElementById('tile-sukuna-img'),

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

    bindUI() {
      // Title Menu Blades -> Open BVN Character Select or Move List!
      document.querySelectorAll('#title-menu .bvn-blade').forEach((btn) => {
        btn.addEventListener('click', () => {
          const act = btn.dataset.action;
          if (act === 'moves') {
            this.toggleMoveList();
            return;
          }
          this.mode = act;
          this.showSelectScreen();
        });
      });

      document.getElementById('btn-select-back').addEventListener('click', () => this.showTitle());

      // Toggle Form 1 <-> Form 2 Live Preview on Character Select!
      this.el.btnFormPreview.addEventListener('click', () => {
        this.previewForm2 = !this.previewForm2;
        this.selectAnim = 0;
        this.syncSelectUI();
      });

      // Roster Tile Click
      document.querySelectorAll('#char-group .roster-tile').forEach((tile) => {
        tile.addEventListener('click', () => {
          this.p1Char = tile.dataset.char;
          this.selectAnim = 0;
          this.syncSelectUI();
        });
      });

      // Difficulty Blades
      document.querySelectorAll('#diff-group .diff-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('#diff-group .diff-btn').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          this.difficulty = btn.dataset.diff;
          this.ai.setDifficulty(this.difficulty);
        });
      });

      // FIGHT! -> Launches BVN Pre-Fight VS Clash Splash -> Battle!
      document.getElementById('btn-start-game').addEventListener('click', () => this.launchVSSplash());
      document.getElementById('btn-rematch').addEventListener('click', () => this.launchVSSplash());
      document.getElementById('btn-back-menu').addEventListener('click', () => this.showTitle());

      document.getElementById('btn-movelist').addEventListener('click', () => this.toggleMoveList());
      document.getElementById('btn-close-moves').addEventListener('click', () => {
        this.el.movelist.classList.add('hidden');
        this.paused = false;
      });
      this.el.btnPause.addEventListener('click', () => this.showTitle());

      window.addEventListener('keydown', (e) => {
        if (e.code === 'KeyH') {
          this.toggleMoveList();
        } else if (e.code === 'KeyR' && this.screen === 'battle' && this.mode === 'training') {
          this.p1.transformed = false;
          this.p2.transformed = false;
          this.refreshFighterMeta(this.p1);
          this.refreshFighterMeta(this.p2);
          this.vfx.addFloatText(this.p1.x, this.p1.y - 135, '重置为一形态', '#cbd5e1', 16);
        } else if (e.code === 'Escape') {
          if (!this.el.movelist.classList.contains('hidden')) {
            this.el.movelist.classList.add('hidden');
            this.paused = false;
          } else if (this.screen === 'select') {
            this.showTitle();
          } else if (this.screen === 'battle' || this.screen === 'vs_splash' || this.screen === 'result') {
            this.showTitle();
          }
        }
      });
    }

    toggleMoveList() {
      const wasHidden = this.el.movelist.classList.contains('hidden');
      this.el.movelist.classList.toggle('hidden', !wasHidden);
      if (this.screen === 'battle') this.paused = wasHidden;
    }

    syncSelectUI() {
      const p2Char = this.p1Char === 'gojo' ? 'sukuna' : 'gojo';
      const c1 = JJK.ROSTER[this.p1Char];
      const c2 = JJK.ROSTER[p2Char];

      const modeNames = {
        cpu: '单人对战 · VS COM',
        pvp: '双人同屏 · VS 2P',
        training: '无限训练 · TRAINING (无限咒力)',
      };
      this.el.selectModeTag.textContent = modeNames[this.mode] || modeNames.cpu;
      this.el.diffCard.classList.toggle('hidden', this.mode !== 'cpu');

      this.el.btnFormPreview.classList.toggle('active', this.previewForm2);
      this.el.btnFormPreview.textContent = this.previewForm2 ? '⚡ 当前预览：二段觉醒' : '⚡ 预览二段形态';

      // Swap tile avatars cleanly when previewing Form 2!
      const suffix = this.previewForm2 ? 'awakened' : 'base';
      this.el.tileGojoImg.src = `assets/portraits/gojo_${suffix}_hud.png`;
      this.el.tileSukunaImg.src = `assets/portraits/sukuna_${suffix}_hud.png`;

      document.querySelectorAll('#char-group .roster-tile').forEach((tile) => {
        const id = tile.dataset.char;
        tile.classList.toggle('active', id === this.p1Char);
        tile.classList.toggle('rival', id === p2Char);
        tile.querySelector('.c-p2').textContent = this.mode === 'pvp' ? '2P' : (this.mode === 'training' ? '木桩' : 'CPU');
      });

      this.el.selP1Name.textContent = this.previewForm2 ? c1.awakenedName : c1.name;
      this.el.selP1Name.className = `plate-name ${this.p1Char === 'gojo' ? 'gojo-txt' : 'sukuna-txt'}`;
      this.el.selP1Form.textContent = this.p1Char === 'gojo'
        ? (this.previewForm2 ? '二段形态：摘下眼罩 · 新宿六眼全开' : '一段：高专黑眼罩 ⇄ 满气 J+K 六眼解放')
        : (this.previewForm2 ? '二段形态：平安京四手双面真身' : '一段：受肉和服 ⇄ 满气 J+K 四手真身');
      this.el.selP1Skills.textContent = this.p1Char === 'gojo'
        ? '苍 · 赫 · 反转自愈 · 无限制茈 · 无量空处'
        : '解 · 捌 · 神武解天雷 · 伏魔御厨子 · 世界斩';

      this.el.selP2Slot.textContent = this.mode === 'pvp' ? '2P PLAYER' : (this.mode === 'training' ? 'TRAINING DUMMY' : 'CPU RIVAL');
      this.el.selP2Name.textContent = this.previewForm2 ? c2.awakenedName : c2.name;
      this.el.selP2Name.className = `plate-name ${p2Char === 'gojo' ? 'gojo-txt' : 'sukuna-txt'}`;
      this.el.selP2Form.textContent = p2Char === 'gojo'
        ? (this.previewForm2 ? '二段形态：摘下眼罩 · 新宿六眼全开' : '一段：高专黑眼罩 ⇄ 满气 J+K 六眼解放')
        : (this.previewForm2 ? '二段形态：平安京四手双面真身' : '一段：受肉和服 ⇄ 满气 J+K 四手真身');
      this.el.selP2Skills.textContent = p2Char === 'gojo'
        ? '苍 · 赫 · 反转自愈 · 无限制茈 · 无量空处'
        : '解 · 捌 · 神武解天雷 · 伏魔御厨子 · 世界斩';
    }

    showTitle() {
      this.screen = 'title';
      this.paused = false;
      this.domain = null;
      this.cutin = null;
      this.vsSplash = null;
      this.uiTick = 0;
      this.el.title.classList.remove('hidden');
      this.el.select.classList.add('hidden');
      this.el.hud.classList.add('hidden');
      this.el.result.classList.add('hidden');
      this.el.movelist.classList.add('hidden');
      this.el.btnPause.classList.add('hidden');
    }

    showSelectScreen() {
      this.screen = 'select';
      this.selectAnim = 0;
      this.syncSelectUI();
      this.el.title.classList.add('hidden');
      this.el.select.classList.remove('hidden');
      this.el.hud.classList.add('hidden');
      this.el.result.classList.add('hidden');
      this.el.btnPause.classList.add('hidden');
    }

    launchVSSplash() {
      // Dramatic ~1.35s 4399 BVN Pre-Fight VS Clash Splash before Round 1!
      const p2Char = this.p1Char === 'gojo' ? 'sukuna' : 'gojo';
      this.screen = 'vs_splash';
      this.vsSplash = {
        p1Char: this.p1Char,
        p2Char,
        timer: 84,
        maxTimer: 84,
      };
      this.el.title.classList.add('hidden');
      this.el.select.classList.add('hidden');
      this.el.result.classList.add('hidden');
      this.el.movelist.classList.add('hidden');
      this.el.hud.classList.add('hidden');
      this.el.btnPause.classList.remove('hidden');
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
      this.el.select.classList.add('hidden');
      this.el.result.classList.add('hidden');
      this.el.movelist.classList.add('hidden');
      this.el.hud.classList.remove('hidden');
      this.el.btnPause.classList.remove('hidden');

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
      const img = JJK.Sprites.getPortrait(charId, transformed);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (JJK.Sprites.isReady(img)) {
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      } else {
        // Retry once loaded
        img.addEventListener('load', () => {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        }, { once: true });
      }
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
      this.phaseTimer = 72;

      this.el.roundLabel.textContent = this.mode === 'training' ? 'TRAINING' : `ROUND ${this.roundNumber}`;
      this.showAnnouncement(
        this.mode === 'training' ? 'TRAINING' : `ROUND ${this.roundNumber}`,
        this.mode === 'training' ? '按 J+K 变身二段 · 按 R 重置形态' : '新宿人外魔境决战'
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
      this.uiTick++;
      this.stage.update();

      if (this.screen === 'select') {
        this.selectAnim++;
        this.input.endFrame();
        return;
      }

      if (this.screen === 'vs_splash' && this.vsSplash) {
        this.vsSplash.timer--;
        if (this.vsSplash.timer <= 0) {
          this.vsSplash = null;
          this.startMatch();
        }
        this.input.endFrame();
        return;
      }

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

        transformHint.classList.toggle('hidden', !f.canTransform());

        for (let i = 0; i < 3; i++) {
          const fill = Math.max(0, Math.min(100, f.qi - i * JJK.QI_BAR));
          qiSegs[i].style.width = `${fill}%`;
          qiSegs[i].classList.toggle('full', fill >= 100);
        }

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

    // ==================== 4399 BVN DYNAMIC ANIMATED TITLE CANVAS ====================
    renderTitleBackdrop(ctx) {
      const W = JJK.GAME_W;
      const H = JJK.GAME_H;
      const t = this.uiTick;
      const slide = Math.min(1, t / 28);
      const ease = 1 - Math.pow(1 - slide, 3);
      const bob = Math.sin(t * 0.045) * 6;

      // Slowly panning illustrated Shinjuku battlefield
      const panX = (JJK.STAGE_W - W) * 0.5 + Math.sin(t * 0.008) * 90;
      this.stage.renderSkyAndDomains(ctx, panX, null);

      // Dramatic cyan-left / crimson-right BVN arcade color wash
      const wash = ctx.createLinearGradient(0, 0, W, 0);
      wash.addColorStop(0, 'rgba(2, 132, 199, 0.36)');
      wash.addColorStop(0.5, 'rgba(8, 6, 14, 0.55)');
      wash.addColorStop(1, 'rgba(190, 18, 60, 0.4)');
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, W, H);

      // Diagonal speedlines radiating from center clash!
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 16; i++) {
        const ox = ((i * 80 + t * 2.5) % (W + 240)) - 120;
        ctx.beginPath();
        ctx.moveTo(ox, 0);
        ctx.lineTo(ox - 160, H);
        ctx.stroke();
      }
      ctx.restore();

      // Giant Facing Anime Busts: Awakened Gojo (Left) vs Heian 4-Arm Sukuna (Right)!
      const gojoBust = JJK.Sprites.getBust('gojo', true);
      const sukunaBust = JJK.Sprites.getBust('sukuna', true);

      if (JJK.Sprites.isReady(gojoBust)) {
        const h = 470;
        const w = (gojoBust.naturalWidth / gojoBust.naturalHeight) * h;
        const gx = -120 + ease * 135;
        ctx.save();
        ctx.shadowColor = 'rgba(56, 189, 248, 0.75)';
        ctx.shadowBlur = 24;
        ctx.drawImage(gojoBust, gx, H - h + 28 + bob, w, h);
        ctx.restore();
      }

      if (JJK.Sprites.isReady(sukunaBust)) {
        const h = 475;
        const w = (sukunaBust.naturalWidth / sukunaBust.naturalHeight) * h;
        const sx = W - w + 135 - ease * 145;
        ctx.save();
        ctx.shadowColor = 'rgba(244, 63, 94, 0.8)';
        ctx.shadowBlur = 26;
        ctx.drawImage(sukunaBust, sx, H - h + 32 - bob, w, h);
        ctx.restore();
      }

      // Blazing diagonal anime clash line slicing between Gojo & Sukuna
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(W * 0.56, 0);
      ctx.lineTo(W * 0.44, H);
      ctx.stroke();
      ctx.restore();

      // Dark bottom cinematic gradient for crisp menu legibility
      const vig = ctx.createLinearGradient(0, H * 0.42, 0, H);
      vig.addColorStop(0, 'rgba(6, 6, 12, 0)');
      vig.addColorStop(0.65, 'rgba(6, 6, 12, 0.62)');
      vig.addColorStop(1, 'rgba(6, 6, 12, 0.92)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, H * 0.42, W, H * 0.58);
    }

    // ==================== 4399 BVN CHARACTER SELECT STAGE CANVAS ====================
    renderSelectBackdrop(ctx) {
      const W = JJK.GAME_W;
      const H = JJK.GAME_H;
      const t = this.uiTick;
      const ease = 1 - Math.pow(1 - Math.min(1, this.selectAnim / 18), 3);
      const bob = Math.sin(t * 0.06) * 4;
      const p2Char = this.p1Char === 'gojo' ? 'sukuna' : 'gojo';

      // Illustrated Shinjuku backdrop darkened for crisp contrast
      this.stage.renderSkyAndDomains(ctx, (JJK.STAGE_W - W) * 0.5, null);
      ctx.fillStyle = 'rgba(7, 8, 16, 0.62)';
      ctx.fillRect(0, 0, W, H);

      // Diagonal split aura backdrop (Left P1 Cyan vs Right P2 Crimson)
      ctx.save();
      ctx.fillStyle = 'rgba(2, 132, 199, 0.22)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(W * 0.54, 0);
      ctx.lineTo(W * 0.46, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(225, 29, 72, 0.22)';
      ctx.beginPath();
      ctx.moveTo(W * 0.54, 0);
      ctx.lineTo(W, 0);
      ctx.lineTo(W, H);
      ctx.lineTo(W * 0.46, H);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Draw Giant 1P Bust (Left, always facing RIGHT!)
      const b1 = JJK.Sprites.getBust(this.p1Char, this.previewForm2);
      if (JJK.Sprites.isReady(b1)) {
        const h = 415;
        const w = (b1.naturalWidth / b1.naturalHeight) * h;
        const flipLeft = this.p1Char === 'sukuna'; // Sukuna raw art faces left -> flip right for 1P!
        ctx.save();
        ctx.translate(-65 + ease * 85 + w * 0.5, 58 + h * 0.5 + bob);
        if (flipLeft) ctx.scale(-1, 1);
        ctx.shadowColor = 'rgba(56, 189, 248, 0.65)';
        ctx.shadowBlur = 20;
        ctx.drawImage(b1, -w * 0.5, -h * 0.5, w, h);
        ctx.restore();
      }

      // Draw Giant 2P Bust (Right, always facing LEFT!)
      const b2 = JJK.Sprites.getBust(p2Char, this.previewForm2);
      if (JJK.Sprites.isReady(b2)) {
        const h = 415;
        const w = (b2.naturalWidth / b2.naturalHeight) * h;
        const flipRight = p2Char === 'gojo'; // Gojo raw art faces right -> flip left for 2P!
        ctx.save();
        ctx.translate(W - w + 65 - ease * 85 + w * 0.5, 58 + h * 0.5 - bob);
        if (flipRight) ctx.scale(-1, 1);
        ctx.shadowColor = 'rgba(244, 63, 94, 0.65)';
        ctx.shadowBlur = 20;
        ctx.drawImage(b2, -w * 0.5, -h * 0.5, w, h);
        ctx.restore();
      }

      // Live Animated BVN Pixel-Art Sprites standing near center-left & center-right!
      const drawMiniSprite = (charId, cx, cy, facing) => {
        const sheet = JJK.Sprites.getSpriteSheet(charId, this.previewForm2);
        if (!JJK.Sprites.isReady(sheet)) return;
        const fSize = JJK.Sprites.FRAME_SIZE;
        const scale = 0.68;
        const breathe = 1 + Math.sin(t * 0.1) * 0.025;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(facing, breathe);
        ctx.drawImage(sheet, 0, 0, fSize, fSize, -fSize * 0.5 * scale, -JJK.Sprites.FOOT_Y * scale, fSize * scale, fSize * scale);
        ctx.restore();
      };
      drawMiniSprite(this.p1Char, W * 0.28, 395, 1);
      drawMiniSprite(p2Char, W * 0.72, 395, -1);
    }

    // ==================== EXPLOSIVE PRE-FIGHT BVN VS CLASH SPLASH ====================
    renderVSSplash(ctx) {
      const s = this.vsSplash;
      if (!s) return;
      const W = JJK.GAME_W;
      const H = JJK.GAME_H;
      const p = 1 - s.timer / s.maxTimer;
      const slam = Math.min(1, p * 4.2);
      const ease = 1 - Math.pow(1 - slam, 4);
      const shake = (p > 0.2 && p < 0.42) ? (Math.random() - 0.5) * 16 : 0;

      ctx.save();
      ctx.translate(shake, shake * 0.6);
      ctx.fillStyle = '#05050a';
      ctx.fillRect(-20, -20, W + 40, H + 40);

      // Left Cyan & Right Crimson Diagonal Slash Panels
      ctx.fillStyle = '#07223d';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(W * 0.58, 0);
      ctx.lineTo(W * 0.42, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#3b0714';
      ctx.beginPath();
      ctx.moveTo(W * 0.58, 0);
      ctx.lineTo(W, 0);
      ctx.lineTo(W, H);
      ctx.lineTo(W * 0.42, H);
      ctx.closePath();
      ctx.fill();

      // High-energy anime speedlines!
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 22; i++) {
        const y = (i / 22) * H;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y + (i % 2 === 0 ? -36 : 36));
        ctx.stroke();
      }
      ctx.restore();

      // Slam Giant 1P Bust from Left
      const b1 = JJK.Sprites.getBust(s.p1Char, false);
      if (JJK.Sprites.isReady(b1)) {
        const h = 480;
        const w = (b1.naturalWidth / b1.naturalHeight) * h;
        const flip = s.p1Char === 'sukuna';
        ctx.save();
        ctx.translate(-340 + ease * 380 + w * 0.5, H - h + 45 + h * 0.5);
        if (flip) ctx.scale(-1, 1);
        ctx.drawImage(b1, -w * 0.5, -h * 0.5, w, h);
        ctx.restore();
      }

      // Slam Giant 2P Bust from Right
      const b2 = JJK.Sprites.getBust(s.p2Char, false);
      if (JJK.Sprites.isReady(b2)) {
        const h = 480;
        const w = (b2.naturalWidth / b2.naturalHeight) * h;
        const flip = s.p2Char === 'gojo';
        ctx.save();
        ctx.translate(W - w + 340 - ease * 380 + w * 0.5, H - h + 45 + h * 0.5);
        if (flip) ctx.scale(-1, 1);
        ctx.drawImage(b2, -w * 0.5, -h * 0.5, w, h);
        ctx.restore();
      }

      // Blazing Center Diagonal Clash Seam
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(W * 0.58, 0);
      ctx.lineTo(W * 0.42, H);
      ctx.stroke();

      // Giant Metallic Fiery VS Emblem crashing in!
      const vsScale = p < 0.25 ? (2.6 - (p / 0.25) * 1.6) : 1.0 + Math.sin(p * 18) * 0.03;
      ctx.save();
      ctx.translate(W * 0.5, H * 0.48);
      ctx.scale(vsScale, vsScale);
      ctx.font = '900 italic 112px "Impact", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 14;
      ctx.strokeStyle = '#000000';
      ctx.strokeText('VS', 0, 0);
      const vg = ctx.createLinearGradient(0, -55, 0, 55);
      vg.addColorStop(0, '#fef9c3');
      vg.addColorStop(0.45, '#f97316');
      vg.addColorStop(1, '#dc2626');
      ctx.fillStyle = vg;
      ctx.fillText('VS', 0, 0);
      ctx.restore();

      // Fighter Name Banners at Bottom Corners
      const n1 = JJK.ROSTER[s.p1Char].name;
      const n2 = JJK.ROSTER[s.p2Char].name;
      ctx.font = '900 italic 42px "Microsoft YaHei", sans-serif';
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#000';
      ctx.textAlign = 'left';
      ctx.strokeText(n1, 36, H - 36);
      ctx.fillStyle = '#bae6fd';
      ctx.fillText(n1, 36, H - 36);

      ctx.textAlign = 'right';
      ctx.strokeText(n2, W - 36, H - 36);
      ctx.fillStyle = '#fecdd3';
      ctx.fillText(n2, W - 36, H - 36);

      // Flash on VS impact & exit fade
      if (p > 0.22 && p < 0.34) {
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.34 - p) * 5})`;
        ctx.fillRect(0, 0, W, H);
      }
      if (p > 0.86) {
        ctx.fillStyle = `rgba(0, 0, 0, ${(p - 0.86) / 0.14})`;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
    }

    // ==================== BVN ULTIMATE & AWAKENING CUT-IN OVERLAY ====================
    renderCutinOverlay(ctx) {
      if (!this.cutin) return;
      const c = this.cutin;
      const W = JJK.GAME_W;
      const H = JJK.GAME_H;
      const progress = 1 - c.timer / c.maxTimer;
      const slideIn = Math.min(1, progress * 5.2);

      ctx.save();
      ctx.fillStyle = c.isTransform ? 'rgba(4, 5, 14, 0.86)' : 'rgba(3, 4, 12, 0.78)';
      ctx.fillRect(0, 0, W, H);

      const bandY = H * 0.31;
      const bandH = 168;
      const theme = c.isTransform ? '#fde047' : (c.charId === 'gojo' ? '#38bdf8' : '#f43f5e');
      const accent = c.charId === 'gojo' ? '#1e3a8a' : '#7f1d1d';

      const grad = ctx.createLinearGradient(0, bandY, W, bandY + bandH);
      grad.addColorStop(0, '#05060d');
      grad.addColorStop(0.5, accent);
      grad.addColorStop(1, '#05060d');
      ctx.fillStyle = grad;
      ctx.fillRect(0, bandY, W, bandH);

      // Speedlines inside cutin band
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 12; i++) {
        const ly = bandY + (i / 12) * bandH;
        ctx.beginPath();
        ctx.moveTo(0, ly);
        ctx.lineTo(W, ly);
        ctx.stroke();
      }

      ctx.fillStyle = theme;
      ctx.fillRect(0, bandY, W, 5);
      ctx.fillRect(0, bandY + bandH - 5, W, 5);

      // Authentic MAPPA Anime Eye/Face Close-Up Cut-in PNG!
      const banner = JJK.Sprites.getCutin(c.charId, c.transformed);
      if (JJK.Sprites.isReady(banner)) {
        const drawW = 436;
        const drawH = 158;
        const startX = c.fighter.slot === 1 ? -drawW : W;
        const targetX = c.fighter.slot === 1 ? 26 : W - drawW - 26;
        const bx = startX + (targetX - startX) * slideIn;
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, bandY + 5, W, bandH - 10);
        ctx.clip();
        ctx.drawImage(banner, bx, bandY + 5, drawW, drawH);
        ctx.restore();
      }

      const textX = c.fighter.slot === 1 ? 476 : 36;
      ctx.textAlign = 'left';
      if (c.isTransform) {
        ctx.font = '900 14px "Microsoft YaHei", sans-serif';
        ctx.fillStyle = '#fde047';
        ctx.fillText('⚡ AWAKENING · 二段变身觉醒 ⚡', textX, bandY + 40);
      }
      ctx.font = '900 italic 38px "Microsoft YaHei", sans-serif';
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#000000';
      ctx.strokeText(c.title, textX, bandY + 90);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(c.title, textX, bandY + 90);

      ctx.font = '800 17px "Microsoft YaHei", sans-serif';
      ctx.fillStyle = c.charId === 'gojo' ? '#bae6fd' : '#fecdd3';
      ctx.fillText(c.subtitle, textX + 2, bandY + 128);
      ctx.restore();
    }

    render() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, JJK.GAME_W, JJK.GAME_H);

      if (this.screen === 'title') {
        this.renderTitleBackdrop(ctx);
        return;
      }

      if (this.screen === 'select') {
        this.renderSelectBackdrop(ctx);
        return;
      }

      if (this.screen === 'vs_splash') {
        this.renderVSSplash(ctx);
        return;
      }

      // Battle / Result Stage Rendering
      this.stage.renderSkyAndDomains(ctx, this.camX, this.domain);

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
