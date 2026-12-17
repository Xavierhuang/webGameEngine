'use client';

import { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid } from '@react-three/drei';
import { useRef } from 'react';
import Link from 'next/link';
import { ArrowLeft, Play, Save, Undo2, Redo2, Move3D, Maximize2, RotateCw, Share2, GraduationCap, Boxes, Blocks, PanelRightOpen, PanelRightClose } from 'lucide-react';
import { ShareDialog } from './ShareDialog';
import { LogoMark } from '../common/AppNav';
import Toolbar from './Toolbar';
import ObjectsPanel from './ObjectsPanel';
import SceneTabs from './SceneTabs';
import BackdropSelector from './BackdropSelector';
import { TutorialPanel } from '../tutorials/TutorialPanel';
import SceneView from './SceneView';
import { PocketStudio, usePocketLayout } from './PocketStudio';
import PropertiesPanel from './PropertiesPanel';
import AIAssistant from './AIAssistant';
import CharacterSelector from './CharacterSelector';
import CollectibleSelector from './CollectibleSelector';
import ObstacleSelector from './ObstacleSelector';
import SoundSelector from './SoundSelector';
import { ErrorBoundary } from '../common/ErrorBoundary';
import { findBackdrop } from '../../lib/models/backdrops';
import { usesLegacyWorldCoordinates } from '../../lib/player/templateCoordinatePolicy';
import { useTranslator, useLocale } from '../common/LocaleProvider';
import { LocaleSwitcher } from '../common/LocaleSwitcher';
import { toast, Toaster } from '../common/Toast';
import { duplicatePosition, placementFor } from '@/lib/editor/sceneCoordinates';
import { normalizeDbBlocks } from '../../lib/blockly/serializer';
import { buildCharacterVisual } from '../../lib/prefabs/characterPayload';
import { listenForFocusShortcut } from '../../lib/editor/cameraFocus';
import { SceneLights } from '@/components/three/SceneLights';
import {
  LIGHTING_PRESETS,
  DEFAULT_PRESET,
  coerceLightingPreset,
  readScenePreset,
  writeScenePreset,
  type LightingPresetId,
} from '@/lib/scene/lightingPresets';
import { commandWrite, commandServiceCall, newCommandIdempotencyKey, newEditingSessionId, newObjectId } from '@/lib/editor/commandWrite';
import WorldDraftStatus from '@/components/worlds/WorldDraftStatus';
import WorldMissionPanel from '@/components/worlds/WorldMissionPanel';
import type { MissionProgress } from '@/lib/worlds/missionService';
import type { Project, Scene, GameObject } from '@/types/game';

// Blockly needs the DOM — load the block editor client-side only.
/**
 * The stage shown beside the blocks. Loaded on demand and never on the server:
 * it is the full 3D player, and the Scene tab should not pay for it.
 */
const StagePreview = dynamic(
  () => import('../player/GamePlayer').then((m) => {
    const Player = m.default;
    const Compact = (props: any) => <Player {...props} compact />;
    Compact.displayName = 'StagePreview';
    return Compact;
  }),
  { ssr: false, loading: () => <div className="h-full w-full bg-slate-900" /> }
);

const BlockEditor = dynamic(() => import('./BlockEditor'), {
  ssr: false,
  // Loading fallback shown for <1s while the code-split chunk loads. Kept as
  // an English literal because `dynamic`'s loading callback runs outside any
  // component's render, so `useTranslator()` can't be called here. The spinner
  // does most of the communication.
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-3 text-slate-500 text-sm">
        <div className="w-6 h-6 border-2 border-slate-300 border-t-slate-700 rounded-full animate-spin" />
        Loading…
      </div>
    </div>
  ),
});

/**
 * The editor's view of a project: the player's `Project` plus the columns the
 * editor page selects that the runtime never reads. This used to be `any`,
 * which is where 97 of the file's `any`s came from — the same object reaches
 * the player fully typed.
 */
export interface EditorScene extends Scene {
  order_index?: number;
  background_image_url?: string | null;
  lighting_preset?: string | null;
}

export interface EditorProject extends Project {
  scenes?: EditorScene[];
  visibility?: string;
  moderation_status?: string;
  genre?: string | null;
  assets?: Array<{ id?: string; name: string; asset_type: string; file_url: string | null }>;
}

interface GameEditorProps {
  projectId: string;
  initialData: EditorProject;
  worldBuilder?: { templateId: string; templateTitle: string; templateVersion: number; revision: number; missions: MissionProgress[] };
}

// Helper function to get default properties for each object type
const getObjectDefaults = (type: string) => {
  const defaults: Record<string, any> = {
    character: {
      shape: 'box',
      color: '#60A5FA', // blue
      size: 50,
    },
    platform: {
      shape: 'plane',
      color: '#166534', // dark green
      size: { width: 2000, height: 2000 }, // taller (depth) ground by default (pixels)
    },
    /*
     * A placed effect. `shape: 'particles'` is what tells the editor and the
     * player to render an emitter here instead of a mesh — there is no
     * geometry, only the particle cloud.
     */
    particles: {
      shape: 'particles',
      color: '#F59E0B',
      size: 100,
      effect: 'sparkle',
      particleSize: 100,
      particleAmount: 100,
    },
    collectible: {
      shape: 'sphere',
      color: '#FBBF24', // yellow
      size: 30,
    },
    obstacle: {
      shape: 'box',
      color: '#EF4444', // red
      size: 50,
    },
    sprite: {
      shape: 'box',
      color: '#A78BFA', // purple
      size: 50,
    },
    sound: {
      shape: 'box',
      color: '#F472B6', // pink
      size: 40,
    },
  };
  return defaults[type] || defaults.sprite;
};

/** Marks that the first-run tutorial nudge has been shown. */
const FIRST_RUN_KEY = 'lingplay-tutorials-introduced';

/** Object columns that undo/redo reconcile against the server. */
type ObjectRow = Record<string, any>;

function objectsInSnapshot(snapshot: any): Map<string, { object: ObjectRow; sceneId: string }> {
  const map = new Map<string, { object: ObjectRow; sceneId: string }>();
  for (const scene of snapshot?.scenes ?? []) {
    for (const object of scene?.game_objects ?? []) {
      if (object?.id) map.set(object.id, { object, sceneId: scene.id });
    }
  }
  return map;
}

function parseObjectProperties(raw: unknown): Record<string, any> {
  if (typeof raw !== 'string') return (raw as Record<string, any>) ?? {};
  try { return JSON.parse(raw || '{}'); } catch { return {}; }
}

function sameNumber(a: unknown, b: unknown, fallback: number) {
  return Number(a ?? fallback) === Number(b ?? fallback);
}

