// Splits the viz Cypress component specs into groups that CI runs as parallel
// matrix jobs (see the cypress-test job in
// .github/workflows/unit-testing-linting.yml).
//
// Usage: node scripts/cypress-spec-groups.mjs <group> <job-total>
//
// Prints the spec globs for <group> as one comma-delimited string, for the
// --spec option of the component-test target. Before printing, it checks
// that every *.cy.ts file under libs/viz/src/lib belongs to exactly one
// group, that <group> is a known group, and that <job-total> (the number of
// matrix jobs) equals the number of groups. Any failure exits with code 1
// and names what is wrong, so a spec cannot silently run in no job.
//
// Groups are made of folders directly under libs/viz/src/lib. A new spec in
// an existing folder joins that folder's group on its own. A spec in a new
// folder fails the check until the folder is added to a group below.
//
// Durations are from a CI run on main, to keep the groups balanced.

import { globSync } from 'node:fs';
import path from 'node:path';

const SPEC_ROOT = 'libs/viz/src/lib';

const GROUPS = {
  // ~2:00: geographies 1:42, charts, data-dimensions, quantitative-rules
  'geographies-misc': [
    'geographies',
    'charts',
    'data-dimensions',
    'quantitative-rules',
  ],
  // ~1:55: bars 1:31, dots 0:24
  'bars-dots': ['bars', 'dots'],
  // ~2:15: lines 1:04, axes 1:09
  'lines-axes': ['lines', 'axes'],
};

function fail(message) {
  console.error(`cypress-spec-groups: ${message}`);
  process.exit(1);
}

const [group, jobTotal] = process.argv.slice(2);
if (!group || !jobTotal) {
  fail('usage: node scripts/cypress-spec-groups.mjs <group> <job-total>');
}

const groupNames = Object.keys(GROUPS);
if (!groupNames.includes(group)) {
  fail(`unknown group "${group}". Groups: ${groupNames.join(', ')}.`);
}
if (Number(jobTotal) !== groupNames.length) {
  fail(
    `the workflow matrix has ${jobTotal} jobs but this script defines ` +
      `${groupNames.length} groups (${groupNames.join(', ')}). ` +
      'Make the matrix list every group.'
  );
}

const folderOwners = new Map();
for (const [name, folders] of Object.entries(GROUPS)) {
  for (const folder of folders) {
    if (folderOwners.has(folder)) {
      fail(
        `folder "${folder}" is in both "${folderOwners.get(folder)}" and ` +
          `"${name}".`
      );
    }
    folderOwners.set(folder, name);
  }
}

const specs = globSync(`${SPEC_ROOT}/**/*.cy.ts`).sort();
if (specs.length === 0) {
  fail(`found no *.cy.ts files under ${SPEC_ROOT}.`);
}

const unassigned = specs.filter((spec) => {
  const folder = path.relative(SPEC_ROOT, spec).split(path.sep)[0];
  return !folderOwners.has(folder);
});
if (unassigned.length > 0) {
  fail(
    'these specs are in no group, so CI would not run them:\n' +
      unassigned.map((spec) => `  ${spec}`).join('\n') +
      `\nAdd their folder under ${SPEC_ROOT} to a group in ` +
      'scripts/cypress-spec-groups.mjs.'
  );
}

const emptyFolders = [...folderOwners.keys()].filter(
  (folder) => !specs.some((spec) => spec.startsWith(`${SPEC_ROOT}/${folder}/`))
);
if (emptyFolders.length > 0) {
  fail(
    `these group folders have no specs: ${emptyFolders.join(', ')}. ` +
      'Remove them from scripts/cypress-spec-groups.mjs.'
  );
}

console.log(
  GROUPS[group].map((folder) => `${SPEC_ROOT}/${folder}/**/*.cy.ts`).join(',')
);
