// Run beside node_modules after installing the reviewed package. This script executes it.
// Source archive SHA-256 (record only, verify before installation): 829d9c9be62ea298d1811c2bd9a4897f03b9b2bc413cdd924390b90c0f41ad17
import { createRequire } from 'node:module';
import { isDeepStrictEqual } from 'node:util';
const test = JSON.parse("{\"name\":\"strip-comments\",\"mode\":\"require\",\"args\":[\"/*c*/\",{\"block\":false}],\"equals\":\"/*c*/\",\"source\":\"rule:comment-preserve:README:L81\"}");
const api = test.mode === 'import' ? await import(test.name) : createRequire(import.meta.url)(test.name);
const owner = test.receiver === 'default' ? api.default : api;
const fn = test.export === undefined ? owner : owner[test.export];
const actual = await Reflect.apply(fn, test.receiver ? owner : undefined, test.args);
const expected = test.equals;
console.log(JSON.stringify({ expected, actual }));
if (!isDeepStrictEqual(actual, expected)) process.exitCode = 1;
