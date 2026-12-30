import { execFile } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { ANSWERS } from '../scripts/generate.mjs';

const PKG = join(import.meta.dirname, '..');
const PATH = '/v2/instagram/creator';
const { answer: ANSWER } = JSON.parse(readFileSync(ANSWERS, 'utf8'))[PATH];
const run = promisify(execFile);
// The package has no dependencies, so npm needs no registry, and its update check would ask one.
const npm = (args: string[], cwd: string) =>
	run('npm', [...args, '--offline', '--no-update-notifier', '--no-audit', '--no-fund'], { cwd });

// What a customer's own project does with the package.
const CUSTOMER = `
import { VERSION, Virev } from '@virev/sdk';
const virev = new Virev({ apiKey: 'kb_live_test', baseUrl: process.argv[2], maxRetries: 0 });
const answer = await virev.instagram.creator({ handle: 'example', include: 'account,posts' });
console.log(JSON.stringify({
	version: VERSION,
	username: answer.data.account.username,
	captions: answer.data.posts.items.map((post) => post.caption),
	cost: answer.cost,
}));
`;

let work: string;
beforeAll(() => {
	work = mkdtempSync(join(tmpdir(), 'virev-sdk-packed-'));
});
afterAll(() => rmSync(work, { recursive: true, force: true }));

it('reads an answer from the packed tarball a customer installs', async () => {
	// The build runs on a copy, so an older dist/ in the package folder can not stand in for a file the build stopped writing.
	const source = join(work, 'source');
	mkdirSync(source);
	for (const name of ['package.json', 'tsconfig.json', 'tsconfig.build.json', 'README.md', 'LICENSE', 'src'])
		cpSync(join(PKG, name), join(source, name), { recursive: true });
	const tsc = createRequire(import.meta.url).resolve('typescript/bin/tsc');
	await run(process.execPath, [tsc, '-p', 'tsconfig.build.json'], { cwd: source });
	const { stdout: packed } = await npm(['pack', '--json', '--pack-destination', work], source);
	const [{ filename, version }] = JSON.parse(packed);

	const customer = join(work, 'customer');
	mkdirSync(customer);
	writeFileSync(join(customer, 'package.json'), '{ "private": true, "type": "module" }');
	writeFileSync(join(customer, 'read.js'), CUSTOMER);
	await npm(['install', join(work, filename)], customer);

	const asked: Array<{ url?: string; key?: string; agent?: string }> = [];
	const server = createServer((request, response) => {
		asked.push({
			url: request.url,
			key: request.headers.authorization,
			agent: request.headers['user-agent'],
		});
		response.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(ANSWER));
	});
	await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
	try {
		const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
		const { stdout } = await run(process.execPath, ['read.js', base], { cwd: customer });
		expect(JSON.parse(stdout)).toEqual({
			version,
			username: ANSWER.data.account.username,
			captions: ANSWER.data.posts.items.map((post: { caption: string }) => post.caption),
			cost: ANSWER.meta.cost,
		});
	} finally {
		server.close();
	}
	expect(asked).toEqual([
		{ url: `${PATH}?handle=example&include=account%2Cposts`, key: 'Bearer kb_live_test', agent: `virev-js/${version}` },
	]);
	// Builds, packs and installs with real tsc and npm runs, so it takes longer than the cases testTimeout is set for.
}, 180_000);
