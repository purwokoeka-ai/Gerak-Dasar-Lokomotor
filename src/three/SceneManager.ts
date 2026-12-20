import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MOVEMENT_MAP } from '../data/movements';
import type { CameraPreset, CharacterId, MovementId, SceneCallbacks } from '../types';
import { buildStudentCharacter, type CharacterRig } from './characterBuilder';
import {
  buildSchoolyardEnvironment,
  LANE_HALF_LENGTH,
  type EnvironmentHandle,
} from './environmentBuilder';
import { applyMovementPose, type AnimOutput } from './movementAnimator';
import { createProceduralTextures, type TextureBundle } from './textures';

// Reusable scratch objects (zero GC allocations in animation loop)
const _vec3 = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();

interface Particle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Vector3;
  life: number;
  maxLife: number;
  scale: number;
  isConfetti: boolean;
}

const MAX_DUST = 32;
const MAX_CONFETTI = 64;

export class SceneManager {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private textures: TextureBundle;
  private env: EnvironmentHandle;
  private character: CharacterRig;
  private contactShadow: THREE.Mesh;
  private dustMesh: THREE.InstancedMesh;
  private confettiMesh: THREE.InstancedMesh;
  private dustPool: Particle[] = [];
  private confettiPool: Particle[] = [];

  private isSoftwareGl: boolean;
  private callbacks: SceneCallbacks;

  private movement: MovementId = 'berjalan';
  private characterId: CharacterId = 'budi';
  private isPlaying = true;
  private speedMultiplier = 1.0;
  private isCelebrating = false;
  private celebrateTimer = 0;

  private phase = 0;
  private travelX = -2.4;
  private travelDir = 1;
  private currentFacingYaw = Math.PI / 2;
  private elapsed = 0;
  private lastTimestamp = 0;
  private frameId = 0;
  private disposed = false;

  private cameraTransitionActive = false;
  private desiredPreset: CameraPreset = 'sudut';
  private followCharacter = true;

  private animOut: AnimOutput = {
    hipLift: 0,
    footEvent: false,
    isJumpEvent: false,
    shadowScale: 1,
    shadowOpacity: 0.56,
  };

  private handleResizeBound: () => void;
  private handleContextLostBound: (e: Event) => void;
  private handleContextRestoredBound: () => void;

  constructor(container: HTMLElement, callbacks: SceneCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    // Detect software WebGL strictly from renderer string
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    // Scene & horizon-matched fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xcfe9ff);
    this.scene.fog = new THREE.Fog(0xd8edfa, 24, 72);

    // Mandatory RoomEnvironment studio reflections on every device
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Camera
    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 140);
    this.camera.position.set(1.2, 2.35, 6.4);

    // OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = false;
    this.controls.minDistance = 2.6;
    this.controls.maxDistance = 16;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.minPolarAngle = 0.18;
    this.controls.target.set(0, 0.72, 0);
    this.controls.addEventListener('start', () => {
      this.cameraTransitionActive = false;
      this.followCharacter = false;
    });

    // Warm/cool 3-point sunlit schoolyard lighting rig (1 shadow caster!)
    const hemi = new THREE.HemisphereLight(0x9bd2ff, 0x5d8f44, 0.95);
    this.scene.add(hemi);

    const sunKey = new THREE.DirectionalLight(0xfff1d6, 2.15);
    sunKey.position.set(9, 14, 10);
    sunKey.castShadow = !this.isSoftwareGl;
    sunKey.shadow.mapSize.width = 2048;
    sunKey.shadow.mapSize.height = 2048;
    sunKey.shadow.camera.near = 1;
    sunKey.shadow.camera.far = 36;
    sunKey.shadow.camera.left = -9;
    sunKey.shadow.camera.right = 9;
    sunKey.shadow.camera.top = 7;
    sunKey.shadow.camera.bottom = -7;
    sunKey.shadow.bias = -0.0005;
    sunKey.shadow.normalBias = 0.025;
    this.scene.add(sunKey);

    const rimFill = new THREE.DirectionalLight(0xc2e6ff, 0.55);
    rimFill.position.set(-8, 6, -9);
    this.scene.add(rimFill);

    // Build textures, schoolyard & articulated student
    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.env = buildSchoolyardEnvironment(this.textures);
    this.scene.add(this.env.group);

    this.character = buildStudentCharacter(this.textures);
    this.character.root.position.set(this.travelX, 0, 0);
    this.character.root.rotation.y = this.currentFacingYaw;
    this.scene.add(this.character.root);

