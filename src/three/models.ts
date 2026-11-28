import * as THREE from 'three';
import { SwordTier, TunicTier } from '../types/game';
import { GameTextures } from './textures';

export interface HeroRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  hatTip: THREE.Group;
  mouthLine: THREE.Mesh;
  leftShoulder: THREE.Group;
  rightShoulder: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  shieldGroup: THREE.Group;
  swordGroup: THREE.Group;
  swordBlade: THREE.Mesh;
  swordGuard: THREE.Mesh;
  slashArc: THREE.Mesh;
  ocarina: THREE.Group;
  navi: THREE.Group;
  naviWingL: THREE.Mesh;
  naviWingR: THREE.Mesh;
  setSwordTier: (tier: SwordTier) => void;
  setTunicTier: (tier: TunicTier) => void;
  upgradeToMasterSword: () => void;
}

export function createHeroModel(textures: GameTextures): HeroRig {
  const root = new THREE.Group();

  // Soft ground contact shadow
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.56,
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 1.65), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Switch-2 Remake Calibrated Hero of Time PBR Materials
  const tunicMat = new THREE.MeshStandardMaterial({
    map: textures.tunicCloth,
    normalMap: textures.tunicNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    color: 0x26aa3e,
    roughness: 0.72,
    metalness: 0.04,
  });
  const undershirtMat = new THREE.MeshStandardMaterial({
    color: 0xf4efe0,
    roughness: 0.85,
    metalness: 0.02,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf8cfb4,
    roughness: 0.52,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0xebb93d,
    roughness: 0.42,
    metalness: 0.14,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x5c331a,
    roughness: 0.56,
    metalness: 0.1,
  });
  const darkSoleMat = new THREE.MeshStandardMaterial({
    color: 0x24140b,
    roughness: 0.84,
    metalness: 0.06,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.2,
    metalness: 0.92,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.12,
    metalness: 0.96,
  });

  // Sculpted Hero Boots & Articulated Legs (hip at y = 0.78, sole rests cleanly at y = 0)
  const makeLeg = (xOffset: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(xOffset, 0.78, 0);

    // Cream fitted trousers thigh & sculpted knee
    const thighProfile = [
      new THREE.Vector2(0.082, -0.38),
      new THREE.Vector2(0.095, -0.22),
      new THREE.Vector2(0.114, -0.08),
      new THREE.Vector2(0.108, 0),
    ];
    const thigh = new THREE.Mesh(new THREE.LatheGeometry(thighProfile, 14), undershirtMat);
    thigh.castShadow = true;
    leg.add(thigh);

    // Sculpted Cuffed Leather Hero Boot Shaft
    const bootProfile = [
      new THREE.Vector2(0.088, -0.71),
      new THREE.Vector2(0.086, -0.55),
      new THREE.Vector2(0.104, -0.4),
      new THREE.Vector2(0.132, -0.37),
      new THREE.Vector2(0.128, -0.31),
      new THREE.Vector2(0.094, -0.31),
    ];
    const bootShaft = new THREE.Mesh(new THREE.LatheGeometry(bootProfile, 14), leatherMat);
    bootShaft.castShadow = true;
    leg.add(bootShaft);

    // Ankle strap & brass buckle detail
    const ankleStrap = new THREE.Mesh(
      new THREE.TorusGeometry(0.095, 0.014, 6, 12),
      darkSoleMat
    );
    ankleStrap.rotation.x = Math.PI / 2;
    ankleStrap.position.y = -0.58;
    leg.add(ankleStrap);

    // Rounded Boot Toe & Sole
    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.145, 6, 12), leatherMat);
    foot.rotation.x = Math.PI / 2;
    foot.scale.set(1.04, 1.0, 0.76);
    foot.position.set(0, -0.695, 0.075);
    foot.castShadow = true;
    leg.add(foot);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.036, 0.3), darkSoleMat);
    sole.position.set(0, -0.762, 0.068);
    leg.add(sole);

    return leg;
  };

  const leftLeg = makeLeg(-0.145);
  const rightLeg = makeLeg(0.145);
  bodyPivot.add(leftLeg, rightLeg);

  // Sculpted Heroic Torso & Layered Kokiri Tunic
  const torso = new THREE.Group();
  torso.position.y = 0.78;
  bodyPivot.add(torso);

  // Cream undershirt lower hem peeking beneath green skirt
  const underHem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.275, 0.315, 0.13, 16),
    undershirtMat
  );
  underHem.position.y = -0.14;
  torso.add(underHem);

  // Sculpted Tunic Silhouette (Athletic chest, tapered waist, flared pleated skirt)
  const tunicProfile = [
    new THREE.Vector2(0.325, -0.115),
    new THREE.Vector2(0.275, 0.02),
    new THREE.Vector2(0.215, 0.12),
    new THREE.Vector2(0.262, 0.35),
    new THREE.Vector2(0.278, 0.51),
    new THREE.Vector2(0.178, 0.57),
  ];
  const tunicBody = new THREE.Mesh(new THREE.LatheGeometry(tunicProfile, 18), tunicMat);
  tunicBody.castShadow = true;
  tunicBody.receiveShadow = true;
  torso.add(tunicBody);

  // Subtle Gold Embroidery Trim at Tunic Skirt Hem
  const skirtTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.322, 0.013, 6, 20),
    goldMat
  );
  skirtTrim.rotation.x = Math.PI / 2;
  skirtTrim.position.y = -0.11;
  torso.add(skirtTrim);

  // V-Neck Cream Collar & Undershirt Opening
  const collarRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.036, 8, 16),
    undershirtMat
  );
  collarRing.rotation.x = Math.PI / 2;
  collarRing.position.y = 0.565;
  torso.add(collarRing);

  const neckPatch = new THREE.Mesh(
    new THREE.ConeGeometry(0.108, 0.22, 4),
    undershirtMat
  );
  neckPatch.position.set(0, 0.455, 0.195);
  neckPatch.rotation.x = Math.PI - 0.15;
  torso.add(neckPatch);

  // Waist Belt + Gold Triforce Buckle + Side Leather Pouch
  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.228, 0.234, 0.088, 18),
    leatherMat
  );
  belt.position.y = 0.1;
  torso.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.105, 0.058), goldMat);
  buckle.position.set(0, 0.1, 0.228);
  torso.add(buckle);

  const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.145, 0.092), leatherMat);
  pouch.position.set(-0.232, 0.06, 0.08);
  pouch.rotation.z = 0.12;
  torso.add(pouch);

  // Diagonal Sword Baldric Strap + Brass Ring
  const strap = new THREE.Mesh(
    new THREE.TorusGeometry(0.268, 0.036, 6, 18),
    leatherMat
  );
  strap.scale.set(0.92, 1.38, 0.72);
  strap.position.set(0, 0.31, 0);
  strap.rotation.set(0.18, 0, -0.58);
  torso.add(strap);

  const chestBuckle = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.015, 6, 12), goldMat);
  chestBuckle.position.set(0.11, 0.365, 0.225);
  torso.add(chestBuckle);

  // Ornate Scabbard on Back with Gold Fittings
  const scabbard = new THREE.Group();
  scabbard.position.set(-0.08, 0.33, -0.255);
  scabbard.rotation.z = -0.56;
  scabbard.rotation.x = 0.16;
  const scabbardMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    roughness: 0.34,
    metalness: 0.4,
  });
  const scabbardBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.125, 0.9, 0.068),
    scabbardMat
  );
  scabbardBody.castShadow = true;
  const scabbardCollar = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.105, 0.084), goldMat);
  scabbardCollar.position.y = 0.39;
  const scabbardBand = new THREE.Mesh(new THREE.BoxGeometry(0.138, 0.065, 0.078), goldMat);
  scabbardBand.position.y = 0.05;
  const scabbardTip = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.19, 4), goldMat);
  scabbardTip.position.y = -0.52;
  scabbardTip.rotation.x = Math.PI;
  scabbard.add(scabbardBody, scabbardCollar, scabbardBand, scabbardTip);
  torso.add(scabbard);

  // Switch-2 Remake Sculpted Head, Expressive Hylian Face, Layered Hair & Kokiri Cap
  const head = new THREE.Group();
  head.position.set(0, 0.625, 0);
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.1, 0.12, 12), skinMat);
  neck.position.y = 0.02;
  head.add(neck);

  const headProfile = [
    new THREE.Vector2(0.0, 0.02),
    new THREE.Vector2(0.122, 0.06),
    new THREE.Vector2(0.205, 0.14),
    new THREE.Vector2(0.232, 0.24),
    new THREE.Vector2(0.214, 0.35),
    new THREE.Vector2(0.12, 0.43),
    new THREE.Vector2(0.0, 0.45),
  ];
  const cranium = new THREE.Mesh(new THREE.LatheGeometry(headProfile, 22), skinMat);
  cranium.scale.set(0.97, 1.0, 1.04);
  cranium.castShadow = true;
  head.add(cranium);

  // Subtle Nose, Warm Cheeks & Determined Smile Line
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.072, 6), skinMat);
  nose.position.set(0, 0.185, 0.242);
  nose.rotation.x = Math.PI / 2.2;
  const mouthLine = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.008, 0.044, 4, 8),
    new THREE.MeshBasicMaterial({ color: 0x9c614c })
  );
  mouthLine.rotation.z = Math.PI / 2;
  mouthLine.position.set(0, 0.118, 0.214);
  head.add(nose, mouthLine);

  // Expressive Nintendo-Remake Eyes (Lash Arc, Sclera, Cerulean Iris, Pupil, Dual Catchlights, Brows)
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.12 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x070b14 });
  const lashMat = new THREE.MeshBasicMaterial({ color: 0x1e1810 });
  const catchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  [-1, 1].forEach((side) => {
    const ex = side * 0.085;
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.047, 12, 10), scleraMat);
    sclera.scale.set(1.06, 1.26, 0.42);
    sclera.position.set(ex, 0.215, 0.212);

    const lash = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.015, 0.024), lashMat);
    lash.position.set(ex, 0.26, 0.222);
    lash.rotation.z = side * -0.08;

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.033, 10, 10), irisMat);
    iris.scale.set(1.0, 1.24, 0.42);
    iris.position.set(ex - side * 0.003, 0.214, 0.226);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8), pupilMat);
    pupil.scale.set(1.0, 1.2, 0.4);
    pupil.position.set(ex - side * 0.003, 0.214, 0.236);

    const catch1 = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), catchMat);
    catch1.position.set(ex + 0.011, 0.232, 0.242);
    const catch2 = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 6), catchMat);
    catch2.position.set(ex - 0.01, 0.198, 0.241);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.02, 0.024), hairMat);
    brow.position.set(ex, 0.282, 0.222);
    brow.rotation.z = side * -0.15;

    head.add(sclera, lash, iris, pupil, catch1, catch2, brow);
  });

  // Sculpted Pointed Hylian Ears
  [-1, 1].forEach((side) => {
    const earShape = new THREE.Shape();
    earShape.moveTo(0, -0.05);
    earShape.quadraticCurveTo(0.11, -0.02, 0.25, 0.075);
    earShape.quadraticCurveTo(0.11, 0.085, 0, 0.05);
    earShape.closePath();
    const earGeo = new THREE.ExtrudeGeometry(earShape, {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(side * 0.208, 0.21, -0.02);
    ear.scale.x = side;
    ear.rotation.y = side * -0.36;
    ear.rotation.z = side * 0.18;
    head.add(ear);
  });

  // Iconic Multi-Layered Center-Parted Golden Hair Bangs & Sideburns
  const makeHairLock = (len: number, width: number) => {
    const s = new THREE.Shape();
    s.moveTo(-width, 0);
    s.quadraticCurveTo(0, 0.04, width, 0);
    s.quadraticCurveTo(width * 0.62, -len * 0.6, 0, -len);
    s.quadraticCurveTo(-width * 0.62, -len * 0.6, -width, 0);
    return new THREE.ExtrudeGeometry(s, {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
  };

  const bangGeo = makeHairLock(0.225, 0.076);
  const outerBangGeo = makeHairLock(0.19, 0.058);
  const sideburnGeo = makeHairLock(0.27, 0.054);
  [-1, 1].forEach((side) => {
    const bang = new THREE.Mesh(bangGeo, hairMat);
    bang.position.set(side * 0.04, 0.352, 0.21);
    bang.rotation.z = side * 0.42;
    bang.rotation.x = -0.22;
    bang.rotation.y = side * 0.35;
    bang.castShadow = true;

    const outerBang = new THREE.Mesh(outerBangGeo, hairMat);
    outerBang.position.set(side * 0.125, 0.34, 0.175);
    outerBang.rotation.z = side * 0.56;
    outerBang.rotation.x = -0.16;
    outerBang.rotation.y = side * 0.72;

    const sideburn = new THREE.Mesh(sideburnGeo, hairMat);
    sideburn.position.set(side * 0.205, 0.295, 0.09);
    sideburn.rotation.y = side * 1.25;
    sideburn.rotation.x = 0.08;
    head.add(bang, outerBang, sideburn);
  });

  // Back Hair Nape
  const backHair = new THREE.Mesh(
    new THREE.SphereGeometry(0.232, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hairMat
  );
  backHair.position.set(0, 0.22, -0.03);
  backHair.rotation.x = -0.35;
  head.add(backHair);

  // Flowing Kokiri Cap with Ribbed Rim & Curved Tail
  const capRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.234, 0.044, 8, 20),
    tunicMat
  );
  capRim.rotation.x = Math.PI / 2 + 0.24;
  capRim.position.set(0, 0.322, -0.02);
  head.add(capRim);

  const capCrown = new THREE.Mesh(
    new THREE.ConeGeometry(0.25, 0.35, 18),
    tunicMat
  );
  capCrown.position.set(0, 0.415, -0.06);
  capCrown.rotation.x = -0.36;
  capCrown.castShadow = true;
  head.add(capCrown);

  const hatTip = new THREE.Group();
  hatTip.position.set(0, 0.445, -0.18);
  const hatCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.02, -0.18),
    new THREE.Vector3(0, -0.06, -0.39),
    new THREE.Vector3(0, -0.18, -0.54),
  ]);
  const hatTubeGeo = new THREE.TubeGeometry(hatCurve, 12, 0.096, 10, false);
  const hatPos = hatTubeGeo.attributes.position;
  for (let i = 0; i < hatPos.count; i++) {
    const pz = hatPos.getZ(i);
    const t = THREE.MathUtils.clamp(-pz / 0.54, 0, 1);
    const factor = 1 - t * 0.85;
    hatPos.setX(i, hatPos.getX(i) * factor);
  }
  hatTubeGeo.computeVertexNormals();
  const hatTail = new THREE.Mesh(hatTubeGeo, tunicMat);
  hatTail.castShadow = true;
  hatTip.add(hatTail);
  head.add(hatTip);

  // Sculpted Ocarina of Time (held at mouth when playing Ocarina)
  const ocarina = new THREE.Group();
  ocarina.position.set(0, 0.088, 0.305);
  ocarina.visible = false;
  const ocarinaBlueMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    emissive: 0x1e40af,
    emissiveIntensity: 0.25,
    roughness: 0.2,
    metalness: 0.35,
  });
  const ocarinaSilverMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.2,
    metalness: 0.9,
  });
  const ocaBody = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 10), ocarinaBlueMat);
  ocaBody.scale.set(1.45, 0.68, 1.05);
  ocaBody.rotation.y = 0.22;
  const ocaMouthpiece = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.032, 0.11, 10),
    ocarinaBlueMat
  );
  ocaMouthpiece.rotation.x = Math.PI / 2 - 0.18;
  ocaMouthpiece.position.set(0, 0.02, -0.068);
  const ocaBand = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 6, 12), ocarinaSilverMat);
  ocaBand.position.set(0, 0.015, -0.055);
  ocarina.add(ocaBody, ocaMouthpiece, ocaBand);
  [
    [-0.045, 0.055, 0.01],
    [-0.015, 0.058, 0.025],
    [0.018, 0.058, 0.02],
    [0.048, 0.052, 0.0],
    [0.0, 0.056, -0.015],
  ].forEach(([hx, hy, hz]) => {
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.01, 6), goldMat);
    hole.position.set(hx, hy, hz);
    ocarina.add(hole);
  });
  head.add(ocarina);

  // Articulated Arms & Leather Gauntlets
  const makeArmParts = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.308, 0.495, 0);

    const sleeveCap = new THREE.Mesh(new THREE.SphereGeometry(0.106, 10, 8), tunicMat);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.082, 0.24, 12), tunicMat);
    sleeve.position.y = -0.11;
    sleeve.castShadow = true;

    const undershirtArm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.066, 0.14, 10),
      undershirtMat
    );
    undershirtArm.position.y = -0.25;

    const bracer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.079, 0.067, 0.175, 12),
      leatherMat
    );
    bracer.position.y = -0.36;
    bracer.castShadow = true;

    const cuffRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.076, 0.015, 6, 12),
      goldMat
    );
    cuffRing.rotation.x = Math.PI / 2;
    cuffRing.position.y = -0.28;

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), skinMat);
    hand.scale.set(0.92, 1.08, 0.85);
    hand.position.y = -0.47;

    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.038, 4, 6), skinMat);
    thumb.position.set(side * -0.052, -0.46, 0.04);
    thumb.rotation.z = side * 0.45;

    const elbowPad = new THREE.Mesh(new THREE.SphereGeometry(0.074, 8, 8), leatherMat);
    elbowPad.position.set(0, -0.23, -0.028);

    shoulder.add(sleeveCap, sleeve, elbowPad, undershirtArm, bracer, cuffRing, hand, thumb);
    return shoulder;
  };

  const leftShoulder = makeArmParts(-1);
  torso.add(leftShoulder);

  // Sculpted 3D Hylian Shield with Metallic Bevel Rim & Embossed Triforce Boss
  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(-0.095, -0.36, 0.145);
  shieldGroup.rotation.y = -0.26;

  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(0, 0.45);
  shieldShape.quadraticCurveTo(0.22, 0.43, 0.32, 0.32);
  shieldShape.quadraticCurveTo(0.32, -0.08, 0, -0.46);
  shieldShape.quadraticCurveTo(-0.32, -0.08, -0.32, 0.32);
  shieldShape.quadraticCurveTo(-0.22, 0.43, 0, 0.45);

  const shieldGeo = new THREE.ExtrudeGeometry(shieldShape, {
    depth: 0.048,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.024,
    bevelSegments: 3,
  });
  shieldGeo.center();

  const shieldFaceMat = new THREE.MeshStandardMaterial({
    map: textures.hylianShield,
    roughness: 0.28,
    metalness: 0.48,
  });
  const shieldRimMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.16,
    metalness: 0.94,
  });

  const shieldCore = new THREE.Mesh(shieldGeo, [shieldFaceMat, shieldRimMat]);
  shieldCore.castShadow = true;

  // Raised golden boss stud at top center
  const shieldBoss = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), goldMat);
  shieldBoss.position.set(0, 0.24, 0.045);
  shieldGroup.add(shieldCore, shieldBoss);
  leftShoulder.add(shieldGroup);

  // Right Shoulder & Arm (Kokiri / Master Sword)
  const rightShoulder = makeArmParts(1);
  torso.add(rightShoulder);

  const swordGroup = new THREE.Group();
  swordGroup.position.set(0, -0.47, 0.06);
  swordGroup.rotation.x = Math.PI / 2.2;

  const hilt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.034, 0.25, 10),
    new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.5 })
  );
  hilt.position.y = -0.06;

  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), goldMat);
  pommel.position.y = -0.2;

  const swordGuardMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.2,
    metalness: 0.9,
  });
  const swordGuard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.068, 0.076), swordGuardMat);
  swordGuard.position.y = 0.08;

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.054, 0);
  bladeShape.lineTo(0.054, 0);
  bladeShape.lineTo(0.044, 0.82);
  bladeShape.lineTo(0, 1.0);
  bladeShape.lineTo(-0.044, 0.82);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.009,
    bevelSegments: 2,
  });
  bladeGeo.center();

  const swordBlade = new THREE.Mesh(bladeGeo, steelMat);
  swordBlade.position.y = 0.58;
  swordBlade.castShadow = true;

  swordGroup.add(hilt, pommel, swordGuard, swordBlade);
  rightShoulder.add(swordGroup);

  // Sword Slash Energy Arc
  const slashGeo = new THREE.RingGeometry(0.85, 2.05, 26, 1, -Math.PI * 0.4, Math.PI * 1.15);
  const slashMat = new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const slashArc = new THREE.Mesh(slashGeo, slashMat);
  slashArc.rotation.x = -Math.PI / 2;
  slashArc.position.y = 0.98;
  root.add(slashArc);

  // Navi Fairy Companion
  const navi = new THREE.Group();
  const naviCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 12),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
  );
  const naviHalo = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 14, 12),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.38,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.quadraticCurveTo(0.16, 0.22, 0.22, 0.05);
  wingShape.quadraticCurveTo(0.14, -0.14, 0, -0.05);
  const wingGeo = new THREE.ShapeGeometry(wingShape);
  const wingMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.8,
  });
  const naviWingL = new THREE.Mesh(wingGeo, wingMat);
  naviWingL.scale.x = -1;
  naviWingL.position.set(-0.06, 0.03, -0.02);
  const naviWingR = new THREE.Mesh(wingGeo, wingMat);
  naviWingR.position.set(0.06, 0.03, -0.02);
  navi.add(naviCore, naviHalo, naviWingL, naviWingR);

  const setSwordTier = (tier: SwordTier) => {
    const bladeMat = swordBlade.material as THREE.MeshStandardMaterial;
    if (tier === 'training') {
      swordGuardMat.color.setHex(0x92400e);
      swordGuard.scale.set(0.75, 0.85, 0.85);
      bladeMat.color.setHex(0xb47b48);
      bladeMat.metalness = 0.08;
      bladeMat.roughness = 0.78;
      bladeMat.emissive.setHex(0x000000);
      bladeMat.emissiveIntensity = 0;
      swordBlade.scale.set(0.8, 0.78, 0.85);
      swordBlade.position.y = 0.44;
      slashMat.color.setHex(0xfef08a);
    } else if (tier === 'kokiri') {
      swordGuardMat.color.setHex(0xfacc15);
      swordGuard.scale.set(1, 1, 1);
      bladeMat.color.setHex(0xe2e8f0);
      bladeMat.metalness = 0.92;
      bladeMat.roughness = 0.16;
      bladeMat.emissive.setHex(0x000000);
      bladeMat.emissiveIntensity = 0;
      swordBlade.scale.set(1, 1, 1);
      swordBlade.position.y = 0.58;
      slashMat.color.setHex(0x93c5fd);
    } else if (tier === 'master') {
      swordGuardMat.color.setHex(0x4f46e5);
      swordGuard.scale.set(1.5, 1.3, 1.25);
      bladeMat.color.setHex(0xf1f5f9);
      bladeMat.metalness = 0.95;
      bladeMat.roughness = 0.12;
      bladeMat.emissive.setHex(0x1d4ed8);
      bladeMat.emissiveIntensity = 0.22;
      swordBlade.scale.set(1.18, 1.38, 1.2);
      swordBlade.position.y = 0.72;
      slashMat.color.setHex(0x38bdf8);
    } else {
      // Biggoron Greatblade
      swordGuardMat.color.setHex(0xf59e0b);
      swordGuard.scale.set(1.85, 1.45, 1.35);
      bladeMat.color.setHex(0xf8fafc);
      bladeMat.metalness = 0.96;
      bladeMat.roughness = 0.1;
      bladeMat.emissive.setHex(0xf59e0b);
      bladeMat.emissiveIntensity = 0.26;
      swordBlade.scale.set(1.42, 1.72, 1.35);
      swordBlade.position.y = 0.88;
      slashMat.color.setHex(0xfacc15);
    }
  };
  setSwordTier('training');

  const setTunicTier = (tier: TunicTier) => {
    if (tier === 'kokiri') {
      tunicMat.color.setHex(0x26aa3e);
      tunicMat.emissive.setHex(0x000000);
    } else if (tier === 'goron') {
      tunicMat.color.setHex(0xb91c1c);
      tunicMat.emissive.setHex(0x3f0808);
      tunicMat.emissiveIntensity = 0.15;
    } else {
      tunicMat.color.setHex(0x0284c7);
      tunicMat.emissive.setHex(0x082f49);
      tunicMat.emissiveIntensity = 0.15;
    }
  };

  const upgradeToMasterSword = () => {
    setSwordTier('master');
  };

  return {
    root,
    bodyPivot,
    torso,
    head,
    hatTip,
    mouthLine,
    leftShoulder,
    rightShoulder,
    leftLeg,
    rightLeg,
    shieldGroup,
    swordGroup,
    swordBlade,
    swordGuard,
    slashArc,
    ocarina,
    navi,
    naviWingL,
    naviWingR,
    setSwordTier,
    setTunicTier,
    upgradeToMasterSword,
  };
}

