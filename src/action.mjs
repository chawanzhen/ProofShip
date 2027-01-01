import { preflightMain } from './preflight.mjs';

preflightMain(process.argv.slice(2)).then(code => {
  process.exitCode = code;
}).catch(() => {
  console.error('ProofShip ERROR: cannot write the check result.');
  process.exitCode = 2;
});
