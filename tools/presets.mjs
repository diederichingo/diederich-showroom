// shoots every preset + each item zoom (+ panel for one) for a viewport: OUT=dir node tools/presets.mjs phone|desktop
import { execFileSync } from 'child_process';
const vp = process.argv[2];
const P = ['reception','design','animation','planning','websites','rental','nursery','abundia','days','workshop','work'];
const steps = ['p00_exterior='];
P.forEach((k, i) => { const n = String(i + 1).padStart(2, '0'); steps.push(`p${n}_${k}=__showroom.goPreset('${k}')`); const z = k === 'nursery' ? 'plant_fig' : k; steps.push(`z${n}_${z}_zoom=__showroom.zoomTo('${z}',0)`); steps.push(`_x${n}=__showroom.exitZoom()`); });
steps.push("_r=__showroom.goPreset('reception')", "zinfo=__showroom.zoomTo('info',0)", "_z=__showroom.exitZoom()", "panel_design=__showroom.openPanel('design')", "_q=__showroom.closePanel()", "_n=__showroom.goPreset('nursery')", "zplant_lavender=__showroom.zoomTo('plant_lavender',0)", "_s=(__showroom.addToBasket('plant_lavender'),__showroom.addToBasket('plant_olive'))", "zplant_added=0", "panel_plant=__showroom.openPanel('plant_lavender')", "_t=__showroom.closePanel()", "basket=__showroom.openBasket()", "basket_form=__showroom.setBView('form')");
execFileSync('node', ['tools/dev.mjs', vp, ...steps], { stdio: 'inherit', env: { ...process.env, OUT: process.env.OUT || '/workspace/diederich-showroom/screens/review/' } });
