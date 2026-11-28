// N7 (28/11/2026, D-N62) · El CI en paralelo: las mismas pruebas, con la misma exigencia, repartidas en trabajos que corren a la vez.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const workflow = read(".github/workflows/pages.yml");
const config = read("playwright.config.cjs");

test("cuatro trabajos de pruebas, y lo publicado espera a todos en verde", () => {
  for (const job of ["checks", "e2e", "axe", "safari", "publish", "deploy"]) assert.match(workflow, new RegExp(`\\n  ${job}:\\n`), `falta el trabajo ${job}`);
  assert.match(workflow, /publish:\n    if: github\.event_name != 'pull_request'\n    needs: \[checks, e2e, axe, safari\]/);
  assert.match(workflow, /deploy:\n    if: github\.event_name != 'pull_request'\n    needs: publish/);
  assert.ok(workflow.indexOf("actions/upload-pages-artifact") > workflow.indexOf("\n  publish:"), "el artefacto de Pages solo sale del trabajo que espera a todos");
});

test("los trozos cubren todas las pruebas: e2e en 3, axe en 2 y Safari en 2, sin cortar al primer fallo", () => {
  assert.match(workflow, /shard: \[1, 2, 3\][\s\S]*npm run test:e2e -- --shard=\$\{\{ matrix\.shard \}\}\/3/);
  assert.match(workflow, /shard: \[1, 2\][\s\S]*npm run test:a11y-axe -- --shard=\$\{\{ matrix\.shard \}\}\/2/);
  assert.match(workflow, /npm run test:safari -- --shard=\$\{\{ matrix\.shard \}\}\/2/);
  assert.equal((workflow.match(/fail-fast: false/g) || []).length, 3, "un trozo rojo no cancela los demás: se ven todos los fallos");
  assert.doesNotMatch(workflow, /continue-on-error: true\n\s+run: npm run test:/, "ninguna prueba deja de bloquear");
});

test("un solo proceso por trozo y reparto por prueba (no por fichero) en e2e, a11y y safari", () => {
  assert.match(config, /workers: 1,/);
  assert.match(config, /fullyParallel: false,/, "por defecto, sin cambios");
  for (const name of ["e2e", "a11y", "safari"]) assert.match(config, new RegExp(`\\{ name: "${name}", fullyParallel: true, testMatch`));
  assert.doesNotMatch(config, /\{ name: "(desktop|mobile|perf-screens)", fullyParallel/);
});
