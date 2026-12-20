import * as THREE from 'three';
import type { CharacterId } from '../types';
import type { TextureBundle } from './textures';

export interface CharacterRig {
  root: THREE.Group;
  hips: THREE.Group;
  spine: THREE.Group;
  neck: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  leftAnkle: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  rightAnkle: THREE.Group;
  leftPony?: THREE.Group;
  rightPony?: THREE.Group;
  baseHipY: number;
  setAppearance: (id: CharacterId) => void;
  dispose: () => void;
}

export function buildStudentCharacter(textures: TextureBundle): CharacterRig {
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

  // Materials with deliberate roughness/metalness contrast
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xeab58c,
      roughness: 0.56,
      metalness: 0.0,
    }),
  );
  const faceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.faceBudi,
      roughness: 0.54,
      metalness: 0.0,
    }),
  );
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x261a14,
      roughness: 0.72,
      metalness: 0.04,
    }),
  );
  const jerseyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.0,
    }),
  );
  const jerseyAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdc3f3f,
      roughness: 0.85,
      metalness: 0.0,
    }),
  );
  const shortsMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc22f2f,
      roughness: 0.86,
      metalness: 0.0,
    }),
  );
  const trimWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfafaf8,
      roughness: 0.84,
      metalness: 0.0,
    }),
  );
  const goldTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf5b31a,
      roughness: 0.35,
      metalness: 0.65,
    }),
  );
  const shoeUpperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      roughness: 0.62,
      metalness: 0.05,
    }),
  );
  const shoeSoleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf5f5f0,
      roughness: 0.9,
      metalness: 0.0,
    }),
  );
  const sockMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.0,
    }),
  );
  const capMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdc3f3f,
      roughness: 0.8,
      metalness: 0.0,
    }),
  );

  const enableShadow = (mesh: THREE.Mesh) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  // Hierarchy root (grounded at y = 0, facing +Z)
  const root = new THREE.Group();
  const baseHipY = 0.495;

  const hips = new THREE.Group();
  hips.position.y = baseHipY;
  root.add(hips);

  // Pelvis / shorts main body
  const pelvisMesh = enableShadow(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.145, 0.2)), shortsMat),
  );
  pelvisMesh.position.y = 0.01;
  hips.add(pelvisMesh);

  // Rounded hips softener
  const pelvisCap = enableShadow(
    new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.105, 0.105, 0.285, 16)),
      shortsMat,
    ),
  );
  pelvisCap.rotation.z = Math.PI / 2;
  pelvisCap.position.y = -0.02;
  hips.add(pelvisCap);

  // Elastic waist stripe
  const waistBand = enableShadow(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.292, 0.032, 0.21)), trimWhiteMat),
  );
  waistBand.position.y = 0.068;
  hips.add(waistBand);

  // Spine / Torso pivot
  const spine = new THREE.Group();
  spine.position.y = 0.07;
  hips.add(spine);

  // Torso (slightly tapered athletic lathe-like cylinder)
  const torsoPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.135, 0.0),
    new THREE.Vector2(0.15, 0.11),
    new THREE.Vector2(0.158, 0.24),
    new THREE.Vector2(0.142, 0.32),
    new THREE.Vector2(0.075, 0.35),
    new THREE.Vector2(0.0, 0.35),
  ];
  const torsoGeo = trackGeo(new THREE.LatheGeometry(torsoPts, 20));
  const torsoMesh = enableShadow(new THREE.Mesh(torsoGeo, jerseyMat));
  torsoMesh.scale.set(1.06, 1.0, 0.78);
  spine.add(torsoMesh);

  // Chest stripe band (SD sporty kit detail)
  const chestBand = enableShadow(
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.161, 0.156, 0.078, 20)), jerseyAccentMat),
  );
  chestBand.scale.set(1.06, 1.0, 0.785);
  chestBand.position.y = 0.215;
  spine.add(chestBand);

  // Thin gold piping below chest band
  const chestGold = enableShadow(
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.158, 0.155, 0.014, 20)), goldTrimMat),
  );
  chestGold.scale.set(1.062, 1.0, 0.788);
  chestGold.position.y = 0.172;
  spine.add(chestGold);

  // Small emblem badge on front left chest
  const badge = enableShadow(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.048, 0.052, 0.018)), goldTrimMat),
  );
  badge.position.set(0.068, 0.22, 0.125);
  spine.add(badge);

  // Sporty collar ring
  const collar = enableShadow(
    new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.072, 0.022, 10, 20)), jerseyAccentMat),
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.335;
  spine.add(collar);

  // Back school bib number "1" plate accent for depth from rear angles
  const backStrip = enableShadow(
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.11, 0.015)), jerseyAccentMat),
  );
  backStrip.position.set(0, 0.13, -0.118);
  spine.add(backStrip);

  // Neck & Head
  const neck = new THREE.Group();
  neck.position.y = 0.34;
  spine.add(neck);

  const neckCyl = enableShadow(
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.058, 0.08, 12)), skinMat),
  );
  neckCyl.position.y = 0.025;
  neck.add(neckCyl);

  const headRadius = 0.185;
  const headSphere = enableShadow(
    new THREE.Mesh(trackGeo(new THREE.SphereGeometry(headRadius, 28, 24)), skinMat),
  );
  headSphere.scale.set(1.03, 0.98, 0.98);
  headSphere.position.y = 0.205;
  neck.add(headSphere);

  // Face plate curved gently onto the front (+Z)
  const faceGeo = trackGeo(
    new THREE.SphereGeometry(headRadius + 0.004, 24, 20, -Math.PI * 0.32, Math.PI * 0.64, Math.PI * 0.22, Math.PI * 0.56),
  );
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  // Rotate so the texture centers cleanly at +Z
  faceMesh.rotation.y = Math.PI / 2;
  faceMesh.scale.set(0.98, 0.98, 1.03);
  faceMesh.position.y = 0.205;
  neck.add(faceMesh);

  // Cute sculpted nose
  const nose = enableShadow(
    new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.022, 12, 10)), skinMat),
  );
  nose.scale.set(1.0, 0.85, 1.15);
  nose.position.set(0, 0.19, 0.185);
  neck.add(nose);

  // Ears
  const earGeo = trackGeo(new THREE.SphereGeometry(0.036, 12, 10));
  const leftEar = enableShadow(new THREE.Mesh(earGeo, skinMat));
  leftEar.scale.set(0.65, 1.05, 0.9);
  leftEar.position.set(0.185, 0.195, -0.01);
  neck.add(leftEar);

  const rightEar = enableShadow(new THREE.Mesh(earGeo, skinMat));
  rightEar.scale.set(0.65, 1.05, 0.9);
  rightEar.position.set(-0.185, 0.195, -0.01);
  neck.add(rightEar);

  // Hair cap (base shared)
  const hairCapGeo = trackGeo(
    new THREE.SphereGeometry(headRadius + 0.014, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
  );
  const hairCap = enableShadow(new THREE.Mesh(hairCapGeo, hairMat));
  hairCap.scale.set(1.04, 1.0, 1.01);
  hairCap.rotation.x = -0.22;
  hairCap.position.set(0, 0.214, -0.01);
  neck.add(hairCap);

  // Boy-specific features: neat bangs + sporty SD red-white cap visor
  const boyGroup = new THREE.Group();
  const bangGeo = trackGeo(new THREE.SphereGeometry(0.055, 12, 10));
  [-0.08, -0.01, 0.07].forEach((bx, i) => {
    const bang = enableShadow(new THREE.Mesh(bangGeo, hairMat));
    bang.scale.set(1.2, 0.55, 0.65);
    bang.position.set(bx, 0.34, 0.145 - Math.abs(i - 1) * 0.015);
    boyGroup.add(bang);
  });

  // Sporty cap crown & white front panel (Topi Olahraga SD)
  const capCrown = enableShadow(
    new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(headRadius + 0.022, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.43)),
      capMat,
    ),
  );
  capCrown.scale.set(1.03, 0.96, 1.04);
  capCrown.rotation.x = -0.1;
  capCrown.position.set(0, 0.23, -0.005);
  boyGroup.add(capCrown);

  // Cap bill / visor curved front
  const visorShape = new THREE.Shape();
  visorShape.moveTo(-0.13, 0);
  visorShape.quadraticCurveTo(0, 0.13, 0.13, 0);
  visorShape.lineTo(0.11, -0.02);
  visorShape.quadraticCurveTo(0, 0.02, -0.11, -0.02);
  visorShape.closePath();
  const visorGeo = trackGeo(
    new THREE.ExtrudeGeometry(visorShape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 2,
    }),
  );
  const visor = enableShadow(new THREE.Mesh(visorGeo, trimWhiteMat));
  visor.rotation.x = Math.PI / 2 + 0.12;
  visor.position.set(0, 0.305, 0.15);
  boyGroup.add(visor);

  const capButton = enableShadow(
    new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.022, 10, 8)), trimWhiteMat),
  );
  capButton.position.set(0, 0.408, -0.02);
  boyGroup.add(capButton);
  neck.add(boyGroup);

  // Girl-specific features: cheerful headband + twin bouncing ponytails with red ribbons
  const girlGroup = new THREE.Group();
  const headband = enableShadow(
    new THREE.Mesh(trackGeo(new THREE.TorusGeometry(headRadius + 0.012, 0.022, 10, 24, Math.PI * 1.15)), jerseyAccentMat),
  );
  headband.rotation.z = -Math.PI * 0.075;
  headband.rotation.y = Math.PI / 2;
  headband.position.set(0, 0.22, 0.02);
  // Rotate so headband wraps ear-to-ear across top
  headband.rotation.set(0.15, 0, -Math.PI * 0.075);
  girlGroup.add(headband);

  // Side hair bangs for Siti
  const sideBangGeo = trackGeo(new THREE.CapsuleGeometry(0.032, 0.08, 6, 10));
  const bangL = enableShadow(new THREE.Mesh(sideBangGeo, hairMat));
  bangL.position.set(0.15, 0.24, 0.1);
  bangL.rotation.z = 0.25;
  girlGroup.add(bangL);
  const bangR = enableShadow(new THREE.Mesh(sideBangGeo, hairMat));
  bangR.position.set(-0.15, 0.24, 0.1);
  bangR.rotation.z = -0.25;
  girlGroup.add(bangR);

  const buildPonytail = (side: 1 | -1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.175, 0.28, -0.07);
    const ribbon = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.04, 0.016, 8, 16)), jerseyAccentMat),
    );
    ribbon.rotation.y = Math.PI / 2;
    pivot.add(ribbon);
    const tail = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.048, 0.13, 8, 12)), hairMat),
    );
    tail.position.set(side * 0.045, -0.075, -0.04);
    tail.rotation.z = side * 0.35;
    tail.rotation.x = 0.25;
    pivot.add(tail);
    const tailTip = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.038, 10, 10)), hairMat),
    );
    tailTip.position.set(side * 0.08, -0.155, -0.06);
    pivot.add(tailTip);
    return pivot;
  };
  const leftPony = buildPonytail(1);
  const rightPony = buildPonytail(-1);
  girlGroup.add(leftPony, rightPony);
  girlGroup.visible = false;
  neck.add(girlGroup);

  // Arms builder
  const buildArm = (side: 1 | -1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.195, 0.275, 0);

    // Rounded short sleeve cap
    const sleeve = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.066, 14, 12)), jerseyAccentMat),
    );
    sleeve.scale.set(1.0, 1.12, 1.0);
    shoulder.add(sleeve);

    const sleeveTube = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.056, 0.062, 0.085, 14)), jerseyAccentMat),
    );
    sleeveTube.position.y = -0.038;
    shoulder.add(sleeveTube);

    const sleeveCuff = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.058, 0.058, 0.016, 14)), trimWhiteMat),
    );
    sleeveCuff.position.y = -0.078;
    shoulder.add(sleeveCuff);

    const upperArm = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.037, 0.11, 12)), skinMat),
    );
    upperArm.position.y = -0.115;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.165;
    shoulder.add(elbow);

    const elbowJoint = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.037, 10, 10)), skinMat),
    );
    elbow.add(elbowJoint);

    const forearm = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.03, 0.135, 12)), skinMat),
    );
    forearm.position.y = -0.072;
    elbow.add(forearm);

    // Hand with thumb detail
    const hand = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042, 12, 10)), skinMat),
    );
    hand.scale.set(0.85, 1.12, 1.0);
    hand.position.y = -0.155;
    elbow.add(hand);

    const thumb = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.013, 0.025, 4, 8)), skinMat),
    );
    thumb.position.set(-side * 0.015, -0.142, 0.034);
    thumb.rotation.x = 0.55;
    elbow.add(thumb);

    spine.add(shoulder);
    return { shoulder, elbow };
  };

  const leftArm = buildArm(1);
  const rightArm = buildArm(-1);

  // Legs builder
  const buildLeg = (side: 1 | -1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.088, 0, 0);

    // Shorts leg cuff
    const shortLeg = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.076, 0.074, 0.145, 14)), shortsMat),
    );
    shortLeg.position.y = -0.068;
    hip.add(shortLeg);

    const shortStripe = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.02, 0.13, 0.024)), trimWhiteMat),
    );
    shortStripe.position.set(side * 0.07, -0.068, 0);
    hip.add(shortStripe);

    const thighSkin = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.056, 0.048, 0.1, 14)), skinMat),
    );
    thighSkin.position.y = -0.165;
    hip.add(thighSkin);

    const knee = new THREE.Group();
    knee.position.y = -0.21;
    hip.add(knee);

    const kneeCap = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.049, 12, 10)), skinMat),
    );
    knee.add(kneeCap);

    const shinSkin = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.042, 0.115, 14)), skinMat),
    );
    shinSkin.position.y = -0.06;
    knee.add(shinSkin);

    // Sporty white sock
    const sock = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.046, 0.042, 0.1, 14)), sockMat),
    );
    sock.position.y = -0.155;
    knee.add(sock);

    const sockStripe = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.047, 0.047, 0.016, 14)), jerseyAccentMat),
    );
    sockStripe.position.y = -0.118;
    knee.add(sockStripe);

    // Ankle & layered sneaker
    const ankle = new THREE.Group();
    ankle.position.y = -0.21;
    knee.add(ankle);

    // Shoe sole (bottom flush at y = -0.075)
    const sole = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.104, 0.028, 0.21)), shoeSoleMat),
    );
    sole.position.set(0, -0.061, 0.042);
    ankle.add(sole);

    // Rounded shoe sole front
    const soleToe = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.052, 0.052, 0.028, 12)), shoeSoleMat),
    );
    soleToe.position.set(0, -0.061, 0.145);
    ankle.add(soleToe);

    // Sneaker upper body
    const upper = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.094, 0.058, 0.165)), shoeUpperMat),
    );
    upper.position.set(0, -0.022, 0.024);
    ankle.add(upper);

    // Rounded white toe cap
    const toeCap = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.048, 12, 10)), trimWhiteMat),
    );
    toeCap.scale.set(1.0, 0.65, 1.1);
    toeCap.position.set(0, -0.032, 0.125);
    ankle.add(toeCap);

    // Accent stripe across laces
    const laceBand = enableShadow(
      new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.098, 0.018, 0.038)), jerseyAccentMat),
    );
    laceBand.position.set(0, 0.002, 0.06);
    ankle.add(laceBand);

    hips.add(hip);
    return { hip, knee, ankle };
  };

  const leftLeg = buildLeg(1);
  const rightLeg = buildLeg(-1);

  const setAppearance = (id: CharacterId) => {
    const isGirl = id === 'siti';
    boyGroup.visible = !isGirl;
    girlGroup.visible = isGirl;
    faceMat.map = isGirl ? textures.faceSiti : textures.faceBudi;
    faceMat.needsUpdate = true;

    if (isGirl) {
      skinMat.color.setHex(0xf2c19b);
      jerseyAccentMat.color.setHex(0x0284c7);
      shortsMat.color.setHex(0x0369a1);
      shoeUpperMat.color.setHex(0xdb2777);
    } else {
      skinMat.color.setHex(0xeab58c);
      jerseyAccentMat.color.setHex(0xdc3f3f);
      shortsMat.color.setHex(0xc22f2f);
      shoeUpperMat.color.setHex(0x1e3a5f);
    }
  };

  return {
    root,
    hips,
    spine,
    neck,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    leftAnkle: leftLeg.ankle,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    rightAnkle: rightLeg.ankle,
    leftPony,
    rightPony,
    baseHipY,
    setAppearance,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