export function createDekuBaba(textures: GameTextures): THREE.Group {
  const g = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 1.7),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.48,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  g.add(shadow);

  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x267332,
    roughness: 0.62,
    metalness: 0.04,
  });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0x991b3b,
    roughness: 0.4,
    metalness: 0.08,
  });
  const throatMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0x881337,
    emissiveIntensity: 0.4,
    roughness: 0.3,
  });
  const fangMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28 });

  // Broad Sculpted Leaves
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.28, 0.35, 0.08, 0.9);
  leafShape.lineTo(0, 1.0);
  leafShape.lineTo(-0.08, 0.9);
  leafShape.quadraticCurveTo(-0.28, 0.35, 0, 0);
  const leafGeo = new THREE.ExtrudeGeometry(leafShape, { depth: 0.03, bevelEnabled: false });

  for (let i = 0; i < 4; i++) {
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    const angle = (i * Math.PI) / 2 + 0.35;
    leaf.position.set(Math.cos(angle) * 0.14, 0.14, Math.sin(angle) * 0.14);
    leaf.rotation.y = -angle + Math.PI / 2;
    leaf.rotation.x = 1.05;
    leaf.castShadow = true;
    g.add(leaf);
  }

  // Organic S-Curved Vine Stalk
  const vineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.05, 0),
    new THREE.Vector3(0, 0.45, -0.14),
    new THREE.Vector3(0, 0.85, 0.08),
    new THREE.Vector3(0, 1.12, 0.06),
  ]);
  const stalk = new THREE.Mesh(new THREE.TubeGeometry(vineCurve, 12, 0.11, 8, false), leafMat);
  stalk.castShadow = true;
  g.add(stalk);

  // Bulbous Snapping Head
  const headPivot = new THREE.Group();
  headPivot.name = 'babaHead';
  headPivot.position.set(0, 1.12, 0.06);

  const upperJaw = new THREE.Mesh(
    new THREE.SphereGeometry(0.44, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    bulbMat
  );
  upperJaw.rotation.x = -0.35;
  upperJaw.castShadow = true;

  const lowerJaw = new THREE.Mesh(
    new THREE.SphereGeometry(0.41, 14, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55),
    bulbMat
  );
  lowerJaw.rotation.x = 0.35;

  const throat = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), throatMat);
  throat.position.set(0, 0, 0.08);
  headPivot.add(throat);

  [-0.22, -0.07, 0.07, 0.22].forEach((fx) => {
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.16, 5), fangMat);
    fang.position.set(fx, 0.02, 0.37);
    fang.rotation.x = Math.PI;
    upperJaw.add(fang);
  });

  const spotMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });
  [
    [0.25, 0.28, 0.16],
    [-0.25, 0.28, 0.16],
    [0, 0.36, -0.15],
  ].forEach(([sx, sy, sz]) => {
    const spot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), spotMat);
    spot.position.set(sx, sy, sz);
    upperJaw.add(spot);
  });

  headPivot.add(upperJaw, lowerJaw);
  g.add(headPivot);
  return g;
}

export function createStalfos(textures: GameTextures): THREE.Group {
  const g = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 1.6),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.48,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  g.add(shadow);

  const boneMat = new THREE.MeshStandardMaterial({
    color: 0xe6dfd0,
    roughness: 0.68,
    metalness: 0.05,
  });
  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.32,
    metalness: 0.8,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });

  // Legs with knee joints
  [-0.16, 0.16].forEach((lx) => {
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.045, 0.44, 7), boneMat);
    thigh.position.set(lx, 0.66, 0);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.04, 0.44, 7), boneMat);
    shin.position.set(lx, 0.24, 0);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.24), boneMat);
    foot.position.set(lx, 0.04, 0.05);
    thigh.castShadow = true;
    shin.castShadow = true;
    g.add(thigh, shin, foot);
  });

  // Pelvis, Spine & Ribcage
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.22), boneMat);
  pelvis.position.y = 0.9;
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.68, 7), boneMat);
  spine.position.y = 1.24;
  g.add(pelvis, spine);

  for (let r = 0; r < 3; r++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.034, 6, 12), boneMat);
    rib.rotation.x = Math.PI / 2;
    rib.scale.set(1.18, 0.78, 1);
    rib.position.y = 1.14 + r * 0.14;
    rib.castShadow = true;
    g.add(rib);
  }

  // Spiked Pauldrons
  [-0.36, 0.36].forEach((px) => {
    const pauldron = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
      armorMat
    );
    pauldron.position.set(px, 1.52, 0);
    pauldron.castShadow = true;
    g.add(pauldron);
  });

  // Sculpted Skull
  const skull = new THREE.Group();
  skull.position.y = 1.74;
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), boneMat);
  cranium.scale.set(0.95, 1.05, 1.05);
  cranium.castShadow = true;
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.18), boneMat);
  jaw.position.set(0, -0.17, 0.06);
  [-0.08, 0.08].forEach((ex) => {
    const socket = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x0f172a })
    );
    socket.position.set(ex, 0.02, 0.185);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), eyeMat);
    eye.position.set(ex, 0.02, 0.21);
    skull.add(socket, eye);
  });
  skull.add(cranium, jaw);
  g.add(skull);

  // Curved Broadsword Arm
  const armR = new THREE.Group();
  armR.name = 'enemySwordArm';
  armR.position.set(0.38, 1.46, 0);
  const armBone = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.55, 6), boneMat);
  armBone.position.y = -0.25;
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 1.05, 0.03),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.9 })
  );
  blade.position.set(0, -0.5, 0.45);
  blade.rotation.x = Math.PI / 2.3;
  blade.castShadow = true;
  armR.add(armBone, blade);
  g.add(armR);

  // Spiked Iron Buckler
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.06, 14), armorMat);
  shield.rotation.x = Math.PI / 2;
  shield.rotation.z = 0.2;
  shield.position.set(-0.38, 1.25, 0.24);
  shield.castShadow = true;
  const boss = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.16, 8), armorMat);
  boss.rotation.x = Math.PI / 2;
  boss.position.set(-0.38, 1.25, 0.31);
  g.add(shield, boss);

  return g;
}

export function createChuChu(
  textures: GameTextures,
  colorHex: number,
  isSoftwareGl: boolean
): THREE.Group {
  const g = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 1.45),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.42,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  g.add(shadow);

  const jellyMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.1,
    metalness: 0.14,
    transparent: true,
    opacity: isSoftwareGl ? 0.8 : 0.84,
    envMapIntensity: 1.4,
  });

  const chuProfile = [
    new THREE.Vector2(0, 0.02),
    new THREE.Vector2(0.56, 0.08),
    new THREE.Vector2(0.62, 0.34),
    new THREE.Vector2(0.46, 0.72),
    new THREE.Vector2(0.18, 0.95),
    new THREE.Vector2(0, 1.02),
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(chuProfile, 18), jellyMat);
  body.castShadow = true;
  g.add(body);

  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  nucleus.position.y = 0.42;
  g.add(nucleus);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  [-0.18, 0.18].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), eyeMat);
    eye.scale.set(1, 1.25, 0.5);
    eye.position.set(ex, 0.54, 0.48);
    g.add(eye);
  });

  return g;
}

