// Prints one fight turn by turn. Usage: node sim/trace.ts <encounter> [novice|competent|expert|basic] [--ban chapter] [--seed N] [--as profile] [--party boss] [--lv N]
// --party takes the party as it stood at that boss, for a fight that is not a boss. --lv sets every member's level.
// The party comes from a story run by the profile named with --as (default: the same player).
import { ENC } from '../src/game/data/encounters.ts';
import { act, advance, answer, mkBattle } from '../src/game/battle/engine.ts';
import { enemyInits, overLevel, partyInits, tiedKnots } from '../src/game/party.ts';
import type { Ev, Save } from '../src/game/types.ts';
import { mkRecorder, runCampaign, type Profile } from './campaign.ts';
import { basic, competent, expert, novice, searcher, type Policy } from './policy.ts';
import { MECH, PROFILES } from './profiles.ts';

const args = process.argv.slice(2);
const encId = args[0];
const who = args[1] && !args[1].startsWith('--') ? args[1] : 'expert';
const opt = (k: string): string | undefined => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const seed = Number(opt('--seed') ?? 1);
const ban = opt('--ban');
const asName = opt('--as') ?? (who === 'basic' ? 'expert' : who);

const pols: Record<string, Policy> = { novice, competent, expert, basic };
let pol = pols[who];
if (ban) pol = searcher({ depth: 90, runs: 2, items: true, banned: new Set(MECH[Number(ban)].ban) });

const prof = PROFILES.find((p) => p.name === asName) as Profile;
const rec = mkRecorder();
runCampaign(prof, seed, rec);
const s = rec.snaps.get(opt('--party') ?? encId) as Save;
if (!s) throw new Error('no saved party for ' + encId + ' (only bosses are saved)');
// --load and --rig put that piece of gear on Tare, to trace a build.
if (opt('--load')) s.party.tare.load = opt('--load') as string;
if (opt('--rig')) s.party.tare.rig = opt('--rig') as string;
const setLv = opt('--lv');
if (setLv && s) for (const id of s.roster) s.party[id].lv = Number(setLv);
const e = ENC[encId];
const b = mkBattle(encId, partyInits(s), enemyInits(e, overLevel(s, e)), e.zone ?? {}, 1000 + seed * 31, s.inv, e.ropes ?? [], true, tiedKnots(s));
console.log('knots: ' + tiedKnots(s).join(', '));
const nm = (i: number): string => b.units[i].name;
console.log('party: ' + b.units.filter((u) => u.side === 0).map((u) => `${u.name} hp${u.hp} pow${u.pow} grd${u.grd} wt${u.wt}/${u.cap} [${u.skills.join(',')}] {${u.traits.join(',')}}`).join(' | '));
console.log('foes:  ' + b.units.filter((u) => u.side === 1).map((u) => `${u.name} hp${u.hp} pow${u.pow} grd${u.grd} wt${u.wt}/${u.cap}`).join(' | '));
console.log('items: ' + JSON.stringify(b.inv));

function show(evs: Ev[]): void {
  let line = '';
  const flush = (): void => { if (line) console.log(line); line = ''; };
  for (const x of evs) {
    switch (x.e) {
      case 'turn': flush(); break;
      case 'use': flush(); line = `t${b.t} ${nm(x.u)}: ${x.name}` + (x.t.length ? ' > ' + x.t.map(nm).join(',') : ''); break;
      case 'tele': flush(); line = `t${b.t} ${nm(x.u)} WINDS UP ${x.name}`; break;
      case 'dmg': line += `  [${nm(x.u)} -${x.n}${x.via ? ' ' + x.via : ''} =${x.hp}]`; break;
      case 'heal': line += `  [${nm(x.u)} +${x.n}]`; break;
      case 'wt': line += `  [${nm(x.u)} wt${x.d > 0 ? '+' : ''}${x.d}=${x.wt}]`; break;
      case 'st': if (x.on) line += `  [${nm(x.u)} ${x.id}]`; break;
      case 'rope': line += `  [rope ${nm(x.a)}-${nm(x.b)} ${x.on ? 'on' : 'off'}]`; break;
      case 'ko': line += `  [${nm(x.u)} DOWN]`; break;
      case 'away': flush(); line = `t${b.t} ${nm(x.u)} FLOATS AWAY`; break;
      case 'pin': line += `  [${nm(x.u)} pinned]`; break;
      case 'sink': flush(); line = `t${b.t} ${nm(x.u)} ${x.held ? 'is over its limit, and the line holds it' : 'SINKS, ' + x.left + ' left'}`; break;
      case 'bury': flush(); line = `t${b.t} ${nm(x.u)} IS BURIED`; break;
      case 'skip': flush(); line = `t${b.t} ${nm(x.u)} skips (${x.why})`; break;
      case 'env': flush(); line = `t${b.t} -- ${x.id} --`; break;
      case 'pull': line += `  [pulled to ${nm(x.u)}]`; break;
      case 'debt': if (x.owe > 0) line += `  [${nm(x.u)} owes ${x.owe} in ${x.due}]`; break;
      case 'pay': line += `  [${nm(x.u)} pays ${x.n} short ${x.short}]`; break;
      case 'msg': flush(); line = x.s; break;
      case 'end': flush(); line = x.win ? '== WON ==' : '== LOST =='; break;
    }
  }
  flush();
}

let n = 0;
while (!b.over && n < 300) {
  show(advance(b).slice());
  if (b.offer && !b.over) {
    const yes = pol.offer ? pol.offer(b) : false;
    console.log(`t${b.t} -- terms ${b.offer.id}: ${yes ? 'signed' : 'refused'} --`);
    show(answer(b, yes).slice());
    continue;
  }
  if (b.over || b.actor < 0) break;
  const a = pol(b, b.units[b.actor]);
  show(act(b, a).slice());
  n++;
}
console.log(`${n} party actions. ` + b.units.map((u) => `${u.name} ${u.out === 0 ? u.hp + '/' + u.max + ' wt' + u.wt : u.out === 1 ? 'down' : 'gone'}`).join(' | '));
