import { missionById } from '../engine';
import { formatNumber, type Strings } from '../i18n';
import type { Language } from '../persistence/schema';

/** A mission's name in the player's language. */
export function missionName(t: Strings, lang: Language, id: string): string {
  const m = missionById(id);
  if (!m) return id;
  switch (m.kind) {
    case 'tile':
      return t.missions.name.tile(formatNumber(m.target, lang));
    case 'combo':
      return t.missions.name.combo(m.target);
    case 'score':
      return t.missions.name.score(formatNumber(m.target, lang));
    case 'merges':
      return t.missions.name.merges(m.target);
    case 'daily':
      return t.missions.name.daily;
    case 'aurora':
      return t.missions.name.aurora;
  }
}