export function createTempleGuardian(textures: GameTextures): THREE.Group {
  const g = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 2.7),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.58,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  g.add(shadow);

  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x9c7242,
    roughness: 0.28,
    metalness: 0.85,
  });
  const darkIronMat = new THREE.MeshStandardMaterial({
    color: 0x252a34,
    roughness: 0.38,
    metalness: 0.8,
  });
  const hideMat = new THREE.MeshStandardMaterial({
    color: 0x422a1e,
    roughness: 0.78,
    metalness: 0.04,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xd4a438,
    roughness: 0.24,
    metalness: 0.9,
  });
  const hornMat = new THREE.MeshStandardMaterial({
    color: 0xe6dcc8,
    roughness: 0.4,
    metalness: 0.06,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.2,
    metalness: 0.92,
  });
  const capeMat = new THREE.MeshStandardMaterial({
    color: 0x881313,
    roughness: 0.84,
  });
  const glowEyeMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });

  // 1. Heavy Armored Minotaur Legs, Knee Plates & Cloven Hoof Sabatons
  [-1, 1].forEach((side) => {
    const lx = side * 0.34;
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.52, 10), hideMat);
    thigh.position.set(lx, 0.84, 0);
    thigh.castShadow = true;

    const kneeGuard = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), bronzeMat);
    kneeGuard.scale.set(1.05, 0.95, 1.15);
    kneeGuard.position.set(lx, 0.58, 0.06);
    kneeGuard.castShadow = true;

    const greave = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.5, 10), darkIronMat);
    greave.position.set(lx, 0.32, -0.01);
    greave.castShadow = true;

    // Cloven Bull Hoof / Armored Sabaton
    [-0.075, 0.075].forEach((hx) => {
      const toe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.28), darkIronMat);
      toe.position.set(lx + hx, 0.07, 0.08);
      toe.castShadow = true;
      g.add(toe);
    });
    const ankleRing = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.035, 6, 12), bronzeMat);
    ankleRing.rotation.x = Math.PI / 2;
    ankleRing.position.set(lx, 0.14, 0);

    g.add(thigh, kneeGuard, greave, ankleRing);
  });

  // 2. Battle Waist Belt, Bronze Buckle & Armored Tassets
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.49, 0.22, 14), hideMat);
  belt.position.y = 1.06;
  const buckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), goldTrimMat);
  buckle.scale.set(1.2, 0.95, 0.55);
  buckle.position.set(0, 1.06, 0.48);
  g.add(belt, buckle);

  [-0.32, 0, 0.32].forEach((tx, idx) => {
    const tasset = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.38, 0.08), bronzeMat);
    tasset.position.set(tx, 0.84, idx === 1 ? 0.44 : 0.38);
    tasset.rotation.y = tx * 0.65;
    tasset.rotation.x = -0.18;
    tasset.castShadow = true;
    g.add(tasset);
  });

  // 3. Broad Muscular V-Taper Bull Chest & Bronze Armor Cuirass
  const torsoProfile = [
    new THREE.Vector2(0.42, 1.08),
    new THREE.Vector2(0.46, 1.24),
    new THREE.Vector2(0.64, 1.62),
    new THREE.Vector2(0.68, 1.92),
    new THREE.Vector2(0.42, 2.12),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 16), darkIronMat);
  torso.scale.set(1.06, 1.0, 0.82);
  torso.castShadow = true;
  torso.receiveShadow = true;
  g.add(torso);

  // Layered Bronze Chestplate & Sternum Emblem
  [-1, 1].forEach((side) => {
    const pec = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), bronzeMat);
    pec.scale.set(1.0, 0.88, 0.72);
    pec.position.set(side * 0.24, 1.72, 0.34);
    pec.castShadow = true;
    g.add(pec);
  });
  const sternumCrest = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.65, 0.14), goldTrimMat);
  sternumCrest.position.set(0, 1.62, 0.52);
  g.add(sternumCrest);

  // Flowing Crimson Royal Minotaur Cape
  const capeShape = new THREE.Shape();
  capeShape.moveTo(-0.46, 0);
  capeShape.lineTo(0.46, 0);
  capeShape.lineTo(0.68, -1.58);
  capeShape.quadraticCurveTo(0, -1.72, -0.68, -1.58);
  capeShape.closePath();
  const capeGeo = new THREE.ExtrudeGeometry(capeShape, {
    depth: 0.04,
    bevelEnabled: false,
  });
  const cape = new THREE.Mesh(capeGeo, capeMat);
  cape.position.set(0, 2.04, -0.46);
  cape.rotation.x = 0.16;
  cape.castShadow = true;
  g.add(cape);

  // 4. Massive Flanged & Spiked Shoulder Pauldrons
  [-1, 1].forEach((side) => {
    const px = side * 0.72;
    const pauldron = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.64),
      bronzeMat
    );
    pauldron.scale.set(1.08, 0.9, 1.05);
    pauldron.position.set(px, 2.02, 0);
    pauldron.rotation.z = side * -0.28;
    pauldron.castShadow = true;

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.036, 6, 16), goldTrimMat);
    rim.rotation.x = Math.PI / 2;
    rim.rotation.y = side * 0.28;
    rim.position.set(px, 1.98, 0);

    const shoulderSpike = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.36, 7), steelMat);
    shoulderSpike.position.set(px + side * 0.26, 2.24, 0);
    shoulderSpike.rotation.z = side * -0.65;

    g.add(pauldron, rim, shoulderSpike);
  });

  // Left Armored Arm & Spiked Buckler
  const armL = new THREE.Group();
  armL.position.set(-0.74, 1.92, 0);
  const upperL = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.48, 8), hideMat);
  upperL.position.y = -0.22;
  const bracerL = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.46, 8), darkIronMat);
  bracerL.position.set(0, -0.58, 0.14);
  bracerL.rotation.x = -0.55;
  const buckler = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 12), bronzeMat);
  buckler.rotation.z = Math.PI / 2;
  buckler.position.set(-0.18, -0.58, 0.24);
  buckler.castShadow = true;
  const bucklerSpike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), steelMat);
  bucklerSpike.rotation.z = Math.PI / 2;
  bucklerSpike.position.set(-0.28, -0.58, 0.24);
  armL.add(upperL, bracerL, buckler, bucklerSpike);
  g.add(armL);

  // 5. Sculpted Minotaur Bull Head & Helm (Snout, Nose Ring, Fierce Eyes & Curved Bull Horns)
  const head = new THREE.Group();
  head.position.set(0, 2.38, 0.08);
  g.add(head);

  const neckGorget = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.26, 12), bronzeMat);
  neckGorget.position.y = -0.2;
  head.add(neckGorget);

  // Bovine Cranium & Armored Helm Crest
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), hideMat);
  skull.scale.set(1.08, 0.96, 1.15);
  skull.castShadow = true;
  const helmCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
    bronzeMat
  );
  helmCrown.scale.set(1.06, 0.98, 1.12);
  helmCrown.position.y = 0.05;
  helmCrown.castShadow = true;
  head.add(skull, helmCrown);

  // Broad Bull Muzzle / Snout + Nostrils + Golden Nose Ring
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.38), hideMat);
  snout.position.set(0, -0.06, 0.32);
  snout.castShadow = true;
  const snoutPlate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.26), darkIronMat);
  snoutPlate.position.set(0, 0.02, 0.34);
  head.add(snout, snoutPlate);

  [-0.09, 0.09].forEach((nx) => {
    const nostril = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0x090b10 })
    );
    nostril.position.set(nx, -0.05, 0.51);
    head.add(nostril);
  });

  const noseRing = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.022, 8, 16), goldTrimMat);
  noseRing.position.set(0, -0.14, 0.51);
  noseRing.rotation.x = 0.25;
  head.add(noseRing);

  // Glowing Bull Eyes & Heavy Angled Brow Ridge
  [-1, 1].forEach((side) => {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.12), bronzeMat);
    brow.position.set(side * 0.15, 0.1, 0.33);
    brow.rotation.z = side * -0.28;

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), glowEyeMat);
    eye.position.set(side * 0.15, 0.04, 0.34);

    // Sculpted Curved Bull Horns sweeping outward, forward & upward
    const hornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.28, 0.16, 0.04),
      new THREE.Vector3(side * 0.54, 0.24, 0.14),
      new THREE.Vector3(side * 0.68, 0.44, 0.28),
      new THREE.Vector3(side * 0.58, 0.68, 0.36),
    ]);
    const hornGeo = new THREE.TubeGeometry(hornCurve, 12, 0.095, 8, false);
    const hPos = hornGeo.attributes.position;
    for (let i = 0; i < hPos.count; i++) {
      const hy = hPos.getY(i);
      const t = THREE.MathUtils.clamp((hy - 0.16) / 0.52, 0, 1);
      const taper = 1 - t * 0.84;
      const cx = side * (0.28 + t * 0.3);
      const cz = 0.04 + t * 0.32;
      hPos.setX(i, cx + (hPos.getX(i) - cx) * taper);
      hPos.setZ(i, cz + (hPos.getZ(i) - cz) * taper);
    }
    hornGeo.computeVertexNormals();
    const horn = new THREE.Mesh(hornGeo, hornMat);
    horn.castShadow = true;

    const hornRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 6, 12), goldTrimMat);
    hornRing.position.set(side * 0.31, 0.17, 0.05);
    hornRing.rotation.y = side * Math.PI * 0.42;

    head.add(brow, eye, horn, hornRing);
  });

  // 6. Right Weapon Arm (enemySwordArm) + Double-Bladed Minotaur Battle Axe
  const armR = new THREE.Group();
  armR.name = 'enemySwordArm';
  armR.position.set(0.74, 1.92, 0);

  const upperR = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.48, 8), hideMat);
  upperR.position.y = -0.22;
  const bracerR = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.44, 8), darkIronMat);
  bracerR.position.set(0, -0.54, 0.12);
  bracerR.rotation.x = -0.45;

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.5, 8), darkIronMat);
  shaft.position.set(0, -0.34, 0.45);
  shaft.rotation.x = Math.PI / 2.6;
  shaft.castShadow = true;

  // Crescent Double Axe Blades
  const axeCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 8), goldTrimMat);
  axeCollar.position.set(0, -0.68, 1.18);
  axeCollar.rotation.x = Math.PI / 2.6;

  [-1, 1].forEach((bSide) => {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.64, 0.44), bronzeMat);
    blade.position.set(0, -0.68 + bSide * 0.22, 1.18 + bSide * 0.12);
    blade.rotation.x = Math.PI / 2.6;
    blade.castShadow = true;

    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.68, 0.1), steelMat);
    edge.position.set(0, -0.68 + bSide * 0.36, 1.18 + bSide * 0.2);
    edge.rotation.x = Math.PI / 2.6;
    armR.add(blade, edge);
  });

  armR.add(upperR, bracerR, shaft, axeCollar);
  g.add(armR);

  return g;
}

export function createGreatDekuTree(textures: GameTextures): THREE.Group {
  const g = new THREE.Group();

  const barkMat = new THREE.MeshStandardMaterial({
    map: textures.bark,
    normalMap: textures.barkNormal,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughness: 0.88,
    metalness: 0.02,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    map: textures.leafCanopy,
    color: 0x3ba144,
    roughness: 0.78,
  });

  const trunkProfile = [
    new THREE.Vector2(5.4, 0),
    new THREE.Vector2(4.2, 2.4),
    new THREE.Vector2(3.5, 5.8),
    new THREE.Vector2(3.2, 9.2),
    new THREE.Vector2(4.1, 10.8),
  ];
  const trunk = new THREE.Mesh(new THREE.LatheGeometry(trunkProfile, 16), barkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2 + 0.3;
    const root = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.6, 4.8, 8), barkMat);
    root.position.set(Math.cos(angle) * 4.6, 1.4, Math.sin(angle) * 4.6);
    root.rotation.z = Math.cos(angle) * 0.55;
    root.rotation.x = -Math.sin(angle) * 0.55;
    root.castShadow = true;
    g.add(root);
  }

  const arch = new THREE.Mesh(
    new THREE.CylinderGeometry(1.55, 1.85, 2.7, 12),
    new THREE.MeshStandardMaterial({ color: 0x160f09, roughness: 1.0 })
  );
  arch.position.set(0, 1.35, 3.85);
  g.add(arch);

  const eyeGlowMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  [-1.35, 1.35].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), eyeGlowMat);
    eye.scale.set(1.2, 0.7, 0.5);
    eye.position.set(ex, 5.1, 3.55);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.38, 0.65), barkMat);
    brow.position.set(ex, 5.68, 3.62);
    brow.rotation.z = ex < 0 ? 0.18 : -0.18;
    g.add(eye, brow);
  });

  // Bushy Bark Mustache
  [-1.0, 1.0].forEach((mx) => {
    const stache = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.1, 7), leafMat);
    stache.position.set(mx, 3.3, 3.85);
    stache.rotation.z = mx < 0 ? 1.15 : -1.15;
    g.add(stache);
  });

  [
    [0, 11.8, 0, 7.8],
    [-3.8, 10.4, 2.2, 5.0],
    [3.9, 10.5, 1.8, 5.2],
    [0, 10.6, -3.6, 5.4],
  ].forEach(([cx, cy, cz, r]) => {
    const dome = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leafMat);
    dome.scale.set(1.15, 0.72, 1.15);
    dome.position.set(cx, cy, cz);
    dome.castShadow = true;
    g.add(dome);
  });

  return g;
}

export function createTempleOfTime(textures: GameTextures): THREE.Group {
  const g = new THREE.Group();

  const marbleMat = new THREE.MeshStandardMaterial({
    map: textures.templeTile,
    normalMap: textures.templeNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    color: 0xc2bcb0,
    roughness: 0.68,
    metalness: 0.05,
    envMapIntensity: 0.42,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.stone,
    normalMap: textures.stoneNormal,
    normalScale: new THREE.Vector2(1.1, 1.1),
    color: 0xada79c,
    roughness: 0.85,
    metalness: 0.04,
    envMapIntensity: 0.38,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd9ad26,
    roughness: 0.32,
    metalness: 0.82,
    envMapIntensity: 0.6,
  });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(22, 0.6, 18), marbleMat);
  floor.position.y = 0.3;
  floor.receiveShadow = true;
  g.add(floor);

  const colPositions = [
    [-7.5, -5.5],
    [7.5, -5.5],
    [-7.5, 0.5],
    [7.5, 0.5],
    [-7.5, 6.5],
    [7.5, 6.5],
  ];
  colPositions.forEach(([cx, cz]) => {
    const colBase = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.5, 1.5), stoneMat);
    colBase.position.set(cx, 0.85, cz);
    const colShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 6.4, 12), marbleMat);
    colShaft.position.set(cx, 4.3, cz);
    colShaft.castShadow = true;
    colShaft.receiveShadow = true;
    const colCap = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.45, 1.45), stoneMat);
    colCap.position.set(cx, 7.65, cz);
    g.add(colBase, colShaft, colCap);
  });

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(17, 7.6, 1.2), stoneMat);
  backWall.position.set(0, 4.4, -7.2);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  g.add(backWall);

  const crestPanel = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 4.6, 0.25),
    new THREE.MeshStandardMaterial({
      map: textures.triforceCrest,
      roughness: 0.54,
      metalness: 0.18,
      envMapIntensity: 0.45,
    })
  );
  crestPanel.position.set(0, 4.8, -6.5);
  g.add(crestPanel);

  [-7.5, 7.5].forEach((bx) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 15.0), stoneMat);
    beam.position.set(bx, 8.25, 0.5);
    beam.castShadow = true;
    g.add(beam);
  });
  const frontArch = new THREE.Mesh(new THREE.BoxGeometry(17, 1.0, 1.4), stoneMat);
  frontArch.position.set(0, 8.35, 6.5);
  frontArch.castShadow = true;
  g.add(frontArch);

  const pedestalStep = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 0.4, 8), stoneMat);
  pedestalStep.position.set(0, 0.8, -2.5);
  pedestalStep.receiveShadow = true;
  const altar = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.5, 0.9, 8), marbleMat);
  altar.position.set(0, 1.4, -2.5);
  altar.castShadow = true;
  g.add(pedestalStep, altar);

  const slotOffsets = [
    [-0.75, -1.7],
    [0, -1.4],
    [0.75, -1.7],
  ];
  slotOffsets.forEach(([sx, sz]) => {
    const slot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.25, 8), goldMat);
    slot.position.set(sx, 1.92, sz);
    g.add(slot);
  });

  const swordInStone = new THREE.Group();
  swordInStone.name = 'masterSwordAltar';
  swordInStone.position.set(0, 1.85, -2.5);
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 1.4, 0.04),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.15, metalness: 0.95 })
  );
  blade.position.y = 0.65;
  const guard = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.1, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x4338ca, roughness: 0.28, metalness: 0.75 })
  );
  guard.position.y = 1.25;
  const hilt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 0.35, 8),
    new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.4 })
  );
  hilt.position.y = 1.45;
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), goldMat);
  gem.position.set(0, 1.25, 0.07);
  swordInStone.add(blade, guard, hilt, gem);
  g.add(swordInStone);

  return g;
}

export function createTreasureChest(textures: GameTextures): THREE.Group {
  const g = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.woodPlank,
    roughness: 0.65,
    metalness: 0.05,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.26,
    metalness: 0.85,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.65, 0.9), woodMat);
  base.position.y = 0.325;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.1, 0.96), goldMat);
  trim.position.y = 0.62;
  g.add(trim);

  const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.08), goldMat);
  clasp.position.set(0, 0.56, 0.47);
  g.add(clasp);

  const lidPivot = new THREE.Group();
  lidPivot.name = 'chestLid';
  lidPivot.position.set(0, 0.65, -0.45);
  const lidMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 1.3, 10, 1, false, 0, Math.PI),
    woodMat
  );
  lidMesh.rotation.z = Math.PI / 2;
  lidMesh.rotation.y = Math.PI / 2;
  lidMesh.position.set(0, 0, 0.45);
  lidMesh.castShadow = true;
  lidPivot.add(lidMesh);
  g.add(lidPivot);

  return g;
}

export function createClayPot(): THREE.Group {
  const g = new THREE.Group();
  const points = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.22, 0),
    new THREE.Vector2(0.38, 0.28),
    new THREE.Vector2(0.36, 0.52),
    new THREE.Vector2(0.22, 0.66),
    new THREE.Vector2(0.28, 0.76),
    new THREE.Vector2(0.24, 0.78),
  ];
  const geo = new THREE.LatheGeometry(points, 12);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xb85d38,
    roughness: 0.72,
    metalness: 0.04,
  });
  const pot = new THREE.Mesh(geo, mat);
  pot.castShadow = true;
  pot.receiveShadow = true;
  g.add(pot);

  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.37, 0.38, 0.1, 12, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.6, side: THREE.DoubleSide })
  );
  band.position.y = 0.44;
  g.add(band);

  return g;
}

export function createGrassClump(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x3ca346,
    roughness: 0.8,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 6; i++) {
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 4), mat);
    const a = (i / 6) * Math.PI * 2;
    blade.position.set(Math.cos(a) * 0.15, 0.25, Math.sin(a) * 0.15);
    blade.rotation.z = -Math.cos(a) * 0.4;
    blade.rotation.x = Math.sin(a) * 0.4;
    g.add(blade);
  }
  return g;
}

export function createRupee(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.22,
    roughness: 0.12,
    metalness: 0.35,
  });
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), mat);
  gem.scale.set(0.65, 1.35, 0.45);
  gem.position.y = 0.42;
  gem.castShadow = true;
  g.add(gem);
  return g;
}

export function createHeartPickup(): THREE.Group {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(0, -0.24);
  s.bezierCurveTo(0.3, -0.02, 0.34, 0.26, 0.15, 0.28);
  s.bezierCurveTo(0.05, 0.29, 0, 0.18, 0, 0.14);
  s.bezierCurveTo(0, 0.18, -0.05, 0.29, -0.15, 0.28);
  s.bezierCurveTo(-0.34, 0.26, -0.3, -0.02, 0, -0.24);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  geo.center();
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0x991b1b,
      emissiveIntensity: 0.35,
      roughness: 0.2,
      metalness: 0.15,
    })
  );
  mesh.position.y = 0.45;
  g.add(mesh);
  return g;
}

export function createSpiritualStone(
  kind: 'kokiri' | 'goron' | 'zora',
  isSoftwareGl: boolean
): THREE.Group {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.22,
    metalness: 0.9,
  });
  const gemColor =
    kind === 'kokiri' ? 0x22c55e : kind === 'goron' ? 0xef4444 : 0x3b82f6;
  const gemMat = new THREE.MeshStandardMaterial({
    color: gemColor,
    emissive: gemColor,
    emissiveIntensity: 0.55,
    roughness: 0.1,
    metalness: 0.28,
    envMapIntensity: isSoftwareGl ? 0.9 : 1.5,
  });

  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.58, 0.65, 8),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.75 })
  );
  plinth.position.y = 0.325;
  plinth.castShadow = true;
  g.add(plinth);

  const relic = new THREE.Group();
  relic.name = 'relicPivot';
  relic.position.y = 1.15;

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 8, 16), goldMat);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), gemMat);
  relic.add(ring, gem);

  const seal = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 14, 12),
    new THREE.MeshBasicMaterial({
      color: 0xc026d3,
      transparent: true,
      opacity: 0.28,
      wireframe: true,
    })
  );
  seal.name = 'stoneSeal';
  seal.position.y = 1.15;
  g.add(relic, seal);

  return g;
}

export function createGoldSkulltula(): THREE.Group {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xca8a04,
    emissiveIntensity: 0.35,
    roughness: 0.18,
    metalness: 0.92,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b24,
    roughness: 0.45,
    metalness: 0.35,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  const pivot = new THREE.Group();
  pivot.name = 'skulltulaPivot';
  pivot.position.y = 0.78;

  // Golden Skull Abdomen
  const skullDome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), goldMat);
  skullDome.scale.set(1.05, 0.95, 1.12);
  skullDome.castShadow = true;
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.24), goldMat);
  jaw.position.set(0, -0.22, 0.16);
  pivot.add(skullDome, jaw);

  [-0.11, 0.11].forEach((ex) => {
    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), darkMat);
    socket.position.set(ex, 0.02, 0.3);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), eyeMat);
    pupil.position.set(ex, 0.02, 0.35);
    pivot.add(socket, pupil);
  });

  // 8 Curved Spider Legs
  for (let side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const legPivot = new THREE.Group();
      legPivot.position.set(side * 0.24, -0.05, -0.14 + i * 0.1);
      legPivot.rotation.y = side * (0.4 - i * 0.28);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 0.28, 6), darkMat);
      upper.position.set(side * 0.14, 0.1, 0);
      upper.rotation.z = side * -0.85;
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.012, 0.32, 6), goldMat);
      lower.position.set(side * 0.28, -0.06, 0);
      lower.rotation.z = side * 0.25;
      legPivot.add(upper, lower);
      pivot.add(legPivot);
    }
  }

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.48, 0.022, 6, 18),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.65 })
  );
  pivot.add(halo);
  g.add(pivot);
  return g;
}

