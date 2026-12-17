// Stage markers on the globe: each stage that exists in the current year shows a token for its
// appearance (city, tents, ruins…). The current moment's stage is ringed in gold; clicking a marker
// goes to that stage's most recent moment (storyboard §3: "clicking a moment sets the time and flies").
import { use, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sprite, SpriteMaterial, Vector3 } from 'three';
import { loadIndex, type ContentIndex, type StageSummary } from '../data/content';
import { loadWorld } from '../globe/worldData';
import { EARTH_RADIUS, latLonToVec3 } from '../globe/geo';
import { terrainHeightKm } from '../globe/terrain';
import { stageStateAt } from '../state/timeline';
import { useStore } from '../state/store';
import { goToStep } from '../state/actions';
import { stageIcon } from './icons';
import { liveView } from '../camera/CameraRig';

const PX = 22;

/** The stage's most recent moment at or before a year, else its first moment. */
export function momentForStage(index: ContentIndex, stageId: string, year: number) {
  const here = index.steps.filter((s) => s.kind === 'moment' && s.stage === stageId);
  return [...here].reverse().find((s) => s.year <= year) ?? here[0];
}

function MarkerSprite({ stage, current }: { stage: StageSummary; current: boolean }) {
  const index = use(loadIndex());
  const world = use(loadWorld());
  const year = useStore((s) => s.year);
  const appearance = stageStateAt(stage, year)?.appearance ?? 'wild';
  const sprite = useMemo(() => {
    const s = new Sprite(new SpriteMaterial({ depthTest: false, depthWrite: false, sizeAttenuation: false, transparent: true }));
    const h = Math.max(0, terrainHeightKm(stage.anchor, world.globe, world.detail));
    s.position.copy(latLonToVec3(stage.anchor, EARTH_RADIUS + h + 0.3));
    s.center.set(0.5, 0.5);
    s.renderOrder = 9;
    s.name = `marker-${stage.id}`;
    return s;
  }, [stage, world]);
  (sprite.material as SpriteMaterial).map = stageIcon(appearance, current);
  (sprite.material as SpriteMaterial).needsUpdate = true;

  const toCam = useMemo(() => new Vector3(), []);
  useFrame(({ camera, size }) => {
    const n = sprite.position.clone().normalize();
    toCam.copy(camera.position).sub(sprite.position).normalize();
    // Hidden past the horizon, and once this stage's diorama is open around the camera.
    const near = liveView.tier === 'stage' && useStore.getState().openStage === stage.id;
    const a = Math.min(1, Math.max(0, n.dot(toCam) * 6)) * (near ? 0 : 1);
    sprite.visible = a > 0.02;
    (sprite.material as SpriteMaterial).opacity = a * (current ? 1 : 0.8);
    const px = current ? PX * 1.35 : PX;
    const k = (px / size.height) * (2 / camera.projectionMatrix.elements[5]);
    sprite.scale.set(k, k, 1);
  });

  return (
    <primitive
      object={sprite}
      onClick={(e: { stopPropagation(): void; delta: number }) => {
        if (e.delta > 4) return; // a drag, not a click
        e.stopPropagation();
        const m = momentForStage(index, stage.id, year);
        if (m) goToStep(index, m.id);
      }}
    />
  );
}

export function Markers() {
  const index = use(loadIndex());
  const year = useStore((s) => s.year);
  const stepId = useStore((s) => s.stepId);
  const step = stepId ? index.steps.find((s) => s.id === stepId) : undefined;
  const currentStage = step?.kind === 'moment' ? step.stage : undefined;
  const shown = index.stages.filter((s) => s.id === currentStage || (stageStateAt(s, year) && stageStateAt(s, year)!.appearance !== 'wild'));
  return (
    <group name="markers">
      {shown.map((s) => (
        <MarkerSprite key={s.id} stage={s} current={s.id === currentStage} />
      ))}
    </group>
  );
}
