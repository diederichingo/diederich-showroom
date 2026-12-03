// quick look: node tools/quick.mjs desktop|phone name=expr ...  -> screens/dev
import { execFileSync } from 'child_process';
execFileSync('node', ['tools/dev.mjs', ...process.argv.slice(2)], { stdio: 'inherit' });