export function createTorch(withLight = true): {
  group: THREE.Group;
  light: THREE.PointLight | null;
  flame: THREE.Mesh;
} {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.82 });
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.5, 8), stoneMat);
  pillar.position.y = 0.75;
  pillar.castShadow = true;
  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.2, 0.3, 8),
    new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.4, metalness: 0.8 })
  );
  bowl.position.y = 1.6;
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.55, 8),
    new THREE.MeshBasicMaterial({ color: 0xfb923c })
  );
  flame.position.y = 1.95;

  let light: THREE.PointLight | null = null;
  if (withLight) {
    light = new THREE.PointLight(0xff8c24, 5.5, 14, 1.8);
    light.position.y = 2.15;
    group.add(light);
  }

  group.add(pillar, bowl, flame);
  return { group, light, flame };
}

export function createWoodenSign(textures: GameTextures): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.woodPlank,
    roughness: 0.78,
  });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.9, 6), woodMat);
  post.position.y = 0.45;
  post.castShadow = true;
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.65, 0.1), woodMat);
  board.position.y = 1.05;
  board.castShadow = true;
  g.add(post, board);
  return g;
}

export function createWoodenBridge(textures: GameTextures): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.woodPlank,
    roughness: 0.75,
  });

  const plankCount = 16;
  for (let i = 0; i < plankCount; i++) {
    const t = (i / (plankCount - 1)) * 2 - 1;
    const x = t * 4.6;
    const y = 0.35 + Math.cos(t * (Math.PI / 2)) * 0.65;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.16, 4.9), woodMat);
    plank.position.set(x, y - 0.08, 0);
    plank.rotation.z = -Math.sin(t * (Math.PI / 2)) * 0.18;
    plank.castShadow = true;
    plank.receiveShadow = true;
    g.add(plank);
  }

  [-2.35, 2.35].forEach((rz) => {
    [-4.2, 0, 4.2].forEach((px) => {
      const py = 0.35 + Math.cos((px / 4.8) * (Math.PI / 2)) * 0.65;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.1, 6), woodMat);
      post.position.set(px, py + 0.5, rz);
      post.castShadow = true;
      g.add(post);
    });
    const rail = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.1, 0.12), woodMat);
    rail.position.set(0, 1.5, rz);
    g.add(rail);
  });

  return g;
}

export type NpcKind =
  | 'zelda'
  | 'darunia'
  | 'ruto'
  | 'sheik'
  | 'saria'
  | 'malon'
  | 'talon'
  | 'impa'
  | 'nabooru'
  | 'kaepora'
  | 'rauru';

