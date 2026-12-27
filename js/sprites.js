window.JJK = window.JJK || {};

(function (JJK) {
  // High-Craft 4399 BVN / Cel-Shaded Anime Fighter Sprite Engine (180x180 crisp offscreen canvases)
  const SPR_W = 180;
  const SPR_H = 180;
  const INK = '#120e1c';

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  // Smooth tapered anime limb with crisp ink outline & cel shading
  function drawTaperedLimb(ctx, x0, y0, x1, y1, r0, r1, fill, shade, highlight, inkWidth) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.max(Math.hypot(dx, dy), 0.001);
    const nx = -dy / len;
    const ny = dx / len;
    const ang = Math.atan2(dy, dx);

    const buildPath = () => {
      ctx.beginPath();
      ctx.arc(x0, y0, r0, ang + Math.PI * 0.5, ang + Math.PI * 1.5);
      ctx.arc(x1, y1, r1, ang - Math.PI * 0.5, ang + Math.PI * 0.5);
      ctx.closePath();
    };

    ctx.save();
    buildPath();
    ctx.fillStyle = fill;
    ctx.fill();

    // Crisp cel shadow clipped inside limb
    if (shade) {
      ctx.save();
      buildPath();
      ctx.clip();
      ctx.beginPath();
      ctx.moveTo(x0 - nx * r0 * 0.15, y0 - ny * r0 * 0.15);
      ctx.lineTo(x1 - nx * r1 * 0.15, y1 - ny * r1 * 0.15);
      ctx.lineTo(x1 - nx * r1 * 1.6, y1 - ny * r1 * 1.6);
      ctx.lineTo(x0 - nx * r0 * 1.6, y0 - ny * r0 * 1.6);
      ctx.closePath();
      ctx.fillStyle = shade;
      ctx.fill();
      if (highlight) {
        ctx.beginPath();
        ctx.moveTo(x0 + nx * r0 * 0.42, y0 + ny * r0 * 0.42);
        ctx.lineTo(x1 + nx * r1 * 0.42, y1 + ny * r1 * 0.42);
        ctx.lineTo(x1 + nx * r1 * 0.85, y1 + ny * r1 * 0.85);
        ctx.lineTo(x0 + nx * r0 * 0.85, y0 + ny * r0 * 0.85);
        ctx.closePath();
        ctx.fillStyle = highlight;
        ctx.fill();
      }
      ctx.restore();
    }

    buildPath();
    ctx.lineWidth = inkWidth || 2.2;
    ctx.strokeStyle = INK;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }

  function drawHand(ctx, x, y, r, skin, shade, claw) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = skin;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    if (claw) {
      ctx.strokeStyle = '#1f1024';
      ctx.lineWidth = 1.6;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(x + r * 0.6, y + i * 2.2);
        ctx.lineTo(x + r + 3.5, y + i * 3.0);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawCurseBand(ctx, x0, y0, x1, y1, t, width, color) {
    const px = x0 + (x1 - x0) * t;
    const py = y0 + (y1 - y0) * t;
    const ang = Math.atan2(y1 - y0, x1 - x0);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(ang);
    ctx.fillStyle = color || '#181122';
    ctx.fillRect(-2.2, -width, 4.4, width * 2);
    ctx.restore();
  }

  function drawBoot(ctx, x, y, color, trim, isSandal) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 3);
    ctx.lineTo(x + 9, y - 2);
    ctx.quadraticCurveTo(x + 14, y + 1, x + 13, y + 4);
    ctx.lineTo(x - 7, y + 4);
    ctx.closePath();
    ctx.fillStyle = isSandal ? '#f1d0b8' : color;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    if (isSandal) {
      ctx.fillStyle = '#5c3c28';
      ctx.fillRect(x - 7, y + 2, 20, 3);
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 1, y - 2);
      ctx.lineTo(x + 7, y + 2);
      ctx.stroke();
    } else if (trim) {
      ctx.fillStyle = trim;
      ctx.fillRect(x - 6, y + 2.2, 18, 2);
    }
    ctx.restore();
  }

  // Sculpted anime curved hair spike
  function drawHairLock(ctx, bx, by, tx, ty, w, fill, shade) {
    const dx = tx - bx;
    const dy = ty - by;
    const len = Math.max(Math.hypot(dx, dy), 1);
    const nx = -dy / len;
    const ny = dx / len;
    const mx = (bx + tx) * 0.5 + nx * w * 0.35;
    const my = (by + ty) * 0.5 + ny * w * 0.35;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(bx + nx * w, by + ny * w);
    ctx.quadraticCurveTo(mx + nx * w * 0.4, my + ny * w * 0.4, tx, ty);
    ctx.quadraticCurveTo(mx - nx * w * 0.5, my - ny * w * 0.5, bx - nx * w, by - ny * w);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (shade) {
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(mx - nx * w * 0.15, my - ny * w * 0.15, tx, ty);
      ctx.quadraticCurveTo(mx - nx * w * 0.5, my - ny * w * 0.5, bx - nx * w, by - ny * w);
      ctx.closePath();
      ctx.fillStyle = shade;
      ctx.fill();
    }
    ctx.lineWidth = 1.9;
    ctx.strokeStyle = INK;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }

  // ==================== 180x180 ANIME SKELETAL POSE LIBRARY ====================
  // Center X = 90, Ground Feet Y = 164
  function getPose(poseName) {
    const base = {
      hx: 90, hy: 48,
      shX: 88, shY: 74,
      hipX: 88, hipY: 114,
      lean: 0, flow: 0,
      bKnee: [76, 139], bFoot: [66, 161],
      fKnee: [101, 139], fFoot: [113, 161],
      bSh: [78, 76], bElb: [68, 95], bHand: [74, 110],
      fSh: [98, 76], fElb: [110, 94], fHand: [120, 86],
      // Heian 4-Arm Sukuna Lower Arms
      lbSh: [80, 96], lbElb: [68, 110], lbHand: [87, 108],
      lfSh: [96, 96], lfElb: [110, 110], lfHand: [97, 108],
      aura: null,
      sixEyes: false,
      slash: null,
      kamutoke: false,
    };

    switch (poseName) {
      case 'idle0': return base;
      case 'idle1':
        return {
          ...base,
          hy: 50, shY: 76, hipY: 115, flow: 2,
          bElb: [67, 97], bHand: [74, 112],
          fElb: [111, 96], fHand: [122, 88],
          lbHand: [88, 110], lfHand: [98, 110],
        };
      case 'idle2':
        return {
          ...base,
          hy: 49, shY: 75, flow: 4,
          bElb: [69, 93], bHand: [73, 108],
          fElb: [111, 92], fHand: [123, 84],
          lbHand: [86, 106], lfHand: [96, 106],
        };
      case 'run0':
        return {
          ...base,
          hx: 106, hy: 55, shX: 98, shY: 79, hipX: 84, hipY: 113, lean: 12, flow: 12,
          bKnee: [67, 134], bFoot: [44, 152],
          fKnee: [106, 134], fFoot: [128, 156],
          bSh: [88, 79], bElb: [67, 89], bHand: [48, 96],
          fSh: [105, 79], fElb: [124, 90], fHand: [137, 83],
          lbSh: [88, 98], lbElb: [72, 110], lbHand: [58, 116],
          lfSh: [101, 98], lfElb: [116, 109], lfHand: [126, 106],
        };
      case 'run1':
        return {
          ...base,
          hx: 108, hy: 57, shX: 100, shY: 81, hipX: 86, hipY: 115, lean: 14, flow: 15,
          bKnee: [88, 139], bFoot: [81, 161],
          fKnee: [105, 130], fFoot: [116, 146],
          bSh: [90, 81], bElb: [72, 94], bHand: [55, 102],
          fSh: [107, 81], fElb: [120, 95], fHand: [131, 93],
          lbSh: [90, 100], lbElb: [78, 113], lbHand: [66, 120],
          lfSh: [102, 100], lfElb: [116, 113], lfHand: [124, 111],
        };
      case 'run2':
        return {
          ...base,
          hx: 106, hy: 55, shX: 98, shY: 79, hipX: 84, hipY: 113, lean: 12, flow: 12,
          bKnee: [106, 134], bFoot: [126, 152],
          fKnee: [66, 135], fFoot: [47, 156],
          bSh: [88, 79], bElb: [69, 91], bHand: [52, 100],
          fSh: [105, 79], fElb: [123, 88], fHand: [135, 81],
          lbSh: [88, 98], lbElb: [74, 110], lbHand: [60, 115],
          lfSh: [101, 98], lfElb: [118, 107], lfHand: [128, 104],
        };
      case 'jump':
        return {
          ...base,
          hx: 94, hy: 39, shX: 90, shY: 66, hipX: 88, hipY: 104, flow: 8,
          bKnee: [75, 126], bFoot: [60, 146],
          fKnee: [108, 119], fFoot: [99, 140],
          bSh: [80, 67], bElb: [65, 79], bHand: [56, 92],
          fSh: [100, 67], fElb: [116, 68], fHand: [126, 52],
          lbSh: [82, 87], lbElb: [71, 99], lbHand: [86, 97],
          lfSh: [98, 87], lfElb: [112, 99], lfHand: [100, 97],
        };
      case 'fall':
        return {
          ...base,
          hx: 90, hy: 44, shX: 88, shY: 71, hipX: 88, hipY: 108, flow: -8,
          bKnee: [74, 133], bFoot: [63, 155],
          fKnee: [104, 126], fFoot: [109, 148],
          bSh: [78, 72], bElb: [60, 65], bHand: [48, 51],
          fSh: [99, 72], fElb: [118, 65], fHand: [130, 51],
          lbSh: [81, 92], lbElb: [69, 103], lbHand: [84, 101],
          lfSh: [97, 92], lfElb: [111, 103], lfHand: [101, 101],
        };
      case 'dash':
        return {
          ...base,
          hx: 117, hy: 60, shX: 102, shY: 82, hipX: 79, hipY: 114, lean: 18, flow: 20,
          bKnee: [58, 133], bFoot: [32, 151],
          fKnee: [109, 133], fFoot: [134, 157],
          bSh: [90, 81], bElb: [62, 90], bHand: [38, 99],
          fSh: [109, 81], fElb: [131, 89], fHand: [148, 84],
          lbSh: [90, 99], lbElb: [68, 108], lbHand: [48, 115],
          lfSh: [104, 99], lfElb: [124, 108], lfHand: [140, 106],
        };
      case 'guard':
        return {
          ...base,
          hx: 83, hy: 53, shX: 81, shY: 80, hipX: 81, hipY: 116, lean: -5,
          bKnee: [70, 139], bFoot: [59, 161],
          fKnee: [97, 139], fFoot: [108, 161],
          bSh: [76, 81], bElb: [95, 92], bHand: [107, 68],
          fSh: [92, 81], fElb: [109, 90], fHand: [114, 64],
          lbSh: [78, 101], lbElb: [96, 108], lbHand: [110, 94],
          lfSh: [92, 101], lfElb: [109, 108], lfHand: [116, 90],
          aura: 'guard',
        };
      case 'hit':
        return {
          ...base,
          hx: 64, hy: 57, shX: 74, shY: 84, hipX: 86, hipY: 118, lean: -14, flow: -10,
          bKnee: [72, 141], bFoot: [58, 161],
          fKnee: [99, 141], fFoot: [113, 161],
          bSh: [68, 84], bElb: [49, 96], bHand: [37, 109],
          fSh: [85, 84], fElb: [104, 94], fHand: [120, 103],
          lbSh: [72, 104], lbElb: [56, 116], lbHand: [46, 126],
          lfSh: [88, 104], lfElb: [104, 116], lfHand: [116, 124],
        };
      case 'ko': return { ko: true };
      case 'j1':
        return {
          ...base,
          hx: 99, hy: 49, shX: 97, shY: 75, hipX: 86, hipY: 114, lean: 9, flow: 7,
          bKnee: [72, 139], bFoot: [56, 161],
          fKnee: [106, 139], fFoot: [122, 161],
          bSh: [86, 76], bElb: [72, 92], bHand: [78, 106],
          fSh: [105, 76], fElb: [132, 78], fHand: [160, 77],
          lbSh: [86, 97], lbElb: [74, 110], lbHand: [90, 108],
          lfSh: [101, 97], lfElb: [125, 101], lfHand: [146, 99],
          slash: 'j1',
        };
      case 'j2':
        return {
          ...base,
          hx: 102, hy: 51, shX: 98, shY: 76, hipX: 86, hipY: 114, lean: 11, flow: 10,
          bKnee: [70, 139], bFoot: [54, 161],
          fKnee: [109, 137], fFoot: [127, 161],
          bSh: [88, 76], bElb: [120, 69], bHand: [155, 62],
          fSh: [103, 78], fElb: [127, 96], fHand: [148, 99],
          lbSh: [86, 97], lbElb: [112, 96], lbHand: [139, 92],
          lfSh: [101, 97], lfElb: [123, 112], lfHand: [142, 114],
          slash: 'j2',
        };
      case 'j3':
        return {
          ...base,
          hx: 81, hy: 53, shX: 88, shY: 79, hipX: 90, hipY: 114, lean: -5, flow: 12,
          bKnee: [79, 139], bFoot: [72, 161],
          fKnee: [127, 102], fFoot: [162, 87],
          bSh: [76, 80], bElb: [58, 92], bHand: [44, 104],
          fSh: [98, 80], fElb: [120, 74], fHand: [142, 66],
          lbSh: [81, 99], lbElb: [70, 112], lbHand: [86, 110],
          lfSh: [99, 99], lfElb: [124, 94], lfHand: [150, 84],
          slash: 'j3',
        };
      case 'wj':
        return {
          ...base,
          hx: 88, hy: 42, shX: 88, shY: 69, hipX: 88, hipY: 105, lean: -3, flow: 10,
          bKnee: [77, 133], bFoot: [70, 159],
          fKnee: [113, 89], fFoot: [141, 52],
          bSh: [77, 71], bElb: [61, 88], bHand: [54, 101],
          fSh: [99, 69], fElb: [122, 53], fHand: [141, 30],
          lbSh: [81, 90], lbElb: [70, 104], lbHand: [86, 99],
          lfSh: [97, 90], lfElb: [118, 76], lfHand: [137, 57],
          slash: 'wj',
        };
      case 'u':
        return {
          ...base,
          hx: 97, hy: 49, shX: 93, shY: 75, hipX: 86, hipY: 114, lean: 7, flow: 6,
          bKnee: [70, 139], bFoot: [56, 161],
          fKnee: [106, 139], fFoot: [122, 161],
          bSh: [83, 76], bElb: [69, 92], bHand: [65, 106],
          fSh: [102, 76], fElb: [130, 74], fHand: [156, 71],
          lbSh: [84, 97], lbElb: [95, 106], lbHand: [102, 101],
          lfSh: [99, 97], lfElb: [109, 106], lfHand: [102, 101],
          aura: 'u',
        };
      case 'wu_kamutoke':
        return {
          ...base,
          hx: 92, hy: 48, shX: 90, shY: 74, hipX: 88, hipY: 114, lean: 3, flow: 8,
          bKnee: [72, 139], bFoot: [60, 161],
          fKnee: [105, 139], fFoot: [118, 161],
          bSh: [79, 75], bElb: [66, 90], bHand: [70, 104],
          fSh: [100, 75], fElb: [118, 56], fHand: [124, 34],
          lbSh: [82, 96], lbElb: [94, 106], lbHand: [101, 102],
          lfSh: [98, 96], lfElb: [108, 106], lfHand: [101, 102],
          kamutoke: true,
          sixEyes: true,
        };
      case 'i':
        return {
          ...base,
          hx: 99, hy: 49, shX: 95, shY: 75, hipX: 86, hipY: 114, lean: 9, flow: 10,
          bKnee: [68, 139], bFoot: [52, 161],
          fKnee: [108, 139], fFoot: [124, 161],
          bSh: [83, 76], bElb: [67, 92], bHand: [60, 106],
          fSh: [104, 76], fElb: [132, 72], fHand: [160, 68],
          lbSh: [84, 97], lbElb: [97, 106], lbHand: [108, 99],
          lfSh: [101, 97], lfElb: [122, 99], lfHand: [144, 92],
          aura: 'i',
          sixEyes: true,
        };
      case 'si':
        return {
          ...base,
          hx: 90, hy: 49, shX: 88, shY: 75, hipX: 88, hipY: 114, flow: 8,
          bKnee: [70, 139], bFoot: [58, 161],
          fKnee: [106, 139], fFoot: [118, 161],
          bSh: [79, 76], bElb: [60, 74], bHand: [76, 72],
          fSh: [100, 76], fElb: [128, 74], fHand: [152, 72],
          lbSh: [81, 97], lbElb: [92, 106], lbHand: [99, 101],
          lfSh: [97, 97], lfElb: [107, 106], lfHand: [99, 101],
          aura: 'si',
          sixEyes: true,
        };
      case 'o':
        return {
          ...base,
          hx: 93, hy: 47, shX: 90, shY: 74, hipX: 88, hipY: 114, lean: 5, flow: 10,
          bKnee: [70, 139], bFoot: [56, 161],
          fKnee: [106, 139], fFoot: [120, 161],
          bSh: [81, 76], bElb: [102, 76], bHand: [125, 67],
          fSh: [102, 76], fElb: [130, 72], fHand: [155, 67],
          lbSh: [84, 97], lbElb: [97, 104], lbHand: [104, 99],
          lfSh: [99, 97], lfElb: [111, 104], lfHand: [104, 99],
          aura: 'o',
          sixEyes: true,
        };
      case 'wo':
        return {
          ...base,
          hx: 90, hy: 47, shX: 88, shY: 74, hipX: 88, hipY: 114, flow: 8,
          bKnee: [74, 139], bFoot: [65, 161],
          fKnee: [104, 139], fFoot: [114, 161],
          bSh: [79, 76], bElb: [68, 94], bHand: [74, 108],
          fSh: [99, 76], fElb: [118, 69], fHand: [120, 48],
          lbSh: [83, 97], lbElb: [95, 104], lbHand: [102, 99],
          lfSh: [99, 97], lfElb: [109, 104], lfHand: [102, 99],
          aura: 'wo',
          sixEyes: true,
        };
      case 'transform':
        return {
          ...base,
          hx: 88, hy: 44, shX: 88, shY: 74, hipX: 88, hipY: 114, flow: 16,
          bKnee: [70, 139], bFoot: [56, 161],
          fKnee: [106, 139], fFoot: [120, 161],
          bSh: [77, 76], bElb: [56, 81], bHand: [44, 64],
          fSh: [99, 76], fElb: [120, 81], fHand: [132, 64],
          lbSh: [79, 97], lbElb: [60, 106], lbHand: [52, 118],
          lfSh: [99, 97], lfElb: [118, 106], lfHand: [126, 118],
          aura: 'transform',
          sixEyes: true,
        };
      case 'win':
        return {
          ...base,
          hx: 90, hy: 47, shX: 88, shY: 74, hipX: 88, hipY: 114, flow: 5,
          bKnee: [76, 139], bFoot: [69, 161],
          fKnee: [102, 139], fFoot: [111, 161],
          bSh: [79, 76], bElb: [70, 95], bHand: [79, 110],
          fSh: [99, 76], fElb: [114, 67], fHand: [121, 49],
          lbSh: [81, 97], lbElb: [72, 110], lbHand: [88, 108],
          lfSh: [97, 97], lfElb: [109, 110], lfHand: [99, 108],
          sixEyes: true,
        };
      default: return base;
    }
  }

  // ==================== GOJO SATORU ANIME CEL-SHADED MODEL ====================
  function renderGojoFrame(poseName, awakened) {
    const c = makeCanvas(SPR_W, SPR_H);
    const ctx = c.getContext('2d');
    const p = getPose(poseName);

    const C = {
      skin: '#fde6d4',
      skinShade: '#e4b998',
      hairHi: '#ffffff',
      hairMain: '#eef4fc',
      hairShade: '#b8cae0',
      hairDeep: '#89a0be',
      topMain: awakened ? '#171a24' : '#1f2842',
      topLight: awakened ? '#31384e' : '#394b78',
      topDark: awakened ? '#0d0f16' : '#121829',
      pantsMain: awakened ? '#f4f7fb' : '#1b2238',
      pantsShade: awakened ? '#cbd5e1' : '#101524',
      pantsHi: awakened ? '#ffffff' : '#303f63',
      blindfold: '#151824',
      blindHi: '#3d4766',
    };

    if (p.ko) {
      ctx.save();
      ctx.translate(90, 152);
      ctx.rotate(-Math.PI * 0.48);
      ctx.translate(-90, -110);
      drawTaperedLimb(ctx, 88, 76, 88, 116, 13, 11, C.topMain, C.topDark, C.topLight);
      drawTaperedLimb(ctx, 88, 116, 86, 158, 10, 7, C.pantsMain, C.pantsShade, C.pantsHi);
      ctx.beginPath();
      ctx.arc(90, 54, 15, 0, Math.PI * 2);
      ctx.fillStyle = C.skin;
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = INK;
      ctx.stroke();
      drawHairLock(ctx, 80, 48, 66, 30, 8, C.hairMain, C.hairShade);
      drawHairLock(ctx, 90, 44, 92, 22, 9, C.hairHi, C.hairShade);
      drawHairLock(ctx, 100, 48, 112, 32, 8, C.hairMain, C.hairShade);
      if (!awakened) {
        ctx.fillStyle = C.blindfold;
        ctx.fillRect(76, 48, 28, 9);
      }
      ctx.restore();
      return c;
    }

    const flow = p.flow || 0;

    // 1. Back Arm
    drawTaperedLimb(ctx, p.bSh[0], p.bSh[1], p.bElb[0], p.bElb[1], 7.5, 6.2, C.topDark, '#090b12', C.topMain);
    drawTaperedLimb(ctx, p.bElb[0], p.bElb[1], p.bHand[0], p.bHand[1], 6.0, 4.6, C.topDark, '#090b12');
    drawHand(ctx, p.bHand[0], p.bHand[1], 5.2, C.skinShade, C.skinShade, false);

    // 2. Back Leg
    const legR0 = awakened ? 12.5 : 8.8;
    const legR1 = awakened ? 10.5 : 6.8;
    drawTaperedLimb(ctx, p.hipX - 4, p.hipY, p.bKnee[0], p.bKnee[1], legR0, legR1, C.pantsShade, awakened ? '#94a3b8' : '#0b0e18');
    drawTaperedLimb(ctx, p.bKnee[0], p.bKnee[1], p.bFoot[0], p.bFoot[1], legR1, awakened ? 8.2 : 5.8, C.pantsShade, awakened ? '#94a3b8' : '#0b0e18');
    drawBoot(ctx, p.bFoot[0], p.bFoot[1], '#141722', '#334155', false);

    // 3. Front Leg
    drawTaperedLimb(ctx, p.hipX + 5, p.hipY, p.fKnee[0], p.fKnee[1], legR0 + 0.8, legR1 + 0.5, C.pantsMain, C.pantsShade, C.pantsHi);
    drawTaperedLimb(ctx, p.fKnee[0], p.fKnee[1], p.fFoot[0], p.fFoot[1], legR1 + 0.5, awakened ? 8.5 : 6.0, C.pantsMain, C.pantsShade, C.pantsHi);
    drawBoot(ctx, p.fFoot[0], p.fFoot[1], '#1a1e2e', '#475569', false);

    // Awakened Shinjuku baggy white hakama cloth folds!
    if (awakened) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p.hipX - 13, p.hipY - 2);
      ctx.lineTo(p.hipX + 14, p.hipY - 2);
      ctx.lineTo(p.hipX + 18, p.hipY + 26);
      ctx.quadraticCurveTo(p.hipX + 2, p.hipY + 22, p.hipX - 20 - flow * 0.5, p.hipY + 28);
      ctx.closePath();
      ctx.fillStyle = C.pantsMain;
      ctx.fill();
      ctx.strokeStyle = C.pantsShade;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.hipX - 4, p.hipY + 2);
      ctx.lineTo(p.hipX - 8 - flow * 0.3, p.hipY + 24);
      ctx.moveTo(p.hipX + 6, p.hipY + 2);
      ctx.lineTo(p.hipX + 8, p.hipY + 23);
      ctx.stroke();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = INK;
      ctx.beginPath();
      ctx.moveTo(p.hipX - 13, p.hipY - 2);
      ctx.lineTo(p.hipX - 20 - flow * 0.5, p.hipY + 28);
      ctx.moveTo(p.hipX + 14, p.hipY - 2);
      ctx.lineTo(p.hipX + 18, p.hipY + 26);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Sculpted Anime Torso
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p.shX - 15, p.shY - 4);
    ctx.lineTo(p.shX + 15, p.shY - 4);
    ctx.lineTo(p.hipX + 11, p.hipY + 2);
    ctx.lineTo(p.hipX - 12, p.hipY + 2);
    ctx.closePath();
    ctx.fillStyle = C.topMain;
    ctx.fill();
    // Cel-shaded torso lighting
    ctx.save();
    ctx.clip();
    ctx.fillStyle = C.topDark;
    ctx.fillRect(p.shX - 18, p.shY - 6, 15, 50);
    ctx.fillStyle = C.topLight;
    ctx.beginPath();
    ctx.moveTo(p.shX + 4, p.shY - 4);
    ctx.lineTo(p.shX + 16, p.shY - 4);
    ctx.lineTo(p.hipX + 12, p.hipY);
    ctx.lineTo(p.hipX + 3, p.hipY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = INK;
    ctx.stroke();

    if (awakened) {
      // Shinjuku black waist sash + fluttering ribbons!
      ctx.fillStyle = '#11131d';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.fillRect(p.hipX - 13, p.hipY - 7, 26, 9);
      ctx.strokeRect(p.hipX - 13, p.hipY - 7, 26, 9);
      ctx.beginPath();
      ctx.moveTo(p.hipX - 7, p.hipY + 2);
      ctx.quadraticCurveTo(p.hipX - 18 - flow, p.hipY + 18, p.hipX - 24 - flow * 1.3, p.hipY + 30);
      ctx.lineTo(p.hipX - 16 - flow, p.hipY + 32);
      ctx.quadraticCurveTo(p.hipX - 10 - flow * 0.5, p.hipY + 18, p.hipX - 1, p.hipY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Neck
      ctx.fillStyle = C.skinShade;
      ctx.fillRect(p.hx - 5, p.hy + 12, 10, 10);
    } else {
      // Form 1 Jujutsu High flowing jacket tails & iconic high collar!
      ctx.beginPath();
      ctx.moveTo(p.hipX - 12, p.hipY - 2);
      ctx.lineTo(p.hipX - 24 - flow * 0.9, p.hipY + 21);
      ctx.lineTo(p.hipX + 4, p.hipY + 13);
      ctx.lineTo(p.hipX + 13, p.hipY + 15);
      ctx.lineTo(p.hipX + 11, p.hipY - 2);
      ctx.closePath();
      ctx.fillStyle = C.topDark;
      ctx.fill();
      ctx.stroke();
      // High collar
      ctx.fillStyle = C.topMain;
      ctx.beginPath();
      ctx.moveTo(p.hx - 11, p.hy + 11);
      ctx.lineTo(p.hx + 12, p.hy + 10);
      ctx.lineTo(p.hx + 10, p.hy + 25);
      ctx.lineTo(p.hx - 10, p.hy + 25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Metallic Jujutsu spiral button
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(p.hx + 5, p.hy + 16, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 5. Head, Anime Face & Flowing/Spiky Silver-White Hair!
    const hx = p.hx;
    const hy = p.hy;
    const showSixEyes = awakened || p.sixEyes;

    // Back hair spikes
    drawHairLock(ctx, hx - 12, hy + 2, hx - 27 - flow * 0.4, hy + 10, 6.5, C.hairShade, C.hairDeep);
    drawHairLock(ctx, hx - 11, hy - 5, hx - 28 - flow * 0.4, hy - 14, 7.5, C.hairShade, C.hairDeep);

    // Sculpted anime face contour (pointed chin!)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(hx - 13, hy - 8);
    ctx.lineTo(hx + 12, hy - 8);
    ctx.quadraticCurveTo(hx + 15, hy + 4, hx + 12, hy + 11);
    ctx.lineTo(hx + 4, hy + 16);
    ctx.quadraticCurveTo(hx - 8, hy + 14, hx - 13, hy + 4);
    ctx.closePath();
    ctx.fillStyle = C.skin;
    ctx.fill();
    // Side face cel shadow
    ctx.save();
    ctx.clip();
    ctx.fillStyle = C.skinShade;
    ctx.fillRect(hx - 16, hy - 10, 12, 30);
    ctx.restore();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = INK;
    ctx.stroke();

    if (showSixEyes) {
      // GORGEOUS ANIME SIX EYES!
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(hx + 1, hy - 1, 10, 6);
      // Deep sapphire outer iris
      ctx.fillStyle = '#0369a1';
      ctx.beginPath();
      ctx.ellipse(hx + 7, hy + 2, 4.2, 3.0, 0, 0, Math.PI * 2);
      ctx.fill();
      // Glowing cyan inner Six Eyes iris
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.ellipse(hx + 7.2, hy + 2, 2.8, 2.1, 0, 0, Math.PI * 2);
      ctx.fill();
      // Specular starlight sparkle
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(hx + 6, hy + 0.5, 2.2, 2.0);
      // Crisp white anime eyelashes & eyebrow
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(hx, hy - 1.5);
      ctx.lineTo(hx + 12, hy - 1);
      ctx.stroke();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(hx + 1, hy - 4.5);
      ctx.lineTo(hx + 11, hy - 4);
      ctx.stroke();
    } else {
      // Sleek wrapped black blindfold with cloth folds
      ctx.fillStyle = C.blindfold;
      ctx.beginPath();
      ctx.moveTo(hx - 14, hy - 6);
      ctx.lineTo(hx + 14, hy - 7);
      ctx.lineTo(hx + 14, hy + 5);
      ctx.lineTo(hx - 14, hy + 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = C.blindHi;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(hx - 9, hy - 3);
      ctx.lineTo(hx + 10, hy - 3.5);
      ctx.moveTo(hx - 6, hy + 1);
      ctx.lineTo(hx + 8, hy + 1);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.strokeRect(hx - 14, hy - 6.5, 28, 11);
    }

    // Confident anime smirk
    ctx.strokeStyle = '#8f4f3e';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(hx + 2, hy + 10.5);
    ctx.quadraticCurveTo(hx + 7, hy + 11, hx + 10, hy + 9);
    ctx.stroke();
    ctx.restore();

    // Front Hair Layer (Distinct Form 1 Spiky vs Form 2 Cascading Flowing Shinjuku Bangs!)
    if (awakened) {
      drawHairLock(ctx, hx - 10, hy - 10, hx - 25 - flow * 0.4, hy - 28, 7.5, C.hairMain, C.hairShade);
      drawHairLock(ctx, hx - 5, hy - 13, hx - 8, hy - 35, 8.5, C.hairMain, C.hairShade);
      drawHairLock(ctx, hx + 1, hy - 13, hx + 11, hy - 33, 9.0, C.hairHi, C.hairShade);
      drawHairLock(ctx, hx + 7, hy - 11, hx + 25, hy - 22, 7.5, C.hairMain, C.hairShade);
      // Iconic windswept bangs draping over brow & framing glowing Six Eyes!
      drawHairLock(ctx, hx - 9, hy - 10, hx - 14, hy + 9, 5.5, C.hairMain, C.hairShade);
      drawHairLock(ctx, hx - 2, hy - 12, hx + 2, hy + 6, 4.8, C.hairHi, C.hairShade);
      drawHairLock(ctx, hx + 6, hy - 12, hx + 15, hy + 3, 4.5, C.hairHi, C.hairShade);
    } else {
      drawHairLock(ctx, hx - 11, hy - 10, hx - 27 - flow * 0.4, hy - 30, 7.5, C.hairMain, C.hairShade);
      drawHairLock(ctx, hx - 7, hy - 13, hx - 12, hy - 42, 8.5, C.hairMain, C.hairShade);
      drawHairLock(ctx, hx - 1, hy - 14, hx + 5, hy - 45, 9.5, C.hairHi, C.hairShade);
      drawHairLock(ctx, hx + 5, hy - 12, hx + 20, hy - 37, 8.5, C.hairHi, C.hairShade);
      drawHairLock(ctx, hx + 10, hy - 9, hx + 27, hy - 20, 7.0, C.hairMain, C.hairShade);
    }

    // 6. Front Arm
    drawTaperedLimb(ctx, p.fSh[0], p.fSh[1], p.fElb[0], p.fElb[1], 7.8, 6.4, C.topMain, C.topDark, C.topLight);
    drawTaperedLimb(ctx, p.fElb[0], p.fElb[1], p.fHand[0], p.fHand[1], 6.2, 4.8, C.topMain, C.topDark, C.topLight);
    drawHand(ctx, p.fHand[0], p.fHand[1], 5.6, C.skin, C.skinShade, false);

    // 7. Luminous Unoutlined Energy / Six Eyes Flare / Combat Arcs!
    if (showSixEyes) {
      ctx.save();
      const g = ctx.createRadialGradient(hx + 7, hy + 2, 1, hx + 7, hy + 2, awakened ? 14 : 9);
      g.addColorStop(0, 'rgba(224, 242, 254, 0.9)');
      g.addColorStop(0.5, 'rgba(56, 189, 248, 0.45)');
      g.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(hx + 7, hy + 2, awakened ? 14 : 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawGojoActionAura(ctx, p, awakened);
    return c;
  }

  function drawGojoActionAura(ctx, p, awakened) {
    ctx.save();
    if (p.slash === 'j1') {
      const g = ctx.createRadialGradient(p.fHand[0] + 6, p.fHand[1], 2, p.fHand[0] + 6, p.fHand[1], 18);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, '#38bdf8');
      g.addColorStop(1, 'rgba(2,132,199,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.fHand[0] + 6, p.fHand[1], 18, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.slash === 'j2' || p.slash === 'j3' || p.slash === 'wj') {
      ctx.strokeStyle = awakened ? '#7dd3fc' : '#38bdf8';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (p.slash === 'j2') ctx.arc(110, 82, 54, -0.7, 0.7);
      else if (p.slash === 'j3') ctx.arc(104, 108, 66, -0.8, 0.4);
      else ctx.arc(105, 86, 62, -1.5, -0.2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }

    if (p.aura === 'guard') {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.88)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(98, 94, 48, -1.0, 1.0);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    } else if (p.aura === 'u') {
      const g = ctx.createRadialGradient(p.fHand[0] + 10, p.fHand[1], 2, p.fHand[0] + 10, p.fHand[1], awakened ? 22 : 16);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, '#38bdf8');
      g.addColorStop(1, 'rgba(2,132,199,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.fHand[0] + 10, p.fHand[1], awakened ? 22 : 16, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.aura === 'i') {
      const g = ctx.createRadialGradient(p.fHand[0] + 10, p.fHand[1], 2, p.fHand[0] + 10, p.fHand[1], 19);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, '#fef08a');
      g.addColorStop(0.65, '#ef4444');
      g.addColorStop(1, 'rgba(220,38,38,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.fHand[0] + 10, p.fHand[1], 19, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.aura === 'si') {
      const col = awakened ? '52, 211, 153' : '56, 189, 248';
      ctx.strokeStyle = `rgba(${col}, 0.85)`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(90, 96, 56, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.aura === 'o') {
      const g = ctx.createRadialGradient(p.fHand[0] + 8, p.fHand[1], 3, p.fHand[0] + 8, p.fHand[1], 24);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.4, '#e879f9');
      g.addColorStop(0.75, '#9333ea');
      g.addColorStop(1, 'rgba(147,51,234,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.fHand[0] + 8, p.fHand[1], 24, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ==================== RYOMEN SUKUNA ANIME CEL-SHADED MODEL ====================
  function renderSukunaFrame(poseName, awakened) {
    const c = makeCanvas(SPR_W, SPR_H);
    const ctx = c.getContext('2d');
    const p = getPose(poseName);

    const C = {
      skin: '#f6d4bc',
      skinShade: '#d8a281',
      skinDeep: '#b37a5b',
      hairHi: '#fbcfe8',
      hairMain: '#f48fb1',
      hairShade: '#c24d76',
      hairDeep: '#8c2f50',
      kimonoHi: '#ffffff',
      kimonoMain: '#e8edf5',
      kimonoShade: '#a3b1c6',
      trim: '#181421',
      obi: '#881337',
      obiHi: '#e11d48',
      hakama: '#1b1726',
      hakamaShade: '#0e0b14',
      hakamaHi: '#342c47',
      tattoo: '#191222',
      mask: '#ead9c8',
      maskShade: '#bca48d',
      eyeRed: '#ff1e42',
    };

    if (p.ko) {
      ctx.save();
      ctx.translate(90, 152);
      ctx.rotate(-Math.PI * 0.48);
      ctx.translate(-90, -110);
      drawTaperedLimb(ctx, 88, 76, 88, 116, 14, 12, awakened ? C.skinShade : C.kimonoMain, C.skinDeep);
      drawTaperedLimb(ctx, 88, 116, 86, 158, 12, 9, C.hakama, C.hakamaShade);
      ctx.beginPath();
      ctx.arc(90, 54, 15, 0, Math.PI * 2);
      ctx.fillStyle = C.skin;
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = INK;
      ctx.stroke();
      drawHairLock(ctx, 80, 48, 66, 30, 8, C.hairMain, C.hairShade);
      drawHairLock(ctx, 90, 44, 92, 22, 9, C.hairHi, C.hairShade);
      ctx.restore();
      return c;
    }

    const flow = p.flow || 0;
    const yOff = awakened ? -6 : 0;
    const bulk = awakened ? 1.15 : 1.0;

    // 1. Back Upper Arm
    if (awakened) {
      drawTaperedLimb(ctx, p.bSh[0] - 2, p.bSh[1] + yOff, p.bElb[0] - 2, p.bElb[1] + yOff, 8.2, 6.8, C.skinShade, C.skinDeep);
      drawTaperedLimb(ctx, p.bElb[0] - 2, p.bElb[1] + yOff, p.bHand[0] - 2, p.bHand[1] + yOff, 6.6, 5.2, C.skinShade, C.skinDeep);
      drawCurseBand(ctx, p.bElb[0] - 2, p.bElb[1] + yOff, p.bHand[0] - 2, p.bHand[1] + yOff, 0.7, 5.8, C.tattoo);
      drawHand(ctx, p.bHand[0] - 2, p.bHand[1] + yOff, 5.5, C.skinShade, C.skinDeep, true);
    } else {
      drawTaperedLimb(ctx, p.bSh[0], p.bSh[1], p.bElb[0], p.bElb[1], 11, 10, C.kimonoShade, '#7e8da3');
      drawTaperedLimb(ctx, p.bElb[0], p.bElb[1], p.bHand[0], p.bHand[1], 6.0, 4.6, C.skinShade, C.skinDeep);
      drawCurseBand(ctx, p.bElb[0], p.bElb[1], p.bHand[0], p.bHand[1], 0.65, 5.0, C.tattoo);
      drawHand(ctx, p.bHand[0], p.bHand[1], 5.2, C.skinShade, C.skinDeep, true);
    }

    // 1b. HEIAN FORM 2: BACK LOWER ARM (Arm #3!)
    if (awakened) {
      drawTaperedLimb(ctx, p.lbSh[0] - 3, p.lbSh[1] + yOff, p.lbElb[0] - 3, p.lbElb[1] + yOff, 6.8, 5.6, C.skinShade, C.skinDeep);
      drawTaperedLimb(ctx, p.lbElb[0] - 3, p.lbElb[1] + yOff, p.lbHand[0], p.lbHand[1] + yOff, 5.4, 4.4, C.skinShade, C.skinDeep);
      drawCurseBand(ctx, p.lbElb[0] - 3, p.lbElb[1] + yOff, p.lbHand[0], p.lbHand[1] + yOff, 0.65, 4.8, C.tattoo);
      drawHand(ctx, p.lbHand[0], p.lbHand[1] + yOff, 4.8, C.skinShade, C.skinDeep, true);
    }

    // 2. Back & Front Pleated Hakama Legs
    drawTaperedLimb(ctx, p.hipX - 5, p.hipY, p.bKnee[0], p.bKnee[1], 12.5 * bulk, 11 * bulk, C.hakamaShade, '#07050a');
    drawTaperedLimb(ctx, p.bKnee[0], p.bKnee[1], p.bFoot[0], p.bFoot[1], 11 * bulk, 8.2, C.hakamaShade, '#07050a');
    drawBoot(ctx, p.bFoot[0], p.bFoot[1], '#141722', null, true);

    drawTaperedLimb(ctx, p.hipX + 5, p.hipY, p.fKnee[0], p.fKnee[1], 13 * bulk, 11.5 * bulk, C.hakama, C.hakamaShade, C.hakamaHi);
    drawTaperedLimb(ctx, p.fKnee[0], p.fKnee[1], p.fFoot[0], p.fFoot[1], 11.5 * bulk, 8.6, C.hakama, C.hakamaShade, C.hakamaHi);
    drawBoot(ctx, p.fFoot[0], p.fFoot[1], '#141722', null, true);

    // Flowing Crimson Obi Tails
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p.hipX - 8, p.hipY);
    ctx.quadraticCurveTo(p.hipX - 24 - flow, p.hipY + 18, p.hipX - 30 - flow * 1.3, p.hipY + 34);
    ctx.lineTo(p.hipX - 18 - flow, p.hipY + 36);
    ctx.quadraticCurveTo(p.hipX - 10 - flow * 0.5, p.hipY + 18, p.hipX + 2, p.hipY + 4);
    ctx.closePath();
    ctx.fillStyle = C.obi;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.restore();

    // 3. Sculpted Torso (Form 1 White Kimono Haori vs Form 2 Heian Bare Muscular Chest + Belly Mouth!)
    ctx.save();
    if (awakened) {
      // Broad muscular Heian torso!
      ctx.beginPath();
      ctx.moveTo(p.shX - 20, p.shY + yOff - 5);
      ctx.lineTo(p.shX + 20, p.shY + yOff - 5);
      ctx.lineTo(p.hipX + 14, p.hipY + 2);
      ctx.lineTo(p.hipX - 15, p.hipY + 2);
      ctx.closePath();
      ctx.fillStyle = C.skin;
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = C.skinShade;
      ctx.fillRect(p.shX - 22, p.shY + yOff - 6, 17, 56);
      // Muscular chest definition lines
      ctx.strokeStyle = C.skinDeep;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(p.shX - 2, p.shY + yOff + 10);
      ctx.quadraticCurveTo(p.shX + 8, p.shY + yOff + 13, p.shX + 16, p.shY + yOff + 8);
      ctx.stroke();
      // Symmetrical black Heian chest tattoos
      ctx.fillStyle = C.tattoo;
      ctx.fillRect(p.shX + 4, p.shY + yOff + 1, 12, 4);
      ctx.fillRect(p.shX - 14, p.shY + yOff + 3, 9, 4);
      ctx.restore();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = INK;
      ctx.stroke();

      // ICONIC SECOND FANGED MOUTH ON SUKUNA'S ABDOMEN!!
      const mx = p.hipX + 4;
      const my = p.hipY - 15;
      ctx.beginPath();
      ctx.ellipse(mx, my, 12, 6, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#450a0a';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      // Sharp white teeth lining abdominal mouth
      ctx.fillStyle = '#ffffff';
      for (let tx = -8; tx <= 8; tx += 4) {
        ctx.fillRect(mx + tx - 1, my - 4.5, 2.5, 3);
        ctx.fillRect(mx + tx - 1, my + 1.5, 2.5, 3);
      }

      // Asymmetric draped white/black Heian stole over left shoulder
      ctx.beginPath();
      ctx.moveTo(p.shX - 20, p.shY + yOff - 4);
      ctx.lineTo(p.shX - 3, p.shY + yOff - 4);
      ctx.lineTo(p.hipX - 11, p.hipY + 2);
      ctx.lineTo(p.hipX - 19 - flow * 0.4, p.hipY + 12);
      ctx.closePath();
      ctx.fillStyle = C.kimonoMain;
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = C.trim;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(p.shX - 3, p.shY + yOff - 4);
      ctx.lineTo(p.hipX - 11, p.hipY + 2);
      ctx.stroke();

      // Heavy Crimson/Black Obi
      ctx.fillStyle = C.obi;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.fillRect(p.hipX - 16, p.hipY - 8, 33, 11);
      ctx.strokeRect(p.hipX - 16, p.hipY - 8, 33, 11);
      ctx.fillStyle = C.obiHi;
      ctx.fillRect(p.hipX - 14, p.hipY - 5, 29, 3);
    } else {
      // Form 1 Crisp White Kimono Haori with thick black collar lapels!
      ctx.beginPath();
      ctx.moveTo(p.shX - 16, p.shY - 4);
      ctx.lineTo(p.shX + 16, p.shY - 4);
      ctx.lineTo(p.hipX + 13, p.hipY + 2);
      ctx.lineTo(p.hipX - 14, p.hipY + 2);
      ctx.closePath();
      ctx.fillStyle = C.kimonoMain;
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = C.kimonoShade;
      ctx.fillRect(p.shX - 18, p.shY - 6, 15, 52);
      // Open V-chest showing skin & chest tattoo
      ctx.beginPath();
      ctx.moveTo(p.hx - 4, p.hy + 14);
      ctx.lineTo(p.hx + 12, p.hy + 14);
      ctx.lineTo(p.shX + 6, p.shY + 22);
      ctx.closePath();
      ctx.fillStyle = C.skin;
      ctx.fill();
      ctx.fillStyle = C.tattoo;
      ctx.fillRect(p.shX + 2, p.shY + 8, 7, 3);
      // Bold black kimono collar lapels
      ctx.strokeStyle = C.trim;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(p.hx - 5, p.hy + 13);
      ctx.lineTo(p.shX + 5, p.shY + 24);
      ctx.lineTo(p.hx + 13, p.hy + 13);
      ctx.stroke();
      ctx.restore();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = INK;
      ctx.stroke();

      // Crimson Obi Sash
      ctx.fillStyle = C.obi;
      ctx.fillRect(p.hipX - 14, p.hipY - 8, 29, 10);
      ctx.strokeRect(p.hipX - 14, p.hipY - 8, 29, 10);
      ctx.fillStyle = C.obiHi;
      ctx.fillRect(p.hipX - 12, p.hipY - 5, 25, 2.5);
    }
    ctx.restore();

    // 4. Head, Iconic Tattoos / Heian Bone Mask + 4 Eyes, Coral-Pink Hair!
    const hx = p.hx;
    const hy = p.hy + yOff;

    drawHairLock(ctx, hx - 12, hy + 1, hx - 27 - flow * 0.4, hy + 8, 6.5, C.hairShade, C.hairDeep);
    drawHairLock(ctx, hx - 11, hy - 6, hx - 28 - flow * 0.4, hy - 16, 7.5, C.hairShade, C.hairDeep);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(hx - 13, hy - 8);
    ctx.lineTo(hx + 13, hy - 8);
    ctx.quadraticCurveTo(hx + 16, hy + 4, hx + 12, hy + 12);
    ctx.lineTo(hx + 4, hy + 16);
    ctx.quadraticCurveTo(hx - 8, hy + 14, hx - 13, hy + 4);
    ctx.closePath();
    ctx.fillStyle = C.skin;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = C.skinShade;
    ctx.fillRect(hx - 16, hy - 10, 12, 30);
    ctx.restore();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = INK;
    ctx.stroke();

    if (awakened) {
      // HEIAN MUTATED IVORY BONE HALF-MASK + 4 GLOWING CRIMSON EYES!
      ctx.beginPath();
      ctx.moveTo(hx + 1, hy - 11);
      ctx.lineTo(hx + 17, hy - 7);
      ctx.lineTo(hx + 18, hy + 4);
      ctx.lineTo(hx + 12, hy + 9);
      ctx.lineTo(hx + 2, hy + 6);
      ctx.closePath();
      ctx.fillStyle = C.mask;
      ctx.fill();
      ctx.strokeStyle = C.maskShade;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Upper crimson eye
      ctx.fillStyle = '#180c18';
      ctx.fillRect(hx + 3, hy - 3, 9, 4.2);
      ctx.fillStyle = C.eyeRed;
      ctx.fillRect(hx + 5, hy - 2.2, 5, 2.8);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(hx + 7, hy - 1.5, 2, 1.5);
      // Lower second crimson eye!
      ctx.fillStyle = '#180c18';
      ctx.fillRect(hx + 2, hy + 3, 8, 3.6);
      ctx.fillStyle = C.eyeRed;
      ctx.fillRect(hx + 4, hy + 3.6, 4.5, 2.4);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(hx + 6, hy + 4, 1.8, 1.4);
      // Forehead tattoo
      ctx.fillStyle = C.tattoo;
      ctx.fillRect(hx - 6, hy - 7, 7, 3);
    } else {
      // Classic Sukuna tattoos: forehead, nose bridge, cheek lower eye mark!
      ctx.fillStyle = C.tattoo;
      ctx.fillRect(hx + 1, hy - 7, 9, 3);
      ctx.fillRect(hx + 1, hy + 3, 12, 2);
      ctx.fillRect(hx - 1, hy + 5, 7, 2.2);
      // Piercing crimson eye
      ctx.fillStyle = '#180c18';
      ctx.fillRect(hx + 2, hy - 1.5, 9, 4.2);
      ctx.fillStyle = C.eyeRed;
      ctx.fillRect(hx + 4.5, hy - 0.8, 5, 2.8);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(hx + 6.5, hy, 2, 1.6);
    }

    // Wicked toothed anime grin!
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(hx + 1, hy + 10);
    ctx.lineTo(hx + 12, hy + 9);
    ctx.lineTo(hx + 10, hy + 13);
    ctx.lineTo(hx + 2, hy + 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Swept-back Coral-Pink Anime Hair!
    drawHairLock(ctx, hx - 10, hy - 9, hx - 28 - flow * 0.5, hy - 25, 7.5, C.hairMain, C.hairShade);
    drawHairLock(ctx, hx - 6, hy - 12, hx - 14, hy - 35, 8.5, C.hairMain, C.hairShade);
    drawHairLock(ctx, hx, hy - 13, hx + 2, hy - 37, 9.2, C.hairHi, C.hairShade);
    drawHairLock(ctx, hx + 6, hy - 11, hx + 20, hy - 30, 8.2, C.hairMain, C.hairShade);
    drawHairLock(ctx, hx + 10, hy - 8, hx + 24, hy - 15, 6.2, C.hairHi, C.hairShade);

    // 5. Front Upper Arm
    if (awakened) {
      drawTaperedLimb(ctx, p.fSh[0] + 2, p.fSh[1] + yOff, p.fElb[0] + 2, p.fElb[1] + yOff, 8.8, 7.2, C.skin, C.skinShade, '#fce6d6');
      drawCurseBand(ctx, p.fSh[0] + 2, p.fSh[1] + yOff, p.fElb[0] + 2, p.fElb[1] + yOff, 0.55, 7.6, C.tattoo);
      drawTaperedLimb(ctx, p.fElb[0] + 2, p.fElb[1] + yOff, p.fHand[0] + 2, p.fHand[1] + yOff, 7.0, 5.4, C.skin, C.skinShade);
      drawCurseBand(ctx, p.fElb[0] + 2, p.fElb[1] + yOff, p.fHand[0] + 2, p.fHand[1] + yOff, 0.65, 5.8, C.tattoo);
      drawHand(ctx, p.fHand[0] + 2, p.fHand[1] + yOff, 6.0, C.skin, C.skinShade, true);
    } else {
      drawTaperedLimb(ctx, p.fSh[0], p.fSh[1], p.fElb[0], p.fElb[1], 11.5, 10.2, C.kimonoMain, C.kimonoShade, C.kimonoHi);
      // Thick black kimono cuff
      ctx.save();
      ctx.beginPath();
      ctx.arc(p.fElb[0], p.fElb[1], 7.8, 0, Math.PI * 2);
      ctx.fillStyle = C.trim;
      ctx.fill();
      ctx.restore();
      drawTaperedLimb(ctx, p.fElb[0], p.fElb[1], p.fHand[0], p.fHand[1], 6.4, 4.9, C.skin, C.skinShade);
      drawCurseBand(ctx, p.fElb[0], p.fElb[1], p.fHand[0], p.fHand[1], 0.65, 5.2, C.tattoo);
      drawHand(ctx, p.fHand[0], p.fHand[1], 5.6, C.skin, C.skinShade, true);
    }

    // 5b. HEIAN FORM 2: FRONT LOWER ARM (Arm #4 clearly sculpted in foreground!)
    if (awakened) {
      drawTaperedLimb(ctx, p.lfSh[0] + 2, p.lfSh[1] + yOff, p.lfElb[0] + 4, p.lfElb[1] + yOff, 7.4, 6.0, C.skin, C.skinShade, '#fce6d6');
      drawTaperedLimb(ctx, p.lfElb[0] + 4, p.lfElb[1] + yOff, p.lfHand[0] + 4, p.lfHand[1] + yOff, 5.8, 4.6, C.skin, C.skinShade);
      drawCurseBand(ctx, p.lfElb[0] + 4, p.lfElb[1] + yOff, p.lfHand[0] + 4, p.lfHand[1] + yOff, 0.65, 5.0, C.tattoo);
      drawHand(ctx, p.lfHand[0] + 4, p.lfHand[1] + yOff, 5.2, C.skin, C.skinShade, true);
    }

    // 6. Sculpted Cursed Tool「神武解」Kamutoke / Fuga Flame Bow / Crimson Slash Arcs!
    drawSukunaActionAura(ctx, p, awakened, yOff);
    return c;
  }

  function drawSukunaActionAura(ctx, p, awakened, yOff) {
    ctx.save();
    if (p.kamutoke && awakened) {
      // Sculpted Golden Vajra Cursed Tool「神武解」raised to summon thunder!
      const kx = p.fHand[0] + 2;
      const ky = p.fHand[1] + yOff;
      ctx.save();
      ctx.translate(kx, ky);
      ctx.rotate(-0.35);
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.fillRect(-4, -22, 8, 44);
      ctx.strokeRect(-4, -22, 8, 44);
      // Vajra prongs top & bottom
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(10, -20);
      ctx.lineTo(-10, -20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 32);
      ctx.lineTo(9, 20);
      ctx.lineTo(-9, 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Golden thunder aura glow
      const g = ctx.createRadialGradient(0, -24, 2, 0, -24, 28);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, 'rgba(250, 204, 21, 0.85)');
      g.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -24, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (p.slash === 'j1' || p.slash === 'j2' || p.slash === 'j3' || p.slash === 'wj') {
      ctx.strokeStyle = '#ff1e42';
      ctx.lineWidth = p.slash === 'j3' ? 11 : 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (p.slash === 'j1') ctx.arc(118, 78, 46, -0.5, 0.55);
      else if (p.slash === 'j2') ctx.arc(112, 80, 58, -0.8, 0.75);
      else if (p.slash === 'j3') ctx.arc(106, 102, 68, -0.85, 0.45);
      else ctx.arc(108, 86, 64, -1.55, -0.2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.2;
      ctx.stroke();
    }

    if (p.aura === 'guard') {
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.88)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(98, 94, 48, -1.0, 1.0);
      ctx.stroke();
      ctx.strokeStyle = '#fecdd3';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    } else if (p.aura === 'si') {
      // Sculpted Blazing Divine Flame Bow & Arrow!
      const fy = p.fHand[1] + yOff;
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(112, fy, 42, -1.05, 1.05);
      ctx.stroke();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // Blazing Flame Arrow
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(74, fy);
      ctx.lineTo(164, fy);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (p.aura === 'wo') {
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(96, 18);
      ctx.lineTo(168, 128);
      ctx.stroke();
      ctx.strokeStyle = '#ff1e42';
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  // ==================== HIGH-CRAFT ANIME HUD PORTRAITS (128x128) ====================
  function renderPortrait(charId, awakened) {
    const c = makeCanvas(128, 128);
    const ctx = c.getContext('2d');

    if (charId === 'gojo') {
      const bg = ctx.createLinearGradient(0, 0, 128, 128);
      bg.addColorStop(0, awakened ? '#082f49' : '#0f172a');
      bg.addColorStop(1, awakened ? '#1e1b4b' : '#1e293b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 128, 128);
      // Anime diagonal speedlines
      ctx.strokeStyle = awakened ? 'rgba(56, 189, 248, 0.28)' : 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 3;
      for (let i = -20; i < 150; i += 14) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(128, i - 30);
        ctx.stroke();
      }
      // Shoulders
      ctx.fillStyle = awakened ? '#161924' : '#1f2842';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(10, 128);
      ctx.quadraticCurveTo(64, 82, 118, 128);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!awakened) {
        ctx.fillStyle = '#141a2e';
        ctx.fillRect(46, 86, 36, 42);
        ctx.strokeRect(46, 86, 36, 42);
      }
      // Neck & Face
      ctx.fillStyle = '#e4b998';
      ctx.fillRect(54, 78, 20, 18);
      ctx.beginPath();
      ctx.moveTo(38, 44);
      ctx.lineTo(90, 44);
      ctx.quadraticCurveTo(92, 74, 64, 90);
      ctx.quadraticCurveTo(36, 74, 38, 44);
      ctx.closePath();
      ctx.fillStyle = '#fde6d4';
      ctx.fill();
      ctx.stroke();

      if (awakened) {
        // Dazzling Anime Six Eyes!
        const drawSixEye = (ex, ey) => {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.ellipse(ex, ey, 11, 5.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0369a1';
          ctx.beginPath();
          ctx.arc(ex, ey, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(ex, ey, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(ex + 1.4, ey - 1.2, 1.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(ex - 11, ey - 4);
          ctx.quadraticCurveTo(ex, ey - 7, ex + 11, ey - 3.5);
          ctx.stroke();
        };
        drawSixEye(49, 60);
        drawSixEye(79, 60);
      } else {
        ctx.fillStyle = '#151824';
        ctx.fillRect(34, 48, 60, 20);
        ctx.strokeRect(34, 48, 60, 20);
        ctx.strokeStyle = '#3d4766';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(40, 54);
        ctx.lineTo(88, 54);
        ctx.stroke();
      }
      // Confident grin
      ctx.strokeStyle = '#8f4f3e';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(54, 77);
      ctx.quadraticCurveTo(64, 80, 75, 75);
      ctx.stroke();

      // Layered silver-white anime hair locks
      drawHairLock(ctx, 40, 46, 16, 12, 13, '#eef4fc', '#b8cae0');
      drawHairLock(ctx, 50, 40, 42, 4, 15, '#ffffff', '#b8cae0');
      drawHairLock(ctx, 64, 38, 70, 2, 16, '#ffffff', '#b8cae0');
      drawHairLock(ctx, 78, 40, 102, 8, 15, '#eef4fc', '#b8cae0');
      drawHairLock(ctx, 88, 46, 114, 28, 13, '#eef4fc', '#b8cae0');
      if (awakened) {
        drawHairLock(ctx, 44, 38, 36, 64, 7, '#eef4fc', '#b8cae0');
        drawHairLock(ctx, 62, 36, 66, 58, 6, '#ffffff', '#b8cae0');
        drawHairLock(ctx, 84, 38, 92, 62, 7, '#eef4fc', '#b8cae0');
      }
    } else {
      const bg = ctx.createLinearGradient(0, 0, 128, 128);
      bg.addColorStop(0, awakened ? '#450a0a' : '#2a0a16');
      bg.addColorStop(1, '#14050a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = awakened ? 'rgba(239, 68, 68, 0.3)' : 'rgba(244, 63, 94, 0.16)';
      ctx.lineWidth = 3;
      for (let i = -20; i < 150; i += 14) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(128, i + 30);
        ctx.stroke();
      }
      // Shoulders
      ctx.fillStyle = awakened ? '#f6d4bc' : '#e8edf5';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(8, 128);
      ctx.quadraticCurveTo(64, 82, 120, 128);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!awakened) {
        ctx.strokeStyle = '#181421';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(42, 98);
        ctx.lineTo(64, 128);
        ctx.lineTo(86, 98);
        ctx.stroke();
      }
      // Neck & Face
      ctx.fillStyle = '#d8a281';
      ctx.fillRect(54, 78, 20, 18);
      ctx.beginPath();
      ctx.moveTo(38, 44);
      ctx.lineTo(90, 44);
      ctx.quadraticCurveTo(92, 74, 64, 90);
      ctx.quadraticCurveTo(36, 74, 38, 44);
      ctx.closePath();
      ctx.fillStyle = '#f6d4bc';
      ctx.fill();
      ctx.stroke();

      // Heian Bone Mask covering right half of face!
      if (awakened) {
        ctx.beginPath();
        ctx.moveTo(64, 34);
        ctx.lineTo(96, 40);
        ctx.lineTo(94, 74);
        ctx.lineTo(74, 80);
        ctx.lineTo(64, 68);
        ctx.closePath();
        ctx.fillStyle = '#ead9c8';
        ctx.fill();
        ctx.stroke();
      }

      // Tattoos
      ctx.fillStyle = '#191222';
      ctx.fillRect(54, 42, 20, 5);
      ctx.fillRect(50, 54, 28, 3);
      // Crimson eyes (2 pairs in Heian!)
      const drawRedEye = (ex, ey, w, h) => {
        ctx.fillStyle = '#180c18';
        ctx.beginPath();
        ctx.ellipse(ex, ey, w, h, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff1e42';
        ctx.beginPath();
        ctx.ellipse(ex, ey, w * 0.65, h * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(ex, ey, h * 0.45, 0, Math.PI * 2);
        ctx.fill();
      };
      drawRedEye(50, 58, 9, 4.2);
      drawRedEye(78, 58, 9, 4.2);
      if (awakened) {
        drawRedEye(51, 68, 7.5, 3.2);
        drawRedEye(78, 68, 7.5, 3.2);
      } else {
        ctx.fillStyle = '#191222';
        ctx.fillRect(43, 66, 13, 3.5);
        ctx.fillRect(72, 66, 13, 3.5);
      }
      // Wicked toothed grin
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(49, 75);
      ctx.quadraticCurveTo(64, 78, 79, 75);
      ctx.quadraticCurveTo(64, 84, 49, 75);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Coral-pink anime hair spikes
      drawHairLock(ctx, 40, 46, 16, 16, 13, '#f48fb1', '#c24d76');
      drawHairLock(ctx, 50, 40, 42, 6, 15, '#f48fb1', '#c24d76');
      drawHairLock(ctx, 64, 38, 72, 4, 16, '#fbcfe8', '#c24d76');
      drawHairLock(ctx, 78, 40, 102, 10, 15, '#f48fb1', '#c24d76');
      drawHairLock(ctx, 88, 46, 114, 28, 12, '#f48fb1', '#c24d76');
    }
    return c;
  }

  // ==================== DRAMATIC ANIME BVN CUT-IN BANNERS (420x156) ====================
  function renderCutinBanner(charId, awakened) {
    const c = makeCanvas(420, 156);
    const ctx = c.getContext('2d');

    if (charId === 'gojo') {
      const bg = ctx.createLinearGradient(0, 0, 420, 156);
      bg.addColorStop(0, '#020b1f');
      bg.addColorStop(0.5, awakened ? '#075985' : '#1e1b4b');
      bg.addColorStop(1, '#020617');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 420, 156);
      // Explosive anime speedlines
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 28; i++) {
        const y = (i / 28) * 156;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(420, y + (i % 2 === 0 ? -18 : 18));
        ctx.stroke();
      }
      // Close-up anime face
      ctx.fillStyle = '#fde6d4';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(210, 92, 92, 82, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Dazzling close-up Six Eyes with cross-star glare!
      const drawCloseEye = (ex, ey) => {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(ex, ey, 34, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0c4a6e';
        ctx.lineWidth = 3;
        ctx.stroke();
        const ig = ctx.createRadialGradient(ex, ey, 3, ex, ey, 16);
        ig.addColorStop(0, '#ffffff');
        ig.addColorStop(0.4, '#38bdf8');
        ig.addColorStop(0.85, '#0284c7');
        ig.addColorStop(1, '#0c4a6e');
        ctx.fillStyle = ig;
        ctx.beginPath();
        ctx.arc(ex, ey, 15, 0, Math.PI * 2);
        ctx.fill();
        // Luminous white eyelashes
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(ex - 36, ey - 10);
        ctx.quadraticCurveTo(ex, ey - 20, ex + 36, ey - 8);
        ctx.stroke();
        // Cross lens flare
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(ex - 44, ey);
        ctx.lineTo(ex + 44, ey);
        ctx.moveTo(ex, ey - 26);
        ctx.lineTo(ex, ey + 26);
        ctx.stroke();
      };
      drawCloseEye(162, 74);
      drawCloseEye(258, 74);
      // Sweeping silver bangs
      drawHairLock(ctx, 130, 34, 96, 86, 18, '#eef4fc', '#b8cae0');
      drawHairLock(ctx, 185, 22, 196, 68, 16, '#ffffff', '#b8cae0');
      drawHairLock(ctx, 232, 22, 226, 70, 16, '#ffffff', '#b8cae0');
      drawHairLock(ctx, 290, 34, 326, 84, 18, '#eef4fc', '#b8cae0');
      // Smirk
      ctx.strokeStyle = '#8f4f3e';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(184, 126);
      ctx.quadraticCurveTo(212, 134, 242, 120);
      ctx.stroke();
    } else {
      const bg = ctx.createLinearGradient(0, 0, 420, 156);
      bg.addColorStop(0, '#170206');
      bg.addColorStop(0.5, awakened ? '#7f1d1d' : '#4c0519');
      bg.addColorStop(1, '#120205');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 420, 156);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.35)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 28; i++) {
        const y = (i / 28) * 156;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(420, y + (i % 2 === 0 ? 20 : -20));
        ctx.stroke();
      }
      ctx.fillStyle = '#f6d4bc';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(210, 92, 94, 82, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Heian Bone Mask on right side!
      if (awakened) {
        ctx.beginPath();
        ctx.moveTo(210, 10);
        ctx.lineTo(318, 22);
        ctx.lineTo(306, 128);
        ctx.lineTo(240, 138);
        ctx.lineTo(210, 108);
        ctx.closePath();
        ctx.fillStyle = '#ead9c8';
        ctx.fill();
        ctx.stroke();
      }
      // Tattoos
      ctx.fillStyle = '#191222';
      ctx.fillRect(178, 22, 64, 10);
      ctx.fillRect(172, 56, 76, 7);
      // 4 Piercing Crimson Eyes!
      const drawDemonEye = (ex, ey, rx, ry) => {
        ctx.fillStyle = '#140814';
        ctx.beginPath();
        ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff1e42';
        ctx.beginPath();
        ctx.ellipse(ex, ey, rx * 0.68, ry * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(ex, ey, ry * 0.48, 0, Math.PI * 2);
        ctx.fill();
      };
      drawDemonEye(162, 68, 28, 12);
      drawDemonEye(258, 68, 28, 12);
      drawDemonEye(166, 98, 22, 8.5);
      drawDemonEye(254, 98, 22, 8.5);
      // Pink hair locks
      drawHairLock(ctx, 130, 32, 92, 74, 18, '#f48fb1', '#c24d76');
      drawHairLock(ctx, 184, 18, 198, 56, 16, '#fbcfe8', '#c24d76');
      drawHairLock(ctx, 238, 18, 232, 56, 16, '#f48fb1', '#c24d76');
      drawHairLock(ctx, 294, 32, 330, 74, 18, '#f48fb1', '#c24d76');
      // Menacing grin
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(164, 124);
      ctx.quadraticCurveTo(210, 132, 256, 124);
      ctx.quadraticCurveTo(210, 146, 164, 124);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    return c;
  }

  const POSES = [
    'idle0', 'idle1', 'idle2',
    'run0', 'run1', 'run2',
    'jump', 'fall', 'dash', 'guard', 'hit', 'ko',
    'j1', 'j2', 'j3', 'wj',
    'u', 'wu_kamutoke', 'i', 'si', 'o', 'wo', 'transform', 'win',
  ];

  JJK.Sprites = {
    SPR_W,
    SPR_H,
    frames: {
      gojo: {},
      gojo_awakened: {},
      sukuna: {},
      sukuna_awakened: {},
    },
    portraits: {},
    cutins: {},
    init() {
      for (const pose of POSES) {
        this.frames.gojo[pose] = renderGojoFrame(pose, false);
        this.frames.gojo_awakened[pose] = renderGojoFrame(pose, true);
        this.frames.sukuna[pose] = renderSukunaFrame(pose, false);
        this.frames.sukuna_awakened[pose] = renderSukunaFrame(pose, true);
      }
      this.portraits.gojo = renderPortrait('gojo', false);
      this.portraits.gojo_awakened = renderPortrait('gojo', true);
      this.portraits.sukuna = renderPortrait('sukuna', false);
      this.portraits.sukuna_awakened = renderPortrait('sukuna', true);

      this.cutins.gojo = renderCutinBanner('gojo', false);
      this.cutins.gojo_awakened = renderCutinBanner('gojo', true);
      this.cutins.sukuna = renderCutinBanner('sukuna', false);
      this.cutins.sukuna_awakened = renderCutinBanner('sukuna', true);
    },
    getFrame(charId, transformed, pose) {
      const key = transformed ? `${charId}_awakened` : charId;
      return this.frames[key][pose] || this.frames[key]['idle0'];
    },
    getPortrait(charId, transformed) {
      return this.portraits[transformed ? `${charId}_awakened` : charId];
    },
    getCutin(charId, transformed) {
      return this.cutins[transformed ? `${charId}_awakened` : charId];
    },
  };
})(window.JJK);
