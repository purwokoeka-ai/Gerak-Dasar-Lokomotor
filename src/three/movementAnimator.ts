import type { CharacterRig } from './characterBuilder';
import type { MovementId } from '../types';

export interface AnimOutput {
  hipLift: number;
  footEvent: boolean;
  isJumpEvent: boolean;
  shadowScale: number;
  shadowOpacity: number;
}

const TAU = Math.PI * 2;

export function resetRigPose(rig: CharacterRig): void {
  rig.hips.position.set(0, rig.baseHipY, 0);
  rig.hips.rotation.set(0, 0, 0);
  rig.spine.rotation.set(0, 0, 0);
  rig.neck.rotation.set(0, 0, 0);
  rig.leftShoulder.rotation.set(0, 0, 0);
  rig.leftElbow.rotation.set(0, 0, 0);
  rig.rightShoulder.rotation.set(0, 0, 0);
  rig.rightElbow.rotation.set(0, 0, 0);
  rig.leftHip.rotation.set(0, 0, 0);
  rig.leftKnee.rotation.set(0, 0, 0);
  rig.leftAnkle.rotation.set(0, 0, 0);
  rig.rightHip.rotation.set(0, 0, 0);
  rig.rightKnee.rotation.set(0, 0, 0);
  rig.rightAnkle.rotation.set(0, 0, 0);
  if (rig.leftPony) rig.leftPony.rotation.set(0, 0, 0);
  if (rig.rightPony) rig.rightPony.rotation.set(0, 0, 0);
}

/**
 * Evaluates pose for a given movement & cycle phase (0..1 per cycle).
 * Returns ground lift and foot contact events for dust & sound feedback.
 */
