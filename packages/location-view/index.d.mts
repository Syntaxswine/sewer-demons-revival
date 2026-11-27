/** UI-owned outputs for hellmouth-walk-v1; C4 owns authoritative host inputs. */
export interface LocationContext {
  readonly runId: string;
  readonly worldId: string;
  readonly mapId: string;
  readonly bindingDigest: string;
  readonly bodyProfileId: string;
}
export interface LocationAction {
  readonly actionId: string;
  readonly label: string;
  readonly status: 'available' | 'blocked' | 'unsupported';
  readonly reason: string | null;
}
export interface LocationView {
  readonly viewVersion: 1;
  readonly schemaVersion: 1;
  readonly context: LocationContext;
  readonly stateRevision: number;
  readonly storyRevision: number;
  readonly currentPlaceId: string;
  readonly pose: {
    readonly position: { readonly x: number; readonly y: number; readonly h: number };
    readonly floorId: string;
    readonly motion: 'idle' | 'traversing';
    readonly traversal: null | {
      readonly routeId: string;
      /** 1 follows the authored route from -> to; -1 reverses it. */
      readonly direction: 1 | -1;
      readonly distanceM: number;
      readonly totalLengthM: number;
    };
  };
  readonly story: { readonly passageId: string; readonly title: string; readonly description: string };
  readonly actions: readonly LocationAction[];
  readonly canWalk: boolean;
  readonly canAdvanceTraversal: boolean;
}
export interface LocationOptions {
  readonly acceptedView?: LocationView | null;
  readonly expectedContext?: LocationContext;
}
export interface IntentOptions extends LocationOptions { readonly commandId: string }
export interface WalkOptions extends IntentOptions {
  readonly direction: { readonly x: number; readonly y: number };
  readonly seconds: number;
}
export interface InteractionOptions extends IntentOptions { readonly actionId: string }
export interface TraversalOptions extends IntentOptions { readonly seconds: number }
export type LocationRefusalCode = 'invalid_snapshot' | 'invalid_options' | 'context_mismatch'
  | 'stale_snapshot' | 'revision_conflict' | 'invalid_command' | 'invalid_walk'
  | 'invalid_duration' | 'walking_unavailable' | 'traversal_unavailable'
  | 'missing_action' | 'action_blocked' | 'action_unsupported';
export interface LocationRefusal {
  readonly ok: false;
  readonly error: { readonly code: LocationRefusalCode; readonly message: string };
  readonly view: LocationView | null;
}
export interface LocationSuccess { readonly ok: true; readonly view: LocationView }
interface NativeIntentContext {
  readonly commandId: string;
  readonly runId: string;
  readonly worldId: string;
  readonly mapId: string;
  readonly bindingDigest: string;
  readonly stateRevision: number;
}
export type NativeLocationIntent = NativeIntentContext & (
  { readonly kind: 'walk'; readonly payload: { readonly direction: { readonly x: number; readonly y: number }; readonly seconds: number } }
  | { readonly kind: 'interact'; readonly payload: { readonly actionId: string } }
  | { readonly kind: 'advance-traversal'; readonly payload: { readonly seconds: number } }
);
export interface LocationIntentSuccess extends LocationSuccess { readonly intent: NativeLocationIntent }
export function projectLocation(snapshot: unknown, options?: LocationOptions): LocationSuccess | LocationRefusal;
export function createWalkIntent(snapshot: unknown, options: WalkOptions): LocationIntentSuccess | LocationRefusal;
export function createInteractionIntent(snapshot: unknown, options: InteractionOptions): LocationIntentSuccess | LocationRefusal;
export function createTraversalIntent(snapshot: unknown, options: TraversalOptions): LocationIntentSuccess | LocationRefusal;
