// Opening a share link never costs you your own plan: the plan you had is kept aside in this browser, a few of them at most, the last one
// last, until you go back to it or say you don't want it (app.js shows the note with both). Plain JavaScript: the page does the storing.
import { DEFAULT, adoptSettings, forLink } from './themes.js';

export const KEPT_MOST = 5;
// two plans are the same one if their links are (a link leaves out the pieces that stand nowhere); padlocks are not the plan
const bare = (S, cat) => JSON.stringify(forLink({ ...S, locks: [] }, cat));
export const samePlan = (a, b, cat) => !!a && !!b && bare(a, cat) === bare(b, cat);

// A link opened over your plan (null: none yet) with these plans kept. Gives { plan, kept, shared }: the plan to show, those kept now, and
// whether it is someone else's. A link to the plan you already have shows yours, whole
export function openedLink(link, own, kept, cat) {
  if (samePlan(link, own, cat)) return { plan: own, kept: stillKept(own, kept, cat), shared: false };
  const fresh = !own || samePlan(own, adoptSettings(DEFAULT(), cat), cat);
  return { plan: link, kept: fresh ? stillKept(link, kept, cat) : [...stillKept(own, kept, cat), own].slice(-KEPT_MOST), shared: true };
}
// the plans still to be kept once this one is yours: it isn't one of them any more
export const stillKept = (S, kept, cat) => kept.filter(k => !samePlan(k, S, cat));
