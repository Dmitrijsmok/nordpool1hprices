// One validator for the API contract, used by the node contract tests AND the Playwright smoke test.
// JSON Schema covers shape and types; slotProblems() covers the rule a schema cannot express:
// the slots must cover the whole day, in order, with no gaps or overlaps.
import Ajv2020 from 'ajv/dist/2020.js';
import pricesSchema from './prices.schema.json' with { type: 'json' };
import errorSchema from './error.schema.json' with { type: 'json' };

const ajv = new Ajv2020({ allErrors: true, strict: true });
const validators = {
  prices: ajv.compile(pricesSchema),
  error: ajv.compile(errorSchema),
};

/** Semantic checks on top of the schema. Returns a list of human-readable problems (empty = ok). */
export function slotProblems(body) {
  const problems = [];
  const slots = body.prices;
  if (slots[0]?.start !== '00:00') problems.push(`first slot starts at ${slots[0]?.start}, expected 00:00`);
  if (slots.at(-1)?.end !== '00:00') problems.push(`last slot ends at ${slots.at(-1)?.end}, expected 00:00`);
  for (let i = 1; i < slots.length; i++) {
    if (slots[i].start !== slots[i - 1].end) {
      problems.push(`gap or overlap: slot ${i - 1} ends ${slots[i - 1].end}, slot ${i} starts ${slots[i].start}`);
    }
  }
  return problems;
}

/**
 * Validates `body` against a contract. Returns a list of problems (empty = valid).
 * @param {'prices' | 'error'} contract
 * @param {unknown} body
 */
export function contractProblems(contract, body) {
  const validate = validators[contract];
  if (!validate(body)) {
    return validate.errors.map((e) => `${e.instancePath || '/'} ${e.message}`);
  }
  return contract === 'prices' ? slotProblems(body) : [];
}
