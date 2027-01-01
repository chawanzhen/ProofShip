import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {script} from './view.mjs';

const [dir, flag] = process.argv.slice(2);
if (!dir || (flag && flag !== '--stale')) throw new Error('Usage: node src/build.mjs <dir> [--stale]');
const page = readFileSync(new URL('page.html', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
mkdirSync(dir, {recursive: true});
writeFileSync(join(dir, 'index.html'), page.replace('/*CUEFIT*/', () => script(flag === '--stale')), {flag: 'wx'});
