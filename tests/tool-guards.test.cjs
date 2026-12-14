const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { CivicDataForge } = require('../dist/nodes/CivicDataForge/CivicDataForge.node.js');
const { buildActorPlan } = require('../dist/nodes/CivicDataForge/core.js');

const ROOT = path.resolve(__dirname, '..');

test('node opts into usableAsTool and defines 4 resources with 12 total operations', () => {
	const node = new CivicDataForge();
	assert.equal(node.description.usableAsTool, true);

	const resourceProp = node.description.properties.find((p) => p.name === 'resource');
	assert.ok(resourceProp && Array.isArray(resourceProp.options));
	assert.equal(resourceProp.options.length, 4);

	const opProps = node.description.properties.filter((p) => p.name === 'operation');
	assert.equal(opProps.length, 4);

	const allOps = opProps.flatMap((p) => p.options.map((o) => o.value));
	assert.equal(allOps.length, 12);
	assert.equal(new Set(allOps).size, 12);

	for (const op of allOps) {
		assert.doesNotThrow(
			() => {
				try {
					buildActorPlan(op, {});
				} catch (err) {
					if (err && err.code === 'UNKNOWN_OPERATION') throw err;
				}
			},
			`Operation ${op} must be handled by buildActorPlan`,
		);
	}
});

test('package.json has zero external runtime dependencies for n8n Cloud verification', () => {
	const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
	assert.equal(pkg.dependencies, undefined);
	assert.deepEqual(pkg.peerDependencies, { 'n8n-workflow': '*' });
	assert.equal(pkg.publishConfig.access, 'public');
	assert.equal(pkg.publishConfig.provenance, true);
});

test('source files contain no eslint-disable inline suppressions', () => {
	const files = [
		path.join(ROOT, 'credentials', 'CivicDataForgeApi.credentials.ts'),
		path.join(ROOT, 'nodes', 'CivicDataForge', 'CivicDataForge.node.ts'),
		path.join(ROOT, 'nodes', 'CivicDataForge', 'core.ts'),
	];
	for (const file of files) {
		const content = fs.readFileSync(file, 'utf8');
		assert.equal(/eslint-disable/.test(content), false, `Found eslint-disable in ${file}`);
	}
});
