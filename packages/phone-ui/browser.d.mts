import type { LocationView } from '../location-view/index.mjs';
export interface PhoneCheckpoint { readonly available: boolean; readonly status: 'saved' | 'unsaved' | 'error' }
export interface PhoneUiOptions {
  root: HTMLElement;
  viewport: HTMLElement;
  onMove: (vector: Readonly<{ x: number; y: number }>) => void;
  onLook: (delta: Readonly<{ dx: number; dy: number }>) => void;
  onInteract: (request: Readonly<{ actionId: string; view: LocationView }>) => void;
  onTraverse: (request: Readonly<{ held: boolean; view: LocationView }>) => void;
  onPause: (paused: boolean) => void;
  onSave: () => void;
  onLoad: () => void;
  onNewRun: () => void;
}
export interface PhoneRenderState {
  feedback?: string | null;
  paused?: boolean;
  checkpoint?: PhoneCheckpoint;
}
export interface PhoneUi {
  render(view: LocationView, state?: PhoneRenderState): void;
  resetInputs(): void;
  dispose(): void;
}
export function mountPhoneUi(options: PhoneUiOptions): PhoneUi;
