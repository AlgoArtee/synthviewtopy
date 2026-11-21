import * as THREE from 'three';
import { applyPerspectiveLens, requestedFieldOfView, perspectiveLensSnapshot } from '../config/camera';
import { resolveIslandEnvironment, ISLAND_SEASONS, ISLAND_TIMES, ISLAND_WEATHER_OPTIONS, type IslandSeason, type IslandTimeOfDay, type WeatherMode } from './islandEnvironment';
export type { WeatherMode, IslandSeason, IslandTimeOfDay } from './islandEnvironment';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { CSS2DObject, CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { SAOPass } from 'three/addons/postprocessing/SAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { readLocalStorage, writeLocalStorage, removeLocalStorage } from '../persistence/browserStorage';
import { biomes, districts, type BiomeDefinition, type DistrictDefinition } from '../data/districts';
import {
  LEGACY_PROJECT_BACKUP_KEY,
  PROJECT_SCHEMA_V2,
  PROJECT_STORAGE_KEY,
  ProjectPersistenceStore,
  sha256Text,
  type PersistedAssetRecord,
  type PersistedAssetReference,
  type ProjectPersistenceSnapshot,
} from '../persistence/ProjectPersistence';
import {
  ACADEMIC_CAMPUS_BUILDINGS,
  academicBuildingSelectableId,
  academicCampusBuildingById,
  type AcademicCampusBuilding,
} from '../data/academicCampus';
import {
  ACADEMIC_FOUNTAIN_CAMERA_PRESETS,
  ACADEMIC_FOUNTAIN_CONFIG,
  ACADEMIC_FOUNTAIN_INTERACTION_ACTIONS,
  ACADEMIC_FOUNTAIN_RESTORATION_MODES,
  ACADEMIC_FOUNTAIN_ROOT_NAME,
  ACADEMIC_FOUNTAIN_SCENE_MODES,
  ACADEMIC_FOUNTAIN_STATUE_MATERIALS,
  ACADEMIC_FOUNTAIN_TITLE,
  type AcademicFountainCameraPresetId,
  type AcademicFountainRestorationMode,
  type AcademicFountainSceneMode,
  type AcademicFountainStatueMaterialMode,
} from '../data/academicFountain';
import {
  DISTRICT_ROAD_RADII,
  ISLAND_POINTS,
  ISLAND_RADIUS,
  ISLAND_SURFACE_Y,
  MASTERPLAN_RESCALE,
  WALK_EYE_HEIGHT,
  WALK_INSPECT_DISTANCE,
  WALK_RADIUS,
  WALK_VERTICAL_FOV,
  WORLD_EXPANSION,
} from '../config/island';
import { WalkController } from './WalkController';
import { createSyntheticPier, disposeSyntheticPier, SYNTHETIC_PIER_ID, SYNTHETIC_PIER_ENTRY } from './syntheticPier';
import type { SyntheticShoreScene } from './SyntheticShoreScene';
import { SyntheticShoreUI } from './syntheticShoreUI';
import { createIslandCygnus } from './islandCygnus';
import { AcademicAudioController } from './academicAudio';
import {
  CEREBRUM_LIBRARY_ROOT_NAME,
  configureCerebrumLibraryQuality,
  createCerebrumLibraryInterior,
  disposeCerebrumLibrary,
  getCerebrumLibraryOrbitPreset,
  getCerebrumLibraryRoomAt,
  getCerebrumLibrarySnapshot,
  getCerebrumLibraryState,
  isPointInsideCerebrumLibrary,
  performCerebrumLibraryInteraction,
  resolveCerebrumLibraryHotspot,
  restoreCerebrumLibraryState,
  setCerebrumLibraryCutaway,
  setCerebrumLibraryMuted,
  setCerebrumLibraryOrbitMode,
  setCerebrumLibraryQuietMode,
  updateCerebrumLibrary,
  type CerebrumLibraryHotspot,
  type CerebrumLibraryBuildOptions,
  type CerebrumLibraryInteractionResult,
  type CerebrumLibraryState,
} from './cerebrumLibrary';
import {
  applyAcademicTreeSeason,
  configureAcademicTreeQuality,
  updateAcademicTreeWind,
} from './academicTrees';
import { updateAcademicBuildingInscription } from './academicDistrict';
import {
  ENTRY_LOGISTICS_BUILDING_PROGRAM,
  ENTRY_LOGISTICS_LAYOUT_REVISION,
  WELCOME_POOL_GROUP_NAME,
  WELCOME_POOL_SELECTABLE_ID,
  entryLogisticsBuildingSelectableId,
  refreshEntryLogisticsRoadNetwork,
  type EntryLogisticsBuildingProgramRecord,
} from './entryLogisticsDistrict';
import {
  adjustAcademicFountainWaterFlow,
  configureAcademicFountainQuality,
  cycleAcademicFountainCameraPreset,
  cycleAcademicFountainRestoration,
  cycleAcademicFountainSceneMode,
  cycleAcademicFountainStatueMaterial,
  disposeAcademicFountain,
  getAcademicFountainCameraPose,
  getAcademicFountainSeatPoint,
  getAcademicFountainState,
  inspectNextAcademicFountainSymbol,
  resetAcademicFountainCameraPreset,
  restoreAcademicFountainRuntimeSnapshot,
  setAcademicFountainWater,
  throwAcademicFountainCoin,
  toggleAcademicFountainCutaway,
  toggleAcademicFountainDebug,
  toggleAcademicFountainEngravings,
  toggleAcademicFountainGeometryGrid,
  toggleAcademicFountainInfinityLight,
  toggleAcademicFountainLanterns,
  toggleAcademicFountainLeaves,
  toggleAcademicFountainRingRotation,
  updateAcademicFountain,
} from './academicFountain';
import { createBiomeModel, createDistrictModel, createBiomeModelSteps, createDistrictModelSteps, setModelAccent } from './procedural';
import { finishBuildAsync, yieldBuildTask } from './cooperativeBuild';
import {
  EDITOR_ASSET_CATALOG,
  createEditorAsset,
  createInteriorShell,
  applyCustomStyles,
  type EditorAssetCatalogItem,
  type EditorWorkspace,
} from './editorAssets';
import {
  createBridgeAndCity,
  createIndustrialPort,
  createIslandShell,
  createOcean,
  createSkyDome,
  createTransitNetwork,
  configureDistrictRingJunctions,
  type SkyDome,
  type WaterSurface,
} from './environment';
import {
  batchGlobalEnvironmentGeometry,
  type GlobalEnvironmentBatchingHandle,
} from './globalEnvironmentBatching';
import { WorldStreamingManager, isEffectivelyVisible } from './worldStreaming';
import type { StreamingSnapshot } from './worldStreaming';
import { finalizeDistrictRoadNetwork } from './districtRoadNetwork';
import {
  UNREAL_DATA_LAYERS,
  UNREAL_WORLD_MANIFEST_SCHEMA,
  stableUnrealName,
  webMatrixToUnrealRowMajor,
  webPointToUnrealCentimetres,
  type UnrealDataLayerName,
  type UnrealWorldManifest,
} from '../migration/worldManifest';

export type ViewMode = 'explore' | 'plan' | 'edit' | 'walk';
export type GizmoMode = 'translate' | 'rotate' | 'scale';
export type SceneLayer = 'buildings' | 'landscape' | 'labels' | 'transit';
export type GraphicsQuality = 'low' | 'medium' | 'high';
export const OBJECT_INTERACTIONS_ENABLED = false;
export const SPECIALIZED_DISTRICT_LAYOUT_REVISION = 32;
const SPECIALIZED_DISTRICT_LAYOUT_REVISION_BY_ID: Readonly<Record<string, number>> = {
  security: 1,
  'secret-labs': 1,
  'medical-labs': 1,
  'pharmacology-labs': 2,
  'microbiology-labs': 3,
  'molecular-biology-labs': 4,
  'bioanalytics-lab': 5,
  'forensic-cyberforensic-lab': 6,
  'genomics-labs': 7,
  'proteomics-labs': 12,
  'omics-labs': 17,
  'computational-biology-labs': 13,
  'robotics-labs': 18,
  'electronics-microelectronics-labs': 27,
  'biochemistry-labs': 8,
  'organic-chemistry-labs': 9,
  'inorganic-chemistry': 10,
  'particle-physics-labs': 11,
  'astronomy-astrobiology-labs': 14,
  'materials-science-lab': 15,
  'environmental-science-labs': 25,
  'toxicology-labs': 26,
  'industrial-labs': 16,
  'scientist-residential': 24,
  'even-hour-hotel': 21,
  'scientific-art-labs': 28,
  marketing: 28,
  'luxury-entertainment': 29,
  'financial-funding': 30,
  'corporate-core': 32,
};
const SPECIALIZED_DISTRICT_IDS = new Set(Object.keys(SPECIALIZED_DISTRICT_LAYOUT_REVISION_BY_ID));
const GPU_SHARED_ANIMATION_PROFILES = new Set([
  'medical-emissive-pulse',
  'pharmacology-emissive-pulse',
  'microbiology-emissive-pulse',
  'microbiology-network-signal',
  'molecular-info-pulse',
  'bioanalytics-emissive-pulse',
  'forensic-emissive-pulse',
  'genomics-emissive-pulse',
  'proteomics-emissive-pulse',
  'omics-emissive-pulse',
  'computational-biology-emissive-pulse',
  'robotics-emissive-pulse',
  'electronics-emissive-pulse',
  'biochemistry-emissive-pulse',
  'organic-chemistry-emissive-pulse',
  'inorganic-chemistry-emissive-pulse',
  'particle-physics-emissive-pulse',
  'astronomy-astrobiology-emissive-pulse',
  'materials-science-emissive-pulse',
  'environmental-science-emissive-pulse',
  'toxicology-emissive-pulse',
  'residential-ever-hour-emissive-pulse',
  'art-marketing-emissive-pulse',
  'entertainment-emissive-pulse',
  'financial-emissive-pulse',
  'corporate-emissive-pulse',
]);

/**
 * Full-island rendering cannot afford hundreds of independently submitted
 * decorative transform nodes. Keep a small, deterministic set of landmark
 * transforms per package; shared pulses are converted to GPU time uniforms by
 * WorldStreamingManager and the remaining decorative transforms are marked as
 * 15 Hz secondary work. WorldStreamingManager can still submit both tiers
 * through runtime batches without leaving authored meshes mounted.
 */
function preparePackageAnimationProfile(root: THREE.Group, maximumCpuLandmarks = 8) {
  const candidates: Array<{ object: THREE.Object3D; profile: string; score: number; order: number }> = [];
  let order = 0;
  root.traverse((object) => {
    const profile = typeof object.userData.animate === 'string' ? object.userData.animate : '';
    if (!profile || GPU_SHARED_ANIMATION_PROFILES.has(profile)) return;
    const signature = `${profile} ${object.name}`;
    let score = 0;
    if (/quantum-core|academic-fountain|coastal-train|welcome-pool-water/i.test(signature)) score += 100;
    if (/landmark|gantry|kinetic|orbit|fan|scanner|scan|rotation/i.test(signature)) score += 35;
    if (/path-transit|travel|conveyor|truck|camera/i.test(signature)) score += 18;
    if (/tree-wind|mist|steam|vapour|flicker|beacon|curtain|chain|water/i.test(signature)) score -= 20;
    candidates.push({ object, profile, score, order: order++ });
  });
  candidates.sort((left, right) => right.score - left.score || left.order - right.order);
  const retained = new Set(candidates.slice(0, maximumCpuLandmarks).map((candidate) => candidate.object));
  let secondary = 0;
  candidates.forEach(({ object, profile }) => {
    if (retained.has(object)) {
      object.userData.runtimeAnimationTier = 'landmark';
      return;
    }
    object.userData.authoredAnimationProfile = profile;
    object.userData.runtimeAnimationTier = 'secondary';
    secondary += 1;
  });
  root.userData.runtimeAnimationProfile = {
    cpuLandmarkLimit: maximumCpuLandmarks,
    retainedCpuLandmarks: retained.size,
    gpuSharedProfiles: candidates.length === 0 ? 0 : Array.from(GPU_SHARED_ANIMATION_PROFILES).filter((profile) => {
      let found = false;
      root.traverse((object) => { if (object.userData.animate === profile) found = true; });
      return found;
    }).length,
    secondaryTransformNodes: secondary,
  };
}

export interface EditorAssetDefinition {
  id: string;
  name: string;
  sourceLabel?: string;
  category: 'editor';
  ring: 'custom';
  position: readonly [number, number, number];
  footprint: readonly [number, number];
  height: number;
  archetype: string;
  accent: string;
  palette: readonly [string, string, string, string];
  description: string;
  workspace: EditorWorkspace;
  assetKind: 'building' | 'prop' | 'interior';
  catalogId: string;
  parentBuildingId?: string;
  primaryColor?: string;
  secondaryColor?: string;
  patternType?: string;
  patternScale?: number;
  collisionEnabled?: boolean;
  interactions?: string[];
}

export interface ImportedDefinition {
  id: string;
  name: string;
  sourceLabel?: string;
  category: 'imported';
  ring: 'custom';
  position: readonly [number, number, number];
  footprint: readonly [number, number];
  height: number;
  archetype: string;
  accent: string;
  palette: readonly [string, string, string, string];
  description: string;
  workspace?: EditorWorkspace;
  parentBuildingId?: string;
  primaryColor?: string;
  secondaryColor?: string;
  patternType?: string;
  patternScale?: number;
  collisionEnabled?: boolean;
  interactions?: string[];
  assetId?: string;
  assetSha256?: string;
  assetFilename?: string;
  assetFormat?: string;
  assetDependencies?: PersistedAssetReference[];
}

export interface AuthoredInteriorObjectDefinition {
  id: string;
  name: string;
  sourceLabel: string;
  category: 'authored-interior';
  ring: 'building-interior';
  position: readonly [number, number, number];
  footprint: readonly [number, number];
  height: number;
  archetype: string;
  accent: string;
  palette: readonly [string, string, string, string];
  description: string;
  workspace: 'interior';
  assetKind: 'interior';
  parentBuildingId: string;
  authoredObjectName: string;
  collisionEnabled: boolean;
  interactions: string[];
}

export interface AcademicBuildingDefinition {
  id: string;
  name: string;
  sourceLabel: string;
  category: 'academic-building';
  ring: 'academic-district';
  position: readonly [number, number, number];
  footprint: readonly [number, number];
  height: number;
  archetype: string;
  accent: string;
  palette: readonly [string, string, string, string];
  description: string;
  workspace: 'landscape';
  assetKind: 'building';
  parentDistrictId: string;
  academicRecordId: string;
  founded: number;
  zone: string;
  collisionEnabled: boolean;
  interiorAvailable: false;
  interactions: string[];
  inscription?: string;
}

export interface EntryLogisticsBuildingDefinition {
  id: string;
  name: string;
  sourceLabel: string;
  category: 'entry-logistics-building';
  ring: 'entry-logistics-district';
  position: readonly [number, number, number];
  footprint: readonly [number, number];
  height: number;
  archetype: string;
  accent: string;
  palette: readonly [string, string, string, string];
  description: string;
  workspace: 'landscape';
  assetKind: 'building';
  parentDistrictId: 'entry-commercial' | 'logistics';
  buildingCode: string;
  collisionEnabled: boolean;
  interactions: string[];
}

export interface EntryLogisticsLandscapeDefinition {
  id: string;
  name: string;
  sourceLabel: string;
  category: 'entry-logistics-landscape';
  ring: 'entry-logistics-district';
  position: readonly [number, number, number];
  footprint: readonly [number, number];
  height: number;
  archetype: string;
  accent: string;
  palette: readonly [string, string, string, string];
  description: string;
  workspace: 'landscape';
  assetKind: 'prop';
  parentDistrictId: 'entry-commercial';
  featureCode: 'WELCOME-POOL';
  collisionEnabled: boolean;
  interactions: string[];
}

export interface AuthoredExteriorBuildingDefinition {
  id: string;
  name: string;
  sourceLabel: string;
  category: 'authored-exterior-building';
  ring: 'authored-district';
  position: readonly [number, number, number];
  footprint: readonly [number, number];
  height: number;
  archetype: string;
  accent: string;
  palette: readonly [string, string, string, string];
  description: string;
  workspace: 'landscape';
  assetKind: 'building';
  parentDistrictId: string;
  buildingCode?: string;
  collisionEnabled: boolean;
  interiorAvailable: boolean;
  interactions: string[];
}

type SceneDefinitionBase =
  | DistrictDefinition
  | BiomeDefinition
  | ImportedDefinition
  | EditorAssetDefinition
  | AuthoredInteriorObjectDefinition
  | AcademicBuildingDefinition
  | EntryLogisticsBuildingDefinition
  | EntryLogisticsLandscapeDefinition
  | AuthoredExteriorBuildingDefinition;

export type SceneDefinition = SceneDefinitionBase & {
  /** User-editable text shown by the floating scene label. */
  label?: string;
};

export interface ObjectMetadata {
  name: string;
  label: string;
  description: string;
  inscription?: string;
}

export type ProductionExportAssetKind =
  | 'island'
  | 'transit'
  | 'port'
  | 'bridge'
  | 'city'
  | 'district'
  | 'dome'
  | 'imported-assets'
  | 'editable-interiors'
  | 'lighting';

export interface ProductionExportPlanEntry {
  id: string;
  name: string;
  kind: ProductionExportAssetKind;
  path: string;
  blenderCollection: string;
}

export interface ProductionExportProgress {
  completed: number;
  total: number;
  current: ProductionExportPlanEntry | null;
  phase: 'loading' | 'serializing' | 'writing' | 'finalizing';
}

export interface ProductionExportSummary {
  schema: 'youtopy.blender-production/1.0';
  assetCount: number;
  totalBytes: number;
  files: readonly string[];
}

export type ProductionExportWriter = (path: string, data: Blob) => Promise<void>;

interface InternalProductionExportEntry extends ProductionExportPlanEntry {
  source: THREE.Object3D;
}

export function createAcademicBuildingDefinition(
  record: AcademicCampusBuilding,
  district: DistrictDefinition,
  position: readonly [number, number, number] = [record.location[0], 0, record.location[1]],
): AcademicBuildingDefinition {
  return {
    id: academicBuildingSelectableId(record.id),
    name: record.name,
    sourceLabel: `${record.zone} / founded ${record.founded}`,
    category: 'academic-building',
    ring: 'academic-district',
    position,
    footprint: record.footprint,
    height: record.height,
    archetype: `editable-${record.kind}-facility`,
    accent: district.accent,
    palette: district.palette,
    description: `${record.description} Founded in ${record.founded}; ${record.zone}.`,
    workspace: 'landscape',
    assetKind: 'building',
    parentDistrictId: district.id,
    academicRecordId: record.id,
    founded: record.founded,
    zone: record.zone,
    collisionEnabled: true,
    interiorAvailable: false,
    interactions: ['inspect entrance'],
    ...(record.inscription !== undefined ? { inscription: record.inscription } : {}),
  };
}

export function createEntryLogisticsBuildingDefinition(
  record: EntryLogisticsBuildingProgramRecord,
  district: DistrictDefinition,
  position: readonly [number, number, number] = [0, 0, 0],
): EntryLogisticsBuildingDefinition {
  return {
    id: entryLogisticsBuildingSelectableId(record.code),
    name: record.name,
    sourceLabel: `${record.code} / ${record.districtId === 'entry-commercial' ? 'public district' : 'controlled logistics district'}`,
    category: 'entry-logistics-building',
    ring: 'entry-logistics-district',
    position,
    footprint: record.footprint,
    height: record.height,
    archetype: record.districtId === 'entry-commercial' ? 'editable-public-facility' : 'editable-logistics-facility',
    accent: district.accent,
    palette: district.palette,
    description: record.description,
    workspace: 'landscape',
    assetKind: 'building',
    parentDistrictId: record.districtId,
    buildingCode: record.code,
    collisionEnabled: true,
    interactions: [],
  };
}

export function createWelcomePoolDefinition(
  district: DistrictDefinition,
  position: readonly [number, number, number] = [0, 0, 0],
): EntryLogisticsLandscapeDefinition {
  return {
    id: WELCOME_POOL_SELECTABLE_ID,
    name: 'Welcome Half-Covered Pool',
    sourceLabel: 'Registration Hall landscape / half-covered pool',
    category: 'entry-logistics-landscape',
    ring: 'entry-logistics-district',
    position,
    footprint: [3.4, 2.8],
    height: 0.43,
    archetype: 'editable-half-covered-pool',
    accent: district.accent,
    palette: district.palette,
    description: 'An enlarged turquoise arrival pool with a white half-roof, terrace deck, supports, tables, and chairs.',
    workspace: 'landscape',
    assetKind: 'prop',
    parentDistrictId: 'entry-commercial',
    featureCode: 'WELCOME-POOL',
    collisionEnabled: true,
    interactions: [],
  };
}

export interface ObjectState {
  position: { x: number; y: number; z: number };
  rotationY: number;
  scale: number;
  scale3D?: { x: number; y: number; z: number };
  /** Compatibility alias for the explicit editor visibility checkbox. */
  visible: boolean;
  visibilityIntent: 'visible' | 'hidden';
  effectiveVisible: boolean;
  accent: string;
  primaryColor?: string;
  secondaryColor?: string;
  patternType?: string;
  patternScale?: number;
  styleCustomized?: boolean;
  collisionEnabled?: boolean;
  interactions?: string[];
}

interface CameraTween {
  startedAt: number;
  duration: number;
  positionFrom: THREE.Vector3;
  positionTo: THREE.Vector3;
  targetFrom: THREE.Vector3;
  targetTo: THREE.Vector3;
}

interface SavedAcademicFountainStateV2 {
  version: 2;
  environmentOwned: boolean;
  sceneMode: AcademicFountainSceneMode;
  waterOn: boolean;
  waterFlow: number;
  requestedWaterFlow: number;
  sheetFlow: number;
  residualDrip: number;
  infinityLightOn: boolean;
  engravingsHighlighted: boolean;
  cutawayVisible: boolean;
  geometryGridVisible: boolean;
  ringRotating: boolean;
  ringAngle: number;
  statueMaterial: AcademicFountainStatueMaterialMode;
  restorationMode: AcademicFountainRestorationMode;
  cameraPreset: AcademicFountainCameraPresetId;
  quality: GraphicsQuality;
}

interface LabelRecord {
  id: string;
  definition: SceneDefinition;
  anchor: CSS2DObject;
  object: THREE.Object3D;
  labelHeight: number;
  lastSuppressed?: boolean;
  lastOpacity?: string;
}

type RenderBottleneck = 'cpu' | 'gpu' | 'balanced' | 'unknown';
type WebglRecoveryPhase = 'ready' | 'lost' | 'recovering';

interface TransmissionMaterialState {
  transmission: number;
  thickness: number;
  opacity: number;
  transparent: boolean;
  depthWrite: boolean;
  alphaHash: boolean;
  roughness: number;
}

interface MediumFullMaterialAssignment {
  original: THREE.Material | THREE.Material[];
  optimized: THREE.Material | THREE.Material[];
}

interface GpuTimerExtension {
  TIME_ELAPSED_EXT: number;
  GPU_DISJOINT_EXT: number;
}

interface PendingGpuTimerQuery {
  query: WebGLQuery;
  issuedAt: number;
}

interface InteriorReturnState {
  cameraPosition: THREE.Vector3;
  cameraTarget: THREE.Vector3;
  cameraFov: number;
  cameraNear: number;
  minDistance: number;
  maxDistance: number;
  maxPolarAngle: number;
  rootVisibility: Map<THREE.Object3D, boolean>;
}

interface SuspendedWalkInteriorState {
  buildingId: string;
  returnState: InteriorReturnState;
}

export interface IslandWorldCallbacks {
  onSelection?: (definition: SceneDefinition | null, source: 'scene' | 'ui' | 'system') => void;
  onTransform?: (definition: SceneDefinition, state: ObjectState) => void;
  onMetadataChange?: (definition: SceneDefinition) => void;
  onImport?: (definition: ImportedDefinition) => void;
  onObjectAdded?: (definition: EditorAssetDefinition) => void;
  onObjectDeleted?: (id: string) => void;
  onEditWorkspaceChange?: (workspace: EditorWorkspace, buildingId: string | null) => void;
  onReady?: () => void;
  onInteractiveReady?: () => void;
  onLoadingProgress?: (completed: number, total: number) => void;
  onError?: (message: string, error?: unknown) => void;
  onWalkLockChange?: (locked: boolean, dragLookActive?: boolean) => void;
  onWalkTurboChange?: (enabled: boolean) => void;
  onAcademicInteraction?: (result: { title: string; message: string }) => void;
  onCerebrumPresenceChange?: (inside: boolean) => void;
  onImportPlacementChange?: (
    state: 'choosing' | 'chosen' | 'cancelled' | 'cleared',
    position?: readonly [number, number, number],
  ) => void;
  onUndoStackChange?: (canUndo: boolean, canRedo: boolean) => void;
  onPersistenceChange?: (snapshot: ProjectPersistenceSnapshot) => void;
}

const CATEGORY_PRIORITY = new Set(['core', 'biome', 'perimeter', 'commercial']);

function runtimeMaterialRevision(material: THREE.Material, revisions: WeakMap<THREE.Material, number>) {
  if (!revisions.has(material)) {
    revisions.set(material, 0);
    // This listener deliberately closes over no IslandWorld, so a shared
    // material cannot retain an old renderer/world after disposal.
    material.addEventListener('dispose', () => revisions.set(material, (revisions.get(material) ?? 0) + 1));
  }
  return revisions.get(material)!;
}

function sceneLabel(definition: SceneDefinition) {
  return definition.label?.trim() || definition.name;
}

type CerebrumStreamingPhase = 'unloaded' | 'preloading' | 'loaded' | 'active' | 'retention';

interface CerebrumStreamingConfig extends CerebrumLibraryBuildOptions {
  preloadDistanceMetres: number;
  unloadDistanceMetres: number;
  retentionSeconds: number;
}

interface CerebrumStreamingLifecycle {
  phase: CerebrumStreamingPhase;
  distanceMetres: number;
  mounted: boolean;
  scheduled: boolean;
  lastActiveAt: number;
  mountedAt: number | null;
  unloadCount: number;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
}

const AUTHORED_INTERIOR_EDITABLE_NAME = /(?:BENCH|SEAT|CHAIR|TABLE|DESK|COUNTER|POD|CONSOLE|DISPLAY|SIGN|DIRECTORY|LECTERN|MODEL|INSTALLATION|PLINTH|STORAGE|WORKBENCH|MACHINE|PRINTER|SCANNER|SHELF|RACK|PALLET|CONVEYOR|GARDEN|PLANT|STEM|LEAF|SHRUB|FERN|GRASS|MOSS|FLOWER|FIXTURE|SCULPTURE|EXHIBIT|LOUNGE|SCOPE|ARMILLARY|TURNSTILE|KIOSK|CABINET|LOCKER|SOFA|SCREEN|MONITOR|TERMINAL|STATUE|PEW|ALTAR|CANDLE|BOOKCASE|LAMP)/i;
const AUTHORED_INTERIOR_STRUCTURAL_NAME = /(?:FLOOR|AISLE|WALL|CEILING|ROOF|COLLISION|NAV_ACCESS|THRESHOLD|DOOR|JAMB|HEADER|WINDOW_PROJECTION|STAIR|RAMP|RAIL|BALUSTRADE|COLUMN|BEAM|SLAB|FOUNDATION)/i;

function authoredInteriorDisplayName(name: string) {
  const cleaned = name
    .replace(/^(?:ENTRY|LOGISTICS|ACADEMIC|WELCOME|INTERIOR)(?:__|_)+/i, '')
    .replace(/(?:__|_)+/g, ' ')
    .replace(/\b\d+\b$/, '')
    .trim()
    .toLowerCase();
  return cleaned.replace(/\b\w/g, (letter) => letter.toUpperCase()) || 'Interior object';
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}

function getFileExtension(file: File) {
  return file.name.split('.').pop()?.toLowerCase() ?? '';
}

function cloneMaterial(material: THREE.Material | THREE.Material[]) {
  return Array.isArray(material) ? material.map((entry) => entry.clone()) : material.clone();
}

function isInsideIslandFootprint(x: number, z: number) {
  let inside = false;
  for (let current = 0, previous = ISLAND_POINTS.length - 1; current < ISLAND_POINTS.length; previous = current++) {
    const [currentX, currentZ] = ISLAND_POINTS[current];
    const [previousX, previousZ] = ISLAND_POINTS[previous];
    const crosses = (currentZ > z) !== (previousZ > z);
    const edgeX = ((previousX - currentX) * (z - currentZ)) / (previousZ - currentZ || Number.EPSILON) + currentX;
    if (crosses && x < edgeX) inside = !inside;
  }
  return inside;
}

function createImportPlacementMarker() {
  const marker = new THREE.Group();
  marker.name = 'EDITOR__IMPORT_PLACEMENT_MARKER';
  const cyan = new THREE.MeshBasicMaterial({ color: '#55f5ff', transparent: true, opacity: 0.95, depthTest: false });
  const magenta = new THREE.MeshBasicMaterial({ color: '#ff4ecb', transparent: true, opacity: 0.9, depthTest: false });
  const outer = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.58, 48), cyan);
  outer.rotation.x = -Math.PI / 2;
  outer.renderOrder = 20;
  marker.add(outer);
  const inner = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.58, 32), magenta);
  inner.rotation.x = -Math.PI / 2;
  inner.position.y = 0.02;
  inner.renderOrder = 20;
  marker.add(inner);
  for (const rotation of [0, Math.PI / 2]) {
    const cross = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.035, 0.075), cyan);
    cross.rotation.y = rotation;
    cross.position.y = 0.035;
    cross.renderOrder = 20;
    marker.add(cross);
  }
  const beacon = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.72, 12), magenta);
  beacon.position.y = 0.62;
  beacon.renderOrder = 20;
  marker.add(beacon);
  marker.visible = false;
  marker.userData.editorOnly = true;
  return marker;
}

class PrecipitationSystem {
  points: THREE.Points;
  private readonly particleCount = 2000;
  private readonly boxSize = 250;
  private readonly velocities: number[] = [];
  private readonly drifts: number[] = [];
  private type: 'rain' | 'snow' = 'rain';
  private amount = 1;

  configure(type: 'none' | 'rain' | 'snow', amount: number, quality: GraphicsQuality) {
    if (type !== 'none' && type !== this.type) this.setType(type);
    this.amount = type === 'none' ? 0 : amount;
    this.points.geometry.setDrawRange(0, Math.round(this.particleCount * this.amount));
    const material = this.points.material as THREE.PointsMaterial;
    material.size = (this.type === 'snow' ? .08 : .05) * (quality === 'low' ? .7 : 1);
    material.color.set(this.type === 'snow' ? '#ffffff' : '#cbe4f9');
  }

  constructor() {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(this.particleCount * 3);
    for (let i = 0; i < this.particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * this.boxSize;
      positions[i * 3 + 1] = Math.random() * 80;
      positions[i * 3 + 2] = (Math.random() - 0.5) * this.boxSize;
      this.velocities.push(18 + Math.random() * 12);
      this.drifts.push(Math.random() * 2 * Math.PI);
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.5, 'rgba(230, 245, 255, 0.5)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(8, 8, 6, 0, Math.PI * 2);
    ctx.fill();
    const texture = new THREE.CanvasTexture(canvas);

    const material = new THREE.PointsMaterial({
      color: '#ffffff',
      size: 0.6,
      map: texture,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.points = new THREE.Points(geometry, material);
    this.points.visible = false;
  }

  setType(type: 'rain' | 'snow') {
    this.type = type;
    const mat = this.points.material as THREE.PointsMaterial;
    if (type === 'rain') {
      mat.size = 0.5;
      mat.color.set('#cbe4f9');
      for (let i = 0; i < this.particleCount; i++) {
        this.velocities[i] = 20 + Math.random() * 15;
      }
    } else {
      mat.size = 0.8;
      mat.color.set('#ffffff');
      for (let i = 0; i < this.particleCount; i++) {
        this.velocities[i] = 2.5 + Math.random() * 2;
      }
    }
    this.points.geometry.attributes.position.needsUpdate = true;
  }

  update(delta: number, playerPos: THREE.Vector3, elapsed: number) {
    if (!this.points.visible) return;
    const activeCount = Math.min(this.particleCount, Math.max(0, Math.round(this.particleCount * this.amount)));
    if (activeCount <= 0) return;
    const positions = this.points.geometry.attributes.position.array as Float32Array;
    const isRain = this.type === 'rain';
    const halfSize = this.boxSize / 2;

    for (let i = 0; i < activeCount; i++) {
      positions[i * 3 + 1] -= this.velocities[i] * delta;

      if (!isRain) {
        positions[i * 3] += Math.sin(elapsed + this.drifts[i]) * 1.5 * delta;
        positions[i * 3 + 2] += Math.cos(elapsed + this.drifts[i]) * 1.5 * delta;
      }

      if (positions[i * 3 + 1] < playerPos.y - 12) {
        positions[i * 3 + 1] = playerPos.y + 75;
      }

      const dx = positions[i * 3] - playerPos.x;
      const dz = positions[i * 3 + 2] - playerPos.z;
      if (dx > halfSize) positions[i * 3] -= this.boxSize;
      else if (dx < -halfSize) positions[i * 3] += this.boxSize;

      if (dz > halfSize) positions[i * 3 + 2] -= this.boxSize;
      else if (dz < -halfSize) positions[i * 3 + 2] += this.boxSize;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
  }
}

export class IslandWorld {
  private resolveReady!: () => void;
  private rejectReady!: (error: unknown) => void;
  readonly ready = new Promise<void>((resolve, reject) => { this.resolveReady = resolve; this.rejectReady = reject; });
  private readonly constructionAbort = new AbortController();
  private readonly pendingConstruction = new Set([...districts, ...biomes].map((definition) => definition.id));
  private readonly constructionRequests = new Set<string>();
  private readonly packageConstructionWaiters = new Map<string, Array<{ resolve: () => void; reject: (error: unknown) => void }>>();
  private interactiveReady = false;
  private projectReady = false;
  private requestedMode: ViewMode | null = null;
  private constructionStartedAt = performance.now();
  private interactiveReadyMs = 0;
  private completeReadyMs = 0;
  private navigationDirty = false;
  private readonly warmedRuntimeMeshes = new WeakMap<THREE.Mesh, string>();
  private readonly gpuMaterialRevisions = new WeakMap<THREE.Material, number>();
  readonly scene = new THREE.Scene();
  readonly renderer: THREE.WebGLRenderer;
  readonly labelRenderer: CSS2DRenderer;
  readonly camera: THREE.PerspectiveCamera;
  readonly controls: OrbitControls;
  readonly transformControls: TransformControls;
  readonly walkController: WalkController;
  private readonly composer: EffectComposer;
  private readonly renderPass: RenderPass;
  private readonly saoPass: SAOPass;
  private readonly bloomPass: UnrealBloomPass;
  private readonly outputPass: OutputPass;
  readonly modelRoot = new THREE.Group();
  readonly architectureRoot = new THREE.Group();
  readonly landscapeRoot = new THREE.Group();
  readonly islandShellRoot = new THREE.Group();
  readonly transitRoot = new THREE.Group();
  readonly transitNetworkRoot = new THREE.Group();
  readonly industrialPortRoot = new THREE.Group();
  readonly bridgeRoot = new THREE.Group();
  readonly syntheticPierRoot = createSyntheticPier();
  private syntheticShore: SyntheticShoreScene | null = null;
  private shoreLoading = false;
  private shoreRequest = 0;
  private shoreOverlay: HTMLElement | null = null;
  private shoreUI: SyntheticShoreUI | null = null;
  private readonly islandCygnus = createIslandCygnus();
  private shoreReturn: { position: THREE.Vector3; direction: THREE.Vector3; exposure: number; focus: HTMLElement | null } | null = null;
  private shoreApproachArmed = true;
  readonly cityRoot = new THREE.Group();
  readonly importedRoot = new THREE.Group();
  readonly interiorsRoot = new THREE.Group();
  readonly presentationRoot = new THREE.Group();
  readonly debugRoot = new THREE.Group();
  readonly editDistrictContextRoot = new THREE.Group();
  private readonly worldStreaming = new WorldStreamingManager();
  private renderTextStreamingSnapshotCache: {
    snapshot: StreamingSnapshot;
    expiresAt: number;
  } | null = null;

  private readonly container: HTMLElement;
  private readonly callbacks: IslandWorldCallbacks;
  public readonly objectGroups = new Map<string, THREE.Group>();
  private readonly definitions = new Map<string, SceneDefinition>();
  private readonly undoStack: string[] = [];
  private readonly redoStack: string[] = [];
  private readonly persistence = new ProjectPersistenceStore();
  private readonly objectVisibilityIntent = new Map<string, 'visible' | 'hidden'>();
  private readonly deletedObjectIds = new Set<string>();
  private readonly importedAssetReferences = new Map<string, PersistedAssetReference[]>();
  private readonly missingImportedAssetIds = new Set<string>();
  private legacyMissingImports: any[] = [];
  private persistenceSnapshot: ProjectPersistenceSnapshot = {
    schema: PROJECT_SCHEMA_V2,
    revision: 0,
    savedAt: null,
    source: 'none',
    recoveryRevisionCount: 0,
    manualSaveAvailable: false,
    manualSaveRevision: 0,
    manualSavedAt: null,
    assetCount: 0,
    missingAssetIds: [],
    persistentStorageGranted: null,
    lastError: null,
  };
  private persistenceHydrating = true;
  private autosaveTimer: number | null = null;
  private activeProjectSaves = 0;
  private readonly initialTransforms = new Map<
    string,
    { position: THREE.Vector3; quaternion: THREE.Quaternion; scale: THREE.Vector3; visible: boolean; accent: string }
  >();
  private readonly labels = new Map<string, LabelRecord>();
  private readonly labelRoot = new THREE.Group();
  private readonly labelScene = new THREE.Scene();
  private readonly labelWorldPosition = new THREE.Vector3();
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly pointerRelease = new THREE.Vector2();
  private pendingHoverPoint: { x: number; y: number } | null = null;
  private hoverPickFrame: number | null = null;
  private readonly pickPackageBounds = new Map<string, THREE.Box3>();
  private readonly selectableBoundsCache = new Map<string, THREE.Box3>();
  private selectionBoundsDirty = true;
  private lastSelectionBoundsId: string | null = null;
  private readonly hoverPickSamples: number[] = [];
  private hoverPickP95 = 0;
  private readonly selectionBox: THREE.Box3Helper;
  private readonly selectionBounds = new THREE.Box3();
  private readonly clock = new THREE.Clock();
  private readonly sky: SkyDome;
  private readonly ocean: WaterSurface;
  private readonly hemisphere: THREE.HemisphereLight;
  private readonly sun: THREE.DirectionalLight;
  private readonly pointerDown = new THREE.Vector2();
  private isPointerPressed = false;
  private isOrbitInteracting = false;
  private lastHoverPickAt = 0;
  private readonly shadowFocusWorld = new THREE.Vector3();
  private readonly shadowFocusLightView = new THREE.Vector3();
  private lastShadowCenterX = Number.NaN;
  private lastShadowCenterY = Number.NaN;
  private lastShadowRadius = Number.NaN;
  private shadowFrameCounter = 0;
  private readonly cerebrumEntranceScratch = new THREE.Vector3();
  private authoredInteriorsAllExteriorState = false;
  private readonly animatedObjects: THREE.Object3D[] = [];
  private readonly animatedObjectsByPackage = new Map<string, THREE.Object3D[]>();
  private readonly globalAnimatedObjects: THREE.Object3D[] = [];
  private readonly visiblePackageIdSet = new Set<string>();
  private readonly streamingPackageBoxScratch = new THREE.Box3();
  private activeAnimationCount = 0;
  private readonly academicInteriorIsolation = new Map<THREE.Object3D, boolean>();
  private readonly exteriorHighDetailIsolation = new Map<THREE.Object3D, boolean>();
  private readonly runtimeWalkInteriorIsolation = new Map<THREE.Object3D, boolean>();
  private readonly editDistrictIsolation = new Map<THREE.Object3D, boolean>();
  private editIsolatedPackageId: string | null = null;
  private readonly authoredRuntimeInteriors: THREE.Group[] = [];
  private readonly runtimeInteriorExteriorObjects = new Map<THREE.Group, THREE.Object3D[]>();
  private readonly authoredInteriorByBuildingId = new Map<string, THREE.Group>();
  private readonly authoredInteriorComponentIds = new Map<string, Set<string>>();
  private readonly deletedAuthoredInteriorComponentIds = new Set<string>();
  private readonly runtimeInteriorLocalPoint = new THREE.Vector3();
  private readonly runtimeInteriorWorldScale = new THREE.Vector3();
  private readonly projectInteriorAssetLoader = new GLTFLoader();
  private isolatedRuntimeWalkInterior: THREE.Group | null = null;
  private readonly interiorGroups = new Map<string, THREE.Group>();
  private readonly interiorAssetIds = new Map<string, Set<string>>();
  private activeGeneratedWalkInteriorBuildingId: string | null = null;
  private readonly importPlacementMarker = createImportPlacementMarker();
  private importPlacementChoosing = false;
  private importPlacement: THREE.Vector3 | null = null;
  private selectedId: string | null = null;
  private hoveredId: string | null = null;
  private mode: ViewMode = 'explore';
  private editWorkspace: EditorWorkspace = 'landscape';
  private activeInteriorBuildingId: string | null = null;
  private interiorReturnState: InteriorReturnState | null = null;
  private suspendedWalkInteriorState: SuspendedWalkInteriorState | null = null;
  private generatedAssetSequence = 0;
  private dayTarget = 0;
  private dayMix = 0;
  private activeTimeOfDay: IslandTimeOfDay = 'noon';
  private activeWeather: WeatherMode = 'clear';
  private activeSeason: IslandSeason = 'summer';
  private environment = resolveIslandEnvironment({ season: 'summer', timeOfDay: 'noon', weather: 'clear' });
  private corporateCorePlazaLightStrength = 1;
  private graphicsQuality: GraphicsQuality = 'medium';
  private effectivePixelRatio = 1;
  private mediumPixelRatioTarget = 1;
  private adaptiveDetailPenalty = 0;
  private readonly frameTimeSamples: number[] = [];
  private readonly cpuUpdateSamples: number[] = [];
  private readonly cpuRenderSamples: number[] = [];
  private readonly gpuFrameSamples: number[] = [];
  private frameSampleWindowStartedAt = 0;
  private frameTimeP50 = 0;
  private frameTimeP95 = 0;
  private cpuUpdateP50 = 0;
  private cpuUpdateP95 = 0;
  private cpuRenderP50 = 0;
  private cpuRenderP95 = 0;
  private gpuFrameP50 = 0;
  private gpuFrameP95 = 0;
  private renderBottleneck: RenderBottleneck = 'unknown';
  private framesAbove33Percent = 0;
  private framesAbove50Percent = 0;
  private slowFrameWindowCount = 0;
  private fastFrameWindowCount = 0;
  private adaptiveCooldownUntil = 0;
  private readonly rendererName: string;
  private readonly multiDrawSupported: boolean;
  private fullIslandReadyAt = 0;
  private fullIslandSlowWindowCount = 0;
  private fullIslandHealthyWindowCount = 0;
  private fullIslandAdaptiveStage = 0;
  private fullIslandSecondaryAnimationHz = 15;
  private fullIslandPerformanceWarning: string | null = null;
  private readonly transmissionMaterialStates = new Map<THREE.MeshPhysicalMaterial, TransmissionMaterialState>();
  /**
   * Medium Full Island uses a cheaper live shading tier without touching the
   * detached authored/export authority. Assignments retain the exact runtime
   * physical materials so High, streamed mode, and Edit can restore them.
   */
  private readonly mediumFullMaterialAssignments = new Map<THREE.Mesh, MediumFullMaterialAssignment>();
  private readonly mediumFullCanonicalMaterials = new Map<string, THREE.MeshStandardMaterial>();
  private mediumFullMaterialTierActive = false;
  private mediumFullMaterialTierSkippedCustom = 0;
  /** Serialize renderer warm-up while construction continues in independent slices. */
  private gpuPackageWarmupQueue: Promise<void> = Promise.resolve();
  private fullIslandTransmissionPassActive = false;
  private readonly gl: WebGLRenderingContext | WebGL2RenderingContext;
  private readonly gpuTimerExtension: GpuTimerExtension | null;
  private readonly pendingGpuTimerQueries: PendingGpuTimerQuery[] = [];
  private gpuTimerQueryActive = false;
  private lastGpuTimerIssuedAt = Number.NEGATIVE_INFINITY;
  private webglRecoveryPhase: WebglRecoveryPhase = 'ready';
  private webglRecoveryGeneration = 0;
  private debugMode = false;
  private activeAcademicHotspot: AcademicCampusBuilding | null = null;
  private activeAcademicFountainHotspot = false;
  private activeCerebrumHotspot: CerebrumLibraryHotspot | null = null;
  private cachedCerebrumLibraryState: CerebrumLibraryState | null = null;
  private cancelScheduledCerebrumLoad: (() => void) | null = null;
  private cerebrumStreaming: CerebrumStreamingLifecycle = {
    phase: 'unloaded',
    distanceMetres: Number.POSITIVE_INFINITY,
    mounted: false,
    scheduled: false,
    lastActiveAt: 0,
    mountedAt: null,
    unloadCount: 0,
  };
  private cerebrumLibraryInspectionActive = false;
  private cerebrumLibraryPresence = false;
  private academicFountainInspectionActive = false;
  private academicFountainEnvironmentOwned = false;
  private applyingAcademicFountainEnvironment = false;
  private readonly academicAudio = new AcademicAudioController();
  private readonly precipitation: PrecipitationSystem;
  private lightningFlashTime = 0;
  private elapsed = 0;
  private lastLabelUpdateSeconds = Number.NEGATIVE_INFINITY;
  private labelRenderDirty = true;
  private readonly lastLabelCameraPosition = new THREE.Vector3(Number.NaN, Number.NaN, Number.NaN);
  private readonly lastLabelCameraQuaternion = new THREE.Quaternion(Number.NaN, Number.NaN, Number.NaN, Number.NaN);
  private readonly streamingCameraDirection = new THREE.Vector3();
  private readonly streamingFrustum = new THREE.Frustum();
  private readonly streamingProjectionView = new THREE.Matrix4();
  private readonly streamingPackageSphere = new THREE.Sphere(new THREE.Vector3(), 1);
  private lastNavigationResidencyRevision = -1;
  private readonly animationWorldPosition = new THREE.Vector3();
  private readonly targetSkyTop = new THREE.Color('#071827');
  private readonly targetSkyHorizon = new THREE.Color('#9b5f6c');
  private readonly targetSkyBottom = new THREE.Color('#1a3036');
  private readonly targetSunColor = new THREE.Color('#ffd9be');
  private readonly targetSunPosition = new THREE.Vector3();
  private readonly targetHemisphereSky = new THREE.Color('#9ecbd4');
  private readonly targetHemisphereGround = new THREE.Color('#17241f');
  private readonly targetFogColor = new THREE.Color('#102632');
  private cameraTween: CameraTween | null = null;
  private draggingGizmo = false;
  private disposed = false;
  private productionExportActive = false;
  private globalEnvironmentBatching: GlobalEnvironmentBatchingHandle | null = null;
  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, callbacks: IslandWorldCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.scene.name = 'YouTopy Lab Island Spatial Twin';
    this.scene.background = new THREE.Color('#07131b');
    this.scene.fog = new THREE.FogExp2('#102632', 0.00115 / MASTERPLAN_RESCALE);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
      // Reverse depth preserves the island's large view range without forcing
      // fragment-depth writes. Three falls back to the standard depth buffer
      // when EXT_clip_control is unavailable, retaining early-Z rejection.
      reverseDepthBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.domElement.setAttribute('aria-label', 'Editable 3D model of the YouTopy Lab Island');
    this.container.appendChild(this.renderer.domElement);
    this.gl = this.renderer.getContext();
    this.gpuTimerExtension = this.renderer.capabilities.isWebGL2
      ? this.gl.getExtension('EXT_disjoint_timer_query_webgl2') as GpuTimerExtension | null
      : null;
    this.multiDrawSupported = Boolean(this.gl.getExtension('WEBGL_multi_draw'));
    const rendererInfo = this.gl.getExtension('WEBGL_debug_renderer_info') as { UNMASKED_RENDERER_WEBGL: number } | null;
    this.rendererName = rendererInfo
      ? String(this.gl.getParameter(rendererInfo.UNMASKED_RENDERER_WEBGL))
      : `${this.renderer.capabilities.isWebGL2 ? 'WebGL 2' : 'WebGL 1'} renderer`;
    this.worldStreaming.setGpuBatchingCapabilities(this.multiDrawSupported);

    this.labelRenderer = new CSS2DRenderer();
    this.labelRenderer.domElement.className = 'label-layer';
    this.labelRenderer.domElement.setAttribute('aria-hidden', 'true');
    this.container.appendChild(this.labelRenderer.domElement);
    this.labelScene.name = 'YouTopy label presentation scene';
    this.labelScene.add(this.labelRoot);

    // The masterplan is large, but overview cameras never approach geometry closer
    // than several world units. A tighter clip range keeps flush road markings from
    // disappearing into the campus plateau because of depth-buffer precision.
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.65, 1800 * MASTERPLAN_RESCALE);
    this.camera.position.set(
      390 * MASTERPLAN_RESCALE,
      305 * MASTERPLAN_RESCALE,
      420 * MASTERPLAN_RESCALE,
    );
    this.camera.lookAt(0, 2, 0);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 2, 0);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 980 * MASTERPLAN_RESCALE;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.screenSpacePanning = false;
    this.controls.zoomToCursor = true;
    this.controls.addEventListener('start', () => {
      this.isOrbitInteracting = true;
      this.pendingHoverPoint = null;
    });
    this.controls.addEventListener('end', () => {
      this.isOrbitInteracting = false;
    });

    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.saoPass = new SAOPass(this.scene, this.camera, new THREE.Vector2(960, 540));
    this.saoPass.params.saoBias = 0.28;
    this.saoPass.params.saoIntensity = 0.075;
    this.saoPass.params.saoScale = 1.1;
    this.saoPass.params.saoKernelRadius = 22;
    this.saoPass.params.saoMinResolution = 0.001;
    this.saoPass.params.saoBlur = true;
    this.saoPass.params.saoBlurRadius = 5;
    this.saoPass.params.saoBlurStdDev = 2.2;
    this.saoPass.params.saoBlurDepthCutoff = 0.018;
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(960, 540), 0.055, 0.22, 1.08);
    this.outputPass = new OutputPass();
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.saoPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.outputPass);

    this.transformControls = new TransformControls(this.camera, this.renderer.domElement);
    const transformHelper = this.transformControls.getHelper();
    transformHelper.name = 'EDITOR__TRANSFORM_GIZMO';
    transformHelper.visible = false;
    this.scene.add(transformHelper);
    this.transformControls.setSize(0.72);
    this.transformControls.addEventListener('dragging-changed', (event: { value: unknown }) => {
      this.draggingGizmo = Boolean(event.value);
      this.controls.enabled = this.mode !== 'walk' && !this.draggingGizmo;
      if (this.draggingGizmo && this.selectedId) {
        this.saveUndoState();
        const group = this.objectGroups.get(this.selectedId);
        if (group) {
          if (!group.userData.lastSafePosition) {
            group.userData.lastSafePosition = new THREE.Vector3();
          }
          group.userData.lastSafePosition.copy(group.position);
          const definition = this.definitions.get(this.selectedId);
          group.userData.lastSafePositionValid = !definition
            || !this.intersectsEditableSibling(definition, group);
        }
      }
    });
    this.transformControls.addEventListener('objectChange', () => {
      const definition = this.getSelectedDefinition();
      if (definition) {
        this.invalidateSelectableBounds(definition.id);
        const group = this.objectGroups.get(definition.id);
        const collisionEnabled = group?.userData.collisionEnabled !== false && (definition as any).collisionEnabled !== false;

        // 1. Interior Wall Clamping
        const defAny = definition as any;
        if (group && collisionEnabled && defAny.workspace === 'interior' && this.activeInteriorBuildingId) {
          const interior = this.getEditorInterior(this.activeInteriorBuildingId);
          if (interior && (group.parent === interior || group.userData.editorFloorLocked === true)) {
            const W = Number(interior.userData.roomWidth) || 8;
            const D = Number(interior.userData.roomDepth) || 6;
            const center = interior.userData.editorRoomCenter as [number, number] | undefined;
            const centerX = Number(center?.[0] ?? 0);
            const centerZ = Number(center?.[1] ?? 0);
            const fw = defAny.footprint ? defAny.footprint[0] : 0.2;
            const fd = defAny.footprint ? defAny.footprint[1] : 0.2;
            const minX = centerX - W * 0.5 + fw * 0.5;
            const maxX = centerX + W * 0.5 - fw * 0.5;
            const minZ = centerZ - D * 0.5 + fd * 0.5;
            const maxZ = centerZ + D * 0.5 - fd * 0.5;
            group.position.x = THREE.MathUtils.clamp(group.position.x, minX, maxX);
            group.position.z = THREE.MathUtils.clamp(group.position.z, minZ, maxZ);
            if (group.userData.editorFloorLocked === true) {
              group.position.y = Number(interior.userData.editorFloorY) || 0.012;
            }
          }
        }

        // 2. Overlap collision check with other editable objects in the same root
        if (group && collisionEnabled) {
          const intersects = this.intersectsEditableSibling(definition, group);
          if (intersects && group.userData.lastSafePositionValid !== false) {
            if (group.userData.lastSafePosition) group.position.copy(group.userData.lastSafePosition);
          } else {
            if (!group.userData.lastSafePosition) group.userData.lastSafePosition = new THREE.Vector3();
            group.userData.lastSafePosition.copy(group.position);
            // A persisted/imported overlap may be moved freely until it reaches
            // a valid position; collision blocking resumes from that point.
            group.userData.lastSafePositionValid = !intersects;
          }
        }

        this.syncInteriorTransform(definition.id);
        this.refreshEntryLogisticsRoads(definition);
        const packageId = this.worldStreaming.findPackageId(group);
        if (packageId) this.worldStreaming.syncPackageRuntimeBatches(packageId);
        this.callbacks.onTransform?.(definition, this.getObjectState(definition.id)!);
        this.scheduleAutosave();
      }
      this.refreshSelectionBounds();
      this.updateLabels(true);
      this.walkController?.refreshNavigation();
    });

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const roomEnvironment = new RoomEnvironment();
    this.scene.environment = pmremGenerator.fromScene(roomEnvironment, 0.035).texture;
    roomEnvironment.dispose();
    pmremGenerator.dispose();

    this.modelRoot.name = 'LAB_ISLAND__EXPORT_ROOT';
    this.architectureRoot.name = 'COLLECTION__DISTRICT_ARCHITECTURE';
    this.landscapeRoot.name = 'COLLECTION__TERRAIN_AND_BIOMES';
    this.islandShellRoot.name = 'PRODUCTION__ISLAND_TERRAIN_AND_OCEAN';
    this.transitRoot.name = 'COLLECTION__TRANSIT_AND_BRIDGE';
    this.transitNetworkRoot.name = 'PRODUCTION__TRANSIT_AND_COASTAL_RAIL';
    this.industrialPortRoot.name = 'PRODUCTION__ALPINE_LOGISTICS_PORT';
    this.bridgeRoot.name = 'PRODUCTION__CYBER_CITY_BRIDGE';
    this.cityRoot.name = 'COLLECTION__DISTANT_CYBERPUNK_CITY';
    this.importedRoot.name = 'COLLECTION__IMPORTED_ASSETS';
    this.interiorsRoot.name = 'COLLECTION__EDITABLE_INTERIORS';
    // Terrain renders first, then flush road graphics, then buildings and
    // imported meshes so road markings never bleed through architecture.
    this.architectureRoot.renderOrder = 2;
    this.importedRoot.renderOrder = 2;
    this.presentationRoot.name = 'PRESENTATION_ONLY__DO_NOT_EXPORT';
    this.debugRoot.name = 'DEBUG__COLLISIONS_LIGHTS_AND_STATS';
    this.debugRoot.visible = false;
    this.editDistrictContextRoot.name = 'EDITOR__SELECTED_DISTRICT_WEDGE_CONTEXT';
    this.editDistrictContextRoot.visible = false;
    this.editDistrictContextRoot.userData = {
      editorOnly: true,
      exportExcluded: true,
      packageId: null,
    };
    this.labelRoot.name = 'EDITOR__LABELS';
    this.modelRoot.userData = {
      project: 'YouTopy Lab Island',
      sourceSketch: 'YT_LabIsland_Ideas1.png',
      units: '10 metres per world unit',
      coordinateSystem: 'X east, Y up, Z south',
      blenderImport: 'File > Import > glTF 2.0',
    };
    this.modelRoot.add(
      this.landscapeRoot,
      this.architectureRoot,
      this.transitRoot,
      this.cityRoot,
      this.importedRoot,
      this.interiorsRoot,
    );
    this.landscapeRoot.add(this.islandShellRoot);
    this.transitRoot.add(this.transitNetworkRoot, this.industrialPortRoot, this.bridgeRoot);
    this.presentationRoot.add(this.worldStreaming.vistaRoot, this.debugRoot, this.editDistrictContextRoot);
    this.scene.add(this.modelRoot, this.presentationRoot);

    this.precipitation = new PrecipitationSystem();
    this.syncEnvironment();
    this.ocean = createOcean();
    this.sky = createSkyDome();
    this.presentationRoot.add(this.ocean, this.sky, this.importPlacementMarker, this.precipitation.points);
    this.presentationRoot.add(this.islandCygnus.group);

    this.hemisphere = new THREE.HemisphereLight('#9ecbd4', '#17241f', 1.55);
    this.hemisphere.name = 'Blue-hour hemisphere light';
    this.scene.add(this.hemisphere);
    this.sun = new THREE.DirectionalLight('#ffd9be', 3.6);
    this.sun.name = 'Low-angle island sun';
    this.sun.position.set(-180, 310, 170).multiplyScalar(MASTERPLAN_RESCALE);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.left = -335 * MASTERPLAN_RESCALE;
    this.sun.shadow.camera.right = 335 * MASTERPLAN_RESCALE;
    this.sun.shadow.camera.top = 335 * MASTERPLAN_RESCALE;
    this.sun.shadow.camera.bottom = -335 * MASTERPLAN_RESCALE;
    this.sun.shadow.camera.near = 4;
    this.sun.shadow.camera.far = 560 * MASTERPLAN_RESCALE;
    this.sun.shadow.bias = -0.00018;
    this.scene.add(this.sun);
    const rimLight = new THREE.DirectionalLight('#5be8ff', 0.95);
    rimLight.position.set(70, 26, -62);
    rimLight.name = 'Cyber city rim light';
    this.scene.add(rimLight);
    this.worldStreaming.setGpuWarmupHandler((packageId, detailRoot, onWarmStart) => (
      this.warmPackageGpu(packageId, detailRoot, onWarmStart)
    ));

    createIslandShell(this.islandShellRoot);
    createTransitNetwork(this.transitNetworkRoot, biomes);
    createIndustrialPort(this.industrialPortRoot);
    createBridgeAndCity(this.bridgeRoot, this.cityRoot);
    // Preserve the public collection-level metadata used by diagnostics and
    // saved automation while keeping Production export components separable.
    Object.assign(
      this.transitRoot.userData,
      this.transitNetworkRoot.userData,
      this.bridgeRoot.userData,
    );
    this.createDistrictPlaceholders();
    this.globalEnvironmentBatching = batchGlobalEnvironmentGeometry([
      this.islandShellRoot,
      this.transitRoot,
    ]);
    // The pier batches its own decoration and retains its clickable surfaces.
    this.transitRoot.add(this.syntheticPierRoot);
    this.refreshAuthoredRuntimeInteriors();

    this.selectionBox = new THREE.Box3Helper(this.selectionBounds, new THREE.Color('#b7f34b'));
    this.selectionBox.name = 'EDITOR__SELECTION_BOUNDS';
    this.selectionBox.visible = false;
    this.scene.add(this.selectionBox);

    this.walkController = new WalkController({
      camera: this.camera,
      element: this.renderer.domElement,
      navigationRoot: this.modelRoot,
      navigationAuthorityRoots: () => [
        ...this.worldStreaming.getNavigationAuthorityRoots(),
        ...(this.globalEnvironmentBatching ? [this.globalEnvironmentBatching.authorityRoot] : []),
      ],
      onLockChange: (locked, dragLookActive) => this.callbacks.onWalkLockChange?.(locked, dragLookActive),
      onTurboChange: (enabled) => this.callbacks.onWalkTurboChange?.(enabled),
      onInteract: () => this.inspectFromWalkView(),
    });
    this.syncAcademicGateForTime(true);

    this.updateWorldStreaming(false, true);
    this.refreshAnimatedObjects();

    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.addEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.addEventListener('dblclick', this.onDoubleClick);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onWebglContextLost, false);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onWebglContextRestored, false);
    document.addEventListener('visibilitychange', this.onDocumentVisibilityChange);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.container);
    this.resize();
    this.updateLabels(true);
    // Do not let the first normal render synchronously compile the overview.
    void this.ready.catch(() => undefined);
    // Saved-project reconstruction can invoke UI callbacks. Defer it until the
    // constructor has returned so main.ts has assigned the public `world`
    // binding; the asynchronous path also verifies IndexedDB revisions and
    // hydrates imported binary assets before the ready state is announced.
    window.setTimeout(() => {
      void this.initializeProgressiveWorld();
    }, 0);
  }

  private createDistrictPlaceholders() {
    for (const definition of [...districts, ...biomes]) {
      const biome = biomes.some((entry) => entry.id === definition.id);
      const group = new THREE.Group();
      group.name = `PENDING__${definition.id}`;
      group.position.fromArray(definition.position);
      group.position.y += ISLAND_SURFACE_Y;
      group.userData = {
        selectableId: definition.id,
        constructionPending: true,
        authoredLocalBounds: new THREE.Box3().setFromCenterAndSize(
          new THREE.Vector3(0, definition.height / 2, 0),
          new THREE.Vector3(definition.footprint[0], definition.height, definition.footprint[1]),
        ),
      };
      this.worldStreaming.register(definition, biome ? 'biome' : 'district', group, biome ? this.landscapeRoot : this.architectureRoot);
      this.registerSelectable(definition, group, definition.height + 1, biome, definition.id !== 'synthetic-quantum-biosystems');
    }
  }

  /** Resolves when the requested package has exact authored geometry and runtime batches. */
  ensurePackageReady(id: string): Promise<void> {
    if (this.disposed) return Promise.reject(new DOMException('Island disposed', 'AbortError'));
    const definition = this.definitions.get(id);
    const packageId = definition && 'parentDistrictId' in definition ? definition.parentDistrictId ?? id : id;
    if (![...districts, ...biomes].some((entry) => entry.id === packageId)) {
      return Promise.reject(new Error(`Unknown island package: ${id}`));
    }
    if (!this.pendingConstruction.has(packageId)) return Promise.resolve();
    this.constructionRequests.add(packageId);
    return new Promise((resolve, reject) => {
      const waiters = this.packageConstructionWaiters.get(packageId) ?? [];
      waiters.push({ resolve, reject });
      this.packageConstructionWaiters.set(packageId, waiters);
    });
  }

  getLoadingSnapshot() {
    return {
      interactive: this.interactiveReady,
      ready: this.projectReady,
      completed: districts.length + biomes.length - this.pendingConstruction.size,
      total: districts.length + biomes.length,
      interactiveReadyMs: this.interactiveReadyMs,
      completeReadyMs: this.completeReadyMs,
    };
  }

  private async initializeProgressiveWorld() {
    const signal = this.constructionAbort.signal;
    try {
      // Match the first displayed scene, including its lights and geometry attributes.
      await this.performPackageGpuWarmup(this.scene);
      signal.throwIfAborted();
      this.render();
      this.interactiveReady = true;
      this.interactiveReadyMs = performance.now() - this.constructionStartedAt;
      this.renderer.setAnimationLoop(this.animate);
      this.callbacks.onInteractiveReady?.();
      await yieldBuildTask(signal);
      while (this.pendingConstruction.size) {
        const selected = this.selectedId ? this.worldStreaming.findPackageId(this.objectGroups.get(this.selectedId)) : null;
        const forward = this.camera.getWorldDirection(new THREE.Vector3());
        const candidates = [...districts, ...biomes].filter((definition) => this.pendingConstruction.has(definition.id));
        const score = (definition: DistrictDefinition | BiomeDefinition) => {
          const offset = new THREE.Vector3().fromArray(definition.position).sub(this.camera.position);
          const distance = offset.length();
          const visible = this.streamingFrustum.intersectsSphere(new THREE.Sphere(
            new THREE.Vector3().fromArray(definition.position), Math.max(...definition.footprint, definition.height),
          ));
          return (definition.id === selected ? 1e9 : 0)
            + (this.constructionRequests.has(definition.id) ? 1e8 : 0)
            + (this.mode === 'walk' && distance < 65 ? 1e7 : 0)
            + (visible ? 1e6 : 0) + offset.normalize().dot(forward) * 1000 - distance;
        };
        candidates.sort((a, b) => score(b) - score(a));
        const definition = candidates[0];
        const biome = biomes.some((entry) => entry.id === definition.id);
        const { group, labelHeight } = biome
          ? await finishBuildAsync(createBiomeModelSteps(definition as BiomeDefinition), signal)
          : await finishBuildAsync(createDistrictModelSteps(definition as DistrictDefinition), signal);
        try {
          group.traverse((child) => { if (child instanceof THREE.Group) child.renderOrder = Math.max(child.renderOrder, 2); });
          preparePackageAnimationProfile(group);
          const buildings = biome ? [] : this.prepareAuthoredExteriorBuildingIds(definition as DistrictDefinition, group);
          await this.worldStreaming.registerAsync(definition, biome ? 'biome' : 'district', group, biome ? this.landscapeRoot : this.architectureRoot, signal);
          this.configureRuntimePickingLayers(group);
          this.registerSelectable(definition, group, labelHeight, biome, definition.id !== 'synthetic-quantum-biosystems');
          if (!biome) {
            if (definition.id === 'academic-libraries-theoretical-labs') this.registerAcademicBuildingSelectables(definition as DistrictDefinition, group);
            if (definition.id === 'entry-commercial' || definition.id === 'logistics') this.registerEntryLogisticsBuildingSelectables(definition as DistrictDefinition, group);
            this.registerAuthoredExteriorBuildingSelectables(definition as DistrictDefinition, buildings);
          }
          if (definition.id === 'academic-libraries-theoretical-labs') {
            configureAcademicTreeQuality(group, this.graphicsQuality);
            const fountain = group.getObjectByName(ACADEMIC_FOUNTAIN_ROOT_NAME);
            if (fountain) configureAcademicFountainQuality(fountain, this.graphicsQuality);
          }
        } catch (error) {
          if (!group.parent) group.traverse((object) => {
            if (object instanceof THREE.Mesh) {
              object.geometry.dispose();
              (Array.isArray(object.material) ? object.material : [object.material]).forEach((material) => material.dispose());
            }
          });
          throw error;
        }
        this.pendingConstruction.delete(definition.id);
        this.constructionRequests.delete(definition.id);
        this.packageConstructionWaiters.get(definition.id)?.forEach((waiter) => waiter.resolve());
        this.packageConstructionWaiters.delete(definition.id);
        this.callbacks.onLoadingProgress?.(districts.length + biomes.length - this.pendingConstruction.size, districts.length + biomes.length);
        this.invalidateSelectableBounds(definition.id);
        this.refreshAnimatedObjects();
        this.updateLabels(true);
        this.updateWorldStreaming(false);
        await yieldBuildTask(signal);
      }
      // Rebuild the shared curb batches after all authored connector endpoints exist.
      this.globalEnvironmentBatching?.mountSources();
      this.globalEnvironmentBatching?.dispose();
      for (const scope of [this.islandShellRoot, this.transitRoot]) scope.traverse((object) => {
        if (object.userData.globalEnvironmentSource === true) {
          delete object.userData.gpuBatchSource;
          delete object.userData.globalEnvironmentSource;
        }
      });
      configureDistrictRingJunctions(this.transitNetworkRoot, districts.map((definition) => this.objectGroups.get(definition.id)!));
      this.syntheticPierRoot.removeFromParent();
      this.globalEnvironmentBatching = batchGlobalEnvironmentGeometry([this.islandShellRoot, this.transitRoot]);
      this.transitRoot.add(this.syntheticPierRoot);
      this.refreshAuthoredRuntimeInteriors();
      this.syncAcademicGateForTime(true);
      this.walkController.refreshNavigation();
      await this.initializePersistentProject();
      signal.throwIfAborted();
      this.projectReady = true;
      this.completeReadyMs = performance.now() - this.constructionStartedAt;
      this.resolveReady();
      this.callbacks.onReady?.();
      if (this.requestedMode) { const mode = this.requestedMode; this.requestedMode = null; this.setMode(mode); }
    } catch (error) {
      this.packageConstructionWaiters.forEach((waiters) => waiters.forEach((waiter) => waiter.reject(error)));
      this.packageConstructionWaiters.clear();
      this.rejectReady(error);
      if (!signal.aborted) this.callbacks.onError?.('Island preparation failed. Reload to retry; saved projects have not been replaced.', error);
    }
  }

  private createDistrictsAndBiomes() {
    districts.forEach((definition) => {
      const { group, labelHeight } = createDistrictModel(definition);
      group.traverse((child) => {
        if (child instanceof THREE.Group) child.renderOrder = Math.max(child.renderOrder, 2);
      });
      preparePackageAnimationProfile(group);
      const authoredBuildings = this.prepareAuthoredExteriorBuildingIds(definition, group);
      this.worldStreaming.register(definition, 'district', group, this.architectureRoot);
      this.configureRuntimePickingLayers(group);
      this.registerSelectable(
        definition,
        group,
        labelHeight,
        false,
        definition.id !== 'synthetic-quantum-biosystems',
      );
      if (definition.id === 'academic-libraries-theoretical-labs') {
        this.registerAcademicBuildingSelectables(definition, group);
      }
      if (definition.id === 'entry-commercial' || definition.id === 'logistics') {
        this.registerEntryLogisticsBuildingSelectables(definition, group);
      }
      this.registerAuthoredExteriorBuildingSelectables(definition, authoredBuildings);
    });
    biomes.forEach((definition) => {
      const { group, labelHeight } = createBiomeModel(definition);
      group.traverse((child) => {
        if (child instanceof THREE.Group) child.renderOrder = Math.max(child.renderOrder, 2);
      });
      preparePackageAnimationProfile(group);
      this.worldStreaming.register(definition, 'biome', group, this.landscapeRoot);
      this.configureRuntimePickingLayers(group);
      this.registerSelectable(definition, group, labelHeight, true);
    });
  }

  private discoverAuthoredExteriorBuildings(definition: DistrictDefinition, district: THREE.Group) {
    const rawCandidates: THREE.Group[] = [];
    district.traverse((object) => {
      if (!(object instanceof THREE.Group) || object === district) return;
      const metadataFacility = object.userData.exteriorProgram === true
        || object.userData.academicFacility === true
        || typeof object.userData.facilityForm === 'string'
        || (typeof object.userData.semanticName === 'string'
          && (object.userData.featureRole === 'building' || object.userData.featureRole === 'lab'));
      if (metadataFacility) rawCandidates.push(object);
    });
    if (definition.id === 'industrial-labs') {
      district.children.forEach((object) => {
        if (!(object instanceof THREE.Group) || rawCandidates.includes(object)) return;
        const bounds = new THREE.Box3().setFromObject(object, true);
        const size = bounds.getSize(new THREE.Vector3());
        let primaryObstacleMeshes = 0;
        object.traverse((child) => {
          if (child instanceof THREE.Mesh && child.userData.navObstacle === true) primaryObstacleMeshes += 1;
        });
        if (primaryObstacleMeshes > 0 && size.y >= 1.15 && Math.max(size.x, size.z) >= 1.2) rawCandidates.push(object);
      });
    }
    return rawCandidates.filter((candidate) => {
      let cursor = candidate.parent;
      while (cursor && cursor !== district) {
        if (rawCandidates.includes(cursor as THREE.Group)) return false;
        cursor = cursor.parent;
      }
      return true;
    });
  }

  private authoredBuildingSelectableId(
    definition: DistrictDefinition,
    building: THREE.Group,
    usedIds: Set<string>,
  ) {
    const academic = building.userData.academicBuildingData as AcademicCampusBuilding | undefined;
    if (academic) return academicBuildingSelectableId(academic.id);
    const buildingCode = String(building.userData.buildingCode ?? '').trim();
    if ((definition.id === 'entry-commercial' || definition.id === 'logistics') && buildingCode) {
      return entryLogisticsBuildingSelectableId(buildingCode);
    }
    const existing = String(building.userData.individualSelectableId ?? '').trim();
    if (existing && existing !== definition.id && !usedIds.has(existing)) return existing;
    const displayName = String(
      building.userData.semanticName
      ?? building.userData.displayName
      ?? building.userData.buildingName
      ?? building.name
      ?? 'building',
    );
    const base = `${definition.id}__building-${slugify(displayName) || 'facility'}`;
    let id = base;
    let suffix = 2;
    while (usedIds.has(id)) id = `${base}-${suffix++}`;
    return id;
  }

  private prepareAuthoredExteriorBuildingIds(definition: DistrictDefinition, district: THREE.Group) {
    const buildings = this.discoverAuthoredExteriorBuildings(definition, district);
    const usedIds = new Set<string>();
    buildings.forEach((building) => {
      const id = this.authoredBuildingSelectableId(definition, building, usedIds);
      usedIds.add(id);
      building.userData.selectableId = id;
      building.userData.individualSelectableId = id;
      // This survives package-wide batching after authored meshes move into the
      // detached authority root. Consumers must not need live child geometry to
      // recognize a stable authored building anchor (notably the legacy
      // Industrial campus, whose facility groups predate exteriorProgram).
      building.userData.authoredExteriorBuilding = true;
      building.userData.parentSelectableId = definition.id;
      building.userData.editable = true;
      building.userData.workspace = 'landscape';
      building.userData.collisionEnabled = building.userData.collisionEnabled !== false;
      const visit = (object: THREE.Object3D) => {
        if (object !== building && object.userData.runtimeInterior === true) return;
        if (object.userData.individualSelectableId === undefined || object.userData.individualSelectableId === definition.id) {
          object.userData.individualSelectableId = id;
        }
        if (object.userData.selectableId === undefined || object.userData.selectableId === definition.id) {
          object.userData.selectableId = id;
        }
        object.children.forEach(visit);
      };
      visit(building);
    });
    return buildings;
  }

  private registerAuthoredExteriorBuildingSelectables(
    definition: DistrictDefinition,
    buildings: THREE.Group[],
  ) {
    buildings.forEach((building) => {
      const id = String(building.userData.individualSelectableId ?? '');
      if (!id || this.definitions.has(id)) return;
      building.updateWorldMatrix(true, true);
      const size = new THREE.Box3().setFromObject(building, true).getSize(new THREE.Vector3());
      const name = String(
        building.userData.semanticName
        ?? building.userData.displayName
        ?? building.userData.buildingName
        ?? building.name,
      );
      const code = String(building.userData.buildingCode ?? '').trim();
      const authoredDefinition: AuthoredExteriorBuildingDefinition = {
        id,
        name,
        sourceLabel: `${definition.name}${code ? ` / ${code}` : ''}`,
        category: 'authored-exterior-building',
        ring: 'authored-district',
        position: [building.position.x, building.position.y, building.position.z],
        footprint: [Math.max(0.05, size.x), Math.max(0.05, size.z)],
        height: Math.max(0.05, size.y),
        archetype: String(building.userData.facilityForm ?? 'authored-research-facility'),
        accent: definition.accent,
        palette: definition.palette,
        description: String(
          building.userData.description
          ?? `${name} is a complete authored exterior facility within ${definition.name}.`,
        ),
        workspace: 'landscape',
        assetKind: 'building',
        parentDistrictId: definition.id,
        ...(code ? { buildingCode: code } : {}),
        collisionEnabled: building.userData.collisionEnabled !== false,
        // Non-Academic buildings retain the generated-interior fallback even
        // when no authored room hierarchy is mounted with the exterior.
        interiorAvailable: true,
        interactions: Array.isArray(building.userData.interactions) ? [...building.userData.interactions] : [],
      };
      this.registerSelectable(authoredDefinition, building, Math.max(size.y + 0.5, 1), false, false);
    });
  }

  private configureRuntimePickingLayers(root: THREE.Object3D) {
    root.traverse((object) => {
      if (object.userData.gpuBatchSource !== true) return;
      object.layers.disable(0);
      object.layers.enable(2);
      object.matrixAutoUpdate = false;
    });
  }

  private refreshAuthoredRuntimeInteriors() {
    this.authoredInteriorsAllExteriorState = false;
    this.clearAuthoredInteriorComponentRegistry();
    this.runtimeInteriorExteriorObjects.clear();
    this.authoredRuntimeInteriors.length = 0;
    this.authoredInteriorByBuildingId.clear();
    this.authoredInteriorComponentIds.clear();
    this.architectureRoot.traverse((object) => {
      if (object instanceof THREE.Group && object.userData.runtimeInterior === true) {
        this.authoredRuntimeInteriors.push(object);
      }
    });
    this.authoredRuntimeInteriors.forEach((interior) => {
      let host: THREE.Object3D | null = interior.parent;
      let buildingId: string | null = null;
      while (host && host !== this.architectureRoot) {
        const candidateId = host.userData.individualSelectableId ?? host.userData.selectableId;
        if (typeof candidateId === 'string') {
          const definition = this.definitions.get(candidateId);
          if (definition && (
            definition.category === 'entry-logistics-building'
            || definition.category === 'academic-building'
          )) {
            buildingId = candidateId;
            break;
          }
        }
        host = host.parent;
      }
      if (!buildingId) return;
      const exteriorObjects: THREE.Object3D[] = [];
      host?.traverse((object) => {
        if (object.userData.hideWhenRuntimeInteriorVisible === true) exteriorObjects.push(object);
      });
      this.runtimeInteriorExteriorObjects.set(interior, exteriorObjects);
      const bounds = interior.userData.runtimeInteriorBounds as {
        width?: number;
        depth?: number;
        height?: number;
        center?: [number, number];
      } | undefined;
      const footprint = (
        host?.userData.runtimeInteriorFootprint
        ?? host?.userData.footprint
      ) as [number, number] | undefined;
      const center = bounds?.center
        ?? host?.userData.runtimeInteriorCenter as [number, number] | undefined
        ?? [0, 0];
      interior.userData.buildingId = buildingId;
      interior.userData.authoredEditorInterior = true;
      interior.userData.roomWidth = Number(bounds?.width ?? footprint?.[0] ?? 8);
      interior.userData.roomDepth = Number(bounds?.depth ?? footprint?.[1] ?? 6);
      interior.userData.roomHeight = Number(
        bounds?.height
        ?? host?.userData.runtimeInteriorHeight
        ?? 3,
      );
      interior.userData.editorRoomCenter = [Number(center[0]), Number(center[1])];
      let floorY = Number.POSITIVE_INFINITY;
      interior.updateWorldMatrix(true, true);
      interior.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        if (child.userData.walkable !== true && !/(?:FLOOR|AISLE)/i.test(child.name)) return;
        const localFloor = interior.worldToLocal(child.getWorldPosition(new THREE.Vector3()));
        floorY = Math.min(floorY, localFloor.y);
      });
      interior.userData.editorFloorY = Number.isFinite(floorY) ? floorY + 0.012 : 0.012;
      this.authoredInteriorByBuildingId.set(buildingId!, interior);
      this.interiorAssetIds.set(buildingId!, this.interiorAssetIds.get(buildingId!) ?? new Set());
      this.registerAuthoredInteriorComponents(buildingId!, interior);
    });
    this.syncAuthoredRuntimeInteriorVisibility();
  }

  private clearAuthoredInteriorComponentRegistry() {
    this.authoredInteriorComponentIds.forEach((ids) => {
      ids.forEach((id) => {
        const label = this.labels.get(id);
        if (label) {
          label.anchor.removeFromParent();
          label.anchor.element.remove();
          this.labels.delete(id);
        }
        this.objectGroups.delete(id);
        this.definitions.delete(id);
        this.initialTransforms.delete(id);
      });
    });
  }

  private registerAuthoredInteriorComponents(buildingId: string, interior: THREE.Group) {
    const building = this.definitions.get(buildingId);
    if (!building) return;
    const candidates: THREE.Object3D[] = [];
    const collect = (object: THREE.Object3D) => {
      if (object.userData.authoredInteriorEditorWrapper === true) return;
      const editableName = AUTHORED_INTERIOR_EDITABLE_NAME.test(object.name)
        && !AUTHORED_INTERIOR_STRUCTURAL_NAME.test(object.name)
        && object.userData.animate === undefined;
      const containsMesh = object instanceof THREE.Mesh
        || object.children.some((child) => child instanceof THREE.Mesh || child.getObjectByProperty('isMesh', true));
      if (editableName && containsMesh) {
        candidates.push(object);
        return;
      }
      object.children.slice().forEach(collect);
    };
    interior.children.slice().forEach(collect);

    const occurrences = new Map<string, number>();
    const ids = new Set<string>();
    candidates.forEach((candidate) => {
      const parent = candidate.parent;
      if (!parent) return;
      const sourceName = candidate.name || candidate.type;
      const stableName = slugify(sourceName) || 'object';
      const occurrence = (occurrences.get(stableName) ?? 0) + 1;
      occurrences.set(stableName, occurrence);
      const id = `authored-interior-${slugify(buildingId)}-${stableName}-${occurrence}`;
      if (this.deletedAuthoredInteriorComponentIds.has(id)) {
        candidate.removeFromParent();
        return;
      }

      const siblingIndex = parent.children.indexOf(candidate);
      const wrapper = new THREE.Group();
      wrapper.name = `AUTHORED_INTERIOR_EDITABLE__${sourceName}`;
      wrapper.position.copy(candidate.position);
      wrapper.quaternion.copy(candidate.quaternion);
      wrapper.scale.copy(candidate.scale);
      wrapper.userData = {
        selectableId: id,
        editable: true,
        workspace: 'interior',
        authoredInteriorComponent: true,
        authoredInteriorEditorWrapper: true,
        parentBuildingId: buildingId,
        editorBaseScale: wrapper.scale.toArray(),
        collisionEnabled: false,
        interactions: [],
      };
      candidate.removeFromParent();
      candidate.position.set(0, 0, 0);
      candidate.quaternion.identity();
      candidate.scale.set(1, 1, 1);
      wrapper.add(candidate);
      parent.add(wrapper);
      const appendedIndex = parent.children.indexOf(wrapper);
      if (siblingIndex >= 0 && appendedIndex !== siblingIndex) {
        parent.children.splice(appendedIndex, 1);
        parent.children.splice(siblingIndex, 0, wrapper);
      }

      let collisionEnabled = false;
      let accent = building.accent;
      wrapper.traverse((child) => {
        child.userData.selectableId = id;
        if (!(child instanceof THREE.Mesh)) return;
        collisionEnabled ||= child.userData.navObstacle === true;
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        const material = materials.find((entry) => (
          entry instanceof THREE.MeshStandardMaterial
          || entry instanceof THREE.MeshPhysicalMaterial
          || entry instanceof THREE.MeshBasicMaterial
        )) as THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial | THREE.MeshBasicMaterial | undefined;
        if (material?.color) accent = `#${material.color.getHexString()}`;
      });
      wrapper.userData.collisionEnabled = collisionEnabled;
      wrapper.userData.editorFloorLocked = false;
      wrapper.updateWorldMatrix(true, true);
      const size = new THREE.Box3().setFromObject(wrapper, true).getSize(new THREE.Vector3());
      const name = authoredInteriorDisplayName(sourceName);
      const definition: AuthoredInteriorObjectDefinition = {
        id,
        name,
        sourceLabel: `${building.name} / authored interior`,
        category: 'authored-interior',
        ring: 'building-interior',
        position: [wrapper.position.x, wrapper.position.y, wrapper.position.z],
        footprint: [Math.max(size.x, 0.05), Math.max(size.z, 0.05)],
        height: Math.max(size.y, 0.05),
        archetype: 'Authored interior component',
        accent,
        palette: ['#10191b', '#74858a', '#f3efe3', accent],
        description: `Editable authored component inside ${building.name}. Its transform is shared by Edit and WALK modes.`,
        workspace: 'interior',
        assetKind: 'interior',
        parentBuildingId: buildingId,
        authoredObjectName: sourceName,
        collisionEnabled,
        interactions: [],
      };
      this.registerSelectable(definition, wrapper, Math.max(size.y + 0.25, 0.5), false, false);
      ids.add(id);
    });
    this.authoredInteriorComponentIds.set(buildingId, ids);
  }

  private getEditorInterior(buildingId: string) {
    return this.authoredInteriorByBuildingId.get(buildingId)
      ?? this.interiorGroups.get(buildingId)
      ?? null;
  }

  private getInteriorWalkSpawn(interior: THREE.Group) {
    interior.updateWorldMatrix(true, false);
    const center = interior.userData.editorRoomCenter as [number, number] | undefined;
    const centerX = Number(center?.[0] ?? 0);
    const centerZ = Number(center?.[1] ?? 0);
    const floorY = Number(interior.userData.editorFloorY) || 0.012;
    interior.getWorldScale(this.runtimeInteriorWorldScale);
    // WALK_EYE_HEIGHT is expressed in world units. Authored buildings can be
    // scaled in Edit mode, so convert it into the interior's local space
    // before localToWorld applies the host scale. Otherwise a scaled-down
    // building places the handoff camera below its finished floor and the
    // runtime interior detector immediately rejects the room.
    const localEyeHeight = WALK_EYE_HEIGHT
      / Math.max(0.001, Math.abs(this.runtimeInteriorWorldScale.y));
    return interior.localToWorld(new THREE.Vector3(
      centerX,
      floorY + localEyeHeight,
      centerZ,
    ));
  }

  private syncGeneratedWalkInteriorVisibility() {
    const buildingId = this.activeGeneratedWalkInteriorBuildingId;
    if (!buildingId) return false;
    const interior = this.interiorGroups.get(buildingId);
    if (!interior || this.mode !== 'walk') {
      if (interior?.visible) interior.visible = false;
      this.activeGeneratedWalkInteriorBuildingId = null;
      return Boolean(interior);
    }
    interior.updateWorldMatrix(true, false);
    this.runtimeInteriorLocalPoint.copy(this.camera.position);
    interior.worldToLocal(this.runtimeInteriorLocalPoint);
    const center = interior.userData.editorRoomCenter as [number, number] | undefined;
    const centerX = Number(center?.[0] ?? 0);
    const centerZ = Number(center?.[1] ?? 0);
    const width = Number(interior.userData.roomWidth) || 8;
    const depth = Number(interior.userData.roomDepth) || 6;
    const height = Number(interior.userData.roomHeight) || 3.4;
    const floorY = Number(interior.userData.editorFloorY) || 0;
    const inside = Math.abs(this.runtimeInteriorLocalPoint.x - centerX) <= width * 0.5 + 0.22
      && Math.abs(this.runtimeInteriorLocalPoint.z - centerZ) <= depth * 0.5 + 0.22
      && this.runtimeInteriorLocalPoint.y >= floorY - 0.75
      && this.runtimeInteriorLocalPoint.y <= floorY + height + 0.58;
    if (interior.visible === inside) return false;
    interior.visible = inside;
    if (!inside) this.activeGeneratedWalkInteriorBuildingId = null;
    return true;
  }

  private configureInteriorAssetBaseScale(group: THREE.Group, interior: THREE.Group) {
    const base = group.scale.clone();
    if (interior.userData.authoredEditorInterior === true) {
      interior.updateWorldMatrix(true, false);
      const inheritedScale = interior.getWorldScale(new THREE.Vector3());
      base.set(
        base.x / Math.max(0.001, inheritedScale.x),
        base.y / Math.max(0.001, inheritedScale.y),
        base.z / Math.max(0.001, inheritedScale.z),
      );
    }
    group.scale.copy(base);
    group.userData.editorBaseScale = base.toArray();
  }

  private registerAcademicBuildingSelectables(definition: DistrictDefinition, districtGroup: THREE.Group) {
    const facilities = new Map<string, THREE.Group>();
    districtGroup.traverse((object) => {
      if (!(object instanceof THREE.Group) || object.userData.academicFacility !== true) return;
      const record = object.userData.academicBuildingData as AcademicCampusBuilding | undefined;
      if (record) facilities.set(record.id, object);
    });

    ACADEMIC_CAMPUS_BUILDINGS.forEach((record) => {
      const facility = facilities.get(record.id);
      if (!facility) {
        console.warn(`Academic facility is not editable because its scene group is missing: ${record.name}`);
        return;
      }
      const selectableId = academicBuildingSelectableId(record.id);
      facility.userData.selectableId = selectableId;
      facility.userData.parentSelectableId = definition.id;
      facility.userData.editable = true;
      facility.userData.workspace = 'landscape';
      facility.userData.collisionEnabled = true;
      facility.userData.interactions ??= ['inspect entrance'];
      facility.traverse((child) => {
        child.userData.selectableId = selectableId;
      });
      const facilityDefinition = createAcademicBuildingDefinition(
        record,
        definition,
        [facility.position.x, facility.position.y, facility.position.z],
      );
      this.registerSelectable(facilityDefinition, facility, record.height + 2.5, false);
    });
  }

  private registerEntryLogisticsBuildingSelectables(definition: DistrictDefinition, districtGroup: THREE.Group) {
    const facilities = new Map<string, THREE.Group>();
    districtGroup.traverse((object) => {
      if (!(object instanceof THREE.Group) || object.userData.exteriorProgram !== true) return;
      facilities.set(String(object.userData.buildingCode), object);
    });

    ENTRY_LOGISTICS_BUILDING_PROGRAM
      .filter((record) => record.districtId === definition.id)
      .forEach((record) => {
        const facility = facilities.get(record.code);
        if (!facility) {
          console.warn(`Entry/Logistics facility is not editable because its scene group is missing: ${record.name}`);
          return;
        }
        const selectableId = entryLogisticsBuildingSelectableId(record.code);
        facility.userData.selectableId = selectableId;
        facility.userData.individualSelectableId = selectableId;
        facility.userData.parentSelectableId = definition.id;
        facility.userData.editable = true;
        facility.userData.workspace = 'landscape';
        facility.userData.collisionEnabled = true;
        facility.userData.interactions = [];
        facility.traverse((child) => {
          child.userData.selectableId = selectableId;
          child.userData.individualSelectableId = selectableId;
          child.userData.parentSelectableId = definition.id;
        });
        const facilityDefinition = createEntryLogisticsBuildingDefinition(
          record,
          definition,
          [facility.position.x, facility.position.y, facility.position.z],
        );
        this.registerSelectable(facilityDefinition, facility, record.height + 2, false);
      });

    if (definition.id !== 'entry-commercial') return;
    const poolFeature = districtGroup.getObjectByName(WELCOME_POOL_GROUP_NAME);
    if (!(poolFeature instanceof THREE.Group)) {
      console.warn('The Welcome pool is not editable because its scene group is missing.');
      return;
    }
    poolFeature.userData.selectableId = WELCOME_POOL_SELECTABLE_ID;
    poolFeature.userData.individualSelectableId = WELCOME_POOL_SELECTABLE_ID;
    poolFeature.userData.parentSelectableId = definition.id;
    poolFeature.userData.editable = true;
    poolFeature.userData.workspace = 'landscape';
    poolFeature.userData.collisionEnabled = true;
    poolFeature.userData.interactions = [];
    poolFeature.traverse((child) => {
      child.userData.selectableId = WELCOME_POOL_SELECTABLE_ID;
      child.userData.individualSelectableId = WELCOME_POOL_SELECTABLE_ID;
      child.userData.parentSelectableId = definition.id;
    });
    const poolDefinition = createWelcomePoolDefinition(
      definition,
      [poolFeature.position.x, poolFeature.position.y, poolFeature.position.z],
    );
    this.registerSelectable(poolDefinition, poolFeature, 0.46, false);
  }

  private registerSelectable(
    definition: SceneDefinition,
    group: THREE.Group,
    labelHeight: number,
    biome: boolean,
    showLabel = true,
  ) {
    const previousLabel = this.labels.get(definition.id);
    if (previousLabel) { previousLabel.anchor.removeFromParent(); previousLabel.anchor.element.remove(); this.labels.delete(definition.id); }
    this.definitions.set(definition.id, definition);
    this.objectGroups.set(definition.id, group);
    if (!this.objectVisibilityIntent.has(definition.id)) {
      this.objectVisibilityIntent.set(definition.id, group.visible ? 'visible' : 'hidden');
    }
    group.userData.displayName = definition.name;
    group.userData.displayLabel = sceneLabel(definition);
    group.userData.description = definition.description;
    this.initialTransforms.set(definition.id, {
      position: group.position.clone(),
      quaternion: group.quaternion.clone(),
      scale: group.scale.clone(),
      visible: group.visible,
      accent: definition.accent,
    });
    this.selectableBoundsCache.delete(definition.id);
    this.pickPackageBounds.delete(definition.id);
    if (!showLabel) return;
    const element = document.createElement('div');
    const individualEditable = definition.category === 'academic-building'
      || definition.category === 'entry-logistics-building'
      || definition.category === 'entry-logistics-landscape'
      || definition.category === 'authored-exterior-building';
    element.className = `district-label${biome ? ' biome-label' : ''}${individualEditable ? ' academic-building-label' : ''}`;
    element.textContent = sceneLabel(definition);
    element.dataset.labelId = definition.id;
    element.style.setProperty('--label-accent', definition.accent);
    const anchor = new CSS2DObject(element);
    anchor.name = `LABEL__${definition.id}`;
    this.labelRoot.add(anchor);
    this.labels.set(definition.id, { id: definition.id, definition, anchor, object: group, labelHeight });
    this.updateSingleLabel(this.labels.get(definition.id)!);
  }

  private updateSingleLabel(record: LabelRecord) {
    this.labelWorldPosition.set(0, record.labelHeight, 0);
    record.object.localToWorld(this.labelWorldPosition);
    record.anchor.position.copy(this.labelWorldPosition);
  }

  private updateLabels(force = false) {
    if (!force) {
      const cameraMoved = this.camera.position.distanceToSquared(this.lastLabelCameraPosition) > 0.0001
        || Math.abs(this.camera.quaternion.dot(this.lastLabelCameraQuaternion)) < 0.999999;
      if (!cameraMoved || this.elapsed - this.lastLabelUpdateSeconds < 0.05) return;
    }
    this.lastLabelUpdateSeconds = this.elapsed;
    this.lastLabelCameraPosition.copy(this.camera.position);
    this.lastLabelCameraQuaternion.copy(this.camera.quaternion);
    const selectedObject = this.selectedId ? this.objectGroups.get(this.selectedId) : null;
    const editIsolationPackageId = this.mode === 'edit'
      ? this.worldStreaming.findPackageId(selectedObject)
      : null;
    this.labels.forEach((record) => {
      if (force) this.updateSingleLabel(record);
      const element = record.anchor.element as HTMLElement;
      const recordPackageId = editIsolationPackageId
        ? this.worldStreaming.findPackageId(record.object)
        : null;
      if (
        !record.object.visible
        || (editIsolationPackageId && recordPackageId !== editIsolationPackageId)
      ) {
        if (record.lastSuppressed !== true) {
          element.classList.add('label-suppressed');
          record.lastSuppressed = true;
        }
        return;
      }
      const distance = this.camera.position.distanceTo(record.anchor.position);
      const priority =
        record.definition.id === this.selectedId ||
        (this.mode !== 'walk' && (record.definition.category === 'core' || record.definition.category === 'biome'));
      const distanceThreshold = this.mode === 'walk' ? 10 : this.mode === 'edit' ? 52 : 42;
      const individualEditable = record.definition.category === 'academic-building'
        || record.definition.category === 'entry-logistics-building'
        || record.definition.category === 'entry-logistics-landscape'
        || record.definition.category === 'authored-exterior-building';
      const visible = individualEditable
        ? this.mode === 'edit' && (priority || distance < distanceThreshold)
        : this.mode === 'plan' || priority || distance < distanceThreshold;
      const suppressed = !visible;
      if (force || record.lastSuppressed !== suppressed) {
        element.classList.toggle('label-suppressed', suppressed);
        record.lastSuppressed = suppressed;
      }
      if (force || visible) {
        const distanceOpacity = THREE.MathUtils.clamp(1.25 - distance / 150, 0.38, 1);
        const nextOpacity = record.definition.id === this.selectedId ? '1' : distanceOpacity.toFixed(2);
        if (force || record.lastOpacity !== nextOpacity) {
          element.style.opacity = nextOpacity;
          record.lastOpacity = nextOpacity;
        }
      }
    });
    this.labelRenderDirty = true;
  }

  private onPointerDown = (event: PointerEvent) => {
    this.isPointerPressed = true;
    this.pointerDown.set(event.clientX, event.clientY);
  };

  private onPointerUp = (event: PointerEvent) => {
    this.isPointerPressed = false;
    if (this.isSyntheticShoreActive()) return;
    if (this.draggingGizmo) return;
    const distance = this.pointerDown.distanceTo(new THREE.Vector2(event.clientX, event.clientY));
    if (distance > 5) return;
    if (this.importPlacementChoosing) {
      const placement = this.pickImportPlacement(event);
      if (!placement) return;
      this.importPlacementChoosing = false;
      this.importPlacement = placement.clone();
      this.updateImportPlacementMarker(placement);
      this.renderer.domElement.style.cursor = 'crosshair';
      this.callbacks.onImportPlacementChange?.('chosen', placement.toArray());
      return;
    }
    if (this.mode === 'walk') return;
    const id = this.pick(event);
    if (id === SYNTHETIC_PIER_ID && this.mode === 'explore') {
      void this.enterSyntheticShore('explore-click');
      return;
    }
    if (id) this.select(id, 'scene');
    else if (this.mode !== 'edit') this.clearSelection('scene');
  };

  private onPointerMove = (event: PointerEvent) => {
    if (this.isSyntheticShoreActive()) return;
    if (this.importPlacementChoosing) {
      const placement = this.pickImportPlacement(event);
      if (placement) this.updateImportPlacementMarker(placement);
      this.renderer.domElement.style.cursor = placement ? 'crosshair' : 'not-allowed';
      return;
    }
    if (this.mode === 'walk') {
      this.renderer.domElement.style.cursor = this.walkController.pointerControls.isLocked ? 'none' : 'crosshair';
      return;
    }
    if (this.draggingGizmo || this.isOrbitInteracting || this.isPointerPressed || event.buttons !== 0) {
      this.pendingHoverPoint = null;
      return;
    }
    this.pendingHoverPoint = { x: event.clientX, y: event.clientY };
    if (this.hoverPickFrame !== null) return;
    this.hoverPickFrame = requestAnimationFrame(() => {
      this.hoverPickFrame = null;
      const point = this.pendingHoverPoint;
      if (!point || this.disposed || this.isSyntheticShoreActive() || this.mode === 'walk' || this.draggingGizmo || this.isOrbitInteracting || this.isPointerPressed) {
        this.pendingHoverPoint = null;
        return;
      }
      const now = performance.now();
      if (now - this.lastHoverPickAt < 72) return;
      this.pendingHoverPoint = null;
      this.lastHoverPickAt = now;
      const startedAt = now;
      const id = this.pickAt(point.x, point.y);
      this.hoverPickSamples.push(performance.now() - startedAt);
      if (this.hoverPickSamples.length > 240) this.hoverPickSamples.shift();
      if (id === this.hoveredId) return;
      this.hoveredId = id;
      this.renderer.domElement.style.cursor = id ? 'pointer' : this.controls.enabled ? 'grab' : 'default';
    });
  };

  private onDoubleClick = (event: MouseEvent) => {
    if (this.isSyntheticShoreActive()) return;
    if (this.mode === 'walk') return;
    const id = this.pick(event);
    if (id) {
      this.select(id, 'scene');
      this.focus(id);
    }
  };

  private resolveGpuBatchSelectableId(intersection: THREE.Intersection<THREE.Object3D>) {
    const object = intersection.object;
    const selectableIds = object.userData.batchSelectableIds as string[] | undefined;
    const sourceIndex = intersection.batchId ?? intersection.instanceId;
    if (selectableIds && sourceIndex !== undefined && typeof selectableIds[sourceIndex] === 'string') {
      return selectableIds[sourceIndex];
    }
    const ranges = object.userData.batchTriangleRanges as Array<{
      start: number;
      end: number;
      selectableId: string;
    }> | undefined;
    if (ranges && intersection.faceIndex !== undefined) {
      return ranges.find((range) => intersection.faceIndex! >= range.start && intersection.faceIndex! < range.end)?.selectableId ?? null;
    }
    return null;
  }

  private inspectFromWalkView() {
    this.activeAcademicHotspot = null;
    this.activeAcademicFountainHotspot = false;
    this.activeCerebrumHotspot = null;
    if (!OBJECT_INTERACTIONS_ENABLED) return;
    // The main gate is a broad threshold, so requiring the centre ray to hit a
    // thin iron bar makes the advertised E interaction unreliable. At night,
    // prioritize the gate by physical proximity and operate it with one key
    // press; all other WALK interactions retain the normal inspect/menu flow.
    const academicDistrict = this.objectGroups.get('academic-libraries-theoretical-labs');
    if (this.mode === 'walk'
      && this.activeTimeOfDay === 'night'
      && academicDistrict?.userData.academicGateOpen !== true
      && this.isAcademicMainGateNearby()) {
      const result = this.performAcademicInteraction('open main gate');
      this.callbacks.onAcademicInteraction?.({ title: result.title, message: result.message });
      return;
    }
    // The plaque and spouts sit on a low, broad octagon. Treat E as a nearby
    // courtyard interaction so the user does not have to hit a thin plaque or
    // water stream with the exact centre pixel.
    if (this.mode === 'walk' && academicDistrict && this.isAcademicFountainNearby()) {
      this.activeAcademicFountainHotspot = true;
      this.select('academic-libraries-theoretical-labs', 'scene');
      return;
    }
    this.pointer.set(0, 0);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    this.raycaster.far = WALK_INSPECT_DISTANCE;
    const cerebrumRoot = this.getCerebrumLibraryRoot();
    const insideCerebrum = Boolean(
      cerebrumRoot && isPointInsideCerebrumLibrary(cerebrumRoot, this.camera.position, 'world'),
    );
    const cerebrumExteriorEnvelopePattern = /MASONRY_WALL|STEEP_SLATE_GABLE|LIMESTONE_STRING_COURSE|OPEN_STONE_DOOR_ARCH|OPEN_OAK_DOOR|LEADED_AMBER_WINDOWS|GOTHIC_BUTTRESSES|BRICK_CHIMNEYS|COLLEGIATE_TOWER|TOWER_SLATE_CAP|ASHCROFT_REFERENCE_GOTHIC_FACADE/;
    const intersections = this.raycaster.intersectObjects(
      [this.architectureRoot, this.landscapeRoot, this.importedRoot, this.interiorsRoot],
      true,
    );
    for (const intersection of intersections) {
      if (!isEffectivelyVisible(intersection.object)) continue;
      const cerebrumHotspot = resolveCerebrumLibraryHotspot(intersection.object);
      let object: THREE.Object3D | null = intersection.object;
      let academicBuilding: AcademicCampusBuilding | null = null;
      let academicFountain = false;
      let selectableId: string | null = this.resolveGpuBatchSelectableId(intersection);
      let cerebrumExteriorEnvelope = false;
      while (object) {
        if (cerebrumExteriorEnvelopePattern.test(object.name)) cerebrumExteriorEnvelope = true;
        if (object.userData.academicBuildingData) {
          academicBuilding = object.userData.academicBuildingData as AcademicCampusBuilding;
        } else if (typeof object.userData.academicHotspot === 'string') {
          academicBuilding = academicCampusBuildingById.get(object.userData.academicHotspot) ?? academicBuilding;
        }
        if (object.userData.academicFountainHotspot === true) academicFountain = true;
        if (!selectableId && typeof object.userData.selectableId === 'string') selectableId = object.userData.selectableId;
        object = object.parent;
      }
      if (selectableId) {
        if (cerebrumHotspot) {
          this.activeCerebrumHotspot = cerebrumHotspot;
          this.activeAcademicHotspot = academicCampusBuildingById.get('ashcroft-grand-library') ?? academicBuilding;
          this.select(academicBuildingSelectableId('ashcroft-grand-library'), 'scene');
          return;
        }
        // The legacy exterior facade overlaps the authored walkable volume in
        // a few places. From inside Cerebrum, skip only those envelope hits so
        // the next interior hotspot can resolve; authored interior walls still
        // stop inspection and prevent through-wall interactions.
        if (insideCerebrum && cerebrumExteriorEnvelope) continue;
        this.activeAcademicHotspot = academicBuilding;
        this.activeAcademicFountainHotspot = academicFountain;
        // Academic facilities are individual editor targets, but WALK entrance
        // inspection is still coordinated by the district interaction menu so
        // plaques, histories, the gate, chapel bell, and campus map retain the
        // established context-sensitive flow.
        this.select(academicBuilding ? 'academic-libraries-theoretical-labs' : selectableId, 'scene');
        return;
      }
    }
  }

  private getPointerPickTargets() {
    const targets: THREE.Object3D[] = [];
    if (this.importedRoot.visible && this.importedRoot.children.length > 0) targets.push(this.importedRoot);
    if (this.interiorsRoot.visible && this.interiorsRoot.children.length > 0) targets.push(this.interiorsRoot);
    if (this.worldStreaming.vistaRoot.visible && !this.worldStreaming.isFullIslandDetail()) {
      targets.push(this.worldStreaming.vistaRoot);
    }
    if (this.syntheticPierRoot.visible) targets.push(this.syntheticPierRoot);
    [...districts, ...biomes].forEach((definition) => {
      const group = this.objectGroups.get(definition.id);
      if (!group || !isEffectivelyVisible(group)) return;
      let bounds = this.pickPackageBounds.get(definition.id);
      if (!bounds) {
        const selectableBounds = this.getSelectableBounds(definition.id);
        if (!selectableBounds) return;
        bounds = selectableBounds.clone().expandByScalar(0.35);
        this.pickPackageBounds.set(definition.id, bounds);
      }
      if (this.raycaster.ray.intersectsBox(bounds)) targets.push(group);
    });
    return targets;
  }

  private pickAt(clientX: number, clientY: number) {
    this.activeAcademicHotspot = null;
    this.activeAcademicFountainHotspot = false;
    this.activeCerebrumHotspot = null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.far = Infinity;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const intersections = this.raycaster.intersectObjects(this.getPointerPickTargets(), true);
    for (const intersection of intersections) {
      if (!isEffectivelyVisible(intersection.object)) continue;
      let object: THREE.Object3D | null = intersection.object;
      let academicBuilding: AcademicCampusBuilding | null = null;
      let academicFountain = false;
      let selectableId: string | null = this.resolveGpuBatchSelectableId(intersection);
      while (object) {
        if (object.userData.academicBuildingData) {
          academicBuilding = object.userData.academicBuildingData as AcademicCampusBuilding;
        } else if (typeof object.userData.academicHotspot === 'string') {
          academicBuilding = academicCampusBuildingById.get(object.userData.academicHotspot) ?? academicBuilding;
        }
        if (object.userData.academicFountainHotspot === true) academicFountain = true;
        if (!selectableId && typeof object.userData.selectableId === 'string') selectableId = object.userData.selectableId;
        object = object.parent;
      }
      if (selectableId) {
        this.activeAcademicHotspot = academicBuilding;
        this.activeAcademicFountainHotspot = academicFountain;
        return selectableId;
      }
    }
    return null;
  }

  private pick(event: MouseEvent | PointerEvent) {
    return this.pickAt(event.clientX, event.clientY);
  }

  private pickImportPlacement(event: MouseEvent | PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.far = Infinity;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const intersections = this.raycaster.intersectObjects(
      [this.transitRoot, this.architectureRoot, this.landscapeRoot],
      true,
    );
    const surface = intersections.find(
      (intersection) => isEffectivelyVisible(intersection.object) && intersection.object.userData.walkable,
    );
    if (surface) return surface.point;
    const islandPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -ISLAND_SURFACE_Y);
    const fallback = this.raycaster.ray.intersectPlane(islandPlane, new THREE.Vector3());
    return fallback && isInsideIslandFootprint(fallback.x, fallback.z) ? fallback : null;
  }

  private updateImportPlacementMarker(position: THREE.Vector3) {
    this.importPlacementMarker.position.copy(position);
    this.importPlacementMarker.position.y += 0.08;
    this.importPlacementMarker.visible = true;
  }

  private getCerebrumLibraryHost() {
    return this.objectGroups.get(academicBuildingSelectableId('ashcroft-grand-library')) ?? null;
  }

  private getCerebrumStreamingConfig(): CerebrumStreamingConfig | null {
    const value = this.getCerebrumLibraryHost()?.userData.cerebrumStreamingConfig as
      | Partial<CerebrumStreamingConfig>
      | undefined;
    if (!value) return null;
    return {
      ...value,
      selectableId: value.selectableId ?? academicBuildingSelectableId('ashcroft-grand-library'),
      width: Number(value.width) || 10.8,
      depth: Number(value.depth) || 7.2,
      quality: value.quality === 'low' || value.quality === 'medium' || value.quality === 'high'
        ? value.quality
        : this.graphicsQuality,
      muted: true,
      hideLegacyShell: value.hideLegacyShell !== false,
      preloadDistanceMetres: Number(value.preloadDistanceMetres) || 60,
      unloadDistanceMetres: Number(value.unloadDistanceMetres) || 90,
      retentionSeconds: Number(value.retentionSeconds) || 15,
    };
  }

  private getCerebrumEntranceWorldPosition(target = new THREE.Vector3()) {
    const host = this.getCerebrumLibraryHost();
    const config = this.getCerebrumStreamingConfig();
    if (!host || !config) return null;
    host.updateWorldMatrix(true, false);
    return target.set(0, 0.18, (config.depth ?? 7.2) * 0.5 + 0.2).applyMatrix4(host.matrixWorld);
  }

  private isCameraInsideBuildingHost(
    host: THREE.Object3D,
    width: number,
    depth: number,
    height: number,
    center: readonly [number, number] = [0, 0],
    floorY = 0,
  ) {
    host.updateWorldMatrix(true, false);
    this.runtimeInteriorLocalPoint.copy(this.camera.position);
    host.worldToLocal(this.runtimeInteriorLocalPoint);
    host.getWorldScale(this.runtimeInteriorWorldScale);
    const localEyeHeight = WALK_EYE_HEIGHT
      / Math.max(0.001, Math.abs(this.runtimeInteriorWorldScale.y));
    const localFeetY = this.runtimeInteriorLocalPoint.y - localEyeHeight;
    return Math.abs(this.runtimeInteriorLocalPoint.x - center[0]) <= width * 0.5 + 0.12
      && Math.abs(this.runtimeInteriorLocalPoint.z - center[1]) <= depth * 0.5 + 0.12
      && localFeetY >= floorY - 0.12
      && this.runtimeInteriorLocalPoint.y <= height + 0.58;
  }

  private isCameraInsideCerebrumHost() {
    const host = this.getCerebrumLibraryHost();
    const config = this.getCerebrumStreamingConfig();
    if (!host || !config || this.mode !== 'walk') return false;
    return this.isCameraInsideBuildingHost(host, config.width ?? 10.8, config.depth ?? 7.2, 1.38);
  }

  private ensureProjectInteriorAssets(interior: THREE.Group) {
    const anchors: THREE.Object3D[] = [];
    interior.traverse((object) => {
      if (
        typeof object.userData.projectAssetUrl === 'string'
        && object.userData.projectAssetState !== 'loading'
        && object.userData.projectAssetState !== 'loaded'
      ) {
        anchors.push(object);
      }
    });
    anchors.forEach((anchor) => {
      const assetUrl = String(anchor.userData.projectAssetUrl);
      const target = anchor.userData.projectAssetTargetSize as readonly number[] | undefined;
      const targetSize = new THREE.Vector3(
        Math.max(0.01, Number(target?.[0]) || 1),
        Math.max(0.01, Number(target?.[1]) || 1),
        Math.max(0.01, Number(target?.[2]) || 1),
      );
      anchor.userData.projectAssetState = 'loading';
      this.projectInteriorAssetLoader.loadAsync(assetUrl).then((result) => {
        // A Save/Refresh can rebuild the authored district while this 26.7 MB
        // request is in flight. Only attach to the still-current scene branch.
        if (this.modelRoot.getObjectById(anchor.id) !== anchor) return;
        const model = result.scene;
        model.name = 'ENTRY__E2__LIVING_INDEX_PERSISTENT_GLB_GARDEN_MODEL';
        model.updateWorldMatrix(true, true);
        const originalBounds = new THREE.Box3().setFromObject(model, true);
        const originalSize = originalBounds.getSize(new THREE.Vector3());
        if (originalBounds.isEmpty() || Math.max(originalSize.x, originalSize.y, originalSize.z) <= 0) {
          throw new Error(`Project interior asset has empty bounds: ${assetUrl}`);
        }

        // The Living Index is a long north/south case. Rotate an east/west
        // authored source before fitting so it occupies the intended 22 m
        // garden length instead of being shrunk to the narrow case width.
        const rotatedToGardenAxis = originalSize.x > originalSize.z;
        if (rotatedToGardenAxis) model.rotation.y += Math.PI * 0.5;
        model.updateWorldMatrix(true, true);
        let fittedBounds = new THREE.Box3().setFromObject(model, true);
        const orientedSize = fittedBounds.getSize(new THREE.Vector3());
        const fitScale = new THREE.Vector3(
          targetSize.x / Math.max(0.001, orientedSize.x),
          targetSize.y / Math.max(0.001, orientedSize.y),
          targetSize.z / Math.max(0.001, orientedSize.z),
        );
        model.scale.multiply(fitScale);
        model.updateWorldMatrix(true, true);
        fittedBounds = new THREE.Box3().setFromObject(model, true);
        const fittedCenter = fittedBounds.getCenter(new THREE.Vector3());
        model.position.x -= fittedCenter.x;
        model.position.y -= fittedBounds.min.y;
        model.position.z -= fittedCenter.z;

        let meshCount = 0;
        let materialCount = 0;
        const materials = new Set<THREE.Material>();
        const selectableId = anchor.userData.selectableId as string | undefined;
        model.traverse((object) => {
          if (selectableId) object.userData.selectableId = selectableId;
          object.userData.navObstacle = false;
          object.userData.walkable = false;
          if (!(object instanceof THREE.Mesh)) return;
          meshCount += 1;
          object.castShadow = false;
          object.receiveShadow = true;
          const entries = Array.isArray(object.material) ? object.material : [object.material];
          entries.forEach((entry) => materials.add(entry));
        });
        materialCount = materials.size;
        anchor.add(model);
        anchor.updateWorldMatrix(true, true);
        const finalSize = new THREE.Box3().setFromObject(model, true).getSize(new THREE.Vector3());

        const fallbackName = String(anchor.userData.projectAssetFallbackGroupName ?? '');
        const fallback = fallbackName ? interior.getObjectByName(fallbackName) : null;
        fallback?.traverse((object) => {
          if (object.userData.projectAssetFallback === true) object.visible = false;
        });
        anchor.userData.projectAssetState = 'loaded';
        anchor.userData.projectAssetLoaded = true;
        anchor.userData.projectAssetFallbackHidden = Boolean(fallback);
        anchor.userData.projectAssetRotatedToGardenAxis = rotatedToGardenAxis;
        anchor.userData.projectAssetSourceSize = originalSize.toArray();
        anchor.userData.projectAssetFittedSize = finalSize.toArray();
        anchor.userData.projectAssetFitScale = fitScale.toArray();
        anchor.userData.projectAssetMeshCount = meshCount;
        anchor.userData.projectAssetMaterialCount = materialCount;
        anchor.userData.projectAssetLoadedAt = new Date().toISOString();
        interior.userData.projectInteriorAssetCount = Number(interior.userData.projectInteriorAssetCount ?? 0) + 1;
        interior.userData.projectInteriorAssetsLoaded = true;
        this.refreshSelectionBounds();
        this.walkController.refreshNavigation();
      }).catch((error: unknown) => {
        anchor.userData.projectAssetState = 'failed';
        anchor.userData.projectAssetError = error instanceof Error ? error.message : String(error);
        // Retain the procedural garden fallback if the project asset cannot be
        // reached; the Hall stays usable and can retry on the next rebuild.
        console.warn(`Unable to load project interior asset ${assetUrl}`, error);
      });
    });
  }

  private syncAuthoredRuntimeInteriorVisibility() {
    const canRenderAnyInterior = this.mode === 'walk'
      || (this.mode === 'edit' && this.activeInteriorBuildingId !== null);
    if (!canRenderAnyInterior && this.authoredInteriorsAllExteriorState && !this.isolatedRuntimeWalkInterior) {
      return false;
    }
    let changed = false;
    let isolationTarget: THREE.Group | null = null;
    let anyRendered = false;
    this.authoredRuntimeInteriors.forEach((interior) => {
      const host = interior.parent;
      const isolatedBounds = interior.userData.runtimeInteriorBounds as {
        width: number;
        depth: number;
        height: number;
        center: [number, number];
      } | undefined;
      const footprint = isolatedBounds
        ? [isolatedBounds.width, isolatedBounds.depth] as [number, number]
        : host?.userData.footprint as [number, number] | undefined;
      const record = host?.userData.academicBuildingData as AcademicCampusBuilding | undefined;
      const interiorCenter = isolatedBounds?.center
        ?? host?.userData.runtimeInteriorCenter as [number, number] | undefined;
      const interiorHeight = isolatedBounds?.height
        ?? (
          Number(host?.userData.runtimeInteriorHeight)
          || Number(record?.height)
          || 2.4
        );
      const interiorFloorY = Number(interior.userData.editorFloorY) || 0;
      const editingThisInterior = this.mode === 'edit'
        && this.activeInteriorBuildingId !== null
        && this.authoredInteriorByBuildingId.get(this.activeInteriorBuildingId) === interior;
      const shouldRender = editingThisInterior || Boolean(
        this.mode === 'walk'
          && host
          && footprint
          && this.isCameraInsideBuildingHost(
            host,
            footprint[0],
            footprint[1],
            interiorHeight,
            interiorCenter,
            interiorFloorY,
          ),
      );
      if (shouldRender) anyRendered = true;
      if (interior.visible !== shouldRender) {
        interior.visible = shouldRender;
        changed = true;
      }
      if (shouldRender) this.ensureProjectInteriorAssets(interior);
      if (this.mode === 'walk' && shouldRender && interior.userData.isolatedWalkInterior === true) {
        isolationTarget = interior;
      }
      this.runtimeInteriorExteriorObjects.get(interior)?.forEach((object) => {
        const shouldShowExteriorObject = !shouldRender;
        if (object.visible === shouldShowExteriorObject) return;
        object.visible = shouldShowExteriorObject;
        changed = true;
      });
    });
    if (isolationTarget) {
      changed = this.isolateRuntimeWalkInterior(isolationTarget) || changed;
    } else {
      changed = this.restoreRuntimeWalkInteriorIsolation() || changed;
    }
    this.authoredInteriorsAllExteriorState = !anyRendered && !this.isolatedRuntimeWalkInterior;
    return changed;
  }

  private hideForRuntimeWalkInterior(object: THREE.Object3D) {
    if (!this.runtimeWalkInteriorIsolation.has(object)) {
      this.runtimeWalkInteriorIsolation.set(object, object.visible);
    }
    if (!object.visible) return false;
    object.visible = false;
    return true;
  }

  private isolateRuntimeWalkInterior(interior: THREE.Group) {
    let changed = false;
    if (this.isolatedRuntimeWalkInterior && this.isolatedRuntimeWalkInterior !== interior) {
      changed = this.restoreRuntimeWalkInteriorIsolation() || changed;
    }
    if (this.isolatedRuntimeWalkInterior !== interior) {
      let branch: THREE.Object3D = interior;
      while (branch.parent && branch.parent !== this.scene) {
        const parent = branch.parent;
        parent.children.forEach((sibling) => {
          if (sibling !== branch) changed = this.hideForRuntimeWalkInterior(sibling) || changed;
        });
        branch = parent;
        if (parent === this.modelRoot) break;
      }
      changed = this.hideForRuntimeWalkInterior(this.presentationRoot) || changed;
      changed = this.hideForRuntimeWalkInterior(this.labelRoot) || changed;
      this.isolatedRuntimeWalkInterior = interior;
      interior.userData.exteriorIsolationActive = true;
    }
    changed = this.enforceRuntimeWalkInteriorIsolation() || changed;
    return changed;
  }

  private enforceRuntimeWalkInteriorIsolation() {
    if (!this.isolatedRuntimeWalkInterior) return false;
    let changed = false;
    this.runtimeWalkInteriorIsolation.forEach((_visible, object) => {
      if (!object.visible) return;
      object.visible = false;
      changed = true;
    });
    return changed;
  }

  private restoreRuntimeWalkInteriorIsolation() {
    if (!this.isolatedRuntimeWalkInterior && this.runtimeWalkInteriorIsolation.size === 0) return false;
    let changed = false;
    this.runtimeWalkInteriorIsolation.forEach((visible, object) => {
      if (object.visible === visible) return;
      object.visible = visible;
      changed = true;
    });
    if (this.isolatedRuntimeWalkInterior) {
      this.isolatedRuntimeWalkInterior.userData.exteriorIsolationActive = false;
    }
    this.runtimeWalkInteriorIsolation.clear();
    this.isolatedRuntimeWalkInterior = null;
    return changed;
  }

  private cloneCerebrumState(state: CerebrumLibraryState): CerebrumLibraryState {
    return {
      ...state,
      doors: { ...state.doors },
      drawers: { ...state.drawers },
      lamps: { ...state.lamps },
    };
  }

  private ensureCerebrumLibraryMounted(reason: 'proximity' | 'walk' | 'orbit' | 'interaction' | 'editing') {
    const existing = this.getCerebrumLibraryRoot();
    if (existing) {
      this.cerebrumStreaming.mounted = true;
      this.cerebrumStreaming.scheduled = false;
      this.cerebrumStreaming.phase = this.cerebrumLibraryPresence || this.cerebrumLibraryInspectionActive
        ? 'active'
        : 'loaded';
      return existing;
    }
    const host = this.getCerebrumLibraryHost();
    const config = this.getCerebrumStreamingConfig();
    if (!host || !config) return null;
    this.cancelScheduledCerebrumLoad?.();
    this.cancelScheduledCerebrumLoad = null;
    this.cerebrumStreaming.scheduled = false;

    const root = createCerebrumLibraryInterior(host, {
      selectableId: config.selectableId,
      width: config.width,
      depth: config.depth,
      quality: this.graphicsQuality,
      muted: true,
      hideLegacyShell: config.hideLegacyShell,
    });
    root.visible = this.productionExportActive || (reason === 'walk' && this.isCameraInsideCerebrumHost());
    root.userData.streamingPackage = 'cerebrum-externum';
    root.userData.streamingLoadReason = reason;
    root.userData.streamingLoadedAt = this.elapsed;
    if (this.cachedCerebrumLibraryState) {
      restoreCerebrumLibraryState(root, this.cachedCerebrumLibraryState);
    }
    configureCerebrumLibraryQuality(root, this.graphicsQuality);
    setCerebrumLibraryMuted(root, true);
    const mountedState = getCerebrumLibraryState(root);
    if (mountedState) this.cachedCerebrumLibraryState = this.cloneCerebrumState(mountedState);
    this.cerebrumStreaming = {
      ...this.cerebrumStreaming,
      phase: reason === 'walk' || reason === 'orbit' ? 'active' : 'loaded',
      mounted: true,
      scheduled: false,
      mountedAt: this.elapsed,
    };
    this.refreshAnimatedObjects();
    this.walkController?.refreshNavigation();
    return root;
  }

  private scheduleCerebrumLibraryLoad() {
    if (this.cancelScheduledCerebrumLoad || this.getCerebrumLibraryRoot()) return;
    this.cerebrumStreaming.phase = 'preloading';
    this.cerebrumStreaming.scheduled = true;
    let cancelled = false;
    const load = () => {
      if (cancelled) return;
      this.cancelScheduledCerebrumLoad = null;
      this.cerebrumStreaming.scheduled = false;
      const config = this.getCerebrumStreamingConfig();
      if (config && this.cerebrumStreaming.distanceMetres <= config.unloadDistanceMetres) {
        this.ensureCerebrumLibraryMounted('proximity');
      } else {
        this.cerebrumStreaming.phase = 'unloaded';
      }
    };
    if ('requestIdleCallback' in window) {
      const handle = window.requestIdleCallback(load, { timeout: 650 });
      this.cancelScheduledCerebrumLoad = () => {
        cancelled = true;
        window.cancelIdleCallback(handle);
        this.cancelScheduledCerebrumLoad = null;
        this.cerebrumStreaming.scheduled = false;
      };
    } else {
      const handle = globalThis.setTimeout(load, 0);
      this.cancelScheduledCerebrumLoad = () => {
        cancelled = true;
        globalThis.clearTimeout(handle);
        this.cancelScheduledCerebrumLoad = null;
        this.cerebrumStreaming.scheduled = false;
      };
    }
  }

  private unmountCerebrumLibrary() {
    const root = this.getCerebrumLibraryRoot();
    if (!root || this.cerebrumLibraryPresence || this.cerebrumLibraryInspectionActive) return false;
    const state = getCerebrumLibraryState(root);
    if (state) this.cachedCerebrumLibraryState = this.cloneCerebrumState(state);
    this.activeCerebrumHotspot = null;
    disposeCerebrumLibrary(root);
    this.cerebrumStreaming = {
      ...this.cerebrumStreaming,
      phase: 'unloaded',
      mounted: false,
      scheduled: false,
      mountedAt: null,
      unloadCount: this.cerebrumStreaming.unloadCount + 1,
    };
    this.restoreAcademicExteriorAfterInterior();
    this.refreshAnimatedObjects();
    this.walkController.refreshNavigation();
    this.callbacks.onCerebrumPresenceChange?.(false);
    return true;
  }

  private updateCerebrumStreamingLifecycle() {
    const entrance = this.getCerebrumEntranceWorldPosition(this.cerebrumEntranceScratch);
    const config = this.getCerebrumStreamingConfig();
    if (!entrance || !config) return;
    this.cerebrumStreaming.distanceMetres = this.camera.position.distanceTo(entrance) * 10;
    this.cancelScheduledCerebrumLoad?.();
    this.cancelScheduledCerebrumLoad = null;
    this.cerebrumStreaming.scheduled = false;

    const shouldRenderInterior = this.isCameraInsideCerebrumHost();
    let root = this.getCerebrumLibraryRoot();
    if (!root && shouldRenderInterior) root = this.ensureCerebrumLibraryMounted('walk');
    if (!root) {
      this.cerebrumStreaming.phase = 'unloaded';
      this.cerebrumStreaming.mounted = false;
      return;
    }

    // Export may mount the complete package off-screen. Runtime rendering is
    // stricter: the authored interior is visible only after the walker has
    // crossed the building envelope.
    root.visible = this.productionExportActive || shouldRenderInterior;
    this.cerebrumStreaming.mounted = true;
    if (this.productionExportActive) {
      this.cerebrumStreaming.phase = 'loaded';
      return;
    }
    if (shouldRenderInterior) {
      this.cerebrumStreaming.phase = 'active';
      this.cerebrumStreaming.lastActiveAt = this.elapsed;
      return;
    }

    this.cerebrumLibraryPresence = false;
    this.cerebrumLibraryInspectionActive = false;
    this.unmountCerebrumLibrary();
  }

  private isolateAcademicExteriorForInterior() {
    if (this.academicInteriorIsolation.size) return false;
    const district = this.objectGroups.get('academic-libraries-theoretical-labs');
    const libraryHost = this.getCerebrumLibraryHost();
    if (!district || !libraryHost) return false;
    const retainedPath = new Set<THREE.Object3D>();
    let cursor: THREE.Object3D | null = libraryHost;
    while (cursor && cursor !== district) {
      retainedPath.add(cursor);
      cursor = cursor.parent;
    }
    retainedPath.add(district);

    const isolate = (parent: THREE.Object3D) => {
      if (parent === libraryHost) return;
      parent.children.forEach((child) => {
        if (retainedPath.has(child)) isolate(child);
        else {
          this.academicInteriorIsolation.set(child, child.visible);
          child.visible = false;
        }
      });
    };
    isolate(district);
    return this.academicInteriorIsolation.size > 0;
  }

  private restoreAcademicExteriorAfterInterior() {
    if (!this.academicInteriorIsolation.size) return false;
    this.academicInteriorIsolation.forEach((visible, object) => {
      object.visible = visible;
    });
    this.academicInteriorIsolation.clear();
    return true;
  }

  private isolateExteriorHighDetailRoots() {
    if (this.exteriorHighDetailIsolation.size) return false;
    [this.landscapeRoot, this.transitRoot, this.cityRoot, this.importedRoot, this.interiorsRoot]
      .forEach((root) => {
        this.exteriorHighDetailIsolation.set(root, root.visible);
        root.visible = false;
      });
    return true;
  }

  private restoreExteriorHighDetailRoots() {
    if (!this.exteriorHighDetailIsolation.size) return false;
    this.exteriorHighDetailIsolation.forEach((visible, root) => {
      root.visible = visible;
    });
    this.exteriorHighDetailIsolation.clear();
    return true;
  }

  private getSelectedEditPackageId() {
    if (this.mode !== 'edit' || this.activeInteriorBuildingId || !this.selectedId) return null;
    return this.worldStreaming.findPackageId(this.objectGroups.get(this.selectedId));
  }

  private clearEditDistrictContext() {
    const changed = this.editDistrictContextRoot.visible || this.editDistrictContextRoot.children.length > 0;
    this.editDistrictContextRoot.traverse((object) => {
      if (!(object instanceof THREE.Mesh || object instanceof THREE.Line)) return;
      object.geometry.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => material.dispose());
    });
    this.editDistrictContextRoot.clear();
    this.editDistrictContextRoot.visible = false;
    this.editDistrictContextRoot.userData = {
      editorOnly: true,
      exportExcluded: true,
      packageId: null,
    };
    return changed;
  }

  private syncEditDistrictContext(packageId: string) {
    const definition = districts.find((candidate) => candidate.id === packageId);
    const sector = definition?.sector;
    if (!definition || !sector) return this.clearEditDistrictContext();
    if (
      this.editDistrictContextRoot.visible
      && this.editDistrictContextRoot.userData.packageId === packageId
      && this.editDistrictContextRoot.children.length === 2
    ) return false;

    this.clearEditDistrictContext();
    const angleSpan = sector.endAngle - sector.startAngle;
    const arcSegments = Math.max(24, Math.ceil(Math.abs(angleSpan) * 72));
    const surfaceGeometry = new THREE.RingGeometry(
      sector.innerRadius,
      sector.outerRadius,
      arcSegments,
      1,
      sector.startAngle,
      angleSpan,
    );
    surfaceGeometry.rotateX(Math.PI * 0.5);
    const surface = new THREE.Mesh(
      surfaceGeometry,
      new THREE.MeshBasicMaterial({
        color: '#637f84',
        side: THREE.DoubleSide,
        depthTest: true,
        depthWrite: true,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      }),
    );
    surface.name = `EDITOR__${packageId.toUpperCase().replaceAll('-', '_')}__COMPLETE_WEDGE_SURFACE`;
    surface.position.y = ISLAND_SURFACE_Y + 0.002;
    surface.renderOrder = -10;
    surface.userData = {
      editorOnly: true,
      exportExcluded: true,
      editDistrictWedgeSurface: true,
      packageId,
      walkable: false,
      navObstacle: false,
    };

    const boundaryPoints: THREE.Vector3[] = [];
    const point = (radius: number, angle: number) => new THREE.Vector3(
      Math.cos(angle) * radius,
      ISLAND_SURFACE_Y + 0.018,
      Math.sin(angle) * radius,
    );
    boundaryPoints.push(point(sector.innerRadius, sector.startAngle));
    boundaryPoints.push(point(sector.outerRadius, sector.startAngle));
    for (let index = 1; index <= arcSegments; index += 1) {
      boundaryPoints.push(point(
        sector.outerRadius,
        THREE.MathUtils.lerp(sector.startAngle, sector.endAngle, index / arcSegments),
      ));
    }
    boundaryPoints.push(point(sector.innerRadius, sector.endAngle));
    for (let index = arcSegments - 1; index >= 0; index -= 1) {
      boundaryPoints.push(point(
        sector.innerRadius,
        THREE.MathUtils.lerp(sector.startAngle, sector.endAngle, index / arcSegments),
      ));
    }
    const boundary = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(boundaryPoints),
      new THREE.LineBasicMaterial({
        color: definition.accent,
        transparent: true,
        opacity: 0.96,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    boundary.name = `EDITOR__${packageId.toUpperCase().replaceAll('-', '_')}__COMPLETE_WEDGE_BOUNDARY`;
    boundary.renderOrder = 200;
    boundary.userData = {
      editorOnly: true,
      exportExcluded: true,
      editDistrictWedgeBoundary: true,
      packageId,
    };

    this.editDistrictContextRoot.add(surface, boundary);
    this.editDistrictContextRoot.visible = true;
    this.editDistrictContextRoot.userData = {
      editorOnly: true,
      exportExcluded: true,
      packageId,
      innerRadius: sector.innerRadius,
      outerRadius: sector.outerRadius,
      startAngle: sector.startAngle,
      endAngle: sector.endAngle,
      boundaryModel: 'complete annular district wedge',
    };
    return true;
  }

  private applyEditDistrictIsolation() {
    const packageId = this.getSelectedEditPackageId();
    if (!packageId) return this.restoreEditDistrictIsolation();
    let changed = false;
    if (!this.editDistrictIsolation.size) {
      // Package envelopes are isolated by WorldStreamingManager. These are
      // the remaining global exterior layers which otherwise dominate Edit
      // traversal and obscure the district being authored.
      [
        this.islandShellRoot,
        this.transitRoot,
        this.cityRoot,
        this.importedRoot,
        this.interiorsRoot,
        this.ocean,
      ].forEach((object) => {
        this.editDistrictIsolation.set(object, object.visible);
        object.visible = false;
      });
      changed = true;
    }
    this.precipitation.points.visible = false;
    changed ||= this.editIsolatedPackageId !== packageId;
    this.editIsolatedPackageId = packageId;
    changed ||= this.syncEditDistrictContext(packageId);
    return changed;
  }

  private restoreEditDistrictIsolation() {
    const contextChanged = this.clearEditDistrictContext();
    if (!this.editDistrictIsolation.size && !this.editIsolatedPackageId) return contextChanged;
    this.editDistrictIsolation.forEach((visible, object) => {
      object.visible = visible;
    });
    this.editDistrictIsolation.clear();
    this.editIsolatedPackageId = null;
    this.precipitation.points.visible = this.environment.precipitation !== 'none';
    return true;
  }

  private updateWorldStreaming(interiorActive: boolean, force = false) {
    // Medium's local amber pools do not need a second shadow-map render of the
    // entire authored library. High retains the optional shadow treatment;
    // exterior Medium keeps the established global policy.
    this.renderer.shadowMap.enabled = interiorActive
      ? this.graphicsQuality === 'high'
      : this.graphicsQuality !== 'low';
    const selectedObject = this.selectedId ? this.objectGroups.get(this.selectedId) : null;
    const selectedPackageId = this.worldStreaming.findPackageId(selectedObject);
    const occupiedInteriorBuildingId = this.getCurrentInteriorBuildingId();
    const occupiedInteriorObject = occupiedInteriorBuildingId
      ? this.objectGroups.get(occupiedInteriorBuildingId)
      : null;
    const occupiedInteriorPackageId = this.worldStreaming.findPackageId(occupiedInteriorObject);
    this.camera.updateMatrixWorld();
    this.streamingProjectionView.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
    this.streamingFrustum.setFromProjectionMatrix(
      this.streamingProjectionView,
      this.renderer.coordinateSystem,
    );
    const visiblePackageIds: string[] = [];
    this.visiblePackageIdSet.clear();
    let nearestPackageId: string | null = null;
    let nearestDistanceSquared = Number.POSITIVE_INFINITY;
    [...districts, ...biomes].forEach((definition) => {
      const [x, y, z] = definition.position;
      this.streamingPackageSphere.center.set(x, y + ISLAND_SURFACE_Y + definition.height * 0.5, z);
      this.streamingPackageSphere.radius = Math.max(
        definition.footprint[0],
        definition.footprint[1],
        definition.height,
      ) * 0.85;
      const selectableBounds = this.getSelectableBounds(definition.id);
      let inFrustum = false;
      let distanceSquared = this.camera.position.distanceToSquared(this.streamingPackageSphere.center);
      if (selectableBounds && !selectableBounds.isEmpty()) {
        this.streamingPackageBoxScratch.copy(selectableBounds).expandByScalar(6);
        inFrustum = this.streamingFrustum.intersectsBox(this.streamingPackageBoxScratch)
          || this.streamingFrustum.intersectsSphere(this.streamingPackageSphere);
        const boxDist = selectableBounds.distanceToPoint(this.camera.position);
        distanceSquared = boxDist * boxDist + distanceSquared * 1e-4;
      } else {
        inFrustum = this.streamingFrustum.intersectsSphere(this.streamingPackageSphere);
      }
      if (inFrustum) {
        visiblePackageIds.push(definition.id);
        this.visiblePackageIdSet.add(definition.id);
      }
      if (distanceSquared < nearestDistanceSquared) {
        nearestDistanceSquared = distanceSquared;
        nearestPackageId = definition.id;
      }
    });
    if (selectedPackageId) this.visiblePackageIdSet.add(selectedPackageId);
    if (occupiedInteriorPackageId) this.visiblePackageIdSet.add(occupiedInteriorPackageId);
    if (nearestPackageId) this.visiblePackageIdSet.add(nearestPackageId);
    this.worldStreaming.setHighQualityShadowPackages(
      this.graphicsQuality === 'high'
        ? Array.from(new Set(
          [selectedPackageId, nearestPackageId].filter((id): id is string => Boolean(id)),
        ))
        : [],
    );
    const changed = this.worldStreaming.update({
      cameraPosition: this.camera.position,
      cameraDirection: this.camera.getWorldDirection(this.streamingCameraDirection),
      mode: this.mode,
      selectedPackageId,
      interiorPackageId: occupiedInteriorPackageId,
      visiblePackageIds,
      nearestPackageId,
      elapsedSeconds: this.elapsed,
      force,
    });
    this.renderTextStreamingSnapshotCache = null;
    const isolationChanged = interiorActive
      ? this.isolateAcademicExteriorForInterior()
      : this.restoreAcademicExteriorAfterInterior();
    const exteriorIsolationChanged = interiorActive
      ? this.isolateExteriorHighDetailRoots()
      : this.restoreExteriorHighDetailRoots();
    const navigationResidencyRevision = this.worldStreaming.getNavigationResidencyRevision();
    const navigationResidencyChanged = navigationResidencyRevision !== this.lastNavigationResidencyRevision;
    this.lastNavigationResidencyRevision = navigationResidencyRevision;
    if (changed || isolationChanged || exteriorIsolationChanged || navigationResidencyChanged) {
      this.navigationDirty = true;
      this.renderer.shadowMap.needsUpdate = true;
    }
    // Orbiting does not consume the collision index. Rebuilding it for every
    // background envelope swap caused 100-200 ms pauses during full activation.
    // WALK refreshes before its next movement step, and enter() rebuilds before spawning.
    if (this.navigationDirty && this.mode === 'walk' && this.walkController) {
      this.walkController.refreshNavigation();
      this.navigationDirty = false;
    }
  }

  private applyEffectivePixelRatio(target: number) {
    this.effectivePixelRatio = Math.min(window.devicePixelRatio, target);
    this.renderer.setPixelRatio(this.effectivePixelRatio);
    this.resize();
  }

  private samplePercentile(samples: readonly number[], fraction: number) {
    if (!samples.length) return 0;
    const ordered = [...samples].sort((a, b) => a - b);
    return ordered[Math.min(ordered.length - 1, Math.floor((ordered.length - 1) * fraction))] ?? 0;
  }

  private resetFrameTimingWindows(resetReportedValues = false) {
    this.frameTimeSamples.length = 0;
    this.cpuUpdateSamples.length = 0;
    this.cpuRenderSamples.length = 0;
    this.gpuFrameSamples.length = 0;
    this.hoverPickSamples.length = 0;
    this.lastGpuTimerIssuedAt = Number.NEGATIVE_INFINITY;
    this.frameSampleWindowStartedAt = this.elapsed;
    this.slowFrameWindowCount = 0;
    this.fastFrameWindowCount = 0;
    this.fullIslandSlowWindowCount = 0;
    this.fullIslandHealthyWindowCount = 0;
    if (resetReportedValues) {
      this.frameTimeP50 = 0;
      this.frameTimeP95 = 0;
      this.cpuUpdateP50 = 0;
      this.cpuUpdateP95 = 0;
      this.cpuRenderP50 = 0;
      this.cpuRenderP95 = 0;
      this.gpuFrameP50 = 0;
      this.gpuFrameP95 = 0;
      this.hoverPickP95 = 0;
      this.framesAbove33Percent = 0;
      this.framesAbove50Percent = 0;
      this.renderBottleneck = 'unknown';
    }
  }

  private beginGpuTimerQuery() {
    if (!this.gpuTimerExtension || this.gpuTimerQueryActive || this.webglRecoveryPhase !== 'ready') return;
    const now = performance.now();
    // Timer queries themselves add driver bookkeeping. Four representative
    // samples per second are sufficient for the one-second adaptive windows
    // and keep slow/disjoint queries from building an unbounded queue.
    if (now - this.lastGpuTimerIssuedAt < 250 || this.pendingGpuTimerQueries.length >= 4) return;
    const gl = this.gl as WebGL2RenderingContext;
    const query = gl.createQuery();
    if (!query) return;
    try {
      gl.beginQuery(this.gpuTimerExtension.TIME_ELAPSED_EXT, query);
      this.gpuTimerQueryActive = true;
      this.lastGpuTimerIssuedAt = now;
      this.pendingGpuTimerQueries.push({ query, issuedAt: now });
    } catch {
      gl.deleteQuery(query);
      this.gpuTimerQueryActive = false;
    }
  }

  private endGpuTimerQuery() {
    if (!this.gpuTimerExtension || !this.gpuTimerQueryActive) return;
    try {
      (this.gl as WebGL2RenderingContext).endQuery(this.gpuTimerExtension.TIME_ELAPSED_EXT);
    } catch {
      // Context loss can interrupt a query between begin/end. Recovery clears
      // the query queue before accepting new timing samples.
    }
    this.gpuTimerQueryActive = false;
  }

  private pollGpuTimerQueries() {
    if (!this.gpuTimerExtension || !this.pendingGpuTimerQueries.length) return;
    const gl = this.gl as WebGL2RenderingContext;
    const disjoint = Boolean(gl.getParameter(this.gpuTimerExtension.GPU_DISJOINT_EXT));
    for (let index = this.pendingGpuTimerQueries.length - 1; index >= 0; index -= 1) {
      const pending = this.pendingGpuTimerQueries[index];
      let available = false;
      try {
        available = Boolean(gl.getQueryParameter(pending.query, gl.QUERY_RESULT_AVAILABLE));
      } catch {
        available = true;
      }
      if (!available && performance.now() - pending.issuedAt < 2_000) continue;
      if (!disjoint && available) {
        const nanoseconds = Number(gl.getQueryParameter(pending.query, gl.QUERY_RESULT));
        const milliseconds = nanoseconds / 1_000_000;
        if (Number.isFinite(milliseconds) && milliseconds >= 0 && milliseconds < 1_000) {
          this.gpuFrameSamples.push(milliseconds);
        }
      }
      gl.deleteQuery(pending.query);
      this.pendingGpuTimerQueries.splice(index, 1);
    }
  }

  private applyFullIslandAdaptiveStage() {
    this.fullIslandAdaptiveStage = THREE.MathUtils.clamp(Math.round(this.fullIslandAdaptiveStage), 0, 5);
    this.fullIslandSecondaryAnimationHz = this.fullIslandAdaptiveStage >= 2 ? 10 : 15;
    const target = this.fullIslandAdaptiveStage >= 5
      ? 0.75
      : this.fullIslandAdaptiveStage === 4
        ? 0.8
        : this.fullIslandAdaptiveStage === 3
          ? 0.9
          : 1;
    this.mediumPixelRatioTarget = target;
    this.applyEffectivePixelRatio(target);
    this.applyFullIslandMaterialPolicy();
  }

  private markRuntimeResourceForUpload(object: THREE.Object3D) {
    if (!(object instanceof THREE.Mesh)) return;
    const position = object.geometry.getAttribute('position');
    if (position) position.needsUpdate = true;
    Object.values(object.geometry.attributes as Record<string, THREE.BufferAttribute | THREE.InterleavedBufferAttribute>).forEach((attribute) => {
      attribute.needsUpdate = true;
    });
    if (object.geometry.index) object.geometry.index.needsUpdate = true;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach((material) => {
      material.needsUpdate = true;
      Object.values(material as unknown as Record<string, unknown>).forEach((value) => {
        if (value instanceof THREE.Texture) value.needsUpdate = true;
      });
    });
  }

  private onWebglContextLost = (event: Event) => {
    event.preventDefault();
    this.webglRecoveryGeneration += 1;
    this.webglRecoveryPhase = 'lost';
    this.renderer.setAnimationLoop(null);
    this.gpuTimerQueryActive = false;
    this.pendingGpuTimerQueries.length = 0;
    this.resetFrameTimingWindows(true);
  };

  private onWebglContextRestored = () => {
    const generation = ++this.webglRecoveryGeneration;
    this.webglRecoveryPhase = 'recovering';
    this.resetFrameTimingWindows(true);
    const selected = this.selectedId ? this.objectGroups.get(this.selectedId) : null;
    const selectedPackageId = this.worldStreaming.findPackageId(selected);
    if (selectedPackageId) this.worldStreaming.prioritizeFullIslandPackage(selectedPackageId);

    const resources: THREE.Object3D[] = [];
    this.scene.traverseVisible((object) => {
      if (object.userData.gpuBatchSource === true) return;
      if (object instanceof THREE.Mesh) resources.push(object);
    });
    resources.sort((a, b) => {
      if (!selectedPackageId) return 0;
      return Number(this.worldStreaming.findPackageId(b) === selectedPackageId)
        - Number(this.worldStreaming.findPackageId(a) === selectedPackageId);
    });
    let cursor = 0;
    const uploadSlice = () => {
      if (this.disposed || generation !== this.webglRecoveryGeneration) return;
      const deadline = performance.now() + 4;
      while (cursor < resources.length && performance.now() < deadline) {
        this.markRuntimeResourceForUpload(resources[cursor]);
        cursor += 1;
      }
      if (cursor < resources.length) {
        requestAnimationFrame(uploadSlice);
        return;
      }
      const finish = () => {
        if (this.disposed || generation !== this.webglRecoveryGeneration) return;
        requestAnimationFrame(() => requestAnimationFrame(() => {
          if (this.disposed || generation !== this.webglRecoveryGeneration) return;
          this.webglRecoveryPhase = 'ready';
          this.resetFrameTimingWindows(true);
          this.clock.start();
          this.renderer.setAnimationLoop(this.animate);
        }));
      };
      void this.performPackageGpuWarmup(this.scene).then(finish, (error) => {
        if (!this.disposed && generation === this.webglRecoveryGeneration) {
          this.callbacks.onError?.('Some graphics resources could not be prepared after context recovery.', error);
        }
        finish();
      });
    };
    // Keep the DOM recovery/status surface responsive while avoiding a full
    // 41-package render before camera-prioritized resource slices complete.
    this.renderer.setAnimationLoop(null);
    requestAnimationFrame(uploadSlice);
  };

  private onDocumentVisibilityChange = () => {
    this.resetFrameTimingWindows(true);
    this.clock.stop();
    this.clock.start();
    if (this.interactiveReady && !document.hidden && this.webglRecoveryPhase === 'ready' && !this.disposed) {
      this.renderer.setAnimationLoop(this.animate);
    }
  };

  private recordFrameTime(frameTimeMs: number, nowSeconds: number) {
    this.frameTimeSamples.push(frameTimeMs);
    if (!this.frameSampleWindowStartedAt) this.frameSampleWindowStartedAt = nowSeconds;
    if (nowSeconds - this.frameSampleWindowStartedAt < 1) return;
    this.frameTimeP50 = this.samplePercentile(this.frameTimeSamples, 0.5);
    this.frameTimeP95 = this.samplePercentile(this.frameTimeSamples, 0.95);
    this.cpuUpdateP50 = this.samplePercentile(this.cpuUpdateSamples, 0.5);
    this.cpuUpdateP95 = this.samplePercentile(this.cpuUpdateSamples, 0.95);
    this.cpuRenderP50 = this.samplePercentile(this.cpuRenderSamples, 0.5);
    this.cpuRenderP95 = this.samplePercentile(this.cpuRenderSamples, 0.95);
    this.gpuFrameP50 = this.samplePercentile(this.gpuFrameSamples, 0.5);
    this.gpuFrameP95 = this.samplePercentile(this.gpuFrameSamples, 0.95);
    this.hoverPickP95 = this.samplePercentile(this.hoverPickSamples, 0.95);
    this.framesAbove33Percent = this.frameTimeSamples.length
      ? this.frameTimeSamples.filter((frameTime) => frameTime > 33.3).length / this.frameTimeSamples.length * 100
      : 0;
    this.framesAbove50Percent = this.frameTimeSamples.length
      ? this.frameTimeSamples.filter((frameTime) => frameTime > 50).length / this.frameTimeSamples.length * 100
      : 0;
    const cpuP95 = this.cpuUpdateP95 + this.cpuRenderP95;
    if (this.gpuFrameP95 <= 0 && cpuP95 <= 0) this.renderBottleneck = 'unknown';
    else if (this.gpuFrameP95 > cpuP95 * 1.2) this.renderBottleneck = 'gpu';
    else if (cpuP95 > this.gpuFrameP95 * 1.2) this.renderBottleneck = 'cpu';
    else this.renderBottleneck = 'balanced';
    this.frameTimeSamples.length = 0;
    this.cpuUpdateSamples.length = 0;
    this.cpuRenderSamples.length = 0;
    this.gpuFrameSamples.length = 0;
    this.hoverPickSamples.length = 0;
    this.frameSampleWindowStartedAt = nowSeconds;
    // Shore timing must not alter island streaming or its retained quality settings.
    if (this.isSyntheticShoreActive()) return;
    const streaming = this.worldStreaming.getSnapshot();
    if (streaming.fullIslandDetailRequested && streaming.fullIslandDetailReady) {
      if (!this.fullIslandReadyAt) this.fullIslandReadyAt = nowSeconds;
      const slow = this.frameTimeP95 > 18
        || this.gpuFrameP95 > 18
        || cpuP95 > 18
        || this.framesAbove33Percent > 1;
      const healthy = this.frameTimeP95 < 14.5
        && (this.gpuFrameP95 <= 0 || this.gpuFrameP95 < 14.5)
        && cpuP95 < 14.5;
      this.fullIslandSlowWindowCount = slow ? this.fullIslandSlowWindowCount + 1 : 0;
      this.fullIslandHealthyWindowCount = healthy ? this.fullIslandHealthyWindowCount + 1 : 0;
      if (nowSeconds - this.fullIslandReadyAt >= 5) {
        if (this.fullIslandSlowWindowCount >= 3) {
          this.fullIslandPerformanceWarning = `Full Island Detail is below its 60 FPS target (${this.frameTimeP95.toFixed(1)} ms frame p95${this.gpuFrameP95 > 0 ? `; ${this.gpuFrameP95.toFixed(1)} ms GPU p95` : ''}). Mandatory architecture remains complete; try Lower quality or Return to streamed.`;
        }
      }
      if (this.fullIslandHealthyWindowCount >= 5) this.fullIslandPerformanceWarning = null;

      if (this.graphicsQuality === 'medium' && nowSeconds >= this.adaptiveCooldownUntil) {
        let changed = false;
        if (this.fullIslandSlowWindowCount >= 2 && this.fullIslandAdaptiveStage < 5) {
          this.fullIslandAdaptiveStage += 1;
          changed = true;
        } else if (this.fullIslandHealthyWindowCount >= 5 && this.fullIslandAdaptiveStage > 0) {
          this.fullIslandAdaptiveStage -= 1;
          changed = true;
        }
        if (changed) {
          this.fullIslandSlowWindowCount = 0;
          this.fullIslandHealthyWindowCount = 0;
          this.adaptiveCooldownUntil = nowSeconds + 2;
          this.applyFullIslandAdaptiveStage();
        }
      }
      return;
    } else {
      this.fullIslandReadyAt = 0;
      this.fullIslandSlowWindowCount = 0;
      this.fullIslandHealthyWindowCount = 0;
      this.fullIslandAdaptiveStage = 0;
      this.fullIslandSecondaryAnimationHz = 15;
      this.fullIslandPerformanceWarning = null;
    }
    if (this.graphicsQuality !== 'medium' || nowSeconds < this.adaptiveCooldownUntil) return;

    if (this.frameTimeP95 > 34) {
      this.slowFrameWindowCount += 1;
      this.fastFrameWindowCount = 0;
    } else if (this.frameTimeP95 < 26) {
      this.fastFrameWindowCount += 1;
      this.slowFrameWindowCount = 0;
    } else {
      this.slowFrameWindowCount = 0;
      this.fastFrameWindowCount = 0;
    }

    let changed = false;
    if (this.slowFrameWindowCount >= 2) {
      if (this.mediumPixelRatioTarget > 0.85) {
        this.mediumPixelRatioTarget = 0.85;
        changed = true;
      } else if (!streaming.fullIslandDetailRequested && this.adaptiveDetailPenalty < 1) {
        this.adaptiveDetailPenalty = 1;
        changed = true;
      } else if (this.mediumPixelRatioTarget > 0.75) {
        this.mediumPixelRatioTarget = 0.75;
        changed = true;
      }
    } else if (this.fastFrameWindowCount >= 5) {
      if (this.mediumPixelRatioTarget < 0.85) {
        this.mediumPixelRatioTarget = 0.85;
        changed = true;
      } else if (!streaming.fullIslandDetailRequested && this.adaptiveDetailPenalty > 0) {
        this.adaptiveDetailPenalty = 0;
        changed = true;
      } else if (this.mediumPixelRatioTarget < 1) {
        this.mediumPixelRatioTarget = 1;
        changed = true;
      } else if (this.mediumPixelRatioTarget < 1.25) {
        this.mediumPixelRatioTarget = Math.min(1.25, this.mediumPixelRatioTarget + 0.1);
        changed = true;
      }
    }
    if (!changed) return;
    this.slowFrameWindowCount = 0;
    this.fastFrameWindowCount = 0;
    this.adaptiveCooldownUntil = nowSeconds + 2;
    this.worldStreaming.setAdaptiveDetailPenalty(this.adaptiveDetailPenalty);
    this.applyEffectivePixelRatio(this.mediumPixelRatioTarget);
    this.updateWorldStreaming(false, true);
  }

  private animate = (time: number) => {
    if (this.disposed) return;
    // Preserve battery/GPU time when the browser tab is not active. The next
    // visible frame is clamped below, so simulations do not jump forward.
    if (document.hidden) return;
    const rawDelta = this.clock.getDelta();
    const delta = Math.min(rawDelta, 0.05);
    this.elapsed = time / 1000;
    this.pollGpuTimerQueries();
    const updateStartedAt = performance.now();
    this.update(delta);
    this.cpuUpdateSamples.push(performance.now() - updateStartedAt);
    const renderStartedAt = performance.now();
    this.beginGpuTimerQuery();
    this.render();
    this.endGpuTimerQuery();
    this.cpuRenderSamples.push(performance.now() - renderStartedAt);
    this.recordFrameTime(rawDelta * 1000, this.elapsed);
  };

  private update(delta: number) {
    if (this.syntheticShore) {
      this.syntheticShore.update(delta, this.elapsed);
      return;
    }
    if (this.shoreLoading) return;
    if (this.mode === 'walk') {
      if (this.navigationDirty) { this.walkController.refreshNavigation(); this.navigationDirty = false; }
      this.walkController.update(delta);
    }
    else this.controls.update(delta);
    const nearPier = this.mode === 'walk'
      && isEffectivelyVisible(this.syntheticPierRoot)
      && Math.abs(this.camera.position.x - SYNTHETIC_PIER_ENTRY.x) < 2.2
      && Math.abs(this.camera.position.z - SYNTHETIC_PIER_ENTRY.z) < 3
      && Math.abs(this.camera.position.y - ISLAND_SURFACE_Y - WALK_EYE_HEIGHT) < 0.5;
    if (!nearPier) this.shoreApproachArmed = true;
    if (nearPier && this.shoreApproachArmed) {
      void this.enterSyntheticShore('walk-approach');
      return;
    }
    this.updateCerebrumStreamingLifecycle();
    const generatedInteriorVisibilityChanged = this.syncGeneratedWalkInteriorVisibility();
    const authoredInteriorVisibilityChanged = this.syncAuthoredRuntimeInteriorVisibility();
    const cerebrumRoot = this.getCerebrumLibraryRoot();
    const insideCerebrum = Boolean(
      cerebrumRoot && isPointInsideCerebrumLibrary(cerebrumRoot, this.camera.position, 'world'),
    );
    if (insideCerebrum !== this.cerebrumLibraryPresence) {
      this.cerebrumLibraryPresence = insideCerebrum;
      this.callbacks.onCerebrumPresenceChange?.(insideCerebrum);
    }
    this.updateWorldStreaming(insideCerebrum || this.cerebrumLibraryInspectionActive);
    const runtimeWalkIsolationChanged = this.enforceRuntimeWalkInteriorIsolation();
    if (generatedInteriorVisibilityChanged || authoredInteriorVisibilityChanged || runtimeWalkIsolationChanged) {
      this.walkController.refreshNavigation();
    }
    this.retryPendingAcademicGateClose();
    this.ocean.material.uniforms.uTime.value = this.elapsed;
    this.islandCygnus.group.visible = this.sky.visible && this.mode !== 'plan' && !this.activeInteriorBuildingId;
    if (this.islandCygnus.group.visible) this.islandCygnus.update(this.camera, this.elapsed, this.isDaylight() ? 1 : 0.22, this.activeWeather === 'storm' ? 0.6 : 0.96);
    const environment = this.environment;
    const targetDayMix = environment.dayMix;
    const targetSkyTop = this.targetSkyTop.copy(environment.sky[0]);
    const targetSkyHorizon = this.targetSkyHorizon.copy(environment.sky[1]);
    const targetSkyBottom = this.targetSkyBottom.copy(environment.sky[2]);
    let targetSunIntensity = environment.sunIntensity;
    const targetSunColor = this.targetSunColor.copy(environment.sunColor);
    const targetSunPos = this.targetSunPosition.fromArray(environment.sunPosition);
    let targetHemiIntensity = environment.hemisphereIntensity;
    const targetHemiSky = this.targetHemisphereSky.copy(environment.hemisphereSky);
    const targetHemiGround = this.targetHemisphereGround.copy(environment.hemisphereGround);
    const targetFogColor = this.targetFogColor.copy(environment.fogColor);
    let targetFogDensity = environment.fogDensity;
    let targetExposure = environment.exposure;

    if (insideCerebrum || this.cerebrumLibraryInspectionActive) {
      targetSunIntensity *= 0.12;
      targetHemiIntensity *= 0.24;
      targetExposure = this.getCerebrumLibraryState()?.quietMode ? 0.92 : 1.02;
      targetFogDensity = Math.min(targetFogDensity, 0.00045);
    }

    const rate = 3.6;
    const blend = 1 - Math.exp(-delta * rate);
    this.dayMix = THREE.MathUtils.damp(this.dayMix, targetDayMix, rate, delta);
    this.sky.material.uniforms.uDayMix.value = this.dayMix;
    this.sky.material.uniforms.uTop.value.lerp(targetSkyTop, blend);
    this.sky.material.uniforms.uHorizon.value.lerp(targetSkyHorizon, blend);
    this.sky.material.uniforms.uBottom.value.lerp(targetSkyBottom, blend);
    this.sky.material.uniforms.uSunDir.value.copy(this.sun.position).normalize();
    this.sky.material.uniforms.uIsNight.value = (this.activeTimeOfDay === 'night') ? 1.0 : 0.0;

    this.ocean.material.uniforms.uNight.value = 1 - this.dayMix;
    if (this.ocean.material.uniforms.uSunDirection) {
      this.ocean.material.uniforms.uSunDirection.value.copy(this.sun.position).normalize();
    }
    if (this.ocean.material.uniforms.uSkyHorizon) {
      this.ocean.material.uniforms.uSkyHorizon.value.copy(this.sky.material.uniforms.uHorizon.value);
    }

    this.hemisphere.intensity = THREE.MathUtils.damp(this.hemisphere.intensity, targetHemiIntensity, rate, delta);
    this.hemisphere.color.lerp(targetHemiSky, blend);
    this.hemisphere.groundColor.lerp(targetHemiGround, blend);

    this.sun.intensity = THREE.MathUtils.damp(this.sun.intensity, targetSunIntensity, rate, delta);
    this.sun.color.lerp(targetSunColor, blend);
    const sunMoved = this.sun.position.distanceToSquared(targetSunPos) > 1e-4;
    if (sunMoved) {
      this.sun.position.lerp(targetSunPos, blend);
    } else {
      this.sun.position.copy(targetSunPos);
    }

    if (this.renderer.shadowMap.enabled) {
      const fullRadius = 335 * MASTERPLAN_RESCALE;
      let desiredRadius = fullRadius;
      if (this.mode === 'walk') {
        desiredRadius = 75;
      } else if (this.mode === 'explore' || this.mode === 'edit') {
        const camDist = this.camera.position.distanceTo(this.controls.target);
        if (camDist < 190) {
          desiredRadius = Math.round(THREE.MathUtils.clamp(camDist * 0.95, 85, fullRadius) / 15) * 15;
        }
      }
      let cx = 0;
      let cy = 0;
      if (desiredRadius < fullRadius - 1) {
        this.shadowFocusWorld.copy(this.mode === 'walk' ? this.camera.position : this.controls.target);
        const shadowCam = this.sun.shadow.camera;
        shadowCam.position.copy(this.sun.position);
        shadowCam.lookAt(this.sun.target.position);
        shadowCam.updateMatrixWorld();
        this.shadowFocusLightView.copy(this.shadowFocusWorld).applyMatrix4(shadowCam.matrixWorldInverse);
        const snapStep = (desiredRadius * 2) / 512;
        cx = Math.round(this.shadowFocusLightView.x / snapStep) * snapStep;
        cy = Math.round(this.shadowFocusLightView.y / snapStep) * snapStep;
      }
      if (
        sunMoved
        || cx !== this.lastShadowCenterX
        || cy !== this.lastShadowCenterY
        || desiredRadius !== this.lastShadowRadius
      ) {
        const shadowCam = this.sun.shadow.camera;
        shadowCam.left = cx - desiredRadius;
        shadowCam.right = cx + desiredRadius;
        shadowCam.top = cy + desiredRadius;
        shadowCam.bottom = cy - desiredRadius;
        shadowCam.updateProjectionMatrix();
        this.lastShadowCenterX = cx;
        this.lastShadowCenterY = cy;
        this.lastShadowRadius = desiredRadius;
        this.renderer.shadowMap.needsUpdate = true;
      } else if (desiredRadius < 180 && ((++this.shadowFrameCounter & 3) === 0)) {
        this.renderer.shadowMap.needsUpdate = true;
      }
    }

    let exposure = THREE.MathUtils.damp(this.renderer.toneMappingExposure, targetExposure, rate, delta);

    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.lerp(targetFogColor, blend);
    fog.density = THREE.MathUtils.damp(fog.density, targetFogDensity, rate, delta);
    this.scene.background = fog.color;

    if (environment.lightning) {
      if (this.lightningFlashTime > 0) {
        this.lightningFlashTime -= delta;
        if (this.lightningFlashTime <= 0) {
          this.lightningFlashTime = 0;
        }
        exposure = 3.8;
        fog.color.set('#ffffff');
        this.sun.intensity = 12.0;
        this.sun.color.set('#ffffff');
      } else if (Math.random() < 0.004) {
        this.lightningFlashTime = 0.08 + Math.random() * 0.12;
      }
    }
    this.renderer.toneMappingExposure = exposure;

    this.precipitation.points.visible = environment.precipitation !== 'none'
      && !insideCerebrum && !this.activeInteriorBuildingId && !this.activeGeneratedWalkInteriorBuildingId
      && !this.editIsolatedPackageId;
    const playerPos = this.mode === 'walk' ? this.camera.position : this.controls.target;
    this.precipitation.update(delta, playerPos, this.elapsed);
    this.worldStreaming.updateGpuAnimations(this.elapsed);
    this.worldStreaming.updateMicrodetailVisibility(
      this.camera,
      Math.max(1, this.container.clientHeight * this.effectivePixelRatio),
      this.elapsed,
    );

    const activeAnimatedObjects = this.getActiveAnimatedObjects();
    activeAnimatedObjects.forEach((object) => {
      if (!isEffectivelyVisible(object) && object.userData.runtimeBatchedAnimation !== true) {
        if (object.userData.animate === 'academic-fountain') {
          this.academicAudio.setFountain(0, Number.POSITIVE_INFINITY);
        }
        return;
      }
      const animElapsed = typeof object.userData.runtimeAnimElapsed === 'number'
        ? (object.userData.runtimeAnimElapsed as number) + delta
        : this.elapsed;
      object.userData.runtimeAnimElapsed = animElapsed;
      if (object.userData.animate === 'ring-pod') {
        const angle = this.elapsed * Number(object.userData.speed) + Number(object.userData.phase);
        const rx = Number(object.userData.ringX);
        const rz = Number(object.userData.ringZ);
        object.position.set(Math.cos(angle) * rx, 2.15, Math.sin(angle) * rz);
        object.rotation.y = -angle;
      } else if (object.userData.animate === 'coastal-train') {
        const path = object.userData.railPath as Array<[number, number]>;
        const totalLength = Number(object.userData.totalPathLength);
        let distance = (this.elapsed * Number(object.userData.speed) + Number(object.userData.phaseDistance)) % totalLength;
        let segmentIndex = 0;
        let segmentLength = 0;
        for (; segmentIndex < path.length; segmentIndex += 1) {
          const [x1, z1] = path[segmentIndex];
          const [x2, z2] = path[(segmentIndex + 1) % path.length];
          segmentLength = Math.hypot(x2 - x1, z2 - z1);
          if (distance <= segmentLength) break;
          distance -= segmentLength;
        }
        const [x1, z1] = path[segmentIndex % path.length];
        const [x2, z2] = path[(segmentIndex + 1) % path.length];
        const t = segmentLength > 0 ? distance / segmentLength : 0;
        const dx = x2 - x1;
        const dz = z2 - z1;
        const inverseLength = 1 / Math.max(0.0001, Math.hypot(dx, dz));
        const trackOffset = Number(object.userData.trackOffset);
        object.position.set(
          THREE.MathUtils.lerp(x1, x2, t) - dz * inverseLength * trackOffset,
          Number(object.userData.trackY),
          THREE.MathUtils.lerp(z1, z2, t) + dx * inverseLength * trackOffset,
        );
        object.rotation.y = Math.atan2(dx, dz);
      } else if (object.userData.animate === 'quantum-core') {
        object.rotation.y += delta * 0.55;
        object.rotation.x += delta * 0.22;
        const pulse = 1 + Math.sin(animElapsed * 2.1) * 0.06;
        object.scale.setScalar(pulse);
      } else if (object.userData.animate === 'secret-controlled-vapour') {
        const phase = Number(object.userData.phase ?? 0);
        object.position.y = Number(object.userData.baseY ?? object.position.y)
          + ((animElapsed * 0.035 + phase * 0.06) % 0.28);
        object.position.x += Math.sin(animElapsed * 0.18 + phase) * delta * 0.008;
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshBasicMaterial) {
          object.material.opacity = 0.065 + (0.5 + 0.5 * Math.sin(animElapsed * 0.42 + phase)) * 0.075;
        }
      } else if (object.userData.animate === 'secret-sensor-sweep') {
        object.rotation.y += delta * Number(object.userData.speed ?? 0.1);
      } else if (object.userData.animate === 'secret-swarm-orbit') {
        object.rotation.y += delta * Number(object.userData.speed ?? 0.06);
        object.rotation.z = Math.sin(animElapsed * 0.13) * 0.025;
      } else if (object.userData.animate === 'secret-horizontal-orbit') {
        const angle = animElapsed * Number(object.userData.speed ?? 0.16) + Number(object.userData.phase ?? 0);
        const radius = Number(object.userData.orbitRadius ?? 1);
        object.position.set(Math.cos(angle) * radius, Number(object.userData.baseY ?? object.position.y), Math.sin(angle) * radius);
      } else if (object.userData.animate === 'secret-vertical-orbit') {
        const angle = animElapsed * Number(object.userData.speed ?? 0.16) + Number(object.userData.phase ?? 0);
        const radius = Number(object.userData.orbitRadius ?? 1);
        object.position.set(Math.cos(angle) * radius, Number(object.userData.centerY ?? 0) + Math.sin(angle) * radius, object.position.z);
      } else if (object.userData.animate === 'secret-noosphere-shimmer') {
        object.rotation.y += delta * 0.015;
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          object.material.emissiveIntensity = 0.28 + (0.5 + 0.5 * Math.sin(animElapsed * 0.12)) * 0.26;
        }
      } else if (object.userData.animate === 'medical-slow-orbit') {
        object.rotation.z += delta * Number(object.userData.speed ?? 0.02);
      } else if (object.userData.animate === 'medical-vertical-scan') {
        const phase = Number(object.userData.phase ?? 0);
        const progress = (animElapsed * Number(object.userData.speed ?? 0.1) + phase) % 1;
        object.position.y = Number(object.userData.baseY ?? object.position.y)
          + progress * Number(object.userData.travel ?? 1);
      } else if (object.userData.animate === 'medical-horizontal-scan') {
        const phase = Number(object.userData.phase ?? 0);
        const progress = (animElapsed * Number(object.userData.speed ?? 0.1) + phase) % 1;
        object.position.x = Number(object.userData.baseX ?? object.position.x)
          + progress * Number(object.userData.travel ?? 1);
      } else if (object.userData.animate === 'medical-rising-pulse') {
        const phase = Number(object.userData.phase ?? 0);
        const progress = (animElapsed * Number(object.userData.speed ?? 0.1) + phase) % 1;
        object.position.y = Number(object.userData.baseY ?? object.position.y)
          + progress * Number(object.userData.travel ?? 1);
        const pulseScale = 0.72 + Math.sin(progress * Math.PI) * 0.55;
        object.scale.setScalar(pulseScale);
      } else if (object.userData.animate === 'medical-emissive-pulse') {
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          const wave = 0.5 + 0.5 * Math.sin(
            animElapsed * Number(object.userData.speed ?? 0.2) * Math.PI * 2
            + Number(object.userData.phase ?? 0),
          );
          object.material.emissiveIntensity = THREE.MathUtils.lerp(
            Number(object.userData.minIntensity ?? 0.3),
            Number(object.userData.maxIntensity ?? 3.2),
            wave,
          );
        }
      } else if (object.userData.animate === 'pharmacology-facade-ripple') {
        object.rotation.y = Number(object.userData.baseRotationY ?? 0)
          + Math.sin(animElapsed * 0.055 + Number(object.userData.phase ?? 0)) * 0.045;
      } else if (object.userData.animate === 'pharmacology-emissive-pulse') {
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          const wave = 0.5 + 0.5 * Math.sin(
            animElapsed * Number(object.userData.speed ?? 0.06) * Math.PI * 2
            + Number(object.userData.phase ?? 0),
          );
          object.material.emissiveIntensity = THREE.MathUtils.lerp(
            Number(object.userData.minIntensity ?? 0.4),
            Number(object.userData.maxIntensity ?? 3.5),
            wave,
          );
        }
      } else if (object.userData.animate === 'pharmacology-path-transit') {
        const path = object.userData.path as Array<[number, number, number]>;
        if (Array.isArray(path) && path.length > 1) {
          const progress = (
            animElapsed * Number(object.userData.speed ?? 0.015)
            + Number(object.userData.phase ?? 0)
          ) % 1;
          const scaled = progress * path.length;
          const index = Math.floor(scaled) % path.length;
          const nextIndex = (index + 1) % path.length;
          const localT = scaled - Math.floor(scaled);
          object.position.set(
            THREE.MathUtils.lerp(path[index][0], path[nextIndex][0], localT),
            THREE.MathUtils.lerp(path[index][1], path[nextIndex][1], localT),
            THREE.MathUtils.lerp(path[index][2], path[nextIndex][2], localT),
          );
        }
      } else if (object.userData.animate === 'pharmacology-orbit') {
        const angle = animElapsed * Number(object.userData.speed ?? 0.04) + Number(object.userData.phase ?? 0);
        const radius = Number(object.userData.orbitRadius ?? 1);
        object.position.set(
          Number(object.userData.centerX ?? 0) + Math.cos(angle) * radius,
          Number(object.userData.baseY ?? object.position.y),
          Number(object.userData.centerZ ?? 0) + Math.sin(angle) * radius,
        );
      } else if (object.userData.animate === 'pharmacology-orbit-spin') {
        object.rotation.y += delta * Number(object.userData.speed ?? 0.02);
      } else if (object.userData.animate === 'microbiology-emissive-pulse') {
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          const wave = 0.5 + 0.5 * Math.sin(
            animElapsed * Number(object.userData.speed ?? 0.08) * Math.PI * 2
            + Number(object.userData.phase ?? 0),
          );
          object.material.emissiveIntensity = THREE.MathUtils.lerp(
            Number(object.userData.minIntensity ?? 0.35),
            Number(object.userData.maxIntensity ?? 3.6),
            wave,
          );
        }
      } else if (object.userData.animate === 'microbiology-rotation') {
        object.rotation.y += delta * Number(object.userData.speed ?? 0.035);
      } else if (object.userData.animate === 'microbiology-column-current') {
        const phase = Number(object.userData.phase ?? 0);
        const progress = (animElapsed * Number(object.userData.speed ?? 0.025) + phase) % 1;
        object.position.y = Number(object.userData.baseY ?? object.position.y)
          + progress * Number(object.userData.travel ?? 1);
      } else if (object.userData.animate === 'microbiology-network-signal') {
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          const wave = Math.max(0, Math.sin(
            animElapsed * Number(object.userData.speed ?? 0.18) * Math.PI * 2
            - Number(object.userData.phase ?? 0),
          ));
          object.material.emissiveIntensity = THREE.MathUtils.lerp(0.25, 4.2, Math.pow(wave, 4));
        }
      } else if (object.userData.animate === 'molecular-info-pulse') {
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          const wave = Math.max(0, Math.sin(
            animElapsed * Number(object.userData.speed ?? 0.045) * Math.PI * 2
            - Number(object.userData.phase ?? 0),
          ));
          object.material.emissiveIntensity = THREE.MathUtils.lerp(0.28, 4.1, Math.pow(wave, 3));
        }
      } else if (object.userData.animate === 'molecular-kinetic-shutter') {
        object.rotation.y = Number(object.userData.baseRotationY ?? 0)
          + (0.5 + 0.5 * Math.sin(animElapsed * 0.045 + Number(object.userData.phase ?? 0))) * 0.24;
      } else if (object.userData.animate === 'molecular-disc-drift') {
        object.rotation.z = Number(object.userData.baseRotationZ ?? 0) + Math.sin(animElapsed * 0.018) * 0.018;
      } else if (object.userData.animate === 'bioanalytics-emissive-pulse') {
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          const wave = Math.max(0, Math.sin(
            animElapsed * Number(object.userData.speed ?? 0.02) * Math.PI * 2
            - Number(object.userData.phase ?? 0),
          ));
          object.material.emissiveIntensity = THREE.MathUtils.lerp(
            Number(object.userData.minIntensity ?? 0.35),
            Number(object.userData.maxIntensity ?? 3.8),
            Math.pow(wave, 3),
          );
        }
      } else if (object.userData.animate === 'bioanalytics-rotation') {
        const axis = object.userData.axis === 'x' || object.userData.axis === 'z'
          ? object.userData.axis
          : 'y';
        const step = delta * Number(object.userData.speed ?? 0.02);
        if (axis === 'x') object.rotation.x += step;
        else if (axis === 'z') object.rotation.z += step;
        else object.rotation.y += step;
      } else if (object.userData.animate === 'bioanalytics-horizontal-scan') {
        const progress = (
          animElapsed * Number(object.userData.speed ?? 0.02)
          + Number(object.userData.phase ?? 0)
        ) % 1;
        object.position.x = Number(object.userData.baseX ?? object.position.x)
          + progress * Number(object.userData.travel ?? 1);
      } else if (object.userData.animate === 'bioanalytics-path-transit') {
        const path = object.userData.path as Array<[number, number, number]>;
        if (Array.isArray(path) && path.length > 1) {
          const progress = (
            animElapsed * Number(object.userData.speed ?? 0.006)
            + Number(object.userData.phase ?? 0)
          ) % 1;
          const scaled = progress * (path.length - 1);
          const index = Math.min(path.length - 2, Math.floor(scaled));
          const localT = scaled - index;
          object.position.set(
            THREE.MathUtils.lerp(path[index][0], path[index + 1][0], localT),
            THREE.MathUtils.lerp(path[index][1], path[index + 1][1], localT) + 0.18,
            THREE.MathUtils.lerp(path[index][2], path[index + 1][2], localT),
          );
        }
      } else if (object.userData.animate === 'bioanalytics-pv-adjust') {
        object.rotation.z = Number(object.userData.baseRotationZ ?? 0)
          + Math.sin(animElapsed * 0.015 + Number(object.userData.phase ?? 0)) * 0.08;
      } else if (object.userData.animate === 'bioanalytics-focus-ring') {
        const base = 0.92 - Math.max(0, object.position.y - 1) * 0.106;
        const scale = 0.94 + Math.sin(animElapsed * 0.04 + object.position.y) * 0.06;
        object.scale.setScalar(Math.max(0.72, scale + base * 0.01));
      } else if (object.userData.animate === 'bioanalytics-ripple') {
        const progress = (
          animElapsed * 0.025 + Number(object.userData.phase ?? 0)
        ) % 1;
        const scale = Number(object.userData.baseScale ?? 1) + progress * 0.6;
        object.scale.setScalar(scale);
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          object.material.opacity = 0.8 * (1 - progress);
          object.material.transparent = true;
        }
      } else if (object.userData.animate === 'forensic-emissive-pulse') {
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          const wave = Math.max(0, Math.sin(
            animElapsed * Number(object.userData.speed ?? 0.015) * Math.PI * 2
            - Number(object.userData.phase ?? 0),
          ));
          object.material.emissiveIntensity = THREE.MathUtils.lerp(
            Number(object.userData.minIntensity ?? 0.28),
            Number(object.userData.maxIntensity ?? 3.5),
            Math.pow(wave, 3),
          );
        }
      } else if (object.userData.animate === 'forensic-rotation') {
        const axis = object.userData.axis === 'x' || object.userData.axis === 'z'
          ? object.userData.axis
          : 'y';
        const step = delta * Number(object.userData.speed ?? 0.01);
        if (axis === 'x') object.rotation.x += step;
        else if (axis === 'z') object.rotation.z += step;
        else object.rotation.y += step;
      } else if (object.userData.animate === 'forensic-path-transit') {
        const path = object.userData.path as Array<[number, number, number]>;
        if (Array.isArray(path) && path.length > 1) {
          const progress = (
            animElapsed * Number(object.userData.speed ?? 0.005)
            + Number(object.userData.phase ?? 0)
          ) % 1;
          const scaled = progress * (path.length - 1);
          const index = Math.min(path.length - 2, Math.floor(scaled));
          const localT = scaled - index;
          object.position.set(
            THREE.MathUtils.lerp(path[index][0], path[index + 1][0], localT),
            THREE.MathUtils.lerp(path[index][1], path[index + 1][1], localT),
            THREE.MathUtils.lerp(path[index][2], path[index + 1][2], localT),
          );
        }
      } else if (object.userData.animate === 'genomics-emissive-pulse') {
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          const wave = Math.max(0, Math.sin(
            animElapsed * Number(object.userData.speed ?? 0.014) * Math.PI * 2
            + Number(object.userData.phase ?? 0),
          ));
          object.material.emissiveIntensity = THREE.MathUtils.lerp(
            Number(object.userData.minIntensity ?? 0.24),
            Number(object.userData.maxIntensity ?? 3.9),
            Math.pow(wave, 3),
          );
        }
      } else if (object.userData.animate === 'genomics-rotation') {
        const axis = object.userData.axis === 'x' || object.userData.axis === 'z' ? object.userData.axis : 'y';
        const step = delta * Number(object.userData.speed ?? 0.03);
        if (axis === 'x') object.rotation.x += step;
        else if (axis === 'z') object.rotation.z += step;
        else object.rotation.y += step;
      } else if (object.userData.animate === 'genomics-vertical-read') {
        const progress = (
          animElapsed * Number(object.userData.speed ?? 0.02)
          + Number(object.userData.phase ?? 0)
        ) % 1;
        object.position.y = Number(object.userData.baseY ?? object.position.y)
          + progress * Number(object.userData.travel ?? 1);
      } else if (object.userData.animate === 'genomics-gantry-carriage') {
        const angle = animElapsed * Number(object.userData.speed ?? 0.018) + Number(object.userData.phase ?? 0);
        object.position.set(
          Number(object.userData.centerX ?? 0) + Math.cos(angle) * Number(object.userData.radiusX ?? 1),
          Number(object.userData.baseY ?? object.position.y),
          Number(object.userData.centerZ ?? 0) + Math.sin(angle) * Number(object.userData.radiusZ ?? 1),
        );
        object.rotation.y = -angle;
      } else if (object.userData.animate === 'proteomics-emissive-pulse') {
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          const wave = Math.max(0, Math.sin(
            animElapsed * Number(object.userData.speed ?? 0.012) * Math.PI * 2
            + Number(object.userData.phase ?? 0),
          ));
          object.material.emissiveIntensity = THREE.MathUtils.lerp(
            Number(object.userData.minIntensity ?? 0.2),
            Number(object.userData.maxIntensity ?? 4.2),
            Math.pow(wave, 3),
          );
        }
      } else if (object.userData.animate === 'proteomics-rotation') {
        const axis = object.userData.axis === 'x' || object.userData.axis === 'z' ? object.userData.axis : 'y';
        const step = delta * Number(object.userData.speed ?? 0.03);
        if (axis === 'x') object.rotation.x += step;
        else if (axis === 'z') object.rotation.z += step;
        else object.rotation.y += step;
      } else if (object.userData.animate === 'proteomics-signal-travel') {
        const progress = (
          animElapsed * Number(object.userData.speed ?? 0.015)
          + Number(object.userData.phase ?? 0)
        ) % 1;
        const travel = progress * Number(object.userData.travel ?? 1);
        const axis = object.userData.axis === 'x' || object.userData.axis === 'z' ? object.userData.axis : 'y';
        object.position.x = Number(object.userData.baseX ?? object.position.x) + (axis === 'x' ? travel : 0);
        object.position.y = Number(object.userData.baseY ?? object.position.y) + (axis === 'y' ? travel : 0);
        object.position.z = Number(object.userData.baseZ ?? object.position.z) + (axis === 'z' ? travel : 0);
      } else if (object.userData.animate === 'omics-emissive-pulse') {
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          const wave = Math.max(0, Math.sin(
            animElapsed * Number(object.userData.speed ?? 0.006) * Math.PI * 2
            + Number(object.userData.phase ?? 0),
          ));
          object.material.emissiveIntensity = THREE.MathUtils.lerp(
            Number(object.userData.minIntensity ?? 0.2),
            Number(object.userData.maxIntensity ?? 3.8),
            Math.pow(wave, 3),
          );
        }
      } else if (object.userData.animate === 'omics-rotation') {
        const axis = object.userData.axis === 'x' || object.userData.axis === 'z' ? object.userData.axis : 'y';
        const step = delta * Number(object.userData.speed ?? 0.012);
        if (axis === 'x') object.rotation.x += step;
        else if (axis === 'z') object.rotation.z += step;
        else object.rotation.y += step;
      } else if (object.userData.animate === 'omics-sample-transit') {
        const path = object.userData.path as Array<[number, number, number]>;
        if (Array.isArray(path) && path.length > 1) {
          const progress = (animElapsed * Number(object.userData.speed ?? 0.0028) + Number(object.userData.phase ?? 0)) % 1;
          const scaled = progress * (path.length - 1); const index = Math.min(path.length - 2, Math.floor(scaled)); const localT = scaled - index;
          object.position.set(
            THREE.MathUtils.lerp(path[index][0], path[index + 1][0], localT),
            THREE.MathUtils.lerp(path[index][1], path[index + 1][1], localT),
            THREE.MathUtils.lerp(path[index][2], path[index + 1][2], localT),
          );
        }
      } else if (object.userData.animate === 'computational-biology-rotation') {
        const axis = object.userData.axis === 'x' || object.userData.axis === 'z' ? object.userData.axis : 'y';
        const step = delta * Number(object.userData.speed ?? 0.02);
        if (axis === 'x') object.rotation.x += step;
        else if (axis === 'z') object.rotation.z += step;
        else object.rotation.y += step;
      } else if (object.userData.animate === 'computational-biology-signal-travel') {
        const progress = (animElapsed * Number(object.userData.speed ?? 0.01) + Number(object.userData.phase ?? 0)) % 1;
        const travel = progress * Number(object.userData.travel ?? 1);
        const axis = object.userData.axis === 'x' || object.userData.axis === 'z' ? object.userData.axis : 'y';
        object.position.x = Number(object.userData.baseX ?? object.position.x) + (axis === 'x' ? travel : 0);
        object.position.y = Number(object.userData.baseY ?? object.position.y) + (axis === 'y' ? travel : 0);
        object.position.z = Number(object.userData.baseZ ?? object.position.z) + (axis === 'z' ? travel : 0);
      } else if (object.userData.animate === 'computational-biology-path-transit') {
        const path = object.userData.path as Array<[number, number, number]>;
        if (Array.isArray(path) && path.length > 1) {
          const progress = (animElapsed * Number(object.userData.speed ?? 0.003) + Number(object.userData.phase ?? 0)) % 1;
          const scaled = progress * (path.length - 1); const index = Math.min(path.length - 2, Math.floor(scaled)); const localT = scaled - index;
          object.position.set(
            THREE.MathUtils.lerp(path[index][0], path[index + 1][0], localT),
            THREE.MathUtils.lerp(path[index][1], path[index + 1][1], localT),
            THREE.MathUtils.lerp(path[index][2], path[index + 1][2], localT),
          );
        }
      } else if (object.userData.animate === 'robotics-emissive-pulse') {
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          const wave = Math.max(0, Math.sin(
            animElapsed * Number(object.userData.speed ?? 0.006) * Math.PI * 2
            + Number(object.userData.phase ?? 0),
          ));
          object.material.emissiveIntensity = THREE.MathUtils.lerp(
            Number(object.userData.minIntensity ?? 0.2),
            Number(object.userData.maxIntensity ?? 3.8),
            Math.pow(wave, 3),
          );
        }
      } else if (object.userData.animate === 'robotics-rotation') {
        const axis = object.userData.axis === 'x' || object.userData.axis === 'z' ? object.userData.axis : 'y';
        const step = delta * Number(object.userData.speed ?? 0.01);
        if (axis === 'x') object.rotation.x += step;
        else if (axis === 'z') object.rotation.z += step;
        else object.rotation.y += step;
      } else if (object.userData.animate === 'robotics-path-transit') {
        const path = object.userData.path as Array<[number, number, number]>;
        if (Array.isArray(path) && path.length > 1) {
          const progress = (animElapsed * Number(object.userData.speed ?? 0.0025) + Number(object.userData.phase ?? 0)) % 1;
          const scaled = progress * (path.length - 1); const index = Math.min(path.length - 2, Math.floor(scaled)); const localT = scaled - index;
          object.position.set(
            THREE.MathUtils.lerp(path[index][0], path[index + 1][0], localT),
            THREE.MathUtils.lerp(path[index][1], path[index + 1][1], localT),
            THREE.MathUtils.lerp(path[index][2], path[index + 1][2], localT),
          );
        }
      } else if (object.userData.animate === 'biochemistry-emissive-pulse') {
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          const wave = Math.max(0, Math.sin(
            animElapsed * Number(object.userData.speed ?? 0.012) * Math.PI * 2
            + Number(object.userData.phase ?? 0),
          ));
          object.material.emissiveIntensity = THREE.MathUtils.lerp(
            Number(object.userData.minIntensity ?? 0.25),
            Number(object.userData.maxIntensity ?? 4),
            Math.pow(wave, 3),
          );
        }
      } else if (object.userData.animate === 'biochemistry-rotation') {
        const axis = object.userData.axis === 'x' || object.userData.axis === 'z' ? object.userData.axis : 'y';
        const step = delta * Number(object.userData.speed ?? 0.025);
        if (axis === 'x') object.rotation.x += step;
        else if (axis === 'z') object.rotation.z += step;
        else object.rotation.y += step;
      } else if (object.userData.animate === 'biochemistry-path-transit') {
        const path = object.userData.path as Array<[number, number, number]>;
        if (Array.isArray(path) && path.length > 1) {
          const progress = (animElapsed * Number(object.userData.speed ?? 0.0045) + Number(object.userData.phase ?? 0)) % 1;
          const scaled = progress * (path.length - 1); const index = Math.min(path.length - 2, Math.floor(scaled)); const localT = scaled - index;
          object.position.set(
            THREE.MathUtils.lerp(path[index][0], path[index + 1][0], localT),
            THREE.MathUtils.lerp(path[index][1], path[index + 1][1], localT),
            THREE.MathUtils.lerp(path[index][2], path[index + 1][2], localT),
          );
        }
      } else if (object.userData.animate === 'biochemistry-vertical-transit') {
        const progress = (animElapsed * Number(object.userData.speed ?? 0.025) + Number(object.userData.phase ?? 0)) % 1;
        object.position.y = Number(object.userData.baseY ?? object.position.y) + progress * Number(object.userData.travel ?? 1);
      } else if (object.userData.animate === 'biochemistry-kinetic-blade') {
        object.rotation.y = Number(object.userData.baseRotationY ?? 0)
          + Math.sin(animElapsed * 0.035 + Number(object.userData.phase ?? 0)) * 0.42;
      } else if (object.userData.animate === 'biochemistry-phase-drift') {
        const phase = Number(object.userData.phase ?? 0);
        object.position.x = Number(object.userData.baseX ?? object.position.x) + Math.sin(animElapsed * 0.012 + phase) * 0.28;
        object.position.z = Number(object.userData.baseZ ?? object.position.z) + Math.cos(animElapsed * 0.01 + phase) * 0.22;
      } else if (object.userData.animate === 'organic-chemistry-emissive-pulse') {
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          const wave = Math.max(0, Math.sin(
            animElapsed * Number(object.userData.speed ?? 0.012) * Math.PI * 2
            + Number(object.userData.phase ?? 0),
          ));
          object.material.emissiveIntensity = THREE.MathUtils.lerp(
            Number(object.userData.minIntensity ?? 0.2),
            Number(object.userData.maxIntensity ?? 4),
            Math.pow(wave, 3),
          );
        }
      } else if (object.userData.animate === 'organic-chemistry-rotation') {
        const axis = object.userData.axis === 'x' || object.userData.axis === 'z' ? object.userData.axis : 'y';
        const step = delta * Number(object.userData.speed ?? 0.025);
        if (axis === 'x') object.rotation.x += step;
        else if (axis === 'z') object.rotation.z += step;
        else object.rotation.y += step;
      } else if (object.userData.animate === 'organic-chemistry-sway') {
        object.rotation.y = Number(object.userData.baseRotationY ?? 0)
          + Math.sin(animElapsed * 0.034 + Number(object.userData.phase ?? 0))
          * Number(object.userData.amplitude ?? 0.18);
      } else if (object.userData.animate === 'organic-chemistry-orbit') {
        const angle = animElapsed * Number(object.userData.speed ?? 0.02) + Number(object.userData.phase ?? 0) * Math.PI * 2;
        object.position.set(
          Number(object.userData.centerX ?? 0) + Math.cos(angle) * Number(object.userData.radiusX ?? 1),
          Number(object.userData.baseY ?? object.position.y),
          Number(object.userData.centerZ ?? 0) + Math.sin(angle) * Number(object.userData.radiusZ ?? 1),
        );
      } else if (object.userData.animate === 'organic-chemistry-charge-transfer') {
        const progress = (animElapsed * Number(object.userData.speed ?? 0.02) + Number(object.userData.phase ?? 0)) % 1;
        object.position.x = THREE.MathUtils.lerp(
          Number(object.userData.startX ?? object.position.x),
          Number(object.userData.endX ?? object.position.x),
          progress,
        );
      } else if (object.userData.animate === 'inorganic-chemistry-emissive-pulse') {
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          const wave = Math.max(0, Math.sin(
            animElapsed * Number(object.userData.speed ?? 0.009) * Math.PI * 2
            + Number(object.userData.phase ?? 0),
          ));
          object.material.emissiveIntensity = THREE.MathUtils.lerp(
            Number(object.userData.minIntensity ?? 0.18),
            Number(object.userData.maxIntensity ?? 4),
            Math.pow(wave, 3),
          );
        }
      } else if (object.userData.animate === 'inorganic-chemistry-rotation') {
        const axis = object.userData.axis === 'x' || object.userData.axis === 'z' ? object.userData.axis : 'y';
        const step = delta * Number(object.userData.speed ?? 0.02);
        if (axis === 'x') object.rotation.x += step;
        else if (axis === 'z') object.rotation.z += step;
        else object.rotation.y += step;
      } else if (object.userData.animate === 'inorganic-chemistry-breathe') {
        const baseScale = object.userData.baseScale as THREE.Vector3 | undefined;
        const amount = 1 + Math.sin(animElapsed * 0.018 + Number(object.userData.phase ?? 0))
          * Number(object.userData.amplitude ?? 0.18);
        if (baseScale) object.scale.set(baseScale.x, baseScale.y * amount, baseScale.z);
      } else if (object.userData.animate === 'inorganic-chemistry-travel') {
        const start = object.userData.pathStart as [number, number, number] | undefined;
        const end = object.userData.pathEnd as [number, number, number] | undefined;
        if (start && end) {
          const progress = (animElapsed * Number(object.userData.speed ?? 0.01) + Number(object.userData.phase ?? 0)) % 1;
          object.position.set(
            THREE.MathUtils.lerp(start[0], end[0], progress),
            THREE.MathUtils.lerp(start[1], end[1], progress),
            THREE.MathUtils.lerp(start[2], end[2], progress),
          );
        }
      } else if (object.userData.animate === 'particle-physics-emissive-pulse') {
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          const wave = Math.max(0, Math.sin(
            animElapsed * Number(object.userData.speed ?? 0.007) * Math.PI * 2
            + Number(object.userData.phase ?? 0),
          ));
          object.material.emissiveIntensity = THREE.MathUtils.lerp(
            Number(object.userData.minIntensity ?? 0.18),
            Number(object.userData.maxIntensity ?? 4),
            Math.pow(wave, 3),
          );
        }
      } else if (object.userData.animate === 'particle-physics-rotation') {
        const axis = object.userData.axis === 'x' || object.userData.axis === 'z' ? object.userData.axis : 'y';
        const step = delta * Number(object.userData.speed ?? 0.006);
        if (axis === 'x') object.rotation.x += step;
        else if (axis === 'z') object.rotation.z += step;
        else object.rotation.y += step;
      } else if (object.userData.animate === 'astronomy-astrobiology-emissive-pulse') {
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          const wave = Math.max(0, Math.sin(
            animElapsed * Number(object.userData.speed ?? 0.004) * Math.PI * 2
            + Number(object.userData.phase ?? 0),
          ));
          object.material.emissiveIntensity = THREE.MathUtils.lerp(
            Number(object.userData.minIntensity ?? 0.12),
            Number(object.userData.maxIntensity ?? 3.2),
            Math.pow(wave, 3),
          );
        }
      } else if (object.userData.animate === 'astronomy-astrobiology-rotation') {
        const axis = object.userData.axis === 'x' || object.userData.axis === 'z' ? object.userData.axis : 'y';
        const step = delta * Number(object.userData.speed ?? 0.004);
        if (axis === 'x') object.rotation.x += step;
        else if (axis === 'z') object.rotation.z += step;
        else object.rotation.y += step;
      } else if (object.userData.animate === 'materials-science-emissive-pulse') {
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          const wave = Math.max(0, Math.sin(
            animElapsed * Number(object.userData.speed ?? 0.004) * Math.PI * 2
            + Number(object.userData.phase ?? 0),
          ));
          object.material.emissiveIntensity = THREE.MathUtils.lerp(
            Number(object.userData.minIntensity ?? 0.12),
            Number(object.userData.maxIntensity ?? 3.2),
            Math.pow(wave, 3),
          );
        }
      } else if (object.userData.animate === 'materials-science-rotation') {
        const axis = object.userData.axis === 'x' || object.userData.axis === 'z' ? object.userData.axis : 'y';
        const step = delta * Number(object.userData.speed ?? 0.004);
        if (axis === 'x') object.rotation.x += step;
        else if (axis === 'z') object.rotation.z += step;
        else object.rotation.y += step;
      } else if (object.userData.animate === 'electronics-emissive-pulse') {
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          const wave = Math.max(0, Math.sin(
            animElapsed * Number(object.userData.speed ?? 0.002) * Math.PI * 2
            + Number(object.userData.phase ?? 0),
          ));
          object.material.emissiveIntensity = THREE.MathUtils.lerp(
            Number(object.userData.minIntensity ?? 0.08),
            Number(object.userData.maxIntensity ?? 2.6),
            Math.pow(wave, 3),
          );
        }
      } else if (object.userData.animate === 'electronics-rotation') {
        const axis = object.userData.axis === 'x' || object.userData.axis === 'z' ? object.userData.axis : 'y';
        const step = delta * Number(object.userData.speed ?? 0.002);
        if (axis === 'x') object.rotation.x += step;
        else if (axis === 'z') object.rotation.z += step;
        else object.rotation.y += step;
      } else if (object.userData.animate === 'art-marketing-emissive-pulse') {
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          const wave = Math.max(0, Math.sin(
            animElapsed * Number(object.userData.speed ?? 0.0015) * Math.PI * 2
            + Number(object.userData.phase ?? 0),
          ));
          object.material.emissiveIntensity = THREE.MathUtils.lerp(
            Number(object.userData.minIntensity ?? 0.05),
            Number(object.userData.maxIntensity ?? 2.5),
            Math.pow(wave, 3),
          );
        }
      } else if (object.userData.animate === 'art-marketing-rotation') {
        const axis = object.userData.axis === 'x' || object.userData.axis === 'z' ? object.userData.axis : 'y';
        const step = delta * Number(object.userData.speed ?? 0.0015);
        if (axis === 'x') object.rotation.x += step;
        else if (axis === 'z') object.rotation.z += step;
        else object.rotation.y += step;
      } else if (object.userData.animate === 'entertainment-emissive-pulse') {
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          const wave = Math.max(0, Math.sin(
            animElapsed * Number(object.userData.speed ?? 0.002) * Math.PI * 2
            + Number(object.userData.phase ?? 0),
          ));
          object.material.emissiveIntensity = THREE.MathUtils.lerp(
            Number(object.userData.minIntensity ?? 0.35),
            Number(object.userData.maxIntensity ?? 4.2),
            Math.pow(wave, 3),
          );
        }
      } else if (object.userData.animate === 'entertainment-rotation') {
        const axis = object.userData.axis === 'x' || object.userData.axis === 'z' ? object.userData.axis : 'y';
        const step = delta * Number(object.userData.speed ?? 0.002);
        if (axis === 'x') object.rotation.x += step;
        else if (axis === 'z') object.rotation.z += step;
        else object.rotation.y += step;
      } else if (object.userData.animate === 'financial-emissive-pulse') {
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          const wave = Math.max(0, Math.sin(
            animElapsed * Number(object.userData.speed ?? 0.002) * Math.PI * 2
            + Number(object.userData.phase ?? 0),
          ));
          object.material.emissiveIntensity = THREE.MathUtils.lerp(
            Number(object.userData.minIntensity ?? 0.2),
            Number(object.userData.maxIntensity ?? 3.8),
            Math.pow(wave, 3),
          );
        }
      } else if (object.userData.animate === 'financial-rotation') {
        const axis = object.userData.axis === 'x' || object.userData.axis === 'z' ? object.userData.axis : 'y';
        const step = delta * Number(object.userData.speed ?? 0.002);
        if (axis === 'x') object.rotation.x += step;
        else if (axis === 'z') object.rotation.z += step;
        else object.rotation.y += step;
      } else if (object.userData.animate === 'corporate-emissive-pulse') {
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          const wave = Math.max(0, Math.sin(
            animElapsed * Number(object.userData.speed ?? 0.002) * Math.PI * 2
            + Number(object.userData.phase ?? 0),
          ));
          object.material.emissiveIntensity = THREE.MathUtils.lerp(
            Number(object.userData.minIntensity ?? 0.2),
            Number(object.userData.maxIntensity ?? 4),
            Math.pow(wave, 3),
          );
        }
      } else if (object.userData.animate === 'corporate-rotation') {
        const axis = object.userData.axis === 'x' || object.userData.axis === 'z' ? object.userData.axis : 'y';
        const step = delta * Number(object.userData.speed ?? 0.0015);
        if (axis === 'x') object.rotation.x += step;
        else if (axis === 'z') object.rotation.z += step;
        else object.rotation.y += step;
      } else if (object.userData.animate === 'environmental-science-emissive-pulse') {
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          const wave = Math.max(0, Math.sin(
            animElapsed * Number(object.userData.speed ?? 0.002) * Math.PI * 2
            + Number(object.userData.phase ?? 0),
          ));
          object.material.emissiveIntensity = THREE.MathUtils.lerp(
            Number(object.userData.minIntensity ?? 0.08),
            Number(object.userData.maxIntensity ?? 2.4),
            Math.pow(wave, 3),
          );
        }
      } else if (object.userData.animate === 'environmental-science-rotation') {
        const axis = object.userData.axis === 'x' || object.userData.axis === 'z' ? object.userData.axis : 'y';
        const step = delta * Number(object.userData.speed ?? 0.004);
        if (axis === 'x') object.rotation.x += step;
        else if (axis === 'z') object.rotation.z += step;
        else object.rotation.y += step;
      } else if (object.userData.animate === 'toxicology-emissive-pulse') {
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          const wave = Math.max(0, Math.sin(
            animElapsed * Number(object.userData.speed ?? 0.002) * Math.PI * 2
            + Number(object.userData.phase ?? 0),
          ));
          object.material.emissiveIntensity = THREE.MathUtils.lerp(
            Number(object.userData.minIntensity ?? 0.08),
            Number(object.userData.maxIntensity ?? 2.4),
            Math.pow(wave, 3),
          );
        }
      } else if (object.userData.animate === 'toxicology-rotation') {
        const axis = object.userData.axis === 'x' || object.userData.axis === 'z' ? object.userData.axis : 'y';
        const step = delta * Number(object.userData.speed ?? 0.004);
        if (axis === 'x') object.rotation.x += step;
        else if (axis === 'z') object.rotation.z += step;
        else object.rotation.y += step;
      } else if (object.userData.animate === 'residential-ever-hour-emissive-pulse') {
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          const wave = Math.max(0, Math.sin(
            animElapsed * Number(object.userData.speed ?? 0.004) * Math.PI * 2
            + Number(object.userData.phase ?? 0),
          ));
          object.material.emissiveIntensity = THREE.MathUtils.lerp(
            Number(object.userData.minIntensity ?? 0.18),
            Number(object.userData.maxIntensity ?? 2.8),
            Math.pow(wave, 3),
          );
        }
      } else if (object.userData.animate === 'residential-ever-hour-rotation') {
        const axis = object.userData.axis === 'x' || object.userData.axis === 'z' ? object.userData.axis : 'y';
        const step = delta * Number(object.userData.speed ?? 0.002);
        if (axis === 'x') object.rotation.x += step;
        else if (axis === 'z') object.rotation.z += step;
        else object.rotation.y += step;
      } else if (object.userData.animate === 'industrial-fan') {
        object.rotation.y += delta * Number(object.userData.speed ?? 0.18);
      } else if (object.userData.animate === 'industrial-curtain') {
        object.rotation.z = Math.sin(animElapsed * 0.72 + Number(object.userData.phase ?? 0)) * 0.035;
      } else if (object.userData.animate === 'industrial-chain') {
        object.rotation.z = Math.sin(animElapsed * 0.31 + Number(object.userData.phase ?? 0)) * 0.025;
      } else if (object.userData.animate === 'industrial-pump') {
        object.position.y = Number(object.userData.baseY) + Math.sin(animElapsed * 4.2) * 0.006;
      } else if (object.userData.animate === 'industrial-water') {
        object.position.y += Math.sin(animElapsed * 0.9 + Number(object.userData.phase ?? 0)) * delta * 0.0012;
      } else if (object.userData.animate === 'welcome-pool-water') {
        if (object instanceof THREE.Mesh && object.geometry instanceof THREE.BufferGeometry) {
          object.userData.waveTime = this.elapsed;
          const distSq = object.getWorldPosition(this.animationWorldPosition).distanceToSquared(this.camera.position);
          if (distSq <= 9025 || object.userData.waveInitialized !== true) {
            object.userData.waveInitialized = true;
            const position = object.geometry.getAttribute('position');
            const normal = object.geometry.getAttribute('normal');
            const amplitude = Number(object.userData.waveAmplitude ?? 0.045);
            const radius = Number(object.userData.waveRadius ?? 2.76);
            const innerRadius = radius * 0.72;
            const t1 = animElapsed * 1.7;
            const t2 = animElapsed * 1.25;
            const t3 = animElapsed * 0.9;
            for (let index = 0; index < position.count; index += 1) {
              const x = position.getX(index);
              const y = position.getY(index);
              const edgeFade = 1 - THREE.MathUtils.smoothstep(
                Math.hypot(x, y),
                innerRadius,
                radius,
              );
              const scale = (amplitude * edgeFade) / 3;
              const p1 = x * 18 + t1;
              const p2 = y * 22 - t2;
              const p3 = (x + y) * 14 + t3;
              position.setZ(index, (Math.sin(p1) + Math.sin(p2) + Math.sin(p3)) * scale);
              if (normal) {
                const dzdx = (18 * Math.cos(p1) + 14 * Math.cos(p3)) * scale;
                const dzdy = (22 * Math.cos(p2) + 14 * Math.cos(p3)) * scale;
                const invLen = 1 / Math.hypot(dzdx, dzdy, 1);
                normal.setXYZ(index, -dzdx * invLen, -dzdy * invLen, invLen);
              }
            }
            position.needsUpdate = true;
            if (normal) normal.needsUpdate = true;
          }
        }
      } else if (object.userData.animate === 'welcome-interior-ring') {
        const ringSpeed = Number(object.userData.rotationSpeed ?? 0.06);
        if (object.userData.rotationAxis === 'y') {
          object.rotation.y += delta * ringSpeed;
        } else {
          object.rotation.z += delta * ringSpeed;
        }
      } else if (object.userData.animate === 'industrial-moving-light') {
        object.position.x = Math.sin(animElapsed * 0.26) * 0.72;
        if (object instanceof THREE.Light) object.intensity = 1.45 + Math.sin(animElapsed * 0.43) * 0.55;
      } else if (object.userData.animate === 'industrial-flicker') {
        const flicker = Math.sin(animElapsed * 13.7) * Math.sin(animElapsed * 4.31) > -0.24 ? 1 : 0.08;
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          object.material.emissiveIntensity = 0.35 + flicker * 3.2;
        }
      } else if (object.userData.animate === 'industrial-beacon') {
        const pulse = Math.sin(animElapsed * 4.6 + Number(object.userData.phase ?? 0)) > 0.6 ? 1 : 0.16;
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
          object.material.emissiveIntensity = 0.25 + pulse * 4.4;
        }
        object.scale.setScalar(0.96 + pulse * 0.09);
      } else if (object.userData.animate === 'industrial-steam') {
        const phase = Number(object.userData.phase ?? 0);
        object.position.y = Number(object.userData.baseY) + ((animElapsed * 0.055 + phase * 0.08) % 0.34);
        object.position.x += Math.sin(animElapsed * 0.32 + phase) * delta * 0.006;
        if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshBasicMaterial) {
          object.material.opacity = 0.045 + (0.5 + 0.5 * Math.sin(animElapsed * 0.6 + phase)) * 0.08;
        }
      } else if (object.userData.animate === 'industrial-conveyor') {
        object.position.x = Number(object.userData.baseX) + ((animElapsed * 0.018) % 0.08);
      } else if (object.userData.animate === 'industrial-truck-vibration') {
        object.position.y = Number(object.userData.baseY) + Math.sin(animElapsed * 17) * 0.002;
      } else if (object.userData.animate === 'industrial-camera') {
        object.rotation.y = Number(object.userData.baseRotationY) + Math.sin(animElapsed * 0.22) * 0.18;
      } else if (object.userData.animate === 'industrial-ground-mist') {
        object.position.x = Number(object.userData.baseX) + Math.sin(animElapsed * 0.11 + Number(object.userData.phase ?? 0)) * 0.28;
      } else if (object.userData.animate === 'academic-tree-wind') {
        updateAcademicTreeWind(object, animElapsed);
      } else if (object.userData.animate === 'academic-fountain') {
        const distance = object.getWorldPosition(this.animationWorldPosition).distanceTo(this.camera.position);
        updateAcademicFountain(object, animElapsed, delta, distance);
        this.academicAudio.setFountain(getAcademicFountainState(object)?.waterFlow ?? 0, distance);
      }
    });
    this.worldStreaming.syncRuntimeAnimatedObjects(activeAnimatedObjects);

    if (cerebrumRoot) {
      updateCerebrumLibrary(cerebrumRoot, delta, this.camera);
      const roomId = getCerebrumLibraryRoomAt(cerebrumRoot, this.camera.position, 'world');
      const walkState = this.walkController.getSnapshot();
      const roomName = roomId ?? (insideCerebrum ? walkState.roomId : null);
      this.walkController.setRoomContext(insideCerebrum ? roomName : null);
      const windowProximity = roomName && /vestibule|reading|stair|catalogue|office/i.test(roomName) ? 0.72 : 0.16;
      this.academicAudio.setLibraryContext({
        inside: insideCerebrum,
        roomId: roomName,
        windowProximity,
        surface: walkState.surfaceKind,
        speed: this.mode === 'walk' ? walkState.speedMetresPerSecond / 10 : 0,
        quiet: getCerebrumLibraryState(cerebrumRoot)?.quietMode ?? false,
      });
    } else {
      this.walkController.setRoomContext(null);
      this.academicAudio.setLibraryContext({ inside: false, speed: 0 });
    }

    if (this.cameraTween && this.mode !== 'walk') {
      const now = performance.now();
      const linear = THREE.MathUtils.clamp((now - this.cameraTween.startedAt) / this.cameraTween.duration, 0, 1);
      const eased = 1 - Math.pow(1 - linear, 3);
      this.camera.position.lerpVectors(this.cameraTween.positionFrom, this.cameraTween.positionTo, eased);
      this.controls.target.lerpVectors(this.cameraTween.targetFrom, this.cameraTween.targetTo, eased);
      if (linear >= 1) this.cameraTween = null;
    }
    this.refreshSelectionBounds();
    this.updateLabels();
  }

  private render() {
    if (this.syntheticShore) {
      this.renderer.render(this.syntheticShore.scene, this.syntheticShore.camera);
      return;
    }
    const library = this.getCerebrumLibraryRoot();
    const libraryView = Boolean(
      library
      && (this.cerebrumLibraryInspectionActive
        || isPointInsideCerebrumLibrary(library, this.camera.position, 'world')),
    );
    // Full-scene SAO/bloom is intentionally a High-quality feature. The
    // default Medium tier keeps the large island responsive while local
    // emissive lamps still provide the library's restrained glow.
    if (libraryView && this.graphicsQuality === 'high') this.composer.render();
    else this.renderer.render(this.scene, this.camera);
    if (this.labelRoot.visible && this.labelRenderDirty) {
      this.labelRenderer.render(this.labelScene, this.camera);
      this.labelRenderDirty = false;
    }
  }

  private getGpuWarmupProfile(object: THREE.Mesh) {
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    const objectProfile = object instanceof THREE.BatchedMesh
      ? `batched:${Boolean((object as THREE.BatchedMesh & { _colorsTexture?: THREE.Texture | null })._colorsTexture)}`
      : object instanceof THREE.InstancedMesh
        ? `instanced:${Boolean(object.instanceColor)}`
        : 'mesh';
    return materials.map((material) => {
      const resourceRevision = runtimeMaterialRevision(material, this.gpuMaterialRevisions);
      const physical = material as THREE.MeshPhysicalMaterial;
      const mapped = material as THREE.MeshStandardMaterial & {
        alphaHash?: boolean;
        customProgramCacheKey?: () => string;
      };
      const textureProfile = [
        mapped.map,
        mapped.normalMap,
        mapped.roughnessMap,
        mapped.metalnessMap,
        mapped.emissiveMap,
        mapped.alphaMap,
        mapped.aoMap,
        mapped.lightMap,
      ].map(Boolean).join('');
      return [
        objectProfile,
        material.type,
        material.side,
        material.transparent,
        mapped.alphaHash === true,
        material.vertexColors,
        physical.transmission > 0,
        textureProfile,
        Object.entries(object.geometry.attributes).map(([name, attribute]) => `${name}:${attribute.itemSize}`).sort().join(','),
        object instanceof THREE.InstancedMesh ? Boolean(object.instanceColor) : false,
        Boolean(object.receiveShadow),
        material instanceof THREE.ShaderMaterial ? material.version : 0,
        resourceRevision,
        mapped.fog,
        material.toneMapped,
        mapped.alphaTest > 0,
        Boolean(mapped.flatShading),
        JSON.stringify((material as THREE.ShaderMaterial).defines ?? {}),
        [physical.clearcoat, physical.sheen, physical.iridescence, physical.anisotropy, physical.dispersion].map((value) => Number(value ?? 0) > 0).join(','),
        material.customProgramCacheKey(),
      ].join(':');
    }).join('|');
  }

  private warmPackageGpu(
    _packageId: string,
    detailRoot: THREE.Group,
    onWarmStart: () => void,
  ) {
    const queued = this.gpuPackageWarmupQueue.then(
      () => {
        onWarmStart();
        if (this.worldStreaming.isFullIslandDetail()
          && this.graphicsQuality === 'medium'
          && this.mode !== 'edit'
          && !this.productionExportActive) {
          // Package batching is already complete at this point. Swap only the
          // live runtime materials before shader compilation and buffer warm-up;
          // detached authored sources remain exact collision/export authority.
          this.applyMediumFullMaterialTier(detailRoot);
          this.applyMediumPhysicalFallback(detailRoot);
        }
        return this.performPackageGpuWarmup(detailRoot);
      },
      () => {
        onWarmStart();
        if (this.worldStreaming.isFullIslandDetail()
          && this.graphicsQuality === 'medium'
          && this.mode !== 'edit'
          && !this.productionExportActive) {
          this.applyMediumFullMaterialTier(detailRoot);
          this.applyMediumPhysicalFallback(detailRoot);
        }
        return this.performPackageGpuWarmup(detailRoot);
      },
    );
    this.gpuPackageWarmupQueue = queued.catch(() => undefined);
    return queued;
  }

  private waitForGpuWarmupFrame() {
    return new Promise<void>((resolve) => {
      if (document.hidden) window.setTimeout(resolve, 0);
      else requestAnimationFrame(() => resolve());
    });
  }

  private async warmPackageRuntimeBuffers(detailRoot: THREE.Object3D, preparedSources?: readonly THREE.Mesh[]) {
    if (this.disposed || !this.isWebglReady()) return;
    const sources: THREE.Mesh[] = [];
    if (preparedSources) sources.push(...preparedSources);
    else detailRoot.traverseVisible((object) => {
      if (object instanceof THREE.Mesh && object.userData.gpuBatchSource !== true
        && object.userData.gpuBatchMetadataAnchor !== true && object.userData.gpuAuthoredMetadataAnchor !== true
        && object.geometry.getAttribute('position')) sources.push(object);
    });
    const warmScene = new THREE.Scene();
    warmScene.matrixWorldAutoUpdate = false;
    warmScene.environment = this.scene.environment;
    warmScene.environmentIntensity = this.scene.environmentIntensity;
    warmScene.fog = this.scene.fog;
    const warmProxyGroup = new THREE.Group();
    warmProxyGroup.matrixAutoUpdate = false;
    warmScene.add(warmProxyGroup);
    const envelope = detailRoot.parent;
    const envelopeVisible = envelope?.visible;
    if (envelope) envelope.visible = true;
    this.scene.traverseVisible((object) => {
      if (!(object instanceof THREE.Light)) return;
      const light = object.clone(false);
      object.updateWorldMatrix(true, false);
      light.matrixAutoUpdate = false;
      light.matrix.copy(object.matrixWorld);
      light.matrixWorld.copy(object.matrixWorld);
      // Use the already-owned shadow resources without generating another map.
      if (object instanceof THREE.DirectionalLight && light instanceof THREE.DirectionalLight) {
        light.target = object.target;
        light.shadow.map = object.shadow.map;
        light.shadow.matrix.copy(object.shadow.matrix);
      }
      warmScene.add(light);
    });
    if (envelope) envelope.visible = envelopeVisible!;
    const warmCamera = new THREE.OrthographicCamera(-100_000,100_000,100_000,-100_000,0.01,1_000_000);
    warmCamera.position.set(0,0,100_000);
    warmCamera.lookAt(0,0,0);
    warmCamera.updateMatrixWorld();
    const viewport = new THREE.Vector4();
    const scissor = new THREE.Vector4();
    for (let cursor = 0; cursor < sources.length;) {
      if (this.disposed || !this.isWebglReady()) return;
      const startedAt = performance.now();
      do {
        const object = sources[cursor++];
        if (!object.parent) continue;
        const visible = object.visible, culled = object.frustumCulled;
        const savedChildren = object.children;
        const batched = object instanceof THREE.BatchedMesh ? object : null;
        const perObjectCulled = batched?.perObjectFrustumCulled, sorted = batched?.sortObjects;
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        const writes = materials.map((material) => material.colorWrite);
        this.renderer.getViewport(viewport);
        this.renderer.getScissor(scissor);
        const scissorTest = this.renderer.getScissorTest(), autoClear = this.renderer.autoClear;
        const shadowUpdate = this.renderer.shadowMap.autoUpdate, shadowNeedsUpdate = this.renderer.shadowMap.needsUpdate;
        const target = this.renderer.getRenderTarget();
        try {
          warmProxyGroup.children[0] = object;
          if (savedChildren.length > 0) object.children = [];
          object.visible = true;
          object.frustumCulled = false;
          if (batched) { batched.perObjectFrustumCulled = false; batched.sortObjects = false; }
          materials.forEach((material) => { material.colorWrite = false; });
          // The default framebuffer retains exactly the normal tone-mapping and
          // output shader path. Disable color writes and limit coverage to one
          // pixel; a separate render target silently creates different programs.
          this.renderer.setRenderTarget(null);
          this.renderer.setViewport(0,0,1,1);
          this.renderer.setScissor(0,0,1,1);
          this.renderer.setScissorTest(true);
          this.renderer.autoClear = false;
          this.renderer.shadowMap.autoUpdate = false;
          this.renderer.shadowMap.needsUpdate = false;
          this.renderer.render(warmScene,warmCamera);
        } finally {
          warmProxyGroup.children.length = 0;
          if (savedChildren.length > 0) object.children = savedChildren;
          materials.forEach((material,i) => { material.colorWrite = writes[i]; });
          this.renderer.setRenderTarget(target);
          this.renderer.setViewport(viewport);
          this.renderer.setScissor(scissor);
          this.renderer.setScissorTest(scissorTest);
          this.renderer.autoClear = autoClear;
          this.renderer.shadowMap.autoUpdate = shadowUpdate;
          this.renderer.shadowMap.needsUpdate = shadowNeedsUpdate;
          object.visible = visible;
          object.frustumCulled = culled;
          if (batched) { batched.perObjectFrustumCulled = perObjectCulled!; batched.sortObjects = sorted!; }
        }
      } while(cursor < sources.length && performance.now()-startedAt < 4);
      if (cursor < sources.length) await this.waitForGpuWarmupFrame();
    }
    warmProxyGroup.children.length = 0;
    warmScene.clear();
  }

  private async compileGpuPrograms(compileRoot: THREE.Object3D): Promise<boolean> {
    const generation = this.webglRecoveryGeneration;
    if (this.disposed || this.webglRecoveryPhase === 'lost') return false;
    const materials = this.renderer.compile(compileRoot, this.camera, this.scene);

    // Three r178's compileAsync polls currentProgram from a timer without
    // checking material disposal. Streaming eviction and page teardown can
    // remove that program while compilation is pending. Own the polling
    // lifetime here so cancellation cannot throw outside the returned promise.
    return new Promise<boolean>((resolve, reject) => {
      let timer: number | undefined;
      let settled = false;
      const listeners = new Map<THREE.Material, () => void>();
      const finish = (completed: boolean, error?: unknown) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        listeners.forEach((listener, material) => material.removeEventListener('dispose', listener));
        if (error !== undefined) reject(error);
        else resolve(completed);
      };
      materials.forEach((material) => {
        const onDispose = () => finish(false);
        listeners.set(material, onDispose);
        material.addEventListener('dispose', onDispose);
      });
      const checkReady = () => {
        if (settled) return;
        if (this.disposed || generation !== this.webglRecoveryGeneration) {
          finish(false);
          return;
        }
        try {
          materials.forEach((material) => {
            const properties = this.renderer.properties.get(material) as {
              currentProgram?: { isReady: () => boolean };
            };
            if (!properties.currentProgram) {
              throw new Error(`GPU warmup lost the program for active material ${material.name || material.type}.`);
            }
            if (properties.currentProgram.isReady()) materials.delete(material);
          });
          if (materials.size === 0) finish(true);
          else timer = window.setTimeout(checkReady, 10);
        } catch (error) {
          finish(false, error);
        }
      };
      if (this.renderer.extensions.has('KHR_parallel_shader_compile')) checkReady();
      else timer = window.setTimeout(checkReady, 10);
    });
  }

  private async performPackageGpuWarmup(detailRoot: THREE.Object3D): Promise<void> {
    if (this.disposed || !this.isWebglReady()) return;
    const generation = this.webglRecoveryGeneration;
    // A hidden incoming envelope still contributes its lights to the scene it
    // will enter. Restore visibility before any await, so no partial package can render.
    const envelope = detailRoot.parent;
    const lightingProfile = () => {
      const lights: string[] = [];
      this.scene.traverseVisible((object) => {
        if (object instanceof THREE.Light) lights.push(object.type + ':' + Number(object.castShadow));
      });
      return [lights.sort().join(','), this.scene.environment?.uuid ?? '', this.scene.fog?.constructor.name ?? '',
        this.renderer.shadowMap.enabled, this.renderer.toneMapping, this.renderer.outputColorSpace, this.webglRecoveryGeneration].join('|');
    };
    const withIncomingLights = <T>(operation: () => T): T => {
      const visible = envelope?.visible;
      if (envelope) envelope.visible = true;
      try { return operation(); }
      finally { if (envelope) envelope.visible = visible!; }
    };
    const sceneProfile = withIncomingLights(lightingProfile);
    const sourceSet = new Set<THREE.Mesh>();
    const collect = (object: THREE.Object3D) => {
      if (object instanceof THREE.Mesh
        && object.userData.gpuBatchSource !== true
        && object.userData.gpuBatchMetadataAnchor !== true
        && object.userData.gpuAuthoredMetadataAnchor !== true) sourceSet.add(object);
    };
    // Incoming lights change shader variants for the already-visible world too.
    // Warm those variants before the envelope swap instead of recompiling an
    // entire island in the first normal frame after a light-bearing package enters.
    this.scene.traverseVisible(collect);
    detailRoot.traverseVisible(collect);
    const sources = [...sourceSet];
    const uploads: THREE.Mesh[] = [];
    // Compile the real draw paths. A profile cap or a substitute box misses
    // attributes, lighting and instancing variants, causing first-use stalls.
    for (let cursor = 0; cursor < sources.length;) {
      if (this.disposed || generation !== this.webglRecoveryGeneration || !this.isWebglReady()) return;
      const candidates = sources.slice(cursor, cursor + 8);
      cursor += candidates.length;
      const pending = candidates.filter((object) => this.warmedRuntimeMeshes.get(object)
        !== sceneProfile + '|' + this.getGpuWarmupProfile(object));
      if (!pending.length) continue;
      const compileRoot = new THREE.Group();
      compileRoot.traverse = (visit) => { visit(compileRoot); pending.forEach(visit); };
      const compilation = withIncomingLights(() => this.compileGpuPrograms(compileRoot));
      if (!await compilation) {
        if (this.disposed || generation !== this.webglRecoveryGeneration || !this.isWebglReady()) return;
        await this.waitForGpuWarmupFrame();
        return this.performPackageGpuWarmup(detailRoot);
      }
      pending.forEach((object) => {
        const profile = this.getGpuWarmupProfile(object);
        this.warmedRuntimeMeshes.set(object, sceneProfile + '|' + profile);
        uploads.push(object);
      });
      await this.waitForGpuWarmupFrame();
    }
    await this.warmPackageRuntimeBuffers(detailRoot, uploads);
  }

  private isWebglReady() {
    return this.webglRecoveryPhase !== 'lost';
  }

  private resize() {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(width, height, false);
    this.composer.setSize(width, height);
    this.labelRenderer.setSize(width, height);
    this.labelRenderDirty = true;
    this.camera.aspect = width / height;
    applyPerspectiveLens(this.camera);
    this.syntheticShore?.resize(width, height);
  }

  isSyntheticShoreActive() {
    return this.shoreLoading || this.syntheticShore !== null;
  }

  focusSyntheticPier() {
    if (this.isSyntheticShoreActive()) this.exitSyntheticShore();
    if (this.mode !== 'explore') this.setMode('explore');
    this.clearSelection('system');
    this.animateCamera(
      new THREE.Vector3(-42, 44, -ISLAND_RADIUS - 58),
      new THREE.Vector3(-5, 0.8, -ISLAND_RADIUS - 14),
      850,
    );
  }

  async enterSyntheticShore(source: 'explore-click' | 'walk-approach' = 'explore-click') {
    if (this.isSyntheticShoreActive() || this.disposed) return;
    if (this.mode !== 'explore' && this.mode !== 'walk') return;
    const request = ++this.shoreRequest;
    this.shoreLoading = true;
    this.shoreApproachArmed = false;
    this.shoreReturn = {
      position: this.camera.position.clone(),
      direction: this.camera.getWorldDirection(new THREE.Vector3()),
      exposure: this.renderer.toneMappingExposure,
      focus: document.activeElement instanceof HTMLElement ? document.activeElement : null,
    };
    this.cameraTween = null;
    this.controls.enabled = false;
    if (this.mode === 'walk') this.walkController.exit();
    this.labelRenderer.domElement.hidden = true;
    document.body.classList.add('synthetic-shore-active');
    const ui = new SyntheticShoreUI(() => this.exitSyntheticShore());
    const overlay = ui.element;
    this.shoreUI = ui;
    this.container.appendChild(overlay);
    this.shoreOverlay = overlay;
    (overlay.querySelector('[data-shore-exit]') as HTMLButtonElement).focus();
    try {
      const { SyntheticShoreScene } = await import('./SyntheticShoreScene');
      if (this.disposed || request !== this.shoreRequest) return;
      const shore = new SyntheticShoreScene(this.renderer, () => this.exitSyntheticShore(), {
        speedKilometresPerHour: this.walkController.getWalkSpeedKilometresPerHour(),
        turboEnabled: this.walkController.isTurboEnabled(),
      });
      this.syntheticShore = shore;
      shore.scene.userData.entrySource = source;
      shore.resize(this.container.clientWidth, this.container.clientHeight);
      this.renderer.toneMappingExposure = 1.08;
      shore.update(0, this.elapsed);
      this.shoreLoading = false;
      ui.bindScene(shore);
      this.resetFrameTimingWindows(true);
    } catch (error) {
      if (request !== this.shoreRequest || this.disposed) return;
      this.exitSyntheticShore();
      this.callbacks.onError?.('Unable to open Synthetic Shore. Please try the pier again.', error);
    }
  }

  exitSyntheticShore() {
    if (!this.isSyntheticShoreActive()) return;
    ++this.shoreRequest;
    this.syntheticShore?.dispose();
    this.syntheticShore = null;
    this.shoreLoading = false;
    this.shoreUI?.dispose();
    this.shoreUI = null;
    this.shoreOverlay?.remove();
    this.shoreOverlay = null;
    document.body.classList.remove('synthetic-shore-active');
    this.labelRenderer.domElement.hidden = false;
    this.controls.enabled = this.mode !== 'walk';
    const saved = this.shoreReturn;
    if (saved) {
      this.renderer.toneMappingExposure = saved.exposure;
      if (this.mode === 'walk' && !this.disposed) this.walkController.enter(saved.position, saved.direction);
      saved.focus?.focus({ preventScroll: true });
    }
    this.shoreReturn = null;
    this.shoreApproachArmed = false;
    this.renderer.domElement.style.cursor = this.mode === 'walk' ? 'crosshair' : 'grab';
    this.resetFrameTimingWindows(true);
    this.clock.getDelta();
    this.labelRenderDirty = true;
  }

  getSyntheticShoreSnapshot() {
    return {
      active: this.isSyntheticShoreActive(),
      loading: this.shoreLoading,
      entry: SYNTHETIC_PIER_ENTRY.toArray(),
      entrySource: this.syntheticShore?.scene.userData.entrySource ?? null,
      scene: this.syntheticShore?.getSnapshot() ?? null,
    };
  }

  getIslandCygnusSnapshot() { return this.islandCygnus.getSnapshot(this.camera); }

  private intersectsEditableSibling(definition: SceneDefinition, group: THREE.Group) {
    const parent = group.parent;
    if (!parent) return false;
    const selectedBox = this.getSelectableBounds(definition.id, true)?.clone()
      ?? new THREE.Box3().setFromObject(group);
    const parentSelectableId = group.userData.parentSelectableId as string | undefined;
    const definitionWorkspace = (definition as any).workspace;
    const editingAuthoredInterior = definitionWorkspace === 'interior'
      && this.activeInteriorBuildingId !== null
      && this.getEditorInterior(this.activeInteriorBuildingId)?.userData.authoredEditorInterior === true;

    for (const child of parent.children) {
      if (child === group || child.name === 'EDITOR__TRANSFORM_GIZMO' || child.name === 'EDITOR__SELECTION_BOUNDS') continue;
      if (definition.category === 'authored-interior' && child.userData.authoredInteriorComponent !== true) continue;
      const childId = String(child.userData.individualSelectableId ?? child.userData.selectableId ?? '');
      if (editingAuthoredInterior) {
        const editableChild = childId ? this.definitions.get(childId) : null;
        if (!editableChild
          || !(
            editableChild.category === 'authored-interior'
            || (
              (editableChild.category === 'editor' || editableChild.category === 'imported')
              && editableChild.workspace === 'interior'
              && editableChild.parentBuildingId === this.activeInteriorBuildingId
            )
          )) continue;
      }
      // Individually editable facilities share a district root with roads,
      // landscape, metadata anchors, and package-wide GPU batches. Only other
      // registered facility roots are valid overlap blockers.
      if (parentSelectableId) {
        if (!childId || childId === parentSelectableId || this.objectGroups.get(childId) !== child) continue;
        const siblingDefinition = this.definitions.get(childId);
        if (!siblingDefinition
          || !('parentDistrictId' in siblingDefinition)
          || siblingDefinition.parentDistrictId !== parentSelectableId) continue;
      }
      const childDefinition = childId ? this.definitions.get(childId) : null;
      if (childDefinition && (childDefinition as any).collisionEnabled === false) continue;
      const childBox = childId
        ? this.getSelectableBounds(childId, true) ?? new THREE.Box3().setFromObject(child)
        : new THREE.Box3().setFromObject(child);
      if (selectedBox.intersectsBox(childBox)) return true;
    }
    return false;
  }

  private invalidateSelectableBounds(id?: string) {
    if (!id) {
      this.selectableBoundsCache.clear();
      this.pickPackageBounds.clear();
      this.selectionBoundsDirty = true;
      return;
    }
    this.selectableBoundsCache.delete(id);
    const definition = this.definitions.get(id);
    const parentDistrictId = definition && 'parentDistrictId' in definition
      ? definition.parentDistrictId
      : null;
    if (parentDistrictId) {
      this.selectableBoundsCache.delete(parentDistrictId);
      this.pickPackageBounds.delete(parentDistrictId);
    }
    this.pickPackageBounds.delete(id);
    if (this.selectedId === id || this.selectedId === parentDistrictId) this.selectionBoundsDirty = true;
  }

  private getSelectableBounds(id: string, force = false) {
    if (!force) {
      const cached = this.selectableBoundsCache.get(id);
      if (cached) return cached;
    }
    const group = this.objectGroups.get(id);
    if (!group) return null;
    group.updateWorldMatrix(true, true);
    const authoredLocalBounds = group.userData.authoredLocalBounds as THREE.Box3 | undefined;
    const authoredBounds = group.userData.authoredWorldBounds as THREE.Box3 | { min?: number[]; max?: number[] } | undefined;
    const bounds = new THREE.Box3();
    if (authoredLocalBounds instanceof THREE.Box3 && !authoredLocalBounds.isEmpty()) {
      bounds.copy(authoredLocalBounds).applyMatrix4(group.matrixWorld);
    } else if (authoredBounds instanceof THREE.Box3 && !authoredBounds.isEmpty()) {
      bounds.copy(authoredBounds);
    } else {
      const serializedBounds = authoredBounds as { min?: number[]; max?: number[] } | undefined;
      if (serializedBounds?.min?.length === 3 && serializedBounds.max?.length === 3) {
        bounds.min.fromArray(serializedBounds.min);
        bounds.max.fromArray(serializedBounds.max);
      } else bounds.setFromObject(group, true);
    }
    if (bounds.isEmpty()) {
      const center = group.getWorldPosition(this.labelWorldPosition);
      bounds.setFromCenterAndSize(center, new THREE.Vector3(0.25, 0.25, 0.25));
    }
    this.selectableBoundsCache.set(id, bounds);
    return bounds;
  }

  private refreshSelectionBounds() {
    if (!this.selectedId) {
      this.selectionBox.visible = false;
      this.lastSelectionBoundsId = null;
      return;
    }
    const group = this.objectGroups.get(this.selectedId);
    if (!group || !group.visible) {
      this.selectionBox.visible = false;
      return;
    }
    if (this.lastSelectionBoundsId !== this.selectedId) this.selectionBoundsDirty = true;
    if (this.selectionBoundsDirty) {
      const bounds = this.getSelectableBounds(this.selectedId, true);
      if (!bounds) {
        this.selectionBox.visible = false;
        return;
      }
      this.selectionBounds.copy(bounds);
      this.lastSelectionBoundsId = this.selectedId;
      this.selectionBoundsDirty = false;
    }
    this.selectionBox.box = this.selectionBounds;
    this.selectionBox.visible = true;
  }

  private animateCamera(position: THREE.Vector3, target: THREE.Vector3, duration = 1100) {
    this.cameraTween = {
      startedAt: performance.now(),
      duration,
      positionFrom: this.camera.position.clone(),
      positionTo: position.clone(),
      targetFrom: this.controls.target.clone(),
      targetTo: target.clone(),
    };
  }

  select(id: string, source: 'scene' | 'ui' | 'system' = 'ui') {
    const definition = this.definitions.get(id);
    const group = this.objectGroups.get(id);
    if (!definition || !group) return;
    if (
      this.activeInteriorBuildingId &&
      !(
        ((definition.category === 'editor' && definition.workspace === 'interior') ||
          (definition.category === 'imported' && definition.workspace === 'interior') ||
          definition.category === 'authored-interior') &&
        definition.parentBuildingId === this.activeInteriorBuildingId
      )
    ) {
      return;
    }
    if (this.selectedId) {
      const previousLabel = this.labels.get(this.selectedId)?.anchor.element;
      previousLabel?.classList.remove('selected');
    }
    this.selectedId = id;
    if (group.userData.constructionPending === true) {
      void this.ensurePackageReady(id).then(() => {
        if (this.selectedId === id && !this.disposed) this.select(id, source);
      }).catch(() => undefined);
    }
    this.selectionBoundsDirty = true;
    const packageId = this.worldStreaming.findPackageId(group);
    if (packageId) this.worldStreaming.prioritizeFullIslandPackage(packageId);
    if (this.graphicsQuality === 'high' && this.worldStreaming.isFullIslandDetail()) {
      this.applyFullIslandMaterialPolicy();
    }
    this.updateWorldStreaming(this.cerebrumLibraryPresence || this.cerebrumLibraryInspectionActive, true);
    this.applyEditDistrictIsolation();
    this.updateLabels(true);
    const label = this.labels.get(id)?.anchor.element;
    label?.classList.add('selected');
    this.refreshSelectionBounds();
    if (this.mode === 'edit') {
      this.transformControls.attach(group);
      this.transformControls.getHelper().visible = true;
    }
    this.callbacks.onSelection?.(definition, source);
  }

  clearSelection(source: 'scene' | 'ui' | 'system' = 'ui') {
    if (this.selectedId) this.labels.get(this.selectedId)?.anchor.element.classList.remove('selected');
    this.selectedId = null;
    this.lastSelectionBoundsId = null;
    this.selectionBoundsDirty = true;
    this.selectionBox.visible = false;
    this.transformControls.detach();
    this.transformControls.getHelper().visible = false;
    this.restoreEditDistrictIsolation();
    if (this.graphicsQuality === 'high' && this.worldStreaming.isFullIslandDetail()) {
      this.applyFullIslandMaterialPolicy();
    }
    this.updateWorldStreaming(this.cerebrumLibraryPresence || this.cerebrumLibraryInspectionActive, true);
    this.updateLabels(true);
    this.callbacks.onSelection?.(null, source);
  }

  setMode(mode: ViewMode) {
    if (this.pendingConstruction.size > 0 && (mode === 'walk' || mode === 'edit')) { this.requestedMode = mode; return; }
    this.requestedMode = null;
    if (this.isSyntheticShoreActive()) this.exitSyntheticShore();
    const previousMode = this.mode;
    if (previousMode === 'edit' && mode !== 'edit') this.restoreEditDistrictIsolation();
    // Resolve the occupied room before WALK teardown changes visibility or
    // clears the generated-interior runtime marker. The inverse transition can
    // then reopen the same authoritative room instead of revealing the island
    // around a camera that is still physically inside the building.
    const occupiedWalkInteriorBuildingId = previousMode === 'walk'
      ? this.getCurrentInteriorBuildingId()
      : null;
    const suspendedWalkReturnState = occupiedWalkInteriorBuildingId
      && this.suspendedWalkInteriorState?.buildingId === occupiedWalkInteriorBuildingId
      ? this.suspendedWalkInteriorState.returnState
      : null;
    const interiorWalkBuildingId = mode === 'walk' ? this.activeInteriorBuildingId : null;
    const interiorWalkTarget = interiorWalkBuildingId
      ? this.getEditorInterior(interiorWalkBuildingId)
      : null;
    const interiorWalkSpawn = interiorWalkTarget
      ? this.getInteriorWalkSpawn(interiorWalkTarget)
      : null;
    // Fountain top-down inspection uses a Z-axis up vector. Every normal
    // world mode starts from canonical Y-up so that orbit, plan, and WALK
    // controls cannot inherit a rolled camera.
    this.camera.up.set(0, 1, 0);
    this.setAcademicFountainInspectionControls(false);
    this.setCerebrumLibraryInspectionControls(false);
    if (this.activeInteriorBuildingId && mode !== 'edit') {
      const returnState = this.interiorReturnState;
      // Interior → WALK owns an explicit room-floor handoff. Every exterior
      // mode should instead recover the exact camera/target that was saved
      // before Interior Edit, otherwise a later Explore → WALK projection
      // starts from the cutaway camera inside the building shell.
      this.exitInterior(mode !== 'walk');
      this.suspendedWalkInteriorState = mode === 'walk' && interiorWalkBuildingId && returnState
        ? { buildingId: interiorWalkBuildingId, returnState }
        : null;
    }
    // Release the WALK-only envelope before Interior Edit records its own
    // isolation state. Capturing already-hidden roots would make the room and
    // exterior restore each other incorrectly on the next transition.
    if (previousMode === 'walk' && mode !== 'walk') {
      this.restoreRuntimeWalkInteriorIsolation();
    }
    if (mode !== 'walk' && this.activeGeneratedWalkInteriorBuildingId) {
      const generatedWalkInterior = this.interiorGroups.get(this.activeGeneratedWalkInteriorBuildingId);
      if (generatedWalkInterior) generatedWalkInterior.visible = false;
      this.activeGeneratedWalkInteriorBuildingId = null;
    }
    if (previousMode === 'walk' && mode !== 'walk') {
      this.walkController.exit();
      const forward = this.camera.getWorldDirection(new THREE.Vector3());
      this.controls.target.copy(this.camera.position).addScaledVector(forward, 12);
      this.camera.fov = mode === 'plan' ? 34 : 42;
      this.camera.near = 0.65;
      applyPerspectiveLens(this.camera, this.camera.fov);
      this.renderer.domElement.style.cursor = 'grab';
    }
    this.mode = mode;
    this.syncEnvironment();
    this.setGroundRoadDepthMode(mode === 'walk');
    this.controls.enabled = mode !== 'walk';
    this.controls.enableRotate = mode !== 'plan' && mode !== 'walk';
    this.controls.enablePan = true;
    this.transformControls.detach();
    this.transformControls.getHelper().visible = false;
    if (mode === 'walk') {
      this.cameraTween = null;
      const preservedDirection = this.camera.getWorldDirection(new THREE.Vector3());
      // Preserve the viewed location: exterior Explore/Plan/Edit cameras are
      // projected vertically onto their local walkable surface. If that X/Z
      // is outside the island or obstructed, the orbit target is tried next;
      // only then does WalkController use its global recovery anchor.
      const exteriorRecoverySpawn = new THREE.Vector3(
        0,
        ISLAND_SURFACE_Y,
        DISTRICT_ROAD_RADII[0],
      );
      const centralCoreClearance = DISTRICT_ROAD_RADII[0] * 0.25;
      const cameraIsInsideCentralCore = Math.hypot(
        this.camera.position.x,
        this.camera.position.z,
      ) < centralCoreClearance;
      const targetIsInsideCentralCore = Math.hypot(
        this.controls.target.x,
        this.controls.target.z,
      ) < centralCoreClearance;
      const preferredSpawn = interiorWalkSpawn
        ?? (
          cameraIsInsideCentralCore
            ? (
              targetIsInsideCentralCore
                ? exteriorRecoverySpawn
                : this.controls.target.clone()
            )
            : this.camera.position.clone()
        );
      const focusedSpawn = interiorWalkSpawn
        ? this.controls.target.clone()
        : (
          targetIsInsideCentralCore
            ? exteriorRecoverySpawn
            : this.controls.target.clone()
        );
      const entryDirection = preservedDirection.clone();
      if (!interiorWalkSpawn) {
        // Orbit/plan cameras often look almost vertically down. WALK keeps
        // their compass heading but starts at a human forward pitch.
        entryDirection.y = 0;
        if (entryDirection.lengthSq() < 0.0001) entryDirection.set(0, 0, -1);
        entryDirection.normalize();
        entryDirection.y = -0.025;
        entryDirection.normalize();
      }
      this.clearSelection('system');
      this.camera.fov = WALK_VERTICAL_FOV;
      this.camera.near = 0.015;
      applyPerspectiveLens(this.camera, this.camera.fov);
      if (interiorWalkTarget && interiorWalkBuildingId && interiorWalkSpawn) {
        this.camera.position.copy(interiorWalkSpawn);
        interiorWalkTarget.visible = true;
        if (interiorWalkTarget.userData.authoredEditorInterior === true) {
          this.syncAuthoredRuntimeInteriorVisibility();
        } else {
          this.interiorsRoot.visible = true;
          this.activeGeneratedWalkInteriorBuildingId = interiorWalkBuildingId;
        }
      }
      this.walkController.enter(preferredSpawn, entryDirection, focusedSpawn);
      this.navigationDirty = false;
      this.renderer.domElement.style.cursor = 'crosshair';
    } else if (mode === 'plan') {
      this.camera.fov = 34;
      applyPerspectiveLens(this.camera, this.camera.fov);
      this.animateCamera(
        new THREE.Vector3(0, 940 * MASTERPLAN_RESCALE, 0.1),
        new THREE.Vector3(0, 0, 0),
        1050,
      );
    } else if (mode === 'edit') {
      this.cameraTween = null;
      if (occupiedWalkInteriorBuildingId) {
        if (
          this.enterInterior(occupiedWalkInteriorBuildingId, true)
          && suspendedWalkReturnState
          && this.interiorReturnState
        ) {
          // Keep the newly captured visibility map, but retain the exact
          // exterior orbit view that preceded Edit -> WALK. This makes the
          // complete Edit -> WALK -> Edit -> Explore round trip reversible.
          this.interiorReturnState.cameraPosition.copy(suspendedWalkReturnState.cameraPosition);
          this.interiorReturnState.cameraTarget.copy(suspendedWalkReturnState.cameraTarget);
          this.interiorReturnState.cameraFov = suspendedWalkReturnState.cameraFov;
          this.interiorReturnState.cameraNear = suspendedWalkReturnState.cameraNear;
          this.interiorReturnState.minDistance = suspendedWalkReturnState.minDistance;
          this.interiorReturnState.maxDistance = suspendedWalkReturnState.maxDistance;
          this.interiorReturnState.maxPolarAngle = suspendedWalkReturnState.maxPolarAngle;
        }
        this.suspendedWalkInteriorState = null;
      } else if (this.selectedId) {
        const group = this.objectGroups.get(this.selectedId);
        if (group) {
          this.transformControls.attach(group);
          this.transformControls.getHelper().visible = true;
        }
      }
    } else {
      this.cameraTween = null;
      if (occupiedWalkInteriorBuildingId) {
        if (suspendedWalkReturnState) {
          this.camera.position.copy(suspendedWalkReturnState.cameraPosition);
          this.controls.target.copy(suspendedWalkReturnState.cameraTarget);
          this.camera.fov = suspendedWalkReturnState.cameraFov;
          this.camera.near = suspendedWalkReturnState.cameraNear;
          this.controls.minDistance = suspendedWalkReturnState.minDistance;
          this.controls.maxDistance = suspendedWalkReturnState.maxDistance;
          this.controls.maxPolarAngle = suspendedWalkReturnState.maxPolarAngle;
          applyPerspectiveLens(this.camera, this.camera.fov);
          this.controls.update();
        } else {
          // A player may have entered the room directly from exterior WALK,
          // without an earlier Interior Edit return view. Frame that same host
          // from outside instead of leaving Explore inside a hidden shell.
          this.focus(occupiedWalkInteriorBuildingId);
        }
      }
    }
    if (previousMode === 'walk' && mode !== 'walk' && !occupiedWalkInteriorBuildingId) {
      // The player left the room before changing modes; a stale return view
      // must not affect a later exterior transition.
      this.suspendedWalkInteriorState = null;
    } else if (previousMode === 'walk' && mode !== 'edit') {
      this.suspendedWalkInteriorState = null;
    }
    if (mode !== 'walk' && !this.productionExportActive) {
      this.cerebrumLibraryPresence = false;
      this.cerebrumLibraryInspectionActive = false;
      const library = this.getCerebrumLibraryRoot();
      if (library) {
        library.visible = false;
        this.unmountCerebrumLibrary();
      }
    }
    const interiorVisibilityChanged = this.syncAuthoredRuntimeInteriorVisibility();
    this.updateWorldStreaming(false, true);
    const editIsolationChanged = this.applyEditDistrictIsolation();
    const runtimeWalkIsolationChanged = this.enforceRuntimeWalkInteriorIsolation();
    if (interiorVisibilityChanged || editIsolationChanged || runtimeWalkIsolationChanged) {
      this.walkController.refreshNavigation();
    }
    this.applyFullIslandMaterialPolicy();
    this.updateLabels(true);
  }

  private setGroundRoadDepthMode(walkDepth: boolean) {
    const updated = new Set<THREE.Material>();
    this.modelRoot.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      materials.forEach((material) => {
        if (!material.userData.groundRoadDepthMode || updated.has(material)) return;
        updated.add(material);
        material.depthTest = walkDepth;
        material.depthWrite = walkDepth;
        material.needsUpdate = true;
      });
    });
  }

  getMode() {
    return this.mode;
  }

  areObjectInteractionsEnabled() {
    return OBJECT_INTERACTIONS_ENABLED;
  }

  setGizmoMode(mode: GizmoMode) {
    this.transformControls.setMode(mode);
  }

  getEditWorkspace() {
    return this.editWorkspace;
  }

  getAssetCatalog(workspace: EditorWorkspace = this.editWorkspace): readonly EditorAssetCatalogItem[] {
    return EDITOR_ASSET_CATALOG.filter((item) => item.workspace === workspace);
  }

  getActiveInteriorBuildingId() {
    return this.activeInteriorBuildingId;
  }

  getCurrentInteriorBuildingId() {
    if (this.activeInteriorBuildingId) return this.activeInteriorBuildingId;
    if (this.activeGeneratedWalkInteriorBuildingId) return this.activeGeneratedWalkInteriorBuildingId;
    if (this.mode !== 'walk') return null;

    for (const [buildingId, interior] of this.authoredInteriorByBuildingId) {
      const host = interior.parent;
      if (!host) continue;
      const isolatedBounds = interior.userData.runtimeInteriorBounds as {
        width: number;
        depth: number;
        height: number;
        center: [number, number];
      } | undefined;
      const footprint = isolatedBounds
        ? [isolatedBounds.width, isolatedBounds.depth] as [number, number]
        : host.userData.footprint as [number, number] | undefined;
      if (!footprint) continue;
      const record = host.userData.academicBuildingData as AcademicCampusBuilding | undefined;
      const center = isolatedBounds?.center
        ?? host.userData.runtimeInteriorCenter as [number, number] | undefined;
      const height = isolatedBounds?.height
        ?? (
          Number(host.userData.runtimeInteriorHeight)
          || Number(record?.height)
          || 2.4
        );
      const floorY = Number(interior.userData.editorFloorY) || 0;
      if (this.isCameraInsideBuildingHost(host, footprint[0], footprint[1], height, center, floorY)) {
        return buildingId;
      }
    }
    return null;
  }

  setEditWorkspace(workspace: EditorWorkspace) {
    if (workspace === 'landscape' && this.activeInteriorBuildingId) this.exitInterior();
    this.editWorkspace = workspace;
    this.callbacks.onEditWorkspaceChange?.(workspace, this.activeInteriorBuildingId);
  }

  canEnterInterior(id = this.selectedId) {
    if (!id) return false;
    const definition = this.definitions.get(id);
    if (!definition) return false;
    if (definition.category === 'academic-building' || definition.id === 'academic-libraries-theoretical-labs') return false;
    if (definition.category === 'entry-logistics-landscape') return false;
    if (definition.category === 'entry-logistics-building') {
      const host = this.objectGroups.get(id);
      const walkAccess = host?.userData.walkAccess as { accessible?: boolean } | undefined;
      return walkAccess?.accessible === true || host?.userData.authoredInterior === true;
    }
    if (definition.category === 'biome') return true;
    if (definition.category === 'editor') return definition.assetKind === 'building';
    if (definition.category === 'imported') {
      return definition.workspace !== 'interior' && definition.footprint[0] >= 2;
    }
    return true;
  }

  addCatalogAsset(catalogId: string, customPosition?: THREE.Vector3): EditorAssetDefinition | null {
    const item = EDITOR_ASSET_CATALOG.find((entry) => entry.id === catalogId);
    if (!item || item.workspace !== this.editWorkspace) return null;
    if (item.workspace === 'interior' && !this.activeInteriorBuildingId) return null;

    this.generatedAssetSequence += 1;
    const id = `editor-${slugify(item.id)}-${this.generatedAssetSequence.toString(36)}`;
    const group = createEditorAsset(item, id);
    group.name = `${item.workspace === 'interior' ? 'INTERIOR_ASSET' : 'LANDSCAPE_ASSET'}__${slugify(item.name)}`;
    group.userData.editable = true;
    group.userData.catalogId = item.id;
    group.userData.workspace = item.workspace;
    group.userData.editorBaseScale = group.scale.toArray();

    const defaultInteractions = (() => {
      const list: string[] = [];
      const lid = item.id;
      if (lid.includes('chair') || lid.includes('bench') || lid.includes('sofa') || lid.includes('desk') || lid.includes('workstation')) {
        list.push('sit');
      }
      if (lid.includes('sofa') || lid.includes('chair') || lid.includes('pod')) {
        list.push('sleep');
      }
      if (lid.includes('microscope') || lid.includes('sequencer') || lid.includes('centrifuge') || lid.includes('dispenser') || lid.includes('bench') || lid.includes('lab') || lid.includes('tower')) {
        list.push('research');
        list.push('analyze');
      }
      if (lid.includes('lamp') || lid.includes('gate') || lid.includes('spire') || lid.includes('rack') || lid.includes('console') || lid.includes('sequencer') || lid.includes('dispenser') || lid.includes('canopy')) {
        list.push('power');
      }
      if (lid.includes('shower') || lid.includes('dome') || lid.includes('cabinet') || lid.includes('airlock')) {
        list.push('decontaminate');
      }
      return list.length ? list : ['research'];
    })();

    group.userData.primaryColor = '#ffffff';
    group.userData.secondaryColor = '#74858a';
    group.userData.patternType = 'solid';
    group.userData.patternScale = 1.0;
    group.userData.collisionEnabled = true;
    group.userData.interactions = defaultInteractions;

    applyCustomStyles(group, '#ffffff', '#74858a', item.accent, 'solid', 1.0);

    let parentBuildingId: string | undefined;
    if (item.workspace === 'interior') {
      parentBuildingId = this.activeInteriorBuildingId ?? undefined;
      if (!parentBuildingId) return null;
      const interior = this.ensureInterior(parentBuildingId);
      if (!interior) return null;
      this.configureInteriorAssetBaseScale(group, interior);
      const placed = this.interiorAssetIds.get(parentBuildingId)?.size ?? 0;
      const width = Number(interior.userData.roomWidth) || 8;
      const depth = Number(interior.userData.roomDepth) || 6;
      const center = interior.userData.editorRoomCenter as [number, number] | undefined;
      const centerX = Number(center?.[0] ?? 0);
      const centerZ = Number(center?.[1] ?? 0);
      const floorY = Number(interior.userData.editorFloorY) || 0.012;
      const columns = 4;
      const column = placed % columns;
      const row = Math.floor(placed / columns) % 3;
      group.position.set(
        centerX + THREE.MathUtils.lerp(-width * 0.31, width * 0.31, column / (columns - 1)),
        floorY,
        centerZ + THREE.MathUtils.lerp(-depth * 0.24, depth * 0.2, row / 2),
      );
      group.userData.editorFloorLocked = true;
      interior.add(group);
    } else {
      if (customPosition) {
        group.position.copy(customPosition);
        group.position.y = ISLAND_SURFACE_Y + 0.04;
      } else {
        const selected = this.selectedId ? this.objectGroups.get(this.selectedId) : null;
        const base = selected?.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3(0, ISLAND_SURFACE_Y, 20);
        const angle = this.generatedAssetSequence * 2.39996;
        const radius = 3.8 + (this.generatedAssetSequence % 4) * 1.25;
        group.position.set(
          base.x + Math.cos(angle) * radius,
          ISLAND_SURFACE_Y + 0.04,
          base.z + Math.sin(angle) * radius,
        );
      }
      (item.kind === 'building' ? this.architectureRoot : this.landscapeRoot).add(group);
    }

    const definition: EditorAssetDefinition = {
      id,
      name: item.name,
      sourceLabel: `Design Studio / ${item.category}`,
      category: 'editor',
      ring: 'custom',
      position: [group.position.x, group.position.y, group.position.z],
      footprint: item.footprint,
      height: item.height,
      archetype: item.kind === 'building' ? 'Editable building' : item.workspace === 'interior' ? 'Interior object' : 'Landscape object',
      accent: item.accent,
      palette: ['#10191b', '#26383b', '#d6e1de', item.accent],
      description: item.description,
      workspace: item.workspace,
      assetKind: item.kind,
      catalogId: item.id,
      parentBuildingId,
      primaryColor: '#ffffff',
      secondaryColor: '#74858a',
      patternType: 'solid',
      patternScale: 1.0,
      collisionEnabled: true,
      interactions: defaultInteractions,
    };
    this.registerSelectable(definition, group, item.height + 0.8, false, item.workspace === 'landscape');
    if (parentBuildingId) {
      const ids = this.interiorAssetIds.get(parentBuildingId) ?? new Set<string>();
      ids.add(id);
      this.interiorAssetIds.set(parentBuildingId, ids);
    }
    this.walkController.refreshNavigation();
    this.callbacks.onObjectAdded?.(definition);
    this.select(id, 'system');
    this.focus(id);
    this.applySeasonColors(this.activeSeason);
    this.scheduleAutosave();
    return definition;
  }

  deleteObject(id = this.selectedId) {
    if (!id || !this.definitions.has(id)) return false;
    const definition = this.definitions.get(id)!;
    if (definition.category === 'authored-interior') {
      this.deletedAuthoredInteriorComponentIds.add(id);
      this.unregisterObject(id);
      this.authoredInteriorComponentIds.get(definition.parentBuildingId)?.delete(id);
      this.walkController.refreshNavigation();
      this.scheduleAutosave();
      return true;
    }
    this.deletedObjectIds.add(id);
    if (this.activeInteriorBuildingId === id) this.exitInterior();
    this.authoredInteriorComponentIds.get(id)?.forEach((componentId) => this.unregisterObject(componentId, false));
    this.authoredInteriorComponentIds.delete(id);
    this.authoredInteriorByBuildingId.delete(id);
    const interiorAssets = Array.from(this.interiorAssetIds.get(id) ?? []);
    interiorAssets.forEach((assetId) => this.unregisterObject(assetId));
    const interior = this.interiorGroups.get(id);
    if (interior) {
      interior.removeFromParent();
      this.interiorGroups.delete(id);
      this.interiorAssetIds.delete(id);
    }
    this.unregisterObject(id);
    this.walkController.refreshNavigation();
    this.scheduleAutosave();
    return true;
  }

  enterInterior(id = this.selectedId, preserveCamera = false) {
    if (this.pendingConstruction.size > 0) return false;
    if (!id || !this.canEnterInterior(id)) return false;
    if (this.mode !== 'edit') this.setMode('edit');
    if (this.activeInteriorBuildingId === id) return true;
    if (this.activeInteriorBuildingId && this.activeInteriorBuildingId !== id) this.exitInterior();
    // Interior Edit captures and restores its own visibility envelope. Remove
    // exterior district isolation first so that the saved state is canonical.
    this.restoreEditDistrictIsolation();
    this.worldStreaming.ensurePackageResident(this.objectGroups.get(id), this.elapsed);
    const interior = this.ensureInterior(id);
    if (!interior) return false;
    const authoredInterior = interior.userData.authoredEditorInterior === true;

    if (!this.interiorReturnState) {
      const rootVisibility = new Map<THREE.Object3D, boolean>();
      const hide = (object: THREE.Object3D) => {
        if (!rootVisibility.has(object)) rootVisibility.set(object, object.visible);
        object.userData.editorIsolationRestoreVisible = object.visible;
        object.visible = false;
      };
      [
        this.landscapeRoot,
        this.transitRoot,
        this.cityRoot,
        this.importedRoot,
        this.presentationRoot,
        this.labelRoot,
        this.interiorsRoot,
      ].forEach(hide);
      if (authoredInterior) {
        let branch: THREE.Object3D = interior;
        let parent = branch.parent;
        while (parent && parent !== this.modelRoot) {
          parent.children.forEach((sibling) => {
            if (sibling !== branch) hide(sibling);
          });
          if (!rootVisibility.has(parent)) rootVisibility.set(parent, parent.visible);
          parent.visible = true;
          branch = parent;
          parent = parent.parent;
        }
      } else {
        hide(this.architectureRoot);
        this.interiorsRoot.visible = true;
      }
      this.interiorReturnState = {
        cameraPosition: this.camera.position.clone(),
        cameraTarget: this.controls.target.clone(),
        cameraFov: requestedFieldOfView(this.camera),
        cameraNear: this.camera.near,
        minDistance: this.controls.minDistance,
        maxDistance: this.controls.maxDistance,
        maxPolarAngle: this.controls.maxPolarAngle,
        rootVisibility,
      };
    }

    this.editWorkspace = 'interior';
    this.activeInteriorBuildingId = id;
    if (!authoredInterior) {
      this.interiorsRoot.visible = true;
      this.interiorsRoot.children.forEach((child) => {
        child.visible = child === interior;
      });
    }
    interior.visible = true;
    interior.traverse((child) => {
      if (
        child.userData.editorCutawayCeiling
        || child.name.includes('INTERIOR_SHELL__CEILING_BEAM')
        || (authoredInterior && /(?:CEILING|ROOF)/i.test(child.name))
      ) {
        child.userData.editorCutawayCeiling = true;
        if (child.userData.editorCutawayRestoreVisible === undefined) {
          child.userData.editorCutawayRestoreVisible = child.visible;
        }
        child.visible = false;
      }
    });
    this.syncAuthoredRuntimeInteriorVisibility();
    this.clearSelection('system');
    this.cameraTween = null;
    this.camera.fov = 45;
    this.camera.near = 0.02;
    applyPerspectiveLens(this.camera, this.camera.fov);
    this.controls.minDistance = 0.28;
    this.controls.maxDistance = 24;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    interior.updateMatrixWorld(true);
    const depth = Number(interior.userData.roomDepth) || 7;
    const roomHeight = Number(interior.userData.roomHeight) || 3;
    const roomCenter = interior.userData.editorRoomCenter as [number, number] | undefined;
    const centerX = Number(roomCenter?.[0] ?? 0);
    const centerZ = Number(roomCenter?.[1] ?? 0);
    const floorY = Number(interior.userData.editorFloorY) || 0;
    if (!preserveCamera) {
      const target = interior.localToWorld(new THREE.Vector3(centerX, floorY + roomHeight * 0.34, centerZ - depth * 0.04));
      const position = interior.localToWorld(new THREE.Vector3(centerX, floorY + roomHeight * 1.08, centerZ + depth * 0.52));
      this.camera.position.copy(position);
      this.controls.target.copy(target);
    }
    this.controls.update();
    this.callbacks.onEditWorkspaceChange?.('interior', id);
    this.updateWorldStreaming(false, true);
    this.updateLabels(true);
    return true;
  }

  exitInterior(restoreCamera = true) {
    const activeId = this.activeInteriorBuildingId;
    if (!activeId) return;
    const active = this.getEditorInterior(activeId);
    if (active) {
      active.visible = false;
      active.traverse((child) => {
        if (child.userData.editorCutawayCeiling) {
          child.visible = child.userData.editorCutawayRestoreVisible !== false;
          delete child.userData.editorCutawayRestoreVisible;
        }
      });
    }
    if (this.selectedId) this.clearSelection('system');
    const saved = this.interiorReturnState;
    if (saved) {
      saved.rootVisibility.forEach((visible, root) => {
        root.visible = visible;
        delete root.userData.editorIsolationRestoreVisible;
      });
      this.camera.fov = saved.cameraFov;
      this.camera.near = saved.cameraNear;
      applyPerspectiveLens(this.camera, this.camera.fov);
      this.controls.minDistance = saved.minDistance;
      this.controls.maxDistance = saved.maxDistance;
      this.controls.maxPolarAngle = saved.maxPolarAngle;
      if (restoreCamera) {
        this.camera.position.copy(saved.cameraPosition);
        this.controls.target.copy(saved.cameraTarget);
        this.controls.update();
      }
    }
    this.activeInteriorBuildingId = null;
    this.interiorReturnState = null;
    this.syncAuthoredRuntimeInteriorVisibility();
    this.updateWorldStreaming(false, true);
    this.walkController.refreshNavigation();
    this.callbacks.onEditWorkspaceChange?.(this.editWorkspace, null);
  }

  private ensureInterior(buildingId: string) {
    const authored = this.authoredInteriorByBuildingId.get(buildingId);
    if (authored) return authored;
    const existing = this.interiorGroups.get(buildingId);
    if (existing) return existing;
    const definition = this.definitions.get(buildingId);
    if (!definition || !this.canEnterInterior(buildingId)) return null;
    const biomeInterior = definition.category === 'biome';
    const width = biomeInterior ? 5.8 : THREE.MathUtils.clamp(definition.footprint[0] * 0.76, 4.8, 12);
    const depth = biomeInterior ? 4.6 : THREE.MathUtils.clamp(definition.footprint[1] * 0.76, 4.5, 10);
    const interior = createInteriorShell(buildingId, width, depth, definition.accent);
    interior.name = `INTERIOR__${slugify(definition.name)}`;
    interior.userData.buildingId = buildingId;
    interior.userData.roomWidth = width;
    interior.userData.roomDepth = depth;
    interior.userData.roomHeight = 3.4;
    interior.userData.editorRoomCenter = [0, 0];
    interior.userData.editorFloorY = 0.012;
    interior.userData.exportAlways = true;
    if (definition.category === 'biome') {
      interior.userData.biomeLaboratory = true;
      interior.userData.labType = 'Biome field laboratory';
      const fixturePlacements = [
        { id: 'interior-wet-lab-bench', x: -1.35, z: -0.65, rotation: 0 },
        { id: 'interior-biosafety-cabinet', x: 1.45, z: -1.4, rotation: 0 },
        { id: 'interior-holo-microscope', x: 0.15, z: 0.25, rotation: Math.PI * 0.5 },
        { id: 'interior-cryo-freezer', x: 1.55, z: 1.35, rotation: Math.PI },
        { id: 'interior-focus-workstation', x: -1.35, z: 1.25, rotation: Math.PI },
      ];
      fixturePlacements.forEach((placement) => {
        const item = EDITOR_ASSET_CATALOG.find((entry) => entry.id === placement.id);
        if (!item) return;
        const fixture = createEditorAsset(item, buildingId);
        fixture.name = `BIOME_LAB_DEFAULT__${slugify(item.name)}`;
        fixture.position.set(placement.x, 0.012, placement.z);
        fixture.rotation.y = placement.rotation;
        fixture.scale.setScalar(item.id === 'interior-wet-lab-bench' ? 1.85 : 1.7);
        fixture.traverse((child) => {
          child.userData.selectableId = buildingId;
          child.userData.biomeLabFixture = true;
          child.userData.editorWorkspace = 'interior';
        });
        interior.add(fixture);
      });
      interior.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        materials.forEach((material) => {
          const typed = material as THREE.MeshStandardMaterial;
          if (material.name.includes('PALE') && typed.color) typed.color.set('#25363b');
          if (material.name.includes('SHELL') && typed.color) typed.color.set('#52656b');
          if (material.name.includes('DARK') && typed.color) typed.color.set('#0b151b');
        });
      });
    }
    interior.visible = false;
    this.interiorsRoot.add(interior);
    this.interiorGroups.set(buildingId, interior);
    this.interiorAssetIds.set(buildingId, new Set());
    this.syncInteriorTransform(buildingId);
    return interior;
  }

  private syncInteriorTransform(buildingId: string) {
    const building = this.objectGroups.get(buildingId);
    const interior = this.interiorGroups.get(buildingId);
    if (!building || !interior) return;
    building.updateWorldMatrix(true, false);
    building.getWorldPosition(interior.position);
    building.getWorldQuaternion(interior.quaternion);
    building.getWorldScale(interior.scale);
    interior.updateMatrixWorld(true);
  }

  private unregisterObject(id: string, notifyUi = true, syncRuntimePackage = true) {
    const definition = this.definitions.get(id);
    const group = this.objectGroups.get(id);
    if (!definition || !group) return;
    const packageId = this.worldStreaming.findPackageId(group);
    if (this.selectedId === id) this.clearSelection('system');
    const label = this.labels.get(id);
    if (label) {
      label.anchor.removeFromParent();
      label.anchor.element.remove();
      this.labels.delete(id);
    }
    const fountain = group.getObjectByName(ACADEMIC_FOUNTAIN_ROOT_NAME);
    if (fountain) disposeAcademicFountain(fountain);
    const library = group.getObjectByName(CEREBRUM_LIBRARY_ROOT_NAME);
    if (library) disposeCerebrumLibrary(library);
    group.removeFromParent();
    if (packageId && syncRuntimePackage) this.worldStreaming.syncPackageRuntimeBatches(packageId);
    this.objectGroups.delete(id);
    this.definitions.delete(id);
    this.initialTransforms.delete(id);
    if ('parentBuildingId' in definition && definition.parentBuildingId) {
      this.interiorAssetIds.get(definition.parentBuildingId)?.delete(id);
    }
    if (notifyUi) this.callbacks.onObjectDeleted?.(id);
  }

  focus(id: string) {
    if (this.mode === 'walk') return;
    this.setAcademicFountainInspectionControls(false);
    this.setCerebrumLibraryInspectionControls(false);
    this.camera.up.set(0, 1, 0);
    const object = this.objectGroups.get(id);
    if (!object) return;
    const packageId = this.worldStreaming.findPackageId(object);
    if (packageId) this.worldStreaming.prioritizeFullIslandPackage(packageId);
    const box = this.getSelectableBounds(id, true);
    if (!box) return;
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const radius = Math.max(size.x, size.y, size.z, this.activeInteriorBuildingId ? 0.55 : 4);
    if (this.mode === 'plan') {
      this.animateCamera(new THREE.Vector3(center.x, Math.max(45, radius * 7), center.z + 0.01), center, 820);
      return;
    }
    const viewDirection = new THREE.Vector3().subVectors(this.camera.position, this.controls.target).normalize();
    const distance = THREE.MathUtils.clamp(
      radius * 2.7,
      this.activeInteriorBuildingId ? 1.8 : 11,
      this.activeInteriorBuildingId ? 12 : 38,
    );
    const destination = center.clone().addScaledVector(viewDirection, distance);
    destination.y = Math.max(destination.y, center.y + radius * (this.activeInteriorBuildingId ? 0.65 : 1.15));
    this.animateCamera(destination, center, 820);
  }

  overview() {
    this.setAcademicFountainInspectionControls(false);
    this.setCerebrumLibraryInspectionControls(false);
    this.camera.up.set(0, 1, 0);
    const plan = this.mode === 'plan';
    if (!plan) this.setMode('explore');
    this.cameraTween = null;
    this.camera.fov = plan ? 34 : 42;
    this.camera.near = 0.65;
    applyPerspectiveLens(this.camera, this.camera.fov);
    this.animateCamera(
      plan
        ? new THREE.Vector3(0, 940 * MASTERPLAN_RESCALE, 0.1)
        : new THREE.Vector3(
            390 * MASTERPLAN_RESCALE,
            305 * MASTERPLAN_RESCALE,
            420 * MASTERPLAN_RESCALE,
          ),
      plan
        ? new THREE.Vector3(0, 0, 0)
        : new THREE.Vector3(0, 2, -18 * MASTERPLAN_RESCALE),
      1050,
    );
  }

  setLayer(layer: SceneLayer, visible: boolean) {
    let affectedRoot: THREE.Object3D | null = null;
    if (layer === 'buildings') {
      affectedRoot = this.architectureRoot;
      this.worldStreaming.setLayerEnabled('district', visible);
    }
    if (layer === 'landscape') {
      affectedRoot = this.landscapeRoot;
      this.worldStreaming.setLayerEnabled('biome', visible);
    }
    if (layer === 'transit') affectedRoot = this.transitRoot;
    if (affectedRoot) {
      if (this.editDistrictIsolation.has(affectedRoot)) {
        // Keep the runtime isolation intact while remembering a layer change
        // as the state that should be restored after Edit.
        this.editDistrictIsolation.set(affectedRoot, visible);
        affectedRoot.visible = false;
      } else {
        affectedRoot.visible = visible;
      }
    }
    if (layer === 'labels') {
      this.labelRoot.visible = visible;
      this.labelRenderDirty = true;
    }
    if (!visible && affectedRoot && this.selectedId) {
      const selected = this.objectGroups.get(this.selectedId);
      let cursor: THREE.Object3D | null = selected ?? null;
      while (cursor && cursor !== affectedRoot) cursor = cursor.parent;
      if (cursor === affectedRoot) this.clearSelection('system');
    }
  }

  setDaylight(daylight: boolean) {
    if (!this.applyingAcademicFountainEnvironment) this.academicFountainEnvironmentOwned = false;
    this.dayTarget = daylight ? 1 : 0;
    this.activeTimeOfDay = daylight ? 'noon' : 'night';
    this.syncEnvironment();
    this.syncAcademicGateForTime();
    this.scheduleAutosave();
  }

  isDaylight() {
    return this.activeTimeOfDay === 'noon' || this.activeTimeOfDay === 'sunrise';
  }

  setTimeOfDay(time: IslandTimeOfDay) {
    if (!ISLAND_TIMES.includes(time)) return;
    if (!this.applyingAcademicFountainEnvironment) this.academicFountainEnvironmentOwned = false;
    this.activeTimeOfDay = time;
    this.dayTarget = time === 'noon' ? 1 : 0;
    this.syncEnvironment();
    this.syncAcademicGateForTime();
    this.scheduleAutosave();
  }

  setCorporateCorePlazaLightStrength(strength: number) {
    const normalized = THREE.MathUtils.clamp(Number.isFinite(strength) ? strength : 1, 0, 2);
    this.corporateCorePlazaLightStrength = normalized;
    const corporate = this.objectGroups.get('corporate-core');
    corporate?.traverse((object) => {
      if (!(object instanceof THREE.SpotLight) || object.userData.corporatePlazaStadiumLight !== true) return;
      const baseIntensity = Number(object.userData.corporatePlazaStadiumLightBaseIntensity ?? 1100);
      object.intensity = baseIntensity * normalized;
      object.userData.corporatePlazaStadiumLightStrength = normalized;
    });
    const nightLighting = corporate?.userData.corporateCoreDistrict?.nightLighting;
    if (nightLighting) nightLighting.plazaStadiumLightStrength = normalized;
    this.scheduleAutosave();
  }

  getCorporateCorePlazaLightStrength() {
    return this.corporateCorePlazaLightStrength;
  }

  getTimeOfDay() {
    return this.activeTimeOfDay;
  }

  private syncEnvironment() {
    this.environment = resolveIslandEnvironment({ season: this.activeSeason, timeOfDay: this.activeTimeOfDay, weather: this.activeWeather }, this.mode === 'walk');
    this.precipitation.configure(this.environment.precipitation, this.environment.precipitationAmount, this.graphicsQuality);
    this.academicAudio.setWeather(this.activeWeather, this.environment.rainAudio);
  }

  getEnvironmentSnapshot() {
    const profile = this.environment;
    const fog = this.scene.fog as THREE.FogExp2;
    return {
      season: this.activeSeason, timeOfDay: this.activeTimeOfDay, weather: this.activeWeather,
      precipitation: profile.precipitation, precipitationAmount: profile.precipitationAmount,
      precipitationVisible: this.precipitation.points.visible, rainAudio: profile.rainAudio,
      targets: { sun: profile.sunIntensity, ambient: profile.hemisphereIntensity, sky: profile.sky.map(color => '#' + color.getHexString()), fog: '#' + profile.fogColor.getHexString(), fogDensity: profile.fogDensity, noonElevation: profile.noonElevation },
      actual: { sun: this.sun.intensity, ambient: this.hemisphere.intensity, fog: '#' + fog.color.getHexString(), fogDensity: fog.density },
    };
  }

  setWeather(weather: WeatherMode) {
    if (!ISLAND_WEATHER_OPTIONS.some(option => option.id === weather)) return;
    if (!this.applyingAcademicFountainEnvironment) this.academicFountainEnvironmentOwned = false;
    this.activeWeather = weather;
    this.lightningFlashTime = 0;
    this.syncEnvironment();
    this.scheduleAutosave();
  }

  private refreshAnimatedObjects() {
    this.animatedObjects.length = 0;
    this.animatedObjectsByPackage.clear();
    this.globalAnimatedObjects.length = 0;
    const registered = new Set<THREE.Object3D>();
    const register = (child: THREE.Object3D) => {
      if (!child.userData.animate) return;
      if (registered.has(child)) return;
      registered.add(child);
      this.animatedObjects.push(child);
      const packageId = typeof child.userData.runtimeAnimationPackageId === 'string'
        ? child.userData.runtimeAnimationPackageId as string
        : this.worldStreaming.findPackageId(child);
      child.userData.runtimeAnimationPackageId = packageId;
      if (!packageId) {
        this.globalAnimatedObjects.push(child);
        return;
      }
      const packageObjects = this.animatedObjectsByPackage.get(packageId) ?? [];
      packageObjects.push(child);
      this.animatedObjectsByPackage.set(packageId, packageObjects);
    };
    this.modelRoot.traverse(register);
    this.worldStreaming.getRuntimeAnimatedObjects().forEach(register);
  }

  private getActiveAnimatedObjects() {
    // Full-island mode keeps the complete scene resident, so cap unique CPU
    // transforms more aggressively. Repeated pulses/rings are represented by
    // shared GPU animation profiles in runtime batches.
    const MAX_ACTIVE_ANIMATIONS = this.worldStreaming.isFullIslandDetail() ? 120 : 250;
    const residentPackageIds = this.worldStreaming.getResidentPackageIdsByPriority();
    const inViewPackageIds = this.visiblePackageIdSet.size > 0
      ? residentPackageIds.filter((packageId) => this.visiblePackageIdSet.has(packageId))
      : residentPackageIds;
    const eligible: THREE.Object3D[] = [];
    for (const object of this.globalAnimatedObjects) {
      if (isEffectivelyVisible(object) || object.userData.runtimeBatchedAnimation === true) eligible.push(object);
      if (eligible.length >= MAX_ACTIVE_ANIMATIONS) break;
    }
    // Pass 1: include all landmark animations for every in-view resident package
    // so no visible district has its key motion starved by a neighbor.
    for (const packageId of inViewPackageIds) {
      if (eligible.length >= MAX_ACTIVE_ANIMATIONS) break;
      const packageObjects = this.animatedObjectsByPackage.get(packageId);
      if (!packageObjects) continue;
      for (const object of packageObjects) {
        if (String(object.userData.runtimeAnimationTier ?? 'landmark') !== 'landmark') continue;
        if (isEffectivelyVisible(object) || object.userData.runtimeBatchedAnimation === true) {
          eligible.push(object);
          if (eligible.length >= MAX_ACTIVE_ANIMATIONS) break;
        }
      }
    }
    // Pass 2: distribute remaining budget across secondary animations in round-robin
    // order across in-view packages so all visible districts animate smoothly.
    if (eligible.length < MAX_ACTIVE_ANIMATIONS && inViewPackageIds.length > 0) {
      const secondaryCursors = new Array<number>(inViewPackageIds.length).fill(0);
      let anyRemaining = true;
      while (eligible.length < MAX_ACTIVE_ANIMATIONS && anyRemaining) {
        anyRemaining = false;
        for (let pkgIndex = 0; pkgIndex < inViewPackageIds.length; pkgIndex += 1) {
          if (eligible.length >= MAX_ACTIVE_ANIMATIONS) break;
          const packageObjects = this.animatedObjectsByPackage.get(inViewPackageIds[pkgIndex]);
          if (!packageObjects) continue;
          let cursor = secondaryCursors[pkgIndex];
          while (cursor < packageObjects.length) {
            const candidate = packageObjects[cursor++];
            if (String(candidate.userData.runtimeAnimationTier ?? 'landmark') === 'landmark') continue;
            if (isEffectivelyVisible(candidate) || candidate.userData.runtimeBatchedAnimation === true) {
              eligible.push(candidate);
              anyRemaining = true;
              break;
            }
          }
          secondaryCursors[pkgIndex] = cursor;
        }
      }
    }
    this.activeAnimationCount = eligible.length;
    return eligible;
  }

  getWeather() {
    return this.activeWeather;
  }

  getActiveAcademicHotspot() {
    if (!this.activeAcademicHotspot) return null;
    const record = this.activeAcademicHotspot;
    const definition = this.definitions.get(academicBuildingSelectableId(record.id));
    const defaultDescription = `${record.description} Founded in ${record.founded}; ${record.zone}.`;
    return {
      ...record,
      name: definition?.name ?? record.name,
      description: definition?.description === defaultDescription
        ? record.description
        : definition?.description ?? record.description,
    };
  }

  private getCerebrumLibraryRoot() {
    return this.objectGroups
      .get(academicBuildingSelectableId('ashcroft-grand-library'))
      ?.getObjectByName(CEREBRUM_LIBRARY_ROOT_NAME) ?? null;
  }

  getCerebrumLibraryState(): CerebrumLibraryState | null {
    const root = this.getCerebrumLibraryRoot();
    const mounted = root ? getCerebrumLibraryState(root) : null;
    if (mounted) {
      this.cachedCerebrumLibraryState = this.cloneCerebrumState(mounted);
      return mounted;
    }
    return this.cachedCerebrumLibraryState
      ? this.cloneCerebrumState(this.cachedCerebrumLibraryState)
      : null;
  }

  getActiveCerebrumLibraryHotspot() {
    return this.activeCerebrumHotspot ? { ...this.activeCerebrumHotspot } : null;
  }

  isInsideCerebrumLibrary() {
    const root = this.getCerebrumLibraryRoot();
    return Boolean(root && isPointInsideCerebrumLibrary(root, this.camera.position, 'world'));
  }

  isCerebrumLibraryInspectionActive() {
    return this.cerebrumLibraryInspectionActive;
  }

  setCerebrumQuietMode(enabled: boolean) {
    if (!OBJECT_INTERACTIONS_ENABLED) return false;
    const root = this.ensureCerebrumLibraryMounted('interaction');
    if (!root) return false;
    setCerebrumLibraryQuietMode(root, enabled);
    this.academicAudio.setQuietMode(enabled);
    return getCerebrumLibraryState(root)?.quietMode === enabled;
  }

  performCerebrumLibraryInteraction(hotspotId: string): CerebrumLibraryInteractionResult {
    if (!OBJECT_INTERACTIONS_ENABLED) {
      return {
        handled: false,
        message: 'Special object interactions are temporarily disabled.',
        state: this.getCerebrumLibraryState() ?? {
          quality: this.graphicsQuality,
          navigationLevel: 'ground',
          quietMode: false,
          muted: true,
          orbitCamera: false,
          cutawayVisible: false,
          doors: {},
          drawers: {},
          lamps: {},
          ladderStop: 0,
          inspectedBookId: null,
          catalogueRevealed: false,
          rareBookDoorUnlocked: false,
          rareBookLocation: null,
        },
      };
    }
    const root = this.ensureCerebrumLibraryMounted('interaction');
    if (!root) {
      return {
        handled: false,
        message: 'Cerebrum Externum is not currently mounted in the Academic District.',
        state: {
          quality: this.graphicsQuality,
          navigationLevel: 'ground',
          quietMode: false,
          muted: true,
          orbitCamera: false,
          cutawayVisible: false,
          doors: {},
          drawers: {},
          lamps: {},
          ladderStop: 0,
          inspectedBookId: null,
          catalogueRevealed: false,
          rareBookDoorUnlocked: false,
          rareBookLocation: null,
        },
      };
    }
    const result = performCerebrumLibraryInteraction(root, hotspotId);
    if (result.navigationChanged) this.walkController.refreshNavigation();
    if (result.action === 'toggle-quiet-mode') this.academicAudio.setQuietMode(result.state.quietMode);
    if (result.action === 'toggle-mute') void this.setAcademicAudioMuted(result.state.muted);
    return result;
  }

  private getAcademicFountainRoot() {
    return this.objectGroups
      .get('academic-libraries-theoretical-labs')
      ?.getObjectByName(ACADEMIC_FOUNTAIN_ROOT_NAME) ?? null;
  }

  private applyAcademicFountainSceneEnvironment(sceneMode: AcademicFountainSceneMode) {
    this.applyingAcademicFountainEnvironment = true;
    try {
      if (sceneMode === 'night') {
        this.setWeather('academic-rainy-dusk');
        this.setTimeOfDay('night');
      } else {
        this.setWeather('academic-overcast');
        this.setTimeOfDay('noon');
      }
      this.academicFountainEnvironmentOwned = true;
    } finally {
      this.applyingAcademicFountainEnvironment = false;
    }
  }

  private serializeAcademicFountainState(): SavedAcademicFountainStateV2 | null {
    const fountain = this.getAcademicFountainRoot();
    const state = fountain ? getAcademicFountainState(fountain) : null;
    if (!state) return null;

    const restorationMode = ACADEMIC_FOUNTAIN_RESTORATION_MODES.some(
      (mode) => mode.id === state.restorationMode,
    )
      ? state.restorationMode as AcademicFountainRestorationMode
      : ACADEMIC_FOUNTAIN_RESTORATION_MODES[0].id;

    return {
      version: 2,
      environmentOwned: this.academicFountainEnvironmentOwned,
      sceneMode: state.sceneMode,
      waterOn: state.waterOn,
      waterFlow: THREE.MathUtils.clamp(state.waterFlow, 0, 1),
      requestedWaterFlow: THREE.MathUtils.clamp(state.requestedWaterFlow, 0, 1),
      sheetFlow: THREE.MathUtils.clamp(state.sheetFlow, 0, 1),
      residualDrip: THREE.MathUtils.clamp(state.residualDrip, 0, 1),
      infinityLightOn: state.infinityLightOn,
      engravingsHighlighted: state.engravingsHighlighted,
      cutawayVisible: state.cutawayVisible,
      geometryGridVisible: state.geometryGridVisible,
      ringRotating: state.ringRotating,
      ringAngle: state.ringAngle,
      statueMaterial: state.statueMaterial,
      restorationMode,
      cameraPreset: state.cameraPreset,
      quality: state.quality,
    };
  }

  private serializeCameraState() {
    return {
      position: this.camera.position.toArray(),
      target: this.controls.target.toArray(),
      up: this.camera.up.toArray(),
      fieldOfView: this.camera.fov,
      requestedFieldOfView: requestedFieldOfView(this.camera),
      near: this.camera.near,
    };
  }

  private restoreAcademicFountainState(savedValue: unknown) {
    if (!savedValue || typeof savedValue !== 'object') return false;
    const saved = savedValue as Partial<SavedAcademicFountainStateV2>;
    if (saved.version !== 2) return false;

    const fountain = this.getAcademicFountainRoot();
    const initialState = fountain ? getAcademicFountainState(fountain) : null;
    if (!fountain || !initialState) return false;

    const sceneMode = ACADEMIC_FOUNTAIN_SCENE_MODES.some((mode) => mode.id === saved.sceneMode)
      ? saved.sceneMode as AcademicFountainSceneMode
      : initialState.sceneMode;
    const statueMaterial = ACADEMIC_FOUNTAIN_STATUE_MATERIALS.some((mode) => mode.id === saved.statueMaterial)
      ? saved.statueMaterial as AcademicFountainStatueMaterialMode
      : initialState.statueMaterial;
    const restorationMode = ACADEMIC_FOUNTAIN_RESTORATION_MODES.some((mode) => mode.id === saved.restorationMode)
      ? saved.restorationMode as AcademicFountainRestorationMode
      : initialState.restorationMode === 'off'
        ? ACADEMIC_FOUNTAIN_RESTORATION_MODES[0].id
        : initialState.restorationMode;
    const cameraPreset = ACADEMIC_FOUNTAIN_CAMERA_PRESETS.some((preset) => preset.id === saved.cameraPreset)
      ? saved.cameraPreset as AcademicFountainCameraPresetId
      : initialState.cameraPreset;
    const requestedWaterFlow = typeof saved.requestedWaterFlow === 'number'
      && Number.isFinite(saved.requestedWaterFlow)
      ? THREE.MathUtils.clamp(saved.requestedWaterFlow, 0, 1)
      : initialState.requestedWaterFlow;
    const waterOn = typeof saved.waterOn === 'boolean' ? saved.waterOn : initialState.waterOn;
    const savedFlow = (value: unknown, fallback: number) => (
      typeof value === 'number' && Number.isFinite(value)
        ? THREE.MathUtils.clamp(value, 0, 1)
        : fallback
    );
    // Version-2 saves created before these visual fields existed restore to a
    // stable settled state instead of replaying the default 72% startup flow.
    const waterFlow = savedFlow(saved.waterFlow, waterOn ? requestedWaterFlow : 0);
    const sheetFlow = savedFlow(saved.sheetFlow, waterFlow);
    const residualDrip = savedFlow(saved.residualDrip, 0);
    const ringRotating = typeof saved.ringRotating === 'boolean'
      ? saved.ringRotating
      : initialState.ringRotating;
    const ringAngle = typeof saved.ringAngle === 'number' && Number.isFinite(saved.ringAngle)
      ? saved.ringAngle
      : 0;
    const quality: GraphicsQuality = saved.quality === 'low'
      || saved.quality === 'medium'
      || saved.quality === 'high'
      ? saved.quality
      : this.graphicsQuality;

    for (let attempts = 0; attempts < ACADEMIC_FOUNTAIN_SCENE_MODES.length; attempts += 1) {
      const state = getAcademicFountainState(fountain);
      if (!state || state.sceneMode === sceneMode) break;
      cycleAcademicFountainSceneMode(fountain);
    }
    for (let attempts = 0; attempts < ACADEMIC_FOUNTAIN_STATUE_MATERIALS.length; attempts += 1) {
      const state = getAcademicFountainState(fountain);
      if (!state || state.statueMaterial === statueMaterial) break;
      cycleAcademicFountainStatueMaterial(fountain);
    }
    for (let attempts = 0; attempts < ACADEMIC_FOUNTAIN_RESTORATION_MODES.length; attempts += 1) {
      const state = getAcademicFountainState(fountain);
      if (!state || state.restorationMode === restorationMode) break;
      cycleAcademicFountainRestoration(fountain);
    }
    resetAcademicFountainCameraPreset(fountain);
    for (let attempts = 0; attempts < ACADEMIC_FOUNTAIN_CAMERA_PRESETS.length; attempts += 1) {
      const state = getAcademicFountainState(fountain);
      if (!state || state.cameraPreset === cameraPreset) break;
      cycleAcademicFountainCameraPreset(fountain);
    }

    let state = getAcademicFountainState(fountain)!;
    if (typeof saved.infinityLightOn === 'boolean' && state.infinityLightOn !== saved.infinityLightOn) {
      toggleAcademicFountainInfinityLight(fountain);
    }
    state = getAcademicFountainState(fountain)!;
    if (typeof saved.engravingsHighlighted === 'boolean'
      && state.engravingsHighlighted !== saved.engravingsHighlighted) {
      toggleAcademicFountainEngravings(fountain);
    }
    state = getAcademicFountainState(fountain)!;
    if (typeof saved.cutawayVisible === 'boolean' && state.cutawayVisible !== saved.cutawayVisible) {
      toggleAcademicFountainCutaway(fountain);
    }
    state = getAcademicFountainState(fountain)!;
    if (typeof saved.geometryGridVisible === 'boolean'
      && state.geometryGridVisible !== saved.geometryGridVisible) {
      toggleAcademicFountainGeometryGrid(fountain);
    }
    this.setGraphicsQuality(quality);
    restoreAcademicFountainRuntimeSnapshot(fountain, {
      waterOn,
      waterFlow,
      requestedWaterFlow,
      sheetFlow,
      residualDrip,
      ringRotating,
      ringAngle,
    });

    const restoredState = getAcademicFountainState(fountain)!;
    if (saved.environmentOwned === true) {
      this.applyAcademicFountainSceneEnvironment(restoredState.sceneMode);
    } else {
      this.academicFountainEnvironmentOwned = false;
    }
    return true;
  }

  getActiveAcademicFountainHotspot() {
    return this.activeAcademicFountainHotspot && this.isAcademicFountainNearby();
  }

  isAcademicFountainNearby() {
    const fountain = this.getAcademicFountainRoot();
    if (!fountain) return false;
    const center = fountain.getWorldPosition(new THREE.Vector3());
    const interactionRange = WALK_INSPECT_DISTANCE + 0.5;
    return Math.hypot(this.camera.position.x - center.x, this.camera.position.z - center.z) <= interactionRange;
  }

  private setAcademicFountainInspectionControls(active: boolean, presetId?: AcademicFountainCameraPresetId) {
    active = active && OBJECT_INTERACTIONS_ENABLED;
    this.academicFountainInspectionActive = active;
    if (active) {
      this.controls.minDistance = ACADEMIC_FOUNTAIN_CONFIG.orbit.minimumDistanceMetres * 0.1;
      this.controls.maxDistance = ACADEMIC_FOUNTAIN_CONFIG.orbit.maximumDistanceMetres * 0.1;
      const topDown = presetId === 'top-down';
      // The authored plan view uses Z-up while looking almost exactly down the
      // world's Y axis. Normal courtyard polar limits would push it into an
      // unwanted oblique view on the next OrbitControls update.
      this.controls.minPolarAngle = topDown ? 0 : ACADEMIC_FOUNTAIN_CONFIG.orbit.minimumPolarAngle;
      this.controls.maxPolarAngle = topDown ? Math.PI : ACADEMIC_FOUNTAIN_CONFIG.orbit.maximumPolarAngle;
      this.controls.enableRotate = !topDown;
      return;
    }
    if (this.activeInteriorBuildingId) return;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 980 * MASTERPLAN_RESCALE;
    this.controls.minPolarAngle = 0;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.enableRotate = this.mode !== 'plan' && this.mode !== 'walk';
  }

  isAcademicFountainInspectionActive() {
    return this.academicFountainInspectionActive;
  }

  focusAcademicFountain(presetId?: AcademicFountainCameraPresetId) {
    if (!OBJECT_INTERACTIONS_ENABLED) return false;
    const fountain = this.getAcademicFountainRoot();
    if (!fountain || this.mode === 'walk') return false;
    const pose = getAcademicFountainCameraPose(fountain, presetId);
    this.setAcademicFountainInspectionControls(true, pose.id);
    this.camera.up.copy(pose.up);
    this.camera.fov = pose.fieldOfView;
    this.camera.near = 0.02;
    applyPerspectiveLens(this.camera, this.camera.fov);
    this.animateCamera(pose.position, pose.target, 820);
    return true;
  }

  private setCerebrumLibraryInspectionControls(active: boolean) {
    active = active && OBJECT_INTERACTIONS_ENABLED;
    const root = this.getCerebrumLibraryRoot();
    this.cerebrumLibraryInspectionActive = active && Boolean(root);
    if (root) {
      setCerebrumLibraryCutaway(root, this.cerebrumLibraryInspectionActive);
      setCerebrumLibraryOrbitMode(root, this.cerebrumLibraryInspectionActive);
    }
    if (this.cerebrumLibraryInspectionActive && root) {
      const preset = getCerebrumLibraryOrbitPreset(root);
      this.controls.minDistance = preset.minDistance;
      this.controls.maxDistance = preset.maxDistance;
      this.controls.minPolarAngle = 0.06;
      this.controls.maxPolarAngle = Math.PI * 0.49;
      this.controls.enableRotate = true;
      return;
    }
    if (this.activeInteriorBuildingId || this.academicFountainInspectionActive) return;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 980 * MASTERPLAN_RESCALE;
    this.controls.minPolarAngle = 0;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.enableRotate = this.mode !== 'plan' && this.mode !== 'walk';
    this.updateWorldStreaming(this.cerebrumLibraryPresence, true);
  }

  focusCerebrumLibrary() {
    if (!OBJECT_INTERACTIONS_ENABLED) return false;
    const root = this.ensureCerebrumLibraryMounted('orbit');
    if (!root || this.mode === 'walk') return false;
    const preset = getCerebrumLibraryOrbitPreset(root);
    this.setAcademicFountainInspectionControls(false);
    this.setCerebrumLibraryInspectionControls(true);
    this.cerebrumStreaming.lastActiveAt = this.elapsed;
    this.updateWorldStreaming(true, true);
    this.camera.up.set(0, 1, 0);
    this.camera.fov = preset.fov;
    this.camera.near = 0.015;
    applyPerspectiveLens(this.camera, this.camera.fov);
    this.animateCamera(
      new THREE.Vector3().fromArray(preset.position),
      new THREE.Vector3().fromArray(preset.target),
      820,
    );
    return true;
  }

  enterCerebrumLibraryWalk() {
    if (!OBJECT_INTERACTIONS_ENABLED) return false;
    const root = this.ensureCerebrumLibraryMounted('walk');
    if (!root) return false;
    if (this.mode !== 'walk') this.setMode('walk');
    this.setCerebrumLibraryInspectionControls(false);
    root.updateWorldMatrix(true, false);
    const snapshot = getCerebrumLibrarySnapshot(root);
    const depth = snapshot.dimensionsMetres.depth * 0.1;
    const spawn = root.localToWorld(new THREE.Vector3(0, 0.035, depth * 0.5 - 0.72));
    const direction = new THREE.Vector3(0, -0.035, -1).transformDirection(root.matrixWorld).normalize();
    this.walkController.refreshNavigation();
    this.walkController.enter(spawn, direction, spawn);
    this.cerebrumLibraryPresence = true;
    this.cerebrumStreaming.phase = 'active';
    this.cerebrumStreaming.lastActiveAt = this.elapsed;
    this.updateWorldStreaming(true, true);
    this.callbacks.onCerebrumPresenceChange?.(true);
    return true;
  }

  isAcademicMainGateNearby() {
    const district = this.objectGroups.get('academic-libraries-theoretical-labs');
    const gate = district?.getObjectByName('academic-libraries-theoretical-labs__ACADEMIC_ZONE__MAIN_ENTRANCE');
    if (!gate) return false;
    const interactionRange = WALK_INSPECT_DISTANCE * 1.35;
    const collider = gate.getObjectByName('ACADEMIC__MAIN_GATE_CLOSED_COLLIDER');
    if (collider) {
      collider.updateWorldMatrix(true, false);
      const bounds = new THREE.Box3().setFromObject(collider, true);
      const dx = this.camera.position.x < bounds.min.x
        ? bounds.min.x - this.camera.position.x
        : this.camera.position.x > bounds.max.x
          ? this.camera.position.x - bounds.max.x
          : 0;
      const dz = this.camera.position.z < bounds.min.z
        ? bounds.min.z - this.camera.position.z
        : this.camera.position.z > bounds.max.z
          ? this.camera.position.z - bounds.max.z
          : 0;
      return Math.hypot(dx, dz) <= interactionRange;
    }
    const gatePosition = gate.getWorldPosition(new THREE.Vector3());
    return Math.hypot(this.camera.position.x - gatePosition.x, this.camera.position.z - gatePosition.z)
      <= interactionRange;
  }

  private applyAcademicGateOpen(open: boolean, refreshNavigation = true) {
    const district = this.objectGroups.get('academic-libraries-theoretical-labs');
    if (!district) return false;
    if (!open && district.userData.collisionEnabled !== false && this.walkController?.getSnapshot().active) {
      const collider = district.getObjectByName('ACADEMIC__MAIN_GATE_CLOSED_COLLIDER');
      if (collider) {
        collider.updateWorldMatrix(true, false);
        const occupiedGateBounds = new THREE.Box3().setFromObject(collider, true).expandByScalar(WALK_RADIUS);
        if (occupiedGateBounds.containsPoint(this.camera.position)) {
          district.userData.academicGateClosePending = true;
          return false;
        }
      }
    }
    district.userData.academicGateOpen = open;
    district.traverse((object) => {
      if (object.userData.academicGateLeaf === true) {
        object.rotation.y = Number(object.userData[open ? 'openYaw' : 'closedYaw']);
      }
      if (object.userData.academicGateCollider === true) {
        object.userData.navObstacle = district.userData.collisionEnabled !== false && !open;
      }
    });
    district.userData.academicGateClosePending = false;
    if (refreshNavigation) this.walkController?.refreshNavigation();
    return true;
  }

  private retryPendingAcademicGateClose() {
    if (this.activeTimeOfDay !== 'night') return;
    const district = this.objectGroups.get('academic-libraries-theoretical-labs');
    if (!district?.userData.academicGateClosePending) return;
    this.applyAcademicGateOpen(false);
  }

  private syncAcademicGateForTime(forceDefault = false) {
    const district = this.objectGroups.get('academic-libraries-theoretical-labs');
    if (!district) return;
    const lightPhase = this.activeTimeOfDay === 'night' ? 'night' : 'day';
    const previousPhase = district.userData.academicGateLightPhase as 'day' | 'night' | undefined;
    if (forceDefault || lightPhase === 'day' || previousPhase !== lightPhase) {
      this.applyAcademicGateOpen(lightPhase === 'day', false);
    }
    district.userData.academicGateLightPhase = lightPhase;
    this.syncAcademicNightLighting();
    this.walkController?.refreshNavigation();
  }

  private syncAcademicNightLighting() {
    const district = this.objectGroups.get('academic-libraries-theoretical-labs');
    if (!district) return;
    const enabled = this.activeTimeOfDay === 'night' && district.userData.academicReadingLightsOn !== false;
    const materials = new Set<THREE.MeshStandardMaterial>();
    district.traverse((object) => {
      if (object.userData.academicNightOrangeLight !== true) return;
      if (object instanceof THREE.Light) {
        object.visible = enabled;
        object.intensity = enabled ? Number(object.userData.academicNightLightIntensity ?? 0.8) : 0;
        return;
      }
      if (!(object instanceof THREE.Mesh)) return;
      const meshMaterials = Array.isArray(object.material) ? object.material : [object.material];
      meshMaterials.forEach((material) => {
        if (material instanceof THREE.MeshStandardMaterial) materials.add(material);
      });
    });
    materials.forEach((material) => {
      const target = Number(material.userData.academicNightEmissiveIntensity ?? 2.2);
      material.emissiveIntensity = enabled ? target : 0.035;
      material.needsUpdate = true;
    });
    district.userData.ashcroftNightLightsOn = enabled;
    district.userData.cerebrumNightLightsOn = enabled;
  }

  private performWellOfInfiniteKnowledgeInteraction(action: string) {
    const fountain = this.getAcademicFountainRoot();
    if (!fountain || (!this.isAcademicFountainNearby() && !this.academicFountainInspectionActive)) {
      return {
        title: 'Fountain Out of Reach',
        message: `Stand beside ${ACADEMIC_FOUNTAIN_TITLE} to use its architectural control panel.`,
        state: { available: false },
      };
    }
    const metadata = fountain.userData.academicFountain as {
      name: string;
      dedication: string;
      history: string;
    };
    const current = getAcademicFountainState(fountain)!;

    if (action === ACADEMIC_FOUNTAIN_INTERACTION_ACTIONS.readPlaque) {
      return { title: metadata.name, message: `${metadata.dedication} ${metadata.history}`, state: { ...current } };
    }
    if (action === ACADEMIC_FOUNTAIN_INTERACTION_ACTIONS.toggleWater) {
      const state = setAcademicFountainWater(fountain, !current.waterOn)!;
      return {
        title: state.waterOn ? 'Measured Water System Starting' : 'Measured Water System Stopping',
        message: state.waterOn
          ? 'Thin sheets and radial channels strengthen gradually toward the selected flow.'
          : 'Sheets weaken before the channels settle; residual drops and dark wet stone remain.',
        state: { ...state },
      };
    }
    if (action === ACADEMIC_FOUNTAIN_INTERACTION_ACTIONS.increaseWaterFlow
      || action === ACADEMIC_FOUNTAIN_INTERACTION_ACTIONS.decreaseWaterFlow) {
      const amount = action === ACADEMIC_FOUNTAIN_INTERACTION_ACTIONS.increaseWaterFlow ? 0.1 : -0.1;
      const state = adjustAcademicFountainWaterFlow(fountain, amount)!;
      return {
        title: `Water Flow ${Math.round(state.requestedWaterFlow * 100)}%`,
        message: 'The hydraulic system adjusts channel and sheet flow progressively rather than changing abruptly.',
        state: { ...state },
      };
    }
    if (action === ACADEMIC_FOUNTAIN_INTERACTION_ACTIONS.toggleInfinityLight) {
      const state = toggleAcademicFountainInfinityLight(fountain)!;
      return {
        title: state.infinityLightOn ? 'Infinity Inlay Lit' : 'Infinity Inlay Dark',
        message: state.infinityLightOn
          ? 'A restrained amber architectural line reveals the faceted loop.'
          : 'The structural blackened-bronze loop remains legible without its internal inlay.',
        state: { ...state },
      };
    }
    if (action === ACADEMIC_FOUNTAIN_INTERACTION_ACTIONS.highlightEngravings) {
      const state = toggleAcademicFountainEngravings(fountain)!;
      return {
        title: state.engravingsHighlighted ? 'Scientific Engravings Highlighted' : 'Engraving Highlight Removed',
        message: 'Coordinate axes, solstice markers, network pins, and measured orbital ticks remain integrated into the architecture.',
        state: { ...state },
      };
    }
    if (action === ACADEMIC_FOUNTAIN_INTERACTION_ACTIONS.describeNextSymbol) {
      const symbol = inspectNextAcademicFountainSymbol(fountain)!;
      return { title: symbol.name, message: `${symbol.description} Placement: ${symbol.placement}.`, state: { ...current, symbol: symbol.name } };
    }
    if (action === ACADEMIC_FOUNTAIN_INTERACTION_ACTIONS.toggleCutaway) {
      const state = toggleAcademicFountainCutaway(fountain)!;
      return {
        title: state.cutawayVisible ? 'Hydraulic Cutaway Shown' : 'Hydraulic Cutaway Hidden',
        message: state.cutawayVisible
          ? 'The reservoir, pressure riser, return pipes, channels, and hidden drainage are exposed as a technical diagram.'
          : 'The subsurface system is concealed again.',
        state: { ...state },
      };
    }
    if (action === ACADEMIC_FOUNTAIN_INTERACTION_ACTIONS.toggleGeometryGrid) {
      const state = toggleAcademicFountainGeometryGrid(fountain)!;
      return {
        title: state.geometryGridVisible ? 'Construction Grid Shown' : 'Construction Grid Hidden',
        message: 'The composition resolves into coordinate axes, measured circles, offsets, and architectural alignments.',
        state: { ...state },
      };
    }
    if (action === ACADEMIC_FOUNTAIN_INTERACTION_ACTIONS.toggleRingRotation) {
      const state = toggleAcademicFountainRingRotation(fountain)!;
      return {
        title: state.ringRotating ? 'Orbital Ring Inspection Running' : 'Orbital Ring Inspection Paused',
        message: 'The structurally supported ring rotates only for slow design inspection.',
        state: { ...state },
      };
    }
    if (action === ACADEMIC_FOUNTAIN_INTERACTION_ACTIONS.cycleStatueMaterial) {
      const state = cycleAcademicFountainStatueMaterial(fountain)!;
      const mode = ACADEMIC_FOUNTAIN_STATUE_MATERIALS.find((entry) => entry.id === state.statueMaterial)!;
      return { title: mode.label, message: mode.description, state: { ...state } };
    }
    if (action === ACADEMIC_FOUNTAIN_INTERACTION_ACTIONS.cycleRestorationView) {
      const state = cycleAcademicFountainRestoration(fountain)!;
      const mode = ACADEMIC_FOUNTAIN_RESTORATION_MODES.find((entry) => entry.id === state.restorationMode)
        ?? ACADEMIC_FOUNTAIN_RESTORATION_MODES[0];
      return { title: mode.label, message: mode.description, state: { ...state } };
    }
    if (action === ACADEMIC_FOUNTAIN_INTERACTION_ACTIONS.cycleSceneMode) {
      const state = cycleAcademicFountainSceneMode(fountain)!;
      const sceneMode = ACADEMIC_FOUNTAIN_SCENE_MODES.find((entry) => entry.id === state.sceneMode)!;
      this.applyAcademicFountainSceneEnvironment(state.sceneMode);
      return { title: sceneMode.label, message: sceneMode.description, state: { ...state } };
    }
    if (action === ACADEMIC_FOUNTAIN_INTERACTION_ACTIONS.cycleCameraPreset) {
      const state = cycleAcademicFountainCameraPreset(fountain)!;
      const preset = ACADEMIC_FOUNTAIN_CAMERA_PRESETS.find((entry) => entry.id === state.cameraPreset)!;
      return { title: preset.label, message: preset.description, state: { ...state, cameraRequested: state.cameraPreset } };
    }
    if (action === ACADEMIC_FOUNTAIN_INTERACTION_ACTIONS.resetCamera) {
      const state = resetAcademicFountainCameraPreset(fountain)!;
      return { title: 'Hero Camera Restored', message: 'The camera returns to the complete ceremonial composition.', state: { ...state, cameraRequested: 'hero' } };
    }
    if (action === ACADEMIC_FOUNTAIN_INTERACTION_ACTIONS.toggleDebug) {
      const state = toggleAcademicFountainDebug(fountain)!;
      return {
        title: state.debugVisible ? 'Fountain Debug View Shown' : 'Fountain Debug View Hidden',
        message: 'Collision boundaries, water paths, construction geometry, lights, and live scene statistics are exposed for inspection.',
        state: { ...state },
      };
    }
    return {
      title: 'Orbit Inspection Ready',
      message: 'Explore mode frames Seshat, the infinity sculpture, orbital ring, platforms, and basin in the selected camera view.',
      state: { ...current, orbitRequested: true, cameraRequested: current.cameraPreset },
    };
  }

  performAcademicInteraction(action: string) {
    if (!OBJECT_INTERACTIONS_ENABLED) {
      return {
        title: 'Interactions paused',
        message: 'Special object interactions are temporarily disabled.',
        state: { available: false, interactionsEnabled: false },
      };
    }
    const district = this.objectGroups.get('academic-libraries-theoretical-labs');
    if (!district) return { title: 'Academic District', message: 'The district is unavailable.' };
    const legacyFountainActionMap: Record<string, string> = {
      'throw fountain coin': ACADEMIC_FOUNTAIN_INTERACTION_ACTIONS.describeNextSymbol,
      'sit on fountain rim': ACADEMIC_FOUNTAIN_INTERACTION_ACTIONS.orbit,
      'toggle fountain lanterns': ACADEMIC_FOUNTAIN_INTERACTION_ACTIONS.toggleInfinityLight,
      'inspect fountain symbols': ACADEMIC_FOUNTAIN_INTERACTION_ACTIONS.describeNextSymbol,
      'cycle fountain restoration': ACADEMIC_FOUNTAIN_INTERACTION_ACTIONS.cycleRestorationView,
      'toggle fountain leaves': ACADEMIC_FOUNTAIN_INTERACTION_ACTIONS.toggleGeometryGrid,
    };
    const normalizedAction = legacyFountainActionMap[action] ?? action;
    const contemporaryFountainActions = new Set<string>(Object.values(ACADEMIC_FOUNTAIN_INTERACTION_ACTIONS));
    if (contemporaryFountainActions.has(normalizedAction)) {
      return this.performWellOfInfiniteKnowledgeInteraction(normalizedAction);
    }
    const fountainActions = new Set([
      'read fountain plaque',
      'toggle fountain water',
      'throw fountain coin',
      'sit on fountain rim',
      'toggle fountain lanterns',
      'inspect fountain symbols',
      'cycle fountain restoration',
      'toggle fountain cutaway',
      'toggle fountain leaves',
      'orbit fountain',
    ]);
    if (fountainActions.has(action)) {
      const fountain = this.getAcademicFountainRoot();
      if (!fountain || !this.isAcademicFountainNearby()) {
        return {
          title: 'Fountain Out of Reach',
          message: `Stand beside ${ACADEMIC_FOUNTAIN_TITLE} to use its architectural control panel.`,
          state: { available: false },
        };
      }
      const metadata = fountain.userData.academicFountain as {
        name: string;
        dedication: string;
        history: string;
        eras: Record<string, string>;
      };
      const current = getAcademicFountainState(fountain)!;
      if (action === 'read fountain plaque') {
        return { title: `${metadata.name} · 1486`, message: `${metadata.dedication}. ${metadata.history}`, state: { ...current } };
      }
      if (action === 'toggle fountain water') {
        const state = setAcademicFountainWater(fountain, !current.waterOn)!;
        return {
          title: state.waterOn ? 'Fountain Flow Restored' : 'Maintenance Valve Closing',
          message: state.waterOn
            ? 'The four raven spouts resume their quiet fall into the dark basin.'
            : 'The streams weaken gradually; residual drops and wet mineral channels remain.',
          state: { ...state },
        };
      }
      if (action === 'throw fountain coin') {
        const state = throwAcademicFountainCoin(fountain)!;
        return { title: 'Coin Cast', message: 'A small localized splash opens into a fading ring beneath the scholar.', state: { ...state } };
      }
      if (action === 'sit on fountain rim') {
        const seat = getAcademicFountainSeatPoint(fountain, this.camera.position);
        if (seat) {
          this.walkController.seatTarget.copy(seat).add(new THREE.Vector3(0, 0.12, 0));
          this.walkController.isSitting = true;
        }
        return { title: 'Seated at the Basin', message: 'The polished rim is cold and damp. Move with WASD or the arrow keys to stand.', state: { seated: Boolean(seat) } };
      }
      if (action === 'toggle fountain lanterns') {
        const state = toggleAcademicFountainLanterns(fountain)!;
        return { title: state.lanternsOn ? 'Court Lanterns Lit' : 'Court Lanterns Extinguished', message: state.lanternsOn ? 'Restrained amber light returns to the wet stones.' : 'The court settles back into blue-grey shadow.', state: { ...state } };
      }
      if (action === 'inspect fountain symbols') {
        const symbol = inspectNextAcademicFountainSymbol(fountain)!;
        return { title: symbol.name, message: symbol.description, state: { symbol: symbol.name } };
      }
      if (action === 'cycle fountain restoration') {
        const state = cycleAcademicFountainRestoration(fountain)!;
        return {
          title: state.restorationMode === 'off' ? 'Restoration Overlay Off' : `${state.restorationMode[0].toUpperCase()}${state.restorationMode.slice(1)} Fabric Highlighted`,
          message: state.restorationMode === 'off' ? 'The fountain returns to its normal weathered appearance.' : metadata.eras[state.restorationMode],
          state: { ...state },
        };
      }
      if (action === 'toggle fountain cutaway') {
        const state = toggleAcademicFountainCutaway(fountain)!;
        return { title: state.cutawayVisible ? 'Hydraulic Cutaway Shown' : 'Hydraulic Cutaway Hidden', message: state.cutawayVisible ? 'The basin, central riser, overflow pipe, drain, and underground cistern are visible as a conservation diagram.' : 'The subsurface conservation diagram is closed.', state: { ...state } };
      }
      if (action === 'toggle fountain leaves') {
        const state = toggleAcademicFountainLeaves(fountain)!;
        return { title: state.floatingLeavesVisible ? 'Autumn Leaves Added' : 'Basin Leaves Cleared', message: state.floatingLeavesVisible ? 'Wet copper and olive leaves drift back across the dark water.' : 'The floating leaves have been removed from the basin.', state: { ...state } };
      }
      return { title: 'Orbit Inspection Ready', message: 'Explore mode now frames the fountain for close orbit inspection.', state: { orbitRequested: true } };
    }
    if (action === 'open main gate') {
      if (this.activeTimeOfDay !== 'night') {
        this.applyAcademicGateOpen(true);
        return {
          title: 'Main Gate Open for Daylight',
          message: 'The porter keeps the Blackwood gate open from sunrise through the evening.',
          state: { gateOpen: true },
        };
      }
      const open = district.userData.academicGateOpen !== true;
      const changed = this.applyAcademicGateOpen(open);
      if (!changed && !open) {
        return {
          title: 'Main Gate Held Open',
          message: 'The porter waits for the threshold to clear before closing the gate.',
          state: { gateOpen: true },
        };
      }
      return {
        title: open ? 'Main Gate Opened' : 'Main Gate Closed',
        message: open ? 'The wrought-iron leaves swing inward toward the porter\'s lodge.' : 'The gate leaves meet beneath the Blackwood crest.',
        state: { gateOpen: open },
      };
    }
    if (action === 'toggle reading-room lights') {
      const on = district.userData.academicReadingLightsOn !== false;
      district.userData.academicReadingLightsOn = !on;
      const materials = new Set<THREE.MeshStandardMaterial>();
      district.traverse((object) => {
        if (!(object instanceof THREE.Mesh) || object.userData.academicReadingLights !== true) return;
        const meshMaterials = Array.isArray(object.material) ? object.material : [object.material];
        meshMaterials.forEach((material) => {
          if (material instanceof THREE.MeshStandardMaterial) materials.add(material);
        });
      });
      materials.forEach((material) => {
        material.userData.academicOriginalEmissive ??= material.emissiveIntensity || 1.1;
        material.emissiveIntensity = on ? 0.02 : Number(material.userData.academicOriginalEmissive);
        material.needsUpdate = true;
      });
      this.syncAcademicNightLighting();
      return {
        title: on ? 'Reading Rooms Dimmed' : 'Reading Rooms Lit',
        message: on ? 'Cerebrum Externum and Wren settle into deep shadow.' : 'Selected leaded windows regain their restrained amber glow.',
        state: { readingLightsOn: !on },
      };
    }
    if (action === 'ring chapel bell') {
      const audible = this.academicAudio.ringBell();
      district.userData.chapelBellRings = Number(district.userData.chapelBellRings ?? 0) + 1;
      return {
        title: 'St Anselm Bell',
        message: audible ? 'A low three-tone bell rolls over the wet quadrangles.' : 'The bell moves silently while campus audio is muted.',
        state: { rings: district.userData.chapelBellRings, audible },
      };
    }
    const hotspot = this.getActiveAcademicHotspot();
    if (action === 'inspect entrance' && hotspot) {
      return {
        title: `${hotspot.name} · ${hotspot.founded}`,
        message: hotspot.history,
        building: hotspot,
      };
    }
    return {
      title: 'Blackwood Academic District',
      message: 'A road-bounded university district of quadrangles, libraries, old science courts, residences, gardens, and canal service edges.',
      building: hotspot,
    };
  }

  setAcademicFountainWaterFlow(requestedFlow: number) {
    if (!OBJECT_INTERACTIONS_ENABLED) {
      return {
        title: 'Interactions paused',
        message: 'Special object interactions are temporarily disabled.',
        state: { available: false, interactionsEnabled: false },
      };
    }
    const fountain = this.getAcademicFountainRoot();
    if (!fountain || (!this.isAcademicFountainNearby() && !this.academicFountainInspectionActive)) {
      return {
        title: 'Fountain Out of Reach',
        message: `Stand beside ${ACADEMIC_FOUNTAIN_TITLE} to calibrate its hydraulic system.`,
        state: { available: false },
      };
    }
    const target = THREE.MathUtils.clamp(requestedFlow, 0, 1);
    let state = getAcademicFountainState(fountain)!;
    if (target > 0 && !state.waterOn) state = setAcademicFountainWater(fountain, true)!;
    state = adjustAcademicFountainWaterFlow(fountain, target - state.requestedWaterFlow)!;
    if (target === 0 && state.waterOn) state = setAcademicFountainWater(fountain, false)!;
    return {
      title: target === 0 ? 'Measured Water System Stopping' : `Water Flow ${Math.round(target * 100)}%`,
      message: target === 0
        ? 'Sheets weaken before the channels settle; residual drops and dark wet stone remain.'
        : 'The hydraulic system moves progressively toward the exact selected channel and sheet flow.',
      state: { ...state },
    };
  }

  async setAcademicAudioMuted(muted: boolean) {
    await this.academicAudio.setMuted(muted);
    const root = this.getCerebrumLibraryRoot();
    if (root) setCerebrumLibraryMuted(root, muted);
    return this.academicAudio.isMuted();
  }

  isAcademicAudioMuted() {
    return this.academicAudio.isMuted();
  }

  private restoreTransmissionMaterial(
    material: THREE.MeshPhysicalMaterial,
    state: TransmissionMaterialState,
  ) {
    material.transmission = state.transmission;
    material.thickness = state.thickness;
    material.opacity = state.opacity;
    material.transparent = state.transparent;
    material.depthWrite = state.depthWrite;
    material.alphaHash = state.alphaHash;
    material.roughness = state.roughness;
    material.needsUpdate = true;
  }

  private isCustomPhysicalMaterialProgram(material: THREE.MeshPhysicalMaterial) {
    return material.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile
      || material.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey;
  }

  private mediumFullMaterialSignature(material: THREE.MeshPhysicalMaterial) {
    const textureId = (texture: THREE.Texture | null) => texture?.uuid ?? '';
    const normalScale = material.normalScale;
    return [
      material.color.getHexString(),
      material.emissive.getHexString(),
      Number(material.emissiveIntensity.toFixed(4)),
      Number(Math.max(material.roughness, this.fullIslandAdaptiveStage >= 1 ? 0.28 : 0.17).toFixed(4)),
      Number(material.metalness.toFixed(4)),
      Number(material.opacity.toFixed(4)),
      Number(material.transmission > 0),
      material.side,
      Number(material.depthTest),
      material.depthFunc,
      Number(material.colorWrite),
      Number(material.vertexColors),
      Number(material.fog),
      Number(material.flatShading),
      Number(material.alphaTest.toFixed(4)),
      Number(material.alphaToCoverage),
      material.blending,
      Number(material.premultipliedAlpha),
      Number(material.dithering),
      Number(material.toneMapped),
      Number(material.polygonOffset),
      Number(material.polygonOffsetFactor.toFixed(4)),
      Number(material.polygonOffsetUnits.toFixed(4)),
      textureId(material.map),
      textureId(material.lightMap),
      textureId(material.aoMap),
      textureId(material.emissiveMap),
      textureId(material.bumpMap),
      textureId(material.normalMap),
      textureId(material.displacementMap),
      textureId(material.roughnessMap),
      textureId(material.metalnessMap),
      textureId(material.alphaMap),
      textureId(material.envMap),
      Number(material.lightMapIntensity.toFixed(4)),
      Number(material.aoMapIntensity.toFixed(4)),
      Number(material.bumpScale.toFixed(4)),
      material.normalMapType,
      Number(normalScale.x.toFixed(4)),
      Number(normalScale.y.toFixed(4)),
      Number(material.displacementScale.toFixed(4)),
      Number(material.displacementBias.toFixed(4)),
      Number(material.envMapIntensity.toFixed(4)),
      material.wireframe,
      Number(material.wireframeLinewidth.toFixed(4)),
      JSON.stringify((material as THREE.MeshPhysicalMaterial & { defines?: Record<string, unknown> }).defines ?? {}),
    ].join('|');
  }

  private getMediumFullStandardMaterial(material: THREE.MeshPhysicalMaterial, object: THREE.Mesh) {
    const drawVariant = [object.type,
      object instanceof THREE.InstancedMesh && Boolean(object.instanceColor),
      object instanceof THREE.BatchedMesh && Boolean((object as THREE.BatchedMesh & { _colorsTexture?: THREE.Texture })._colorsTexture),
      Object.entries(object.geometry.attributes).map(([name, attribute]) => `${name}:${attribute.itemSize}`).sort().join(','),
    ].join(':');
    const signature = `${drawVariant}|${this.mediumFullMaterialSignature(material)}`;
    const cached = this.mediumFullCanonicalMaterials.get(signature);
    if (cached) return cached;

    // MeshPhysicalMaterial extends MeshStandardMaterial, so Standard.copy()
    // deliberately copies the common PBR channels while dropping clearcoat,
    // sheen, iridescence, and transmission defines from this live-only tier.
    const replacement = new THREE.MeshStandardMaterial();
    replacement.copy(material);
    replacement.name = `${material.name || 'Physical material'} [Medium Full standard tier]`;
    replacement.userData = {
      ...material.userData,
      mediumFullIslandMaterialTier: true,
      authoredPhysicalMaterialUuid: material.uuid,
    };
    replacement.transparent = false;
    replacement.depthWrite = true;
    replacement.blending = THREE.NormalBlending;
    replacement.premultipliedAlpha = false;
    replacement.alphaHash = material.opacity < 0.98;
    replacement.opacity = replacement.alphaHash
      ? THREE.MathUtils.clamp(Math.max(material.opacity, 0.68), 0.68, 0.92)
      : 1;
    replacement.roughness = Math.max(
      material.roughness,
      this.fullIslandAdaptiveStage >= 1 ? 0.28 : 0.17,
    );
    // Transmission glass still needs to read as reflective glazing after the
    // costly physical pass is removed. Preserve authored emissive values and
    // add only a restrained color reflection when none was authored.
    if (material.transmission > 0 && replacement.emissiveIntensity <= 0.001) {
      replacement.emissive.copy(material.color);
      replacement.emissiveIntensity = 0.12;
    }
    replacement.needsUpdate = true;
    this.mediumFullCanonicalMaterials.set(signature, replacement);
    return replacement;
  }

  private restoreMediumFullMaterialTier() {
    this.mediumFullMaterialAssignments.forEach((assignment, mesh) => {
      if (mesh.material === assignment.optimized) mesh.material = assignment.original;
    });
    this.mediumFullMaterialAssignments.clear();
    this.mediumFullMaterialTierActive = false;
    this.mediumFullMaterialTierSkippedCustom = 0;
  }

  private applyMediumFullMaterialTier(scope: THREE.Object3D = this.modelRoot) {
    this.mediumFullMaterialAssignments.forEach((assignment, mesh) => {
      if (!mesh.parent || (mesh.material !== assignment.original && mesh.material !== assignment.optimized)) {
        this.mediumFullMaterialAssignments.delete(mesh);
      }
    });
    let skippedCustom = 0;
    scope.traverse((object) => {
      if (!(object instanceof THREE.Mesh)
        || object.userData.gpuBatchSource === true
        || object.userData.gpuBatchMetadataAnchor === true
        || object.userData.gpuAuthoredMetadataAnchor === true) return;

      const existing = this.mediumFullMaterialAssignments.get(object);
      const original = existing?.original ?? object.material;
      const authoredMaterials = Array.isArray(original) ? original : [original];
      let changed = false;
      const optimizedMaterials = authoredMaterials.map((candidate) => {
        if (!(candidate instanceof THREE.MeshPhysicalMaterial)) return candidate;
        if (this.isCustomPhysicalMaterialProgram(candidate)) {
          skippedCustom += 1;
          return candidate;
        }
        changed = true;
        return this.getMediumFullStandardMaterial(candidate, object);
      });
      if (!changed) return;
      const optimized = Array.isArray(original) ? optimizedMaterials : optimizedMaterials[0];
      object.material = optimized;
      this.mediumFullMaterialAssignments.set(object, { original, optimized });
    });
    this.mediumFullMaterialTierActive = this.mediumFullMaterialAssignments.size > 0;
    this.mediumFullMaterialTierSkippedCustom = scope === this.modelRoot
      ? skippedCustom
      : Math.max(this.mediumFullMaterialTierSkippedCustom, skippedCustom);
    if (scope === this.modelRoot) {
      const used = new Set<THREE.Material>();
      this.mediumFullMaterialAssignments.forEach((assignment) => {
        const materials = Array.isArray(assignment.optimized) ? assignment.optimized : [assignment.optimized];
        materials.forEach((material) => used.add(material));
      });
      this.mediumFullCanonicalMaterials.forEach((material, signature) => {
        if (used.has(material)) return;
        material.dispose();
        this.mediumFullCanonicalMaterials.delete(signature);
      });
    }
  }

  private applyMediumPhysicalFallback(scope: THREE.Object3D = this.modelRoot) {
    scope.traverse((object) => {
      if (!(object instanceof THREE.Mesh) || object.userData.gpuBatchSource === true) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((candidate) => {
        if (!(candidate instanceof THREE.MeshPhysicalMaterial) || candidate.transmission <= 0) return;
        if (!this.transmissionMaterialStates.has(candidate)) {
          this.transmissionMaterialStates.set(candidate, {
            transmission: candidate.transmission,
            thickness: candidate.thickness,
            opacity: candidate.opacity,
            transparent: candidate.transparent,
            depthWrite: candidate.depthWrite,
            alphaHash: candidate.alphaHash,
            roughness: candidate.roughness,
          });
        }
        const state = this.transmissionMaterialStates.get(candidate)!;
        candidate.transmission = 0;
        candidate.thickness = 0;
        candidate.transparent = false;
        candidate.depthWrite = true;
        candidate.alphaHash = state.opacity < 0.98;
        candidate.opacity = candidate.alphaHash
          ? THREE.MathUtils.clamp(Math.max(state.opacity, 0.68), 0.68, 0.92)
          : 1;
        candidate.roughness = Math.max(
          state.roughness,
          this.fullIslandAdaptiveStage >= 1 ? 0.28 : 0.17,
        );
        candidate.needsUpdate = true;
      });
    });
  }

  private applyFullIslandMaterialPolicy() {
    const fullIsland = this.worldStreaming.isFullIslandDetail();
    // Medium Full keeps the same no-transmission runtime profile in Edit; the
    // exact authored materials are mounted only around mutations and export.
    // Production serialization is the sole render-policy fidelity exception.
    const fidelityMode = this.productionExportActive;
    if (fidelityMode) {
      this.restoreMediumFullMaterialTier();
      let authoredTransmissionActive = false;
      this.transmissionMaterialStates.forEach((state, material) => {
        this.restoreTransmissionMaterial(material, state);
        authoredTransmissionActive ||= state.transmission > 0;
      });
      this.transmissionMaterialStates.clear();
      // Materials that entered Edit/export directly may never have passed
      // through the transmission policy, so include them in telemetry without
      // mutating their authored values.
      this.modelRoot.traverse((object) => {
        if (!(object instanceof THREE.Mesh) || object.userData.gpuBatchSource === true) return;
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        authoredTransmissionActive ||= materials.some((material) => (
          material instanceof THREE.MeshPhysicalMaterial && material.transmission > 0
        ));
      });
      this.renderer.transmissionResolutionScale = fullIsland && this.graphicsQuality === 'high' ? 0.35 : 1;
      this.fullIslandTransmissionPassActive = authoredTransmissionActive;
      return;
    }
    const useMediumStandardTier = fullIsland
      && this.graphicsQuality === 'medium'
      && !fidelityMode;

    if (useMediumStandardTier) {
      // Restore authored values before deriving the cheaper material. The
      // preceding frame may have applied the physical no-transmission policy.
      this.transmissionMaterialStates.forEach((state, material) => {
        this.restoreTransmissionMaterial(material, state);
      });
      this.transmissionMaterialStates.clear();
      this.applyMediumFullMaterialTier();
      // A custom physical shader may be unsafe to transplant onto Standard.
      // Keep it live, but still guarantee that Medium never enters Three's
      // full-scene transmission pass.
      this.applyMediumPhysicalFallback();
      this.renderer.transmissionResolutionScale = 1;
      this.fullIslandTransmissionPassActive = false;
      return;
    }

    this.restoreMediumFullMaterialTier();
    const transmissionPackages = new Set<string>();
    if (fullIsland && this.graphicsQuality === 'high') {
      const selectedObject = this.selectedId ? this.objectGroups.get(this.selectedId) : null;
      const selectedPackageId = this.worldStreaming.findPackageId(selectedObject);
      if (selectedPackageId) transmissionPackages.add(selectedPackageId);
      else {
        const nearest = this.worldStreaming.getSnapshot().packages
          .filter((pkg) => pkg.detailResident)
          .sort((a, b) => a.distanceMetres - b.distanceMetres)[0];
        if (nearest) transmissionPackages.add(nearest.id);
      }
    }

    const materialAllowed = new Map<THREE.MeshPhysicalMaterial, boolean>();
    const encounteredPhysicalMaterials = new Set<THREE.MeshPhysicalMaterial>();
    this.modelRoot.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const packageId = this.worldStreaming.findPackageId(object);
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((candidate) => {
        if (!(candidate instanceof THREE.MeshPhysicalMaterial)) return;
        encounteredPhysicalMaterials.add(candidate);
        if (candidate.transmission > 0 && !this.transmissionMaterialStates.has(candidate)) {
          this.transmissionMaterialStates.set(candidate, {
            transmission: candidate.transmission,
            thickness: candidate.thickness,
            opacity: candidate.opacity,
            transparent: candidate.transparent,
            depthWrite: candidate.depthWrite,
            alphaHash: candidate.alphaHash,
            roughness: candidate.roughness,
          });
        }
        if (!this.transmissionMaterialStates.has(candidate)) return;
        materialAllowed.set(
          candidate,
          (materialAllowed.get(candidate) ?? false) || Boolean(packageId && transmissionPackages.has(packageId)),
        );
      });
    });
    this.transmissionMaterialStates.forEach((_state, material) => {
      if (!encounteredPhysicalMaterials.has(material)) this.transmissionMaterialStates.delete(material);
    });

    let activeTransmission = false;
    this.transmissionMaterialStates.forEach((state, material) => {
      const allowed = fullIsland && this.graphicsQuality === 'high' && materialAllowed.get(material) === true;
      if (!fullIsland || allowed) {
        this.restoreTransmissionMaterial(material, state);
        activeTransmission ||= state.transmission > 0;
        return;
      }
      material.transmission = 0;
      material.thickness = 0;
      material.transparent = false;
      material.depthWrite = true;
      material.alphaHash = state.opacity < 0.98;
      material.opacity = material.alphaHash
        ? THREE.MathUtils.clamp(Math.max(state.opacity, 0.68), 0.68, 0.92)
        : 1;
      material.roughness = Math.max(
        state.roughness,
        this.fullIslandAdaptiveStage >= 1 ? 0.28 : 0.17,
      );
      material.needsUpdate = true;
    });
    this.renderer.transmissionResolutionScale = fullIsland && this.graphicsQuality === 'high' ? 0.35 : 1;
    this.fullIslandTransmissionPassActive = activeTransmission;
  }

  setGraphicsQuality(quality: GraphicsQuality) {
    this.graphicsQuality = quality;
    if (quality === 'medium') {
      this.mediumPixelRatioTarget = 1;
      this.adaptiveDetailPenalty = 0;
      this.fullIslandAdaptiveStage = 0;
      this.fullIslandSecondaryAnimationHz = 15;
    }
    const pixelRatio = quality === 'low' ? 1 : quality === 'medium' ? this.mediumPixelRatioTarget : 1.8;
    this.effectivePixelRatio = Math.min(window.devicePixelRatio, pixelRatio);
    this.renderer.setPixelRatio(this.effectivePixelRatio);
    this.worldStreaming.setAdaptiveDetailPenalty(quality === 'medium' ? this.adaptiveDetailPenalty : 0);
    // Post effects are softly blurred by design, so a sub-native target keeps
    // High quality usable even in this very large procedural scene.
    this.composer.setPixelRatio(quality === 'high' ? Math.min(window.devicePixelRatio, 0.75) : 0.5);
    this.renderer.shadowMap.enabled = quality !== 'low';
    this.sun.castShadow = quality === 'high';
    this.precipitation.configure(this.environment.precipitation, this.environment.precipitationAmount, quality);
    this.saoPass.enabled = quality === 'high';
    this.saoPass.params.saoIntensity = 0.095;
    this.saoPass.params.saoKernelRadius = 14;
    this.bloomPass.enabled = quality === 'high';
    this.bloomPass.strength = 0.075;
    this.bloomPass.radius = 0.24;
    this.bloomPass.threshold = 1.02;
    const academic = this.objectGroups.get('academic-libraries-theoretical-labs');
    if (academic) {
      configureAcademicTreeQuality(academic, quality);
      const fountain = academic.getObjectByName(ACADEMIC_FOUNTAIN_ROOT_NAME);
      if (fountain) configureAcademicFountainQuality(fountain, quality);
      const library = academic.getObjectByName(CEREBRUM_LIBRARY_ROOT_NAME);
      if (library) configureCerebrumLibraryQuality(library, quality);
    }
    this.worldStreaming.refreshPackageEstimates();
    this.applyFullIslandMaterialPolicy();
    this.resize();
  }

  getGraphicsQuality() {
    return this.graphicsQuality;
  }

  setFullIslandDetail(enabled: boolean) {
    const active = this.worldStreaming.setFullIslandDetail(enabled);
    this.fullIslandReadyAt = 0;
    this.fullIslandSlowWindowCount = 0;
    this.fullIslandHealthyWindowCount = 0;
    this.fullIslandAdaptiveStage = 0;
    this.fullIslandSecondaryAnimationHz = 15;
    this.fullIslandPerformanceWarning = null;
    if (this.graphicsQuality === 'medium') {
      this.mediumPixelRatioTarget = 1;
      this.applyEffectivePixelRatio(1);
    }
    this.applyFullIslandMaterialPolicy();
    this.updateWorldStreaming(false, true);
    if (this.walkController) this.walkController.refreshNavigation();
    return active;
  }

  isFullIslandDetail() {
    return this.worldStreaming.isFullIslandDetail();
  }

  retryFullIslandDetail() {
    const retried = this.worldStreaming.retryFullIslandDetail();
    if (retried) this.updateWorldStreaming(false, true);
    return retried;
  }

  retryPackage(id: string) {
    const packageId = this.worldStreaming.findPackageId(this.objectGroups.get(id)) ?? id;
    const retried = this.worldStreaming.retryPackage(packageId);
    if (retried) this.updateWorldStreaming(false, true);
    return retried;
  }

  prioritizeFullIslandPackage(id: string) {
    const packageId = this.worldStreaming.findPackageId(this.objectGroups.get(id)) ?? id;
    const prioritized = this.worldStreaming.prioritizeFullIslandPackage(packageId);
    if (prioritized) this.updateWorldStreaming(false, true);
    return prioritized;
  }

  getGpuDetailCapabilities() {
    return {
      renderer: this.rendererName,
      multiDrawSupported: this.multiDrawSupported,
      batchingBackend: this.worldStreaming.getSnapshot().gpuBatching.backend,
      gpuTimerSupported: Boolean(this.gpuTimerExtension),
      reverseDepthBuffer: this.renderer.capabilities.reverseDepthBuffer,
      transmissionPassActive: this.fullIslandTransmissionPassActive,
      mediumFullMaterialTier: {
        active: this.mediumFullMaterialTierActive,
        runtimeMeshCount: this.mediumFullMaterialAssignments.size,
        canonicalMaterialCount: this.mediumFullCanonicalMaterials.size,
        skippedCustomPhysicalMaterials: this.mediumFullMaterialTierSkippedCustom,
      },
      recoveryPhase: this.webglRecoveryPhase,
      vramDetection: 'unavailable-in-browser' as const,
      performanceWarning: this.fullIslandPerformanceWarning,
    };
  }

  getStreamingSnapshot() {
    const snapshot = this.worldStreaming.getSnapshot();
    const globalStats = this.globalEnvironmentBatching?.stats;
    const globalSourceCount = globalStats?.sourceCount ?? 0;
    const globalBatchCount = globalStats?.batchCount ?? 0;
    const batchCapacity = snapshot.batchOccupancy.capacity + globalSourceCount;
    const batchActive = snapshot.batchOccupancy.active + globalSourceCount;
    return {
      ...snapshot,
      strategy: `${snapshot.strategy}; detached global environment authority with texture-free merged submission`,
      liveRenderObjectCount: snapshot.liveRenderObjectCount + globalBatchCount,
      detachedAuthoringSourceCount: snapshot.detachedAuthoringSourceCount + globalSourceCount,
      batchOccupancy: {
        capacity: batchCapacity,
        active: batchActive,
        ratio: batchCapacity > 0 ? batchActive / batchCapacity : 1,
      },
      gpuBatching: {
        ...snapshot.gpuBatching,
        batchCount: snapshot.gpuBatching.batchCount + globalBatchCount,
        batchedSourceCount: snapshot.gpuBatching.batchedSourceCount + globalSourceCount,
        retainedSourceCount: snapshot.gpuBatching.retainedSourceCount + globalSourceCount,
        estimatedGeometryBytes: snapshot.gpuBatching.estimatedGeometryBytes
          + (globalStats?.estimatedGeometryBytes ?? 0),
        mergedBatchCount: snapshot.gpuBatching.mergedBatchCount + globalBatchCount,
        largestBatchInstances: Math.max(
          snapshot.gpuBatching.largestBatchInstances,
          globalBatchCount > 0 ? Math.ceil(globalSourceCount / globalBatchCount) : 0,
        ),
      },
      cerebrumExternum: {
        available: false as const,
        phase: 'removed' as const,
        mounted: false as const,
        scheduled: false as const,
        renderPolicy: 'removed',
        distanceMetres: -1,
        preloadDistanceMetres: 0,
        unloadDistanceMetres: 0,
        retentionSeconds: 0,
        stateCached: false,
      },
    };
  }

  /**
   * One-way bootstrap contract for the staged Unreal migration. This is not a
   * production publish path: Unreal Editor becomes authoritative after import,
   * and browser sandbox edits are never merged back into that world.
   */
  createUnrealBootstrapManifest(): UnrealWorldManifest {
    if (!this.projectReady) throw new Error('Await island.ready before exporting the complete world manifest.');
    this.modelRoot.updateWorldMatrix(true, true);
    const packages = this.worldStreaming.getSnapshot().packages.map((pkg) => ({
      id: pkg.id,
      kind: pkg.kind,
      exteriorHighLayer: 'ExteriorHigh' as const,
      exteriorHlodLayer: 'ExteriorHLOD' as const,
    }));
    const entities = Array.from(this.definitions.values())
      .filter((definition) => definition.category !== 'editor' && definition.category !== 'imported')
      .flatMap((definition) => {
        const group = this.objectGroups.get(definition.id);
        if (!group) return [];
        group.updateWorldMatrix(true, true);
        const bounds = this.getSelectableBounds(definition.id, true)?.clone() ?? new THREE.Box3();
        if (bounds.isEmpty()) bounds.setFromCenterAndSize(group.getWorldPosition(new THREE.Vector3()), new THREE.Vector3());
        const packageId = this.worldStreaming.findPackageId(group);
        const cerebrum = definition.category === 'academic-building'
          && definition.academicRecordId === 'ashcroft-grand-library';
        const dataLayers: UnrealDataLayerName[] = cerebrum
          ? [...UNREAL_DATA_LAYERS]
          : ['ExteriorHigh', 'ExteriorHLOD'];
        const interactionArchetypes = cerebrum
          ? ['door', 'drawer', 'lamp', 'book', 'catalogue', 'rolling-ladder', 'editable-inscription']
          : 'interactions' in definition
            ? [...(definition.interactions ?? [])]
            : [];
        return [{
          id: definition.id,
          name: definition.name,
          label: sceneLabel(definition),
          description: definition.description,
          ...('inscription' in definition && typeof definition.inscription === 'string'
            ? { inscription: definition.inscription }
            : {}),
          entityType: definition.category,
          parentPackageId: packageId,
          source: {
            authority: 'web-sandbox' as const,
            disposition: 'bootstrap-placeholder-only' as const,
          },
          transform: {
            webMatrixColumnMajor: group.matrixWorld.elements.map((value) => Number(value.toFixed(6))),
            unrealMatrixRowMajorCentimetres: webMatrixToUnrealRowMajor(group.matrixWorld),
          },
          bounds: {
            webMin: bounds.min.toArray() as [number, number, number],
            webMax: bounds.max.toArray() as [number, number, number],
            unrealMinCentimetres: webPointToUnrealCentimetres(bounds.min),
            unrealMaxCentimetres: webPointToUnrealCentimetres(bounds.max),
          },
          asset: {
            placeholderGlb: `Assets/Placeholders/${definition.id}.glb`,
            stableActorName: stableUnrealName(definition.id),
          },
          streaming: {
            dataLayers,
            ...(cerebrum ? {
              levelInstance: 'LI_CerebrumExternum',
              preloadDistanceMetres: 60,
              unloadDistanceMetres: 90,
              retentionSeconds: 15,
            } : {}),
          },
          interactionArchetypes,
          persistentStateKey: `entity:${definition.id}`,
        }];
      });
    return {
      schema: UNREAL_WORLD_MANIFEST_SCHEMA,
      generatedAt: new Date().toISOString(),
      productionAuthority: 'unreal-editor',
      sourceAuthority: 'web-sandbox',
      importPolicy: 'bootstrap-only-no-roundtrip',
      coordinateSystem: {
        web: '+X east, +Y up, +Z south; 1 unit = 10 metres',
        unreal: '+X east, +Y south, +Z up; centimetres',
        mapping: 'Unreal X = Web X * 1000; Unreal Y = Web Z * 1000; Unreal Z = Web Y * 1000',
      },
      dataLayers: UNREAL_DATA_LAYERS,
      packages,
      entities,
    };
  }

  downloadUnrealBootstrapManifest(filename = 'world.manifest.json') {
    if (!this.projectReady) { void this.ready.then(() => this.downloadUnrealBootstrapManifest(filename)).catch(() => undefined); return; }
    const manifest = this.createUnrealBootstrapManifest();
    downloadBlob(
      new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' }),
      filename,
    );
  }

  async createUnrealPlaceholderGlb(entityId: string) {
    await this.ready;
    if (entityId === academicBuildingSelectableId('ashcroft-grand-library')) {
      this.ensureCerebrumLibraryMounted('editing');
    }
    const source = this.objectGroups.get(entityId);
    if (!source) throw new Error(`Cannot export unknown bootstrap entity: ${entityId}`);
    const packageId = this.worldStreaming.findPackageId(source);
    const restoreAuthority = packageId ? this.worldStreaming.mountPackageAuthoritySources(packageId) : null;
    let clone: THREE.Object3D;
    try {
      source.updateWorldMatrix(true, true);
      clone = source.clone(true);
    } finally {
      restoreAuthority?.();
    }
    clone.name = stableUnrealName(entityId);
    // Geometry stays entity-local; the manifest owns authoritative world
    // placement so Unreal never applies the source transform twice.
    clone.position.set(0, 0, 0);
    clone.quaternion.identity();
    clone.scale.set(1, 1, 1);
    clone.updateMatrixWorld(true);
    clone.userData.stableEntityId = entityId;
    clone.userData.sourceAuthority = 'web-sandbox';
    clone.userData.sourceDisposition = 'bootstrap-placeholder-only';
    clone.traverse((object) => {
      if (object.userData.gpuBatchSource === true) object.visible = true;
      if (object.userData.gpuRuntimeBatch === true) object.visible = false;
      if (object.userData.exportAlways || object.userData.exportFallback) object.visible = true;
      if (object.userData.editorCutawayCeiling) object.visible = true;
      if (object.userData.academicTreeLodLevel) {
        object.visible = object.userData.academicTreeLodLevel === 'near';
      }
      if (object.userData.streamingProxy) object.visible = false;
    });
    const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
    const exporter = new GLTFExporter();
    const result = await exporter.parseAsync(clone, {
      binary: true,
      onlyVisible: true,
      trs: true,
      maxTextureSize: 2048,
      includeCustomExtensions: true,
    });
    if (!(result instanceof ArrayBuffer)) throw new Error('Bootstrap GLB exporter returned text instead of binary data.');
    return result;
  }

  async downloadUnrealPlaceholderGlb(entityId: string) {
    const result = await this.createUnrealPlaceholderGlb(entityId);
    downloadBlob(
      new Blob([result], { type: 'model/gltf-binary' }),
      `${entityId}.glb`,
    );
  }

  getSceneStatistics() {
    const geometries = new Set<string>();
    let visibleMeshes = 0;
    let triangles = 0;
    (this.syntheticShore?.scene ?? this.scene).traverseVisible((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      visibleMeshes += 1;
      geometries.add(object.geometry.uuid);
      const position = object.geometry.getAttribute('position');
      const instanceMultiplier = object instanceof THREE.InstancedMesh ? object.count : 1;
      triangles += Number(object.userData.batchedTriangleCount ?? (
        (object.geometry.index ? object.geometry.index.count / 3 : (position?.count ?? 0) / 3)
        * instanceMultiplier
      ));
    });
    const streaming = this.getStreamingSnapshot();
    const collisionSpatialIndex = this.walkController.getNavigationSpatialIndexSnapshot();
    const targetFps = this.worldStreaming.isFullIslandDetail() && this.graphicsQuality === 'medium' ? 60 : 30;
    return {
      loading: this.getLoadingSnapshot(),
      visibleMeshes,
      geometries: geometries.size,
      rendererGeometries: this.renderer.info.memory.geometries,
      triangles: Math.round(triangles),
      drawCalls: this.renderer.info.render.calls,
      textureCount: this.renderer.info.memory.textures,
      quality: this.graphicsQuality,
      effectivePixelRatio: Number(this.effectivePixelRatio.toFixed(2)),
      frameTimeMs: {
        p50: Number(this.frameTimeP50.toFixed(2)),
        p95: Number(this.frameTimeP95.toFixed(2)),
        above33Percent: Number(this.framesAbove33Percent.toFixed(2)),
        above50Percent: Number(this.framesAbove50Percent.toFixed(2)),
      },
      frameTiming: {
        cpuP50Ms: Number((this.cpuUpdateP50 + this.cpuRenderP50).toFixed(2)),
        cpuP95Ms: Number((this.cpuUpdateP95 + this.cpuRenderP95).toFixed(2)),
        cpuUpdateP50Ms: Number(this.cpuUpdateP50.toFixed(2)),
        cpuUpdateP95Ms: Number(this.cpuUpdateP95.toFixed(2)),
        cpuRenderP50Ms: Number(this.cpuRenderP50.toFixed(2)),
        cpuRenderP95Ms: Number(this.cpuRenderP95.toFixed(2)),
        gpuP50Ms: Number(this.gpuFrameP50.toFixed(2)),
        gpuP95Ms: Number(this.gpuFrameP95.toFixed(2)),
        hoverPickP95Ms: Number(this.hoverPickP95.toFixed(2)),
        bottleneck: this.renderBottleneck,
        targetFps,
      },
      renderer: {
        name: this.rendererName,
        backend: this.renderer.capabilities.isWebGL2 ? 'WebGL 2' : 'WebGL 1',
        reverseDepthBuffer: this.renderer.capabilities.reverseDepthBuffer,
        transmissionPassActive: this.fullIslandTransmissionPassActive,
        mediumFullMaterialTier: {
          active: this.mediumFullMaterialTierActive,
          runtimeMeshCount: this.mediumFullMaterialAssignments.size,
          canonicalMaterialCount: this.mediumFullCanonicalMaterials.size,
          skippedCustomPhysicalMaterials: this.mediumFullMaterialTierSkippedCustom,
        },
        transmissionResolutionScale: this.renderer.transmissionResolutionScale,
        recoveryPhase: this.webglRecoveryPhase,
        shaderProgramCount: this.renderer.info.programs?.length ?? 0,
        gpuTimerSupported: Boolean(this.gpuTimerExtension),
      },
      activeAnimationNodes: this.activeAnimationCount,
      gpuDetail: {
        ...this.getGpuDetailCapabilities(),
        performanceWarning: this.fullIslandPerformanceWarning,
      },
      streaming: {
        ...streaming,
        collisionResidentCellCount: collisionSpatialIndex.occupiedCellCount,
        collisionQueriedCellCount: collisionSpatialIndex.residentCellCount,
      },
      migration: {
        manifestSchema: UNREAL_WORLD_MANIFEST_SCHEMA,
        productionAuthority: 'unreal-editor',
        browserEdits: 'sandbox-only; no production roundtrip',
        coordinateMapping: 'UE X=Web X*1000, UE Y=Web Z*1000, UE Z=Web Y*1000',
      },
    };
  }

  private rebuildDebugVisualization() {
    this.debugRoot.traverse((object) => {
      if (object === this.debugRoot) return;
      const geometry = (object as THREE.Mesh).geometry;
      if (geometry) geometry.dispose();
      const rawMaterial = (object as THREE.Mesh).material;
      const materials = Array.isArray(rawMaterial) ? rawMaterial : rawMaterial ? [rawMaterial] : [];
      materials.forEach((material) => material.dispose());
    });
    this.debugRoot.clear();
    const academic = this.objectGroups.get('academic-libraries-theoretical-labs');
    if (!academic) return;
    academic.updateMatrixWorld(true);
    let boxCount = 0;
    academic.traverse((object) => {
      if (!(object instanceof THREE.Mesh) || object.userData.navObstacle !== true || boxCount >= 160) return;
      const bounds = new THREE.Box3().setFromObject(object, true);
      if (bounds.isEmpty()) return;
      const helper = new THREE.Box3Helper(bounds, '#76ff7a');
      helper.name = 'DEBUG__COLLISION_BOUNDARY';
      helper.userData.debugHelper = true;
      this.debugRoot.add(helper);
      boxCount += 1;
    });
    this.scene.traverse((object) => {
      if (!(object instanceof THREE.Light) || object === this.hemisphere) return;
      const position = object.getWorldPosition(new THREE.Vector3());
      const marker = new THREE.Mesh(
        new THREE.SphereGeometry(0.34, 8, 6),
        new THREE.MeshBasicMaterial({ color: '#60e8ff', wireframe: true, depthTest: false }),
      );
      marker.name = 'DEBUG__LIGHT_POSITION';
      marker.position.copy(position);
      marker.renderOrder = 999;
      this.debugRoot.add(marker);
    });
  }

  setDebugMode(enabled: boolean) {
    this.debugMode = enabled;
    if (enabled) this.rebuildDebugVisualization();
    this.debugRoot.visible = enabled;
    return this.debugMode;
  }

  isDebugMode() {
    return this.debugMode;
  }

  setSeason(season: IslandSeason) {
    if (!ISLAND_SEASONS.includes(season)) return;
    this.activeSeason = season;
    this.syncEnvironment();
    this.applySeasonColors(season);
    this.scheduleAutosave();
  }

  getSeason() {
    return this.activeSeason;
  }

  applySeasonColors(season: IslandSeason) {
    const isFoliage = (material: any, name: string) => {
      if (material?.userData?.excludeSeasonFoliage === true) return false;
      const n = name.toUpperCase();
      if (n.includes('FOLIAGE') || n.includes('LEAF_LITTER') || n.includes('FALLEN_LEAF') || n.includes('VEGETATION') || n.includes('PLANT') || n.includes('TREE')) return true;
      if (material && material.name && material.name.toUpperCase().includes('FOLIAGE')) return true;
      if (material && material.color) {
        // Classify against the authored color, not last season's pink/snow.
        const c = material.userData.originalColor ?? material.color;
        if (c.g > c.r * 1.08 && c.g > c.b * 1.08 && c.r < 0.6) return true;
      }
      return false;
    };

    const isLandscape = (node: THREE.Object3D) => {
      let p: THREE.Object3D | null = node;
      while (p) {
        if (p === this.landscapeRoot) return true;
        p = p.parent;
      }
      return false;
    };

    const stableSeasonVariant = (node: THREE.Object3D, material: THREE.Material) => {
      if (Number.isInteger(material.userData.seasonVariant)) return Number(material.userData.seasonVariant);
      const path: string[] = [];
      let current: THREE.Object3D | null = node;
      while (current) {
        const parent: THREE.Object3D | null = current.parent;
        if (parent === this.architectureRoot || parent === this.landscapeRoot || parent === this.transitRoot || parent === this.cityRoot) {
          path.push(current.name);
          break;
        }
        path.push(`${current.name}:${parent?.children.indexOf(current) ?? 0}`);
        current = parent;
      }
      const key = `${material.name}|${path.reverse().join('/')}`;
      let hash = 2166136261;
      for (let index = 0; index < key.length; index += 1) {
        hash ^= key.charCodeAt(index);
        hash = Math.imul(hash, 16777619);
      }
      const variant = (hash >>> 0) % 3;
      material.userData.seasonVariant = variant;
      return variant;
    };

    const recoloredFoliage = new Set<THREE.Material>();
    const recoloredLandscape = new Set<THREE.Material>();
    const restorePackages = this.worldStreaming.mountAllAuthoritySources();
    const restoreGlobal = this.globalEnvironmentBatching?.mountSources();
    try {
    this.scene.traverse((child) => {
      if (child instanceof THREE.Mesh && child.userData.gpuRuntimeBatch !== true) {
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        materials.forEach((mat) => {
          if (mat instanceof THREE.MeshStandardMaterial) {
            if (mat.userData.originalColor === undefined) {
              mat.userData.originalColor = mat.color.clone();
            }

            if (!recoloredFoliage.has(mat) && isFoliage(mat, child.name)) {
              recoloredFoliage.add(mat);
              if (season === 'spring') {
                const idx = stableSeasonVariant(child, mat);
                if (idx === 0) mat.color.set('#ffb7c5');
                else if (idx === 1) mat.color.set('#78e08f');
                else mat.color.set('#b8e994');
              } else if (season === 'summer') {
                mat.color.copy(mat.userData.originalColor);
              } else if (season === 'autumn') {
                const idx = stableSeasonVariant(child, mat);
                if (idx === 0) mat.color.set('#7b3f2c');
                else if (idx === 1) mat.color.set('#9a662b');
                else mat.color.set('#642b2c');
              } else if (season === 'winter') {
                mat.color.set('#f1f2f6');
              }
            }

            if (recoloredLandscape.has(mat)) return;
            if (season === 'winter') {
              if (isLandscape(child) && (child.name.includes('basalt') || child.name.includes('shelf') || child.name.includes('surface') || child.name.includes('plateau') || child.name.includes('rock') || child.name.includes('foundation') || child.name.includes('SHELL'))) {
                recoloredLandscape.add(mat);
                mat.color.set('#f5f6fa');
              }
            } else {
              if (isLandscape(child) && (child.name.includes('basalt') || child.name.includes('shelf') || child.name.includes('surface') || child.name.includes('plateau') || child.name.includes('rock') || child.name.includes('foundation') || child.name.includes('SHELL'))) {
                recoloredLandscape.add(mat);
                if (mat.userData.originalColor) mat.color.copy(mat.userData.originalColor);
              }
            }
          }
        });
      }
    });
    applyAcademicTreeSeason(this.scene, season);
    } finally {
      restoreGlobal?.();
      restorePackages();
    }
    const recolored = new Set([...recoloredFoliage, ...recoloredLandscape]);
    this.globalEnvironmentBatching?.refreshColors(recolored);
    this.worldStreaming.refreshSeasonalColors(recolored);
  }

  getDefinition(id: string) {
    return this.definitions.get(id) ?? null;
  }

  getDefinitions() {
    return Array.from(this.definitions.values());
  }

  getSelectedDefinition() {
    return this.selectedId ? this.definitions.get(this.selectedId) ?? null : null;
  }

  setObjectMetadata(id: string, metadata: ObjectMetadata) {
    const definition = this.definitions.get(id);
    const group = this.objectGroups.get(id);
    if (!definition || !group) return null;

    const name = metadata.name.trim().slice(0, 120);
    const labelText = metadata.label.trim().slice(0, 120);
    const description = metadata.description.trim().slice(0, 800);
    const inscription = definition.category === 'academic-building' && typeof definition.inscription === 'string'
      ? (metadata.inscription ?? definition.inscription).trim().slice(0, 96)
      : undefined;
    if (!name || !labelText) return null;

    const replacement = {
      ...definition,
      name,
      label: labelText,
      description,
      ...(inscription !== undefined ? { inscription } : {}),
    } as SceneDefinition;
    this.definitions.set(id, replacement);

    // Preserve the stable technical name and selectable ID while making the
    // edited display metadata available to JSON and GLB exports.
    group.userData.displayName = name;
    group.userData.displayLabel = labelText;
    group.userData.description = description;
    if (inscription !== undefined) updateAcademicBuildingInscription(group, inscription);

    const label = this.labels.get(id);
    if (label) {
      label.definition = replacement;
      label.anchor.element.textContent = labelText;
    }
    this.callbacks.onMetadataChange?.(replacement);
    this.scheduleAutosave();
    return replacement;
  }

  getObjectState(id: string): ObjectState | null {
    const group = this.objectGroups.get(id);
    const definition = this.definitions.get(id);
    if (!group || !definition) return null;
    const styleCustomized = definition.category === 'editor'
      || definition.category === 'imported'
      || group.userData.styleCustomized === true;
    const baseScale = group.userData.editorBaseScale as readonly [number, number, number] | undefined;
    const relativeScale = baseScale ? {
      x: group.scale.x / Math.max(0.001, baseScale[0]),
      y: group.scale.y / Math.max(0.001, baseScale[1]),
      z: group.scale.z / Math.max(0.001, baseScale[2]),
    } : null;
    const visibilityIntent = this.objectVisibilityIntent.get(id) ?? 'visible';
    return {
      position: { x: group.position.x, y: group.position.y, z: group.position.z },
      rotationY: THREE.MathUtils.radToDeg(group.rotation.y),
      scale: relativeScale
        ? (relativeScale.x + relativeScale.y + relativeScale.z) / 3
        : (group.scale.x + group.scale.y + group.scale.z) / 3,
      ...(relativeScale ? { scale3D: relativeScale } : {}),
      visible: visibilityIntent === 'visible',
      visibilityIntent,
      effectiveVisible: isEffectivelyVisible(group),
      accent: definition.accent,
      ...(styleCustomized ? {
        primaryColor: group.userData.primaryColor ?? (definition as any).primaryColor ?? '#ffffff',
        secondaryColor: group.userData.secondaryColor ?? (definition as any).secondaryColor ?? '#74858a',
        patternType: group.userData.patternType ?? (definition as any).patternType ?? 'solid',
        patternScale: group.userData.patternScale ?? (definition as any).patternScale ?? 1.0,
      } : {}),
      styleCustomized,
      collisionEnabled: group.userData.collisionEnabled !== false && (definition as any).collisionEnabled !== false,
      interactions: group.userData.interactions ?? (definition as any).interactions ?? [],
    };
  }

  setObjectPosition(id: string, axis: 'x' | 'y' | 'z', value: number) {
    const group = this.objectGroups.get(id);
    if (!group || !Number.isFinite(value)) return;
    group.position[axis] = value;
    this.walkController.refreshNavigation();
    this.notifyTransform(id);
  }

  setObjectRotationY(id: string, degrees: number) {
    const group = this.objectGroups.get(id);
    if (!group || !Number.isFinite(degrees)) return;
    group.rotation.y = THREE.MathUtils.degToRad(degrees);
    this.walkController.refreshNavigation();
    this.notifyTransform(id);
  }

  setObjectScale(id: string, scale: number) {
    const group = this.objectGroups.get(id);
    if (!group || !Number.isFinite(scale)) return;
    const baseScale = group.userData.editorBaseScale as readonly [number, number, number] | undefined;
    if (baseScale) group.scale.set(baseScale[0] * scale, baseScale[1] * scale, baseScale[2] * scale);
    else group.scale.setScalar(scale);
    this.walkController.refreshNavigation();
    this.notifyTransform(id);
  }

  setObjectAxisScale(id: string, axis: 'x' | 'y' | 'z', scale: number) {
    const group = this.objectGroups.get(id);
    const baseScale = group?.userData.editorBaseScale as readonly [number, number, number] | undefined;
    if (!group || !baseScale || !Number.isFinite(scale)) return;
    const axisIndex = axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
    group.scale[axis] = baseScale[axisIndex] * THREE.MathUtils.clamp(scale, 0.25, 4);
    this.notifyTransform(id);
  }

  setObjectVisible(id: string, visible: boolean) {
    const group = this.objectGroups.get(id);
    if (!group) return;
    this.objectVisibilityIntent.set(id, visible ? 'visible' : 'hidden');
    group.visible = visible;
    const packageId = this.worldStreaming.findPackageId(group);
    if (packageId) this.worldStreaming.syncPackageRuntimeBatches(packageId);
    this.invalidateSelectableBounds(id);
    this.walkController.refreshNavigation();
    this.refreshSelectionBounds();
    this.updateLabels(true);
    this.scheduleAutosave();
  }

  private isolateAcademicAccentMaterials(definition: SceneDefinition, group: THREE.Group) {
    if (definition.category === 'academic-building' && group.userData.academicAccentMaterialsIsolated !== true) {
      const replacements = new Map<THREE.Material, THREE.Material>();
      group.traverse((child) => {
        if (!(child instanceof THREE.Mesh || child instanceof THREE.LineSegments)) return;
        const replace = (material: THREE.Material) => {
          if (!material.userData.isDistrictAccent) return material;
          let replacement = replacements.get(material);
          if (!replacement) {
            replacement = material.clone();
            replacements.set(material, replacement);
          }
          return replacement;
        };
        child.material = Array.isArray(child.material)
          ? child.material.map(replace)
          : replace(child.material);
      });
      group.userData.academicAccentMaterialsIsolated = true;
    }
  }

  private isolateAuthoredInteriorMaterials(definition: SceneDefinition, group: THREE.Group) {
    if (definition.category !== 'authored-interior' || group.userData.authoredMaterialsIsolated === true) return;
    const replacements = new Map<THREE.Material, THREE.Material>();
    group.traverse((child) => {
      if (!(child instanceof THREE.Mesh || child instanceof THREE.LineSegments)) return;
      const replace = (material: THREE.Material) => {
        let replacement = replacements.get(material);
        if (!replacement) {
          replacement = material.clone();
          replacements.set(material, replacement);
        }
        return replacement;
      };
      child.material = Array.isArray(child.material)
        ? child.material.map(replace)
        : replace(child.material);
    });
    group.userData.authoredMaterialsIsolated = true;
  }

  private mutatePackageAuthority(id: string, mutation: () => void, rebuildVisuals: boolean) {
    const group = this.objectGroups.get(id);
    const packageId = this.worldStreaming.findPackageId(group);
    const restoreAuthority = packageId
      ? this.worldStreaming.mountPackageAuthoritySources(packageId)
      : null;
    try {
      mutation();
    } finally {
      restoreAuthority?.();
    }
    if (packageId && rebuildVisuals) {
      this.worldStreaming.rebuildPackageRuntimeBatches(packageId);
      this.configureRuntimePickingLayers(this.objectGroups.get(packageId) ?? group!);
      this.applyFullIslandMaterialPolicy();
      this.refreshAnimatedObjects();
      this.invalidateSelectableBounds(id);
    }
  }

  setObjectAccent(id: string, color: string) {
    const group = this.objectGroups.get(id);
    const definition = this.definitions.get(id);
    if (!group || !definition) return;
    this.mutatePackageAuthority(id, () => {
      this.isolateAcademicAccentMaterials(definition, group);
      this.isolateAuthoredInteriorMaterials(definition, group);
      setModelAccent(group, color);
      if (group.userData.styleCustomized === true || definition.category === 'editor' || definition.category === 'imported') {
        const primary = group.userData.primaryColor ?? '#ffffff';
        const secondary = group.userData.secondaryColor ?? '#74858a';
        applyCustomStyles(group, primary, secondary, color, group.userData.patternType, group.userData.patternScale);
      }
    }, true);
    const replacement = { ...definition, accent: color } as SceneDefinition;
    this.definitions.set(id, replacement);
    const label = this.labels.get(id);
    label?.anchor.element.style.setProperty('--label-accent', color);
    if (label) label.definition = replacement;
    this.callbacks.onTransform?.(replacement, this.getObjectState(id)!);
    this.walkController.refreshNavigation();
    this.scheduleAutosave();
  }

  setObjectColors(id: string, primary: string, secondary: string, accent: string) {
    const group = this.objectGroups.get(id);
    const definition = this.definitions.get(id);
    if (!group || !definition) return;

    this.mutatePackageAuthority(id, () => {
      this.isolateAuthoredInteriorMaterials(definition, group);
      group.userData.primaryColor = primary;
      group.userData.secondaryColor = secondary;
      group.userData.accent = accent;
      group.userData.styleCustomized = true;
      applyCustomStyles(group, primary, secondary, accent, group.userData.patternType, group.userData.patternScale);
    }, true);

    const replacement = {
      ...definition,
      accent,
      primaryColor: primary,
      secondaryColor: secondary,
    } as SceneDefinition;
    this.definitions.set(id, replacement);

    const label = this.labels.get(id);
    label?.anchor.element.style.setProperty('--label-accent', accent);
    if (label) label.definition = replacement;

    this.callbacks.onTransform?.(replacement, this.getObjectState(id)!);
    this.scheduleAutosave();
  }

  setObjectPattern(id: string, pattern: string, scale: number) {
    const group = this.objectGroups.get(id);
    const definition = this.definitions.get(id);
    if (!group || !definition) return;

    this.mutatePackageAuthority(id, () => {
      this.isolateAuthoredInteriorMaterials(definition, group);
      group.userData.patternType = pattern;
      group.userData.patternScale = scale;
      group.userData.styleCustomized = true;
      applyCustomStyles(group, group.userData.primaryColor ?? '#ffffff', group.userData.secondaryColor ?? '#74858a', definition.accent, pattern, scale);
    }, true);

    const replacement = {
      ...definition,
      patternType: pattern,
      patternScale: scale,
    } as SceneDefinition;
    this.definitions.set(id, replacement);

    this.callbacks.onTransform?.(replacement, this.getObjectState(id)!);
    this.scheduleAutosave();
  }

  setObjectCollision(id: string, enabled: boolean) {
    const group = this.objectGroups.get(id);
    const definition = this.definitions.get(id);
    if (!group || !definition) return;

    group.userData.collisionEnabled = enabled;

    this.mutatePackageAuthority(id, () => {
      group.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          if (child.userData.originalNavObstacle === undefined) {
            child.userData.originalNavObstacle = child.userData.navObstacle || false;
          }
          child.userData.navObstacle = enabled ? child.userData.originalNavObstacle : false;
        }
      });
    }, false);
    if (id === 'academic-libraries-theoretical-labs') {
      this.applyAcademicGateOpen(group.userData.academicGateOpen === true, false);
    }

    const replacement = {
      ...definition,
      collisionEnabled: enabled,
    } as SceneDefinition;
    this.definitions.set(id, replacement);

    this.walkController.refreshNavigation();
    this.callbacks.onTransform?.(replacement, this.getObjectState(id)!);
    this.scheduleAutosave();
  }

  setObjectInteractions(id: string, list: string[]) {
    const group = this.objectGroups.get(id);
    const definition = this.definitions.get(id);
    if (!group || !definition) return;

    group.userData.interactions = list;

    const replacement = {
      ...definition,
      interactions: list,
    } as SceneDefinition;
    this.definitions.set(id, replacement);

    this.callbacks.onTransform?.(replacement, this.getObjectState(id)!);
    this.scheduleAutosave();
  }

  private persistedObjectState(id: string) {
    const state = this.getObjectState(id);
    if (!state) return null;
    const { visible: _visible, effectiveVisible: _effectiveVisible, ...persisted } = state;
    return persisted;
  }

  private buildProjectPayload() {
    const objects = Array.from(this.definitions.values()).map((definition) => ({
      ...definition,
      state: this.persistedObjectState(definition.id),
    }));
    const assets = new Map<string, PersistedAssetReference>();
    this.importedAssetReferences.forEach((references) => {
      references.forEach((reference) => assets.set(reference.assetId, reference));
    });
    return {
      schema: PROJECT_SCHEMA_V2,
      masterplan: {
        worldExpansion: WORLD_EXPANSION,
        entryLogisticsLayoutRevision: ENTRY_LOGISTICS_LAYOUT_REVISION,
        specializedDistrictLayoutRevision: SPECIALIZED_DISTRICT_LAYOUT_REVISION,
        canonicalEntryBuildingIds: ENTRY_LOGISTICS_BUILDING_PROGRAM
          .filter((record) => record.districtId === 'entry-commercial')
          .map((record) => entryLogisticsBuildingSelectableId(record.code)),
        canonicalLogisticsBuildingIds: ENTRY_LOGISTICS_BUILDING_PROGRAM
          .filter((record) => record.districtId === 'logistics')
          .map((record) => entryLogisticsBuildingSelectableId(record.code)),
        canonicalWelcomePoolId: WELCOME_POOL_SELECTABLE_ID,
      },
      exportedAt: new Date().toISOString(),
      units: '10 metres per world unit',
      coordinateSystem: { x: 'east', y: 'up', z: 'south' },
      objects,
      assets: Array.from(assets.values()),
      editor: {
        mode: this.mode,
        workspace: this.editWorkspace,
        deletedObjectIds: Array.from(this.deletedObjectIds),
        deletedAuthoredInteriorComponentIds: Array.from(this.deletedAuthoredInteriorComponentIds),
        missingLegacyImports: this.legacyMissingImports,
        daylight: this.isDaylight(),
        timeOfDay: this.activeTimeOfDay,
        weather: this.activeWeather,
        season: this.activeSeason,
        corporateCorePlazaLightStrength: this.corporateCorePlazaLightStrength,
        academicFountain: this.serializeAcademicFountainState(),
        camera: this.serializeCameraState(),
      },
    };
  }

  private scheduleAutosave() {
    if (this.persistenceHydrating || this.disposed) return;
    const wasPending = this.autosaveTimer !== null;
    if (this.autosaveTimer !== null) window.clearTimeout(this.autosaveTimer);
    this.autosaveTimer = window.setTimeout(() => {
      this.autosaveTimer = null;
      void this.saveProjectToLocalStorage(false).catch((error) => {
        const reason = error instanceof Error ? error.message : String(error);
        this.callbacks.onError?.(`Autosave failed: ${reason} Earlier saved revisions have not been replaced.`, error);
      });
    }, 750);
    if (!wasPending) this.notifyPersistenceChange();
  }

  private notifyPersistenceChange() {
    this.callbacks.onPersistenceChange?.(this.getPersistenceSnapshot());
  }

  async saveProjectToLocalStorage(manual = false) {
    await this.ready;
    return this.commitProjectToLocalStorage(manual);
  }

  /** Startup migrations commit only after the complete authored graph and assets hydrate. */
  private async commitProjectToLocalStorage(manual = false) {
    if (this.disposed) throw new DOMException('Island disposed', 'AbortError');
    if (this.autosaveTimer !== null) {
      window.clearTimeout(this.autosaveTimer);
      this.autosaveTimer = null;
    }
    this.activeProjectSaves++;
    this.notifyPersistenceChange();
    try {
      const payload = this.buildProjectPayload();
      // IndexedDB is the authoritative commit. Update the compatibility mirror
      // only after its document and all referenced assets validate successfully.
      await this.persistence.saveProject(payload, { manual });
      const mirrored = writeLocalStorage(PROJECT_STORAGE_KEY, JSON.stringify(payload));
      this.persistenceSnapshot = {
        ...await this.persistence.getSnapshot(),
        compatibilityWarning: mirrored ? null : 'Saved in project storage. The optional local-storage backup is unavailable.',
      };
      return this.persistenceSnapshot;
    } catch (error) {
      this.persistenceSnapshot.lastError = error instanceof Error ? error.message : String(error);
      throw error;
    } finally {
      this.activeProjectSaves--;
      this.notifyPersistenceChange();
    }
  }

  async restoreSavedCheckpoint() {
    await this.ready;
    // Never fall back to a newer autosave: this action explicitly means the
    // protected checkpoint. Validate it before changing the live scene.
    const checkpoint = await this.persistence.loadManualProject();
    if (!checkpoint) {
      const snapshot = await this.persistence.getSnapshot();
      throw new Error(snapshot.lastError ?? 'No checkpoint is available. Use Save checkpoint first.');
    }
    if (checkpoint.missingAssetIds.length) {
      throw new Error('The checkpoint has missing or damaged imported files. Relink them before restoring. Your current layout has not changed.');
    }
    if (this.autosaveTimer !== null) {
      window.clearTimeout(this.autosaveTimer);
      this.autosaveTimer = null;
    }
    this.persistenceHydrating = true;
    try {
      this.saveUndoState();
      if (!this.loadProject(checkpoint.payload)) throw new Error('The checkpoint could not be restored.');
      await this.restoreImportedAssets(checkpoint.payload);
      // Queue after any in-flight autosave, so a browser reload opens the
      // restored layout. The protected checkpoint itself remains unchanged.
      await this.saveProjectToLocalStorage(false);
      return this.getPersistenceSnapshot();
    } finally {
      this.persistenceHydrating = false;
    }
  }

  loadProjectFromLocalStorage(): boolean {
    const raw = readLocalStorage(PROJECT_STORAGE_KEY);
    if (!raw) return false;
    try {
      const payload = JSON.parse(raw);
      const loaded = this.loadProject(payload);
      if (loaded && payload.schema === PROJECT_SCHEMA_V2) {
        void this.restoreImportedAssets(payload);
      }
      return loaded;
    } catch (e) {
      console.error('Failed to parse saved project from LocalStorage', e);
      return false;
    }
  }

  async loadProjectFromPersistentStorage(includeManualFallback = false, reuseAuthoredDefaults = false) {
    this.persistenceHydrating = true;
    try {
      const stored = await this.persistence.loadProject();
      const manual = !stored && includeManualFallback
        ? await this.persistence.loadManualProject()
        : null;
      const localRaw = stored || manual ? null : readLocalStorage(PROJECT_STORAGE_KEY);
      let localPayload: any = null;
      try {
        localPayload = localRaw ? JSON.parse(localRaw) : null;
      } catch {
        localPayload = null;
      }
      // IndexedDB is authoritative. The LocalStorage copy is a compatibility
      // fallback only when no verified current/recovery document exists.
      const payload = stored?.payload ?? manual?.payload ?? localPayload;
      if (!payload) return false;
      const legacy = payload.schema === 'youtopy.lab-island/1.0';
      const migrateSpecializedDistricts = (
        Number(payload.masterplan?.specializedDistrictLayoutRevision) || 0
      ) < SPECIALIZED_DISTRICT_LAYOUT_REVISION;
      const migrateEntryLogistics = (
        Number(payload.masterplan?.entryLogisticsLayoutRevision) || 0
      ) < ENTRY_LOGISTICS_LAYOUT_REVISION;
      if (legacy) await this.persistence.backupLegacyPayload(payload);
      if (!this.loadProject(payload, reuseAuthoredDefaults)) return false;
      await this.restoreImportedAssets(payload);
      if (legacy || !stored || migrateSpecializedDistricts || migrateEntryLogistics) {
        await this.commitProjectToLocalStorage(false);
      }
      this.persistenceSnapshot = await this.persistence.getSnapshot();
      this.notifyPersistenceChange();
      return true;
    } finally {
      this.persistenceHydrating = false;
    }
  }

  private async initializePersistentProject() {
    try {
      await this.persistence.requestPersistentStorage();
      // The constructor just built the authored defaults. Hydrate that copy
      // instead of disposing and rebuilding every district before first use.
      await this.loadProjectFromPersistentStorage(false, true);
    } catch (error) {
      console.error('Error loading saved project on init', error);
      this.callbacks.onError?.('The saved project could not be loaded; authored defaults remain active.', error);
    } finally {
      if (this.disposed) return;
      this.persistenceHydrating = false;
      this.persistenceSnapshot = await this.persistence.getSnapshot();
      this.notifyPersistenceChange();
    }
  }

  rebuildStaticDistrictsAndBiomes() {
    const mountedLibrary = this.getCerebrumLibraryRoot();
    const mountedLibraryState = mountedLibrary ? getCerebrumLibraryState(mountedLibrary) : null;
    if (mountedLibraryState) this.cachedCerebrumLibraryState = this.cloneCerebrumState(mountedLibraryState);
    this.cancelScheduledCerebrumLoad?.();
    this.cancelScheduledCerebrumLoad = null;
    this.restoreAcademicExteriorAfterInterior();
    this.restoreExteriorHighDetailRoots();
    const toRemove = ACADEMIC_CAMPUS_BUILDINGS.map((record) => academicBuildingSelectableId(record.id));
    ENTRY_LOGISTICS_BUILDING_PROGRAM.forEach((record) => toRemove.push(entryLogisticsBuildingSelectableId(record.code)));
    toRemove.push(WELCOME_POOL_SELECTABLE_ID);
    this.definitions.forEach((definition) => {
      if (definition.category === 'authored-exterior-building') toRemove.push(definition.id);
    });
    districts.forEach((d) => toRemove.push(d.id));
    biomes.forEach((b) => toRemove.push(b.id));

    new Set(toRemove).forEach((id) => {
      // Static reconstruction replaces the same canonical 41 definitions.
      // Do not report them as user deletions or the Atlas will splice every
      // district/biome from its own definition list during Save/Refresh.
      // Package rendering is replaced atomically below, so synchronizing every
      // soon-to-be-discarded child anchor would only rebuild stale GPU batches.
      this.unregisterObject(id, false, false);
    });

    this.createDistrictsAndBiomes();
    this.refreshAuthoredRuntimeInteriors();
    this.cerebrumStreaming = {
      ...this.cerebrumStreaming,
      phase: 'unloaded',
      mounted: false,
      scheduled: false,
      mountedAt: null,
    };
    this.updateWorldStreaming(false, true);
    this.syncAcademicGateForTime(true);
    this.refreshAnimatedObjects();
    const academic = this.objectGroups.get('academic-libraries-theoretical-labs');
    if (academic) {
      configureAcademicTreeQuality(academic, this.graphicsQuality);
      const fountain = academic.getObjectByName(ACADEMIC_FOUNTAIN_ROOT_NAME);
      if (fountain) configureAcademicFountainQuality(fountain, this.graphicsQuality);
      const library = academic.getObjectByName(CEREBRUM_LIBRARY_ROOT_NAME);
      if (library) configureCerebrumLibraryQuality(library, this.graphicsQuality);
    }
  }

  loadProject(payload: any, reuseAuthoredDefaults = false): boolean {
    if (!this.projectReady && !reuseAuthoredDefaults) return false;
    const isLegacyV1 = payload?.schema === 'youtopy.lab-island/1.0';
    const isV2 = payload?.schema === PROJECT_SCHEMA_V2;
    if (!payload || (!isLegacyV1 && !isV2) || !Array.isArray(payload.objects)) return false;
    const previousHydrating = this.persistenceHydrating;
    this.persistenceHydrating = true;
    if (this.activeInteriorBuildingId) this.exitInterior(false);
    const savedWorldExpansion = Number(payload.masterplan?.worldExpansion) || 3;
    const savedLayoutScale = WORLD_EXPANSION / savedWorldExpansion;
    const savedEntryLogisticsLayoutRevision = Number(payload.masterplan?.entryLogisticsLayoutRevision) || 0;
    const savedSpecializedDistrictLayoutRevision = Number(
      payload.masterplan?.specializedDistrictLayoutRevision,
    ) || 0;

    this.objectVisibilityIntent.clear();
    this.deletedObjectIds.clear();
    this.deletedAuthoredInteriorComponentIds.clear();
    this.importedAssetReferences.clear();
    this.missingImportedAssetIds.clear();
    this.legacyMissingImports = Array.isArray(payload.editor?.missingLegacyImports)
      ? payload.editor.missingLegacyImports
      : [];
    if (isV2 && Array.isArray(payload.editor?.deletedObjectIds)) {
      payload.editor.deletedObjectIds.forEach((id: unknown) => {
        if (typeof id === 'string') this.deletedObjectIds.add(id);
      });
    }
    if (Array.isArray(payload.editor?.deletedAuthoredInteriorComponentIds)) {
      payload.editor.deletedAuthoredInteriorComponentIds.forEach((id: unknown) => {
        if (typeof id === 'string') this.deletedAuthoredInteriorComponentIds.add(id);
      });
    }
    if (!reuseAuthoredDefaults) this.rebuildStaticDistrictsAndBiomes();

    // Deletions are explicit tombstones in v2. Legacy saves never had a safe
    // way to distinguish an editor deletion from a temporary runtime hide.
    if (isV2) {
      this.deletedObjectIds.forEach((id) => this.unregisterObject(id, false));
    }

    // 1. Clear any editor/imported dynamic assets
    const dynamicIds = Array.from(this.definitions.keys()).filter((id) => id.startsWith('editor-') || id.startsWith('imported-'));
    dynamicIds.forEach((id) => this.unregisterObject(id));

    this.interiorGroups.forEach((group) => {
      group.removeFromParent();
    });
    this.interiorGroups.clear();
    this.interiorAssetIds.clear();

    const defaultInteractionsHelper = (lid: string) => {
      const list: string[] = [];
      if (lid.includes('chair') || lid.includes('bench') || lid.includes('sofa') || lid.includes('desk') || lid.includes('workstation')) {
        list.push('sit');
      }
      if (lid.includes('sofa') || lid.includes('chair') || lid.includes('pod')) {
        list.push('sleep');
      }
      if (lid.includes('microscope') || lid.includes('sequencer') || lid.includes('centrifuge') || lid.includes('dispenser') || lid.includes('bench') || lid.includes('lab') || lid.includes('tower')) {
        list.push('research');
        list.push('analyze');
      }
      if (lid.includes('lamp') || lid.includes('gate') || lid.includes('spire') || lid.includes('rack') || lid.includes('console') || lid.includes('sequencer') || lid.includes('dispenser') || lid.includes('canopy')) {
        list.push('power');
      }
      if (lid.includes('shower') || lid.includes('dome') || lid.includes('cabinet') || lid.includes('airlock')) {
        list.push('decontaminate');
      }
      return list.length ? list : ['research'];
    };

    // 2. Load objects. Static authored meshes normally live in detached
    // package authority roots; mount them synchronously while replaying saved
    // styles/collision flags, then rebuild only packages whose visual source
    // material actually changed.
    const restoreStaticAuthority = this.worldStreaming.mountAllAuthoritySources();
    const visuallyMutatedPackageIds = new Set<string>();
    try {
      payload.objects.forEach((obj: any) => {
      const id = obj.id;
      const state = obj.state;
      if (typeof id !== 'string' || this.deletedObjectIds.has(id)) return;

      if (id.startsWith('editor-')) {
        const catalogId = obj.catalogId;
        const item = EDITOR_ASSET_CATALOG.find((entry) => entry.id === catalogId);
        if (item) {
          const group = createEditorAsset(item, id);
          group.name = `${item.workspace === 'interior' ? 'INTERIOR_ASSET' : 'LANDSCAPE_ASSET'}__${slugify(item.name)}`;
          group.userData.editable = true;
          group.userData.catalogId = item.id;
          group.userData.workspace = item.workspace;
          group.userData.editorBaseScale = group.scale.toArray();
          group.userData.editorFloorLocked = item.workspace === 'interior';

          if (state) {
            const layoutScale = item.workspace === 'landscape' ? savedLayoutScale : 1;
            group.position.set(
              state.position.x * layoutScale,
              state.position.y,
              state.position.z * layoutScale,
            );
            group.rotation.y = THREE.MathUtils.degToRad(state.rotationY);
            const visibilityIntent = state.visibilityIntent
              ?? (state.visible === false ? 'hidden' : 'visible');
            this.objectVisibilityIntent.set(id, visibilityIntent);
            group.visible = visibilityIntent === 'visible';
          }

          const primaryColor = state?.primaryColor ?? obj.primaryColor ?? '#ffffff';
          const secondaryColor = state?.secondaryColor ?? obj.secondaryColor ?? '#74858a';
          const patternType = state?.patternType ?? obj.patternType ?? 'solid';
          const patternScale = state?.patternScale ?? obj.patternScale ?? 1.0;
          const collisionEnabled = state?.collisionEnabled !== false && obj.collisionEnabled !== false;
          const interactions = state?.interactions ?? obj.interactions ?? defaultInteractionsHelper(item.id);

          group.userData.primaryColor = primaryColor;
          group.userData.secondaryColor = secondaryColor;
          group.userData.patternType = patternType;
          group.userData.patternScale = patternScale;
          group.userData.collisionEnabled = collisionEnabled;
          group.userData.interactions = interactions;

          applyCustomStyles(group, primaryColor, secondaryColor, state?.accent ?? obj.accent, patternType, patternScale);

          group.traverse((child) => {
            if (child instanceof THREE.Mesh) {
              child.userData.originalNavObstacle = child.userData.navObstacle || false;
              child.userData.navObstacle = collisionEnabled ? child.userData.originalNavObstacle : false;
            }
          });

          let editorInterior: THREE.Group | null = null;
          if (item.workspace === 'interior') {
            const parentId = obj.parentBuildingId;
            if (parentId) {
              const interior = this.ensureInterior(parentId);
              if (interior) {
                editorInterior = interior;
                this.configureInteriorAssetBaseScale(group, interior);
                interior.add(group);
                const ids = this.interiorAssetIds.get(parentId) ?? new Set<string>();
                ids.add(id);
                this.interiorAssetIds.set(parentId, ids);
              }
            }
          } else {
            (item.kind === 'building' ? this.architectureRoot : this.landscapeRoot).add(group);
          }
          if (!editorInterior) group.userData.editorBaseScale = group.scale.toArray();
          if (state) {
            const editorBaseScale = group.userData.editorBaseScale as [number, number, number];
            if (state.scale3D) {
              group.scale.set(
                editorBaseScale[0] * Number(state.scale3D.x ?? 1),
                editorBaseScale[1] * Number(state.scale3D.y ?? 1),
                editorBaseScale[2] * Number(state.scale3D.z ?? 1),
              );
            } else {
              group.scale.set(
                editorBaseScale[0] * state.scale,
                editorBaseScale[1] * state.scale,
                editorBaseScale[2] * state.scale,
              );
            }
          }

          const definition: EditorAssetDefinition = {
            ...obj,
            primaryColor,
            secondaryColor,
            patternType,
            patternScale,
            collisionEnabled,
            interactions,
          };
          this.registerSelectable(definition, group, item.height + 0.8, false, item.workspace === 'landscape');
        }
      } else if (id.startsWith('imported-')) {
        const references = Array.isArray(obj.assetDependencies)
          ? obj.assetDependencies as PersistedAssetReference[]
          : [];
        if (obj.assetId && !references.some((reference) => reference.assetId === obj.assetId)) {
          references.unshift({
            assetId: obj.assetId,
            sha256: obj.assetSha256,
            filename: obj.assetFilename ?? obj.sourceLabel ?? obj.name,
            extension: obj.assetFormat
              ?? String(obj.assetFilename ?? obj.sourceLabel ?? '').split('.').pop()?.toLowerCase()
              ?? 'bin',
            mimeType: 'application/octet-stream',
            byteLength: 0,
          });
        }
        if (references.length) {
          this.importedAssetReferences.set(id, references);
        } else {
          this.legacyMissingImports.push({
            id,
            name: obj.name,
            sourceLabel: obj.sourceLabel,
            parentBuildingId: obj.parentBuildingId,
            state,
            reason: 'Legacy project did not store imported binary data.',
          });
        }
      } else {
        const group = this.objectGroups.get(id);
        const definition = this.definitions.get(id);
        if (group && definition) {
          if (state) {
            const migrateWelcomeGeometry = (
              id === entryLogisticsBuildingSelectableId('E2')
              || id === WELCOME_POOL_SELECTABLE_ID
            )
              && savedEntryLogisticsLayoutRevision < ENTRY_LOGISTICS_LAYOUT_REVISION;
            const migrateSpecializedDistrict = SPECIALIZED_DISTRICT_IDS.has(id)
              && savedSpecializedDistrictLayoutRevision < (
                SPECIALIZED_DISTRICT_LAYOUT_REVISION_BY_ID[id]
                ?? SPECIALIZED_DISTRICT_LAYOUT_REVISION
              );
            const canonicalTransform = migrateSpecializedDistrict
              ? this.initialTransforms.get(id)
              : null;
            if (canonicalTransform) {
              // Specialized campuses reuse long-lived district
              // IDs, but their authored geometry is now sector-local. Replaying a
              // pre-sector root transform displaces the complete campus from its
              // roads and ring cell, so migrate the assembly as one canonical unit.
              group.position.copy(canonicalTransform.position);
              group.quaternion.copy(canonicalTransform.quaternion);
              group.scale.copy(canonicalTransform.scale);
            } else if (!migrateWelcomeGeometry) {
              const objectLayoutScale = definition.category === 'authored-interior'
                ? 1
                : savedLayoutScale;
              group.position.set(
                state.position.x * objectLayoutScale,
                state.position.y,
                state.position.z * objectLayoutScale,
              );
              group.rotation.y = THREE.MathUtils.degToRad(state.rotationY);
            }
            const baseScale = group.userData.editorBaseScale as readonly [number, number, number] | undefined;
            if (canonicalTransform) {
              // The canonical specialized-district scale was restored above.
            } else if (migrateWelcomeGeometry && baseScale) {
              // Welcome layout revisions normalize the Hall and its editable
              // pool together. Revision 6 moves the complete arrival ensemble
              // clear of the 300-degree district delimiter; replaying an older
              // transform would place either component back across the road.
              group.scale.set(baseScale[0], baseScale[1], baseScale[2]);
            } else if (baseScale && state.scale3D) {
              group.scale.set(
                baseScale[0] * Number(state.scale3D.x ?? 1),
                baseScale[1] * Number(state.scale3D.y ?? 1),
                baseScale[2] * Number(state.scale3D.z ?? 1),
              );
            } else if (baseScale) {
              group.scale.set(baseScale[0] * state.scale, baseScale[1] * state.scale, baseScale[2] * state.scale);
            } else {
              group.scale.setScalar(state.scale);
            }
            const visibilityIntent = isLegacyV1
              ? (
                definition.category === 'editor' || definition.category === 'imported'
                  ? (state.visible === false ? 'hidden' : 'visible')
                  : 'visible'
              )
              : state.visibilityIntent ?? 'visible';
            this.objectVisibilityIntent.set(id, visibilityIntent);
            group.visible = visibilityIntent === 'visible';
          }

          // Prior saves wrote fallback editor swatches into every untouched procedural
          // district. Only replay styles that were explicitly customized. Top-level
          // style fields preserve compatibility with genuinely customized legacy saves.
          const hasLegacyStyleFields = (
            obj.primaryColor !== undefined
            || obj.secondaryColor !== undefined
            || obj.patternType !== undefined
            || obj.patternScale !== undefined
          );
          const legacyPrimaryColor = String(state?.primaryColor ?? obj.primaryColor ?? '#ffffff').toLowerCase();
          const legacySecondaryColor = String(state?.secondaryColor ?? obj.secondaryColor ?? '#74858a').toLowerCase();
          const legacyPatternType = state?.patternType ?? obj.patternType ?? 'solid';
          const legacyPatternScale = Number(state?.patternScale ?? obj.patternScale ?? 1);
          const syntheticLegacyFallback = legacyPrimaryColor === '#ffffff'
            && legacySecondaryColor === '#74858a'
            && legacyPatternType === 'solid'
            && legacyPatternScale === 1;
          const legacyCustomizedStyle = state?.styleCustomized === undefined
            && hasLegacyStyleFields
            && !syntheticLegacyFallback;
          const styleCustomized = state?.styleCustomized === true || legacyCustomizedStyle;
          const primaryColor = styleCustomized ? state?.primaryColor ?? obj.primaryColor : undefined;
          const secondaryColor = styleCustomized ? state?.secondaryColor ?? obj.secondaryColor : undefined;
          const patternType = styleCustomized ? state?.patternType ?? obj.patternType : undefined;
          const patternScale = styleCustomized ? state?.patternScale ?? obj.patternScale : undefined;
          const collisionEnabled = state?.collisionEnabled !== false && obj.collisionEnabled !== false;
          const interactions = state?.interactions ?? obj.interactions ?? [];

          if (styleCustomized) {
            group.userData.primaryColor = primaryColor;
            group.userData.secondaryColor = secondaryColor;
            group.userData.patternType = patternType;
            group.userData.patternScale = patternScale;
          } else {
            delete group.userData.primaryColor;
            delete group.userData.secondaryColor;
            delete group.userData.patternType;
            delete group.userData.patternScale;
          }
          group.userData.styleCustomized = styleCustomized;
          group.userData.collisionEnabled = collisionEnabled;
          group.userData.interactions = interactions;

          const accent = state?.accent ?? obj.accent;
          if (styleCustomized) {
            this.isolateAuthoredInteriorMaterials(definition, group);
            applyCustomStyles(group, primaryColor, secondaryColor, accent, patternType, patternScale);
          } else if (String(accent).toLowerCase() !== String(definition.accent).toLowerCase()) {
            this.isolateAcademicAccentMaterials(definition, group);
            setModelAccent(group, accent);
          }

          group.traverse((child) => {
            if (child instanceof THREE.Mesh) {
              child.userData.originalNavObstacle = child.userData.navObstacle || false;
              child.userData.navObstacle = collisionEnabled ? child.userData.originalNavObstacle : false;
            }
          });

          const savedName = typeof obj.name === 'string' && obj.name.trim()
            ? obj.name.trim().slice(0, 120)
            : definition.name;
          const savedLabel = typeof obj.label === 'string' && obj.label.trim()
            ? obj.label.trim().slice(0, 120)
            : undefined;
          const savedDescription = typeof obj.description === 'string'
            ? obj.description.trim().slice(0, 800)
            : definition.description;
          const savedInscription = definition.category === 'academic-building' && typeof definition.inscription === 'string'
            ? (typeof obj.inscription === 'string' ? obj.inscription : definition.inscription).trim().slice(0, 96)
            : undefined;
          const authorityPackageId = this.worldStreaming.findPackageId(group);
          if (
            authorityPackageId
            && (
              styleCustomized
              || String(accent).toLowerCase() !== String(definition.accent).toLowerCase()
              || (
                savedInscription !== undefined
                && savedInscription !== (definition as AcademicBuildingDefinition).inscription
              )
            )
          ) {
            visuallyMutatedPackageIds.add(authorityPackageId);
          }
          const replacement = {
            ...definition,
            name: savedName,
            label: savedLabel,
            description: savedDescription,
            ...(savedInscription !== undefined ? { inscription: savedInscription } : {}),
            accent,
            ...(styleCustomized ? { primaryColor, secondaryColor, patternType, patternScale } : {}),
            collisionEnabled,
            interactions,
          } as SceneDefinition;
          this.definitions.set(id, replacement);

          const label = this.labels.get(id);
          label?.anchor.element.style.setProperty('--label-accent', accent);
          if (label) {
            label.definition = replacement;
            label.anchor.element.textContent = sceneLabel(replacement);
          }
          group.userData.displayName = savedName;
          group.userData.displayLabel = sceneLabel(replacement);
          group.userData.description = savedDescription;
          if (savedInscription !== undefined) updateAcademicBuildingInscription(group, savedInscription);
        }
      }
      });

      for (const districtId of ['entry-commercial', 'logistics']) {
        const districtGroup = this.objectGroups.get(districtId);
        const districtDefinition = districts.find((candidate) => candidate.id === districtId);
        if (districtGroup && districtDefinition) {
          refreshEntryLogisticsRoadNetwork(districtGroup);
          finalizeDistrictRoadNetwork(districtGroup, districtDefinition, { force: true });
          visuallyMutatedPackageIds.add(districtId);
        }
      }
    } finally {
      restoreStaticAuthority();
    }
    visuallyMutatedPackageIds.forEach((packageId) => {
      this.worldStreaming.rebuildPackageRuntimeBatches(packageId);
    });
    this.worldStreaming.getSnapshot().packages.forEach((pkg) => {
      this.worldStreaming.syncPackageRuntimeBatches(pkg.id);
    });

    if (payload.editor) {
      if (payload.editor.weather !== undefined) {
        this.setWeather(payload.editor.weather);
      }
      if (payload.editor.season !== undefined) {
        this.setSeason(payload.editor.season);
      }
      if (payload.editor.corporateCorePlazaLightStrength !== undefined) {
        this.setCorporateCorePlazaLightStrength(Number(payload.editor.corporateCorePlazaLightStrength));
      }
      // Each saved selector is independent; legacy daylight remains a time fallback.
      if (payload.editor.timeOfDay !== undefined) {
        this.setTimeOfDay(payload.editor.timeOfDay);
      } else if (payload.editor.daylight !== undefined) {
        this.setDaylight(payload.editor.daylight);
      }
      if (payload.editor.camera) {
        const cam = payload.editor.camera;
        this.camera.position.fromArray(cam.position);
        this.controls.target.fromArray(cam.target);
        this.camera.position.x *= savedLayoutScale;
        this.camera.position.z *= savedLayoutScale;
        this.controls.target.x *= savedLayoutScale;
        this.controls.target.z *= savedLayoutScale;
        const fountain = this.getAcademicFountainRoot();
        if (fountain) {
          const center = fountain.getWorldPosition(new THREE.Vector3());
          const closeToFountain = this.camera.position.distanceTo(center)
            <= ACADEMIC_FOUNTAIN_CONFIG.orbit.maximumDistanceMetres * 0.1 + 0.35
            && this.controls.target.distanceTo(center) <= 1.25;
          if (closeToFountain) {
            const savedPreset = payload.editor.academicFountain?.cameraPreset;
            const presetId = ACADEMIC_FOUNTAIN_CAMERA_PRESETS.some((preset) => preset.id === savedPreset)
              ? savedPreset as AcademicFountainCameraPresetId
              : undefined;
            const pose = getAcademicFountainCameraPose(fountain, presetId);
            this.setAcademicFountainInspectionControls(true, pose.id);
            // Legacy saves persisted position and target only. Infer the
            // inspection projection so a top-down preset does not reload with
            // Y-up and the global overview clipping plane.
            if (!Array.isArray(cam.up)) this.camera.up.copy(pose.up);
            if (!Number.isFinite(Number(cam.fieldOfView))) this.camera.fov = pose.fieldOfView;
            if (!Number.isFinite(Number(cam.near))) this.camera.near = 0.02;
          } else {
            this.setAcademicFountainInspectionControls(false);
          }
        }
        if (Array.isArray(cam.up) && cam.up.length >= 3) this.camera.up.fromArray(cam.up);
        const requested = Number(cam.requestedFieldOfView ?? cam.fieldOfView);
        if (Number.isFinite(requested)) {
          this.camera.fov = this.mode === 'walk' && cam.requestedFieldOfView === undefined && requested === 55
            ? WALK_VERTICAL_FOV : requested;
        }
        if (Number.isFinite(Number(cam.near))) this.camera.near = Math.max(0.001, Number(cam.near));
        applyPerspectiveLens(this.camera, this.camera.fov);
        this.controls.update();
      }
      this.restoreAcademicFountainState(payload.editor.academicFountain);
      // Legacy editor.cerebrumLibrary state is intentionally accepted and ignored.
    }

    if (payload.editor?.season === undefined) this.applySeasonColors(this.activeSeason);
    this.walkController.refreshNavigation();
    this.clearSelection('ui');
    this.persistenceHydrating = previousHydrating;
    return true;
  }

  takeSnapshotPayload() {
    return this.buildProjectPayload();
  }

  saveUndoState() {
    this.redoStack.length = 0;
    const payloadStr = JSON.stringify(this.takeSnapshotPayload());
    if (this.undoStack.length === 0 || this.undoStack[this.undoStack.length - 1] !== payloadStr) {
      this.undoStack.push(payloadStr);
      if (this.undoStack.length > 50) {
        this.undoStack.shift();
      }
    }
    this.callbacks.onUndoStackChange?.(this.undoStack.length > 0, false);
  }

  undo() {
    return this.restoreHistory(this.undoStack, this.redoStack);
  }

  redo() {
    return this.restoreHistory(this.redoStack, this.undoStack);
  }

  private restoreHistory(from: string[], to: string[]) {
    if (from.length === 0) return false;
    try {
      const payload = JSON.parse(from.at(-1)!);
      const current = JSON.stringify(this.takeSnapshotPayload());
      if (!this.loadProject(payload)) return false;
      from.pop();
      to.push(current);
      if (to.length > 50) to.shift();
      void this.restoreImportedAssets(payload)
        .then(() => this.scheduleAutosave())
        .catch((error) => {
          this.callbacks.onError?.('History restored the document but one or more imported assets could not be reloaded.', error);
        });
      this.callbacks.onUndoStackChange?.(this.undoStack.length > 0, this.redoStack.length > 0);
      return true;
    } catch (e) {
      console.error('Failed to restore history', e);
      return false;
    }
  }

  resetObject(id: string) {
    if (!this.projectReady) { void this.ready.then(() => this.resetObject(id)).catch(() => undefined); return; }
    const group = this.objectGroups.get(id);
    const initial = this.initialTransforms.get(id);
    if (!group || !initial) return;
    group.position.copy(initial.position);
    group.quaternion.copy(initial.quaternion);
    group.scale.copy(initial.scale);
    this.objectVisibilityIntent.set(id, initial.visible ? 'visible' : 'hidden');
    group.visible = initial.visible;
    setModelAccent(group, initial.accent);
    const definition = this.definitions.get(id);
    if (definition && definition.accent !== initial.accent) {
      const replacement = { ...definition, accent: initial.accent } as SceneDefinition;
      this.definitions.set(id, replacement);
      const label = this.labels.get(id);
      if (label) {
        label.definition = replacement;
        label.anchor.element.style.setProperty('--label-accent', initial.accent);
      }
    }
    this.notifyTransform(id);
    this.walkController.refreshNavigation();
  }

  private notifyTransform(id: string) {
    this.invalidateSelectableBounds(id);
    const group = this.objectGroups.get(id);
    const packageId = this.worldStreaming.findPackageId(group);
    this.syncInteriorTransform(id);
    const definition = this.definitions.get(id);
    if (definition) this.refreshEntryLogisticsRoads(definition);
    if (packageId) this.worldStreaming.syncPackageRuntimeBatches(packageId);
    this.refreshSelectionBounds();
    this.updateLabels(true);
    this.walkController.refreshNavigation();
    const state = this.getObjectState(id);
    if (definition && state) this.callbacks.onTransform?.(definition, state);
    this.scheduleAutosave();
  }

  private refreshEntryLogisticsRoads(definition: SceneDefinition) {
    if (definition.category !== 'entry-logistics-building') return;
    const districtGroup = this.objectGroups.get(definition.parentDistrictId);
    const districtDefinition = districts.find((candidate) => candidate.id === definition.parentDistrictId);
    if (!districtGroup || !districtDefinition) return;
    const packageId = this.worldStreaming.findPackageId(districtGroup);
    const restoreAuthority = packageId
      ? this.worldStreaming.mountPackageAuthoritySources(packageId)
      : null;
    try {
      refreshEntryLogisticsRoadNetwork(districtGroup);
      finalizeDistrictRoadNetwork(districtGroup, districtDefinition, { force: true });
    } finally {
      restoreAuthority?.();
    }
    if (packageId) {
      this.worldStreaming.rebuildPackageRuntimeBatches(packageId);
      this.configureRuntimePickingLayers(districtGroup);
    }
  }

  beginImportPlacement() {
    if (this.activeInteriorBuildingId) return false;
    this.importPlacementChoosing = true;
    this.importPlacement = null;
    this.importPlacementMarker.visible = false;
    this.clearSelection('system');
    this.renderer.domElement.style.cursor = 'crosshair';
    this.callbacks.onImportPlacementChange?.('choosing');
    return true;
  }

  cancelImportPlacement() {
    if (!this.importPlacementChoosing && !this.importPlacement) return false;
    this.importPlacementChoosing = false;
    this.importPlacement = null;
    this.importPlacementMarker.visible = false;
    this.renderer.domElement.style.cursor = this.mode === 'walk' ? 'crosshair' : 'grab';
    this.callbacks.onImportPlacementChange?.('cancelled');
    return true;
  }

  private clearImportPlacement() {
    this.importPlacementChoosing = false;
    this.importPlacement = null;
    this.importPlacementMarker.visible = false;
    this.renderer.domElement.style.cursor = this.mode === 'walk' ? 'crosshair' : 'grab';
    this.callbacks.onImportPlacementChange?.('cleared');
  }

  getImportPlacementState() {
    return {
      choosing: this.importPlacementChoosing,
      position: this.importPlacement?.toArray() ?? null,
    };
  }

  async importFiles(files: readonly File[]) {
    await this.ready;
    if (!files.length) return [];
    const objectUrls = new Map<string, string>();
    files.forEach((file) => objectUrls.set(file.name.toLowerCase(), URL.createObjectURL(file)));
    const persistedAssets = new Map<string, PersistedAssetReference>();
    const manager = new THREE.LoadingManager();
    manager.setURLModifier((url) => {
      const filename = decodeURIComponent(url).split('/').pop()?.toLowerCase() ?? '';
      return objectUrls.get(filename) ?? url;
    });
    const imported: ImportedDefinition[] = [];
    try {
      for (const file of files) {
        persistedAssets.set(file.name.toLowerCase(), await this.persistence.putAsset(file, file.name));
      }
      for (const file of files) {
        const extension = getFileExtension(file);
        if (!['glb', 'gltf', 'obj', 'stl'].includes(extension)) continue;
        let object: THREE.Object3D;
        if (extension === 'glb' || extension === 'gltf') {
          const loader = new GLTFLoader(manager);
          const result = await loader.loadAsync(objectUrls.get(file.name.toLowerCase())!);
          object = result.scene;
          object.animations = result.animations;
        } else if (extension === 'obj') {
          const { OBJLoader } = await import('three/addons/loaders/OBJLoader.js');
          const loader = new OBJLoader(manager);
          object = loader.parse(await file.text());
        } else {
          const { STLLoader } = await import('three/addons/loaders/STLLoader.js');
          const loader = new STLLoader(manager);
          const geometry = loader.parse(await file.arrayBuffer());
          geometry.computeVertexNormals();
          object = new THREE.Mesh(
            geometry,
            new THREE.MeshPhysicalMaterial({ color: '#cbd5d2', roughness: 0.4, metalness: 0.22 }),
          );
        }
        const legacyRelink = this.legacyMissingImports.find((candidate) => (
          String(candidate.sourceLabel ?? candidate.name).toLowerCase() === file.name.toLowerCase()
        ));
        const definition = this.addImportedObject(object, file.name, imported.length, {
          id: legacyRelink?.id,
          parentBuildingId: legacyRelink?.parentBuildingId,
          state: legacyRelink?.state,
          primaryAsset: persistedAssets.get(file.name.toLowerCase()),
          dependencies: Array.from(persistedAssets.values()),
        });
        if (legacyRelink) {
          this.legacyMissingImports = this.legacyMissingImports.filter((candidate) => candidate !== legacyRelink);
        }
        imported.push(definition);
      }
    } finally {
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
      this.clearImportPlacement();
    }
    this.scheduleAutosave();
    return imported;
  }

  private async restoreImportedAssets(payload: any) {
    const importedObjects = Array.isArray(payload?.objects)
      ? payload.objects.filter((object: any) => (
        object?.category === 'imported'
        && typeof object.id === 'string'
        && !this.deletedObjectIds.has(object.id)
      ))
      : [];
    for (const saved of importedObjects) {
      if (this.objectGroups.has(saved.id)) continue;
      const references = this.importedAssetReferences.get(saved.id) ?? [];
      const primaryReference = references.find((reference) => reference.assetId === saved.assetId)
        ?? references[0];
      if (!primaryReference) continue;
      const records: PersistedAssetRecord[] = [];
      for (const reference of references) {
        const record = await this.persistence.getAsset(reference.assetId);
        if (record) records.push(record);
        else this.missingImportedAssetIds.add(reference.assetId);
      }
      const primary = records.find((record) => record.assetId === primaryReference.assetId);
      if (!primary) {
        this.legacyMissingImports.push({
          id: saved.id,
          name: saved.name,
          sourceLabel: saved.sourceLabel,
          parentBuildingId: saved.parentBuildingId,
          state: saved.state,
          assetId: primaryReference.assetId,
          reason: 'The stored binary is missing or failed checksum verification.',
        });
        continue;
      }
      const urls = new Map<string, string>();
      records.forEach((record) => urls.set(record.filename.toLowerCase(), URL.createObjectURL(record.blob)));
      const manager = new THREE.LoadingManager();
      manager.setURLModifier((url) => {
        const filename = decodeURIComponent(url).split('/').pop()?.toLowerCase() ?? '';
        return urls.get(filename) ?? url;
      });
      try {
        let object: THREE.Object3D;
        if (primary.extension === 'glb' || primary.extension === 'gltf') {
          const loader = new GLTFLoader(manager);
          const result = await loader.loadAsync(urls.get(primary.filename.toLowerCase())!);
          object = result.scene;
          object.animations = result.animations;
        } else if (primary.extension === 'obj') {
          const { OBJLoader } = await import('three/addons/loaders/OBJLoader.js');
          object = new OBJLoader(manager).parse(await primary.blob.text());
        } else if (primary.extension === 'stl') {
          const { STLLoader } = await import('three/addons/loaders/STLLoader.js');
          const geometry = new STLLoader(manager).parse(await primary.blob.arrayBuffer());
          geometry.computeVertexNormals();
          object = new THREE.Mesh(
            geometry,
            new THREE.MeshPhysicalMaterial({ color: '#cbd5d2', roughness: 0.4, metalness: 0.22 }),
          );
        } else {
          this.missingImportedAssetIds.add(primary.assetId);
          continue;
        }
        const restored = this.addImportedObject(object, primary.filename, 0, {
          id: saved.id,
          parentBuildingId: saved.parentBuildingId,
          state: saved.state,
          primaryAsset: primaryReference,
          dependencies: references,
          restoring: true,
        });
        const group = this.objectGroups.get(saved.id);
        if (!group) continue;
        const state = saved.state ?? {};
        const replacement = {
          ...restored,
          ...saved,
          assetDependencies: references,
        } as ImportedDefinition;
        this.definitions.set(saved.id, replacement);
        const primaryColor = state.primaryColor ?? saved.primaryColor ?? '#ffffff';
        const secondaryColor = state.secondaryColor ?? saved.secondaryColor ?? '#74858a';
        const patternType = state.patternType ?? saved.patternType ?? 'solid';
        const patternScale = Number(state.patternScale ?? saved.patternScale ?? 1);
        const collisionEnabled = state.collisionEnabled !== false && saved.collisionEnabled !== false;
        group.userData.primaryColor = primaryColor;
        group.userData.secondaryColor = secondaryColor;
        group.userData.patternType = patternType;
        group.userData.patternScale = patternScale;
        group.userData.styleCustomized = true;
        group.userData.collisionEnabled = collisionEnabled;
        group.userData.interactions = state.interactions ?? saved.interactions ?? [];
        applyCustomStyles(
          group,
          primaryColor,
          secondaryColor,
          state.accent ?? saved.accent,
          patternType,
          patternScale,
        );
        group.traverse((child) => {
          if (!(child instanceof THREE.Mesh)) return;
          child.userData.originalNavObstacle ??= child.userData.navObstacle === true;
          child.userData.navObstacle = collisionEnabled && child.userData.originalNavObstacle === true;
        });
      } catch (error) {
        this.missingImportedAssetIds.add(primary.assetId);
        this.callbacks.onError?.(`Imported asset ${primary.filename} could not be restored.`, error);
      } finally {
        urls.forEach((url) => URL.revokeObjectURL(url));
      }
    }
    this.walkController.refreshNavigation();
  }

  private addImportedObject(
    object: THREE.Object3D,
    filename: string,
    placementIndex = 0,
    options: {
      id?: string;
      parentBuildingId?: string;
      state?: any;
      primaryAsset?: PersistedAssetReference;
      dependencies?: PersistedAssetReference[];
      restoring?: boolean;
    } = {},
  ) {
    const interiorBuildingId = options.parentBuildingId ?? this.activeInteriorBuildingId;
    const interiorTarget = interiorBuildingId ? this.ensureInterior(interiorBuildingId) : null;
    const safeName = slugify(filename) || 'mesh';
    const id = options.id
      ?? `imported-${safeName}-${Date.now().toString(36)}-${this.importedRoot.children.length + 1}`;
    const wrapper = new THREE.Group();
    wrapper.name = `IMPORTED__${safeName}`;
    wrapper.renderOrder = 2;
    wrapper.userData = {
      selectableId: id,
      type: 'imported',
      originalFilename: filename,
      editable: true,
      editorBaseScale: [1, 1, 1],
      editorFloorLocked: Boolean(interiorTarget),
    };
    object.name ||= safeName;
    object.traverse((child) => {
      child.userData.selectableId = id;
      if (child instanceof THREE.Group) child.renderOrder = Math.max(child.renderOrder, 2);
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        child.material = cloneMaterial(child.material);
        child.userData.navObstacle = true;
      }
    });
    wrapper.add(object);
    object.updateMatrixWorld(true);
    let bounds = new THREE.Box3().setFromObject(object, true);
    const size = bounds.getSize(new THREE.Vector3());
    const maxDimension = Math.max(size.x, size.y, size.z, 0.001);
    const fitScale = THREE.MathUtils.clamp((interiorTarget ? 1.15 : 8) / maxDimension, 0.001, 50);
    object.scale.multiplyScalar(fitScale);
    object.updateMatrixWorld(true);
    bounds = new THREE.Box3().setFromObject(object, true);
    const center = bounds.getCenter(new THREE.Vector3());
    object.position.x -= center.x;
    object.position.z -= center.z;
    object.position.y -= bounds.min.y;
    if (interiorTarget) {
      this.configureInteriorAssetBaseScale(wrapper, interiorTarget);
      const placed = this.interiorAssetIds.get(interiorBuildingId!)?.size ?? 0;
      const width = Number(interiorTarget.userData.roomWidth) || 8;
      const depth = Number(interiorTarget.userData.roomDepth) || 6;
      const center = interiorTarget.userData.editorRoomCenter as [number, number] | undefined;
      const centerX = Number(center?.[0] ?? 0);
      const centerZ = Number(center?.[1] ?? 0);
      const floorY = Number(interiorTarget.userData.editorFloorY) || 0.012;
      wrapper.position.set(
        centerX + THREE.MathUtils.lerp(-width * 0.3, width * 0.3, (placed % 4) / 3),
        floorY,
        centerZ + THREE.MathUtils.lerp(-depth * 0.23, depth * 0.18, (Math.floor(placed / 4) % 3) / 2),
      );
      interiorTarget.add(wrapper);
    } else {
      if (this.importPlacement) {
        const angle = placementIndex * 2.39996;
        const radius = placementIndex === 0 ? 0 : 4 + Math.floor(placementIndex / 6) * 2.5;
        wrapper.position.set(
          this.importPlacement.x + Math.cos(angle) * radius,
          this.importPlacement.y + 0.04,
          this.importPlacement.z + Math.sin(angle) * radius,
        );
      } else {
        const selectedGroup = this.selectedId ? this.objectGroups.get(this.selectedId) : null;
        if (selectedGroup) {
          const selectedPosition = selectedGroup.getWorldPosition(new THREE.Vector3());
          wrapper.position.set(selectedPosition.x + 2.5, ISLAND_SURFACE_Y + 0.04, selectedPosition.z + 2.5);
        } else {
          wrapper.position.set(0, ISLAND_SURFACE_Y + 0.04, 18);
        }
      }
      this.importedRoot.add(wrapper);
    }
    if (options.state) {
      wrapper.position.set(
        Number(options.state.position?.x ?? wrapper.position.x),
        Number(options.state.position?.y ?? wrapper.position.y),
        Number(options.state.position?.z ?? wrapper.position.z),
      );
      wrapper.rotation.y = THREE.MathUtils.degToRad(Number(options.state.rotationY ?? 0));
      const baseScale = wrapper.userData.editorBaseScale as readonly [number, number, number] | undefined;
      const stateScale = options.state.scale3D;
      if (baseScale && stateScale) {
        wrapper.scale.set(
          baseScale[0] * Number(stateScale.x ?? 1),
          baseScale[1] * Number(stateScale.y ?? 1),
          baseScale[2] * Number(stateScale.z ?? 1),
        );
      } else if (baseScale) {
        const scalar = Number(options.state.scale ?? 1);
        wrapper.scale.set(baseScale[0] * scalar, baseScale[1] * scalar, baseScale[2] * scalar);
      }
      const visibilityIntent = options.state.visibilityIntent
        ?? (options.state.visible === false ? 'hidden' : 'visible');
      this.objectVisibilityIntent.set(id, visibilityIntent);
      wrapper.visible = visibilityIntent === 'visible';
    }
    wrapper.updateMatrixWorld(true);
    const finalBounds = new THREE.Box3().setFromObject(wrapper, true);
    const finalSize = finalBounds.getSize(new THREE.Vector3());
    const definition: ImportedDefinition = {
      id,
      name: filename.replace(/\.[^.]+$/, ''),
      sourceLabel: filename,
      category: 'imported',
      ring: 'custom',
      position: [wrapper.position.x, wrapper.position.y, wrapper.position.z],
      footprint: [Math.max(finalSize.x, 1), Math.max(finalSize.z, 1)],
      height: Math.max(finalSize.y, 1),
      archetype: `Imported ${filename.split('.').pop()?.toUpperCase() ?? 'mesh'} asset`,
      accent: '#b7f34b',
      palette: ['#11181a', '#344246', '#c9d3d0', '#b7f34b'],
      description: `Editable mesh imported from ${filename}; its hierarchy and PBR materials are preserved for re-export${interiorTarget ? ' inside this building' : ''}.`,
      workspace: interiorTarget ? 'interior' : 'landscape',
      parentBuildingId: interiorBuildingId ?? undefined,
      assetId: options.primaryAsset?.assetId,
      assetSha256: options.primaryAsset?.sha256,
      assetFilename: options.primaryAsset?.filename,
      assetFormat: options.primaryAsset?.extension,
      assetDependencies: options.dependencies,
    };
    if (options.dependencies?.length) this.importedAssetReferences.set(id, options.dependencies);
    this.registerSelectable(definition, wrapper, Math.max(finalSize.y + 1.5, 3), false, !interiorTarget);
    if (interiorBuildingId) {
      const ids = this.interiorAssetIds.get(interiorBuildingId) ?? new Set<string>();
      ids.add(id);
      this.interiorAssetIds.set(interiorBuildingId, ids);
    }
    this.walkController.refreshNavigation();
    this.callbacks.onImport?.(definition);
    if (!options.restoring) {
      this.select(id, 'system');
      if (!interiorTarget) this.focus(id);
    }
    return definition;
  }

  private normalizeBlenderExportClone(root: THREE.Object3D) {
    root.traverse((child) => {
      if (child.userData.gpuBatchSource === true) child.visible = true;
      if (child.userData.gpuRuntimeBatch === true) child.visible = false;
      if (child.userData.exportExcluded || child.userData.streamingProxy || child.userData.debugHelper) {
        child.visible = false;
      }
      if (child.userData.exportFallback) child.visible = true;
      if (child.userData.exportAlways) child.visible = true;
      if (child.userData.editorCutawayCeiling) child.visible = true;
      if (typeof child.userData.editorIsolationRestoreVisible === 'boolean') {
        child.visible = child.userData.editorIsolationRestoreVisible;
        delete child.userData.editorIsolationRestoreVisible;
      }
      const academicTreeLodLevel = child.userData.academicTreeLodLevel as string | undefined;
      if (academicTreeLodLevel) child.visible = academicTreeLodLevel === 'near';
      if (child.name === 'WELL__NEAR_DETAIL_LOD') child.visible = true;
      if (child.name === 'WELL__ORBITAL_RING_ENGRAVED_TICKS') child.visible = true;
      if (child.name === 'WELL__SESHAT_HIGH_DETAIL_ORIGINAL_SCULPTURE') child.visible = true;
      if (child.name === 'WELL__SESHAT_MEDIUM_DETAIL_SCULPTURE' || child.name === 'WELL__SESHAT_LONG_DISTANCE_SILHOUETTE') {
        child.visible = false;
      }
      if (
        child.name === 'WELL__MUSEUM_WHITE_PRESENTATION_ENVIRONMENT'
        || child.name === 'WELL__DEBUG_LIGHTS_COLLISIONS_WATER_PATHS_AND_STATS'
        || child.name === 'WELL__INTERNAL_WATER_SYSTEM_CUTAWAY'
        || child.name === 'WELL__CLEAN_WEATHERED_RESTORATION_COMPARISON'
      ) child.visible = false;
      if (child instanceof THREE.Mesh && child.name === 'WELL__DARK_REFLECTIVE_POLYGONAL_WATER') {
        // GLTFExporter deliberately skips ShaderMaterial. Give Blender an
        // equivalent bounded PBR surface while the live scene keeps animation.
        child.material = new THREE.MeshPhysicalMaterial({
          name: 'Well export green-black reflective water',
          color: '#152826',
          roughness: 0.12,
          metalness: 0,
          transmission: 0.18,
          transparent: true,
          opacity: 0.9,
          clearcoat: 0.28,
        });
      }
    });
  }

  private createBlenderSun(name: string) {
    this.sun.updateWorldMatrix(true, false);
    this.sun.target.updateWorldMatrix(true, false);
    const exportSun = this.sun.clone();
    exportSun.name = name;
    exportSun.castShadow = true;
    exportSun.position.copy(this.sun.getWorldPosition(new THREE.Vector3()));
    const direction = this.sun.target.getWorldPosition(new THREE.Vector3()).sub(exportSun.position).normalize();
    // glTF directional lights point down their local -Z axis. Bake Three's
    // target-based light direction into the exported node rotation.
    exportSun.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), direction);
    return exportSun;
  }

  private createProductionLightingRoot() {
    const root = new THREE.Group();
    root.name = 'PRODUCTION__GLOBAL_LIGHTING';
    const exportSun = this.createBlenderSun('YouTopy Production Sun');
    root.add(exportSun);
    root.userData = {
      timeOfDay: this.activeTimeOfDay,
      weather: this.activeWeather,
      note: 'Directional key light; Blender World ambient lighting remains artist-controlled.',
    };
    return root;
  }

  private createInternalProductionExportPlan(): InternalProductionExportEntry[] {
    const plan: InternalProductionExportEntry[] = [
      {
        id: 'island-terrain-ocean',
        name: 'Island terrain and Blender PBR ocean',
        kind: 'island',
        path: '01_island/YouTopy_Island_Terrain_Ocean.glb',
        blenderCollection: '01 Island Terrain and Ocean',
        source: this.islandShellRoot,
      },
      {
        id: 'transit-coastal-rail',
        name: 'Transit network and coastal railway',
        kind: 'transit',
        path: '02_infrastructure/YouTopy_Transit_Coastal_Rail.glb',
        blenderCollection: '02 Transit and Coastal Rail',
        source: this.transitNetworkRoot,
      },
      {
        id: 'alpine-logistics-port',
        name: 'Alpine logistics port',
        kind: 'port',
        path: '02_infrastructure/YouTopy_Alpine_Logistics_Port.glb',
        blenderCollection: '02 Alpine Logistics Port',
        source: this.industrialPortRoot,
      },
      {
        id: 'cyber-city-bridge',
        name: 'Cyber city bridge and approaches',
        kind: 'bridge',
        path: '02_infrastructure/YouTopy_Cyber_City_Bridge.glb',
        blenderCollection: '02 Cyber City Bridge',
        source: this.bridgeRoot,
      },
      {
        id: 'cyberpunk-city',
        name: 'Cyberpunk city and mainland world boundary',
        kind: 'city',
        path: '03_city/YouTopy_Cyberpunk_City.glb',
        blenderCollection: '03 Cyberpunk City',
        source: this.cityRoot,
      },
    ];

    districts.forEach((definition, index) => {
      const source = this.objectGroups.get(definition.id);
      if (!source) throw new Error(`Production export cannot find district ${definition.id}.`);
      const currentDefinition = this.definitions.get(definition.id) ?? definition;
      plan.push({
        id: definition.id,
        name: sceneLabel(currentDefinition),
        kind: 'district',
        path: `04_districts/${String(index + 1).padStart(2, '0')}_${slugify(sceneLabel(currentDefinition))}.glb`,
        blenderCollection: `04 District - ${sceneLabel(currentDefinition)}`,
        source,
      });
    });

    biomes.forEach((definition, index) => {
      const source = this.objectGroups.get(definition.id);
      if (!source) throw new Error(`Production export cannot find dome ${definition.id}.`);
      const currentDefinition = this.definitions.get(definition.id) ?? definition;
      plan.push({
        id: definition.id,
        name: sceneLabel(currentDefinition),
        kind: 'dome',
        path: `05_domes/${String(index + 1).padStart(2, '0')}_${slugify(sceneLabel(currentDefinition))}.glb`,
        blenderCollection: `05 Dome - ${sceneLabel(currentDefinition)}`,
        source,
      });
    });

    if (this.importedRoot.children.length) {
      plan.push({
        id: 'imported-assets',
        name: 'Imported and Design Studio exterior assets',
        kind: 'imported-assets',
        path: '06_authored_assets/YouTopy_Imported_Assets.glb',
        blenderCollection: '06 Imported Assets',
        source: this.importedRoot,
      });
    }
    if (this.interiorsRoot.children.length) {
      plan.push({
        id: 'editable-interiors',
        name: 'Editable interior rooms and fixtures',
        kind: 'editable-interiors',
        path: '06_authored_assets/YouTopy_Editable_Interiors.glb',
        blenderCollection: '06 Editable Interiors',
        source: this.interiorsRoot,
      });
    }
    plan.push({
      id: 'global-lighting',
      name: 'Global directional lighting',
      kind: 'lighting',
      path: '07_lighting/YouTopy_Global_Lighting.glb',
      blenderCollection: '07 Global Lighting',
      source: this.createProductionLightingRoot(),
    });
    return plan;
  }

  getProductionExportPlan(): ProductionExportPlanEntry[] {
    return this.createInternalProductionExportPlan().map(({ source: _source, ...entry }) => entry);
  }

  private async createProductionGlb(entry: InternalProductionExportEntry) {
    const restoreAuthority = this.worldStreaming.mountPackageAuthoritySources(entry.id);
    const restoreGlobalAuthority = this.globalEnvironmentBatching?.owns(entry.source)
      ? this.globalEnvironmentBatching.mountSources()
      : null;
    let clone: THREE.Object3D;
    try {
      entry.source.updateWorldMatrix(true, true);
      clone = entry.source.clone(true);
    } finally {
      restoreAuthority?.();
      restoreGlobalAuthority?.();
    }
    entry.source.matrixWorld.decompose(clone.position, clone.quaternion, clone.scale);
    // Production GLBs are baked to metres. Every file therefore imports at the
    // correct Blender size and world location without a manual root-scale step.
    clone.position.multiplyScalar(10);
    clone.scale.multiplyScalar(10);
    clone.visible = true;
    clone.name = `YOUTOPY_PRODUCTION__${entry.id.toUpperCase().replaceAll('-', '_')}`;
    clone.userData = {
      ...clone.userData,
      productionAssetId: entry.id,
      productionAssetKind: entry.kind,
      blenderCollection: entry.blenderCollection,
      worldPositioned: true,
      exportedUnits: 'metres',
      sourceWorldUnitsPerMetre: 0.1,
    };
    clone.traverse((child) => {
      if (child.userData.gpuBatchSource === true) child.visible = true;
      if (child.userData.gpuRuntimeBatch === true) child.visible = false;
      if (child.userData.streamingBudgetSuppressed === true) child.visible = true;
    });
    this.normalizeBlenderExportClone(clone);
    clone.traverse((child) => {
      if (child instanceof THREE.PointLight || child instanceof THREE.SpotLight) {
        child.distance *= 10;
      }
    });
    clone.updateMatrixWorld(true);
    const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
    const exporter = new GLTFExporter();
    const result = await exporter.parseAsync(clone, {
      binary: true,
      onlyVisible: true,
      trs: true,
      maxTextureSize: 4096,
      includeCustomExtensions: true,
    });
    if (!(result instanceof ArrayBuffer)) {
      throw new Error(`Production GLB exporter returned text for ${entry.path}.`);
    }
    return result;
  }

  private createProductionBlenderScript() {
    return `# YouTopy / SynthViewTopy Production batch importer
# Run with: blender --python import_youtopy_production.py
# Or save a .blend in this folder, open this file in Blender's Scripting tab,
# and press Run Script.
import bpy
import json
from pathlib import Path

try:
    PACKAGE_DIR = Path(__file__).resolve().parent
except NameError:
    PACKAGE_DIR = Path(bpy.path.abspath("//")).resolve()

manifest_path = PACKAGE_DIR / "00_PRODUCTION_MANIFEST.json"
if not manifest_path.exists():
    raise FileNotFoundError(
        f"{manifest_path} was not found. Save the .blend in the Production export folder "
        "or run this script from that folder."
    )

manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
master_collection = bpy.data.collections.new("YOUTOPY_PRODUCTION")
bpy.context.scene.collection.children.link(master_collection)
before_all = set(bpy.data.objects)
for index, asset in enumerate(manifest["assets"], start=1):
    asset_path = PACKAGE_DIR / Path(asset["path"])
    if not asset_path.exists():
        raise FileNotFoundError(asset_path)
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(asset_path))
    imported = set(bpy.data.objects) - before
    component_collection = bpy.data.collections.new(asset["blenderCollection"])
    component_collection["productionAssetId"] = asset["id"]
    component_collection["sourceGlb"] = asset["path"]
    master_collection.children.link(component_collection)
    for obj in imported:
        for source_collection in list(obj.users_collection):
            source_collection.objects.unlink(obj)
        component_collection.objects.link(obj)
    print(f"[{index}/{len(manifest['assets'])}] {asset['name']}: {len(imported)} objects")

bpy.context.view_layer.update()
print(f"YouTopy Production import complete: {len(set(bpy.data.objects) - before_all)} objects")
`;
  }

  private createProductionReadme(assetCount: number) {
    return `YOUTOPY / SYNTHVIEWTOPY - BLENDER PRODUCTION EXPORT
====================================================

This package contains ${assetCount} separate, Blender-ready GLBs. Detailed
districts and climate domes are serialized sequentially without mounting the
whole island at once. Island
terrain/ocean, transit/coastal rail, logistics port, bridge, city, authored
assets, interiors, and lighting are separate files.

FASTEST IMPORT
1. Keep this folder structure intact.
2. Run: blender --python import_youtopy_production.py
   Alternatively, save a .blend in this folder and run the script from
   Blender's Scripting workspace.

MANUAL IMPORT
Import every .glb with File > Import > glTF 2.0. The files contain world-space
placement, so do not recenter individual roots. They are already converted from
SynthViewTopy's design scale to metres: 1 exported unit = 1 metre.

The GLBs use named hierarchies and PBR materials. Runtime-only labels, selection
bounds, debug helpers, streaming proxies, shader sky, and transform gizmos are
excluded. A Blender-compatible PBR ocean fallback and directional sun are
included. See 00_PRODUCTION_MANIFEST.json for the authoritative file list.
`;
  }

  async exportProductionPackage(
    writeFile: ProductionExportWriter,
    onProgress?: (progress: ProductionExportProgress) => void,
  ): Promise<ProductionExportSummary> {
    await this.ready;
    if (this.productionExportActive) throw new Error('A Production export is already running.');
    this.productionExportActive = true;
    // Production serialization uses authored authority roots. Restore the live
    // material tier as well so export-time inspection never observes a
    // Medium-only approximation.
    this.applyFullIslandMaterialPolicy();
    let fountainQualityBefore: GraphicsQuality | null = null;

    try {
      onProgress?.({ completed: 0, total: districts.length + biomes.length + 6, current: null, phase: 'loading' });
      const academic = this.objectGroups.get('academic-libraries-theoretical-labs');
      if (academic) {
        configureAcademicTreeQuality(academic, 'high');
        const fountain = academic.getObjectByName(ACADEMIC_FOUNTAIN_ROOT_NAME);
        if (fountain) {
          fountainQualityBefore = getAcademicFountainState(fountain)?.quality ?? this.graphicsQuality;
          configureAcademicFountainQuality(fountain, 'high');
        }
      }
      this.modelRoot.updateWorldMatrix(true, true);
      const plan = this.createInternalProductionExportPlan();
      const exportedAssets: Array<ProductionExportPlanEntry & { bytes: number; rootName: string }> = [];
      const files: string[] = [];
      let totalBytes = 0;

      for (let index = 0; index < plan.length; index += 1) {
        const entry = plan[index];
        onProgress?.({ completed: index, total: plan.length, current: entry, phase: 'serializing' });
        // Let the browser paint progress between the large procedural packages.
        await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
        const result = await this.createProductionGlb(entry);
        const blob = new Blob([result], { type: 'model/gltf-binary' });
        onProgress?.({ completed: index, total: plan.length, current: entry, phase: 'writing' });
        await writeFile(entry.path, blob);
        totalBytes += blob.size;
        files.push(entry.path);
        exportedAssets.push({
          id: entry.id,
          name: entry.name,
          kind: entry.kind,
          path: entry.path,
          blenderCollection: entry.blenderCollection,
          bytes: blob.size,
          rootName: `YOUTOPY_PRODUCTION__${entry.id.toUpperCase().replaceAll('-', '_')}`,
        });
        onProgress?.({ completed: index + 1, total: plan.length, current: entry, phase: 'writing' });
      }

      onProgress?.({ completed: plan.length, total: plan.length, current: null, phase: 'finalizing' });
      const generatedAt = new Date().toISOString();
      const manifest = {
        schema: 'youtopy.blender-production/1.0' as const,
        generatedAt,
        project: 'YouTopy Lab Island / SynthViewTopy',
        sourceSketch: 'YT_LabIsland_Ideas1.png',
        assetCount: exportedAssets.length,
        totalBytes,
        completeness: {
          districts: { expected: districts.length, exported: exportedAssets.filter((asset) => asset.kind === 'district').length },
          domes: { expected: biomes.length, exported: exportedAssets.filter((asset) => asset.kind === 'dome').length },
          academicInteriorsRemoved: true,
          streamedDetailPackagesSerializedSequentially: districts.length + biomes.length,
        },
        coordinates: {
          source: '+X east, +Y up, +Z south',
          exchange: 'glTF 2.0 right-handed Y-up; Blender importer converts to Z-up',
          placement: 'world-positioned component roots',
        },
        units: {
          exported: 'metres',
          blenderScale: 1,
          sourceDesignRule: '1 SynthViewTopy world unit = 10 metres',
          bakedScaleFactor: 10,
        },
        import: {
          blenderMenu: 'File > Import > glTF 2.0',
          batchScript: 'import_youtopy_production.py',
          instruction: 'Import all assets without recentering their world-positioned roots.',
        },
        assets: exportedAssets,
      };
      const auxiliaries: Array<[string, Blob]> = [
        ['00_PRODUCTION_MANIFEST.json', new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' })],
        ['00_PROJECT_STATE.project.json', new Blob([JSON.stringify(this.takeSnapshotPayload(), null, 2)], { type: 'application/json' })],
        ['README_BLENDER.txt', new Blob([this.createProductionReadme(plan.length)], { type: 'text/plain' })],
        ['import_youtopy_production.py', new Blob([this.createProductionBlenderScript()], { type: 'text/x-python' })],
      ];
      for (const [path, blob] of auxiliaries) {
        await writeFile(path, blob);
        files.push(path);
        totalBytes += blob.size;
      }
      return {
        schema: manifest.schema,
        assetCount: plan.length,
        totalBytes,
        files,
      };
    } finally {
      const academic = this.objectGroups.get('academic-libraries-theoretical-labs');
      if (academic) {
        configureAcademicTreeQuality(academic, this.graphicsQuality);
        const fountain = academic.getObjectByName(ACADEMIC_FOUNTAIN_ROOT_NAME);
        if (fountain && fountainQualityBefore) configureAcademicFountainQuality(fountain, fountainQualityBefore);
      }
      this.productionExportActive = false;
      this.applyFullIslandMaterialPolicy();
      this.updateWorldStreaming(false, true);
    }
  }

  async exportGLB(filename = 'YouTopy_Lab_Island.glb') {
    await this.ready;
    const previousProductionExportActive = this.productionExportActive;
    this.productionExportActive = true;
    this.applyFullIslandMaterialPolicy();
    try {
      const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
      const exporter = new GLTFExporter();
      const restoreAuthorities = this.worldStreaming.mountAllAuthoritySources();
      const restoreGlobalAuthority = this.globalEnvironmentBatching?.mountSources() ?? null;
      let exportRoot: THREE.Object3D;
      try {
        this.modelRoot.updateMatrixWorld(true);
        exportRoot = this.modelRoot.clone(true);
      } finally {
        restoreAuthorities();
        restoreGlobalAuthority?.();
      }
      exportRoot.name = 'LAB_ISLAND__BLENDER_EXPORT';
      this.normalizeBlenderExportClone(exportRoot);
      const exportSun = this.createBlenderSun('Blender Sun');
      exportRoot.add(exportSun);
      const result = await exporter.parseAsync(exportRoot, {
        binary: true,
        onlyVisible: true,
        trs: true,
        maxTextureSize: 2048,
        includeCustomExtensions: true,
      });
      if (!(result instanceof ArrayBuffer)) throw new Error('GLB exporter returned an unexpected text payload.');
      downloadBlob(new Blob([result], { type: 'model/gltf-binary' }), filename);
    } finally {
      this.productionExportActive = previousProductionExportActive;
      this.applyFullIslandMaterialPolicy();
    }
  }

  exportProject(filename = 'YouTopy_Lab_Island.project.json') {
    if (!this.projectReady) { void this.ready.then(() => this.exportProject(filename)).catch(() => undefined); return; }
    const payload = {
      ...this.buildProjectPayload(),
      sourceSketch: 'YT_LabIsland_Ideas1.png',
      blender: {
        import: 'File > Import > glTF 2.0',
        primaryExchangeFile: 'YouTopy_Lab_Island.glb',
      },
    };
    downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), filename);
  }

  async exportProjectBundle(filename = 'YouTopy_Lab_Island.project.zip') {
    await this.ready;
    const payload = this.buildProjectPayload();
    const records = await this.persistence.getReferencedAssets(payload);
    const serializedProject = JSON.stringify(payload, null, 2);
    const projectSha256 = await sha256Text(serializedProject);
    const files: Record<string, Uint8Array> = {
      'project.json': strToU8(serializedProject),
    };
    for (const record of records) {
      files[`assets/${record.assetId}.${record.extension}`] = new Uint8Array(await record.blob.arrayBuffer());
    }
    files['manifest.json'] = strToU8(JSON.stringify({
      schema: 'youtopy.project-bundle/1.0',
      projectSchema: PROJECT_SCHEMA_V2,
      exportedAt: new Date().toISOString(),
      projectSha256,
      assetCount: records.length,
      assets: records.map(({ blob: _blob, savedAt: _savedAt, ...reference }) => reference),
    }, null, 2));
    downloadBlob(new Blob([zipSync(files, { level: 0 })], { type: 'application/zip' }), filename);
  }

  async importProjectBundle(file: File) {
    await this.ready;
    const archive = unzipSync(new Uint8Array(await file.arrayBuffer()));
    const projectEntry = archive['project.json']
      ?? Object.entries(archive).find(([path]) => path.endsWith('/project.json'))?.[1];
    if (!projectEntry) throw new Error('The project bundle does not contain project.json.');
    const serializedProject = strFromU8(projectEntry);
    const manifestEntry = archive['manifest.json']
      ?? Object.entries(archive).find(([path]) => path.endsWith('/manifest.json'))?.[1];
    if (!manifestEntry) throw new Error('The project bundle does not contain manifest.json.');
    const manifest = JSON.parse(strFromU8(manifestEntry));
    if (
      manifest.schema !== 'youtopy.project-bundle/1.0'
      || manifest.projectSchema !== PROJECT_SCHEMA_V2
      || typeof manifest.projectSha256 !== 'string'
      || await sha256Text(serializedProject) !== manifest.projectSha256
    ) {
      throw new Error('The project bundle manifest or project checksum is invalid.');
    }
    const payload = JSON.parse(serializedProject);
    if (payload.schema !== PROJECT_SCHEMA_V2 || !Array.isArray(payload.objects)) {
      throw new Error('The project bundle uses an unsupported schema.');
    }
    const references = Array.isArray(payload.assets)
      ? payload.assets as PersistedAssetReference[]
      : [];
    for (const reference of references) {
      const entry = archive[`assets/${reference.assetId}.${reference.extension}`]
        ?? Object.entries(archive).find(([path]) => (
          path.endsWith(`/assets/${reference.assetId}.${reference.extension}`)
        ))?.[1];
      if (!entry) throw new Error(`Project bundle asset is missing: ${reference.filename}.`);
      await this.persistence.putAssetRecord({
        ...reference,
        blob: new Blob([entry], { type: reference.mimeType }),
        savedAt: new Date().toISOString(),
      });
    }
    this.persistenceHydrating = true;
    try {
      if (!this.loadProject(payload)) throw new Error('The project document could not be loaded.');
      await this.restoreImportedAssets(payload);
    } finally {
      this.persistenceHydrating = false;
    }
    await this.saveProjectToLocalStorage(false);
    return this.getCanonicalIntegrity();
  }

  async restoreWelcomeDistrictDefaults() {
    await this.ready;
    this.saveUndoState();
    const payload = this.buildProjectPayload();
    const welcomeIds = new Set([
      ...ENTRY_LOGISTICS_BUILDING_PROGRAM
        .filter((record) => record.districtId === 'entry-commercial')
        .map((record) => entryLogisticsBuildingSelectableId(record.code)),
      WELCOME_POOL_SELECTABLE_ID,
    ]);
    payload.objects = payload.objects.filter((object) => !welcomeIds.has(object.id));
    payload.editor.deletedObjectIds = payload.editor.deletedObjectIds
      .filter((id) => !welcomeIds.has(id));
    this.persistenceHydrating = true;
    try {
      if (!this.loadProject(payload)) throw new Error('Welcome District defaults could not be rebuilt.');
      await this.restoreImportedAssets(payload);
    } finally {
      this.persistenceHydrating = false;
    }
    await this.saveProjectToLocalStorage(false);
    return this.getCanonicalIntegrity();
  }

  async clearPersistedProjectForCurrentBuild() {
    await this.ready;
    if (this.autosaveTimer !== null) {
      window.clearTimeout(this.autosaveTimer);
      this.autosaveTimer = null;
    }
    this.persistenceHydrating = true;
    try {
      await this.persistence.clearProjectDocuments();
      if (!removeLocalStorage(PROJECT_STORAGE_KEY)) {
        throw new Error('Working revisions were cleared, but the legacy copy could not be removed. Enable browser storage before reloading.');
      }
      this.persistenceSnapshot = await this.persistence.getSnapshot();
      this.notifyPersistenceChange();
      return this.persistenceSnapshot;
    } finally {
      this.persistenceHydrating = false;
    }
  }

  getPersistenceSnapshot() {
    return {
      ...this.persistenceSnapshot,
      saveState: (this.activeProjectSaves > 0 ? 'saving'
        : this.autosaveTimer !== null ? 'pending'
        : this.persistenceSnapshot.lastError ? 'error'
        : this.persistenceSnapshot.savedAt ? 'saved' : 'idle') as ProjectPersistenceSnapshot['saveState'],
      missingAssetIds: [
        ...new Set([
          ...this.persistenceSnapshot.missingAssetIds,
          ...this.missingImportedAssetIds,
        ]),
      ],
      legacyBackupAvailable: readLocalStorage(LEGACY_PROJECT_BACKUP_KEY) !== null,
      missingLegacyImportCount: this.legacyMissingImports.length,
    };
  }

  private getCanonicalIntegrity() {
    const entryIds = ENTRY_LOGISTICS_BUILDING_PROGRAM
      .filter((record) => record.districtId === 'entry-commercial')
      .map((record) => entryLogisticsBuildingSelectableId(record.code));
    const logisticsIds = ENTRY_LOGISTICS_BUILDING_PROGRAM
      .filter((record) => record.districtId === 'logistics')
      .map((record) => entryLogisticsBuildingSelectableId(record.code));
    const summarize = (ids: string[]) => ({
      expected: ids.length,
      present: ids.filter((id) => this.objectGroups.has(id)).length,
      userHiddenIds: ids.filter((id) => this.objectVisibilityIntent.get(id) === 'hidden'),
      effectivelyVisibleIds: ids.filter((id) => {
        const group = this.objectGroups.get(id);
        return group ? isEffectivelyVisible(group) : false;
      }),
    });
    const pool = this.objectGroups.get(WELCOME_POOL_SELECTABLE_ID);
    return {
      entry: summarize(entryIds),
      logistics: summarize(logisticsIds),
      welcomePool: {
        expected: true,
        present: Boolean(pool),
        visibilityIntent: this.objectVisibilityIntent.get(WELCOME_POOL_SELECTABLE_ID) ?? null,
        effectivelyVisible: pool ? isEffectivelyVisible(pool) : false,
      },
    };
  }

  /**
   * Compact automation/accessibility state. Deep authored district metadata
   * remains available through getTextSnapshot(), while the public game-text
   * contract stays bounded and avoids a full scene traversal every call.
   */
  getRenderTextSnapshot() {
    if (this.isSyntheticShoreActive()) return {
      application: 'YouTopy Synthetic Shore',
      mode: 'synthetic-shore',
      coordinateSystem: '+X right, +Y up, ocean toward -Z; 1 unit = 1 metre',
      syntheticShore: this.getSyntheticShoreSnapshot(),
      performance: { drawCalls: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles, islandUpdatePaused: true },
    };
    const startedAt = performance.now();
    // Automation can poll render_game_to_text several times in the same frame.
    // Building the complete per-package snapshot for each poll needlessly repeats
    // batch-occupancy scans, so reuse it briefly while keeping state observably
    // fresh for assistive technology and test clients.
    const snapshotNow = performance.now();
    if (!this.renderTextStreamingSnapshotCache
      || snapshotNow >= this.renderTextStreamingSnapshotCache.expiresAt) {
      this.renderTextStreamingSnapshotCache = {
        snapshot: this.worldStreaming.getSnapshot(),
        expiresAt: snapshotNow + 75,
      };
    }
    const streaming = this.renderTextStreamingSnapshotCache.snapshot;
    const selected = this.getSelectedDefinition();
    const selectedObject = selected ? this.objectGroups.get(selected.id) : null;
    const selectedPackageId = this.worldStreaming.findPackageId(selectedObject);
    const selectedOmics = selectedPackageId === 'omics-labs'
      ? this.objectGroups.get('omics-labs')?.userData.omicsLabsDistrict
      : null;
    const selectedComputationalBiology = selectedPackageId === 'computational-biology-labs'
      ? this.objectGroups.get('computational-biology-labs')?.userData.computationalBiologyLabsDistrict
      : null;
    const selectedRobotics = selectedPackageId === 'robotics-labs'
      ? this.objectGroups.get('robotics-labs')?.userData.roboticsLabsDistrict
      : null;
    const selectedElectronics = selectedPackageId === 'electronics-microelectronics-labs'
      ? this.objectGroups.get('electronics-microelectronics-labs')?.userData.electronicsLabsDistrict
      : null;
    const selectedScientificArt = selectedPackageId === 'scientific-art-labs'
      ? this.objectGroups.get('scientific-art-labs')?.userData.scientificArtLabsDistrict
      : null;
    const selectedMarketing = selectedPackageId === 'marketing'
      ? this.objectGroups.get('marketing')?.userData.marketingDistrict
      : null;
    const selectedEntertainment = selectedPackageId === 'luxury-entertainment'
      ? this.objectGroups.get('luxury-entertainment')?.userData.entertainmentDistrict
      : null;
    const selectedFinancialFunding = selectedPackageId === 'financial-funding'
      ? this.objectGroups.get('financial-funding')?.userData.financialFundingDistrict
      : null;
    const selectedCorporateCore = selectedPackageId === 'corporate-core'
      ? this.objectGroups.get('corporate-core')?.userData.corporateCoreDistrict
      : null;
    const selectedAstronomyAstrobiology = selectedPackageId === 'astronomy-astrobiology-labs'
      ? this.objectGroups.get('astronomy-astrobiology-labs')?.userData.astronomyAstrobiologyLabsDistrict
      : null;
    const selectedMaterialsScience = selectedPackageId === 'materials-science-lab'
      ? this.objectGroups.get('materials-science-lab')?.userData.materialsScienceLabsDistrict
      : null;
    const selectedEnvironmentalScience = selectedPackageId === 'environmental-science-labs'
      ? this.objectGroups.get('environmental-science-labs')?.userData.environmentalScienceLabsDistrict
      : null;
    const selectedToxicology = selectedPackageId === 'toxicology-labs'
      ? this.objectGroups.get('toxicology-labs')?.userData.toxicologyLabsDistrict
      : null;
    const selectedIndustrialDistrict = selectedPackageId === 'industrial-labs'
      ? this.objectGroups.get('industrial-labs')?.userData.industrialDistrict
      : null;
    const selectedResidentialScientists = selectedPackageId === 'scientist-residential'
      ? this.objectGroups.get('scientist-residential')?.userData.residentialScientistsDistrict
      : null;
    const selectedEverHour = selectedPackageId === 'even-hour-hotel'
      ? this.objectGroups.get('even-hour-hotel')?.userData.everHourDistrict
      : null;
    const districtRoadNetworks = districts.map((definition) => ({
      id: definition.id,
      network: this.objectGroups.get(definition.id)?.userData.districtRoadNetwork as {
        routeCount?: number;
        connectorCount?: number;
        ringConnectorCount?: number;
        connectedRingIds?: readonly string[];
        routes?: readonly unknown[];
      } | undefined,
    }));
    const roadNetworkRouteCount = districtRoadNetworks.reduce((sum, record) => (
      sum + Number(record.network?.routeCount ?? record.network?.routes?.length ?? 0)
    ), 0);
    const roadNetworkConnectorCount = districtRoadNetworks.reduce((sum, record) => (
      sum + Number(record.network?.connectorCount ?? record.network?.ringConnectorCount ?? 0)
    ), 0);
    const roadNetworkConnectedDistricts = districtRoadNetworks.filter((record) => (
      Number(record.network?.routeCount ?? record.network?.routes?.length ?? 0) > 0
      && (
        Number(record.network?.ringConnectorCount ?? record.network?.connectorCount ?? 0) > 0
        || (record.network?.connectedRingIds?.length ?? 0) > 0
        || record.id === 'academic-libraries-theoretical-labs'
        || record.id === 'entry-commercial'
        || record.id === 'logistics'
      )
    )).length;
    const relevantPackageIds = new Set<string>([
      ...(selectedPackageId ? [selectedPackageId] : []),
      ...(streaming.fullIslandDetailProgress.currentPackageId ? [streaming.fullIslandDetailProgress.currentPackageId] : []),
      ...streaming.fullIslandDetailProgress.failedPackageIds,
    ]);
    const relevantPackages = streaming.packages
      .filter((pkg) => relevantPackageIds.has(pkg.id)
        || pkg.lifecyclePhase === 'building'
        || pkg.lifecyclePhase === 'warming-gpu'
        || pkg.lifecyclePhase === 'error')
      .map((pkg) => ({
        id: pkg.id,
        phase: pkg.lifecyclePhase,
        progress: Number(pkg.loadProgress.toFixed(3)),
        visualLevel: pkg.visualLevel,
        detailResident: pkg.detailResident,
        priority: pkg.priorityReason,
        error: pkg.error ?? null,
      }));
    const walk = this.walkController.getSnapshot();
    const gpuMemoryLowerBound = streaming.gpuBatching.estimatedGeometryBytes
      + streaming.gpuBatching.estimatedTextureBytes;
    return {
      application: 'YouTopy Lab Island spatial editor',
      loading: this.getLoadingSnapshot(),
      coordinateSystem: 'origin at central megabuilding; +X east, +Y up, +Z south; 1 world unit = 10 metres',
      mode: this.mode,
      atmosphere: {
        timeOfDay: this.activeTimeOfDay,
        weather: this.activeWeather,
        season: this.activeSeason,
        corporateCorePlazaLightStrength: this.corporateCorePlazaLightStrength,
        graphicsQuality: this.graphicsQuality,
      },
      performance: {
        targetFps: streaming.fullIslandDetailRequested && this.graphicsQuality === 'medium' ? 60 : 30,
        effectivePixelRatio: Number(this.effectivePixelRatio.toFixed(2)),
        frameP50Ms: Number(this.frameTimeP50.toFixed(2)),
        frameP95Ms: Number(this.frameTimeP95.toFixed(2)),
        cpuUpdateP95Ms: Number(this.cpuUpdateP95.toFixed(2)),
        cpuRenderP95Ms: Number(this.cpuRenderP95.toFixed(2)),
        gpuP95Ms: Number(this.gpuFrameP95.toFixed(2)),
        bottleneck: this.renderBottleneck,
        calls: this.renderer.info.render.calls,
        triangles: this.renderer.info.render.triangles,
        geometries: this.renderer.info.memory.geometries,
        textures: this.renderer.info.memory.textures,
        shaderPrograms: this.renderer.info.programs?.length ?? 0,
        activeAnimationNodes: this.activeAnimationCount,
        hoverPickP95Ms: Number(this.hoverPickP95.toFixed(2)),
        gpuMemoryLowerBoundBytes: gpuMemoryLowerBound,
        warning: this.fullIslandPerformanceWarning,
      },
      renderer: {
        name: this.rendererName,
        backend: this.renderer.capabilities.isWebGL2 ? 'WebGL 2' : 'WebGL 1',
        batching: streaming.gpuBatching.backend,
        reverseDepthBuffer: this.renderer.capabilities.reverseDepthBuffer,
        gpuTimerAvailable: Boolean(this.gpuTimerExtension),
        transmissionPassActive: this.fullIslandTransmissionPassActive,
        mediumFullMaterialTier: {
          active: this.mediumFullMaterialTierActive,
          runtimeMeshCount: this.mediumFullMaterialAssignments.size,
          canonicalMaterialCount: this.mediumFullCanonicalMaterials.size,
          skippedCustomPhysicalMaterials: this.mediumFullMaterialTierSkippedCustom,
        },
        recoveryPhase: this.webglRecoveryPhase,
      },
      streaming: {
        detailPolicy: streaming.detailPolicy,
        editIsolationActive: streaming.editIsolationActive,
        editIsolationPackageId: streaming.editIsolationPackageId,
        editIsolationHiddenPackageCount: streaming.editIsolationHiddenPackageCount,
        editWedgeVisible: this.editDistrictContextRoot.visible,
        editWedgePackageId: this.editDistrictContextRoot.userData.packageId ?? null,
        requested: streaming.fullIslandDetailRequested,
        ready: streaming.fullIslandDetailReady,
        progress: streaming.fullIslandDetailProgress,
        visibleReadiness: streaming.visiblePackageReadiness,
        residentPackages: streaming.residentPackageCount,
        loadedPackages: streaming.loadedPackageCount,
        effectiveCacheCapacity: streaming.effectiveCacheCapacity,
        proxies: streaming.proxyPackageCount,
        batches: streaming.gpuBatching.batchCount,
        batchedSources: streaming.gpuBatching.batchedSourceCount,
        liveRenderObjects: streaming.liveRenderObjectCount,
        batchOccupancy: streaming.batchOccupancy,
        microdetail: streaming.microdetail,
        relevantPackages,
      },
      counts: {
        districts: districts.length,
        biomes: biomes.length,
        authoredBuildings: Array.from(this.definitions.values()).filter((definition) => (
          definition.category === 'academic-building'
          || definition.category === 'entry-logistics-building'
          || definition.category === 'authored-exterior-building'
        )).length,
        selectableDefinitions: this.definitions.size,
      },
      roadNetwork: {
        hierarchy: 'district streets -> ring arterials -> delimiter spokes',
        arterialRingCount: Number(this.transitNetworkRoot.userData.masterplan?.districtRingRoadCount ?? 5),
        arterialSpokeCount: Number(this.transitNetworkRoot.userData.masterplan?.radialRoadRayCount ?? 6),
        districtNetworkCount: districtRoadNetworks.filter((record) => Boolean(record.network)).length,
        connectedDistrictCount: roadNetworkConnectedDistricts,
        routeCount: roadNetworkRouteCount,
        connectorCount: roadNetworkConnectorCount,
        planHlodVisible: true,
      },
      selected: selected ? {
        id: selected.id,
        name: selected.name,
        category: selected.category,
        packageId: selectedPackageId,
        state: this.getObjectState(selected.id),
      } : null,
      environmentProfile: this.getEnvironmentSnapshot(),
      camera: {
        ...perspectiveLensSnapshot(this.camera),
        position: this.camera.position.toArray().map((value) => Number(value.toFixed(2))),
        target: this.controls.target.toArray().map((value) => Number(value.toFixed(2))),
      },
      walk: {
        active: walk.active,
        grounded: walk.grounded,
        positionWorld: walk.positionWorld,
        speedKilometresPerHour: walk.speedKilometresPerHour,
        collisionSpatialIndex: walk.collisionSpatialIndex,
      },
      academicDistrict: {
        interiorAvailable: false,
        cerebrumExternum: { available: false, phase: 'removed', mounted: false },
      },
      omicsLabsDistrict: selectedOmics ? {
        buildingCount: selectedOmics.buildingCount,
        scientificSequence: selectedOmics.scientificSequence,
        circulation: selectedOmics.circulation,
        signatureSystems: selectedOmics.signatureSystems,
      } : null,
      computationalBiologyLabsDistrict: selectedComputationalBiology ? {
        buildingCount: selectedComputationalBiology.buildingCount,
        circulation: selectedComputationalBiology.circulation,
        signatureSystems: selectedComputationalBiology.signatureSystems,
      } : null,
      roboticsLabsDistrict: selectedRobotics ? {
        buildingCount: selectedRobotics.buildingCount,
        circulation: selectedRobotics.circulation,
        signatureSystems: selectedRobotics.signatureSystems,
        operationalRule: selectedRobotics.operationalRule,
      } : null,
      electronicsLabsDistrict: selectedElectronics ? {
        buildingCount: selectedElectronics.buildingCount,
        technologicalProgression: selectedElectronics.technologicalProgression,
        circulation: selectedElectronics.circulation,
        signatureSystems: selectedElectronics.signatureSystems,
        lightingProtocol: selectedElectronics.lightingProtocol,
      } : null,
      scientificArtLabsDistrict: selectedScientificArt ? {
        buildingCount: selectedScientificArt.buildingCount,
        translationRole: selectedScientificArt.translationRole,
        circulation: selectedScientificArt.circulation,
        signatureSystems: selectedScientificArt.signatureSystems,
        integratedMediaRule: selectedScientificArt.integratedMediaRule,
      } : null,
      marketingDistrict: selectedMarketing ? {
        buildingCount: selectedMarketing.buildingCount,
        translationRole: selectedMarketing.translationRole,
        circulation: selectedMarketing.circulation,
        signatureSystems: selectedMarketing.signatureSystems,
        integratedMediaRule: selectedMarketing.integratedMediaRule,
      } : null,
      entertainmentDistrict: selectedEntertainment ? {
        buildingCount: selectedEntertainment.buildingCount,
        zones: selectedEntertainment.zones,
        circulation: selectedEntertainment.circulation,
        signatureSystems: selectedEntertainment.signatureSystems,
        lightingProtocol: selectedEntertainment.lightingProtocol,
        acousticProtocol: selectedEntertainment.acousticProtocol,
      } : null,
      financialFundingDistrict: selectedFinancialFunding ? {
        buildingCount: selectedFinancialFunding.buildingCount,
        zones: selectedFinancialFunding.zones,
        circulation: selectedFinancialFunding.circulation,
        signatureSystems: selectedFinancialFunding.signatureSystems,
        lightingProtocol: selectedFinancialFunding.lightingProtocol,
        architecturalIntent: selectedFinancialFunding.architecturalIntent,
      } : null,
      corporateCoreDistrict: selectedCorporateCore ? {
        buildingCount: selectedCorporateCore.buildingCount,
        clockwiseOrder: selectedCorporateCore.clockwiseOrder,
        circulation: selectedCorporateCore.circulation,
        signatureSystems: selectedCorporateCore.signatureSystems,
        neonHierarchy: selectedCorporateCore.neonHierarchy,
        architecturalIntent: selectedCorporateCore.architecturalIntent,
        centralBuildingPreserved: selectedCorporateCore.centralBuildingPreserved,
      } : null,
      astronomyAstrobiologyLabsDistrict: selectedAstronomyAstrobiology ? {
        buildingCount: selectedAstronomyAstrobiology.buildingCount,
        circulation: selectedAstronomyAstrobiology.circulation,
        darkSkyProtocol: selectedAstronomyAstrobiology.darkSkyProtocol,
        signatureSystems: selectedAstronomyAstrobiology.signatureSystems,
      } : null,
      materialsScienceLabsDistrict: selectedMaterialsScience ? {
        buildingCount: selectedMaterialsScience.buildingCount,
        circulation: selectedMaterialsScience.circulation,
        zones: selectedMaterialsScience.zones,
        signatureSystems: selectedMaterialsScience.signatureSystems,
      } : null,
      environmentalScienceLabsDistrict: selectedEnvironmentalScience ? {
        buildingCount: selectedEnvironmentalScience.buildingCount,
        scientificSequence: selectedEnvironmentalScience.scientificSequence,
        circulation: selectedEnvironmentalScience.circulation,
        landscapes: selectedEnvironmentalScience.landscapes,
        signatureSystems: selectedEnvironmentalScience.signatureSystems,
        darkSkyProtocol: selectedEnvironmentalScience.darkSkyProtocol,
      } : null,
      toxicologyLabsDistrict: selectedToxicology ? {
        buildingCount: selectedToxicology.buildingCount,
        scientificSequence: selectedToxicology.scientificSequence,
        functionalSequence: selectedToxicology.functionalSequence,
        circulation: selectedToxicology.circulation,
        signatureSystems: selectedToxicology.signatureSystems,
        lightingProtocol: selectedToxicology.lightingProtocol,
      } : null,
      residentialScientistsDistrict: selectedResidentialScientists ? {
        buildingCount: selectedResidentialScientists.buildingCount,
        circulation: selectedResidentialScientists.circulation,
        parks: selectedResidentialScientists.parks,
        coveredWalkTypes: selectedResidentialScientists.coveredWalkTypes,
        operatingRule: selectedResidentialScientists.operatingRule,
      } : null,
      everHourDistrict: selectedEverHour ? {
        buildingCount: selectedEverHour.buildingCount,
        circulation: selectedEverHour.circulation,
        parks: selectedEverHour.parks,
        coveredWalkTypes: selectedEverHour.coveredWalkTypes,
        operatingRule: selectedEverHour.operatingRule,
      } : null,
      industrialDistrict: selectedIndustrialDistrict ? {
        buildingCount: selectedIndustrialDistrict.buildingCount,
        preservedLegacyBuildingCount: selectedIndustrialDistrict.preservedLegacyBuildingCount,
        facilities: selectedIndustrialDistrict.facilities,
        circulation: selectedIndustrialDistrict.circulation,
        zones: selectedIndustrialDistrict.zones,
        signatureSystems: selectedIndustrialDistrict.signatureSystems,
        legacyAnnex: selectedIndustrialDistrict.legacyAnnex,
      } : null,
      preparationMs: Number((performance.now() - startedAt).toFixed(3)),
    };
  }

  getTextSnapshot() {
    const sceneStatistics = this.getSceneStatistics();
    const selected = this.getSelectedDefinition();
    const selectedGroup = selected ? this.objectGroups.get(selected.id) : undefined;
    const industrialDistrict = this.objectGroups.get('industrial-labs')?.userData.industrialDistrict ?? null;
    const securityDistrict = this.objectGroups.get('security')?.userData.securityDistrict ?? null;
    const secretLabsDistrict = this.objectGroups.get('secret-labs')?.userData.secretLabsDistrict ?? null;
    const medicalLabsDistrict = this.objectGroups.get('medical-labs')?.userData.medicalLabsDistrict ?? null;
    const pharmacologyDistrict = this.objectGroups.get('pharmacology-labs')?.userData.pharmacologyDistrict ?? null;
    const microbiologyDistrict = this.objectGroups.get('microbiology-labs')?.userData.microbiologyDistrict ?? null;
    const molecularBiologyDistrict = this.objectGroups.get('molecular-biology-labs')?.userData.molecularBiologyDistrict ?? null;
    const bioanalyticsLabsDistrict = this.objectGroups.get('bioanalytics-lab')?.userData.bioanalyticsLabsDistrict ?? null;
    const forensicCyberforensicDistrict = this.objectGroups.get('forensic-cyberforensic-lab')?.userData.forensicCyberforensicDistrict ?? null;
    const genomicsLabsDistrict = this.objectGroups.get('genomics-labs')?.userData.genomicsLabsDistrict ?? null;
    const proteomicsLabsDistrict = this.objectGroups.get('proteomics-labs')?.userData.proteomicsLabsDistrict ?? null;
    const omicsLabsDistrict = this.objectGroups.get('omics-labs')?.userData.omicsLabsDistrict ?? null;
    const computationalBiologyLabsDistrict = this.objectGroups.get('computational-biology-labs')?.userData.computationalBiologyLabsDistrict ?? null;
    const roboticsLabsDistrict = this.objectGroups.get('robotics-labs')?.userData.roboticsLabsDistrict ?? null;
    const electronicsLabsDistrict = this.objectGroups.get('electronics-microelectronics-labs')?.userData.electronicsLabsDistrict ?? null;
    const scientificArtLabsDistrict = this.objectGroups.get('scientific-art-labs')?.userData.scientificArtLabsDistrict ?? null;
    const marketingDistrict = this.objectGroups.get('marketing')?.userData.marketingDistrict ?? null;
    const entertainmentDistrict = this.objectGroups.get('luxury-entertainment')?.userData.entertainmentDistrict ?? null;
    const financialFundingDistrict = this.objectGroups.get('financial-funding')?.userData.financialFundingDistrict ?? null;
    const corporateCoreDistrict = this.objectGroups.get('corporate-core')?.userData.corporateCoreDistrict ?? null;
    const biochemistryLabsDistrict = this.objectGroups.get('biochemistry-labs')?.userData.biochemistryLabsDistrict ?? null;
    const organicChemistryLabsDistrict = this.objectGroups.get('organic-chemistry-labs')?.userData.organicChemistryLabsDistrict ?? null;
    const inorganicChemistryLabsDistrict = this.objectGroups.get('inorganic-chemistry')?.userData.inorganicChemistryLabsDistrict ?? null;
    const particlePhysicsLabsDistrict = this.objectGroups.get('particle-physics-labs')?.userData.particlePhysicsLabsDistrict ?? null;
    const astronomyAstrobiologyLabsDistrict = this.objectGroups.get('astronomy-astrobiology-labs')?.userData.astronomyAstrobiologyLabsDistrict ?? null;
    const materialsScienceLabsDistrict = this.objectGroups.get('materials-science-lab')?.userData.materialsScienceLabsDistrict ?? null;
    const environmentalScienceLabsDistrict = this.objectGroups.get('environmental-science-labs')?.userData.environmentalScienceLabsDistrict ?? null;
    const toxicologyLabsDistrict = this.objectGroups.get('toxicology-labs')?.userData.toxicologyLabsDistrict ?? null;
    const residentialScientistsDistrict = this.objectGroups.get('scientist-residential')?.userData.residentialScientistsDistrict ?? null;
    const everHourDistrict = this.objectGroups.get('even-hour-hotel')?.userData.everHourDistrict ?? null;
    const entryDistrict = this.objectGroups.get('entry-commercial')?.userData.entryLogisticsProgram ?? null;
    const logisticsDistrict = this.objectGroups.get('logistics')?.userData.entryLogisticsProgram ?? null;
    const academicGroup = this.objectGroups.get('academic-libraries-theoretical-labs');
    let cellViolations = 0;
    const boundedDistricts = districts.filter((definition) => Boolean(this.objectGroups.get(definition.id)?.userData.districtCell)).length;
    const populatedDistricts = districts.filter((definition) => {
      const population = this.objectGroups.get(definition.id)?.userData.population;
      return Number(population?.realizedFacilityCount) >= 1 && Number(population?.realizedObjectCount) >= 2;
    }).length;
    const distinctDistricts = districts.filter((definition) => this.objectGroups.get(definition.id)?.userData.population?.distinct === true).length;
    districts.forEach((definition) => {
      const group = this.objectGroups.get(definition.id);
      group?.traverse((child) => {
        const anchor = child.userData.sectorAnchor;
        if (!anchor) return;
        if (
          Number(anchor.normalizedRadial) < -0.0001
          || Number(anchor.normalizedRadial) > 1.0001
          || Number(anchor.normalizedAngular) < -0.0001
          || Number(anchor.normalizedAngular) > 1.0001
        ) cellViolations += 1;
      });
    });
    const filledBiomeDomes = biomes.filter((definition) => this.objectGroups.get(definition.id)?.userData.biomeEcologyPlan?.filled === true).length;
    const visibleLabels = Array.from(this.labels.values()).filter(
      (label) => !(label.anchor.element as HTMLElement).classList.contains('label-suppressed'),
    );
    const userHiddenIds = Array.from(this.objectVisibilityIntent.entries())
      .filter(([, intent]) => intent === 'hidden')
      .map(([id]) => id);
    const runtimeHiddenIds = Array.from(this.objectGroups.entries())
      .filter(([id, group]) => (
        this.objectVisibilityIntent.get(id) !== 'hidden'
        && !isEffectivelyVisible(group)
      ))
      .map(([id]) => id);
    const currentInteriorBuildingId = this.getCurrentInteriorBuildingId();
    return {
      application: 'YouTopy Lab Island spatial editor',
      syntheticShore: this.getSyntheticShoreSnapshot(),
      contentAuthority: 'web-sandbox; Unreal Editor owns production content',
      coordinateSystem: 'origin at central megabuilding; +X east, +Y up, +Z south; 1 unit = 10 metres',
      mode: this.mode,
      environment: this.isDaylight() ? 'daylight' : 'blue-hour',
      atmosphere: {
        timeOfDay: this.activeTimeOfDay,
        weather: this.activeWeather,
        season: this.activeSeason,
        corporateCorePlazaLightStrength: this.corporateCorePlazaLightStrength,
        graphicsQuality: this.graphicsQuality,
        effectivePixelRatio: Number(this.effectivePixelRatio.toFixed(2)),
        frameTimeMs: {
          p50: Number(this.frameTimeP50.toFixed(2)),
          p95: Number(this.frameTimeP95.toFixed(2)),
          above50Percent: Number(this.framesAbove50Percent.toFixed(2)),
        },
        activeAnimationNodes: this.activeAnimationCount,
        audioMuted: this.academicAudio.isMuted(),
        debugMode: this.debugMode,
      },
      performance: {
        visibleMeshes: sceneStatistics.visibleMeshes,
        rendererGeometries: this.renderer.info.memory.geometries,
        visibleTriangles: sceneStatistics.triangles,
        drawCalls: sceneStatistics.drawCalls,
        effectivePixelRatio: sceneStatistics.effectivePixelRatio,
        frameTimeMs: sceneStatistics.frameTimeMs,
        activeAnimationNodes: sceneStatistics.activeAnimationNodes,
        loadedPackageCount: sceneStatistics.streaming.loadedPackageCount,
        residentPackageCount: sceneStatistics.streaming.residentPackageCount,
        cacheCapacity: sceneStatistics.streaming.cacheCapacity,
        activeDetailLimit: sceneStatistics.streaming.activeDetailLimit,
      },
      runtimePolicies: {
        objectInteractionsEnabled: OBJECT_INTERACTIONS_ENABLED,
        interiorRendering: 'walk-inside-building-only',
        isolatedWalkInteriorActive: Boolean(this.isolatedRuntimeWalkInterior),
        isolatedWalkInteriorName: this.isolatedRuntimeWalkInterior?.name ?? null,
        isolatedExteriorObjectCount: this.runtimeWalkInteriorIsolation.size,
        editDistrictIsolationActive: Boolean(this.editIsolatedPackageId),
        editDistrictIsolationPackageId: this.editIsolatedPackageId,
        editDistrictIsolationHiddenGlobalObjectCount: this.editDistrictIsolation.size,
        exteriorProjectionCount: this.isolatedRuntimeWalkInterior
          ? Array.from((() => {
            const projections: THREE.Object3D[] = [];
            this.isolatedRuntimeWalkInterior?.traverse((object) => {
              if (object.userData.exteriorWindowProjection === true) projections.push(object);
            });
            return projections;
          })()).length
          : 0,
        authoredInteriorGroups: this.authoredRuntimeInteriors.length,
        visibleAuthoredInteriorGroups: this.authoredRuntimeInteriors.filter((interior) => (
          isEffectivelyVisible(interior)
        )).length,
        cerebrumInteriorRendered: Boolean(
          this.getCerebrumLibraryRoot()
          && isEffectivelyVisible(this.getCerebrumLibraryRoot()!),
        ),
        visibilityFormula: 'exists × user-intent × layer × mode × streaming × isolation',
        activeViewPolicy: currentInteriorBuildingId
          ? `${this.mode}-interior`
          : `${this.mode}-exterior`,
        userHiddenIds,
        runtimeHiddenCount: runtimeHiddenIds.length,
      },
      persistence: this.getPersistenceSnapshot(),
      canonicalIntegrity: this.getCanonicalIntegrity(),
      masterplan: {
        worldExpansion: WORLD_EXPANSION,
        entryLogisticsLayoutRevision: ENTRY_LOGISTICS_LAYOUT_REVISION,
        specializedDistrictLayoutRevision: SPECIALIZED_DISTRICT_LAYOUT_REVISION,
        islandRadiusWorldUnits: ISLAND_RADIUS,
        islandRadiusMetres: ISLAND_RADIUS * 10,
      },
      streaming: this.getStreamingSnapshot(),
      counts: {
        districts: districts.length,
        biomes: biomes.length,
        importedAssets: this.importedRoot.children.length,
        editorAssets: Array.from(this.definitions.values()).filter((definition) => definition.category === 'editor').length,
        authoredInteriors: this.authoredInteriorByBuildingId.size,
        generatedInteriorFallbacks: this.interiorGroups.size,
        authoredInteriorComponents: Array.from(this.definitions.values()).filter(
          (definition) => definition.category === 'authored-interior',
        ).length,
      },
      planning: {
        boundedDistricts,
        populatedDistricts,
        distinctDistricts,
        filledBiomeDomes,
        cellViolations,
      },
      edit: {
        workspace: this.editWorkspace,
        districtIsolationActive: Boolean(this.editIsolatedPackageId),
        isolatedPackageId: this.editIsolatedPackageId,
        hiddenGlobalObjectCount: this.editDistrictIsolation.size,
        wedgeContextVisible: this.editDistrictContextRoot.visible,
        wedgeContextPackageId: this.editDistrictContextRoot.userData.packageId ?? null,
        wedgeContext: this.editDistrictContextRoot.visible ? {
          innerRadius: this.editDistrictContextRoot.userData.innerRadius,
          outerRadius: this.editDistrictContextRoot.userData.outerRadius,
          startAngle: this.editDistrictContextRoot.userData.startAngle,
          endAngle: this.editDistrictContextRoot.userData.endAngle,
          boundaryModel: this.editDistrictContextRoot.userData.boundaryModel,
        } : null,
        activeInteriorBuildingId: this.activeInteriorBuildingId,
        activeInteriorType: this.activeInteriorBuildingId
          ? (this.authoredInteriorByBuildingId.has(this.activeInteriorBuildingId) ? 'authored' : 'generated-fallback')
          : null,
        activeAuthoredComponentIds: this.activeInteriorBuildingId
          ? Array.from(this.authoredInteriorComponentIds.get(this.activeInteriorBuildingId) ?? [])
          : [],
        availableAssets: this.getAssetCatalog().map((item) => item.id),
      },
      importPlacement: this.getImportPlacementState(),
      industrialDistrict,
      securityDistrict,
      secretLabsDistrict,
      medicalLabsDistrict,
      pharmacologyDistrict,
      microbiologyDistrict,
      molecularBiologyDistrict,
      bioanalyticsLabsDistrict,
      forensicCyberforensicDistrict,
      genomicsLabsDistrict,
      proteomicsLabsDistrict,
      omicsLabsDistrict,
      computationalBiologyLabsDistrict,
      roboticsLabsDistrict,
      electronicsLabsDistrict,
      scientificArtLabsDistrict,
      marketingDistrict,
      entertainmentDistrict,
      financialFundingDistrict,
      corporateCoreDistrict,
      biochemistryLabsDistrict,
      organicChemistryLabsDistrict,
      inorganicChemistryLabsDistrict,
      particlePhysicsLabsDistrict,
      astronomyAstrobiologyLabsDistrict,
      materialsScienceLabsDistrict,
      environmentalScienceLabsDistrict,
      toxicologyLabsDistrict,
      residentialScientistsDistrict,
      everHourDistrict,
      entryDistrict,
      logisticsDistrict,
      academicDistrict: academicGroup ? {
        precinct: academicGroup.userData.academicPrecinct ?? null,
        componentHierarchy: academicGroup.userData.academicComponentHierarchy ?? null,
        materials: academicGroup.userData.academicMaterialsProcedural ?? [],
        optimization: academicGroup.userData.academicOptimization ?? null,
        treePopulation: academicGroup.userData.academicTreePopulation ?? null,
        pathNetwork: academicGroup.userData.academicPathNetwork ?? null,
        canal: academicGroup.userData.academicCanal ?? null,
        fountain: (() => {
          const fountain = academicGroup.getObjectByName(ACADEMIC_FOUNTAIN_ROOT_NAME);
          return fountain ? {
            mounted: fountain.parent !== null && fountain.userData.fountainMounted === true,
            visible: fountain.visible && fountain.parent?.visible !== false,
            rootName: fountain.name,
            version: Number(fountain.userData.fountainVersion ?? 0),
            worldPosition: fountain.getWorldPosition(new THREE.Vector3()).toArray().map((value) => Number(value.toFixed(3))),
            parentCourt: fountain.parent?.name ?? null,
            childCount: fountain.children.length,
            debugStats: fountain.userData.fountainDebugStats ?? null,
            metadata: fountain.userData.academicFountain ?? null,
            state: getAcademicFountainState(fountain),
            nearby: this.isAcademicFountainNearby(),
          } : null;
        })(),
        interiorAvailable: false,
        cerebrumExternum: {
          available: false,
          phase: 'removed',
          mounted: false,
        },
        gateOpen: academicGroup.userData.academicGateOpen === true,
        vintageBenchCount: Number(
          academicGroup.getObjectByName('academic-libraries-theoretical-labs__ACADEMIC_ZONE__VINTAGE_CAMPUS_BENCHES')
            ?.userData.academicVintageBenchCount ?? 0,
        ),
        readingLightsOn: academicGroup.userData.academicReadingLightsOn !== false,
        ashcroftNightLightsOn: academicGroup.userData.ashcroftNightLightsOn === true,
        chapelBellRings: Number(academicGroup.userData.chapelBellRings ?? 0),
        activeHotspot: this.getActiveAcademicHotspot(),
      } : null,
      selected: selected
        ? {
            id: selected.id,
            name: selected.name,
            label: sceneLabel(selected),
            description: selected.description,
            ...(selected.category === 'academic-building' && typeof selected.inscription === 'string'
              ? { inscription: selected.inscription, referenceStyle: selectedGroup?.userData.ashcroftReferenceStyle ?? null }
              : {}),
            category: selected.category,
            state: this.getObjectState(selected.id),
            districtCell: selectedGroup?.userData.districtCell ?? null,
            population: selectedGroup?.userData.population ?? null,
            biomeEcologyPlan: selectedGroup?.userData.biomeEcologyPlan ?? null,
          }
        : null,
      visibleLabels: visibleLabels.map((label) => sceneLabel(label.definition)),
      environmentProfile: this.getEnvironmentSnapshot(),
      camera: {
        ...perspectiveLensSnapshot(this.camera),
        position: this.camera.position.toArray().map((value) => Number(value.toFixed(2))),
        target: this.controls.target.toArray().map((value) => Number(value.toFixed(2))),
      },
      walk: {
        ...this.walkController.getSnapshot(),
        nearbyDistricts: Array.from(this.objectGroups.entries())
          .filter(([, group]) => group.getWorldPosition(new THREE.Vector3()).distanceTo(this.camera.position) <= 12)
          .map(([id]) => this.definitions.get(id)?.name)
          .filter((name): name is string => Boolean(name)),
      },
    };
  }

  activateWalkLook() {
    this.walkController.requestPointerLock();
  }

  setWalkIntent(x: number, z: number, sprint = false) {
    this.walkController.setMoveIntent(x, z, sprint);
  }

  setWalkSpeedKilometresPerHour(kilometresPerHour: number) {
    return this.walkController.setWalkSpeedKilometresPerHour(kilometresPerHour);
  }

  getWalkSpeedKilometresPerHour() {
    return this.walkController.getWalkSpeedKilometresPerHour();
  }

  setWalkTurbo(enabled: boolean) {
    this.walkController.setTurboEnabled(enabled);
  }

  toggleWalkTurbo() {
    return this.walkController.toggleTurbo();
  }

  getWalkTurboEnabled() {
    return this.walkController.isTurboEnabled();
  }

  advanceTime(milliseconds: number) {
    const steps = Math.max(1, Math.round(milliseconds / (1000 / 60)));
    for (let index = 0; index < steps; index += 1) {
      this.elapsed += 1 / 60;
      this.update(1 / 60);
    }
    this.render();
  }

  dispose() {
    this.disposed = true;
    const cancellation = new DOMException('Island disposed during preparation', 'AbortError');
    this.constructionAbort.abort(cancellation);
    this.rejectReady(cancellation);
    this.packageConstructionWaiters.forEach((waiters) => waiters.forEach((waiter) => waiter.reject(cancellation)));
    this.packageConstructionWaiters.clear();
    this.exitSyntheticShore();
    if (this.autosaveTimer !== null) {
      window.clearTimeout(this.autosaveTimer);
      this.autosaveTimer = null;
    }
    this.renderer.setAnimationLoop(null);
    this.cancelScheduledCerebrumLoad?.();
    this.cancelScheduledCerebrumLoad = null;
    this.restoreAcademicExteriorAfterInterior();
    this.restoreExteriorHighDetailRoots();
    this.restoreEditDistrictIsolation();
    const fountain = this.getAcademicFountainRoot();
    if (fountain) disposeAcademicFountain(fountain);
    const library = this.getCerebrumLibraryRoot();
    if (library) disposeCerebrumLibrary(library);
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.removeEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.removeEventListener('dblclick', this.onDoubleClick);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onWebglContextLost, false);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onWebglContextRestored, false);
    document.removeEventListener('visibilitychange', this.onDocumentVisibilityChange);
    if (this.hoverPickFrame !== null) cancelAnimationFrame(this.hoverPickFrame);
    this.hoverPickFrame = null;
    const gl = this.gl as WebGL2RenderingContext;
    this.pendingGpuTimerQueries.forEach((pending) => gl.deleteQuery?.(pending.query));
    this.pendingGpuTimerQueries.length = 0;
    this.controls.dispose();
    this.walkController.dispose();
    this.transformControls.dispose();
    this.academicAudio.dispose();
    this.saoPass.dispose();
    this.bloomPass.dispose();
    this.composer.dispose();
    this.worldStreaming.setGpuWarmupHandler(null);
    this.restoreMediumFullMaterialTier();
    this.mediumFullCanonicalMaterials.forEach((material) => material.dispose());
    this.mediumFullCanonicalMaterials.clear();
    this.globalEnvironmentBatching?.dispose();
    this.globalEnvironmentBatching = null;
    disposeSyntheticPier(this.syntheticPierRoot);
    this.islandCygnus.dispose();
    this.worldStreaming.dispose();
    this.renderer.dispose();
    this.labelRenderer.domElement.remove();
    this.renderer.domElement.remove();
  }
}