export function createNpcModel(
  kind: NpcKind,
  textures: GameTextures
): THREE.Group {
  const g = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 1.6),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  g.add(shadow);

  if (kind === 'zelda') {
    const gownWhiteMat = new THREE.MeshStandardMaterial({
      map: textures.tunicCloth,
      normalMap: textures.tunicNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      color: 0xfbf8f3,
      roughness: 0.6,
      metalness: 0.04,
    });
    const royalPurpleMat = new THREE.MeshStandardMaterial({
      map: textures.tunicCloth,
      normalMap: textures.tunicNormal,
      normalScale: new THREE.Vector2(0.65, 0.65),
      color: 0x6b21a8,
      roughness: 0.48,
      metalness: 0.1,
    });
    const roseAccentMat = new THREE.MeshStandardMaterial({
      color: 0xdb2777,
      roughness: 0.45,
      metalness: 0.12,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.18,
      metalness: 0.94,
    });
    const sapphireMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.42,
      roughness: 0.1,
      metalness: 0.25,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xfbe0cc,
      roughness: 0.48,
      metalness: 0.02,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: 0xe3a842,
      roughness: 0.36,
      metalness: 0.16,
    });
    const lipMat = new THREE.MeshStandardMaterial({
      color: 0xe07082,
      roughness: 0.42,
    });

    // 1. Flowing Layered Royal Gown Skirt (grounded cleanly at y = 0)
    const skirtProfile = [
      new THREE.Vector2(0.55, 0.02),
      new THREE.Vector2(0.51, 0.12),
      new THREE.Vector2(0.41, 0.38),
      new THREE.Vector2(0.31, 0.68),
      new THREE.Vector2(0.21, 0.94),
      new THREE.Vector2(0.175, 1.04),
    ];
    const skirt = new THREE.Mesh(new THREE.LatheGeometry(skirtProfile, 24), gownWhiteMat);
    skirt.castShadow = true;
    skirt.receiveShadow = true;
    g.add(skirt);

    const skirtGoldHem = new THREE.Mesh(new THREE.TorusGeometry(0.545, 0.016, 6, 26), goldMat);
    skirtGoldHem.rotation.x = Math.PI / 2;
    skirtGoldHem.position.y = 0.03;
    g.add(skirtGoldHem);

    // Royal Purple Front & Back Tapered Tabard Apron + Gold Trim + Triforce Crest
    const tabardShape = new THREE.Shape();
    tabardShape.moveTo(-0.11, 0.48);
    tabardShape.lineTo(0.11, 0.48);
    tabardShape.lineTo(0.18, -0.42);
    tabardShape.lineTo(0, -0.5);
    tabardShape.lineTo(-0.18, -0.42);
    tabardShape.closePath();
    const tabardGeo = new THREE.ExtrudeGeometry(tabardShape, {
      depth: 0.025,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    const frontTabard = new THREE.Mesh(tabardGeo, royalPurpleMat);
    frontTabard.position.set(0, 0.57, 0.25);
    frontTabard.rotation.x = -0.26;
    frontTabard.castShadow = true;
    g.add(frontTabard);

    // Gold Triforce Embroidery on Front Tabard
    [
      [0, 0.62, 0.375],
      [-0.038, 0.555, 0.395],
      [0.038, 0.555, 0.395],
    ].forEach(([tx, ty, tz]) => {
      const tri = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.06, 3), goldMat);
      tri.position.set(tx, ty, tz);
      tri.rotation.x = -0.26;
      g.add(tri);
    });

    // 2. Sculpted Royal Bodice, Collar & Waist Sash
    const bodiceProfile = [
      new THREE.Vector2(0.175, 1.02),
      new THREE.Vector2(0.165, 1.12),
      new THREE.Vector2(0.215, 1.28),
      new THREE.Vector2(0.22, 1.42),
      new THREE.Vector2(0.145, 1.5),
    ];
    const bodice = new THREE.Mesh(new THREE.LatheGeometry(bodiceProfile, 20), royalPurpleMat);
    bodice.castShadow = true;
    g.add(bodice);

    const whiteCollar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.032, 8, 18), gownWhiteMat);
    whiteCollar.rotation.x = Math.PI / 2;
    whiteCollar.position.y = 1.49;
    g.add(whiteCollar);

    // Gold Waist Girdle & Central Sapphire Brooch
    const girdle = new THREE.Mesh(new THREE.TorusGeometry(0.176, 0.026, 8, 20), goldMat);
    girdle.rotation.x = Math.PI / 2;
    girdle.position.y = 1.04;
    const waistBrooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), sapphireMat);
    waistBrooch.position.set(0, 1.04, 0.195);
    const chestBrooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.044, 0), goldMat);
    chestBrooch.position.set(0, 1.38, 0.22);
    const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), sapphireMat);
    chestGem.position.set(0, 1.38, 0.242);
    g.add(girdle, waistBrooch, chestBrooch, chestGem);

    // 3. Flowing Royal Cape on Back
    const capeShape = new THREE.Shape();
    capeShape.moveTo(-0.2, 0);
    capeShape.lineTo(0.2, 0);
    capeShape.lineTo(0.38, -1.18);
    capeShape.quadraticCurveTo(0, -1.26, -0.38, -1.18);
    capeShape.closePath();
    const capeGeo = new THREE.ExtrudeGeometry(capeShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 2,
    });
    const cape = new THREE.Mesh(capeGeo, royalPurpleMat);
    cape.position.set(0, 1.46, -0.17);
    cape.rotation.x = 0.24;
    cape.castShadow = true;
    g.add(cape);

    // 4. Sculpted Pauldrons, Articulated Arms & Royal Opera Gloves
    [-1, 1].forEach((side) => {
      const arm = new THREE.Group();
      arm.position.set(side * 0.255, 1.43, 0);

      // Ornate Golden & Rose Wing Pauldron
      const pauldron = new THREE.Mesh(
        new THREE.SphereGeometry(0.115, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
        goldMat
      );
      pauldron.scale.set(1.15, 0.85, 1.05);
      pauldron.rotation.z = side * -0.25;
      pauldron.castShadow = true;

      const puffSleeve = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), gownWhiteMat);
      puffSleeve.position.set(side * 0.015, -0.075, 0);

      const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.045, 0.22, 10), gownWhiteMat);
      upperArm.position.set(side * 0.02, -0.2, 0.01);
      upperArm.rotation.z = side * 0.14;
      upperArm.castShadow = true;

      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.012, 6, 12), goldMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.set(side * 0.032, -0.3, 0.025);

      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.036, 0.21, 10), gownWhiteMat);
      forearm.position.set(side * 0.03, -0.39, 0.065);
      forearm.rotation.x = -0.36;
      forearm.castShadow = true;

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), gownWhiteMat);
      hand.scale.set(0.85, 1.1, 0.72);
      hand.position.set(side * 0.028, -0.49, 0.105);

      arm.add(pauldron, puffSleeve, upperArm, cuff, forearm, hand);
      if (side === -1) arm.name = 'npcArmL';
      else arm.name = 'npcArmR';
      g.add(arm);
    });

    // 5. Graceful Neck, Choker & Sculpted Hylian Head / Face
    const head = new THREE.Group();
    head.name = 'npcHead';
    head.position.set(0, 1.54, 0);
    g.add(head);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.084, 0.14, 12), skinMat);
    neck.position.y = 0.02;
    const choker = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.012, 6, 14), goldMat);
    choker.rotation.x = Math.PI / 2;
    choker.position.y = 0.01;
    const chokerGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), roseAccentMat);
    chokerGem.position.set(0, 0.01, 0.082);
    head.add(neck, choker, chokerGem);

    const headProfile = [
      new THREE.Vector2(0.0, 0.03),
      new THREE.Vector2(0.095, 0.065),
      new THREE.Vector2(0.175, 0.145),
      new THREE.Vector2(0.205, 0.24),
      new THREE.Vector2(0.19, 0.34),
      new THREE.Vector2(0.105, 0.41),
      new THREE.Vector2(0.0, 0.43),
    ];
    const cranium = new THREE.Mesh(new THREE.LatheGeometry(headProfile, 24), skinMat);
    cranium.scale.set(0.92, 1.0, 1.0);
    cranium.castShadow = true;
    head.add(cranium);

    // Delicate Nose & Soft Royal Lips
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.056, 6), skinMat);
    nose.position.set(0, 0.18, 0.212);
    nose.rotation.x = Math.PI / 2.25;
    const lips = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.032, 4, 8), lipMat);
    lips.rotation.z = Math.PI / 2;
    lips.position.set(0, 0.118, 0.184);
    head.add(nose, lips);

    // Expressive Royal Hylian Eyes (Lashes, Sclera, Vivid Sky-Blue Iris, Pupil, Catchlights, Arched Brows)
    const scleraMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
    const irisMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.12 });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x070b14 });
    const lashMat = new THREE.MeshBasicMaterial({ color: 0x1e1810 });
    const catchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    [-1, 1].forEach((side) => {
      const ex = side * 0.072;
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), scleraMat);
      sclera.scale.set(1.06, 1.24, 0.42);
      sclera.position.set(ex, 0.21, 0.182);

      const lash = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.014, 0.02), lashMat);
      lash.position.set(ex, 0.25, 0.192);
      lash.rotation.z = side * -0.1;

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), irisMat);
      iris.scale.set(1.0, 1.22, 0.42);
      iris.position.set(ex - side * 0.002, 0.209, 0.194);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), pupilMat);
      pupil.scale.set(1.0, 1.2, 0.4);
      pupil.position.set(ex - side * 0.002, 0.209, 0.203);

      const catch1 = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), catchMat);
      catch1.position.set(ex + 0.009, 0.224, 0.209);
      const catch2 = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 6, 6), catchMat);
      catch2.position.set(ex - 0.008, 0.195, 0.208);

      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.013, 0.018), hairMat);
      brow.position.set(ex, 0.272, 0.19);
      brow.rotation.z = side * -0.12;

      head.add(sclera, lash, iris, pupil, catch1, catch2, brow);
    });

    // Pointed Hylian Ears & Golden Royal Earrings
    [-1, 1].forEach((side) => {
      const earShape = new THREE.Shape();
      earShape.moveTo(0, -0.042);
      earShape.quadraticCurveTo(0.095, -0.015, 0.21, 0.065);
      earShape.quadraticCurveTo(0.095, 0.072, 0, 0.042);
      earShape.closePath();
      const earGeo = new THREE.ExtrudeGeometry(earShape, {
        depth: 0.022,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 2,
      });
      const ear = new THREE.Mesh(earGeo, skinMat);
      ear.position.set(side * 0.175, 0.205, -0.015);
      ear.scale.x = side;
      ear.rotation.y = side * -0.35;
      ear.rotation.z = side * 0.16;

      const earring = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), goldMat);
      earring.position.set(side * 0.192, 0.148, 0.005);
      head.add(ear, earring);
    });

    // 6. Iconic Zelda Royal Hair (Sweeping Front Bangs, Twin Wrapped Side-Locks & Long Back Locks)
    const bangShape = new THREE.Shape();
    bangShape.moveTo(-0.065, 0);
    bangShape.quadraticCurveTo(0, 0.035, 0.065, 0);
    bangShape.quadraticCurveTo(0.042, -0.12, 0, -0.19);
    bangShape.quadraticCurveTo(-0.042, -0.12, -0.065, 0);
    const bangGeo = new THREE.ExtrudeGeometry(bangShape, {
      depth: 0.03,
      bevelEnabled: true,
      bevelThickness: 0.009,
      bevelSize: 0.009,
      bevelSegments: 2,
    });

    [-1, 1].forEach((side) => {
      const bang = new THREE.Mesh(bangGeo, hairMat);
      bang.position.set(side * 0.036, 0.34, 0.18);
      bang.rotation.z = side * 0.46;
      bang.rotation.x = -0.18;
      bang.rotation.y = side * 0.35;
      bang.castShadow = true;

      // Iconic Zelda Front Side-Locks wrapped in gold/rose hair rings
      const sideLock = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.024, 0.42, 10), hairMat);
      sideLock.position.set(side * 0.155, 0.06, 0.115);
      sideLock.rotation.z = side * 0.1;
      sideLock.castShadow = true;

      const hairBandTop = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.011, 6, 12), roseAccentMat);
      hairBandTop.rotation.x = Math.PI / 2;
      hairBandTop.position.set(side * 0.16, 0.14, 0.115);

      const hairBandLow = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.01, 6, 12), goldMat);
      hairBandLow.rotation.x = Math.PI / 2;
      hairBandLow.position.set(side * 0.145, -0.04, 0.115);

      head.add(bang, sideLock, hairBandTop, hairBandLow);
    });

    const hairDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.205, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hairMat
    );
    hairDome.position.set(0, 0.235, -0.025);
    hairDome.rotation.x = -0.35;
    hairDome.castShadow = true;

    const hairBackCurtain = new THREE.Mesh(
      new THREE.CylinderGeometry(0.185, 0.24, 0.56, 14),
      hairMat
    );
    hairBackCurtain.position.set(0, -0.02, -0.11);
    hairBackCurtain.rotation.x = 0.14;
    hairBackCurtain.castShadow = true;
    head.add(hairDome, hairBackCurtain);

    // 7. Ornate Royal Hylian Tiara & Winged Crown
    const tiaraBand = new THREE.Mesh(new THREE.TorusGeometry(0.188, 0.018, 8, 22), goldMat);
    tiaraBand.rotation.x = Math.PI / 2 + 0.12;
    tiaraBand.position.set(0, 0.335, 0.005);

    const tiaraPeak = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.14, 4), goldMat);
    tiaraPeak.position.set(0, 0.405, 0.18);
    tiaraPeak.rotation.x = -0.15;

    const tiaraJewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 0), sapphireMat);
    tiaraJewel.position.set(0, 0.37, 0.198);

    [-1, 1].forEach((side) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.02), goldMat);
      wing.position.set(side * 0.155, 0.375, 0.075);
      wing.rotation.z = side * 0.35;
      wing.rotation.y = side * -0.55;
      head.add(wing);
    });

    head.add(tiaraBand, tiaraPeak, tiaraJewel);
  } else if (kind === 'darunia') {
    // Upgraded Sculpted Darunia, Goron Patriarch (OoT 3D Chieftain)
    const rockSkin = new THREE.MeshStandardMaterial({ color: 0xc8925e, roughness: 0.74, metalness: 0.05 });
    const boulderMat = new THREE.MeshStandardMaterial({ color: 0x714d31, roughness: 0.88 });
    const crystalMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3, metalness: 0.35 });
    const sashMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.62 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.24, metalness: 0.88 });
    const beardMat = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.82 });

    // Sturdy Goron Legs & Flat Stone-Toed Feet
    [-1, 1].forEach((side) => {
      const lx = side * 0.34;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.56, 10), rockSkin);
      leg.position.set(lx, 0.32, 0);
      leg.castShadow = true;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.38), boulderMat);
      foot.position.set(lx, 0.07, 0.06);
      foot.castShadow = true;
      g.add(leg, foot);
    });

    // Broad Barrel Goron Torso + Layered Rock Back Shell + Mineral Spikes
    const bodyProfile = [
      new THREE.Vector2(0.42, 0.54),
      new THREE.Vector2(0.68, 0.78),
      new THREE.Vector2(0.74, 1.1),
      new THREE.Vector2(0.58, 1.44),
      new THREE.Vector2(0.36, 1.56),
    ];
    const body = new THREE.Mesh(new THREE.LatheGeometry(bodyProfile, 16), rockSkin);
    body.scale.set(1.06, 1.0, 0.92);
    body.castShadow = true;
    const backShell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.64, 1), boulderMat);
    backShell.scale.set(1.05, 1.15, 0.72);
    backShell.position.set(0, 1.12, -0.34);
    backShell.castShadow = true;
    g.add(body, backShell);

    [
      [0, 1.42, -0.68],
      [-0.3, 1.12, -0.68],
      [0.3, 1.12, -0.68],
      [0, 0.82, -0.64],
    ].forEach(([cx, cy, cz]) => {
      const rockSpike = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.32, 5), crystalMat);
      rockSpike.position.set(cx, cy, cz);
      rockSpike.rotation.x = -Math.PI / 2.2;
      g.add(rockSpike);
    });

    // Tribal Loincloth, Gold Goron Emblem & Tattoos
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.58, 0.18, 14), sashMat);
    belt.position.y = 0.62;
    const loincloth = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.1), sashMat);
    loincloth.position.set(0, 0.42, 0.52);
    const goronCrest = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 6, 12), goldMat);
    goronCrest.position.set(0, 0.62, 0.59);
    g.add(belt, loincloth, goronCrest);

    // Massive Muscular Goron Arms with Wrist Bands
    [-1, 1].forEach((side) => {
      const arm = new THREE.Group();
      arm.name = side === -1 ? 'npcArmL' : 'npcArmR';
      arm.position.set(side * 0.72, 1.38, 0.04);
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), rockSkin);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.42, 10), rockSkin);
      upper.position.y = -0.22;
      upper.castShadow = true;
      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.21, 0.44, 10), boulderMat);
      forearm.position.set(0, -0.54, 0.1);
      forearm.rotation.x = -0.35;
      forearm.castShadow = true;
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 6, 12), goldMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.set(0, -0.4, 0.04);
      const fist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), rockSkin);
      fist.position.set(0, -0.76, 0.18);
      arm.add(shoulder, upper, forearm, cuff, fist);
      g.add(arm);
    });

    // Expressive Sculpted Goron Chieftain Head (Stone Hair Crest, Brow, Eyes, Beard & Grin)
    const head = new THREE.Group();
    head.name = 'npcHead';
    head.position.set(0, 1.72, 0.08);
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.33, 14, 12), rockSkin);
    cranium.scale.set(1.06, 0.96, 1.02);
    cranium.castShadow = true;
    const rockyCrest = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), boulderMat);
    rockyCrest.scale.set(1.12, 0.8, 1.12);
    rockyCrest.position.set(0, 0.26, -0.05);
    const jawBeard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.24), beardMat);
    jawBeard.position.set(0, -0.22, 0.18);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), rockSkin);
    nose.position.set(0, -0.02, 0.34);
    const grin = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.018, 0.14, 4, 8),
      new THREE.MeshBasicMaterial({ color: 0xfef3c7 })
    );
    grin.rotation.z = Math.PI / 2;
    grin.position.set(0, -0.14, 0.31);
    [-1, 1].forEach((side) => {
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.05, 0.1), beardMat);
      brow.position.set(side * 0.12, 0.1, 0.3);
      brow.rotation.z = side * -0.18;
      const sclera = new THREE.Mesh(
        new THREE.SphereGeometry(0.052, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })
      );
      sclera.scale.set(1.1, 0.9, 0.5);
      sclera.position.set(side * 0.12, 0.03, 0.3);
      const pupil = new THREE.Mesh(
        new THREE.SphereGeometry(0.028, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x0f172a })
      );
      pupil.position.set(side * 0.12, 0.03, 0.325);
      head.add(brow, sclera, pupil);
    });
    head.add(cranium, rockyCrest, jawBeard, nose, grin);
    g.add(head);
  } else if (kind === 'ruto') {
    // Princess Ruto (Ocarina of Time / 3D Remaster aquatic anatomy)
    const zoraSkinMat = new THREE.MeshStandardMaterial({
      color: 0xbce9fa,
      roughness: 0.22,
      metalness: 0.14,
    });
    const zoraPatternMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.26,
      metalness: 0.18,
    });
    const zoraDeepFinMat = new THREE.MeshStandardMaterial({
      color: 0x1e40af,
      roughness: 0.3,
      metalness: 0.16,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.18,
      metalness: 0.94,
    });
    const sapphireMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      roughness: 0.1,
      metalness: 0.25,
    });

    // 1. Slender Zora Legs & Webbed Amphibious Feet (grounded at y = 0)
    [-1, 1].forEach((side) => {
      const lx = side * 0.125;
      const legProfile = [
        new THREE.Vector2(0.048, 0.04),
        new THREE.Vector2(0.056, 0.22),
        new THREE.Vector2(0.068, 0.42),
        new THREE.Vector2(0.088, 0.62),
        new THREE.Vector2(0.082, 0.7),
      ];
      const leg = new THREE.Mesh(new THREE.LatheGeometry(legProfile, 14), zoraSkinMat);
      leg.position.set(lx, 0, 0);
      leg.castShadow = true;

      // Royal-blue biological ankle/shin gradient band
      const shinBand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.064, 0.052, 0.28, 12),
        zoraPatternMat
      );
      shinBand.position.set(lx, 0.18, 0);

      // Webbed Fin-Foot
      const footShape = new THREE.Shape();
      footShape.moveTo(-0.045, -0.04);
      footShape.lineTo(0.045, -0.04);
      footShape.lineTo(0.085, 0.22);
      footShape.quadraticCurveTo(0, 0.26, -0.085, 0.22);
      footShape.closePath();
      const footGeo = new THREE.ExtrudeGeometry(footShape, {
        depth: 0.032,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 2,
      });
      const foot = new THREE.Mesh(footGeo, zoraDeepFinMat);
      foot.rotation.x = Math.PI / 2;
      foot.position.set(lx, 0.038, 0.02);
      foot.castShadow = true;

      g.add(leg, shinBand, foot);
    });

    // 2. Slender Torso with Biological Royal-Blue Markings & Hip Fins
    const torsoProfile = [
      new THREE.Vector2(0.158, 0.66),
      new THREE.Vector2(0.175, 0.76),
      new THREE.Vector2(0.125, 0.92),
      new THREE.Vector2(0.168, 1.12),
      new THREE.Vector2(0.18, 1.24),
      new THREE.Vector2(0.095, 1.31),
    ];
    const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 20), zoraSkinMat);
    torso.castShadow = true;
    torso.receiveShadow = true;
    g.add(torso);

    // Biological Leotard / Waist Marking Overlay
    const lowerPattern = new THREE.Mesh(
      new THREE.CylinderGeometry(0.132, 0.178, 0.24, 18),
      zoraPatternMat
    );
    lowerPattern.position.y = 0.77;
    const chestPattern = new THREE.Mesh(
      new THREE.CylinderGeometry(0.172, 0.136, 0.22, 18),
      zoraPatternMat
    );
    chestPattern.position.y = 1.07;
    g.add(lowerPattern, chestPattern);

    // Royal Gold Necklace + Zora's Sapphire Medallion
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.016, 6, 18), goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.28;
    const pendant = new THREE.Mesh(new THREE.OctahedronGeometry(0.044, 0), sapphireMat);
    pendant.position.set(0, 1.21, 0.175);
    const pendantRim = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.009, 6, 12), goldMat);
    pendantRim.position.set(0, 1.21, 0.175);
    g.add(collar, pendant, pendantRim);

    // Sleek Dorsal Spine Fin & Twin Hip Finlets
    const dorsalShape = new THREE.Shape();
    dorsalShape.moveTo(0, 0);
    dorsalShape.quadraticCurveTo(-0.18, -0.1, -0.22, -0.35);
    dorsalShape.lineTo(0, -0.42);
    dorsalShape.closePath();
    const dorsalFin = new THREE.Mesh(
      new THREE.ExtrudeGeometry(dorsalShape, { depth: 0.018, bevelEnabled: false }),
      zoraDeepFinMat
    );
    dorsalFin.rotation.y = Math.PI / 2;
    dorsalFin.position.set(-0.009, 1.22, -0.14);
    g.add(dorsalFin);

    // 3. Articulated Slender Arms with Sweeping Forearm Wing-Fins
    const armFinShape = new THREE.Shape();
    armFinShape.moveTo(0, 0.16);
    armFinShape.quadraticCurveTo(0.24, 0.08, 0.26, -0.16);
    armFinShape.quadraticCurveTo(0.12, -0.28, 0, -0.22);
    armFinShape.closePath();
    const armFinGeo = new THREE.ExtrudeGeometry(armFinShape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
    });

    [-1, 1].forEach((side) => {
      const arm = new THREE.Group();
      arm.position.set(side * 0.205, 1.23, 0);
      arm.rotation.z = side * 0.16;

      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), zoraSkinMat);
      const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.038, 0.22, 10), zoraSkinMat);
      upperArm.position.y = -0.11;
      upperArm.castShadow = true;

      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.032, 0.22, 10), zoraPatternMat);
      forearm.position.set(0, -0.31, 0.04);
      forearm.rotation.x = -0.28;
      forearm.castShadow = true;

      const armFin = new THREE.Mesh(armFinGeo, zoraDeepFinMat);
      armFin.scale.x = side;
      armFin.position.set(side * 0.025, -0.28, 0.01);
      armFin.rotation.y = side * -0.45;
      armFin.rotation.x = -0.22;
      armFin.castShadow = true;

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), zoraPatternMat);
      hand.scale.set(0.8, 1.25, 0.65);
      hand.position.set(0, -0.43, 0.08);

      arm.add(shoulder, upperArm, forearm, armFin, hand);
      if (side === -1) arm.name = 'npcArmL';
      else arm.name = 'npcArmR';
      g.add(arm);
    });

    // 4. Hammerhead-Inspired Zora Head, Crown Fins & Signature "Four Eyes" Detail
    const head = new THREE.Group();
    head.name = 'npcHead';
    head.position.set(0, 1.35, 0);
    g.add(head);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.078, 0.12, 12), zoraSkinMat);
    neck.position.y = 0.02;
    head.add(neck);

    // Broad, Hammerhead-Tapered Cranium
    const headProfile = [
      new THREE.Vector2(0.0, 0.04),
      new THREE.Vector2(0.11, 0.08),
      new THREE.Vector2(0.195, 0.18),
      new THREE.Vector2(0.225, 0.29),
      new THREE.Vector2(0.195, 0.39),
      new THREE.Vector2(0.095, 0.45),
      new THREE.Vector2(0.0, 0.46),
    ];
    const cranium = new THREE.Mesh(new THREE.LatheGeometry(headProfile, 22), zoraSkinMat);
    cranium.scale.set(1.24, 0.96, 0.94);
    cranium.castShadow = true;
    head.add(cranium);

    // Subtle Aquatic Mouth
    const mouth = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.008, 0.036, 4, 8),
      new THREE.MeshBasicMaterial({ color: 0x0369a1 })
    );
    mouth.rotation.z = Math.PI / 2;
    mouth.position.set(0, 0.12, 0.192);
    head.add(mouth);

    // Lower Primary Facial Eyes (Sclera, Golden-Amber Iris, Pupil, Catchlight)
    const scleraMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15 });
    const zoraIrisMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.12 });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const catchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const upperEyeMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a8a,
      emissive: 0x0284c7,
      emissiveIntensity: 0.25,
      roughness: 0.15,
    });

    [-1, 1].forEach((side) => {
      // Primary Facial Eye
      const ex = side * 0.092;
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), scleraMat);
      sclera.scale.set(1.15, 1.1, 0.45);
      sclera.position.set(ex, 0.2, 0.185);
      sclera.rotation.y = side * 0.22;

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), zoraIrisMat);
      iris.scale.set(1.05, 1.1, 0.45);
      iris.position.set(ex + side * 0.003, 0.2, 0.198);
      iris.rotation.y = side * 0.22;

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), pupilMat);
      pupil.scale.set(0.9, 1.2, 0.4);
      pupil.position.set(ex + side * 0.005, 0.2, 0.207);

      const catchDot = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 6, 6), catchMat);
      catchDot.position.set(ex + side * 0.012, 0.214, 0.213);

      // Iconic Hammerhead Lateral Bulge & Upper Sensory/Eye Marking
      const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), zoraPatternMat);
      lobe.scale.set(1.25, 0.72, 1.05);
      lobe.position.set(side * 0.225, 0.3, -0.015);
      lobe.rotation.z = side * 0.22;
      lobe.castShadow = true;

      const upperEye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), upperEyeMat);
      upperEye.scale.set(0.95, 1.15, 0.55);
      upperEye.position.set(side * 0.245, 0.305, 0.095);
      upperEye.rotation.y = side * 0.55;

      const upperCatch = new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 6), catchMat);
      upperCatch.position.set(side * 0.258, 0.316, 0.112);

      head.add(sclera, iris, pupil, catchDot, lobe, upperEye, upperCatch);
    });

    // Sweeping Twin Crown Head-Fins + Central Flowing Aquatic Tail Crest
    const sideHeadFinShape = new THREE.Shape();
    sideHeadFinShape.moveTo(0, 0);
    sideHeadFinShape.quadraticCurveTo(0.28, 0.08, 0.42, -0.14);
    sideHeadFinShape.quadraticCurveTo(0.32, -0.38, 0.1, -0.34);
    sideHeadFinShape.quadraticCurveTo(0.04, -0.16, 0, 0);
    const sideHeadFinGeo = new THREE.ExtrudeGeometry(sideHeadFinShape, {
      depth: 0.02,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 2,
    });

    [-1, 1].forEach((side) => {
      const hFin = new THREE.Mesh(sideHeadFinGeo, zoraDeepFinMat);
      hFin.scale.x = side;
      hFin.position.set(side * 0.2, 0.32, -0.05);
      hFin.rotation.y = side * -0.95;
      hFin.rotation.x = -0.18;
      hFin.castShadow = true;
      head.add(hFin);
    });

    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.38, -0.06),
      new THREE.Vector3(0, 0.34, -0.28),
      new THREE.Vector3(0, 0.16, -0.44),
      new THREE.Vector3(0, -0.08, -0.5),
    ]);
    const tailGeo = new THREE.TubeGeometry(tailCurve, 12, 0.115, 10, false);
    const tailPos = tailGeo.attributes.position;
    for (let i = 0; i < tailPos.count; i++) {
      const tz = tailPos.getZ(i);
      const factor = 1 - THREE.MathUtils.clamp((-tz - 0.06) / 0.46, 0, 0.85);
      tailPos.setX(i, tailPos.getX(i) * factor);
    }
    tailGeo.computeVertexNormals();
    const headTail = new THREE.Mesh(tailGeo, zoraPatternMat);
    headTail.castShadow = true;
    head.add(headTail);
  } else if (kind === 'sheik') {
    // Upgraded Sheik (Sheikah Warrior Persona of Zelda — OoT 3D Switch-Remake Detail)
    const suitMat = new THREE.MeshStandardMaterial({
      map: textures.tunicCloth,
      color: 0x1e2952,
      roughness: 0.58,
      metalness: 0.08,
    });
    const wrapMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 });
    const scarfMat = new THREE.MeshStandardMaterial({ color: 0x3b4d82, roughness: 0.65 });
    const crestRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfbe0cc, roughness: 0.48 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0xeab346, roughness: 0.36 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.2, metalness: 0.9 });

    [-1, 1].forEach((side) => {
      const lx = side * 0.13;
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.066, 0.4, 10), suitMat);
      thigh.position.set(lx, 0.54, 0);
      thigh.castShadow = true;
      const shinWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.36, 10), wrapMat);
      shinWrap.position.set(lx, 0.22, 0);
      const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.11, 5, 8), wrapMat);
      boot.rotation.x = Math.PI / 2;
      boot.position.set(lx, 0.055, 0.05);
      g.add(thigh, shinWrap, boot);
    });

    const torsoProfile = [
      new THREE.Vector2(0.155, 0.7),
      new THREE.Vector2(0.145, 0.88),
      new THREE.Vector2(0.198, 1.15),
      new THREE.Vector2(0.205, 1.32),
      new THREE.Vector2(0.125, 1.4),
    ];
    const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 16), suitMat);
    torso.castShadow = true;
    const chestTabard = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.5, 0.34), scarfMat);
    chestTabard.position.set(0, 1.08, 0.02);
    const eyeCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.058, 0), crestRedMat);
    eyeCrest.scale.set(1.25, 0.75, 0.35);
    eyeCrest.position.set(0, 1.14, 0.2);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.175, 0.12, 14), wrapMat);
    belt.position.y = 0.76;
    const harp = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.02, 6, 16, Math.PI * 1.45), goldMat);
    harp.position.set(-0.24, 0.9, 0.04);
    harp.rotation.y = Math.PI / 2;
    g.add(torso, chestTabard, eyeCrest, belt, harp);

    [-1, 1].forEach((side) => {
      const arm = new THREE.Group();
      arm.name = side === -1 ? 'npcArmL' : 'npcArmR';
      arm.position.set(side * 0.23, 1.32, 0);
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), scarfMat);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.046, 0.24, 10), suitMat);
      upper.position.y = -0.12;
      const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.044, 0.24, 10), wrapMat);
      bracer.position.set(0, -0.33, 0.04);
      bracer.rotation.x = -0.32;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), skinMat);
      hand.position.set(0, -0.46, 0.09);
      arm.add(pauldron, upper, bracer, hand);
      g.add(arm);
    });

    const head = new THREE.Group();
    head.name = 'npcHead';
    head.position.set(0, 1.45, 0);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.12, 10), scarfMat);
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 14), skinMat);
    cranium.position.y = 0.18;
    cranium.castShadow = true;
    const mask = new THREE.Mesh(new THREE.CylinderGeometry(0.196, 0.158, 0.19, 14), wrapMat);
    mask.position.set(0, 0.12, 0.015);
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.205, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      scarfMat
    );
    hood.position.y = 0.21;
    const cowlDrape = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 8), scarfMat);
    cowlDrape.position.set(0, 0.14, -0.18);
    cowlDrape.rotation.x = 0.58;
    const ponytail = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.36, 8), hairMat);
    ponytail.position.set(0, 0.1, -0.22);
    ponytail.rotation.x = 0.65;
    [-1, 1].forEach((side) => {
      const bang = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.18, 6), hairMat);
      bang.position.set(side * 0.085, 0.24, 0.16);
      bang.rotation.z = side * 0.4;
      bang.rotation.x = Math.PI - 0.25;
      const sclera = new THREE.Mesh(
        new THREE.SphereGeometry(0.036, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })
      );
      sclera.scale.set(1.1, 1.15, 0.42);
      sclera.position.set(side * 0.068, 0.205, 0.17);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), crestRedMat);
      eye.scale.set(1, 1.15, 0.45);
      eye.position.set(side * 0.068, 0.205, 0.182);
      head.add(bang, sclera, eye);
    });
    head.add(neck, cranium, mask, hood, cowlDrape, ponytail);
    g.add(head);
  } else if (kind === 'saria') {
    // Upgraded Saria (Kokiri Girl & Sage of Forest — Sculpted Lathe Body, Hair Bob, Ocarina & Expressive Eyes)
    const tunicMat = new THREE.MeshStandardMaterial({ map: textures.tunicCloth, color: 0x16a34a, roughness: 0.68 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.4 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfbe0cc, roughness: 0.48 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x6b3b1a, roughness: 0.65 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.88 });
    const irisMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.15 });

    [-1, 1].forEach((side) => {
      const lx = side * 0.105;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.046, 0.34, 10), skinMat);
      leg.position.set(lx, 0.38, 0);
      const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.058, 0.22, 10), bootMat);
      boot.position.set(lx, 0.14, 0);
      const toe = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.08, 4, 8), bootMat);
      toe.rotation.x = Math.PI / 2;
      toe.position.set(lx, 0.048, 0.04);
      g.add(leg, boot, toe);
    });

    const tunicProfile = [
      new THREE.Vector2(0.24, 0.48),
      new THREE.Vector2(0.16, 0.72),
      new THREE.Vector2(0.185, 0.94),
      new THREE.Vector2(0.115, 1.04),
    ];
    const tunic = new THREE.Mesh(new THREE.LatheGeometry(tunicProfile, 18), tunicMat);
    tunic.castShadow = true;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.025, 6, 16), goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.02;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.175, 0.06, 14), bootMat);
    belt.position.y = 0.72;
    // Fairy Ocarina worn at hip
    const fairyOca = new THREE.Mesh(
      new THREE.SphereGeometry(0.058, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.45 })
    );
    fairyOca.scale.set(1.2, 0.7, 0.85);
    fairyOca.position.set(0.18, 0.68, 0.06);
    g.add(tunic, collar, belt, fairyOca);

    [-1, 1].forEach((side) => {
      const arm = new THREE.Group();
      arm.name = side === -1 ? 'npcArmL' : 'npcArmR';
      arm.position.set(side * 0.21, 0.98, 0);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.18, 10), tunicMat);
      sleeve.position.y = -0.09;
      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.034, 0.18, 10), skinMat);
      forearm.position.y = -0.25;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), skinMat);
      hand.position.y = -0.35;
      arm.add(sleeve, forearm, hand);
      g.add(arm);
    });

    const head = new THREE.Group();
    head.name = 'npcHead';
    head.position.set(0, 1.08, 0);
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 14), skinMat);
    cranium.position.y = 0.17;
    cranium.castShadow = true;
    const smile = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.008, 0.036, 4, 8),
      new THREE.MeshBasicMaterial({ color: 0xd97070 })
    );
    smile.rotation.z = Math.PI / 2;
    smile.position.set(0, 0.095, 0.172);
    const hairDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.64),
      hairMat
    );
    hairDome.position.set(0, 0.19, -0.02);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.02, 6, 18), goldMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.25;
    [-1, 1].forEach((side) => {
      const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.048, 0.25, 10), hairMat);
      bob.position.set(side * 0.155, 0.12, -0.02);
      bob.rotation.z = side * -0.15;
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.12, 5), skinMat);
      ear.position.set(side * 0.21, 0.17, 0);
      ear.rotation.z = side * -1.15;
      const sclera = new THREE.Mesh(
        new THREE.SphereGeometry(0.036, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })
      );
      sclera.scale.set(1.06, 1.2, 0.42);
      sclera.position.set(side * 0.066, 0.17, 0.165);
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), irisMat);
      iris.scale.set(1, 1.2, 0.42);
      iris.position.set(side * 0.066, 0.17, 0.176);
      const catchDot = new THREE.Mesh(
        new THREE.SphereGeometry(0.007, 6, 6),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      catchDot.position.set(side * 0.072, 0.182, 0.184);
      head.add(bob, ear, sclera, iris, catchDot);
    });
    head.add(cranium, smile, hairDome, band);
    g.add(head);
  } else if (kind === 'malon') {
    // Upgraded Malon (Lon Lon Ranch Maiden — Sculpted Dress, Ruffled Apron, Auburn Locks & Bow)
    const dressMat = new THREE.MeshStandardMaterial({ map: textures.tunicCloth, color: 0x6d28d9, roughness: 0.6 });
    const apronMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.36 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfbe0cc, roughness: 0.48 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x5c331a, roughness: 0.62 });
    const broochMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.9 });
    const irisMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.14 });

    const skirtProfile = [
      new THREE.Vector2(0.42, 0.04),
      new THREE.Vector2(0.32, 0.42),
      new THREE.Vector2(0.18, 0.88),
      new THREE.Vector2(0.175, 1.18),
      new THREE.Vector2(0.115, 1.28),
    ];
    const body = new THREE.Mesh(new THREE.LatheGeometry(skirtProfile, 20), dressMat);
    body.castShadow = true;
    const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.18, 0.36, 16), apronMat);
    bodice.position.y = 1.05;
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.68, 0.08), apronMat);
    apron.position.set(0, 0.48, 0.24);
    apron.rotation.x = -0.16;
    const brooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.046, 0), broochMat);
    brooch.position.set(0, 1.18, 0.185);
    [-0.11, 0.11].forEach((bx) => {
      const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.1, 4, 8), bootMat);
      boot.rotation.x = Math.PI / 2;
      boot.position.set(bx, 0.055, 0.08);
      g.add(boot);
    });
    g.add(body, bodice, apron, brooch);

    [-1, 1].forEach((side) => {
      const arm = new THREE.Group();
      arm.name = side === -1 ? 'npcArmL' : 'npcArmR';
      arm.position.set(side * 0.21, 1.2, 0);
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), apronMat);
      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.34, 10), skinMat);
      forearm.position.y = -0.2;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), skinMat);
      hand.position.y = -0.39;
      arm.add(puff, forearm, hand);
      g.add(arm);
    });

    const head = new THREE.Group();
    head.name = 'npcHead';
    head.position.set(0, 1.32, 0);
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 14), skinMat);
    cranium.position.y = 0.18;
    cranium.castShadow = true;
    const hairBack = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.52, 14), hairMat);
    hairBack.position.set(0, 0.02, -0.09);
    const hairTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.198, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
      hairMat
    );
    hairTop.position.set(0, 0.2, -0.02);
    const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.192, 0.02, 6, 18), apronMat);
    ribbon.rotation.x = Math.PI / 2;
    ribbon.position.y = 0.28;
    const smile = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.008, 0.035, 4, 8),
      new THREE.MeshBasicMaterial({ color: 0xd97070 })
    );
    smile.rotation.z = Math.PI / 2;
    smile.position.set(0, 0.1, 0.175);
    [-1, 1].forEach((side) => {
      const sideCurl = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.028, 0.36, 10), hairMat);
      sideCurl.position.set(side * 0.145, 0.06, 0.1);
      const sclera = new THREE.Mesh(
        new THREE.SphereGeometry(0.036, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })
      );
      sclera.scale.set(1.06, 1.2, 0.42);
      sclera.position.set(side * 0.066, 0.18, 0.165);
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), irisMat);
      iris.scale.set(1, 1.2, 0.42);
      iris.position.set(side * 0.066, 0.18, 0.176);
      head.add(sideCurl, sclera, iris);
    });
    head.add(cranium, hairBack, hairTop, ribbon, smile);
    g.add(head);
  } else if (kind === 'talon') {
    // Upgraded Talon (Lon Lon Ranch Owner — Overalls, Brass Buttons, Bushy Mustache & Red Cap)
    const overallMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.72 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.68 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf6c9a5, roughness: 0.52 });
    const hatMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.65 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.75 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.85 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x3f1d0b, roughness: 0.75 });

    [-0.18, 0.18].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.44, 10), overallMat);
      leg.position.set(lx, 0.28, 0);
      const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.14, 5, 8), bootMat);
      boot.rotation.x = Math.PI / 2;
      boot.position.set(lx, 0.08, 0.06);
      g.add(leg, boot);
    });

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), overallMat);
    belly.scale.set(1.06, 1.04, 0.96);
    belly.position.y = 0.78;
    belly.castShadow = true;
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.39, 0.44, 14), shirtMat);
    chest.position.y = 1.15;
    [-0.15, 0.15].forEach((sx) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.08), overallMat);
      strap.position.set(sx, 1.14, 0.32);
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 8), goldMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(sx, 1.0, 0.38);
      g.add(strap, btn);
    });
    g.add(belly, chest);

    [-1, 1].forEach((side) => {
      const arm = new THREE.Group();
      arm.name = side === -1 ? 'npcArmL' : 'npcArmR';
      arm.position.set(side * 0.42, 1.24, 0);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.38, 10), shirtMat);
      sleeve.position.y = -0.18;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), skinMat);
      hand.position.y = -0.4;
      arm.add(sleeve, hand);
      g.add(arm);
    });

    const head = new THREE.Group();
    head.name = 'npcHead';
    head.position.set(0, 1.38, 0);
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), skinMat);
    cranium.position.y = 0.2;
    cranium.castShadow = true;
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), skinMat);
    nose.position.set(0, 0.18, 0.24);
    const mustache = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.18, 6, 10), hairMat);
    mustache.rotation.z = Math.PI / 2;
    mustache.position.set(0, 0.11, 0.225);
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.255, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      hatMat
    );
    cap.position.set(0, 0.25, -0.02);
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 12, 1, false, -0.8, 1.6), hatMat);
    visor.position.set(0, 0.28, 0.14);
    const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), goldMat);
    emblem.position.set(0, 0.36, 0.23);
    [-1, 1].forEach((side) => {
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.026, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x0f172a })
      );
      eye.position.set(side * 0.08, 0.23, 0.22);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.03), hairMat);
      brow.position.set(side * 0.08, 0.27, 0.225);
      head.add(eye, brow);
    });
    head.add(cranium, nose, mustache, cap, visor, emblem);
    g.add(head);
  } else if (kind === 'impa') {
    // Upgraded Impa (Sheikah Guardian — Sculpted Ninja Armor, Eye Crest, Forearm Wraps & Silver Ponytail)
    const armorMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.58 });
    const scarfMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.68 });
    const redMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf5d0b5, roughness: 0.48 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.24, metalness: 0.88 });

    [-1, 1].forEach((side) => {
      const lx = side * 0.14;
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.072, 0.44, 10), armorMat);
      thigh.position.set(lx, 0.62, 0);
      const greave = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.068, 0.4, 10), scarfMat);
      greave.position.set(lx, 0.24, 0);
      const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.12, 4, 8), armorMat);
      boot.rotation.x = Math.PI / 2;
      boot.position.set(lx, 0.06, 0.05);
      g.add(thigh, greave, boot);
    });

    const torsoProfile = [
      new THREE.Vector2(0.175, 0.82),
      new THREE.Vector2(0.165, 1.02),
      new THREE.Vector2(0.225, 1.32),
      new THREE.Vector2(0.23, 1.48),
      new THREE.Vector2(0.135, 1.56),
    ];
    const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 16), armorMat);
    torso.castShadow = true;
    const breastplate = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.28), scarfMat);
    breastplate.position.set(0, 1.34, 0.06);
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.062, 0), redMat);
    crest.scale.set(1.2, 0.8, 0.35);
    crest.position.set(0, 1.36, 0.215);
    const shoulderScarf = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.04, 6, 14), scarfMat);
    shoulderScarf.rotation.x = Math.PI / 2;
    shoulderScarf.position.y = 1.54;
    g.add(torso, breastplate, crest, shoulderScarf);

    [-1, 1].forEach((side) => {
      const arm = new THREE.Group();
      arm.name = side === -1 ? 'npcArmL' : 'npcArmR';
      arm.position.set(side * 0.26, 1.46, 0);
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), armorMat);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.24, 10), armorMat);
      upper.position.y = -0.14;
      const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.044, 0.22, 10), scarfMat);
      bracer.position.set(0, -0.34, 0.04);
      bracer.rotation.x = -0.3;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), skinMat);
      hand.position.set(0, -0.46, 0.09);
      arm.add(pauldron, upper, bracer, hand);
      g.add(arm);
    });

    const head = new THREE.Group();
    head.name = 'npcHead';
    head.position.set(0, 1.6, 0);
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 14), skinMat);
    cranium.position.y = 0.18;
    cranium.castShadow = true;
    const hairTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      scarfMat
    );
    hairTop.position.y = 0.21;
    const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.018, 6, 18), goldMat);
    circlet.rotation.x = Math.PI / 2;
    circlet.position.y = 0.27;
    const ponytail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.56, 10), scarfMat);
    ponytail.position.set(0, 0.12, -0.22);
    ponytail.rotation.x = 0.56;
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.13, 5), skinMat);
      ear.position.set(side * 0.21, 0.18, 0);
      ear.rotation.z = side * -1.15;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), redMat);
      eye.position.set(side * 0.068, 0.19, 0.175);
      head.add(ear, eye);
    });
    head.add(cranium, hairTop, circlet, ponytail);
    g.add(head);
  } else if (kind === 'nabooru') {
    // Upgraded Nabooru (Gerudo Sage of Spirit — Draped Crimson Skirt, Gold Armor, Twin Red Hair Locks & Scimitar)
    const gerudoMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.55 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.18, metalness: 0.92 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xc28a5c, roughness: 0.48 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.36 });
    const rubyMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });

    const skirtProfile = [
      new THREE.Vector2(0.3, 0.04),
      new THREE.Vector2(0.24, 0.45),
      new THREE.Vector2(0.175, 0.84),
    ];
    const skirt = new THREE.Mesh(new THREE.LatheGeometry(skirtProfile, 18), gerudoMat);
    skirt.castShadow = true;
    const goldBelt = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 6, 18), goldMat);
    goldBelt.rotation.x = Math.PI / 2;
    goldBelt.position.y = 0.84;
    const beltGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), rubyMat);
    beltGem.position.set(0, 0.84, 0.2);

    const torsoProfile = [
      new THREE.Vector2(0.155, 0.84),
      new THREE.Vector2(0.135, 1.02),
      new THREE.Vector2(0.185, 1.24),
      new THREE.Vector2(0.11, 1.38),
    ];
    const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 16), skinMat);
    torso.castShadow = true;
    const chestArmor = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.175, 0.22, 14), goldMat);
    chestArmor.position.y = 1.2;
    const scimitarSheath = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.04), goldMat);
    scimitarSheath.position.set(-0.22, 0.74, -0.08);
    scimitarSheath.rotation.x = 0.45;
    g.add(skirt, goldBelt, beltGem, torso, chestArmor, scimitarSheath);

    [-1, 1].forEach((side) => {
      const arm = new THREE.Group();
      arm.name = side === -1 ? 'npcArmL' : 'npcArmR';
      arm.position.set(side * 0.21, 1.3, 0);
      const armband = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.015, 6, 12), goldMat);
      armband.rotation.x = Math.PI / 2;
      armband.position.y = -0.14;
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.04, 0.24, 10), skinMat);
      upper.position.y = -0.12;
      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.22, 10), skinMat);
      forearm.position.set(0, -0.32, 0.04);
      forearm.rotation.x = -0.3;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), skinMat);
      hand.position.set(0, -0.43, 0.08);
      arm.add(upper, armband, forearm, hand);
      g.add(arm);
    });

    const head = new THREE.Group();
    head.name = 'npcHead';
    head.position.set(0, 1.4, 0);
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.185, 16, 14), skinMat);
    cranium.position.y = 0.18;
    cranium.castShadow = true;
    const hairCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.198, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
      hairMat
    );
    hairCrown.position.y = 0.2;
    const ponytail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.68, 10), hairMat);
    ponytail.position.set(0, 0.12, -0.2);
    ponytail.rotation.x = 0.42;
    const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.192, 0.022, 6, 18), goldMat);
    circlet.rotation.x = Math.PI / 2;
    circlet.position.y = 0.27;
    const foreheadGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), rubyMat);
    foreheadGem.position.set(0, 0.27, 0.195);
    [-1, 1].forEach((side) => {
      const lock = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.022, 0.34, 8), hairMat);
      lock.position.set(side * 0.15, 0.08, 0.11);
      const earring = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 6, 10), goldMat);
      earring.position.set(side * 0.19, 0.12, 0);
      const sclera = new THREE.Mesh(
        new THREE.SphereGeometry(0.034, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })
      );
      sclera.scale.set(1.08, 1.15, 0.42);
      sclera.position.set(side * 0.068, 0.18, 0.168);
      const iris = new THREE.Mesh(
        new THREE.SphereGeometry(0.022, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.15 })
      );
      iris.scale.set(1, 1.15, 0.42);
      iris.position.set(side * 0.068, 0.18, 0.178);
      head.add(lock, earring, sclera, iris);
    });
    head.add(cranium, hairCrown, ponytail, circlet, foreheadGem);
    g.add(head);
  } else if (kind === 'kaepora') {
    // Upgraded Kaepora Gaebora (Giant Sage Owl — Feathered Layered Wings, Hooked Beak, Ear Tufts & Carved Perch)
    const featherMat = new THREE.MeshStandardMaterial({ color: 0x785032, roughness: 0.78 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: 0xe7d6bc, roughness: 0.84 });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const postMat = new THREE.MeshStandardMaterial({ map: textures.stone, color: 0x64748b, roughness: 0.88 });

    const postBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.24, 8), postMat);
    postBase.position.y = 0.12;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.9, 8), postMat);
    post.position.y = 0.56;
    post.castShadow = true;
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), featherMat);
    body.scale.set(1.04, 1.36, 0.92);
    body.position.y = 1.42;
    body.castShadow = true;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 10), bellyMat);
    belly.scale.set(1, 1.2, 0.75);
    belly.position.set(0, 1.38, 0.16);
    g.add(postBase, post, body, belly);

    [-1, 1].forEach((side) => {
      const wing = new THREE.Group();
      wing.name = side === -1 ? 'npcArmL' : 'npcArmR';
      wing.position.set(side * 0.36, 1.56, 0);
      const wingMesh = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), featherMat);
      wingMesh.scale.set(0.42, 1.65, 0.85);
      wingMesh.position.set(side * 0.04, -0.22, -0.04);
      wingMesh.rotation.z = side * 0.18;
      wingMesh.castShadow = true;
      wing.add(wingMesh);
      g.add(wing);
    });

    const head = new THREE.Group();
    head.name = 'npcHead';
    head.position.set(0, 1.94, 0.04);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), featherMat);
    skull.castShadow = true;
    const facialDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 14), bellyMat);
    facialDisc.rotation.x = Math.PI / 2;
    facialDisc.position.set(0, 0, 0.22);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 5), beakMat);
    beak.position.set(0, -0.03, 0.3);
    beak.rotation.x = Math.PI / 1.85;
    [-1, 1].forEach((side) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), eyeMat);
      eye.position.set(side * 0.1, 0.03, 0.25);
      const pupil = new THREE.Mesh(
        new THREE.SphereGeometry(0.03, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x0f172a })
      );
      pupil.position.set(side * 0.1, 0.03, 0.295);
      const earTuft = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 6), bellyMat);
      earTuft.position.set(side * 0.19, 0.25, 0.02);
      earTuft.rotation.z = side * -0.45;
      head.add(eye, pupil, earTuft);
    });
    head.add(skull, facialDisc, beak);
    g.add(head);
  } else {
    // Upgraded Rauru, Ancient Sage of Light (Ceremonial Robes, Light Medallion Chest Seal, Beard & Sage Staff)
    const robeMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 });
    const blueRobeMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.52 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.2, metalness: 0.92 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf6c9a5, roughness: 0.5 });
    const beardMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 });
    const lightGlowMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

    const robeProfile = [
      new THREE.Vector2(0.46, 0.02),
      new THREE.Vector2(0.36, 0.65),
      new THREE.Vector2(0.27, 1.25),
      new THREE.Vector2(0.18, 1.44),
    ];
    const robe = new THREE.Mesh(new THREE.LatheGeometry(robeProfile, 18), robeMat);
    robe.castShadow = true;
    const mantle = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.45, 14), blueRobeMat);
    mantle.position.y = 1.25;
    const stole = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.18, 0.44), goldMat);
    stole.position.set(0, 0.86, 0.04);
    const chestSeal = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), lightGlowMat);
    chestSeal.position.set(0, 1.28, 0.28);
    g.add(robe, mantle, stole, chestSeal);

    [-1, 1].forEach((side) => {
      const arm = new THREE.Group();
      arm.name = side === -1 ? 'npcArmL' : 'npcArmR';
      arm.position.set(side * 0.28, 1.38, 0);
      const sleeve = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.46, 10), robeMat);
      sleeve.position.y = -0.22;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), skinMat);
      hand.position.y = -0.46;
      arm.add(sleeve, hand);
      if (side === 1) {
        const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.65, 8), goldMat);
        staff.position.set(0.06, -0.35, 0.14);
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), lightGlowMat);
        orb.position.set(0.06, 0.5, 0.14);
        arm.add(staff, orb);
      }
      g.add(arm);
    });

    const head = new THREE.Group();
    head.name = 'npcHead';
    head.position.set(0, 1.46, 0);
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 14), skinMat);
    cranium.position.y = 0.2;
    cranium.castShadow = true;
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.42, 8), beardMat);
    beard.position.set(0, -0.02, 0.14);
    beard.rotation.x = Math.PI;
    const mustache = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.14, 4, 8), beardMat);
    mustache.rotation.z = Math.PI / 2;
    mustache.position.set(0, 0.12, 0.2);
    const hairBack = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.22, 0.18, 12, 1, false, Math.PI * 0.65, Math.PI * 1.7), beardMat);
    hairBack.position.y = 0.2;
    const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.02, 6, 18), goldMat);
    circlet.rotation.x = Math.PI / 2;
    circlet.position.y = 0.3;
    [-1, 1].forEach((side) => {
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.025, 0.03), beardMat);
      brow.position.set(side * 0.075, 0.24, 0.2);
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.024, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x0284c7 })
      );
      eye.position.set(side * 0.075, 0.2, 0.195);
      head.add(brow, eye);
    });
    head.add(cranium, beard, mustache, hairBack, circlet);
    g.add(head);
  }

  return g;
}