export default function GameEditor({ projectId, initialData, worldBuilder }: GameEditorProps) {
  const t = useTranslator();
  const locale = useLocale();
  const pocket = usePocketLayout();
  const [project, setProject] = useState<EditorProject>(initialData);
  const [missionProgress, setMissionProgress] = useState<MissionProgress[]>(worldBuilder?.missions ?? []);
  // Task 4 compat: every project-graph write sends `If-Match: "<revision>"`.
  // useRef gives us the exact `{ current: number }` shape `commandWrite`
  // expects, and its identity is stable across renders so the ref can be
  // mutated in place from the server response.
  const revisionRef = useRef<number>(initialData?.revision ?? 0);
  const editingSessionIdRef = useRef<string>(newEditingSessionId());
  const reportMissionAction = useCallback(async (action: { type: string; [key: string]: string }) => {
    if (!worldBuilder) return;
    try {
      const response = await fetch(`/api/projects/${projectId}/world-missions`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }),
      });
      if (!response.ok) return;
      const body = await response.json();
      if (Array.isArray(body?.missions)) setMissionProgress(body.missions);
    } catch {
      // Guidance is optional; edits and play remain usable offline.
    }
  }, [projectId, worldBuilder]);
  const observedObjectIds = useRef<Set<string> | null>(null);
  useEffect(() => {
    const ids = new Set<string>();
    for (const scene of project?.scenes ?? []) for (const object of scene?.game_objects ?? []) ids.add(object.id);
    if (observedObjectIds.current === null) {
      observedObjectIds.current = ids;
      return;
    }
    for (const id of ids) if (!observedObjectIds.current.has(id)) void reportMissionAction({ type: 'object_present', objectId: id });
    observedObjectIds.current = ids;
  }, [project?.scenes, reportMissionAction]);
  const legacy = usesLegacyWorldCoordinates(worldBuilder);
  const insertAt = legacy ? { x: 500, y: 300, z: 0 } : { x: 0, y: 0, z: 0 };
  const [stageVisible, setStageVisible] = useState(true);
  const [currentScene, setCurrentScene] = useState<EditorScene | null>(null);
  const backdrop = findBackdrop(currentScene?.background_image_url)?.url;
  const [selectedObject, setSelectedObject] = useState<GameObject | null>(null);
  const [editorMode, setEditorMode] = useState<'scene' | 'logic'>('scene');
  /** Bumping this remounts the stage, which is how Restart works there. */
  const [stageNonce, setStageNonce] = useState(0);
  const [objectHistory, setObjectHistory] = useState<Array<{ id: string; objectId: string; action: string; at: number }>>([]);
  const [history, setHistory] = useState<{ past: EditorProject[]; future: EditorProject[] }>({ past: [], future: [] });
  const [showAIAssistant, setShowAIAssistant] = useState(false);
  const [showCharacterSelector, setShowCharacterSelector] = useState(false);
  const [showCollectibleSelector, setShowCollectibleSelector] = useState(false);
  const [showObstacleSelector, setShowObstacleSelector] = useState(false);
  const [showSoundSelector, setShowSoundSelector] = useState(false);
  const [transformMode, setTransformMode] = useState<'translate' | 'scale' | 'rotate'>('translate');
  // Snap-to-grid for the transform gizmo. On by default because a kid
  // aiming for "put Hero on the ground" wants Y=0, not Y=-1.837. Persisted
  // so a user who prefers free-drag stays that way across sessions.
  const [snapEnabled, setSnapEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try { return window.localStorage.getItem('lingplay.snapEnabled') !== '0'; }
    catch { return true; }
  });
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try { window.localStorage.setItem('lingplay.snapEnabled', snapEnabled ? '1' : '0'); }
    catch { /* private mode, ignore */ }
  }, [snapEnabled]);
  // Camera preset (iso/front/top/side) + monotonic request counter so a
  // repeat click on the same button still fires (SceneView's controller
  // watches the number, not the id, so identical consecutive picks are
  // observable).
  const [cameraPresetId, setCameraPresetId] = useState<'iso' | 'front' | 'top' | 'side'>('iso');
  const [cameraPresetRequest, setCameraPresetRequest] = useState(0);
  const applyCameraPreset = (id: 'iso' | 'front' | 'top' | 'side') => {
    setCameraPresetId(id);
    setCameraPresetRequest((n) => n + 1);
  };
  // Lighting preset for the current scene. Server-persisted on the scenes row
  // (migration 010) so a shared game link renders the owner's pick. The old
  // per-scene localStorage entry is kept as a read-side fallback for scenes
  // last edited before 010 shipped — writes always go to the server now.
  const [lightingPreset, setLightingPreset] = useState<LightingPresetId>(DEFAULT_PRESET);
  useEffect(() => {
    if (!currentScene?.id) return;
    const serverPreset = coerceLightingPreset(
      (currentScene as any)?.lighting_preset as string | null | undefined,
    );
    setLightingPreset(serverPreset ?? readScenePreset(currentScene.id));
  }, [currentScene?.id, (currentScene as any)?.lighting_preset]);
  const applyLightingPreset = (preset: LightingPresetId) => {
    setLightingPreset(preset);
    const sceneId = currentScene?.id;
    if (!sceneId) return;
    writeScenePreset(sceneId, preset);
    setProject((prev: any) => ({
      ...prev,
      scenes: (prev?.scenes ?? []).map((s: any) =>
        s.id === sceneId ? { ...s, lighting_preset: preset } : s,
      ),
    }));
    setCurrentScene((cur: any) => (cur?.id === sceneId ? { ...cur, lighting_preset: preset } : cur));
    commandWrite({
      url: `/api/scenes/${sceneId}`,
      method: 'PATCH',
      body: { lighting_preset: preset },
      revisionRef,
      editingSessionId: editingSessionIdRef.current,
      projectId,
    }).catch((error) => {
      console.error('Failed to persist lighting preset:', error);
    });
  };
  const [focusRequest, setFocusRequest] = useState(0);
  const [blockVersion, setBlockVersion] = useState(0);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [showShareDialog, setShowShareDialog] = useState(false);
  const [showBackdropSelector, setShowBackdropSelector] = useState(false);
  const [showTutorials, setShowTutorials] = useState(false);
  /** Tutorial to open on arrival, from `/learn` → `/projects/new?tutorial=`. */
  const [requestedTutorial, setRequestedTutorial] = useState<string | undefined>(undefined);
  useEffect(() => {
    try {
      const id = new URLSearchParams(window.location.search).get('tutorial');
      if (!id) return;
      setRequestedTutorial(id);
      setShowTutorials(true);
      window.history.replaceState(null, '', window.location.pathname);
    } catch { /* no URL access: nothing to open */ }
  }, []);
  // Properties panel occupies a full sidebar (w-80) — a lot of horizontal
  // real estate on smaller laptops. Persist the collapsed state in
  // localStorage so a user who prefers the compact stage doesn't have to
  // hide it on every visit.
  const [propertiesCollapsed, setPropertiesCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try { return window.localStorage.getItem('lingplay.propertiesCollapsed') === '1'; }
    catch { return false; }
  });
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try { window.localStorage.setItem('lingplay.propertiesCollapsed', propertiesCollapsed ? '1' : '0'); }
    catch { /* private mode, ignore */ }
  }, [propertiesCollapsed]);

  /**
   * Open the tutorials once, for someone who has never seen them.
   *
   * A first-time child landed in an empty editor with no idea where to start;
   * the tutorials existed but nothing pointed at them, and the Learn button is
   * easy to miss among Save/Share/Play. Scratch opens its tutorial panel on
   * first entry for the same reason.
   *
   * Strictly once ever, not once per project — it is a nudge, not a nag. The
   * flag is written as soon as the panel opens, so closing it, reloading, or
   * creating a second project will not bring it back. The Learn button is
   * still there whenever they want it.
   *
   * Set from an effect rather than in the initial state on purpose:
   * localStorage does not exist on the server, and seeding state from it would
   * make the server and client disagree about whether the panel is open.
   */
  useEffect(() => {
    try {
      if (pocket !== false || window.localStorage.getItem(FIRST_RUN_KEY)) return;
      window.localStorage.setItem(FIRST_RUN_KEY, String(Date.now()));
      setShowTutorials(true);
    } catch {
      /* private browsing: skip the nudge rather than show it every time */
    }
  }, [pocket]);
  const orbitRef = useRef<any>(null);

  // Commit helper: push current project to history, set next project, reset future
  const commitProject = (nextProject: any) => {
    setHistory((h) => ({ past: [...h.past, project], future: [] }));
    setProject(nextProject);
    // Keep currentScene in sync
    if (nextProject?.scenes?.length > 0) {
      const nextScene =
        (currentScene && nextProject.scenes.find((s: any) => s.id === (currentScene as any).id)) ||
        nextProject.scenes[0];
      setCurrentScene(nextScene || null);
    }
  };

  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;
  /** One undo/redo in flight at a time; they write to the server now. */
  const historyBusyRef = useRef(false);

  /**
   * Make the server match `to`, given it currently matches `from`.
   *
   * Undo used to swap local React state and nothing else. Deletes and
   * property edits had already gone to the server, so undoing a delete made
   * the object reappear on screen and a reload brought the deletion back.
   * This diffs the two snapshots per object and replays the difference
   * through the same write paths the editor already uses. Scenes are diffed
   * too, so undoing a scene delete brings its objects back with it.
   */
  const reconcileObjects = async (from: any, to: any) => {
    const before = objectsInSnapshot(from);
    const after = objectsInSnapshot(to);
    const write = { revisionRef, editingSessionId: editingSessionIdRef.current, projectId };
    let failed = false;

    // Scenes first: an object being re-created may belong to a scene that is
    // itself being re-created, and a scene delete removes its objects with it.
    const scenesBefore = new Map<string, any>((from?.scenes ?? []).map((s: any) => [s.id, s]));
    const scenesAfter = new Map<string, any>((to?.scenes ?? []).map((s: any) => [s.id, s]));
    for (const [sceneId, scene] of scenesAfter) {
      const oldScene = scenesBefore.get(sceneId);
      if (oldScene) {
        if (oldScene.background_image_url !== scene.background_image_url) {
          const changed = await commandServiceCall({ ...write, command: {
            type: 'scene.update', sceneId, backgroundImageUrl: scene.background_image_url ?? null,
          } });
          if (!changed.ok) failed = true;
        }
        continue;
      }
      const created = await commandServiceCall({
        ...write,
        command: {
          type: 'scene.create',
          sceneId,
          name: String(scene.name ?? 'Scene'),
          ...(typeof scene.background_color === 'string' ? { backgroundColor: scene.background_color } : {}),
          ...(scene.background_image_url ? { backgroundImageUrl: scene.background_image_url } : {}),
        },
      });
      if (!created.ok) failed = true;
    }
    const deletedScenes = new Set<string>();
    for (const sceneId of scenesBefore.keys()) if (!scenesAfter.has(sceneId)) deletedScenes.add(sceneId);

    for (const [id, { object, sceneId }] of after) {
      const prev = before.get(id);
      if (!prev) {
        // Re-create an object the child deleted, with its blocks.
        const props = parseObjectProperties(object.properties);
        const properties: Record<string, any> = {
          ...props,
          position: { x: Number(object.position_x ?? 0), y: Number(object.position_y ?? 0), z: Number(object.position_z ?? 0) },
          scale: { x: Number(object.scale_x ?? 1), y: Number(object.scale_y ?? 1), z: 1 },
        };
        if (typeof object.color === 'string' && object.color) properties.color = object.color;
        const created = await commandServiceCall({
          ...write,
          command: { type: 'object.create', objectId: id, sceneId, name: object.name, objectType: object.type, properties },
        });
        if (!created.ok) { failed = true; continue; }
        const blocks = normalizeDbBlocks(object.logic_blocks ?? []);
        if (blocks.length > 0) {
          const saved = await commandWrite({ ...write, url: `/api/game-objects/${id}/logic-blocks`, method: 'PUT', body: { blocks } });
          if (!saved.ok) failed = true;
        }
        continue;
      }
      const updates: Record<string, any> = {};
      if (object.name !== prev.object.name) updates.name = object.name;
      if (
        !sameNumber(object.position_x, prev.object.position_x, 0) ||
        !sameNumber(object.position_y, prev.object.position_y, 0) ||
        !sameNumber(object.position_z, prev.object.position_z, 0)
      ) {
        updates.position_x = Number(object.position_x ?? 0);
        updates.position_y = Number(object.position_y ?? 0);
        updates.position_z = Number(object.position_z ?? 0);
      }
      if (!sameNumber(object.scale_x, prev.object.scale_x, 1) || !sameNumber(object.scale_y, prev.object.scale_y, 1)) {
        updates.scale_x = Number(object.scale_x ?? 1);
        updates.scale_y = Number(object.scale_y ?? 1);
      }
      if (typeof object.color === 'string' && object.color !== prev.object.color) updates.color = object.color;
      const nextProps = parseObjectProperties(object.properties);
      const oldProps = parseObjectProperties(prev.object.properties);
      if (JSON.stringify(nextProps) !== JSON.stringify(oldProps)) {
        // object.update merges properties. Undoing the first resize or turn
        // must also restore the implicit values of unedited template objects.
        updates.properties = {
          ...(oldProps.rotation && !nextProps.rotation ? { rotation: { x: 0, y: 0, z: 0 } } : {}),
          ...(oldProps.size && !nextProps.size ? {
            size: object.type === 'platform' ? { width: 1000, height: 50 } : Number(object.scale_x ?? 1) * 100,
          } : {}),
          ...nextProps,
        };
      }
      if (Object.keys(updates).length > 0) {
        const response = await commandWrite({ ...write, url: `/api/game-objects/${id}`, method: 'PATCH', body: updates });
        if (!response.ok) failed = true;
      }
    }

    for (const [id, { sceneId }] of before) {
      if (after.has(id) || deletedScenes.has(sceneId)) continue;
      const response = await commandWrite({ ...write, url: `/api/game-objects/${id}`, method: 'DELETE' });
      if (!response.ok) failed = true;
    }
    for (const sceneId of deletedScenes) {
      const response = await commandServiceCall({ ...write, command: { type: 'scene.delete', sceneId } });
      if (!response.ok) failed = true;
    }

    if (failed) throw new Error('Could not persist the complete snapshot');
  };

  const applySnapshot = (snapshot: any) => {
    setProject(snapshot);
    if (snapshot?.scenes?.length > 0) {
      const nextScene =
        (currentScene && snapshot.scenes.find((s: any) => s.id === (currentScene as any).id)) ||
        snapshot.scenes[0];
      setCurrentScene(nextScene || null);
    }
    // Keep the selection if the object still exists; dropping it unmounted
    // the block editor mid-edit.
    setSelectedObject((prev: any) => {
      if (!prev?.id) return null;
      const still = objectsInSnapshot(snapshot).get(prev.id);
      return still ? (still.object as GameObject) : null;
    });
  };

  const undo = () => {
    if (!canUndo || historyBusyRef.current) return;
    const previous = history.past[history.past.length - 1];
    const current = project;
    setHistory((h) => ({ past: h.past.slice(0, -1), future: [current, ...h.future] }));
    applySnapshot(previous);
    historyBusyRef.current = true;
    return reconcileObjects(current, previous)
      .then(() => true)
      .catch(() => { toast(t('editor.game.undoFailed')); return false; })
      .finally(() => { historyBusyRef.current = false; });
  };

  const redo = () => {
    if (!canRedo || historyBusyRef.current) return;
    const next = history.future[0];
    const current = project;
    setHistory((h) => ({ past: [...h.past, current], future: h.future.slice(1) }));
    applySnapshot(next);
    historyBusyRef.current = true;
    return reconcileObjects(current, next)
      .then(() => true)
      .catch(() => { toast(t('editor.game.undoFailed')); return false; })
      .finally(() => { historyBusyRef.current = false; });
  };

  const logObjectAction = (objectId: string, action: string) => {
    setObjectHistory((h) => [
      ...h.slice(-199),
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, objectId, action, at: Date.now() },
    ]);
  };

  useEffect(() => listenForFocusShortcut(
    window,
    editorMode,
    () => setFocusRequest((request) => request + 1),
  ), [editorMode]);

  // Use the same copy path for the scene list, properties and keyboard.
  const duplicateObject = useCallback(async (src: GameObject & { rotation?: number; mass?: number }) => {
    const sceneId = currentScene?.id || project.scenes?.[0]?.id;
    if (!sceneId || !src?.id) return;
    const newId = newObjectId();
    const srcProps = parseObjectProperties(src.properties);
    try {
      const response = await commandServiceCall({
        projectId,
        editingSessionId: editingSessionIdRef.current,
        revisionRef,
        command: {
          type: 'object.create',
          objectId: newId,
          sceneId,
          name: `${src.name ?? ''} ${t('editor.properties.copySuffix')}`.trim(),
          objectType: src.type,
          properties: {
            ...srcProps,
            position: duplicatePosition(src, legacy),
            rotation: { x: 0, z: 0, ...srcProps.rotation, y: Number(src.rotation ?? src.rotation_y ?? srcProps.rotation?.y ?? 0) },
            scale: { z: 1, ...srcProps.scale, x: Number(src.scale_x ?? 1), y: Number(src.scale_y ?? 1) },
            ...(src.color ? { color: src.color } : {}),
            ...(src.mass != null ? { mass: Number(src.mass) } : {}),
          },
        },
      });
      if (!response.ok) throw new Error('Could not copy object');
      const blocks = normalizeDbBlocks(src.logic_blocks ?? []);
      if (blocks.length) {
        const saved = await commandWrite({
          url: `/api/game-objects/${newId}/logic-blocks`,
          method: 'PUT',
          body: { blocks: blocks.map(block => ({ ...block, id: undefined })) },
          revisionRef,
          editingSessionId: editingSessionIdRef.current,
          projectId,
        });
        if (!saved.ok) setSaveState('error');
      }
      const refreshed = await fetch(`/api/projects/${projectId}`);
      if (!refreshed.ok) throw new Error('Could not load copied object');
      const { project: updated } = await refreshed.json();
      commitProject(updated);
      const scene = updated.scenes.find((item: Scene) => item.id === sceneId);
      if (scene) {
        setCurrentScene(scene);
        setSelectedObject(scene.game_objects.find((item: GameObject) => item.id === newId) ?? null);
      }
    } catch (error) {
      console.error('Failed to duplicate object:', error);
      setSaveState('error');
    }
  }, [currentScene, project, projectId, t, legacy]);

  const duplicateSelected = useCallback(() => {
    if (selectedObject) void duplicateObject(selectedObject);
  }, [selectedObject, duplicateObject]);

  // Keyboard shortcuts for undo/redo + duplicate
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const isMod = e.metaKey || e.ctrlKey;
      if (!isMod) return;
      // Skip when the user is typing in an input/textarea — ⌘D there
      // is the browser "bookmark this page" default and should stay.
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || target?.isContentEditable) return;
      // Blockly owns its own undo stack. ⌘Z with the block workspace focused
      // used to fire *both* undos: Blockly's, and this one — which also
      // deselected the object and unmounted the workspace under the child.
      if (target?.closest?.('.injectionDiv, .blocklyWidgetDiv, .blocklyDropDownDiv')) return;
      if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((e.key.toLowerCase() === 'z' && e.shiftKey) || e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      } else if (e.key.toLowerCase() === 'd') {
        e.preventDefault();
        duplicateSelected();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [history, project, currentScene, duplicateSelected]);

  // Initialize current scene from initial data
  useEffect(() => {
    const firstScene = initialData?.scenes?.[0];
    if (!currentScene && firstScene) {
      setCurrentScene(firstScene);
    }
  }, [initialData, currentScene]);

  // Keep current scene in sync when project changes
  useEffect(() => {
    const scenes = project?.scenes ?? [];
    if (scenes.length > 0) {
      if (!currentScene) {
        setCurrentScene(scenes[0]);
      } else {
        const updated = scenes.find((s) => s.id === currentScene.id);
        if (updated) setCurrentScene(updated);
      }
    }
  }, [project]);

  // --- Scenes -------------------------------------------------------------
  // Until now every code path resolved to scenes[0] and there was no scenes
  // API, so projects were permanently single-scene.
  const addScene = async () => {
    try {
      const response = await commandWrite({
        url: '/api/scenes',
        method: 'POST',
        body: { projectId, name: `Scene ${(project?.scenes?.length ?? 0) + 1}` },
        revisionRef,
        editingSessionId: editingSessionIdRef.current,
        projectId,
      });
      const data = await response.json();
      if (!response.ok || !data?.scene) return;
      const scene = { ...data.scene, game_objects: [] };
      setProject((prev: any) => ({ ...prev, scenes: [...(prev.scenes ?? []), scene] }));
      setCurrentScene(scene);
      setSelectedObject(null);
    } catch (error) {
      console.error('Failed to add scene:', error);
    }
  };

  /** Set (or clear) the current scene's backdrop image. */
  const setBackdrop = async (url: string | null) => {
    const sceneId = (currentScene as any)?.id;
    if (!sceneId) return;

    setProject((prev: any) => ({
      ...prev,
      scenes: (prev.scenes ?? []).map((s: any) =>
        s.id === sceneId ? { ...s, background_image_url: url } : s
      ),
    }));
    setCurrentScene((cur: any) => (cur?.id === sceneId ? { ...cur, background_image_url: url } : cur));

    try {
      await commandWrite({
        url: `/api/scenes/${sceneId}`,
        method: 'PATCH',
        body: { background_image_url: url },
        revisionRef,
        editingSessionId: editingSessionIdRef.current,
        projectId,
      });
    } catch (error) {
      console.error('Failed to set backdrop:', error);
    }
  };

  const renameScene = async (sceneId: string, name: string) => {
    setProject((prev: any) => ({
      ...prev,
      scenes: (prev.scenes ?? []).map((s: any) => (s.id === sceneId ? { ...s, name } : s)),
    }));
    try {
      await commandWrite({
        url: `/api/scenes/${sceneId}`,
        method: 'PATCH',
        body: { name },
        revisionRef,
        editingSessionId: editingSessionIdRef.current,
        projectId,
      });
    } catch (error) {
      console.error('Failed to rename scene:', error);
    }
  };

  const deleteScene = async (sceneId: string) => {
    if ((project?.scenes?.length ?? 0) <= 1) return;
    if (!confirm(t('editor.game.confirmDeleteScene'))) return;
    try {
      const response = await commandWrite({
        url: `/api/scenes/${sceneId}`,
        method: 'DELETE',
        revisionRef,
        editingSessionId: editingSessionIdRef.current,
        projectId,
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        toast(data?.reason || t('editor.game.sceneDeleteFailed'));
        return;
      }
      setProject((prev: any) => {
        const scenes = (prev.scenes ?? []).filter((s: any) => s.id !== sceneId);
        return { ...prev, scenes };
      });
      setCurrentScene((cur: any) =>
        cur?.id === sceneId ? project.scenes?.find((s: any) => s.id !== sceneId) ?? null : cur
      );
      setSelectedObject(null);
    } catch (error) {
      console.error('Failed to delete scene:', error);
    }
  };

  /** Move a sprite up/down in the scene list and persist the new order. */
  const reorderObject = async (target: any, direction: -1 | 1) => {
    const sceneId = (currentScene as any)?.id;
    const objects = [...((currentScene as any)?.game_objects ?? [])];
    const from = objects.findIndex((o: any) => o.id === target.id);
    const to = from + direction;
    if (from < 0 || to < 0 || to >= objects.length) return;

    const [moved] = objects.splice(from, 1);
    objects.splice(to, 0, moved);

    // Optimistic: reorder locally, then persist.
    setProject((prev: any) => ({
      ...prev,
      scenes: (prev.scenes ?? []).map((s: any) =>
        s.id === sceneId ? { ...s, game_objects: objects } : s
      ),
    }));
    setCurrentScene((cur: any) => (cur?.id === sceneId ? { ...cur, game_objects: objects } : cur));

    try {
      await commandWrite({
        url: '/api/game-objects/reorder',
        method: 'POST',
        body: { sceneId, orderedIds: objects.map((o: any) => o.id) },
        revisionRef,
        editingSessionId: editingSessionIdRef.current,
        projectId,
      });
    } catch (error) {
      console.error('Failed to persist sprite order:', error);
    }
  };

  /**
   * "Platform 2" rather than "Platform 1786905746918".
   *
   * Objects added from the toolbar were named with a raw millisecond
   * timestamp, which is what a child then sees in the scene list, the
   * properties panel, and the block editor header — "Blocks for Platform
   * 1786905746918". Counts what is already in the scene and takes the next
   * number, the way Scratch names Sprite1, Sprite2.
   */
  const nextObjectName = (type: string): string => {
    const label = type.charAt(0).toUpperCase() + type.slice(1);
    const scene =
      project?.scenes?.find((s: any) => s.id === (currentScene as any)?.id) ?? project?.scenes?.[0];
    const taken = new Set<string>((scene?.game_objects ?? []).map((o: any) => o.name));
    for (let n = 1; n < 500; n++) {
      const candidate = n === 1 ? label : `${label} ${n}`;
      if (!taken.has(candidate)) return candidate;
    }
    return label;
  };

  /**
   * Ids already in a scene, so an add can tell what it created.
   * Diffing ids beats a name heuristic — two "Hero"s are indistinguishable.
   */
  const objectIdsIn = (sceneId?: string): Set<string> => {
    const scene =
      project?.scenes?.find((s: any) => s.id === sceneId) ?? project?.scenes?.[0];
    return new Set<string>((scene?.game_objects ?? []).map((o: any) => o.id));
  };

  /**
   * Select whatever the add just created, the way Scratch selects a newly
   * added sprite.
   *
   * Nothing used to. Adding a character left the selection empty, so switching
   * to the Logic tab said "No object selected" — and that tab shows neither the
   * 3D scene nor an object list, so there was nothing there to click to fix it.
   * A child had to know to go back to Scene, click the character, and return.
   */
  const selectNewObject = (before: Set<string>, updated: any, sceneId?: string) => {
    const scene =
      updated?.scenes?.find((s: any) => s.id === sceneId) ?? updated?.scenes?.[0];
    if (scene) setCurrentScene(scene);
    const created = (scene?.game_objects ?? []).find((o: any) => !before.has(o.id));
    if (created) setSelectedObject(created);
    return created;
  };

  const handleSave = async () => {
    // Only the project's own columns are savable here; scenes, objects and
    // blocks have their own autosave paths. Sending the whole project object
    // meant any failure (401/403/422) was swallowed into a console.log.
    setSaveState('saving');
    try {
      const response = await commandWrite({
        url: `/api/projects/${projectId}`,
        method: 'PATCH',
        body: {
          title: project.title,
          description: project.description ?? null,
          genre: project.genre ?? null,
        },
        revisionRef,
        editingSessionId: editingSessionIdRef.current,
        projectId,
      });

      if (!response.ok) {
        const detail = await response.json().catch(() => ({}));
        console.error('Save failed:', response.status, detail);
        setSaveState('error');
        toast(detail?.reason || t('editor.game.saveFailedHint'));
        return;
      }
      setSaveState('saved');
    } catch (error) {
      console.error('Save failed:', error);
      setSaveState('error');
      toast(t('editor.game.saveFailedHint'));
    }
  };

  const handlePlayTest = (e?: React.MouseEvent) => {
    // Prevent default and stop propagation to avoid any conflicts
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    
    // Open game in preview mode
    try {
      console.log('[GameEditor] Play button clicked, projectId:', projectId);
      
      if (!projectId) {
        console.error('[GameEditor] Cannot play: projectId is missing');
        toast(t('editor.game.playOpenFailed'));
        return;
      }
      
      const playUrl = `/play/${projectId}`;
      console.log('[GameEditor] Opening play mode:', playUrl);
      
      // Try window.open first (opens in new tab)
      const newWindow = window.open(playUrl, '_blank');
      if (!newWindow || newWindow.closed || typeof newWindow.closed === 'undefined') {
        // If popup is blocked, fall back to same window navigation
        console.warn('[GameEditor] Popup blocked, opening in same window');
        window.location.href = playUrl;
      } else {
        console.log('[GameEditor] Successfully opened play window');
      }
    } catch (error) {
      console.error('[GameEditor] Error opening play mode:', error);
      // Fallback: navigate in same window
      try {
        const playUrl = `/play/${projectId}`;
        console.log('[GameEditor] Using fallback navigation to:', playUrl);
        window.location.href = playUrl;
      } catch (fallbackError) {
        console.error('[GameEditor] Fallback navigation also failed:', fallbackError);
        toast(t('editor.game.playOpenFailed'));
      }
    }
  };

  // Both layouts share one live project, history and revision across rotation.
  if (pocket === null) return null;
  if (pocket) return (
    <>
      <Toaster />
      <PocketStudio project={project} scene={currentScene} world={worldBuilder}
        selection={selectedObject} select={setSelectedObject}
        changeScene={(scene) => { setCurrentScene(scene); setSelectedObject(null); }}
        write={async (command, next, selected) => {
          if (historyBusyRef.current) throw new Error('Undo in progress');
          const result = await commandServiceCall({
            projectId, command, revisionRef, editingSessionId: editingSessionIdRef.current,
          });
          if (!result.ok) throw new Error('Could not save changes');
          commitProject({ ...project, revision: revisionRef.current,
            scenes: project.scenes?.map(s => s.id === next.id ? next : s) });
          setSelectedObject(selected);
        }}
        undo={canUndo ? undo : undefined} redo={canRedo ? redo : undefined} />
    </>
  );

  return (
    <div className="studio-body game-studio flex h-dvh flex-col overflow-hidden bg-violet-50" data-mode={editorMode} data-guided={showTutorials}>
      <Toaster />
      {/* Top Bar — sticky, mirrors the app nav style */}
      <div className="studio-tools relative z-30 flex flex-wrap items-center justify-between gap-2 border-b border-violet-100 bg-white px-3 py-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/projects"
            title={t('newProject.back')} aria-label={t('newProject.back')}
            className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900 px-2 py-1.5 rounded-md hover:bg-slate-100 transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <LogoMark size="sm" />
          <div className="min-w-0">
            <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider leading-none">
              {t('editor.editing')}
            </div>
            <h1 className="max-w-[13vw] truncate text-base font-black" title={project?.title}>
              {project?.title || 'My Game'}
            </h1>
          </div>
          {worldBuilder && <WorldDraftStatus templateTitle={worldBuilder.templateTitle} templateVersion={worldBuilder.templateVersion} revision={revisionRef.current} />}
          {/* Scene / Logic mode toggle */}
          <div
            className="flex items-center gap-1 rounded-xl bg-violet-50 p-1"
            data-tour-target="sceneLogicTabs"
          >
            <ModeButton active={editorMode === 'scene'} onClick={() => setEditorMode('scene')}>
              <Boxes size={16} />{t('editor.scene')}
            </ModeButton>
            <ModeButton active={editorMode === 'logic'} onClick={() => {
              if (!selectedObject) {
                const objects = currentScene?.game_objects ?? [];
                setSelectedObject(objects.find((item) => item.type === 'character') ?? objects[0] ?? null);
              }
              setEditorMode('logic');
            }}>
              <Blocks size={16} />{t('editor.logic')}
            </ModeButton>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Undo / Redo */}
          <div className="flex items-center gap-0.5">
            <IconButton onClick={undo} disabled={!canUndo} title={t('editor.game.undoTitle')}>
              <Undo2 className="w-4 h-4" />
            </IconButton>
            <IconButton onClick={redo} disabled={!canRedo} title={t('editor.game.redoTitle')}>
              <Redo2 className="w-4 h-4" />
            </IconButton>
          </div>

          {/* Language: the editor builds its own top bar, so the switcher in
              AppNav was unreachable from here and from the player. */}
          <LocaleSwitcher current={locale} compact />

          {/* Save + Play */}
          <button
            onClick={handleSave}
            data-tour-target="saveButton"
            disabled={saveState === 'saving'}
            className={`ml-2 inline-flex items-center gap-1.5 bg-white border text-sm font-semibold rounded-full px-4 py-1.5 transition disabled:opacity-60 ${
              saveState === 'error'
                ? 'border-red-300 text-red-700'
                : 'border-slate-200 hover:border-slate-300 text-slate-800'
            }`}
            title={saveState === 'error' ? t('editor.game.saveFailedHint') : t('editor.game.saveDetailsTitle')}
          >
            <Save className="w-3.5 h-3.5" />
            {saveState === 'saving'
              ? t('editor.saving')
              : saveState === 'saved'
                ? t('editor.saved')
                : saveState === 'error'
                  ? t('editor.saveFailed')
                  : t('editor.save')}
          </button>
          <button
            type="button"
            onClick={() => setShowTutorials((v) => !v)}
            aria-pressed={showTutorials} data-tour-target="tutorialsButton"
            className={`inline-flex items-center gap-1.5 border text-sm font-semibold rounded-full px-4 py-1.5 transition ${
              showTutorials
                ? 'border-amber-300 bg-amber-50 text-amber-800'
                : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
            }`}
            title="Step-by-step tutorials"
          >
            <GraduationCap className="w-3.5 h-3.5" />
            {t('editor.learn')}
          </button>
          <button
            type="button"
            onClick={() => setShowShareDialog(true)}
            data-tour-target="shareButton"
            className={`inline-flex items-center gap-1.5 border text-sm font-semibold rounded-full px-4 py-1.5 transition ${
              project?.visibility === 'public'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:border-emerald-300'
                : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
            }`}
            title="Share this game so others can play and remix it"
          >
            <Share2 className="w-3.5 h-3.5" />
            {project?.visibility === 'public' ? t('editor.shared') : t('editor.share')}
          </button>
          <button
            type="button"
            onClick={handlePlayTest}
            data-tour-target="playButton"
            className="inline-flex items-center gap-1.5 bg-violet-600 hover:bg-violet-700 text-white text-sm font-black rounded-xl px-5 py-2.5 shadow-sm transition"
            title="Play game in new window"
          >
            <Play className="w-4 h-4" fill="currentColor" />
            {t('editor.play')}
          </button>
        </div>
      </div>

      {/* Main Editor Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar - Toolbar */}
        <div className="w-60 shrink-0 overflow-y-auto border-e border-violet-100 bg-white" data-tour-target="toolbar">
          <Toolbar
            onAddObject={async (type) => {
              // Add object to scene
              if (type === 'character') {
                setShowCharacterSelector(true);
                return;
              }
              if (type === 'collectible') {
                setShowCollectibleSelector(true);
                return;
              }
              if (type === 'obstacle') {
                setShowObstacleSelector(true);
                return;
              }
              if (type === 'sound') {
                setShowSoundSelector(true);
                return;
              }

              try {
                const sceneId = currentScene?.id || project?.scenes?.[0]?.id;
                if (!sceneId) {
                  toast(t('editor.game.noSceneYet'));
                  return;
                }

                const defaults = getObjectDefaults(type);
                const addedTo = objectIdsIn(sceneId);

                const response = await commandServiceCall({
                  projectId,
                  editingSessionId: editingSessionIdRef.current,
                  revisionRef,
                  command: {
                    type: 'object.create',
                    objectId: newObjectId(),
                    sceneId,
                    name: nextObjectName(type),
                    objectType: type,
                    properties: {
                      position: insertAt,
                      ...defaults,
                    },
                  },
                });

                if (!response.ok) {
                  console.error('Failed to add object:', await response.text());
                  return;
                }

                // Refresh project data and current scene
                const projectResponse = await fetch(`/api/projects/${projectId}`);
                if (projectResponse.ok) {
                  const { project: fetchedProject } = await projectResponse.json();
                  // Merge with local transient state to avoid snapping
                  const localMap: Record<string, any> = {};
                  project?.scenes?.forEach((s: any) =>
                    s?.game_objects?.forEach((o: any) => {
                      localMap[o.id] = {
                        position_x: o.position_x,
                        position_y: o.position_y,
                        position_z: o.position_z,
                        properties: o.properties,
                      };
                    })
                  );
                  const merged = {
                    ...fetchedProject,
                    scenes: fetchedProject.scenes?.map((s: any) => ({
                      ...s,
                      game_objects: s.game_objects?.map((o: any) =>
                        localMap[o.id]
                          ? {
                              ...o,
                              position_x: localMap[o.id].position_x ?? o.position_x,
                              position_y: localMap[o.id].position_y ?? o.position_y,
                              position_z: localMap[o.id].position_z ?? o.position_z,
                              properties: localMap[o.id].properties ?? o.properties,
                            }
                          : o
                      ),
                    })),
                  };
                  commitProject(merged);
                  selectNewObject(addedTo, merged, sceneId);
                  // Log: add object (find newly added by name heuristic)
                  const scene = merged.scenes?.find((s: any) => s.id === (currentScene as any)?.id) || merged.scenes?.[0];
                  const added = scene?.game_objects?.slice().reverse().find((o: any) => o.name?.startsWith(type.charAt(0).toUpperCase() + type.slice(1)));
                  if (added?.id) {
                    logObjectAction(added.id, 'add');
                  }
                }
              } catch (err) {
                console.error('Error adding object:', err);
              }
            }}
            onOpenAI={() => setShowAIAssistant(true)}
          />
          <SceneTabs
            scenes={project?.scenes ?? []}
            currentSceneId={(currentScene as any)?.id ?? null}
            onSelect={(scene) => {
              setCurrentScene(scene);
              setSelectedObject(null);
            }}
            onAdd={addScene}
            onRename={renameScene}
            onDelete={deleteScene}
            onChooseBackdrop={() => setShowBackdropSelector(true)}
            currentBackdropUrl={(currentScene as any)?.background_image_url ?? null}
          />
          <ObjectsPanel
            key={currentScene?.id}
            scene={currentScene}
            selectedObject={selectedObject}
            onSelect={setSelectedObject}
            onDuplicate={duplicateObject}
            onReorder={reorderObject}
            missionPanel={worldBuilder ? <WorldMissionPanel projectId={projectId} initialMissions={missionProgress} /> : undefined}
          />
        </div>

        {/* Center - Canvas/Editor */}
        <div className="relative min-w-0 flex-1">
          {editorMode === 'scene' ? (
            <ErrorBoundary
              fallback={<EditorErrorPanel title={t('editor.game.sceneError.title')} body={t('editor.game.sceneError.body')} />}
            >
              <div className="relative h-full w-full bg-cover bg-center" style={{
                backgroundImage: backdrop ? 'url(' + backdrop + ')' : 'linear-gradient(#ade1ff, #e2f4ff 62%, #e4e8fc)',
              }}>
                {/* Transform mode — only visible while an object is selected in Scene mode */}
                {selectedObject && editorMode === 'scene' && (
                  <div className="absolute bottom-4 inset-x-2 z-10 mx-auto flex w-fit max-w-[95%] flex-wrap items-center justify-center gap-1 rounded-2xl border border-violet-100 bg-white p-1.5 shadow-lg">
                    <TransformButton
                      active={transformMode === 'translate'}
                      onClick={() => setTransformMode('translate')}
                      title="Move (W)"
                    >
                      <Move3D className="w-3.5 h-3.5" />
                      {t('editor.move')}
                    </TransformButton>
                    <TransformButton
                      active={transformMode === 'scale'}
                      onClick={() => setTransformMode('scale')}
                      title="Scale (E)"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      {t('editor.scale')}
                    </TransformButton>
                    <TransformButton
                      active={transformMode === 'rotate'}
                      onClick={() => setTransformMode('rotate')}
                      title="Rotate (R)"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      {t('editor.rotate')}
                    </TransformButton>
                    {/* Snap-on-drag toggle. Divider + magnet-ish glyph lives right
                        after the transform-mode pills so a user who's already
                        reaching for a mode button can see whether snap is on. */}
                    <span className="mx-1 h-4 w-px bg-slate-300" aria-hidden />
                    <TransformButton
                      active={snapEnabled}
                      onClick={() => setSnapEnabled((v) => !v)}
                      title={snapEnabled ? t('editor.transform.snapOn') : t('editor.transform.snapOff')}
                    >
                      <span aria-hidden className="text-xs">⊞</span>
                      {t('editor.transform.snap')}
                    </TransformButton>
                  </div>
                )}
                {/* Floating lighting-preset picker — top-left of the canvas
                    so it doesn't compete with the transform toolbar (top)
                    or property panel (right). One click changes the scene
                    vibe; the choice persists per scene in localStorage. */}
                <select
                  value={lightingPreset}
                  onChange={(e) => applyLightingPreset(e.target.value as LightingPresetId)}
                  className="absolute left-3 top-3 z-10 rounded-full border border-slate-200 bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur transition hover:border-slate-300"
                  aria-label={t('editor.lighting.pickerLabel')}
                  title={t('editor.lighting.pickerLabel')}
                >
                  {LIGHTING_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {t(`editor.lighting.preset.${p.id}` as any)}
                    </option>
                  ))}
                </select>
                {/* Camera preset buttons — sit to the right of the lighting
                    picker so both scene-level widgets cluster in the same
                    corner. Kid orbits into a bad angle → one click snaps
                    back. Active preset gets a filled pill so the current
                    vantage is obvious. */}
                <div className="absolute left-3 top-12 z-10 inline-flex items-center gap-0.5 rounded-full border border-slate-200 bg-white/90 p-0.5 text-[11px] font-semibold text-slate-700 shadow-sm backdrop-blur">
                  {(['iso', 'front', 'top', 'side'] as const).map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => applyCameraPreset(id)}
                      title={t(`editor.camera.preset.${id}` as any)}
                      className={`rounded-full px-2.5 py-1 transition ${cameraPresetId === id ? 'bg-slate-900 text-white' : 'hover:bg-slate-100'}`}
                    >
                      {t(`editor.camera.preset.${id}` as any)}
                    </button>
                  ))}
                </div>
                <Canvas camera={{ position: legacy ? [5, 4, 7] : [7, 7, 14], fov: 48 }} dpr={[1, 1.5]}>
                <SceneLights preset={lightingPreset} />
                <OrbitControls ref={orbitRef} target={legacy ? [0, 0.6, 0] : [4, 0, 0]} makeDefault />
                <Grid
                  args={[20, 20]}
                  cellSize={1}
                  position={[0, legacy ? 0.008 : -2.05, 0]}
                  fadeDistance={32}
                  cellColor={legacy ? "#88cc8e" : "#859cdb"}
                  sectionColor={legacy ? "#8bd896" : "#697fbd"}
                />
                <SceneView
                  legacy={legacy}
                  skySteps={worldBuilder?.templateId === 'platformer' && worldBuilder.templateVersion >= 2}
                  scene={currentScene}
                  selectedObject={selectedObject}
                  focusRequest={focusRequest}
                  onSelectObject={setSelectedObject}
                  orbitRef={orbitRef}
                  transformMode={transformMode}
                  snapEnabled={snapEnabled}
                  cameraPresetRequest={cameraPresetRequest}
                  cameraPresetId={cameraPresetId}
                  onAnimationsDetected={(objectId, animations) => {
                    // Store animations for the selected object
                    if (selectedObject && selectedObject.id === objectId) {
                      console.log(`Detected ${animations.length} animation(s) for "${selectedObject.name}":`, animations);
                    }
                  }}
                  onRotationChange={(id, rotationDegrees) => {
                    // Update selectedObject rotation in real-time during drag
                    if (selectedObject && selectedObject.id === id) {
                      const props = typeof selectedObject.properties === 'string'
                        ? JSON.parse(selectedObject.properties || '{}')
                        : (selectedObject.properties || {});
                      setSelectedObject({
                        ...selectedObject,
                        properties: {
                          ...props,
                          rotation: rotationDegrees,
                        },
                      });
                      // Also update currentScene so the mesh updates
                      setCurrentScene((prev: any) => {
                        if (!prev) return prev;
                        return {
                          ...prev,
                          game_objects: prev.game_objects?.map((obj: any) =>
                            obj.id === id
                              ? {
                                  ...obj,
                                  properties: {
                                    ...(typeof obj.properties === 'string'
                                      ? JSON.parse(obj.properties || '{}')
                                      : obj.properties || {}),
                                    rotation: rotationDegrees,
                                  },
                                }
                              : obj
                          ),
                        };
                      });
                    }
                  }}
                  onCommitPosition={async (
                    id: string,
                    posPixels: { x: number; y: number; z: number },
                    sizePixels?: { width: number; height: number },
                    rotationProperties?: any
                  ) => {
                    try {
                      // Record history before applying local transform
                      setHistory((h) => ({ past: [...h.past, project], future: [] }));
                      // Optimistic update so the object doesn't snap back
                      let nextSelected: any = null;
                      // If the object was deleted meanwhile, skip persisting
                      const stillExists =
                        !!currentScene?.game_objects?.some((o: any) => o.id === id) ||
                        !!project?.scenes?.some((s: any) => s.game_objects?.some((o: any) => o.id === id));
                      if (!stillExists) {
                        return;
                      }
                      setProject((prev: any) => {
                        if (!prev?.scenes) return prev;
                        const nextProject = {
                          ...prev,
                          scenes: prev.scenes.map((scene: any) => ({
                            ...scene,
                            game_objects: scene.game_objects?.map((obj: any) =>
                              obj.id === id
                                ? {
                                    ...obj,
                                    position_x: posPixels.x,
                                    position_y: posPixels.y,
                                    position_z: posPixels.z,
                                    properties: (() => {
                                      const currentProps = typeof obj.properties === 'string'
                                        ? JSON.parse(obj.properties || '{}')
                                        : (obj.properties || {});
                                      let updatedProps = { ...currentProps };
                                      
                                      if (sizePixels) {
                                        updatedProps.size = {
                                          width: sizePixels.width,
                                          height: sizePixels.height,
                                        };
                                      }
                                      
                                      if (rotationProperties) {
                                        updatedProps = { ...updatedProps, ...rotationProperties };
                                      }
                                      
                                      return updatedProps;
                                    })(),
                                  }
                                : obj
                            ),
                          })),
                        };
                        // Capture the updated object for selectedObject sync
                        const updatedScene = nextProject.scenes.find((s: any) => s.id === (currentScene as any)?.id) || nextProject.scenes[0];
                        nextSelected = updatedScene?.game_objects?.find((o: any) => o.id === id) || null;
                        return nextProject;
                      });
                      // Immediately update currentScene for canvas re-render
                      setCurrentScene((prev: any) => {
                        if (!prev) return prev;
                        return {
                          ...prev,
                          game_objects: prev.game_objects?.map((obj: any) =>
                            obj.id === id
                              ? {
                                  ...obj,
                                  position_x: posPixels.x,
                                  position_y: posPixels.y,
                                  position_z: posPixels.z,
                                }
                              : obj
                          ),
                        };
                      });
                      if (nextSelected) {
                        setSelectedObject(nextSelected);
                      }

                      const response = await commandWrite({
                        url: `/api/game-objects/${id}`,
                        method: 'PATCH',
                        body: {
                          position_x: posPixels.x,
                          position_y: posPixels.y,
                          position_z: posPixels.z,
                          ...(sizePixels || rotationProperties
                            ? {
                                properties: {
                                  ...(selectedObject?.properties &&
                                  typeof selectedObject.properties !== 'string'
                                    ? selectedObject.properties
                                    : typeof selectedObject?.properties === 'string'
                                    ? JSON.parse(selectedObject.properties || '{}')
                                    : {}),
                                  ...(sizePixels
                                    ? {
                                        size: {
                                          width: sizePixels.width,
                                          height: sizePixels.height,
                                        },
                                      }
                                    : {}),
                                  ...(rotationProperties || {}),
                                },
                              }
                            : {}),
                        },
                        revisionRef,
                        editingSessionId: editingSessionIdRef.current,
        projectId,
                      });
                      if (response.ok) {
                        const updated = await response.json();
                        // Update local state
                        setProject((prev: any) => {
                          if (!prev?.scenes) return prev;
                          return {
                            ...prev,
                            scenes: prev.scenes.map((scene: any) => ({
                              ...scene,
                              game_objects: scene.game_objects?.map((obj: any) =>
                                obj.id === id ? { ...obj, ...updated } : obj
                              ),
                            })),
                          };
                        });
                        logObjectAction(id, sizePixels ? 'scale' : 'move');
                      } else if (response.status === 404) {
                        // Object no longer exists server-side; ignore gracefully
                        console.warn('Skipping position save; object not found (likely deleted).');
                      }
                    } catch (e) {
                      console.error('Failed to save position:', e);
                    }
                  }}
                />
              </Canvas>
            </div>
            </ErrorBoundary>
          ) : (
            <ErrorBoundary
              fallback={<EditorErrorPanel title={t('editor.game.logicError.title')} body={t('editor.game.sceneError.body')} />}
            >
              <div className="relative flex h-full min-h-0">
                {!showTutorials && (
                  <button type="button" aria-pressed={stageVisible} aria-label={t('editor.stage')}
                    title={t('editor.stage')} className="absolute end-2 top-1.5 z-20 hidden rounded-lg bg-violet-100 p-1.5 text-violet-800 hover:bg-violet-200 lg:block"
                    onClick={() => setStageVisible((open) => !open)}>
                    {stageVisible ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
                  </button>
                )}
                <div className="min-w-0 flex-1">
                  {selectedObject ? (
                    <BlockEditor
                      key={selectedObject.id + ":" + blockVersion}
                      objectId={selectedObject.id}
                      objectName={selectedObject.name}
                      initialBlocks={selectedObject.logic_blocks ?? []}
                      objectNames={((currentScene as any)?.game_objects ?? [])
                        .map((o: any) => o.name)
                        .filter(Boolean)}
                      recordedSounds={(project?.assets ?? [])
                        .filter((a: any) => a.asset_type === 'sound' && a.file_url)
                        .map((a: any) => ({ name: a.name, url: a.file_url }))}
                      writeAdapter={{
                        projectId,
                        revisionRef,
                        editingSessionId: editingSessionIdRef.current,
                      }}
                      onBlocksPersisted={(objectId, blocks) => {
                        // Restarting the stage should run the just-saved program.
                        setProject((prev) => ({ ...prev, scenes: prev.scenes?.map((scene) => ({
                          ...scene,
                          game_objects: scene.game_objects?.map((obj) =>
                            obj.id === objectId ? { ...obj, logic_blocks: blocks } : obj),
                        })) }));
                        setSelectedObject((prev) => prev?.id === objectId ? { ...prev, logic_blocks: blocks } : prev);
                        void reportMissionAction({ type: 'block_present', objectId });
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-slate-50">
                      <div className="text-center max-w-xs">
                        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-white border border-slate-200 mb-3">
                          <span className="text-2xl">🧩</span>
                        </div>
                        <p className="font-semibold text-slate-900">{t('editor.game.noSelection.title')}</p>
                        <p className="mt-1 text-sm text-slate-500">
                          {t('editor.game.noSelection.hint')}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
                {/*
                  The stage, beside the blocks — the thing the Logic tab has
                  never had. Preview could not preview because there was
                  nowhere for a result to appear, which is the root of every
                  "where should I see it" question in this project. Scratch
                  has always shown the stage next to the scripts.

                  Outside the selected-object branch on purpose: the stage is
                  the whole project, not one sprite's, and Scratch never hides
                  it. It also used to be the only thing on this tab, so an
                  empty selection replaced the stage with an apology.
                */}
                {stageVisible && !showTutorials && <div
                  data-stage-panel
                  className="hidden w-[31%] min-w-[270px] max-w-[450px] shrink-0 flex-col border-s border-slate-200 bg-slate-950 lg:flex"
                >
                  <div className="flex items-center justify-between ps-3 pe-12 py-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                    <span>{t('editor.stage')}</span>
                    <button
                      type="button"
                      onClick={() => setStageNonce((n) => n + 1)}
                      className="rounded-full border border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition hover:border-slate-500"
                    >
                      {t('player.restart')}
                    </button>
                  </div>
                  <div className="min-h-0 flex-1">
                    <StagePreview
                      key={stageNonce}
                      project={project}
                      worldIdentity={worldBuilder ? {
                        templateId: worldBuilder.templateId,
                        templateVersion: worldBuilder.templateVersion,
                      } : undefined}
                    />
                  </div>
                </div>}
              </div>
            </ErrorBoundary>
          )}
        </div>

        {/* Right Sidebar - Properties */}
        {/* One dock at a time keeps the stage usable on smaller laptops. */}
        {showTutorials && <TutorialPanel profileId={project.owner_id} initialTutorialId={requestedTutorial} onClose={() => setShowTutorials(false)} />}

        {editorMode === 'scene' && !showTutorials && selectedObject && <div className={`${propertiesCollapsed ? 'w-8' : 'w-80'} bg-white border-l border-slate-200 overflow-y-auto relative transition-[width] duration-150`}>
          {/* Collapse/expand toggle. Sits pinned at the top-left of the
              panel; on collapsed layouts the panel is 32 px wide so the
              button IS the whole panel. */}
          <button
            type="button"
            onClick={() => setPropertiesCollapsed((v) => !v)}
            title={propertiesCollapsed ? t('editor.properties.expand') : t('editor.properties.collapse')}
            aria-label={propertiesCollapsed ? t('editor.properties.expand') : t('editor.properties.collapse')}
            className={`sticky top-2 z-10 ${propertiesCollapsed ? 'mx-auto' : 'ml-2'} flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:border-slate-300 hover:text-slate-900`}
          >
            <span aria-hidden className="text-xs font-semibold">{propertiesCollapsed ? '‹' : '›'}</span>
          </button>
          {propertiesCollapsed ? null : (
          <ErrorBoundary
            fallback={
              <div className="p-4">
                <EditorErrorPanel title={t('editor.game.propertiesError.title')} body={t('editor.game.sceneError.body')} inline />
              </div>
            }
          >
            <PropertiesPanel
            selectedObject={selectedObject}
            objectHistory={objectHistory}
            onClearHistoryForObject={(objectId) => {
              setObjectHistory((h) => h.filter((e) => e.objectId !== objectId));
            }}
            onUpdate={async (updates) => {
              if (!selectedObject) return;
              // Update object properties
              try {
                const response = await commandWrite({
                  url: `/api/game-objects/${selectedObject.id}`,
                  method: 'PATCH',
                  body: updates,
                  revisionRef,
                  editingSessionId: editingSessionIdRef.current,
        projectId,
                });

                if (response.ok) {
                  const updatedObject = await response.json();
                  // Update local state
                  setHistory((h) => ({ past: [...h.past, project], future: [] }));
                  setProject((prev: any) => {
                    if (!prev?.scenes) return prev;
                    return {
                      ...prev,
                      scenes: prev.scenes.map((scene: any) => ({
                        ...scene,
                        game_objects: scene.game_objects?.map((obj: any) =>
                          obj.id === selectedObject.id ? { ...obj, ...updates } : obj
                        ) || [],
                      })),
                    };
                  });
                  setSelectedObject((prev: any) => ({ ...prev, ...updates }));
                  // Also update the currentScene immediately so canvas reflects changes
                  setCurrentScene((prev: any) => {
                    if (!prev) return prev;
                    return {
                      ...prev,
                      game_objects: prev.game_objects?.map((obj: any) =>
                        obj.id === selectedObject.id ? { ...obj, ...updates } : obj
                      ),
                    };
                  });
                  logObjectAction(selectedObject.id, 'update');
                } else {
                  const data = await response.json().catch(() => null) as { error?: string; reason?: string } | null;
                  toast(data?.reason || t('editor.game.saveChangeFailed'));
                }
              } catch (error) {
                console.error('Error updating object:', error);
                toast(t('editor.game.saveChangeFailed'));
              }
            }}
            onDuplicate={duplicateSelected}
            onDelete={async () => {
              if (!selectedObject?.id) return;

              try {
                const response = await commandWrite({
                  url: `/api/game-objects/${selectedObject.id}`,
                  method: 'DELETE',
                  revisionRef,
                  editingSessionId: editingSessionIdRef.current,
        projectId,
                });

                if (response.ok) {
                  // Remove from local state
                  setHistory((h) => ({ past: [...h.past, project], future: [] }));
                  setProject((prev: any) => {
                    if (!prev?.scenes) return prev;
                    return {
                      ...prev,
                      scenes: prev.scenes.map((scene: any) => ({
                        ...scene,
                        game_objects: scene.game_objects?.filter(
                          (obj: any) => obj.id !== selectedObject.id
                        ) || [],
                      })),
                    };
                  });
                  logObjectAction(selectedObject.id, 'delete');
                  setSelectedObject(null);
                  
                  // Update current scene
                  if (currentScene) {
                    setCurrentScene((prev: any) => ({
                      ...prev,
                      game_objects: prev.game_objects?.filter(
                        (obj: any) => obj.id !== selectedObject.id
                      ) || [],
                    }));
                  }
                }
              } catch (error) {
                console.error('Error deleting object:', error);
              }
            }}
          />
          </ErrorBoundary>
          )}
        </div>}
      </div>

      {showBackdropSelector && (
        <BackdropSelector
          isOpen={showBackdropSelector}
          onClose={() => setShowBackdropSelector(false)}
          currentUrl={(currentScene as any)?.background_image_url ?? null}
          onSelect={setBackdrop}
        />
      )}

      {showShareDialog && (
        <ShareDialog
          projectId={projectId}
          initialVisibility={project?.visibility ?? 'private'}
          initialModerationStatus={project?.moderation_status ?? 'pending'}
          isWorldBuilder={Boolean(worldBuilder)}
          projectRevision={revisionRef.current}
          writeAdapter={{ projectId, revisionRef, editingSessionId: editingSessionIdRef.current }}
          onClose={() => setShowShareDialog(false)}
          onVisibilityChange={(visibility, moderationStatus) =>
            setProject((prev: any) =>
              prev ? { ...prev, visibility, moderation_status: moderationStatus } : prev
            )
          }
        />
      )}

      {/* AI Assistant Overlay */}
      {showAIAssistant && (
        <AIAssistant
          projectId={projectId}
          onClose={() => setShowAIAssistant(false)}
          onApplyUpdate={async (update) => {
            // AI updates are translated server-side into the same revisioned
            // command service used by the normal editor. The current revision
            // and a fresh idempotency key keep a stale or retried AI change
            // from overwriting a newer edit.
            try {
              const response = await fetch('/api/ai/apply-update', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  projectId,
                  update,
                  expectedRevision: revisionRef.current,
                  idempotencyKey: newCommandIdempotencyKey(),
                  editingSessionId: editingSessionIdRef.current,
                  groupId: `ai-${Date.now()}`,
                }),
              });

              if (!response.ok) {
                const body = await response.json().catch(() => null);
                throw new Error(body?.message || 'Failed to apply update');
              }

              const applied = await response.json();
              if (typeof applied?.revision === 'number' && applied.revision > revisionRef.current) {
                revisionRef.current = applied.revision;
              }

              // The write has succeeded. If the subsequent read fails, a
              // retry must refresh the page instead of applying the edit twice.
              const updatedProject = await fetch(`/api/projects/${projectId}`)
                .then(async res => res.ok ? (await res.json()).project : null).catch(() => null);
              if (!updatedProject) {
                setSaveState('error');
                return 'refresh' as const;
              }
              setBlockVersion(version => version + 1);
              commitProject(updatedProject);
              const scene = updatedProject.scenes?.find((s: Scene) => s.id === currentScene?.id) ?? updatedProject.scenes?.[0];
              if (scene) {
                const target = scene.game_objects.find((obj: GameObject) => obj.id === selectedObject?.id);
                if (target) setSelectedObject(target);
              }
            } catch (error) {
              console.error('Error applying update:', error);
              throw error;
            }
          }}
        />
      )}

      {/* Character Selector Modal */}
      <CharacterSelector
        isOpen={showCharacterSelector}
        onClose={() => setShowCharacterSelector(false)}
        projectId={projectId}
        onSelect={async (character) => {
          try {
            const sceneId = currentScene?.id || project?.scenes?.[0]?.id;
            if (!sceneId) {
              toast(t('editor.game.noSceneYet'));
              return;
            }
            const visual = buildCharacterVisual(character);

            const addedTo = objectIdsIn(sceneId);

            const response = await commandServiceCall({
              projectId,
              editingSessionId: editingSessionIdRef.current,
              revisionRef,
              command: {
                type: 'object.create',
                objectId: newObjectId(),
                sceneId,
                name: character.name,
                objectType: 'character',
                properties: {
                  position: placementFor(currentScene?.game_objects ?? [], legacy, 'character'),
                  // visual.properties already includes characterType, shape,
                  // color, size (+ model_url/thumbnail_url/model_bounds/
                  // model_origin_offset for 3D models) from the picker builder.
                  ...visual.properties,
                },
              },
            });

            if (response.ok) {
              // Refresh scene data
              const projectResponse = await fetch(`/api/projects/${projectId}`);
              if (projectResponse.ok) {
                const { project: updatedProject } = await projectResponse.json();
                commitProject(updatedProject);
                selectNewObject(addedTo, updatedProject, sceneId);
              }
            }
          } catch (error) {
            console.error('Error adding character:', error);
          }
        }}
      />
      {/* Collectible Selector Modal */}
      <CollectibleSelector
        isOpen={showCollectibleSelector}
        onClose={() => setShowCollectibleSelector(false)}
        onSelect={async (item) => {
          try {
            const sceneId = currentScene?.id || project?.scenes?.[0]?.id;
            if (!sceneId) {
              toast(t('editor.game.noSceneYet'));
              return;
            }
            const addedTo = objectIdsIn(sceneId);

            const response = await commandServiceCall({
              projectId,
              editingSessionId: editingSessionIdRef.current,
              revisionRef,
              command: {
                type: 'object.create',
                objectId: newObjectId(),
                sceneId,
                name: item.name,
                objectType: 'collectible',
                properties: {
                  position: placementFor(currentScene?.game_objects ?? [], legacy, 'collectible'),
                  shape: item.shape,
                  model_url: item.model_url,
                  color: item.color,
                  size: item.size || 30,
                  collectibleType: item.id,
                },
              },
            });
            if (response.ok) {
              const projectResponse = await fetch(`/api/projects/${projectId}`);
              if (projectResponse.ok) {
                const { project: updatedProject } = await projectResponse.json();
                commitProject(updatedProject);
                selectNewObject(addedTo, updatedProject, sceneId);
              }
            }
          } catch (e) {
            console.error('Error adding collectible:', e);
          }
        }}
      />
      {/* Obstacle Selector Modal */}
      <ObstacleSelector
        isOpen={showObstacleSelector}
        onClose={() => setShowObstacleSelector(false)}
        onSelect={async (item) => {
          try {
            const sceneId = currentScene?.id || project?.scenes?.[0]?.id;
            if (!sceneId) {
              toast(t('editor.game.noSceneYet'));
              return;
            }
            const addedTo = objectIdsIn(sceneId);

            const response = await commandServiceCall({
              projectId,
              editingSessionId: editingSessionIdRef.current,
              revisionRef,
              command: {
                type: 'object.create',
                objectId: newObjectId(),
                sceneId,
                name: item.name,
                objectType: 'obstacle',
                properties: {
                  position: placementFor(currentScene?.game_objects ?? [], legacy, 'obstacle'),
                  shape: item.shape,
                  model_url: item.model_url,
                  color: item.color,
                  size: item.size || 50,
                  obstacleType: item.id,
                },
              },
            });
            if (response.ok) {
              const projectResponse = await fetch(`/api/projects/${projectId}`);
              if (projectResponse.ok) {
                const { project: updatedProject } = await projectResponse.json();
                commitProject(updatedProject);
                selectNewObject(addedTo, updatedProject, sceneId);
              }
            }
          } catch (e) {
            console.error('Error adding obstacle:', e);
          }
        }}
      />
      {/* Sound Selector Modal */}
      <SoundSelector
        isOpen={showSoundSelector}
        onClose={() => setShowSoundSelector(false)}
        onSelect={async (item) => {
          try {
            const sceneId = currentScene?.id || project?.scenes?.[0]?.id;
            if (!sceneId) {
              toast(t('editor.game.noSceneYet'));
              return;
            }
            const addedTo = objectIdsIn(sceneId);

            const response = await commandServiceCall({
              projectId,
              editingSessionId: editingSessionIdRef.current,
              revisionRef,
              command: {
                type: 'object.create',
                objectId: newObjectId(),
                sceneId,
                name: item.name,
                objectType: 'sound',
                properties: {
                  position: insertAt,
                  shape: item.shape,
                  color: item.color,
                  size: item.size || 40,
                  soundType: item.id,
                  // The picker's own properties carry beat/bpm/autoplay_beat
                  // for the Beats tab. These used to be dropped on the floor
                  // here, so picking "Chill 90" persisted no beat at all.
                  ...(item.properties ?? {}),
                },
              },
            });
            if (response.ok) {
              const projectResponse = await fetch(`/api/projects/${projectId}`);
              if (projectResponse.ok) {
                const { project: updatedProject } = await projectResponse.json();
                setProject(updatedProject);
                setCurrentScene(updatedProject.scenes?.find((s: any) => s.id === sceneId));
              }
            }
          } catch (e) {
            console.error('Error adding sound:', e);
          }
        }}
      />
    </div>
  );
}

