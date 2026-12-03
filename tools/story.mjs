// node tools/story.mjs <desktop|phone> <preset> <T1,T2,...>  -> screens/v040/<vp>_story_<preset>_<T>.png (lang via LANG_=en)
import { execFileSync } from 'child_process';
const [vp, preset, ts] = process.argv.slice(2); const steps = [`_a=__showroom.goPreset('${preset}')`, `_b=(__showroom.startStory('${preset}'),__showroom.SP.paused=true)`];
ts.split(',').forEach((t) => steps.push(`story_${preset}_${t}=__showroom.SP.T=${t}`)); steps.push('_c=__showroom.endStory(true)');
execFileSync('node', ['tools/dev.mjs', vp, ...steps], { stdio: 'inherit', env: { ...process.env, OUT: '/workspace/diederich-showroom/screens/v040/' } });
