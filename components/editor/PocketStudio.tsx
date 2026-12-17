'use client';

import { useMemo, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Canvas } from '@react-three/fiber';
import { Grid, OrbitControls } from '@react-three/drei';
import { ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Boxes, Check, ChevronDown, ChevronUp,
  Image as ImageIcon, LoaderCircle, Minus, Move, Play, Plus, Redo2, RotateCw, Trash2, Undo2 } from 'lucide-react';
import type { GameObject, GameObjectProperties } from '@/types/game';
import { BACKDROPS, findBackdrop } from '@/lib/models/backdrops';
import { catalogCoverUrl } from '@/lib/models/catalogUrls';
import { PICKER_CHARACTERS } from '@/lib/prefabs/characters';
import { buildCharacterVisual } from '@/lib/prefabs/characterPayload';
import { editorPosition, placementFor, storedPosition } from '@/lib/editor/sceneCoordinates';
import { newObjectId } from '@/lib/editor/commandWrite';
import { WorldScenery } from '../player/WorldScenery';
import { deriveStarterWorldPresentation } from '@/lib/player/starterWorldPresentation';
import { platformSurfaceForObject, safeParseProperties } from '@/lib/player/objectPlacement';
import { coerceLightingPreset } from '@/lib/scene/lightingPresets';
import { useTranslator } from '../common/LocaleProvider';
import { SceneLights } from '../three/SceneLights';
import SceneView from './SceneView';
import type { EditorProject, EditorScene } from './GameEditor';
import { BASIC_COLLECTIBLES, FANCY_COLLECTIBLES } from './CollectibleSelector';
import { BASIC_OBSTACLES, HAZARD_OBSTACLES } from './ObstacleSelector';

const query = '(max-width: 767px), (max-height: 520px) and (pointer: coarse)';
function subscribe(notify: () => void) {
  const match = window.matchMedia(query);
  match.addEventListener('change', notify);
  return () => match.removeEventListener('change', notify);
}

export function usePocketLayout() {
  return useSyncExternalStore<boolean | null>(subscribe, () => window.matchMedia(query).matches, () => null);
}

type Props = {
  project: EditorProject;
  scene: EditorScene | null;
  world?: { templateId: string; templateVersion: number };
  selection: GameObject | null;
  select: (item: GameObject) => void;
  changeScene: (scene: EditorScene) => void;
  write: (command: unknown, changed: EditorScene, selection: GameObject | null) => Promise<void>;
  undo?: () => Promise<boolean> | undefined;
  redo?: () => Promise<boolean> | undefined;
};

function properties(item?: GameObject): GameObjectProperties {
  return typeof item?.properties === 'string' ? safeParseProperties(item.properties) : item?.properties ?? {};
}

const chip = 'flex shrink-0 min-h-11 min-w-11 items-center justify-center gap-1 rounded-2xl bg-white px-2 text-sm font-extrabold text-slate-700 shadow-sm ring-1 ring-slate-200 active:bg-violet-100 disabled:opacity-40 aria-pressed:bg-violet-100 aria-pressed:text-violet-900 aria-pressed:ring-violet-500';
const library = {
  character: PICKER_CHARACTERS.map(item => ({ name: item.name, url: item.model_url, visual: buildCharacterVisual(item).properties })),
  collectible: [...BASIC_COLLECTIBLES, ...FANCY_COLLECTIBLES].map(item => ({
    name: item.name, url: '/models/props/' + item.id + '.glb',
    visual: { shape: 'model' as const, collectibleType: item.id, color: item.color, size: item.size, model_url: '/models/props/' + item.id + '.glb' },
  })),
  obstacle: [...BASIC_OBSTACLES, ...HAZARD_OBSTACLES].map(item => ({
    name: item.name, url: '/models/props/' + item.id + '.glb',
    visual: { shape: 'model' as const, obstacleType: item.id, color: item.color, size: item.size, model_url: '/models/props/' + item.id + '.glb' },
  })),
};
const tools = ['character', 'collectible', 'obstacle', 'platform'] as const;

function Cover({ url }: { url?: string }) {
  const cover = url && catalogCoverUrl(url);
  return cover ? <span className="block size-full bg-contain bg-center bg-no-repeat" style={{ backgroundImage: 'url(' + cover + ')' }} />
    : <Boxes className="m-auto text-violet-500" />;
}

