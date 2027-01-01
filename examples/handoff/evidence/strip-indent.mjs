// Run beside node_modules after installing the reviewed package. This script executes it.
// Source archive SHA-256 (record only, verify before installation): d497fcbb11bb4a3f07b4e74d5de4ef2ed7deef7402e6fd740ed9895536d1a026
import { createRequire } from 'node:module';
import { isDeepStrictEqual } from 'node:util';
const test = JSON.parse("{\"name\":\"strip-indent\",\"mode\":\"import\",\"export\":\"dedent\",\"args\":[\"\\n \"],\"equals\":\"\",\"source\":\"rule:blank-lines:README:L43\"}");
const api = test.mode === 'import' ? await import(test.name) : createRequire(import.meta.url)(test.name);
const owner = test.receiver === 'default' ? api.default : api;
const fn = test.export === undefined ? owner : owner[test.export];
const actual = await Reflect.apply(fn, test.receiver ? owner : undefined, test.args);
const expected = test.equals;
console.log(JSON.stringify({ expected, actual }));
if (!isDeepStrictEqual(actual, expected)) process.exitCode = 1;
