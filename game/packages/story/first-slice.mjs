// Original rules from the pinned Twine StoryInit and layer5-hellmouth.twee.
// See source/adaptations.json. No renderer or wall-clock authority lives here.
import {copy, requireThat} from '../campaign/data.mjs';
export const STORY_PROFILE = 'sewer-hellmouth-arrivals-selected-fragments-no-ambient-v1';
export const HELLMOUTH_STORY_PROFILE = 'sewer-hellmouth-arrivals-throat-selected-fragments-no-ambient-v1';
export function storyPlaces(profile) {
  requireThat([STORY_PROFILE, HELLMOUTH_STORY_PROFILE].includes(profile), 'UNSUPPORTED_STORY_PROFILE');
  return profile === HELLMOUTH_STORY_PROFILE ? ['Hellmouth', 'TheArrivals', 'TheThroat'] : ['Hellmouth', 'TheArrivals'];
}
export const SEAL_LIMIT = 440;
export const REST_TIME = 4;
const stats = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
export function initialLife(overrides = {}) {
  const body = Object.fromEntries(['head', 'torso', 'armL', 'armR', 'legL', 'legR'].map(id => [id, {rat: 0, pig: 0, filth: 0}]));
  return validateLife({...{hp: 12, maxhp: 12, level: 1, scores: Object.fromEntries(stats.map(id => [id, 7])), body, form: Object.fromEntries(Object.keys(body).map(id => [id, 'human'])), corruption: 0,
    coins: 0, inventory: ['clothes'], magicKnown: false, magicSource: '', mana: 0, maxmana: 0, heardOfWord: false, arrivalsLooted: false, workCursed: false, sneakedOut: false, deepTurns: 0, sealed: false}, ...copy(overrides)});
}
export function validateLife(life) {
  const value = copy(life);
  const allowed = ['hp','maxhp','level','scores','body','form','corruption','coins','inventory','magicKnown','magicSource','mana','maxmana','heardOfWord','arrivalsLooted','workCursed','sneakedOut','deepTurns','sealed'];
  requireThat(Object.keys(value).sort().join('|') === allowed.sort().join('|'), 'LIFE_FIELDS');
  for (const key of ['hp','maxhp','level','coins','mana','maxmana','deepTurns','corruption']) requireThat(Number.isSafeInteger(value[key]) && value[key] >= 0 && value[key] <= 1_000_000, 'LIFE_NUMBER');
  requireThat(value.maxhp > 0 && value.hp <= value.maxhp && value.level >= 1 && value.mana <= value.maxmana && value.corruption <= 100 && value.sealed === (value.deepTurns >= SEAL_LIMIT), 'LIFE_RESOURCES');
  requireThat(Object.keys(value.scores).sort().join('|') === stats.slice().sort().join('|') && Object.values(value.scores).every(n => Number.isSafeInteger(n) && n >= 1 && n <= 1000), 'LIFE_SCORES');
  for (const key of ['magicKnown','heardOfWord','arrivalsLooted','workCursed','sneakedOut']) requireThat(typeof value[key] === 'boolean', 'LIFE_FLAG');
  requireThat(typeof value.magicSource === 'string' && value.magicSource.length <= 96 && value.maxmana === maxMana(value), 'LIFE_MAGIC');
  requireThat(Array.isArray(value.inventory) && value.inventory.length <= 512 && value.inventory.every(id => typeof id === 'string' && /^[a-z0-9_]+$/.test(id)), 'LIFE_INVENTORY');
  const segments = ['head', 'torso', 'armL', 'armR', 'legL', 'legR'];
  requireThat(Object.keys(value.body).sort().join('|') === segments.slice().sort().join('|') && Object.keys(value.form).sort().join('|') === segments.slice().sort().join('|'), 'LIFE_BODY');
  for (const id of segments) {
    const segment = value.body[id];
    requireThat(Object.keys(segment).sort().join('|') === 'filth|pig|rat' && Object.values(segment).every(n => Number.isSafeInteger(n) && n >= 0) && Object.values(segment).reduce((a, b) => a + b, 0) <= 100 && ['human','rat','pig','filth'].includes(value.form[id]), 'LIFE_SEGMENT');
  }
  const mirror = Math.round(segments.reduce((n, id) => n + Object.values(value.body[id]).reduce((a, b) => a + b, 0), 0) / 6);
  requireThat(value.corruption === mirror, 'CORRUPTION_MIRROR');
  // The C1 entry slice has no transformation/curse/ending handler. Explicitly
  // refuse those scenarios rather than run a partial PassageHeader silently.
  requireThat(value.corruption === 0 && value.form && Object.values(value.form).every(form => form === 'human') && !value.workCursed, 'UNSUPPORTED_FIRST_SLICE_STATE');
  return value;
}
export const abilityMod = score => Math.floor((score - 10) / 2);
export const canReadInscription = life => life.heardOfWord || 10 + abilityMod(life.scores.wis) >= 11;
export const maxMana = life => life.magicKnown ? (life.level || 1) * 4 + Math.floor(Math.max(0, Math.min(100, life.corruption || 0)) / 10) : 0;
export function enterPlace(life, contentId, profile = STORY_PROFILE) {
  requireThat(storyPlaces(profile).includes(contentId), 'UNSUPPORTED_STORY_PLACE');
  const next = copy(life), events = [];
  next.deepTurns += 5; // Selected original clock fragment; ambient encounter rolls are not adopted.
  next.sealed = next.deepTurns >= SEAL_LIMIT;
  events.push({kind: 'room-entered', passageId: contentId, clockCost: 5});
  if (contentId === 'TheArrivals') {
    next.heardOfWord = true;
    events.push({kind: 'word-hint-heard', passageId: contentId});
    if (next.hp < next.maxhp) {
      next.deepTurns += REST_TIME * 5;
      next.sealed = next.deepTurns >= SEAL_LIMIT;
      events.push({kind: 'authored-rest', passageId: contentId, clockCost: 20, healing: next.maxhp - next.hp});
    }
    next.hp = next.maxhp;
    // This passage sets HP only. It does not grant a mana refill.
  }
  return {life: validateLife(next), events};
}
export function learnInscription(life) {
  requireThat(canReadInscription(life), 'INSCRIPTION_UNREADABLE');
  const next = copy(life);
  if (next.magicKnown) return {life: next, events: []};
  next.magicKnown = true;
  next.magicSource = 'wall';
  next.maxmana = maxMana(next);
  next.mana = next.maxmana;
  return {life: validateLife(next), events: [{kind: 'magic-learned', source: 'wall', manaGranted: next.mana}]};
}
