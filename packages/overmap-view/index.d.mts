/** UI-owned output declarations. Campaign/story own the authoritative input schema. */
export type LevelId = 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6' | 'L7' | 'L8' | 'L9';
export type RouteStatus = 'open' | 'blocked' | 'unknown';

export interface PlaceView {
  readonly placeId: string;
  readonly label: string;
  readonly contentId: string;
  readonly passageIds: readonly string[];
  readonly tags: readonly string[];
  readonly layout: { readonly x: number; readonly y: number };
  readonly visited: boolean;
  readonly current: boolean;
}

export interface LevelView {
  readonly levelId: LevelId;
  readonly known: boolean;
  readonly title: string | null;
  readonly band: 'sewer' | 'between' | 'hell' | null;
  readonly places: readonly PlaceView[];
  readonly routeIds: readonly string[];
}

export interface RouteView {
  readonly routeId: string;
  readonly fromPlaceId: string;
  readonly toPlaceId: string;
  readonly fromLevelId: LevelId;
  readonly toLevelId: LevelId;
  readonly kind: 'physical' | 'story';
  readonly label: string;
  readonly status: RouteStatus;
  readonly reason: string | null;
  readonly canRequestTravel: boolean;
}

export interface OvermapView {
  readonly viewVersion: 1;
  readonly runId: string;
  readonly worldId: string;
  readonly stateRevision: number;
  readonly currentPlaceId: string;
  readonly currentLevelId: LevelId;
  readonly selectedLevelId: LevelId;
  readonly levels: readonly LevelView[];
  readonly routes: readonly RouteView[];
}

export type RefusalCode = 'invalid_world' | 'invalid_snapshot' | 'invalid_options'
  | 'world_mismatch' | 'context_mismatch' | 'stale_snapshot' | 'revision_conflict' | 'unknown_level'
  | 'invalid_selection' | 'route_unavailable' | 'wrong_origin' | 'route_blocked' | 'route_unknown';

export interface ProjectionRefusal {
  readonly ok: false;
  readonly error: { readonly code: RefusalCode; readonly message: string };
  readonly view: OvermapView | null;
}

export interface ProjectionSuccess {
  readonly ok: true;
  readonly view: OvermapView;
}

export interface ProjectionOptions {
  readonly acceptedView?: OvermapView | null;
  readonly selectedLevelId?: LevelId;
  readonly placeLabels?: Readonly<Record<string, string>>;
}

export interface TravelOptions extends ProjectionOptions {
  readonly commandId: string;
  readonly routeId: string;
}

export interface TravelIntent {
  readonly kind: 'travel';
  readonly commandId: string;
  readonly runId: string;
  readonly worldId: string;
  readonly stateRevision: number;
  readonly routeId: string;
  readonly fromPlaceId: string;
}

export interface TravelSuccess extends ProjectionSuccess {
  readonly intent: TravelIntent;
}

export function projectOvermap(world: unknown, snapshot: unknown, options?: ProjectionOptions):
  ProjectionSuccess | ProjectionRefusal;
export function createTravelIntent(world: unknown, snapshot: unknown, options: TravelOptions):
  TravelSuccess | ProjectionRefusal;