export function applyMovementPose(
  rig: CharacterRig,
  movement: MovementId,
  phase: number,
  prevPhase: number,
  out: AnimOutput,
  isCelebrating: boolean,
  celebrateTime: number,
): void {
  resetRigPose(rig);
  out.hipLift = 0;
  out.footEvent = false;
  out.isJumpEvent = false;
  out.shadowScale = 1.0;
  out.shadowOpacity = 0.56;

  if (isCelebrating) {
    // Joyful star jump celebration!
    const t = Math.min(celebrateTime, 1.35);
    const hop = Math.abs(Math.sin(t * Math.PI * 2.2));
    const lift = hop * 0.42;
    rig.hips.position.y = rig.baseHipY + lift;
    rig.spine.rotation.x = -0.06;
    rig.neck.rotation.x = -0.12;
    rig.neck.rotation.z = Math.sin(t * 9) * 0.1;
    // Arms flung happily overhead
    rig.leftShoulder.rotation.z = 2.4 + Math.sin(t * 14) * 0.2;
    rig.rightShoulder.rotation.z = -2.4 - Math.sin(t * 14) * 0.2;
    rig.leftElbow.rotation.x = -0.25;
    rig.rightElbow.rotation.x = -0.25;
    // Tuck legs playfully mid-air
    rig.leftHip.rotation.x = -0.25 * hop;
    rig.rightHip.rotation.x = -0.25 * hop;
    rig.leftKnee.rotation.x = 0.55 * hop;
    rig.rightKnee.rotation.x = 0.55 * hop;
    rig.leftHip.rotation.z = 0.2 * hop;
    rig.rightHip.rotation.z = -0.2 * hop;
    if (rig.leftPony) rig.leftPony.rotation.z = 0.25 * hop;
    if (rig.rightPony) rig.rightPony.rotation.z = -0.25 * hop;
    out.hipLift = lift;
    out.shadowScale = Math.max(0.5, 1 - lift * 0.9);
    out.shadowOpacity = Math.max(0.2, 0.56 - lift * 0.65);
    return;
  }

  const s = Math.sin(phase * TAU);
  const c = Math.cos(phase * TAU);
  const crossed = (mark: number) =>
    (prevPhase < mark && phase >= mark) || (prevPhase > phase && (mark >= prevPhase || mark <= phase));

  switch (movement) {
    case 'berjalan': {
      // Relaxed, crisp heel-toe walk with alternating arm swing
      const legAmp = 0.56;
      const armAmp = 0.52;
      const bob = Math.abs(Math.sin(phase * TAU)) * 0.036;
      rig.hips.position.y = rig.baseHipY + bob - 0.012;
      rig.hips.rotation.y = s * 0.08;
      rig.hips.rotation.z = s * 0.035;

      rig.spine.rotation.x = 0.05;
      rig.spine.rotation.y = -s * 0.1;
      rig.neck.rotation.y = s * 0.06;
      rig.neck.rotation.x = -0.04;

      // Left leg forward when s > 0 (negative rot.x is forward!)
      rig.leftHip.rotation.x = -s * legAmp;
      rig.leftKnee.rotation.x = Math.max(0, c * 0.62 + 0.08 * (s > 0 ? 1 : 0));
      rig.leftAnkle.rotation.x = s * 0.18 - rig.leftKnee.rotation.x * 0.35;

      // Right leg opposite
      rig.rightHip.rotation.x = s * legAmp;
      rig.rightKnee.rotation.x = Math.max(0, -c * 0.62 + 0.08 * (s < 0 ? 1 : 0));
      rig.rightAnkle.rotation.x = -s * 0.18 - rig.rightKnee.rotation.x * 0.35;

      // Opposite arm swing
      rig.leftShoulder.rotation.x = s * armAmp;
      rig.leftShoulder.rotation.z = 0.12;
      rig.leftElbow.rotation.x = -0.32 - Math.max(0, -s) * 0.25;

      rig.rightShoulder.rotation.x = -s * armAmp;
      rig.rightShoulder.rotation.z = -0.12;
      rig.rightElbow.rotation.x = -0.32 - Math.max(0, s) * 0.25;

      if (rig.leftPony) rig.leftPony.rotation.x = Math.abs(s) * 0.18;
      if (rig.rightPony) rig.rightPony.rotation.x = Math.abs(s) * 0.18;

      if (crossed(0.25) || crossed(0.75)) {
        out.footEvent = true;
      }
      break;
    }

    case 'berlari': {
      // Energetic sprint: high knee drive, bent elbows, forward lean, flight phase!
      const legAmp = 0.96;
      const armAmp = 0.92;
      const flight = Math.max(0, Math.abs(s) - 0.18) * 0.14;
      rig.hips.position.y = rig.baseHipY + flight - 0.025;
      rig.hips.rotation.y = s * 0.14;
      rig.hips.rotation.z = s * 0.04;

      rig.spine.rotation.x = 0.26;
      rig.spine.rotation.y = -s * 0.18;
      rig.neck.rotation.x = -0.22;
      rig.neck.rotation.y = s * 0.08;

      rig.leftHip.rotation.x = -s * legAmp - 0.08;
      rig.leftKnee.rotation.x = Math.max(0.08, c * 1.18 + 0.38);
      rig.leftAnkle.rotation.x = s * 0.22 - 0.15;

      rig.rightHip.rotation.x = s * legAmp - 0.08;
      rig.rightKnee.rotation.x = Math.max(0.08, -c * 1.18 + 0.38);
      rig.rightAnkle.rotation.x = -s * 0.22 - 0.15;

      rig.leftShoulder.rotation.x = s * armAmp;
      rig.leftShoulder.rotation.z = 0.16;
      rig.leftElbow.rotation.x = -1.28;

      rig.rightShoulder.rotation.x = -s * armAmp;
      rig.rightShoulder.rotation.z = -0.16;
      rig.rightElbow.rotation.x = -1.28;

      if (rig.leftPony) rig.leftPony.rotation.x = 0.38 + Math.abs(s) * 0.28;
      if (rig.rightPony) rig.rightPony.rotation.x = 0.38 + Math.abs(s) * 0.28;

      out.hipLift = flight;
      out.shadowScale = Math.max(0.7, 1 - flight * 1.2);
      out.shadowOpacity = Math.max(0.32, 0.56 - flight * 1.0);
      if (crossed(0.15) || crossed(0.65)) {
        out.footEvent = true;
      }
      break;
    }

    case 'melompat': {
      // Two-foot jump cycle: crouch (0..0.22) -> airborne arc (0.22..0.72) -> soft landing (0.72..1.0)
      let lift = 0;
      let crouch = 0;
      let armUp = 0;

      if (phase < 0.22) {
        const u = phase / 0.22;
        crouch = Math.sin(u * Math.PI * 0.85);
        armUp = -0.5 * crouch; // swing arms back to load jump!
      } else if (phase < 0.74) {
        const u = (phase - 0.22) / 0.52;
        lift = Math.sin(u * Math.PI) * 0.56;
        crouch = Math.sin(u * Math.PI) * 0.28;
        armUp = Math.sin(u * Math.PI) * 1.85;
      } else {
        const u = (phase - 0.74) / 0.26;
        crouch = Math.sin((1 - u) * Math.PI * 0.9) * 0.78;
        armUp = 0.3 * (1 - u);
      }

      rig.hips.position.y = rig.baseHipY + lift - crouch * 0.14;
      rig.spine.rotation.x = crouch * 0.28 + (lift > 0.1 ? 0.1 : 0);
      rig.neck.rotation.x = -crouch * 0.22;

      const legBend = crouch * 0.95 + (lift > 0.15 ? 0.45 : 0);
      rig.leftHip.rotation.x = -legBend * 0.75;
      rig.rightHip.rotation.x = -legBend * 0.75;
      rig.leftKnee.rotation.x = legBend * 1.25;
      rig.rightKnee.rotation.x = legBend * 1.25;
      rig.leftAnkle.rotation.x = -crouch * 0.35 + (lift > 0.2 ? 0.32 : 0);
      rig.rightAnkle.rotation.x = -crouch * 0.35 + (lift > 0.2 ? 0.32 : 0);

      rig.leftShoulder.rotation.x = -armUp;
      rig.rightShoulder.rotation.x = -armUp;
      rig.leftShoulder.rotation.z = 0.22 + (lift > 0.1 ? 0.2 : 0);
      rig.rightShoulder.rotation.z = -0.22 - (lift > 0.1 ? 0.2 : 0);
      rig.leftElbow.rotation.x = -0.45;
      rig.rightElbow.rotation.x = -0.45;

      if (rig.leftPony) rig.leftPony.rotation.x = lift * 0.8;
      if (rig.rightPony) rig.rightPony.rotation.x = lift * 0.8;

      out.hipLift = lift;
      out.shadowScale = Math.max(0.46, 1 - lift * 0.85);
      out.shadowOpacity = Math.max(0.18, 0.56 - lift * 0.62);
      if (crossed(0.22)) {
        out.footEvent = true;
        out.isJumpEvent = true;
      } else if (crossed(0.74)) {
        out.footEvent = true;
        out.isJumpEvent = false;
      }
      break;
    }

    case 'meloncat': {
      // One-foot hop (*jingkat*): right foot hops cleanly, left leg tucked up behind/forward, arms wide for balance!
      let lift = 0;
      let crouch = 0;
      if (phase < 0.2) {
        crouch = Math.sin((phase / 0.2) * Math.PI * 0.85) * 0.65;
      } else if (phase < 0.72) {
        const u = (phase - 0.2) / 0.52;
        lift = Math.sin(u * Math.PI) * 0.38;
      } else {
        const u = (phase - 0.72) / 0.28;
        crouch = Math.sin((1 - u) * Math.PI * 0.9) * 0.5;
      }

      rig.hips.position.y = rig.baseHipY + lift - crouch * 0.11;
      rig.hips.rotation.z = 0.08 + Math.sin(phase * TAU) * 0.04;
      rig.spine.rotation.x = 0.1 + crouch * 0.16;
      rig.spine.rotation.z = -0.06;
      rig.neck.rotation.x = -0.08;

      // Supporting hopping leg (Right leg)
      rig.rightHip.rotation.x = -crouch * 0.55;
      rig.rightKnee.rotation.x = crouch * 0.95 + (lift > 0.18 ? 0.22 : 0);
      rig.rightAnkle.rotation.x = -crouch * 0.3 + (lift > 0.1 ? 0.25 : 0);

      // Lifted tucked leg (Left leg clearly off the ground!)
      rig.leftHip.rotation.x = -0.78 - lift * 0.45;
      rig.leftKnee.rotation.x = 1.48;
      rig.leftAnkle.rotation.x = 0.25;

      // Arms held wide out to sides for classic Grade 1 balance!
      const flap = Math.sin(phase * TAU) * 0.18;
      rig.leftShoulder.rotation.z = 1.15 + flap;
      rig.rightShoulder.rotation.z = -1.15 - flap;
      rig.leftElbow.rotation.x = -0.25;
      rig.rightElbow.rotation.x = -0.25;

      if (rig.leftPony) rig.leftPony.rotation.z = 0.22 + lift * 0.5;
      if (rig.rightPony) rig.rightPony.rotation.z = -0.22 - lift * 0.5;

      out.hipLift = lift;
      out.shadowScale = Math.max(0.55, 1 - lift * 0.9);
      out.shadowOpacity = Math.max(0.22, 0.56 - lift * 0.65);
      if (crossed(0.2)) {
        out.footEvent = true;
        out.isJumpEvent = true;
      } else if (crossed(0.72)) {
        out.footEvent = true;
      }
      break;
    }

    case 'berjinjit': {
      // Graceful tiptoe balance walk: high heels raised, tiny light steps, arms lifted slightly out
      const legAmp = 0.34;
      const tiptoeLift = 0.048;
      const bob = Math.abs(s) * 0.025;
      rig.hips.position.y = rig.baseHipY + tiptoeLift + bob;
      rig.hips.rotation.z = s * 0.05;
      rig.spine.rotation.x = -0.02;
      rig.spine.rotation.z = -s * 0.06;
      rig.neck.rotation.x = 0.02;

      rig.leftHip.rotation.x = -s * legAmp;
      rig.leftKnee.rotation.x = Math.max(0.08, c * 0.38 + 0.1);
      // Point toes downward (positive rotation.x tilts front of shoe down!)
      rig.leftAnkle.rotation.x = 0.62;

      rig.rightHip.rotation.x = s * legAmp;
      rig.rightKnee.rotation.x = Math.max(0.08, -c * 0.38 + 0.1);
      rig.rightAnkle.rotation.x = 0.62;

      // Arms gracefully lifted sideways for balance
      rig.leftShoulder.rotation.z = 0.92 + Math.sin(phase * TAU) * 0.08;
      rig.rightShoulder.rotation.z = -0.92 - Math.sin(phase * TAU) * 0.08;
      rig.leftElbow.rotation.x = -0.18;
      rig.rightElbow.rotation.x = -0.18;

      out.hipLift = tiptoeLift;
      if (crossed(0.25) || crossed(0.75)) {
        out.footEvent = true;
      }
      break;
    }

    case 'merangkak': {
      // Friendly hands-and-knees crawl under rainbow arches on soft foam mat!
      const crawlAmp = 0.42;
      const sway = s * 0.06;
      // Lower body onto mat (mat top is y = 0.04)
      rig.hips.position.y = 0.305 + Math.abs(c) * 0.015;
      rig.hips.rotation.x = 1.24; // almost horizontal forward!
      rig.hips.rotation.y = sway;

      rig.spine.rotation.x = 0.05;
      rig.spine.rotation.y = -sway * 1.4;
      // Lift head up so child looks happily ahead!
      rig.neck.rotation.x = -1.02 + Math.abs(s) * 0.04;

      // Opposite arm/knee crawl rhythm: left arm forward with right knee forward
      rig.leftShoulder.rotation.x = -1.24 - s * crawlAmp;
      rig.leftShoulder.rotation.z = 0.12;
      rig.leftElbow.rotation.x = -0.18 - Math.max(0, s) * 0.2;

      rig.rightShoulder.rotation.x = -1.24 + s * crawlAmp;
      rig.rightShoulder.rotation.z = -0.12;
      rig.rightElbow.rotation.x = -0.18 - Math.max(0, -s) * 0.2;

      // Thighs down to knees on the mat, shins angled back
      rig.leftHip.rotation.x = -1.12 + s * (crawlAmp * 0.85);
      rig.leftKnee.rotation.x = 1.52;
      rig.leftAnkle.rotation.x = 0.35;

      rig.rightHip.rotation.x = -1.12 - s * (crawlAmp * 0.85);
      rig.rightKnee.rotation.x = 1.52;
      rig.rightAnkle.rotation.x = 0.35;

      if (rig.leftPony) rig.leftPony.rotation.x = 0.45;
      if (rig.rightPony) rig.rightPony.rotation.x = 0.45;

      out.shadowScale = 1.28;
      out.shadowOpacity = 0.48;
      if (crossed(0.25) || crossed(0.75)) {
        out.footEvent = true;
      }
      break;
    }
  }
}
