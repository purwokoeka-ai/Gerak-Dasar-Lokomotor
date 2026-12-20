import * as THREE from 'three';

function applyTextureDefaults(
  tex: THREE.CanvasTexture,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.max(1, Math.min(anisotropy, 8));
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export interface TextureBundle {
  grassColor: THREE.CanvasTexture;
  grassBump: THREE.CanvasTexture;
  trackColor: THREE.CanvasTexture;
  trackBump: THREE.CanvasTexture;
  woodColor: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  signStart: THREE.CanvasTexture;
  signFinish: THREE.CanvasTexture;
  signSchool: THREE.CanvasTexture;
  footprintLeft: THREE.CanvasTexture;
  footprintRight: THREE.CanvasTexture;
  arrowDecal: THREE.CanvasTexture;
  faceBudi: THREE.CanvasTexture;
  faceSiti: THREE.CanvasTexture;
  jerseyStripe: THREE.CanvasTexture;
  skyGradient: THREE.CanvasTexture;
  matFoam: THREE.CanvasTexture;
  hopDiscs: THREE.CanvasTexture[];
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createProceduralTextures(maxAnisotropy: number): TextureBundle {
  const disposable: THREE.Texture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    disposable.push(t);
    return t;
  };

  // 1. Grass albedo & bump
  const [gc, gCtx] = makeCanvas(512, 512);
  gCtx.fillStyle = '#6db84f';
  gCtx.fillRect(0, 0, 512, 512);
  const randG = seededRandom(101);
  for (let i = 0; i < 650; i++) {
    const x = randG() * 512;
    const y = randG() * 512;
    const r = 10 + randG() * 26;
    const tone = randG();
    gCtx.fillStyle =
      tone > 0.65
        ? 'rgba(130, 198, 86, 0.25)'
        : tone > 0.3
          ? 'rgba(92, 162, 66, 0.22)'
          : 'rgba(155, 210, 96, 0.16)';
    gCtx.beginPath();
    gCtx.arc(x, y, r, 0, Math.PI * 2);
    gCtx.fill();
  }
  for (let i = 0; i < 3200; i++) {
    const x = randG() * 512;
    const y = randG() * 512;
    const h = 4 + randG() * 8;
    const ang = (randG() - 0.5) * 0.4;
    gCtx.strokeStyle = randG() > 0.5 ? 'rgba(145, 212, 95, 0.4)' : 'rgba(68, 132, 48, 0.35)';
    gCtx.lineWidth = 1.3;
    gCtx.beginPath();
    gCtx.moveTo(x, y);
    gCtx.lineTo(x + Math.sin(ang) * h, y - Math.cos(ang) * h);
    gCtx.stroke();
  }
  const grassColor = track(
    applyTextureDefaults(new THREE.CanvasTexture(gc), true, maxAnisotropy, 10, 10),
  );

  const [gb, gbCtx] = makeCanvas(256, 256);
  gbCtx.fillStyle = '#808080';
  gbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4000; i++) {
    const v = Math.floor(100 + randG() * 65);
    gbCtx.fillStyle = `rgb(${v},${v},${v})`;
    gbCtx.fillRect(randG() * 256, randG() * 256, 2, 3);
  }
  const grassBump = track(
    applyTextureDefaults(new THREE.CanvasTexture(gb), false, maxAnisotropy, 10, 10),
  );

  // 2. Athletic terracotta track with lane lines
  const [tc, tCtx] = makeCanvas(1024, 512);
  tCtx.fillStyle = '#d46845';
  tCtx.fillRect(0, 0, 1024, 512);
  const randT = seededRandom(202);
  for (let i = 0; i < 9000; i++) {
    const x = randT() * 1024;
    const y = randT() * 512;
    const light = randT() > 0.5;
    tCtx.fillStyle = light ? 'rgba(235, 140, 100, 0.25)' : 'rgba(165, 68, 42, 0.22)';
    tCtx.fillRect(x, y, 2, 2);
  }
  // Lane borders & subtle center dashed line
  tCtx.fillStyle = '#fff8ee';
  tCtx.fillRect(0, 22, 1024, 14);
  tCtx.fillRect(0, 476, 1024, 14);
  tCtx.fillStyle = 'rgba(255, 248, 238, 0.85)';
  tCtx.fillRect(0, 170, 1024, 8);
  tCtx.fillRect(0, 334, 1024, 8);
  // Dashed lane guidance marks in the middle lane
  tCtx.fillStyle = 'rgba(255, 250, 240, 0.55)';
  for (let x = 20; x < 1024; x += 64) {
    tCtx.fillRect(x, 252, 28, 8);
  }
  const trackColor = track(
    applyTextureDefaults(new THREE.CanvasTexture(tc), true, maxAnisotropy, 2, 1),
  );

  const [tb, tbCtx] = makeCanvas(256, 256);
  tbCtx.fillStyle = '#808080';
  tbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) {
    const v = Math.floor(95 + randT() * 75);
    tbCtx.fillStyle = `rgb(${v},${v},${v})`;
    tbCtx.fillRect(randT() * 256, randT() * 256, 2, 2);
  }
  const trackBump = track(
    applyTextureDefaults(new THREE.CanvasTexture(tb), false, maxAnisotropy, 6, 2),
  );

  // 3. Warm wood grain
  const [wc, wCtx] = makeCanvas(256, 256);
  wCtx.fillStyle = '#a86e3e';
  wCtx.fillRect(0, 0, 256, 256);
  const randW = seededRandom(303);
  for (let y = 0; y < 256; y += 3) {
    const shade = Math.floor(randW() * 26 - 13);
    wCtx.fillStyle = `rgb(${168 + shade}, ${110 + Math.floor(shade * 0.7)}, ${62 + Math.floor(shade * 0.4)})`;
    wCtx.fillRect(0, y, 256, 3);
  }
  const woodColor = track(applyTextureDefaults(new THREE.CanvasTexture(wc), true, maxAnisotropy));

  // 4. Soft radial contact shadow
  const [sc, sCtx] = makeCanvas(128, 128);
  const sGrad = sCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  sGrad.addColorStop(0, 'rgba(20, 38, 18, 0.58)');
  sGrad.addColorStop(0.55, 'rgba(20, 38, 18, 0.24)');
  sGrad.addColorStop(1, 'rgba(20, 38, 18, 0.0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadow = track(
    applyTextureDefaults(new THREE.CanvasTexture(sc), true, maxAnisotropy),
  );

  // 5. Signboards
  const makeSign = (label: string, bg: string, fg: string, border: string) => {
    const [c, ctx] = makeCanvas(512, 160);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = border;
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, 492, 140);
    ctx.fillStyle = fg;
    ctx.font = 'bold 76px "Outfit", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 256, 84);
    return track(applyTextureDefaults(new THREE.CanvasTexture(c), true, maxAnisotropy));
  };
  const signStart = makeSign('MULAI', '#ffffff', '#dc3f3f', '#dc3f3f');
  const signFinish = makeSign('SELESAI', '#0284c7', '#ffffff', '#ffffff');
  const signSchool = makeSign('LAPANGAN PJOK SD', '#fef9c3', '#92400e', '#d97706');

  // 6. Footprints decals
  const makeFootprint = (mirror: boolean) => {
    const [c, ctx] = makeCanvas(128, 256);
    ctx.clearRect(0, 0, 128, 256);
    ctx.save();
    if (mirror) {
      ctx.translate(128, 0);
      ctx.scale(-1, 1);
    }
    ctx.fillStyle = 'rgba(255, 252, 235, 0.94)';
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 7;
    // Sole
    ctx.beginPath();
    ctx.ellipse(64, 118, 30, 56, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Heel
    ctx.beginPath();
    ctx.ellipse(68, 200, 22, 26, 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Toes
    const toes = [
      [38, 44, 11],
      [56, 32, 9.5],
      [72, 36, 8.5],
      [86, 46, 7.5],
      [96, 60, 6.5],
    ];
    toes.forEach(([x, y, r]) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
    return track(applyTextureDefaults(new THREE.CanvasTexture(c), true, maxAnisotropy));
  };
  const footprintLeft = makeFootprint(false);
  const footprintRight = makeFootprint(true);

  // 7. Directional speed arrow decal
  const [ac, aCtx] = makeCanvas(256, 128);
  aCtx.clearRect(0, 0, 256, 128);
  aCtx.fillStyle = 'rgba(255, 250, 235, 0.92)';
  aCtx.beginPath();
  aCtx.moveTo(20, 14);
  aCtx.lineTo(130, 14);
  aCtx.lineTo(232, 64);
  aCtx.lineTo(130, 114);
  aCtx.lineTo(20, 114);
  aCtx.lineTo(118, 64);
  aCtx.closePath();
  aCtx.fill();
  const arrowDecal = track(applyTextureDefaults(new THREE.CanvasTexture(ac), true, maxAnisotropy));

  // 8. Friendly student face textures (mapped onto curved front patch)
  const makeFace = (isGirl: boolean) => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = isGirl ? '#f2c19b' : '#eab58c';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle rosy cheeks
    const blushL = ctx.createRadialGradient(132, 300, 8, 132, 300, 48);
    blushL.addColorStop(0, 'rgba(244, 114, 122, 0.55)');
    blushL.addColorStop(1, 'rgba(244, 114, 122, 0)');
    ctx.fillStyle = blushL;
    ctx.beginPath();
    ctx.arc(132, 300, 48, 0, Math.PI * 2);
    ctx.fill();

    const blushR = ctx.createRadialGradient(380, 300, 8, 380, 300, 48);
    blushR.addColorStop(0, 'rgba(244, 114, 122, 0.55)');
    blushR.addColorStop(1, 'rgba(244, 114, 122, 0)');
    ctx.fillStyle = blushR;
    ctx.beginPath();
    ctx.arc(380, 300, 48, 0, Math.PI * 2);
    ctx.fill();

    // Eyebrows
    ctx.strokeStyle = '#33221a';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(178, 200, 40, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(334, 200, 40, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();

    // Eyes (dark expressive circles with crisp white sparkle catchlights)
    const drawEye = (cx: number, cy: number) => {
      ctx.fillStyle = '#241812';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 24, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      if (isGirl) {
        ctx.strokeStyle = '#241812';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(cx + (cx < 256 ? -20 : 20), cy - 12);
        ctx.lineTo(cx + (cx < 256 ? -32 : 32), cy - 22);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - 8, cy - 10, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + 9, cy + 7, 4, 0, Math.PI * 2);
      ctx.fill();
    };
    drawEye(178, 246);
    drawEye(334, 246);

    // Cute smile
    ctx.strokeStyle = '#8b3e33';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(256, 316, 56, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();

    // Happy subtle open laugh mouth inside smile for cheerful vibe
    ctx.fillStyle = '#d95f5f';
    ctx.beginPath();
    ctx.arc(256, 326, 40, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(228, 336, 56, 12);

    return track(applyTextureDefaults(new THREE.CanvasTexture(c), true, maxAnisotropy));
  };
  const faceBudi = makeFace(false);
  const faceSiti = makeFace(true);

  // 9. Sporty SD jersey chest band texture
  const [jc, jCtx] = makeCanvas(256, 256);
  jCtx.fillStyle = '#ffffff';
  jCtx.fillRect(0, 0, 256, 256);
  jCtx.fillStyle = '#dc3f3f';
  jCtx.fillRect(0, 0, 256, 48);
  jCtx.fillRect(0, 206, 256, 50);
  jCtx.fillStyle = '#f59e0b';
  jCtx.fillRect(0, 48, 256, 10);
  const jerseyStripe = track(applyTextureDefaults(new THREE.CanvasTexture(jc), true, maxAnisotropy));

  // 10. Sky dome gradient
  const [skc, skCtx] = makeCanvas(64, 512);
  const skGrad = skCtx.createLinearGradient(0, 0, 0, 512);
  skGrad.addColorStop(0.0, '#4ca3e8');
  skGrad.addColorStop(0.38, '#90cbf5');
  skGrad.addColorStop(0.66, '#d9eefc');
  skGrad.addColorStop(0.84, '#f2f7ec');
  skGrad.addColorStop(1.0, '#cde4bc');
  skCtx.fillStyle = skGrad;
  skCtx.fillRect(0, 0, 64, 512);
  const skyGradient = track(applyTextureDefaults(new THREE.CanvasTexture(skc), true, maxAnisotropy));

  // 11. Soft exercise foam mat texture
  const [mc, mCtx] = makeCanvas(256, 256);
  mCtx.fillStyle = '#2da8d8';
  mCtx.fillRect(0, 0, 256, 256);
  mCtx.strokeStyle = 'rgba(255,255,255,0.35)';
  mCtx.lineWidth = 4;
  for (let i = 32; i < 256; i += 32) {
    mCtx.beginPath();
    mCtx.moveTo(0, i);
    mCtx.lineTo(256, i);
    mCtx.stroke();
    mCtx.beginPath();
    mCtx.moveTo(i, 0);
    mCtx.lineTo(i, 256);
    mCtx.stroke();
  }
  const matFoam = track(
    applyTextureDefaults(new THREE.CanvasTexture(mc), true, maxAnisotropy, 4, 1),
  );

  // 12. Numbered engklek stepping discs (1 to 6)
  const hopColors = ['#ef4444', '#f59e0b', '#10b981', '#0284c7', '#8b5cf6', '#ec4899'];
  const hopDiscs = hopColors.map((col, idx) => {
    const [hc, hCtx] = makeCanvas(256, 256);
    hCtx.fillStyle = col;
    hCtx.beginPath();
    hCtx.arc(128, 128, 122, 0, Math.PI * 2);
    hCtx.fill();
    hCtx.strokeStyle = '#ffffff';
    hCtx.lineWidth = 18;
    hCtx.beginPath();
    hCtx.arc(128, 128, 108, 0, Math.PI * 2);
    hCtx.stroke();
    hCtx.fillStyle = '#ffffff';
    hCtx.font = 'bold 124px "Outfit", system-ui, sans-serif';
    hCtx.textAlign = 'center';
    hCtx.textBaseline = 'middle';
    hCtx.fillText(String(idx + 1), 128, 134);
    return track(applyTextureDefaults(new THREE.CanvasTexture(hc), true, maxAnisotropy));
  });

  return {
    grassColor,
    grassBump,
    trackColor,
    trackBump,
    woodColor,
    contactShadow,
    signStart,
    signFinish,
    signSchool,
    footprintLeft,
    footprintRight,
    arrowDecal,
    faceBudi,
    faceSiti,
    jerseyStripe,
    skyGradient,
    matFoam,
    hopDiscs,
    dispose: () => {
      disposable.forEach((t) => t.dispose());
    },
  };
}