    // Soft radial contact shadow plane beneath student
    const shadowGeo = new THREE.PlaneGeometry(0.95, 0.95);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.56,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    this.contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.contactShadow.position.set(this.travelX, 0.022, 0);
    this.scene.add(this.contactShadow);

    // Pooled dust puff InstancedMesh
    const dustGeo = new THREE.IcosahedronGeometry(0.08, 1);
    const dustMat = new THREE.MeshStandardMaterial({
      color: 0xf4eee0,
      roughness: 0.95,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    this.dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, MAX_DUST);
    this.dustMesh.frustumCulled = false;
    this.dustMesh.count = MAX_DUST;
    for (let i = 0; i < MAX_DUST; i++) {
      this.dustPool.push({
        active: false,
        pos: new THREE.Vector3(0, -10, 0),
        vel: new THREE.Vector3(),
        rot: new THREE.Vector3(),
        life: 0,
        maxLife: 0.5,
        scale: 0,
        isConfetti: false,
      });
      _mat4.makeScale(0, 0, 0);
      this.dustMesh.setMatrixAt(i, _mat4);
    }
    this.dustMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.dustMesh);

    // Pooled confetti InstancedMesh for quiz celebrations
    const confettiGeo = new THREE.BoxGeometry(0.075, 0.04, 0.012);
    const confettiMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.45,
      metalness: 0.15,
    });
    this.confettiMesh = new THREE.InstancedMesh(confettiGeo, confettiMat, MAX_CONFETTI);
    this.confettiMesh.frustumCulled = false;
    const cPalette = [0xef4444, 0xf59e0b, 0x10b981, 0x0284c7, 0xa855f7, 0xec4899];
    for (let i = 0; i < MAX_CONFETTI; i++) {
      this.confettiPool.push({
        active: false,
        pos: new THREE.Vector3(0, -10, 0),
        vel: new THREE.Vector3(),
        rot: new THREE.Vector3(),
        life: 0,
        maxLife: 1.6,
        scale: 0,
        isConfetti: true,
      });
      _mat4.makeScale(0, 0, 0);
      this.confettiMesh.setMatrixAt(i, _mat4);
      _color.setHex(cPalette[i % cPalette.length]);
      this.confettiMesh.setColorAt(i, _color);
    }
    this.confettiMesh.instanceMatrix.needsUpdate = true;
    if (this.confettiMesh.instanceColor) this.confettiMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.confettiMesh);

    // Initial pose
    applyMovementPose(this.character, this.movement, 0.15, 0.14, this.animOut, false, 0);

    // Pre-warm shaders on GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind listeners
    this.handleResizeBound = this.onResize.bind(this);
    this.handleContextLostBound = (e: Event) => {
      e.preventDefault();
      this.callbacks.onWebglLost?.();
    };
    this.handleContextRestoredBound = () => {
      this.callbacks.onWebglRestored?.();
    };

    window.addEventListener('resize', this.handleResizeBound);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLostBound);
    this.renderer.domElement.addEventListener(
      'webglcontextrestored',
      this.handleContextRestoredBound,
    );

    // Start loop
    this.lastTimestamp = performance.now();
    this.scheduleNext(true);
  }

  public setMovement(id: MovementId): void {
    if (this.movement === id) return;
    this.movement = id;
    this.phase = 0;
    this.isCelebrating = false;
    this.env.setMovementProps(id);

    // Start slightly left of center for hurdles/arches so kids see the full obstacle sequence cleanly!
    if (id === 'melompat' || id === 'merangkak' || id === 'meloncat') {
      this.travelX = -3.3;
      this.travelDir = 1;
      this.currentFacingYaw = Math.PI / 2;
      this.character.root.rotation.y = this.currentFacingYaw;
    }
    this.spawnDustBurst(this.travelX, 0.08, 0, 5);
  }

  public setCharacter(id: CharacterId): void {
    if (this.characterId === id) return;
    this.characterId = id;
    this.character.setAppearance(id);
    this.spawnDustBurst(this.travelX, 0.55, 0, 6);
  }

  public setPlaying(playing: boolean): void {
    this.isPlaying = playing;
  }

  public setSpeed(mult: number): void {
    this.speedMultiplier = mult;
  }

  public setCameraPreset(preset: CameraPreset): void {
    this.desiredPreset = preset;
    this.cameraTransitionActive = true;
    this.followCharacter = true;
  }

  public triggerCelebration(): void {
    this.isCelebrating = true;
    this.celebrateTimer = 0;
    this.spawnConfettiBurst(this.travelX, 1.35, 0);
  }

  public resetView(): void {
    this.travelX = -2.2;
    this.travelDir = 1;
    this.currentFacingYaw = Math.PI / 2;
    this.character.root.rotation.y = this.currentFacingYaw;
    this.setCameraPreset('sudut');
  }

  private spawnDustBurst(x: number, y: number, z: number, count: number): void {
    let spawned = 0;
    for (let i = 0; i < this.dustPool.length && spawned < count; i++) {
      const p = this.dustPool[i];
      if (!p.active) {
        p.active = true;
        p.pos.set(x + (Math.random() - 0.5) * 0.28, y, z + (Math.random() - 0.5) * 0.28);
        p.vel.set(
          (Math.random() - 0.5) * 0.9,
          0.45 + Math.random() * 0.55,
          (Math.random() - 0.5) * 0.9,
        );
        p.life = 0;
        p.maxLife = 0.38 + Math.random() * 0.25;
        p.scale = 0.7 + Math.random() * 0.65;
        spawned++;
      }
    }
  }

  private spawnConfettiBurst(x: number, y: number, z: number): void {
    for (let i = 0; i < this.confettiPool.length; i++) {
      const p = this.confettiPool[i];
      p.active = true;
      p.pos.set(x + (Math.random() - 0.5) * 0.5, y, z + (Math.random() - 0.5) * 0.5);
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.4 + Math.random() * 2.4;
      p.vel.set(Math.cos(ang) * spd, 2.8 + Math.random() * 2.8, Math.sin(ang) * spd);
      p.rot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      p.life = 0;
      p.maxLife = 1.4 + Math.random() * 0.9;
      p.scale = 0.85 + Math.random() * 0.7;
    }
  }

  private updateParticles(dt: number): void {
    let dustDirty = false;
    for (let i = 0; i < this.dustPool.length; i++) {
      const p = this.dustPool[i];
      if (!p.active) continue;
      dustDirty = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.dustMesh.setMatrixAt(i, _mat4);
        continue;
      }
      p.pos.addScaledVector(p.vel, dt);
      p.vel.y -= 1.2 * dt;
      const s = p.scale * Math.sin((p.life / p.maxLife) * Math.PI);
      _scale.setScalar(Math.max(0.001, s));
      _quat.identity();
      _mat4.compose(p.pos, _quat, _scale);
      this.dustMesh.setMatrixAt(i, _mat4);
    }
    if (dustDirty) this.dustMesh.instanceMatrix.needsUpdate = true;

    let confDirty = false;
    for (let i = 0; i < this.confettiPool.length; i++) {
      const p = this.confettiPool[i];
      if (!p.active) continue;
      confDirty = true;
      p.life += dt;
      if (p.life >= p.maxLife || p.pos.y < 0.02) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.confettiMesh.setMatrixAt(i, _mat4);
        continue;
      }
      p.vel.y -= 5.8 * dt;
      p.vel.x *= Math.exp(-1.2 * dt);
      p.vel.z *= Math.exp(-1.2 * dt);
      p.pos.addScaledVector(p.vel, dt);
      p.rot.x += dt * 7;
      p.rot.y += dt * 5;
      const fade = 1 - Math.max(0, (p.life / p.maxLife - 0.7) / 0.3);
      _euler.set(p.rot.x, p.rot.y, p.rot.z);
      _quat.setFromEuler(_euler);
      _scale.setScalar(p.scale * fade);
      _mat4.compose(p.pos, _quat, _scale);
      this.confettiMesh.setMatrixAt(i, _mat4);
    }
    if (confDirty) this.confettiMesh.instanceMatrix.needsUpdate = true;
  }

  private getPresetCameraOffset(preset: CameraPreset): { cam: THREE.Vector3; look: THREE.Vector3 } {
    const cx = this.travelX * 0.48;
    switch (preset) {
      case 'samping':
        return {
          cam: _targetCamPos.set(cx, 1.48, 5.2),
          look: _targetLookAt.set(cx, 0.72, 0),
        };
      case 'depan':
        return {
          cam: _targetCamPos.set(
            this.travelX + this.travelDir * 4.2,
            1.55,
            1.35,
          ),
          look: _targetLookAt.set(this.travelX, 0.72, 0),
        };
      case 'atas':
        return {
          cam: _targetCamPos.set(cx, 7.6, 5.6),
          look: _targetLookAt.set(cx, 0.35, 0),
        };
      case 'sudut':
      default:
        return {
          cam: _targetCamPos.set(cx + 2.1, 2.25, 6.2),
          look: _targetLookAt.set(cx, 0.68, 0),
        };
    }
  }

  private step(dt: number): void {
    this.elapsed += dt;
    this.env.update(this.elapsed, dt);

    const meta = MOVEMENT_MAP[this.movement];
    if (this.isCelebrating) {
      this.celebrateTimer += dt;
      applyMovementPose(
        this.character,
        this.movement,
        this.phase,
        this.phase,
        this.animOut,
        true,
        this.celebrateTimer,
      );
      if (this.celebrateTimer > 1.45) {
        this.isCelebrating = false;
      }
    } else {
      const prevPhase = this.phase;
      if (this.isPlaying) {
        const cycleRate =
          this.movement === 'berlari'
            ? 1.85
            : this.movement === 'melompat'
              ? 0.92
              : this.movement === 'meloncat'
                ? 1.2
                : this.movement === 'merangkak'
                  ? 0.95
                  : this.movement === 'berjinjit'
                    ? 0.98
                    : 1.05;

        this.phase = (this.phase + dt * cycleRate * this.speedMultiplier) % 1;

        // Move character smoothly back and forth along the lane
        this.travelX += this.travelDir * meta.baseTravelSpeed * dt * this.speedMultiplier;
        if (this.travelX > LANE_HALF_LENGTH - 0.3) {
          this.travelX = LANE_HALF_LENGTH - 0.3;
          this.travelDir = -1;
        } else if (this.travelX < -LANE_HALF_LENGTH + 0.3) {
          this.travelX = -LANE_HALF_LENGTH + 0.3;
          this.travelDir = 1;
        }
      }

      // Smoothly turn around at end of lane
      const targetYaw = this.travelDir > 0 ? Math.PI / 2 : -Math.PI / 2;
      let diff = targetYaw - this.currentFacingYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.currentFacingYaw += diff * (1 - Math.exp(-9 * dt));

      this.character.root.position.set(this.travelX, 0, 0);
      this.character.root.rotation.y = this.currentFacingYaw;

      applyMovementPose(
        this.character,
        this.movement,
        this.phase,
        prevPhase,
        this.animOut,
        false,
        0,
      );

      if (this.isPlaying && this.animOut.footEvent) {
        const puffCount = this.animOut.isJumpEvent ? 6 : 3;
        this.spawnDustBurst(this.travelX, 0.05, 0, puffCount);
        this.callbacks.onFootstep?.(this.movement, this.animOut.isJumpEvent);
      }
    }

    // Contact shadow tracks character position & height
    this.contactShadow.position.set(this.travelX, 0.023, 0);
    this.contactShadow.scale.setScalar(this.animOut.shadowScale);
    (this.contactShadow.material as THREE.MeshBasicMaterial).opacity = this.animOut.shadowOpacity;

    // Update particles
    this.updateParticles(dt);

    // Camera damping transition
    if (this.cameraTransitionActive) {
      const { cam, look } = this.getPresetCameraOffset(this.desiredPreset);
      const damp = 1 - Math.exp(-4.2 * dt);
      this.camera.position.lerp(cam, damp);
      this.controls.target.lerp(look, damp);
      if (
        this.camera.position.distanceTo(cam) < 0.04 &&
        this.controls.target.distanceTo(look) < 0.04
      ) {
        this.cameraTransitionActive = false;
      }
    } else if (this.followCharacter) {
      // Softly track character X so hero stays centered while keeping user camera height/angle
      _vec3.set(this.travelX * 0.42, this.controls.target.y, 0);
      const dx = (_vec3.x - this.controls.target.x) * (1 - Math.exp(-2.6 * dt));
      this.controls.target.x += dx;
      this.camera.position.x += dx * 0.85;
    }

    this.controls.update();
  }

  private renderAndSchedule(): void {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min((now - this.lastTimestamp) / 1000, 0.05);
    this.lastTimestamp = now;

    this.step(dt);
    this.renderer.render(this.scene, this.camera);

    this.scheduleNext(false);
  }

  private scheduleNext(initial: boolean): void {
    if (this.disposed) return;
    if (this.isSoftwareGl && !initial) {
      this.afterDraw(() => this.renderAndSchedule());
    } else {
      this.frameId = requestAnimationFrame(() => this.renderAndSchedule());
    }
  }

  private afterDraw(cb: () => void): void {
    if (this.disposed) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private onResize(): void {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResizeBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLostBound);
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestoredBound,
    );

    this.controls.dispose();
    this.character.dispose();
    this.env.dispose();
    this.textures.dispose();
    this.contactShadow.geometry.dispose();
    (this.contactShadow.material as THREE.Material).dispose();
    this.dustMesh.geometry.dispose();
    (this.dustMesh.material as THREE.Material).dispose();
    this.confettiMesh.geometry.dispose();
    (this.confettiMesh.material as THREE.Material).dispose();
    if (this.scene.environment) {
      this.scene.environment.dispose();
    }
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
