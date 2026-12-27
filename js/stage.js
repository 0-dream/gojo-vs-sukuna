window.JJK = window.JJK || {};

(function (JJK) {
  // Shinjuku Decisive Battle Stage + High-Craft Anime Unlimited Void & Malevolent Shrine Renderers
  class Stage {
    constructor() {
      this.time = 0;
      this.embers = [];
      for (let i = 0; i < 52; i++) {
        this.embers.push({
          x: Math.random() * JJK.STAGE_W,
          y: Math.random() * JJK.GROUND_Y,
          vx: -0.4 - Math.random() * 0.55,
          vy: -0.22 - Math.random() * 0.55,
          size: 2 + Math.floor(Math.random() * 3),
          phase: Math.random() * Math.PI * 2,
        });
      }
      this.stars = [];
      for (let i = 0; i < 160; i++) {
        this.stars.push({
          x: Math.random() * JJK.GAME_W,
          y: Math.random() * JJK.GAME_H,
          r: 1 + Math.random() * 2.4,
          twinkle: Math.random() * Math.PI * 2,
          col: i % 4 === 0 ? '#c084fc' : (i % 3 === 0 ? '#7dd3fc' : '#ffffff'),
        });
      }
      this.farBuildings = [];
      let bx = -100;
      while (bx < JJK.STAGE_W + 200) {
        const w = 54 + Math.floor(Math.random() * 75);
        const h = 110 + Math.floor(Math.random() * 210);
        const ruined = Math.random() > 0.4;
        this.farBuildings.push({ x: bx, w, h, ruined });
        bx += w + 8 + Math.floor(Math.random() * 18);
      }
      this.midBuildings = [];
      bx = -80;
      while (bx < JJK.STAGE_W + 180) {
        const w = 72 + Math.floor(Math.random() * 92);
        const h = 80 + Math.floor(Math.random() * 150);
        this.midBuildings.push({ x: bx, w, h, crack: Math.random() > 0.25 });
        bx += w + 24 + Math.floor(Math.random() * 44);
      }
    }

    update() {
      this.time++;
      for (const e of this.embers) {
        e.x += e.vx;
        e.y += e.vy + Math.sin(this.time * 0.04 + e.phase) * 0.25;
        if (e.x < 0) e.x = JJK.STAGE_W;
        if (e.y < 0) e.y = JJK.GROUND_Y - 10;
      }
    }

    renderSkyAndDomains(ctx, camX, domain) {
      const W = JJK.GAME_W;
      const H = JJK.GAME_H;

      if (domain && domain.type === 'void') {
        // ==================== 领域展开「无量空处」 UNLIMITED VOID ====================
        const cx = W * 0.5;
        const cy = H * 0.42;
        const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, W * 0.72);
        grad.addColorStop(0, '#01030a');
        grad.addColorStop(0.18, '#020617');
        grad.addColorStop(0.24, '#ffffff');
        grad.addColorStop(0.32, '#38bdf8');
        grad.addColorStop(0.55, '#4c1d95');
        grad.addColorStop(0.82, '#170b33');
        grad.addColorStop(1, '#020308');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);

        ctx.save();
        ctx.translate(cx, cy);
        for (let i = 0; i < 36; i++) {
          const ang = (i / 36) * Math.PI * 2 + this.time * 0.005;
          ctx.strokeStyle = i % 2 === 0 ? 'rgba(224, 242, 254, 0.28)' : 'rgba(192, 132, 252, 0.22)';
          ctx.lineWidth = i % 4 === 0 ? 3.5 : 1.5;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * 88, Math.sin(ang) * 88);
          ctx.lineTo(Math.cos(ang + 0.22) * 580, Math.sin(ang + 0.22) * 580);
          ctx.stroke();
        }
        // Double luminous tilted cosmic accretion disk
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 195, 38, -0.16, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.65)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 235, 50, -0.16, 0, Math.PI * 2);
        ctx.stroke();
        // Black hole event horizon
        ctx.fillStyle = '#02040a';
        ctx.beginPath();
        ctx.arc(0, 0, 80, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(0, 0, 82 + Math.sin(this.time * 0.08) * 2.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        for (const s of this.stars) {
          const a = 0.35 + 0.65 * Math.abs(Math.sin(this.time * 0.06 + s.twinkle));
          ctx.globalAlpha = a;
          ctx.fillStyle = s.col;
          ctx.fillRect(Math.round(s.x), Math.round(s.y), Math.ceil(s.r), Math.ceil(s.r));
        }
        ctx.globalAlpha = 1;
        return;
      }

      if (domain && domain.type === 'shrine') {
        // ==================== 领域展开「伏魔御厨子」 ORNATE ANIME MALEVOLENT SHRINE ====================
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, '#0c0104');
        grad.addColorStop(0.45, '#3b070c');
        grad.addColorStop(0.78, '#881337');
        grad.addColorStop(1, '#1a0408');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);

        const pulse = 1 + Math.sin(this.time * 0.07) * 0.04;
        const cx = W * 0.5 - (camX - (JJK.STAGE_W - W) / 2) * 0.25;
        const baseY = JJK.GROUND_Y + 4;

        // Blood-moon halo
        ctx.fillStyle = 'rgba(220, 38, 38, 0.24)';
        ctx.beginPath();
        ctx.arc(cx, 220, 230 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
        ctx.beginPath();
        ctx.arc(cx, 220, 162 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        // Ornate stepped temple platform
        ctx.fillStyle = '#140509';
        ctx.fillRect(cx - 205, baseY - 24, 410, 28);
        ctx.fillStyle = '#290a12';
        ctx.fillRect(cx - 170, baseY - 46, 340, 24);
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - 170, baseY - 46, 340, 24);

        // Sculpted Bone Skulls lining Shrine Base
        for (let sx = -150; sx <= 150; sx += 30) {
          ctx.fillStyle = '#e5dcd2';
          ctx.beginPath();
          ctx.arc(cx + sx, baseY - 33, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0b0204';
          ctx.fillRect(cx + sx - 4, baseY - 34, 2.5, 2.5);
          ctx.fillRect(cx + sx + 1.5, baseY - 34, 2.5, 2.5);
        }

        // Flanking Demon Torii Columns
        ctx.fillStyle = '#24080e';
        ctx.strokeStyle = '#0b0204';
        ctx.lineWidth = 2.5;
        ctx.fillRect(cx - 196, baseY - 138, 22, 114);
        ctx.strokeRect(cx - 196, baseY - 138, 22, 114);
        ctx.fillRect(cx + 174, baseY - 138, 22, 114);
        ctx.strokeRect(cx + 174, baseY - 138, 22, 114);

        // Sanctuary Body & Gaping Demonic Shrine Maw
        ctx.fillStyle = '#2c0a12';
        ctx.fillRect(cx - 144, baseY - 144, 288, 100);
        ctx.strokeRect(cx - 144, baseY - 144, 288, 100);
        ctx.fillStyle = '#070103';
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(cx - 80, baseY - 124, 160, 76, 12) : ctx.rect(cx - 80, baseY - 124, 160, 76);
        ctx.fill();

        // Glowing crimson inner eyes (4 eyes for True Form!)
        ctx.fillStyle = '#ff1e42';
        ctx.beginPath();
        ctx.ellipse(cx - 34, baseY - 94, 13, 4.5, 0.15, 0, Math.PI * 2);
        ctx.ellipse(cx + 34, baseY - 94, 13, 4.5, -0.15, 0, Math.PI * 2);
        ctx.fill();
        if (domain.isFull) {
          ctx.beginPath();
          ctx.ellipse(cx - 28, baseY - 80, 10, 3.2, 0.1, 0, Math.PI * 2);
          ctx.ellipse(cx + 28, baseY - 80, 10, 3.2, -0.1, 0, Math.PI * 2);
          ctx.fill();
        }

        // Sharp pointed ivory fangs lining maw
        ctx.fillStyle = '#f8fafc';
        for (let f = -64; f <= 64; f += 16) {
          ctx.beginPath();
          ctx.moveTo(cx + f - 5, baseY - 124);
          ctx.lineTo(cx + f, baseY - 104);
          ctx.lineTo(cx + f + 5, baseY - 124);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(cx + f - 5, baseY - 48);
          ctx.lineTo(cx + f, baseY - 66);
          ctx.lineTo(cx + f + 5, baseY - 48);
          ctx.closePath();
          ctx.fill();
        }

        // Sweeping Curved Pagoda Roof Tier 1
        const drawPagodaRoof = (yBot, halfW, peakH, trimCol) => {
          ctx.beginPath();
          ctx.moveTo(cx - halfW - 36, yBot - 22);
          ctx.quadraticCurveTo(cx - halfW * 0.72, yBot - 10, cx - halfW * 0.56, yBot - peakH);
          ctx.lineTo(cx + halfW * 0.56, yBot - peakH);
          ctx.quadraticCurveTo(cx + halfW * 0.72, yBot - 10, cx + halfW + 36, yBot - 22);
          ctx.quadraticCurveTo(cx + halfW * 0.9, yBot + 4, cx + halfW, yBot);
          ctx.lineTo(cx - halfW, yBot);
          ctx.quadraticCurveTo(cx - halfW * 0.9, yBot + 4, cx - halfW - 36, yBot - 22);
          ctx.closePath();
          ctx.fillStyle = '#140408';
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = trimCol;
          ctx.stroke();
        };
        drawPagodaRoof(baseY - 134, 224, 68, '#991b1b');
        drawPagodaRoof(baseY - 196, 166, 62, '#7f1d1d');

        // Sculpted Ornate Demon Bull-Skull Crest & Sweeping Ivory Horns!
        ctx.fillStyle = '#ede5dc';
        ctx.strokeStyle = '#120508';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx - 26, baseY - 284);
        ctx.lineTo(cx + 26, baseY - 284);
        ctx.lineTo(cx + 20, baseY - 252);
        ctx.lineTo(cx, baseY - 244);
        ctx.lineTo(cx - 20, baseY - 252);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Skull glowing crimson eye sockets
        ctx.fillStyle = '#090204';
        ctx.beginPath();
        ctx.ellipse(cx - 11, baseY - 268, 6.5, 5, 0.2, 0, Math.PI * 2);
        ctx.ellipse(cx + 11, baseY - 268, 6.5, 5, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff1e42';
        ctx.beginPath();
        ctx.arc(cx - 11, baseY - 268, 2.5, 0, Math.PI * 2);
        ctx.arc(cx + 11, baseY - 268, 2.5, 0, Math.PI * 2);
        ctx.fill();
        // Curved Sweeping Bull Horns!
        const drawHorn = (dir) => {
          ctx.beginPath();
          ctx.moveTo(cx + dir * 24, baseY - 278);
          ctx.quadraticCurveTo(cx + dir * 64, baseY - 276, cx + dir * 74, baseY - 306);
          ctx.quadraticCurveTo(cx + dir * 56, baseY - 290, cx + dir * 24, baseY - 286);
          ctx.closePath();
          ctx.fillStyle = '#f8fafc';
          ctx.fill();
          ctx.stroke();
        };
        drawHorn(-1);
        drawHorn(1);
        ctx.restore();
        return;
      }

      // ==================== SHINJUKU DECISIVE BATTLE ====================
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#090a18');
      sky.addColorStop(0.4, '#1f1336');
      sky.addColorStop(0.74, '#4e1d3e');
      sky.addColorStop(1, '#1d1226');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = 'rgba(251, 146, 60, 0.16)';
      ctx.beginPath();
      ctx.arc(W * 0.52, 124, 92, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(W * 0.52, 124, 34, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(-camX * 0.28, 0);
      for (const b of this.farBuildings) {
        ctx.fillStyle = '#141125';
        ctx.fillRect(b.x, JJK.GROUND_Y - b.h, b.w, b.h);
        if (b.ruined) {
          ctx.fillStyle = '#1f1336';
          ctx.fillRect(b.x + b.w * 0.32, JJK.GROUND_Y - b.h, b.w * 0.3, 20);
        }
        ctx.fillStyle = 'rgba(251, 191, 36, 0.14)';
        for (let wy = JJK.GROUND_Y - b.h + 18; wy < JJK.GROUND_Y - 30; wy += 18) {
          for (let wx = b.x + 8; wx < b.x + b.w - 12; wx += 14) {
            if (((wx + wy) % 5) === 0) ctx.fillRect(wx, wy, 6, 8);
          }
        }
      }
      ctx.restore();

      ctx.save();
      ctx.translate(-camX * 0.55, 0);
      for (const b of this.midBuildings) {
        ctx.fillStyle = '#1c172f';
        ctx.fillRect(b.x, JJK.GROUND_Y - b.h, b.w, b.h);
        ctx.fillStyle = '#2d2447';
        ctx.fillRect(b.x, JJK.GROUND_Y - b.h, 5, b.h);
        if (b.crack) {
          ctx.strokeStyle = '#0c0916';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(b.x + b.w * 0.5, JJK.GROUND_Y - b.h + 10);
          ctx.lineTo(b.x + b.w * 0.4, JJK.GROUND_Y - b.h + 50);
          ctx.lineTo(b.x + b.w * 0.6, JJK.GROUND_Y - b.h + 95);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    renderWorldGround(ctx, domain) {
      const gy = JJK.GROUND_Y;
      if (domain && domain.type === 'void') {
        ctx.fillStyle = 'rgba(10, 16, 36, 0.78)';
        ctx.fillRect(0, gy, JJK.STAGE_W, 140);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(0, gy, JJK.STAGE_W, 3);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
        ctx.lineWidth = 1;
        for (let x = 0; x <= JJK.STAGE_W; x += 64) {
          ctx.beginPath();
          ctx.moveTo(x, gy);
          ctx.lineTo(x - 36, gy + 94);
          ctx.stroke();
        }
      } else if (domain && domain.type === 'shrine') {
        ctx.fillStyle = '#1b070c';
        ctx.fillRect(0, gy, JJK.STAGE_W, 140);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(0, gy, JJK.STAGE_W, 3);
        ctx.fillStyle = '#2d0c14';
        for (let x = 0; x < JJK.STAGE_W; x += 48) {
          ctx.fillRect(x + 4, gy + 8, 38, 12);
        }
      } else {
        ctx.fillStyle = '#232234';
        ctx.fillRect(0, gy, JJK.STAGE_W, 140);
        ctx.fillStyle = '#3f3d59';
        ctx.fillRect(0, gy, JJK.STAGE_W, 5);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
        for (let x = 40; x < JJK.STAGE_W; x += 110) {
          ctx.fillRect(x, gy + 20, 56, 5);
        }
        ctx.fillStyle = '#141320';
        for (let x = 20; x < JJK.STAGE_W; x += 85) {
          ctx.fillRect(x, gy + 10, 18, 3);
          ctx.fillRect(x + 14, gy + 13, 12, 3);
        }
      }

      ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
      ctx.fillRect(0, gy - 260, 8, 260);
      ctx.fillRect(JJK.STAGE_W - 8, gy - 260, 8, 260);

      const emberCol = domain && domain.type === 'void'
        ? '#bae6fd'
        : (domain && domain.type === 'shrine' ? '#ef4444' : '#fb923c');
      ctx.fillStyle = emberCol;
      for (const e of this.embers) {
        ctx.globalAlpha = 0.58;
        ctx.fillRect(Math.round(e.x), Math.round(e.y), e.size, e.size);
      }
      ctx.globalAlpha = 1;
    }
  }

  JJK.Stage = Stage;
})(window.JJK);