export function PocketStudio({ project, scene, world, selection, select, changeScene, write, undo, redo }: Props) {
  const t = useTranslator();
  const orbit = useRef(null);
  const locked = useRef(false);
  const [focus, setFocus] = useState(0);
  const [mode, setMode] = useState<'edit' | 'add' | 'sky'>('edit');
  const [kind, setKind] = useState<typeof tools[number]>('character');
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const busy = status === 'saving';
  const surfaces = useMemo(() => (scene?.game_objects ?? []).flatMap(o => platformSurfaceForObject(o, false) ?? []), [scene?.game_objects]);
  const theme = deriveStarterWorldPresentation(world) ? world?.templateId : undefined;
  if (!scene) return <div className="p-8">{t('editor.game.noSceneYet')} <Link href="/projects">{t('common.back')}</Link></div>;
  const legacy = !world;
  const objects = scene.game_objects ?? [];
  const visible = objects.filter(o => o.type !== 'sound');
  const current = visible.find(o => o.id === selection?.id) ?? visible.find(o => o.type === 'character') ?? visible[0];
  const props = properties(current);
  const background = findBackdrop(scene.background_image_url)?.url;
  const run = async (action: () => Promise<void | boolean> | undefined) => {
    if (locked.current) return;
    locked.current = true;
    setStatus('saving');
    try {
      const result = await action();
      setStatus(result === false ? 'error' : 'saved');
    } catch {
      setStatus('error');
    } finally {
      locked.current = false;
    }
  };
  const choose = (item: GameObject) => {
    if (locked.current) return;
    select(item);
    setMode('edit');
    setFocus(n => n + 1);
  };
  const update = (patch: GameObjectProperties) => run(() => {
    const position = patch.position;
    const changed = { ...current, properties: { ...props, ...patch },
      ...(position && { position_x: position.x, position_y: position.y, position_z: position.z }) };
    return write({ type: 'object.update', objectId: current.id, properties: patch },
      { ...scene, game_objects: objects.map(o => o.id === current.id ? changed : o) }, changed);
  });
  const move = (dx: number, dy: number, dz: number) => {
    const [x, y, z] = editorPosition(current, legacy);
    void update({ position: storedPosition({ x: x + dx, y: y + dy, z: z + dz }, legacy) });
  };
  const resize = (factor: number) => {
    const adjust = (n: number) => Math.min(10000, Math.max(1, Math.round(n * factor * 10) / 10));
    const base = props.size;
    const size = current.type === 'platform' || typeof base === 'object'
      ? { ...(typeof base === 'object' ? base : {}),
        width: adjust(typeof base === 'object' && base.width != null ? base.width : 1000),
        height: adjust(typeof base === 'object' && base.height != null ? base.height : 50) }
      : adjust(base ?? (current.scale_x ?? 1) * 100);
    void update({ size });
  };
  const add = (label: string, visual: GameObjectProperties) => run(async () => {
    const id = newObjectId();
    let name = label;
    for (let n = 2; objects.some(o => o.name === name); n++) name = label + ' ' + n;
    const platforms = visible.filter(o => o.type === 'platform');
    const edge = platforms.reduce((right, o) => {
      const size = properties(o).size;
      return Math.max(right, editorPosition(o, legacy)[0] + (typeof size === 'object' ? size.width ?? 1000 : 1000) / 200);
    }, -3);
    const position = kind === 'platform'
      ? storedPosition({ x: edge + 3, y: legacy ? -2 : Number(platforms.at(-1)?.position_y ?? -1), z: 0 }, legacy)
      : placementFor(objects, legacy, kind);
    const attributes = { ...visual, position };
    const item: GameObject = { id, name, type: kind, scene_id: scene.id, properties: attributes,
      position_x: position.x, position_y: position.y, position_z: position.z, logic_blocks: [] };
    await write({ type: 'object.create', objectId: id, sceneId: scene.id, name, objectType: kind, properties: attributes },
      { ...scene, game_objects: [...objects, item] }, item);
    setMode('edit');
    setFocus(n => n + 1);
  });
  const backdrop = (url: string | null) => run(() => write(
    { type: 'scene.update', sceneId: scene.id, backgroundImageUrl: url },
    { ...scene, background_image_url: url }, current ?? null,
  ));
  const remove = () => {
    if (!window.confirm(t('editor.properties.confirmDelete').replace('%@', current.name))) return;
    void run(() => write({ type: 'object.delete', objectId: current.id },
      { ...scene, game_objects: objects.filter(o => o.id !== current.id) }, null));
  };
  const steps = [
    [ArrowLeft, -1, 0, 0, '−X'], [ArrowRight, 1, 0, 0, '+X'],
    [ArrowUp, 0, 0, -1, '−Z'], [ArrowDown, 0, 0, 1, '+Z'],
    [ChevronUp, 0, 1, 0, '+Y'], [ChevronDown, 0, -1, 0, '−Y'],
  ] as const;
  return (
    <main data-testid="pocket-studio" className="studio-body flex h-dvh flex-col overflow-hidden bg-slate-50 text-slate-900">
      <header className="flex min-h-16 items-center gap-2 border-b border-slate-200 bg-white px-2">
        <Link href="/projects" aria-disabled={busy} onClick={e => { if (busy) e.preventDefault(); }} aria-label={t('common.back')} className={chip}><ArrowLeft size={19} /></Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-black">{project.title}</h1>
          <div role="status" data-save={status} className="flex items-center gap-1 truncate text-xs font-bold text-violet-700">
            {busy ? <LoaderCircle size={13} className="animate-spin" /> : status === 'saved' && <Check size={13} />}
            {status === 'idle' ? t('editor.mobile.title') : busy ? t('editor.saving') : status === 'saved' ? t('editor.saved') : t('editor.saveFailed')}
          </div>
        </div>
        <button disabled={!undo || busy} aria-label={t('editor.paint.undo')} className={chip} onClick={() => undo && run(undo)}><Undo2 size={18} /></button>
        <button disabled={!redo || busy} aria-label={t('editor.paint.redo')} className={chip} onClick={() => redo && run(redo)}><Redo2 size={18} /></button>
        <a href={busy ? undefined : '/play/' + project.id} className="flex min-h-11 items-center gap-1 rounded-2xl bg-violet-600 px-3 font-bold text-white">
          <Play size={15} fill="currentColor" />{t('editor.play')}
        </a>
      </header>
      <div className="flex min-h-0 flex-1 flex-col landscape:flex-row">
        <div className="relative h-[36dvh] min-h-36 shrink-0 bg-sky-100 bg-cover bg-center landscape:h-auto landscape:w-[47%]"
          style={{ backgroundImage: background ? 'url(' + background + ')' : undefined }}>
          <Canvas camera={{ position: [3, 4, 8], fov: 46 }} dpr={[1, 1.5]}>
            <SceneLights preset={coerceLightingPreset(scene.lighting_preset) ?? undefined} />
            <OrbitControls ref={orbit} target={[0, 0, 0]} makeDefault />
            {!theme && <Grid args={[40, 30]} position={[0, legacy ? -.01 : -2.05, 0]} fadeDistance={28} />}
            {theme && <WorldScenery theme={theme} surfaces={surfaces} still />}
            <SceneView scene={scene} legacy={legacy} orbitRef={orbit} focusRequest={focus}
              skySteps={world?.templateId === 'platformer' && world.templateVersion >= 2}
              selectedObject={current} onSelectObject={choose} />
          </Canvas>
          {(project.scenes?.length ?? 0) > 1 && <select aria-label={t('editor.scene')} disabled={busy} value={scene.id}
            className="absolute left-2 top-2 min-h-11 max-w-40 rounded-xl bg-white px-3 font-bold"
            onChange={event => { const next = project.scenes?.find(s => s.id === event.target.value); if (next) changeScene(next); }}>
            {project.scenes?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>}
        </div>
        <div className="min-h-0 min-w-0 flex-1 overflow-y-auto px-3 pb-6">
          <nav className="sticky top-0 z-10 flex gap-2 bg-slate-50 py-3">
            <button className={chip + ' flex-1'} aria-pressed={mode === 'edit'} onClick={() => setMode('edit')}><Move size={16} />{t('editor.move')}</button>
            <button className={chip + ' flex-1'} aria-pressed={mode === 'add'} onClick={() => setMode('add')}><Plus size={17} />{t('editor.addScene')}</button>
            <button className={chip} aria-label={t('editor.changeBackdrop')} aria-pressed={mode === 'sky'} onClick={() => setMode('sky')}><ImageIcon size={19} /></button>
          </nav>
          {status === 'error' && <p role="alert" className="pb-2 text-sm font-bold text-red-700">{t('editor.game.saveFailedHint')}</p>}
          <fieldset disabled={busy} className="min-w-0 space-y-3">
            {mode === 'edit' && <>
              <div className="flex gap-2 overflow-x-auto p-1">
                {visible.map(obj => <button key={obj.id} aria-pressed={obj.id === current?.id} onClick={() => choose(obj)}
                  className={chip + ' max-w-40'}><span className="flex size-10 shrink-0"><Cover url={properties(obj).model_url} /></span>
                  <span className="truncate">{obj.name}</span></button>)}
              </div>
              {current && <>
                <div className="flex items-center justify-between gap-2 text-sm">
                  <strong className="truncate">{current.name}</strong>
                  <span className="shrink-0 font-mono text-xs text-slate-600" dir="ltr">{editorPosition(current, legacy).map((v, i) => 'XYZ'[i] + ' ' + +v.toFixed(2)).join(' · ')}</span>
                </div>
                <div className="grid grid-cols-6 gap-1.5" dir="ltr">
                  {steps.map(([Icon, x, y, z, axis]) => <button key={axis} className={chip + ' min-h-16 min-w-0 flex-col px-0'}
                    aria-label={t('editor.move') + ' ' + axis} onClick={() => move(x * .5, y * .5, z * .5)}>
                    <Icon className="text-violet-600" size={21} /><span className="text-xs">{axis}</span>
                  </button>)}
                </div>
                <div className="flex items-center gap-2">
                  <button className={chip} onClick={() => resize(.8)} aria-label={t('editor.scale') + ' −'}><Minus size={17} /></button>
                  <span className="text-sm font-bold">{t('editor.scale')}</span>
                  <button className={chip} onClick={() => resize(1.25)} aria-label={t('editor.scale') + ' +'}><Plus size={17} /></button>
                  {current.type !== 'platform' && <button className={chip} aria-label={t('editor.rotate')}
                    onClick={() => update({ rotation: { x: 0, z: 0, ...props.rotation, y: ((props.rotation?.y ?? 0) + 45) % 360 } })}>
                    <RotateCw size={17} />45°
                  </button>}
                  <button className={chip + ' ml-auto text-rose-600'} aria-label={t('editor.properties.delete')} onClick={remove}><Trash2 size={17} /></button>
                </div>
              </>}
              <p className="rounded-2xl bg-violet-100 px-4 py-3 text-sm font-semibold text-violet-900">{t('editor.mobile.subtitle')}</p>
            </>}
            {mode === 'add' && <>
              <div className="flex gap-2 overflow-x-auto p-1">{tools.map(k =>
                <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)} className={chip}>{t(`toolbar.${k}`)}</button>)}</div>
              {kind === 'platform' ? <button className={chip} onClick={() => add(t('toolbar.platform'), { shape: 'plane', size: { width: 600, height: 500 }, color: '#6f73ee' })}>
                <Plus size={17} />{t('toolbar.platform')}</button> :
                <div className="grid grid-cols-3 gap-2">{library[kind].map(item =>
                  <button key={item.name} className={chip + ' flex-col py-2'} onClick={() => add(item.name, item.visual)}>
                    <span className="size-16"><Cover url={item.url} /></span>
                    <span className="max-w-full truncate text-xs">{item.name}</span>
                  </button>)}</div>}
            </>}
            {mode === 'sky' && <div className="grid grid-cols-2 gap-2">
              <button className={chip} onClick={() => backdrop(null)}>{t('editor.backdropPicker.none.label')}</button>
              {BACKDROPS.map(b => <button key={b.id} aria-pressed={background === b.url} onClick={() => backdrop(b.url)}
                className={chip + ' flex-col py-2'}><span className="h-16 w-full rounded-xl bg-cover bg-center" style={{ backgroundImage: 'url(' + b.url + ')' }} />{b.name}</button>)}
            </div>}
          </fieldset>
        </div>
      </div>
    </main>
  );
}
