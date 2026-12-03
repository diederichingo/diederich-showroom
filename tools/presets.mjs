// shoots every preset + each item zoom (+ panel for one) for a viewport: OUT=dir node tools/presets.mjs phone|desktop
import { execFileSync } from 'child_process';
const vp = process.argv[2];
const P = ['reception','design','animation','planning','websites','rental','abundia','days','workshop','work'];
const steps = ['p00_exterior='];
P.forEach((k, i) => { const n = String(i + 1).padStart(2, '0'); steps.push(`p${n}_${k}=__showroom.goPreset('${k}')`); steps.push(`z${n}_${k}_zoom=__showroom.zoomTo('${k}',0)`); steps.push(`_x${n}=__showroom.exitZoom()`); });
steps.push("zinfo_zoom=(__showroom.goPreset('reception'),0)", "_y=0", "zinfo=__showroom.zoomTo('info',0)", "_z=__showroom.exitZoom()", "panel_design=__showroom.openPanel('design')");
execFileSync('node', ['tools/dev.mjs', vp, ...steps], { stdio: 'inherit', env: { ...process.env, OUT: process.env.OUT || '/workspace/diederich-showroom/screens/review/' } });
