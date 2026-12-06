import * as gail from "./gail.ts";
import * as inscript from "./inscript.ts";
export { key, upper, rows, up } from "./gail.ts";
// One active practice session. Switch only when restarting the keyboard.
export let layout: typeof gail | typeof inscript = gail;
export function selectLayout(useInScript: boolean) {
  layout = useInScript ? inscript : gail;
}
