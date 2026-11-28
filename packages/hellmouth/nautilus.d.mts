import type {HellmouthHost,HostOptions} from './index.mjs';
export function createHellmouthHost(options?:HostOptions):HellmouthHost;
/** Explicit round-contact/segment-crossing profile; refuses legacy C4 saves. */
export function createHellmouthSlidingHost(options?:HostOptions):HellmouthHost;