export function createBossModel(
  kind:
    | 'gohma'
    | 'dodongo'
    | 'barinade'
    | 'phantom_ganon'
    | 'volvagia'
    | 'morpha'
    | 'bongo'
    | 'twinrova'
    | 'ganondorf'
    | 'ganon_beast',
  textures: GameTextures
): THREE.Group {
  const g = new THREE.Group();

  const shadowSize =
    kind === 'ganon_beast' ? 4.0 : kind === 'ganondorf' || kind === 'phantom_ganon' ? 2.8 : 2.9;
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(shadowSize, shadowSize),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.6,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  g.add(shadow);

  if (kind === 'gohma') {
    const shellMat = new THREE.MeshStandardMaterial({ color: 0x365314, roughness: 0.4, metalness: 0.3 });
    const armorMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.32, metalness: 0.28 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.92, 16, 12), shellMat);
    body.scale.set(1.25, 0.72, 1.15);
    body.position.y = 1.0;
    body.castShadow = true;
    const carapace = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 1), armorMat);
    carapace.scale.set(1.18, 0.62, 1.05);
    carapace.position.set(0, 1.32, -0.15);
    const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 10), shellMat);
    abdomen.position.set(0, 1.12, -0.95);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), eyeMat);
    eye.position.set(0, 1.02, 0.84);
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.42, 0.12), pupilMat);
    slit.position.set(0, 1.02, 1.14);
    g.add(body, carapace, abdomen, eye, slit);

    [-0.36, 0.36].forEach((px) => {
      const pincer = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.62, 6), armorMat);
      pincer.position.set(px, 0.78, 1.12);
      pincer.rotation.x = Math.PI / 2.2;
      g.add(pincer);
    });

    for (let i = 0; i < 6; i++) {
      const side = i < 3 ? -1 : 1;
      const idx = i % 3;
      const hip = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.85, 8), armorMat);
      hip.position.set(side * 0.88, 1.02, (idx - 1) * 0.56);
      hip.rotation.z = side * 0.9;
      const shin = new THREE.Mesh(new THREE.ConeGeometry(0.08, 1.05, 7), shellMat);
      shin.position.set(side * 1.25, 0.5, (idx - 1) * 0.56);
      shin.rotation.z = side * -0.15;
      shin.rotation.x = Math.PI;
      shin.castShadow = true;
      g.add(hip, shin);
    }
  } else if (kind === 'dodongo') {
    const scaleMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.55, metalness: 0.22 });
    const armorMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.65 });
    const magmaMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    const hornMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3 });

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.75, 1.15, 8, 14), scaleMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.y = 1.05;
    torso.castShadow = true;
    const bellyGlow = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.36, 1.45), magmaMat);
    bellyGlow.position.set(0, 0.66, 0.08);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.5, 8), armorMat);
    tail.position.set(0, 0.88, -1.45);
    tail.rotation.x = -Math.PI / 2.2;
    for (let i = 0; i < 4; i++) {
      const plate = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 5), armorMat);
      plate.position.set(0, 1.72, 0.65 - i * 0.45);
      plate.rotation.x = -0.3;
      g.add(plate);
    }
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.72, 1.12), scaleMat);
    head.position.set(0, 1.32, 1.25);
    head.castShadow = true;
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.34, 1.02), magmaMat);
    jaw.position.set(0, 0.92, 1.22);
    [-0.44, 0.44].forEach((hx) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.68, 7), hornMat);
      horn.position.set(hx, 1.82, 1.35);
      horn.rotation.x = 0.45;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), magmaMat);
      eye.position.set(hx * 1.15, 1.44, 1.72);
      g.add(horn, eye);
    });
    [-0.72, 0.72].forEach((lx) => {
      [-0.58, 0.58].forEach((lz) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.76, 8), scaleMat);
        leg.position.set(lx, 0.38, lz);
        leg.castShadow = true;
        g.add(leg);
      });
    });
    g.add(torso, bellyGlow, tail, head, jaw);
  } else if (kind === 'barinade') {
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.5,
      roughness: 0.14,
      transparent: true,
      opacity: 0.88,
    });
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.88 });

    const bell = new THREE.Mesh(new THREE.SphereGeometry(1.0, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.65), coreMat);
    bell.position.y = 1.6;
    bell.castShadow = true;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 1), sparkMat);
    core.position.y = 1.48;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.08, 8, 22), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.48;
    g.add(bell, core, ring);

    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), sparkMat);
      orb.position.set(Math.cos(a) * 1.22, 1.48, Math.sin(a) * 1.22);
      const tendril = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.02, 1.05, 6), coreMat);
      tendril.position.set(Math.cos(a) * 0.58, 0.88, Math.sin(a) * 0.58);
      g.add(orb, tendril);
    }
  } else if (kind === 'phantom_ganon') {
    const phantomArmor = new THREE.MeshStandardMaterial({
      color: 0x1e1b4b,
      emissive: 0x312e81,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.84,
    });
    const spectralCape = new THREE.MeshStandardMaterial({
      color: 0x059669,
      emissive: 0x047857,
      emissiveIntensity: 0.38,
      roughness: 0.55,
      transparent: true,
      opacity: 0.88,
    });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });

    const vortex = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 6, 20), glowMat);
    vortex.rotation.x = Math.PI / 2;
    vortex.position.y = 0.25;
    const cloak = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.78, 1.9, 14), spectralCape);
    cloak.position.y = 1.15;
    cloak.castShadow = true;
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.42, 0.92, 12), phantomArmor);
    chest.position.y = 1.82;
    [-0.64, 0.64].forEach((px) => {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), phantomArmor);
      pauldron.position.set(px, 2.1, 0);
      g.add(pauldron);
    });
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), phantomArmor);
    helm.position.y = 2.5;
    [-0.22, 0.22].forEach((hx) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.46, 6), glowMat);
      horn.position.set(hx, 2.78, 0.04);
      horn.rotation.z = hx < 0 ? 0.4 : -0.4;
      g.add(horn);
    });
    const skullMask = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.22), glowMat);
    skullMask.position.set(0, 2.46, 0.22);

    const armR = new THREE.Group();
    armR.name = 'enemySwordArm';
    armR.position.set(0.68, 1.98, 0);
    const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.7, 8), phantomArmor);
    spear.position.set(0, -0.3, 0.55);
    spear.rotation.x = Math.PI / 2.4;
    const tridentHead = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.6, 4), glowMat);
    tridentHead.position.set(0, -0.68, 1.52);
    tridentHead.rotation.x = Math.PI / 2.4;
    armR.add(spear, tridentHead);
    g.add(vortex, cloak, chest, helm, skullMask, armR);
  } else if (kind === 'volvagia') {
    const scaleMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.42, metalness: 0.28 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.28, metalness: 0.8 });
    const magmaMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    const hornMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.35 });

    const dragonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.35, -1.05),
      new THREE.Vector3(0.48, 0.88, -0.38),
      new THREE.Vector3(-0.4, 1.48, 0.16),
      new THREE.Vector3(0, 2.18, 0.58),
    ]);
    const body = new THREE.Mesh(new THREE.TubeGeometry(dragonCurve, 20, 0.4, 12, false), scaleMat);
    body.castShadow = true;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.56, 0.98), scaleMat);
    head.position.set(0, 2.28, 0.86);
    head.castShadow = true;
    const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.85), goldMat);
    lowerJaw.position.set(0, 1.94, 0.86);
    [-0.24, 0.24].forEach((hx) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.78, 7), hornMat);
      horn.position.set(hx, 2.66, 0.46);
      horn.rotation.x = -0.65;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), magmaMat);
      eye.position.set(hx * 1.15, 2.38, 1.28);
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.55, 6), scaleMat);
      claw.position.set(hx * 2.1, 1.72, 0.48);
      claw.rotation.z = hx < 0 ? 0.5 : -0.5;
      g.add(horn, eye, claw);
    });
    for (let i = 0; i < 5; i++) {
      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.58, 6), magmaMat);
      crest.position.set(0, 2.52 - i * 0.34, 0.34 - i * 0.28);
      crest.rotation.x = -0.5;
      g.add(crest);
    }
    const armR = new THREE.Group();
    armR.name = 'enemySwordArm';
    armR.position.set(0, 2.02, 0.68);
    const flameBreath = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.05, 8), magmaMat);
    flameBreath.position.set(0, 0.12, 0.88);
    flameBreath.rotation.x = Math.PI / 2;
    armR.add(flameBreath);
    g.add(body, head, lowerJaw, armR);
  } else if (kind === 'morpha') {
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x0284c7,
      emissiveIntensity: 0.38,
      roughness: 0.08,
      metalness: 0.22,
      transparent: true,
      opacity: 0.78,
    });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });

    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.08, 18, 14), waterMat);
    dome.scale.set(1.18, 0.96, 1.18);
    dome.position.y = 1.08;
    dome.castShadow = true;
    const vortexRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.08, 8, 22), waterMat);
    vortexRing.rotation.x = Math.PI / 2;
    vortexRing.position.y = 0.22;
    const nucleus = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), coreMat);
    nucleus.position.y = 1.18;
    g.add(dome, vortexRing, nucleus);

    const armR = new THREE.Group();
    armR.name = 'enemySwordArm';
    armR.position.set(0, 1.18, 0);
    const whipCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0.4),
      new THREE.Vector3(0.28, 0.55, 0.98),
      new THREE.Vector3(-0.12, 0.28, 1.65),
    ]);
    const whip = new THREE.Mesh(new THREE.TubeGeometry(whipCurve, 14, 0.16, 8, false), waterMat);
    armR.add(whip);
    g.add(armR);
  } else if (kind === 'twinrova') {
    const robeMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.6 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.92 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
    const fireMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    const iceMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.78, 1.75, 16), robeMat);
    skirt.position.y = 1.0;
    skirt.castShadow = true;
    const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.68, 14), goldMat);
    bodice.position.y = 1.96;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0x6b7b55, roughness: 0.52 })
    );
    head.position.y = 2.52;
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.54, 6), goldMat);
    crown.position.y = 2.92;
    [-0.22, 0.22].forEach((hx) => {
      const braid = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.72, 8), hairMat);
      braid.position.set(hx * 1.4, 2.38, -0.1);
      braid.rotation.z = hx < 0 ? 0.35 : -0.35;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), hx < 0 ? fireMat : iceMat);
      eye.position.set(hx * 0.45, 2.56, 0.25);
      g.add(braid, eye);
    });

    const fireOrb = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), fireMat);
    fireOrb.position.set(-0.98, 2.0, 0.25);
    const iceOrb = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), iceMat);
    iceOrb.position.set(0.98, 2.0, 0.25);

    const armR = new THREE.Group();
    armR.name = 'enemySwordArm';
    armR.position.set(0.55, 1.98, 0);
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.35, 8), goldMat);
    staff.position.set(0, -0.25, 0.48);
    staff.rotation.x = Math.PI / 2.5;
    armR.add(staff);

    g.add(skirt, bodice, head, crown, fireOrb, iceOrb, armR);
  } else if (kind === 'ganondorf') {
    // Upgraded Sculpted Ganondorf, King of Evil (OoT Regal Gerudo Warlord)
    const obsidianMat = new THREE.MeshStandardMaterial({ color: 0x161c26, roughness: 0.26, metalness: 0.88 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.2, metalness: 0.94 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x5d6e47, roughness: 0.54 });
    const capeMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.78 });
    const crimsonHairMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.44 });
    const sashMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
    const powerGlowMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });

    // 1. Armored Greaves, Knee Plates & Pointed Gerudo Sabatons
    [-1, 1].forEach((side) => {
      const lx = side * 0.3;
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.56, 10), obsidianMat);
      thigh.position.set(lx, 0.86, 0);
      thigh.castShadow = true;
      const knee = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), goldMat);
      knee.position.set(lx, 0.6, 0.14);
      const greave = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.54, 10), obsidianMat);
      greave.position.set(lx, 0.32, 0);
      greave.castShadow = true;
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.38), obsidianMat);
      boot.position.set(lx, 0.07, 0.09);
      g.add(thigh, knee, greave, boot);
    });

    // 2. Sculpted Muscular Cuirass, Gerudo Waist Sash & Golden Breastplate Emblem
    const torsoProfile = [
      new THREE.Vector2(0.35, 1.12),
      new THREE.Vector2(0.4, 1.32),
      new THREE.Vector2(0.56, 1.72),
      new THREE.Vector2(0.58, 2.02),
      new THREE.Vector2(0.32, 2.2),
    ];
    const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoProfile, 16), obsidianMat);
    torso.scale.set(1.08, 1.0, 0.84);
    torso.castShadow = true;
    g.add(torso);

    const waistSash = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.41, 0.24, 14), sashMat);
    waistSash.position.y = 1.22;
    const frontTabard = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.62, 0.06), capeMat);
    frontTabard.position.set(0, 0.88, 0.36);
    const chestArmor = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.62, 0.52), goldMat);
    chestArmor.position.set(0, 1.82, 0.08);
    const triforceEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), powerGlowMat);
    triforceEmblem.scale.set(1.1, 1.1, 0.4);
    triforceEmblem.position.set(0, 1.84, 0.36);
    g.add(waistSash, frontTabard, chestArmor, triforceEmblem);

    // 3. Sweeping Spiked Gerudo Pauldrons & Flowing Crimson Cape
    [-1, 1].forEach((side) => {
      const pauldron = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
        goldMat
      );
      pauldron.scale.set(1.15, 0.88, 1.05);
      pauldron.position.set(side * 0.68, 2.12, 0);
      pauldron.rotation.z = side * -0.25;
      pauldron.castShadow = true;
      const clasp = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), powerGlowMat);
      clasp.position.set(side * 0.44, 2.08, 0.25);
      g.add(pauldron, clasp);
    });

    const capeShape = new THREE.Shape();
    capeShape.moveTo(-0.46, 0);
    capeShape.lineTo(0.46, 0);
    capeShape.lineTo(0.76, -1.92);
    capeShape.quadraticCurveTo(0, -2.06, -0.76, -1.92);
    capeShape.closePath();
    const cape = new THREE.Mesh(
      new THREE.ExtrudeGeometry(capeShape, { depth: 0.03, bevelEnabled: false }),
      capeMat
    );
    cape.position.set(0, 2.14, -0.42);
    cape.rotation.x = 0.16;
    cape.castShadow = true;
    g.add(cape);

    // Left Arm with Dark Triforce of Power Aura
    const armL = new THREE.Group();
    armL.position.set(-0.7, 2.02, 0);
    const sleeveL = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.56, 8), obsidianMat);
    sleeveL.position.y = -0.26;
    const gauntletL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.36, 8), goldMat);
    gauntletL.position.set(0, -0.62, 0.16);
    gauntletL.rotation.x = -0.55;
    const powerSphere = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), powerGlowMat);
    powerSphere.position.set(0, -0.78, 0.32);
    armL.add(sleeveL, gauntletL, powerSphere);
    g.add(armL);

    // 4. Sculpted Angular Gerudo Head, Fiery Hair, Crown Jewel & Glowing Eyes
    const head = new THREE.Group();
    head.position.set(0, 2.48, 0.04);
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), skinMat);
    cranium.scale.set(0.92, 1.08, 1.04);
    cranium.castShadow = true;
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.26), skinMat);
    jaw.position.set(0, -0.14, 0.08);
    const beard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.24), crimsonHairMat);
    beard.position.set(0, -0.19, 0.09);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 5), skinMat);
    nose.position.set(0, -0.01, 0.28);
    nose.rotation.x = Math.PI / 2.2;

    const hairCrown = new THREE.Mesh(new THREE.ConeGeometry(0.33, 0.56, 8), crimsonHairMat);
    hairCrown.position.set(0, 0.24, -0.06);
    hairCrown.rotation.x = -0.35;
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.48, 0.2), crimsonHairMat);
    hairBack.position.set(0, -0.02, -0.18);

    const headband = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.032, 6, 18), goldMat);
    headband.rotation.x = Math.PI / 2;
    headband.position.y = 0.12;
    const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), powerGlowMat);
    crownGem.position.set(0, 0.14, 0.27);

    [-1, 1].forEach((side) => {
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.08), crimsonHairMat);
      brow.position.set(side * 0.1, 0.07, 0.24);
      brow.rotation.z = side * -0.22;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), powerGlowMat);
      eye.position.set(side * 0.1, 0.02, 0.245);
      head.add(brow, eye);
    });
    head.add(cranium, jaw, beard, nose, hairCrown, hairBack, headband, crownGem);
    g.add(head);

    // 5. Right Sword Arm (enemySwordArm) + Sword of the Sages Greatsword
    const armR = new THREE.Group();
    armR.name = 'enemySwordArm';
    armR.position.set(0.7, 2.02, 0);
    const sleeveR = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.56, 8), obsidianMat);
    sleeveR.position.y = -0.26;
    const gauntletR = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.34, 8), goldMat);
    gauntletR.position.set(0, -0.6, 0.12);
    gauntletR.rotation.x = -0.45;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.14), goldMat);
    guard.position.set(0, -0.68, 0.35);
    guard.rotation.x = Math.PI / 2.2;
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 2.55, 0.06),
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        emissive: 0x3b82f6,
        emissiveIntensity: 0.25,
        roughness: 0.15,
        metalness: 0.94,
      })
    );
    blade.position.set(0, -0.5, 1.05);
    blade.rotation.x = Math.PI / 2.2;
    blade.castShadow = true;
    armR.add(sleeveR, gauntletR, guard, blade);
    g.add(armR);
  } else if (kind === 'ganon_beast') {
    // FINAL BOSS FORM 2: Ganon, Rei das Trevas (Colossal Twin-Blade Demon Beast)
    const beastSkinMat = new THREE.MeshStandardMaterial({ color: 0x1e3836, roughness: 0.55, metalness: 0.15 });
    const darkArmorMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.32, metalness: 0.85 });
    const tuskMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });
    const maneMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.65 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.9 });
    const glowRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const glowGoldMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

    // 1. Massive Beast Legs & Shackled Hooves
    [-1, 1].forEach((side) => {
      const lx = side * 0.52;
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.9, 10), beastSkinMat);
      thigh.position.set(lx, 1.02, -0.05);
      thigh.castShadow = true;
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.72, 10), darkArmorMat);
      shin.position.set(lx, 0.42, 0.05);
      const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 6, 12), goldMat);
      shackle.rotation.x = Math.PI / 2;
      shackle.position.set(lx, 0.22, 0.05);
      const hoof = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.56), darkArmorMat);
      hoof.position.set(lx, 0.1, 0.15);
      g.add(thigh, shin, shackle, hoof);
    });

    // 2. Towering Muscular Beast Torso + Glowing Triforce Chest Scar
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(1.12, 1), beastSkinMat);
    torso.scale.set(1.18, 1.15, 0.95);
    torso.position.set(0, 2.25, 0);
    torso.castShadow = true;
    const chestArmor = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.72, 1.15), darkArmorMat);
    chestArmor.position.set(0, 2.55, 0.08);
    const chestScar = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), glowGoldMat);
    chestScar.scale.set(1.2, 1.2, 0.35);
    chestScar.position.set(0, 2.15, 0.98);
    const waistBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.9, 0.32, 12), goldMat);
    waistBelt.position.y = 1.46;
    g.add(torso, chestArmor, chestScar, waistBelt);

    // 3. Fiery Crimson Mane & Demon Horns on Shoulders
    [-1, 1].forEach((side) => {
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), beastSkinMat);
      shoulder.position.set(side * 1.12, 2.75, 0.05);
      shoulder.castShadow = true;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.65, 7), tuskMat);
      spike.position.set(side * 1.32, 3.12, 0.05);
      spike.rotation.z = side * -0.55;
      g.add(shoulder, spike);
    });
    for (let i = 0; i < 4; i++) {
      const spineTuft = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.85, 6), maneMat);
      spineTuft.position.set(0, 3.35 - i * 0.42, -0.45 - i * 0.14);
      spineTuft.rotation.x = -0.65;
      g.add(spineTuft);
    }

    // 4. Demon Boar-King Head, Huge Ivory Tusks, Curved Demon Horns & Red Eyes
    const head = new THREE.Group();
    head.position.set(0, 3.18, 0.52);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.56, 14, 12), beastSkinMat);
    skull.scale.set(1.08, 0.95, 1.2);
    skull.castShadow = true;
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.36, 0.56), beastSkinMat);
    snout.position.set(0, -0.1, 0.48);
    const maneCrown = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.92, 8), maneMat);
    maneCrown.position.set(0, 0.42, -0.18);
    maneCrown.rotation.x = -0.45;

    [-1, 1].forEach((side) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), glowRedMat);
      eye.position.set(side * 0.24, 0.12, 0.48);
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.55, 7), tuskMat);
      tusk.position.set(side * 0.25, -0.02, 0.72);
      tusk.rotation.x = 0.42;
      tusk.rotation.z = side * -0.25;

      const demonHornCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.34, 0.24, 0.05),
        new THREE.Vector3(side * 0.72, 0.42, 0.18),
        new THREE.Vector3(side * 0.94, 0.78, 0.35),
        new THREE.Vector3(side * 0.78, 1.15, 0.45),
      ]);
      const dHornGeo = new THREE.TubeGeometry(demonHornCurve, 12, 0.13, 8, false);
      const dhPos = dHornGeo.attributes.position;
      for (let i = 0; i < dhPos.count; i++) {
        const hy = dhPos.getY(i);
        const t = THREE.MathUtils.clamp((hy - 0.24) / 0.91, 0, 1);
        const taper = 1 - t * 0.85;
        const cx = side * (0.34 + t * 0.44);
        const cz = 0.05 + t * 0.4;
        dhPos.setX(i, cx + (dhPos.getX(i) - cx) * taper);
        dhPos.setZ(i, cz + (dhPos.getZ(i) - cz) * taper);
      }
      dHornGeo.computeVertexNormals();
      const dHorn = new THREE.Mesh(dHornGeo, tuskMat);
      dHorn.castShadow = true;

      head.add(eye, tusk, dHorn);
    });
    head.add(skull, snout, maneCrown);
    g.add(head);

    // 5. Left Giant Greatsword Arm
    const armL = new THREE.Group();
    armL.position.set(-1.14, 2.58, 0.05);
    const bicepL = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.75, 8), beastSkinMat);
    bicepL.position.y = -0.35;
    const swordL = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 2.9, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.92 })
    );
    swordL.position.set(0, -0.65, 1.25);
    swordL.rotation.x = Math.PI / 2.2;
    swordL.castShadow = true;
    armL.add(bicepL, swordL);
    g.add(armL);

    // 6. Right Giant Greatsword Arm (enemySwordArm)
    const armR = new THREE.Group();
    armR.name = 'enemySwordArm';
    armR.position.set(1.14, 2.58, 0.05);
    const bicepR = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.75, 8), beastSkinMat);
    bicepR.position.y = -0.35;
    const swordR = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 2.9, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.92 })
    );
    swordR.position.set(0, -0.65, 1.25);
    swordR.rotation.x = Math.PI / 2.2;
    swordR.castShadow = true;
    armR.add(bicepR, swordR);
    g.add(armR);
  } else if (kind === 'bongo') {
    // Upgraded Bongo Bongo, Phantom Shadow Beast of the Shadow Temple
    const shadowMat = new THREE.MeshStandardMaterial({ color: 0x2e1042, roughness: 0.45, metalness: 0.38 });
    const bandageMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 });
    const eyeGlowMat = new THREE.MeshBasicMaterial({ color: 0xec4899 });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.26, 1.95, 14), shadowMat);
    body.position.y = 1.45;
    body.castShadow = true;
    const neckStump = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.48, 12), bandageMat);
    neckStump.position.y = 2.52;
    const shadowEye = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 12), eyeGlowMat);
    shadowEye.position.set(0, 2.58, 0.22);
    g.add(body, neckStump, shadowEye);

    const makeShadowHand = (side: -1 | 1) => {
      const h = new THREE.Group();
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.4), shadowMat);
      palm.castShadow = true;
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.28, 10), bandageMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.z = -0.26;
      h.add(palm, cuff);
      for (let f = -1; f <= 1; f++) {
        const finger = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38, 6), shadowMat);
        finger.position.set(f * 0.18, 0.42, 0.05);
        h.add(finger);
      }
      h.position.set(side * 1.42, 1.68, 0.55);
      return h;
    };

    const handL = makeShadowHand(-1);
    const handR = makeShadowHand(1);
    handR.name = 'enemySwordArm';
    g.add(handL, handR);
  }

  return g;
}

