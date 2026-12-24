// Der gerechnete Ritt der Vorreiterin (src/1m-vorreiter.ts), für Tests und für werkzeug/parcours.mjs.
import { bogenWeg, parcoursWeg, vorreiterSpur } from '../server/regeln.mjs';
export const bogen = bogenWeg, weg = (_R, p, r, ds) => parcoursWeg(p, r, ds), reite = (_R, p, o) => vorreiterSpur(p, o);