// -----------------------------------------------------------------------------
// Top-bar micro components. Extracted so the header JSX stays readable while
// still sharing the same slate-900 design tokens as the rest of the app.
// -----------------------------------------------------------------------------

function ModeButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-2 text-sm font-extrabold rounded-lg px-3 py-2 transition ${
        active
          ? 'bg-violet-600 text-white shadow-sm'
          : 'text-slate-600 hover:text-slate-900'
      }`}
    >
      {children}
    </button>
  );
}

function IconButton({
  onClick,
  disabled,
  title,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`inline-flex items-center justify-center w-8 h-8 rounded-md transition ${
        disabled
          ? 'text-slate-300 cursor-not-allowed'
          : 'text-slate-700 hover:bg-slate-100'
      }`}
    >
      {children}
    </button>
  );
}

function EditorErrorPanel({
  title,
  body,
  inline,
}: {
  title: string;
  body: string;
  inline?: boolean;
}) {
  const t = useTranslator();
  const content = (
    <div className="rounded-2xl border border-red-200 bg-red-50 p-6 max-w-sm text-center">
      <h3 className="font-bold text-red-800">{title}</h3>
      <p className="mt-1 text-sm text-red-700">{body}</p>
      <button
        onClick={() => window.location.reload()}
        className="mt-4 inline-flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-full px-4 py-2 transition"
      >
        {t('editor.game.reloadPage')}
      </button>
    </div>
  );
  if (inline) return content;
  return (
    <div className="w-full h-full flex items-center justify-center bg-slate-50">
      {content}
    </div>
  );
}

function TransformButton({
  active,
  onClick,
  title,
  children,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`inline-flex items-center gap-1 text-xs font-semibold rounded-md px-2.5 py-1.5 transition ${
        active
          ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
          : 'text-slate-600 hover:text-slate-900'
      }`}
    >
      {children}
    </button>
  );
}