// ============================================================================
// Iconic Ocarina of Time Landmarks & Architecture
// ============================================================================

export function createLinkHouse(textures: GameTextures): THREE.Group {
  const g = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({ map: textures.bark, color: 0x6b4423, roughness: 0.88 });
  const leafMat = new THREE.MeshStandardMaterial({ map: textures.leafCanopy, color: 0x15803d, roughness: 0.78 });
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, color: 0x9a6234, roughness: 0.78 });

  // Stilts + Tree-Trunk Cabin
  [-1.7, 1.7].forEach((sx) => {
    [-1.7, 1.7].forEach((sz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.4, 8), barkMat);
      post.position.set(sx, 0.7, sz);
      post.castShadow = true;
      g.add(post);
    });
  });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.24, 4.6), woodMat);
  deck.position.y = 1.35;
  deck.castShadow = true;
  deck.receiveShadow = true;

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.35, 2.8, 12), barkMat);
  trunk.position.y = 2.8;
  trunk.castShadow = true;

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 1.75, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 })
  );
  door.position.set(0, 2.35, 2.22);

  const awning = new THREE.Mesh(new THREE.ConeGeometry(3.2, 2.4, 12), leafMat);
  awning.position.y = 5.1;
  awning.castShadow = true;

  // Front Wooden Steps facing +Z
  for (let i = 0; i < 4; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 0.45), woodMat);
    step.position.set(0, 0.2 + i * 0.34, 2.85 - i * 0.22);
    g.add(step);
  }

  g.add(deck, trunk, door, awning);
  return g;
}

