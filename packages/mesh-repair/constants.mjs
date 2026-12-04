// Original selected-mesh authoring tool. No engine, renderer or IO dependency.
export const PROFILE = 'selected-mesh-repair-v1';
export const LIMITS = Object.freeze({
  bytes: 8_000_000, nodes: 2_000_000, depth: 32,
  originalFaces: 100_000, positions: 100_000, corners: 300_000,
  selectedVertices: 256, addedFaces: 512, boundaryEdges: 8192,
  intersectionTests: 1_000_000, broadPhasePairs: 8_000_000,
  predicateCalls: 5_000_000, predicateBits: 8192,
});
export const MAX_NUDGE_M = 0.005;
