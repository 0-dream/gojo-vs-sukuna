window.JJK = window.JJK || {};

(function (JJK) {
  const FRAME_SIZE = 220;
  const FOOT_Y = 206;
  const FRAME_COUNT = 8;

  const FORMS = ['gojo_base', 'gojo_awakened', 'sukuna_base', 'sukuna_awakened'];
  const STAGES = ['shinjuku', 'void', 'shrine'];

  const sheets = {};
  const busts = {};
  const portraits = {};
  const cutins = {};
  const stages = {};
  const frameCache = {}; // formKey -> Array(8) of 220x220 canvases

  let initialized = false;

  function formKey(charId, transformed) {
    const id = charId === 'sukuna' ? 'sukuna' : 'gojo';
    return `${id}_${transformed ? 'awakened' : 'base'}`;
  }

  function isReady(img) {
    return Boolean(img && img.complete && img.naturalWidth > 0);
  }

  function makeEmptyFrame(sheet, idx) {
    const c = document.createElement('canvas');
    c.width = FRAME_SIZE;
    c.height = FRAME_SIZE;
    c.sheet = sheet;
    c.frameIdx = idx;
    return c;
  }

  function sliceSheetIntoFrames(key, img) {
    const arr = frameCache[key];
    if (!arr || !isReady(img)) return;
    for (let i = 0; i < FRAME_COUNT; i++) {
      const c = arr[i];
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, FRAME_SIZE, FRAME_SIZE);
      ctx.drawImage(
        img,
        i * FRAME_SIZE, 0, FRAME_SIZE, FRAME_SIZE,
        0, 0, FRAME_SIZE, FRAME_SIZE
      );
      c.sheet = img;
      c.frameIdx = i;
    }
  }

  function notifyGameAssetsUpdated(kind) {
    const g = window.game;
    if (!g) return;
    if (kind === 'sprite' && typeof g.renderTitlePreviews === 'function') {
      g.renderTitlePreviews();
    }
    if (kind === 'hud' && typeof g.drawHUDPortrait === 'function' && g.el) {
      if (g.p1 && g.el.p1Portrait) {
        g.drawHUDPortrait(g.el.p1Portrait, g.p1.charId, g.p1.transformed);
      }
      if (g.p2 && g.el.p2Portrait) {
        g.drawHUDPortrait(g.el.p2Portrait, g.p2.charId, g.p2.transformed);
      }
    }
  }

  function loadImage(src, onLoad) {
    const img = new Image();
    img.decoding = 'async';
    if (onLoad) {
      img.addEventListener('load', () => onLoad(img));
    }
    img.src = src;
    return img;
  }

  function init() {
    if (initialized) return;
    initialized = true;

    for (const key of FORMS) {
      // Pre-create 8 transparent 220x220 frame canvases so sync callers (e.g. title previews) never throw
      frameCache[key] = [];
      const sheet = loadImage(`assets/sprites/${key}.png`, (loaded) => {
        sliceSheetIntoFrames(key, loaded);
        notifyGameAssetsUpdated('sprite');
      });
      sheets[key] = sheet;

      for (let i = 0; i < FRAME_COUNT; i++) {
        frameCache[key].push(makeEmptyFrame(sheet, i));
      }
      if (isReady(sheet)) {
        sliceSheetIntoFrames(key, sheet);
      }

      busts[key] = loadImage(`assets/portraits/${key}_bust.png`);
      portraits[key] = loadImage(`assets/portraits/${key}_hud.png`, () => {
        notifyGameAssetsUpdated('hud');
      });
      cutins[key] = loadImage(`assets/portraits/${key}_cutin.png`);
    }

    for (const name of STAGES) {
      stages[name] = loadImage(`assets/stages/${name}.jpg`);
    }
  }

  // Map combat pose names -> 8-frame BVN strip index (0..7)
  // 0: Idle, 1: Sprint/Dash, 2: Melee Strike, 3: Guard,
  // 4: Ranged/Special Cast, 5: Midair Jump/Fall, 6: Domain/Ult Hand-sign, 7: Hit/KO
  function getPoseFrameIndex(poseName) {
    if (!poseName) return 0;
    if (poseName.startsWith('idle')) return 0;
    if (poseName.startsWith('run') || poseName === 'dash') return 1;
    if (poseName === 'j1' || poseName === 'j2' || poseName === 'j3' || poseName === 'wj' || poseName === 'airJ') return 2;
    if (poseName === 'guard') return 3;
    if (poseName === 'u' || poseName === 'wu' || poseName === 'i' || poseName === 'si' || poseName === 'wu_kamutoke') return 4;
    if (poseName === 'jump' || poseName === 'fall') return 5;
    if (poseName === 'o' || poseName === 'wo' || poseName === 'transform' || poseName === 'win') return 6;
    if (poseName === 'hit' || poseName === 'ko') return 7;
    return 0;
  }

  function getSpriteSheet(charId, transformed) {
    if (!initialized) init();
    return sheets[formKey(charId, transformed)];
  }

  function getFrame(charId, transformed, poseName) {
    if (!initialized) init();
    const key = formKey(charId, transformed);
    const idx = getPoseFrameIndex(poseName);
    const arr = frameCache[key];
    return arr ? arr[idx] : makeEmptyFrame(sheets[key], idx);
  }

  function getBust(charId, transformed) {
    if (!initialized) init();
    return busts[formKey(charId, transformed)];
  }

  function getPortrait(charId, transformed) {
    if (!initialized) init();
    return portraits[formKey(charId, transformed)];
  }

  function getCutin(charId, transformed) {
    if (!initialized) init();
    return cutins[formKey(charId, transformed)];
  }

  function getStage(name) {
    if (!initialized) init();
    return stages[name] || stages.shinjuku;
  }

  JJK.Sprites = {
    FRAME_SIZE,
    FOOT_Y,
    init,
    isReady,
    getSpriteSheet,
    getPoseFrameIndex,
    getFrame,
    getBust,
    getPortrait,
    getCutin,
    getStage,
  };
})(window.JJK);
