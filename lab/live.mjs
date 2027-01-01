import { browserPolicy } from '../knolo/compat-browser.mjs';
import { evaluate } from '../knolo/compat-engine.mjs';
import image from '../knolo/compat-proof/rules.v5';
import bundle from '../knolo/compat-proof/compat.json';
import fixtureText from './trace-core-6.2.6.json?text';

export async function runLab(question, fixture) {
  const policy = await browserPolicy(image, bundle);
  return evaluate(policy, fixtureText, question, fixture);
}
