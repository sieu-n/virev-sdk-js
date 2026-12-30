import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		include: ['tests/**/*.test.ts'],
		// Each run writes src/generated.ts from openapi.json first.
		globalSetup: ['scripts/generate.mjs'],
		// vitest 4 excludes only node_modules and .git, and .cache can hold copies of these tests.
		exclude: [...configDefaults.exclude, '**/.cache/**'],
		// measured: the slowest case's p99 was 12.05 s, so 37 s is 3x it.
		testTimeout: 37_000,
	},
});
