import * as THREE from 'three';
import type { MovementId } from '../types';
import type { TextureBundle } from './textures';

export interface EnvironmentHandle {
  group: THREE.Group;
  clouds: THREE.Group[];
  flags: THREE.Mesh[];
  setMovementProps: (movement: MovementId) => void;
  update: (elapsed: number, dt: number) => void;
  dispose: () => void;
}

export const LANE_HALF_LENGTH = 4.2;

export function buildSchoolyardEnvironment(textures: TextureBundle): EnvironmentHandle {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const group = new THREE.Group();

  // 1. Sky dome (gradient sky, bright cheerful morning)
  const skyGeo = trackGeo(new THREE.SphereGeometry(95, 28, 18));
  const skyMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.skyGradient,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    }),
  );
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyMesh);

  // 2. Extended rolling meadow terrain (natural outdoor perimeter)
  const groundGeo = trackGeo(new THREE.CircleGeometry(90, 64));
  const groundMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.grassColor,
      bumpMap: textures.grassBump,
      bumpScale: 0.06,
      roughness: 0.94,
      metalness: 0.0,
    }),
  );
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Distant gentle rolling hills ring for rich horizon silhouette
  const hillMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x62ad4a,
      roughness: 0.95,
      metalness: 0.0,
    }),
  );
  const hillFarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x76b868,
      roughness: 0.96,
      metalness: 0.0,
    }),
  );
  const hillGeo = trackGeo(new THREE.SphereGeometry(1, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5));
  const hillConfigs: Array<[number, number, number, number, number, boolean]> = [
    [-26, -24, 14, 5.5, 11, false],
    [-8, -32, 18, 7.2, 12, true],
    [16, -29, 16, 6.2, 11, false],
    [32, -16, 15, 5.0, 13, true],
    [-34, -4, 15, 4.8, 13, true],
    [28, 18, 14, 4.2, 11, false],
    [-24, 24, 16, 4.4, 12, false],
    [0, 34, 19, 4.5, 12, true],
  ];
  hillConfigs.forEach(([x, z, sx, sy, sz, far]) => {
    const h = new THREE.Mesh(hillGeo, far ? hillFarMat : hillMat);
    h.position.set(x, -0.35, z);
    h.scale.set(sx, sy, sz);
    group.add(h);
  });

  // 3. Main athletic movement track strip (slightly raised +0.02m, no Z-fighting!)
  const trackMatPbr = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.trackColor,
      bumpMap: textures.trackBump,
      bumpScale: 0.03,
      roughness: 0.86,
      metalness: 0.0,
    }),
  );
  const trackLength = LANE_HALF_LENGTH * 2 + 4.4;
  const trackWidth = 3.2;
  const trackMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(trackLength, 0.04, trackWidth)),
    trackMatPbr,
  );
  trackMesh.position.set(0, 0.0, 0);
  trackMesh.receiveShadow = true;
  // Top face sits at y = +0.02. Let's sink track base to -0.02 so top face is cleanly at y = 0.0!
  trackMesh.position.y = -0.015;
  group.add(trackMesh);

  // Clean concrete curb borders along track front/back
  const curbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6e4dd,
      roughness: 0.88,
      metalness: 0.0,
    }),
  );
  const curbGeo = trackGeo(new THREE.BoxGeometry(trackLength + 0.16, 0.09, 0.16));
  [-1, 1].forEach((side) => {
    const curb = new THREE.Mesh(curbGeo, curbMat);
    curb.position.set(0, 0.025, side * (trackWidth / 2 + 0.08));
    curb.castShadow = true;
    curb.receiveShadow = true;
    group.add(curb);
  });

  // Rounded end-caps for track
  const capGeo = trackGeo(new THREE.CylinderGeometry(trackWidth / 2 + 0.14, trackWidth / 2 + 0.14, 0.04, 24));
  [-1, 1].forEach((side) => {
    const cap = new THREE.Mesh(capGeo, curbMat);
    cap.position.set(side * (trackLength / 2), -0.015, 0);
    cap.receiveShadow = true;
    group.add(cap);
  });

  // 4. Shared wooden & metallic materials
  const woodMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.woodColor,
      roughness: 0.8,
      metalness: 0.0,
    }),
  );
  const metalPostMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.28,
      metalness: 0.78,
    }),
  );
  const paintRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc3f3f, roughness: 0.55, metalness: 0.05 }),
  );
  const paintWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, metalness: 0.02 }),
  );

  // Start & Finish Gates (composite multi-part wooden/metal arches)
  const buildGate = (x: number, signTex: THREE.CanvasTexture, accentMat: THREE.Material) => {
    const gate = new THREE.Group();
    gate.position.set(x, 0, 0);

    const postGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.095, 2.75, 14));
    const baseGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.14, 14));
    const finialGeo = trackGeo(new THREE.SphereGeometry(0.11, 12, 10));

    [-1.75, 1.75].forEach((z) => {
      const base = new THREE.Mesh(baseGeo, curbMat);
      base.position.set(0, 0.07, z);
      base.castShadow = true;
      base.receiveShadow = true;
      gate.add(base);

      const post = new THREE.Mesh(postGeo, woodMat);
      post.position.set(0, 1.375, z);
      post.castShadow = true;
      post.receiveShadow = true;
      gate.add(post);

      const ring = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.105, 0.105, 0.12, 14)),
        metalPostMat,
      );
      ring.position.set(0, 2.55, z);
      gate.add(ring);

      const finial = new THREE.Mesh(finialGeo, accentMat);
      finial.position.set(0, 2.8, z);
      finial.castShadow = true;
      gate.add(finial);
    });

    // Crossbar
    const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.14, 3.85)), woodMat);
    bar.position.set(0, 2.52, 0);
    bar.castShadow = true;
    gate.add(bar);

    // Signboard hanging cleanly on both faces so visible from any orbit angle!
    const signFrame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.1, 0.56, 1.72)),
      paintWhiteMat,
    );
    signFrame.position.set(0, 2.52, 0);
    signFrame.castShadow = true;
    gate.add(signFrame);

    const signPlaneGeo = trackGeo(new THREE.PlaneGeometry(1.66, 0.5));
    const signMat = trackMat(
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5, metalness: 0.0 }),
    );
    const faceL = new THREE.Mesh(signPlaneGeo, signMat);
    faceL.position.set(-0.056, 2.52, 0);
    faceL.rotation.y = -Math.PI / 2;
    gate.add(faceL);

    const faceR = new THREE.Mesh(signPlaneGeo, signMat);
    faceR.position.set(0.056, 2.52, 0);
    faceR.rotation.y = Math.PI / 2;
    gate.add(faceR);

    group.add(gate);
  };

  const paintBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.52, metalness: 0.05 }),
  );
  buildGate(-LANE_HALF_LENGTH - 0.9, textures.signStart, paintRedMat);
  buildGate(LANE_HALF_LENGTH + 0.9, textures.signFinish, paintBlueMat);

  // 5. Schoolyard signboard & fluttering bunting garland along background
  const flags: THREE.Mesh[] = [];
  const buntingColors = [0xef4444, 0xf59e0b, 0x10b981, 0x0284c7, 0xf43f5e, 0xfacc15];
  const flagShape = new THREE.Shape();
  flagShape.moveTo(-0.16, 0);
  flagShape.lineTo(0.16, 0);
  flagShape.lineTo(0, -0.34);
  flagShape.closePath();
  const flagGeo = trackGeo(new THREE.ShapeGeometry(flagShape));
  const flagMats = buntingColors.map((c) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: c,
        roughness: 0.72,
        metalness: 0.0,
        side: THREE.DoubleSide,
      }),
    ),
  );

  // Bunting poles behind the track
  const poleXPositions = [-6.5, 0, 6.5];
  poleXPositions.forEach((px) => {
    const pole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.055, 0.07, 3.6, 12)),
      metalPostMat,
    );
    pole.position.set(px, 1.8, -4.6);
    pole.castShadow = true;
    group.add(pole);

    const pBase = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.17, 0.12, 12)),
      curbMat,
    );
    pBase.position.set(px, 0.06, -4.6);
    group.add(pBase);
  });

  // Two draped pennant cords between poles
  for (let seg = 0; seg < 2; seg++) {
    const xStart = poleXPositions[seg];
    const xEnd = poleXPositions[seg + 1];
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const x = THREE.MathUtils.lerp(xStart, xEnd, t);
      const sag = Math.sin(t * Math.PI) * 0.45;
      pts.push(new THREE.Vector3(x, 3.45 - sag, -4.6));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const rope = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(curve, 20, 0.015, 6, false)),
      paintWhiteMat,
    );
    group.add(rope);

    for (let i = 1; i <= 10; i++) {
      const t = i / 11;
      const p = curve.getPoint(t);
      const flag = new THREE.Mesh(flagGeo, flagMats[(i + seg * 3) % flagMats.length]);
      flag.position.copy(p);
      flag.userData.phase = i * 0.7 + seg * 2.1;
      flags.push(flag);
      group.add(flag);
    }
  }

  // School banner sign standing in center background
  const schoolBoardGroup = new THREE.Group();
  schoolBoardGroup.position.set(0, 0, -5.8);
  [-1.35, 1.35].forEach((px) => {
    const p = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 1.85, 0.12)), woodMat);
    p.position.set(px, 0.925, 0);
    p.castShadow = true;
    schoolBoardGroup.add(p);
  });
  const boardBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.85, 0.1)), woodMat);
  boardBack.position.set(0, 1.65, 0);
  boardBack.castShadow = true;
  schoolBoardGroup.add(boardBack);
  const boardFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(3.0, 0.72)),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.signSchool, roughness: 0.5 })),
  );
  boardFace.position.set(0, 1.65, 0.056);
  schoolBoardGroup.add(boardFace);
  group.add(schoolBoardGroup);

  // Cute small Indonesian SD school building silhouette in far background for storytelling
  const buildSchoolHouse = () => {
    const house = new THREE.Group();
    house.position.set(-10, 0, -14);
    house.rotation.y = 0.22;

    const wallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfbf5e6, roughness: 0.9 }));
    const roofMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb8472e, roughness: 0.82 }));
    const winMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.25, metalness: 0.35 }));
    const trimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 }));

    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.6, 0.35, 5.2)), curbMat);
    plinth.position.y = 0.175;
    house.add(plinth);

    const walls = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.2, 3.2, 4.6)), wallMat);
    walls.position.y = 1.95;
    walls.receiveShadow = true;
    house.add(walls);

    // Warm pitched roof
    const roofGeo = trackGeo(new THREE.ConeGeometry(6.8, 2.3, 4));
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = 4.65;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.16, 1.0, 0.65);
    house.add(roof);

    // Classroom windows & door
    [-3.1, -1.2, 1.2, 3.1].forEach((wx) => {
      const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 1.25, 0.14)), trimMat);
      frame.position.set(wx, 2.1, 2.31);
      house.add(frame);
      const glass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.96, 1.04, 0.18)), winMat);
      glass.position.set(wx, 2.1, 2.32);
      house.add(glass);
    });
    const door = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 2.1, 0.14)), woodMat);
    door.position.set(0, 1.4, 2.32);
    house.add(door);

    group.add(house);
  };
  buildSchoolHouse();

  // Red & White Flagpole (*Tiang Bendera*) on the right background!
  const buildFlagpole = () => {
    const fp = new THREE.Group();
    fp.position.set(8.6, 0, -10.5);
    const step1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.25, 1.4)), curbMat);
    step1.position.y = 0.125;
    fp.add(step1);
    const step2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.25, 0.9)), paintWhiteMat);
    step2.position.y = 0.375;
    fp.add(step2);
    const pole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.055, 0.085, 6.6, 14)),
      metalPostMat,
    );
    pole.position.y = 3.7;
    fp.add(pole);
    const ball = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.11, 12, 10)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xf5b31a, roughness: 0.25, metalness: 0.85 })),
    );
    ball.position.y = 7.04;
    fp.add(ball);

    // Merah Putih flag!
    const redPart = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(1.4, 0.48)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.72, side: THREE.DoubleSide })),
    );
    redPart.position.set(0.75, 6.62, 0);
    redPart.userData.phase = 0.2;
    flags.push(redPart);
    fp.add(redPart);

    const whitePart = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(1.4, 0.48)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, side: THREE.DoubleSide })),
    );
    whitePart.position.set(0.75, 6.14, 0);
    whitePart.userData.phase = 0.2;
    flags.push(whitePart);
    fp.add(whitePart);

    group.add(fp);
  };
  buildFlagpole();

  // 6. Low wooden schoolyard fence along the rear perimeter
  const fenceGroup = new THREE.Group();
  const postFenceGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.95, 0.14));
  const railFenceGeo = trackGeo(new THREE.BoxGeometry(2.1, 0.1, 0.08));
  for (let i = -8; i <= 8; i++) {
    const x = i * 2.0;
    const z = -7.6 - Math.cos(i * 0.18) * 1.4;
    const post = new THREE.Mesh(postFenceGeo, paintWhiteMat);
    post.position.set(x, 0.475, z);
    post.castShadow = true;
    fenceGroup.add(post);

    if (i < 8) {
      const nextX = (i + 1) * 2.0;
      const nextZ = -7.6 - Math.cos((i + 1) * 0.18) * 1.4;
      const midX = (x + nextX) / 2;
      const midZ = (z + nextZ) / 2;
      const yaw = Math.atan2(nextZ - z, nextX - x);
      [0.34, 0.72].forEach((ry) => {
        const rail = new THREE.Mesh(railFenceGeo, paintWhiteMat);
        rail.position.set(midX, ry, midZ);
        rail.rotation.y = -yaw;
        fenceGroup.add(rail);
      });
    }
  }
  group.add(fenceGroup);

  // 7. Composite multi-part stylized tropical shade trees (trunk + branch fork + clustered canopy)
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c5030, roughness: 0.92 }));
  const leafDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b8c3b, roughness: 0.85 }));
  const leafMidMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4ea343, roughness: 0.82 }));
  const leafLightMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x78c452, roughness: 0.8 }));

  const buildTree = (x: number, z: number, scale: number, seed: number) => {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    tree.scale.setScalar(scale);

    const trunk = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.18, 0.28, 2.2, 10)),
      trunkMat,
    );
    trunk.position.y = 1.1;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    tree.add(trunk);

    const branch1 = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.08, 0.13, 1.0, 8)),
      trunkMat,
    );
    branch1.position.set(0.32, 2.05, 0.12);
    branch1.rotation.z = -0.6;
    tree.add(branch1);

    const puffGeo = trackGeo(new THREE.DodecahedronGeometry(1.0, 1));
    const puffs: Array<[number, number, number, number, THREE.Material]> = [
      [0, 3.0, 0, 1.25, leafMidMat],
      [-0.78, 2.55, 0.35, 0.86, leafDarkMat],
      [0.75, 2.6, -0.2, 0.9, leafDarkMat],
      [0.2, 3.65, 0.2, 0.82, leafLightMat],
      [-0.3, 2.95, -0.65, 0.78, leafLightMat],
    ];
    puffs.forEach(([px, py, pz, r, mat], idx) => {
      const puff = new THREE.Mesh(puffGeo, mat);
      puff.position.set(px + Math.sin(seed + idx) * 0.08, py, pz);
      puff.scale.setScalar(r);
      puff.rotation.set(seed * 0.4, idx * 0.9, 0);
      puff.castShadow = true;
      tree.add(puff);
    });

    group.add(tree);
  };

  [
    [-11.5, -5.8, 1.18, 1],
    [-8.6, -9.2, 0.95, 2],
    [10.2, -5.6, 1.25, 3],
    [13.4, -2.5, 1.02, 4],
    [5.8, -11.8, 1.15, 5],
    [-16.0, -9.5, 1.35, 6],
    [15.8, -11.0, 1.3, 7],
    [-14.5, 2.5, 0.95, 8],
  ].forEach(([x, z, s, seed]) => buildTree(x, z, s, seed));

  // Wooden park bench on the grass sidelines
  const buildBench = (x: number, z: number, rotY: number) => {
    const bench = new THREE.Group();
    bench.position.set(x, 0, z);
    bench.rotation.y = rotY;
    const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.09, 0.46)), woodMat);
    seat.position.y = 0.46;
    seat.castShadow = true;
    seat.receiveShadow = true;
    bench.add(seat);
    const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.34, 0.08)), woodMat);
    back.position.set(0, 0.78, -0.22);
    back.rotation.x = -0.12;
    back.castShadow = true;
    bench.add(back);
    [-0.75, 0.75].forEach((lx) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.46, 0.42)), metalPostMat);
      leg.position.set(lx, 0.23, 0);
      leg.castShadow = true;
      bench.add(leg);
    });
    group.add(bench);
  };
  buildBench(-4.6, -4.1, 0.06);
  buildBench(4.6, -4.1, -0.06);

  // 8. InstancedMesh grass tufts & colorful little daisies across the meadow
  const tuftGeo = trackGeo(new THREE.ConeGeometry(0.08, 0.28, 4));
  tuftGeo.translate(0, 0.14, 0);
  const tuftMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 }));
  const tuftCount = 120;
  const tuftMesh = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();
  for (let i = 0; i < tuftCount; i++) {
    const angle = (i * 2.39996) % (Math.PI * 2);
    const rad = 4.2 + ((i * 7.3) % 18);
    const x = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad * 0.78;
    // Skip the running track center box
    if (Math.abs(x) < trackLength / 2 + 1.4 && Math.abs(z) < trackWidth / 2 + 0.9) {
      dummy.position.set(x, -5, z);
      dummy.scale.setScalar(0.01);
    } else {
      dummy.position.set(x, 0, z);
      dummy.rotation.set(0, angle, (i % 5 - 2) * 0.08);
      dummy.scale.set(0.85 + (i % 4) * 0.12, 0.85 + (i % 5) * 0.14, 0.85);
    }
    dummy.updateMatrix();
    tuftMesh.setMatrixAt(i, dummy.matrix);
    colorTmp.setHSL(0.28 + (i % 7) * 0.012, 0.55, 0.42 + (i % 4) * 0.04);
    tuftMesh.setColorAt(i, colorTmp);
  }
  tuftMesh.instanceMatrix.needsUpdate = true;
  if (tuftMesh.instanceColor) tuftMesh.instanceColor.needsUpdate = true;
  tuftMesh.computeBoundingSphere();
  group.add(tuftMesh);

  // Small cheerful wildflowers (InstancedMesh)
  const flowerGeo = trackGeo(new THREE.DodecahedronGeometry(0.09, 0));
  const flowerMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 }));
  const flowerCount = 55;
  const flowerMesh = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
  const fPalette = [0xfef08a, 0xffffff, 0xfda4af, 0x93c5fd, 0xfdba74];
  for (let i = 0; i < flowerCount; i++) {
    const angle = (i * 1.97) % (Math.PI * 2);
    const rad = 5.0 + ((i * 5.7) % 14);
    const x = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad * 0.72;
    if (Math.abs(x) < trackLength / 2 + 1.4 && Math.abs(z) < trackWidth / 2 + 0.9) {
      dummy.position.set(x, -5, z);
      dummy.scale.setScalar(0.01);
    } else {
      dummy.position.set(x, 0.12, z);
      dummy.rotation.set(0, angle, 0);
      dummy.scale.set(1.0, 0.65, 1.0);
    }
    dummy.updateMatrix();
    flowerMesh.setMatrixAt(i, dummy.matrix);
    colorTmp.setHex(fPalette[i % fPalette.length]);
    flowerMesh.setColorAt(i, colorTmp);
  }
  flowerMesh.instanceMatrix.needsUpdate = true;
  if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true;
  flowerMesh.computeBoundingSphere();
  group.add(flowerMesh);

  // 9. Stylized drifting puffy clouds
  const clouds: THREE.Group[] = [];
  const cloudMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.95,
      metalness: 0.0,
      fog: false,
    }),
  );
  const cloudPuffGeo = trackGeo(new THREE.SphereGeometry(1, 14, 12));
  const cloudPositions: Array<[number, number, number, number]> = [
    [-18, 12.5, -22, 1.25],
    [-4, 14.2, -26, 1.5],
    [14, 11.8, -20, 1.15],
    [25, 15.0, -28, 1.4],
    [-28, 13.5, -16, 1.1],
  ];
  cloudPositions.forEach(([cx, cy, cz, cs], idx) => {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    cg.scale.setScalar(cs);
    [
      [0, 0, 0, 1.5, 0.95, 1.0],
      [-1.15, -0.25, 0.1, 1.05, 0.78, 0.85],
      [1.2, -0.22, -0.1, 1.15, 0.82, 0.9],
      [0.35, 0.55, 0, 0.95, 0.72, 0.82],
    ].forEach(([px, py, pz, sx, sy, sz]) => {
      const m = new THREE.Mesh(cloudPuffGeo, cloudMat);
      m.position.set(px, py, pz);
      m.scale.set(sx, sy, sz);
      cg.add(m);
    });
    cg.userData.baseSpeed = 0.35 + (idx % 3) * 0.12;
    clouds.push(cg);
    group.add(cg);
  });

  // 10. Per-movement interactive lane props (swapped cleanly inside the track!)
  const propsByMovement: Record<MovementId, THREE.Group> = {
    berjalan: new THREE.Group(),
    berlari: new THREE.Group(),
    melompat: new THREE.Group(),
    meloncat: new THREE.Group(),
    berjinjit: new THREE.Group(),
    merangkak: new THREE.Group(),
  };

  // (a) Berjalan: neat left/right white-blue footprints guiding steps along the lane
  const fpGeo = trackGeo(new THREE.PlaneGeometry(0.42, 0.72));
  const fpLeftMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.footprintLeft,
      transparent: true,
      roughness: 0.9,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  const fpRightMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.footprintRight,
      transparent: true,
      roughness: 0.9,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  for (let i = 0; i < 10; i++) {
    const x = -3.6 + i * 0.8;
    const isLeft = i % 2 === 0;
    const fp = new THREE.Mesh(fpGeo, isLeft ? fpLeftMat : fpRightMat);
    fp.rotation.x = -Math.PI / 2;
    fp.rotation.z = -Math.PI / 2; // point along +X
    fp.position.set(x, 0.012, isLeft ? 0.18 : -0.18);
    propsByMovement.berjalan.add(fp);
  }

  // (b) Berlari: speed arrows + bright orange sports cones flanking the lane
  const arrowGeo = trackGeo(new THREE.PlaneGeometry(0.95, 0.5));
  const arrowMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.arrowDecal,
      transparent: true,
      roughness: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  for (let i = 0; i < 5; i++) {
    const a = new THREE.Mesh(arrowGeo, arrowMat);
    a.rotation.x = -Math.PI / 2;
    a.position.set(-3.2 + i * 1.6, 0.014, 0);
    propsByMovement.berlari.add(a);
  }
  const coneOrangeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.48 }));
  const coneBaseGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.04, 0.32));
  const coneBodyGeo = trackGeo(new THREE.ConeGeometry(0.125, 0.34, 14));
  const coneStripeGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.095, 0.07, 14));
  for (let i = 0; i < 5; i++) {
    const cx = -3.2 + i * 1.6;
    [-1.05, 1.05].forEach((cz) => {
      const cg = new THREE.Group();
      cg.position.set(cx, 0.005, cz);
      const cb = new THREE.Mesh(coneBaseGeo, coneOrangeMat);
      cb.position.y = 0.02;
      cb.castShadow = true;
      cg.add(cb);
      const body = new THREE.Mesh(coneBodyGeo, coneOrangeMat);
      body.position.y = 0.2;
      body.castShadow = true;
      cg.add(body);
      const stripe = new THREE.Mesh(coneStripeGeo, paintWhiteMat);
      stripe.position.y = 0.22;
      cg.add(stripe);
      propsByMovement.berlari.add(cg);
    });
  }

  // (c) Melompat: 3 colorful low safe foam hurdles aligned cleanly with jump peaks!
  const hurdleXs = [-2.2, 0.0, 2.2];
  const hurdleColors = [0xf59e0b, 0x0284c7, 0x10b981];
  hurdleXs.forEach((hx, idx) => {
    const hg = new THREE.Group();
    hg.position.set(hx, 0.005, 0);
    const barMat = trackMat(
      new THREE.MeshStandardMaterial({ color: hurdleColors[idx], roughness: 0.55 }),
    );
    const standMat = paintWhiteMat;
    [-0.68, 0.68].forEach((hz) => {
      const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.045, 0.07)), standMat);
      foot.position.set(0, 0.022, hz);
      foot.castShadow = true;
      hg.add(foot);
      const upright = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.036, 0.32, 10)), standMat);
      upright.position.set(0, 0.16, hz);
      upright.castShadow = true;
      hg.add(upright);
    });
    const crossbar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.038, 0.038, 1.44, 14)),
      barMat,
    );
    crossbar.rotation.x = Math.PI / 2;
    crossbar.position.set(0, 0.28, 0);
    crossbar.castShadow = true;
    hg.add(crossbar);
    propsByMovement.melompat.add(hg);
  });

  // (d) Meloncat: 6 colorful numbered engklek hopscotch stepping discs!
  const discGeo = trackGeo(new THREE.CylinderGeometry(0.44, 0.46, 0.045, 24));
  textures.hopDiscs.forEach((discTex, idx) => {
    const dm = trackMat(
      new THREE.MeshStandardMaterial({
        map: discTex,
        roughness: 0.65,
        metalness: 0.0,
      }),
    );
    const sideMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 }),
    );
    const disc = new THREE.Mesh(discGeo, [sideMat, dm, sideMat]);
    disc.position.set(-3.0 + idx * 1.2, 0.022, idx % 2 === 0 ? 0.12 : -0.12);
    disc.rotation.y = Math.PI / 2;
    disc.receiveShadow = true;
    disc.castShadow = true;
    propsByMovement.meloncat.add(disc);
  });

  // (e) Berjinjit: sleek green-yellow balance ribbon strip with tiny guide dots
  const ribbonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      roughness: 0.78,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  const ribbonEdgeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      roughness: 0.78,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  const mainRibbon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.2, 0.03, 0.36)), ribbonMat);
  mainRibbon.position.set(0, 0.015, 0);
  mainRibbon.receiveShadow = true;
  propsByMovement.berjinjit.add(mainRibbon);
  [-0.21, 0.21].forEach((rz) => {
    const edge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.2, 0.026, 0.06)), ribbonEdgeMat);
    edge.position.set(0, 0.013, rz);
    propsByMovement.berjinjit.add(edge);
  });
  for (let i = 0; i < 6; i++) {
    const flowerMarker = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.035, 14)),
      paintWhiteMat,
    );
    flowerMarker.position.set(-3.5 + i * 1.4, 0.017, 0);
    propsByMovement.berjinjit.add(flowerMarker);
  }

  // (f) Merangkak: soft blue foam exercise mat + 3 rainbow crawl arches!
  const matMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.4, 0.04, 1.85)),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.matFoam, roughness: 0.88 })),
  );
  matMesh.position.set(0, 0.02, 0);
  matMesh.receiveShadow = true;
  propsByMovement.merangkak.add(matMesh);

  const archColors = [0xef4444, 0xf59e0b, 0x8b5cf6];
  [-2.1, 0.0, 2.1].forEach((ax, idx) => {
    const archMat = trackMat(
      new THREE.MeshStandardMaterial({ color: archColors[idx], roughness: 0.52, metalness: 0.05 }),
    );
    const archGeo = trackGeo(new THREE.TorusGeometry(0.95, 0.085, 14, 28, Math.PI));
    const arch = new THREE.Mesh(archGeo, archMat);
    arch.position.set(ax, 0.04, 0);
    arch.rotation.y = Math.PI / 2;
    arch.castShadow = true;
    propsByMovement.merangkak.add(arch);

    [-0.95, 0.95].forEach((az) => {
      const anchor = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.12, 0.14, 0.08, 12)),
        paintWhiteMat,
      );
      anchor.position.set(ax, 0.04, az);
      propsByMovement.merangkak.add(anchor);
    });
  });

  Object.values(propsByMovement).forEach((pg) => {
    pg.visible = false;
    group.add(pg);
  });

  const setMovementProps = (movement: MovementId) => {
    (Object.keys(propsByMovement) as MovementId[]).forEach((key) => {
      propsByMovement[key].visible = key === movement;
    });
  };
  setMovementProps('berjalan');

  const update = (elapsed: number, dt: number) => {
    // Gentle cloud drift
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      c.position.x += (c.userData.baseSpeed as number) * dt;
      if (c.position.x > 34) c.position.x = -34;
    }
    // Gentle breeze ripple on flags
    for (let i = 0; i < flags.length; i++) {
      const f = flags[i];
      const ph = (f.userData.phase as number) || 0;
      f.rotation.y = Math.sin(elapsed * 3.2 + ph) * 0.16;
      f.rotation.x = Math.cos(elapsed * 2.1 + ph) * 0.06;
    }
  };

  return {
    group,
    clouds,
    flags,
    setMovementProps,
    update,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