export function createSimpleHouse(textures: GameTextures, roofColorHex: number): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1e8d6, roughness: 0.82 });
  const timberMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, color: 0x6b4423, roughness: 0.8 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColorHex, roughness: 0.68 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.8, 3.8), wallMat);
  base.position.y = 1.4;
  base.castShadow = true;
  base.receiveShadow = true;

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.7, 0.16), timberMat);
  door.position.set(0, 0.85, 1.92);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 2.1, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 3.85;
  roof.castShadow = true;

  g.add(base, door, roof);
  return g;
}

export function createRanchBarn(textures: GameTextures): THREE.Group {
  const g = new THREE.Group();
  const barnRedMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, color: 0x991b1b, roughness: 0.72 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.82 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.4, 6.2), barnRedMat);
  body.position.y = 2.2;
  body.castShadow = true;
  body.receiveShadow = true;

  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 3.0, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 5.9;
  roof.castShadow = true;

  const silo = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.45, 6.2, 12), trimMat);
  silo.position.set(4.5, 3.1, -1.2);
  silo.castShadow = true;
  const siloCap = new THREE.Mesh(new THREE.ConeGeometry(1.55, 1.6, 12), barnRedMat);
  siloCap.position.set(4.5, 6.95, -1.2);

  const gate = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.8, 0.2), trimMat);
  gate.position.set(0, 1.4, 3.12);

  g.add(body, roof, silo, siloCap, gate);
  return g;
}

export function createHorseEpona(): THREE.Group {
  const g = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: 0x8b4513, roughness: 0.56 });
  const maneMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 });
  const saddleMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.5 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.24, metalness: 0.88 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.65 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.45 });

  [
    [-0.26, -0.58],
    [0.26, -0.58],
    [-0.26, 0.58],
    [0.26, 0.58],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.085, 0.96, 10), coatMat);
    leg.position.set(lx, 0.52, lz);
    leg.castShadow = true;
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.092, 0.26, 10), maneMat);
    sock.position.set(lx, 0.16, lz);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.105, 0.1, 10), hoofMat);
    hoof.position.set(lx, 0.05, lz);
    g.add(leg, sock, hoof);
  });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.41, 1.15, 10, 14), coatMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.y = 1.16;
  torso.castShadow = true;

  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.66), saddleMat);
  saddle.position.set(0, 1.54, -0.05);
  const saddleTrim = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.7), goldMat);
  saddleTrim.position.set(0, 1.48, -0.05);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 0.88, 12), coatMat);
  neck.position.set(0, 1.6, 0.74);
  neck.rotation.x = 0.55;
  neck.castShadow = true;

  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.82, 0.24), maneMat);
  mane.position.set(0, 1.68, 0.55);
  mane.rotation.x = 0.55;

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.56), coatMat);
  head.position.set(0, 1.94, 1.08);
  head.rotation.x = 0.35;
  head.castShadow = true;

  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.24), leatherMat);
  muzzle.position.set(0, 1.82, 1.32);
  muzzle.rotation.x = 0.35;

  const blaze = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.42), maneMat);
  blaze.position.set(0, 2.02, 1.15);
  blaze.rotation.x = 0.35;

  [-0.1, 0.1].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 6), coatMat);
    ear.position.set(ex, 2.15, 0.92);
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x0f172a })
    );
    eye.position.set(ex * 1.45, 1.97, 1.12);
    g.add(ear, eye);
  });

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.95, 10), maneMat);
  tail.position.set(0, 0.96, -0.94);
  tail.rotation.x = -0.35;

  g.add(torso, saddle, saddleTrim, neck, mane, head, muzzle, blaze, tail);
  return g;
}

export function createWindmill(textures: GameTextures): { group: THREE.Group; blades: THREE.Group } {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.stone, color: 0xcbd5e1, roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodPlank, color: 0x78350f, roughness: 0.75 });
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75, side: THREE.DoubleSide });

  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.6, 8.6, 10), stoneMat);
  tower.position.y = 4.3;
  tower.castShadow = true;
  tower.receiveShadow = true;

  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.35, 2.5, 10), roofMat);
  roof.position.y = 9.8;
  roof.castShadow = true;

  const blades = new THREE.Group();
  blades.position.set(0, 7.6, 2.15);
  for (let i = 0; i < 4; i++) {
    const armPivot = new THREE.Group();
    armPivot.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.4, 0.14), woodMat);
    spar.position.y = 2.2;
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 3.4), sailMat);
    cloth.position.set(0.55, 2.5, 0.04);
    cloth.castShadow = true;
    armPivot.add(spar, cloth);
    blades.add(armPivot);
  }

  group.add(tower, roof, blades);
  return { group, blades };
}

export function createCastleKeep(textures: GameTextures): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ map: textures.stone, color: 0xe2e8f0, roughness: 0.58 });
  const spireMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.42, metalness: 0.25 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.24, metalness: 0.88 });

  const keep = new THREE.Mesh(new THREE.BoxGeometry(11, 9.5, 8), wallMat);
  keep.position.y = 4.75;
  keep.castShadow = true;
  keep.receiveShadow = true;

  const centralSpire = new THREE.Mesh(new THREE.ConeGeometry(3.5, 7.2, 6), spireMat);
  centralSpire.position.y = 13.0;
  centralSpire.castShadow = true;

  [-5.2, 5.2].forEach((tx) => {
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 11, 10), wallMat);
    turret.position.set(tx, 5.5, 3.2);
    turret.castShadow = true;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.9, 3.8, 10), spireMat);
    cap.position.set(tx, 12.8, 3.2);
    g.add(turret, cap);
  });

  const triforceCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.8, 0), goldMat);
  triforceCrest.position.set(0, 7.2, 4.15);
  triforceCrest.scale.set(1.2, 1.2, 0.3);

  g.add(keep, centralSpire, triforceCrest);
  return g;
}

export function createDesertColossus(textures: GameTextures): THREE.Group {
  const g = new THREE.Group();
  const sandStoneMat = new THREE.MeshStandardMaterial({ map: textures.stone, color: 0xd4a373, roughness: 0.82 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.88 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(9.5, 3.2, 7.5), sandStoneMat);
  base.position.y = 1.6;
  base.castShadow = true;
  base.receiveShadow = true;

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.1, 6.2, 10), sandStoneMat);
  torso.position.y = 6.2;
  torso.castShadow = true;

  const head = new THREE.Mesh(new THREE.SphereGeometry(1.6, 12, 10), sandStoneMat);
  head.position.y = 10.6;
  head.castShadow = true;

  const crown = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.22, 6, 14), goldMat);
  crown.rotation.x = Math.PI / 2;
  crown.position.y = 11.7;

  [-3.2, 3.2].forEach((ax) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.5, 4.5, 1.5), sandStoneMat);
    wing.position.set(ax, 7.0, 1.2);
    wing.rotation.z = ax < 0 ? 0.35 : -0.35;
    wing.castShadow = true;
    g.add(wing);
  });

  const portal = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 2.8, 0.4),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b })
  );
  portal.position.set(0, 1.4, 3.8);

  g.add(base, torso, head, crown, portal);
  return g;
}

export function createShadowMausoleum(textures: GameTextures): THREE.Group {
  const g = new THREE.Group();
  const darkStone = new THREE.MeshStandardMaterial({ map: textures.stone, color: 0x3b3348, roughness: 0.78 });
  const glowPurple = new THREE.MeshBasicMaterial({ color: 0xa855f7 });

  const crypt = new THREE.Mesh(new THREE.BoxGeometry(6.5, 3.6, 5.2), darkStone);
  crypt.position.y = 1.8;
  crypt.castShadow = true;
  crypt.receiveShadow = true;

  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.8, 2.4, 4), darkStone);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 4.8;

  const portal = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.6, 0.35), glowPurple);
  portal.position.set(0, 1.3, 2.65);

  g.add(crypt, roof, portal);
  return g;
}
