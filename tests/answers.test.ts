import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ANSWERS, SNAPSHOT } from '../scripts/generate.mjs';
import {
	Answer,
	AuthenticationError,
	BadRequestError,
	InsufficientBalanceError,
	NotFoundError,
	Page,
	PermissionDeniedError,
	RateLimitError,
	ServerError,
	Virev,
	VirevError,
} from '../src/index.ts';

type Json = Record<string, unknown>;
type Schema = {
	$ref?: string;
	type?: string;
	nullable?: boolean;
	properties?: Record<string, Schema>;
	required?: string[];
	items?: Schema;
	allOf?: Schema[];
	anyOf?: Schema[];
	oneOf?: Schema[];
	enum?: unknown[];
};

const spec = JSON.parse(readFileSync(SNAPSHOT, 'utf8'));
const FIXTURES: Record<string, { query: Record<string, string>; answer: Json }> = JSON.parse(
	readFileSync(ANSWERS, 'utf8'),
);

function replay(...answers: Array<{ status?: number; body: unknown }>) {
	const urls: URL[] = [];
	const fetch = async (url: string) => {
		urls.push(new URL(url));
		const { status = 200, body } = answers.length > 1 ? answers.shift()! : answers[0];
		return new Response(JSON.stringify(body), { status });
	};
	return { urls, client: new Virev({ apiKey: 'kb_live_test', baseUrl: 'https://api.test', maxRetries: 0, fetch }) };
}

const camel = (s: string) => s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
type Method = (first: unknown, second?: unknown) => Promise<Answer<Json> & Json>;
function call(client: Virev, name: string, query: Record<string, string>) {
	const [, , platform, subject] = name.split('/');
	return (client as unknown as Record<string, Record<string, Method>>)[camel(platform)][camel(subject)](query);
}

/** The paths at which `value` breaks `schema`: a missing required field, or a field of another JSON type. A field the
 *  schema does not name is allowed, because the SDK keeps fields added after it was generated. */
function breaks(value: unknown, schema: Schema, at: string): string[] {
	if (schema.$ref) return breaks(value, spec.components.schemas[schema.$ref.split('/').pop()!], at);
	if (value === null) return schema.nullable || schema.type === undefined ? [] : [`${at} is null`];
	if (schema.allOf) return schema.allOf.flatMap((s) => breaks(value, s, at));
	const members = schema.anyOf ?? schema.oneOf;
	if (members) return members.some((s) => !breaks(value, s, at).length) ? [] : [`${at} matches no member`];
	const kind = Array.isArray(value) ? 'array' : typeof value === 'number' ? 'number' : typeof value;
	const type = schema.type === 'integer' ? 'number' : schema.type;
	if (type && type !== kind && !(type === 'object' && kind === 'object')) return [`${at} is ${kind}, not ${type}`];
	if (kind === 'array') return (value as unknown[]).flatMap((v, i) => breaks(v, schema.items ?? {}, `${at}[${i}]`));
	if (kind !== 'object') return [];
	const object = value as Json;
	return [
		...(schema.required ?? []).filter((k) => !(k in object)).map((k) => `${at}.${k} is missing`),
		...Object.entries(schema.properties ?? {}).flatMap(([k, s]) =>
			k in object ? breaks(object[k], s, `${at}.${k}`) : [],
		),
	];
}

describe('answers', () => {
	it.each(Object.keys(FIXTURES).sort())('reads the invented %s answer as typed data with its pages', async (name) => {
		const { query, answer: json } = FIXTURES[name];
		const { client } = replay({ body: json });
		const answer = await call(client, name, query);
		expect(answer).toBeInstanceOf(Answer);
		expect(JSON.parse(JSON.stringify(answer))).toEqual(json);
		expect(answer.cost).toBe((json.meta as Json).cost);
		expect(answer.requestId).toBe((json.meta as Json).request_id);
		const op = spec.paths[name].get;
		const schema = op.responses['200'].content['application/json'].schema;
		expect(breaks(json.data, schema.properties.data, 'data')).toEqual([]);
		for (const { key, paged } of op['x-parts'] as { key: string; paged?: boolean }[]) {
			const raw = (json.data as Json)[key] as Json | null | undefined;
			const value = (answer.data as Json)[key];
			if (!paged || !raw) {
				expect(value, key).toEqual(raw);
				continue;
			}
			expect(value, key).toBeInstanceOf(Page);
			const page = value as Page<unknown>;
			expect(page.items, key).toHaveLength((raw.items as unknown[]).length);
			expect(page.hasMore, key).toBe(Boolean(raw.has_more) && raw.next_cursor !== null);
			expect(page.nextCursor, key).toBe(raw.next_cursor);
		}
	});

	it("reads an answer by field: the account's counts and the posts apart", async () => {
		const json = structuredClone(FIXTURES['/v2/instagram/creator'].answer);
		const { account, posts: list } = json.data as {
			account: { followers: number; posts: number };
			posts: { items: { caption: string }[] };
		};
		account.posts = 2819;
		const { client } = replay({ body: json });
		const answer = await client.instagram.creator('noorexample', { account: true, posts: 20 });
		expect(account.followers).toBeGreaterThan(0);
		expect(answer.data.account?.followers).toBe(account.followers);
		expect(answer.data.account?.posts).toBe(2819);
		const posts = list.items;
		expect(answer.data.posts?.items[0].caption).toBe(posts[0].caption);
		expect(answer.data.posts?.hasMore).toBe(true);
		expect(answer.meta.parts.map((p) => p.part).slice(0, 2)).toEqual(['account', 'posts']);
	});

	it('keeps a field added after generation', async () => {
		const json = structuredClone(FIXTURES['/v2/instagram/creator'].answer) as { data: { account: Json } };
		json.data.account.threads_followers = 12;
		const { client } = replay({ body: json });
		const answer = await client.instagram.creator('noorexample');
		expect((answer.data.account as Json).threads_followers).toBe(12);
	});

	it('names a failed part in errors and leaves it null', async () => {
		const body = {
			data: { account: { username: 'nike' }, ai: null },
			meta: { cost: '$0.0005', request_id: 'r', cached: false, parts: [] },
			errors: [{ part: 'ai', status: 502, code: 'upstream_error', message: 'x' }],
		};
		const { client } = replay({ body });
		const answer = await client.instagram.creator('nike', { account: true, ai: true });
		expect(answer.data.ai).toBeNull();
		expect(answer.errors?.map((e) => [e.part, e.code])).toEqual([['ai', 'upstream_error']]);
	});
});

const page = (items: number[], cursor: string | null, key = 'posts') => ({
	body: {
		data: { [key]: { items, next_cursor: cursor, has_more: cursor !== null } },
		meta: { cost: '$0.001', request_id: 'r', cached: false, parts: [] },
	},
});

/** One page of Meta's Ad Library search as the network sends it, trimmed to the fields these tests read. */
const adPage = (ids: string[]) => ({
	data: {
		ad_library_main: {
			search_results_connection: {
				edges: ids.map((ad_archive_id) => ({
					node: { collated_results: [{ ad_archive_id, page_id: '15087023444', targeted_or_reached_countries: [] }] },
				})),
			},
		},
	},
});
type AdPage = ReturnType<typeof adPage>;
const adIds = (native: unknown) =>
	(native as AdPage).data.ad_library_main.search_results_connection.edges.map(
		(e) => e.node.collated_results[0].ad_archive_id,
	);
const rawAds = (pages: AdPage[], cursor: string | null) => ({
	body: {
		data: { ads: { pages, next_cursor: cursor, has_more: cursor !== null } },
		meta: { cost: '$0.0016', request_id: 'r', cached: false, parts: [{ part: 'ads', raw: true }] },
	},
});

describe('pages', () => {
	it('reads the next page with the same part, its range and the cursor, and stops at the end', async () => {
		const { client, urls } = replay(page([1, 2], 'c1'), page([3], 'c2'), page([4], null));
		const answer = await client.instagram.creator('nike', {
			account: true,
			posts: 2,
			email: 'thorough',
			posts_since: '2025-01-01',
			cached: 'live',
		});
		const second = await answer.data.posts!.nextPage();
		expect(second?.items).toEqual([3]);
		expect(Object.fromEntries(urls[1].searchParams)).toEqual({
			handle: 'nike',
			include: 'posts:2',
			cached: 'live',
			posts_since: '2025-01-01',
			cursor: 'c1',
		});
		const third = await second!.nextPage();
		expect([third?.items, third?.hasMore, await third!.nextPage()]).toEqual([[4], false, null]);
		expect(urls).toHaveLength(3);
	});

	it("leaves another part's own options out of a list's next page, because the API refuses them without that part", async () => {
		const { client, urls } = replay(page([1], 'c1', 'followers'), page([2], null, 'followers'));
		const answer = await client.instagram.creator('nike', {
			posts: 20,
			followers: 50,
			posts_since: '2025-01-01',
			posts_speed: 'fast',
		});
		await answer.data.followers!.nextPage();
		expect(urls[0].searchParams.get('posts_speed')).toBe('fast');
		expect(Object.fromEntries(urls[1].searchParams)).toEqual({
			handle: 'nike',
			include: 'followers:50',
			cursor: 'c1',
		});
	});

	it("keeps a list's own speed and a subject named like a part on its next page", async () => {
		const posts = replay(page([1], 'c1'), page([2], null));
		const answer = await posts.client.instagram.creator('nike', { posts: 20, posts_speed: 'fast' });
		await answer.data.posts!.nextPage();
		expect(posts.urls[1].searchParams.get('posts_speed')).toBe('fast');

		const comments = replay(page([1], 'c1', 'comments'), page([2], null, 'comments'));
		const note = await comments.client.xiaohongshu.note({ note_id: 'n1', note: true, comments: 20 });
		await note.data.comments!.nextPage();
		expect(comments.urls[1].searchParams.get('note_id')).toBe('n1');
	});

	it('yields every item from a page on with for await, and stops when the loop breaks', async () => {
		const { client, urls } = replay(
			page([1, 2], 'c1', 'followers'),
			page([3], 'c2', 'followers'),
			page([4], null, 'followers'),
		);
		const answer = await client.instagram.creator('nike', { followers: 2 });
		const seen = [];
		for await (const follower of answer.data.followers!) {
			seen.push(follower);
			if (seen.length === 3) break;
		}
		expect(seen).toEqual([1, 2, 3]);
		expect(urls.map((u) => u.searchParams.get('cursor'))).toEqual([null, 'c1']);
	});

	it('ends the loop at the since date, where the API still answers a cursor to the older items', async () => {
		const first = page([1, 2], 'c1');
		const { client, urls } = replay({
			body: { ...first.body, meta: { ...first.body.meta, parts: [{ part: 'posts', stopped: 'since' }] } },
		});
		const answer = await client.instagram.creator('nike', { posts: 20, posts_since: '2026-12-01' });
		const seen = [];
		for await (const post of answer.data.posts!) seen.push(post);
		expect(seen).toEqual([1, 2]);
		expect(urls).toHaveLength(1);
		expect(answer.data.posts!.nextCursor).toBe('c1');
	});

	it('iterates one list part with the items method, named or in include', async () => {
		const first = replay(page([1, 2], 'c1'), page([3], null));
		const seen = [];
		for await (const post of first.client.instagram.creatorItems({ handle: 'nike', include: 'posts:200' }))
			seen.push(post);
		expect(seen).toEqual([1, 2, 3]);
		expect(first.urls.map((u) => u.searchParams.get('include'))).toEqual(['posts:200', 'posts:200']);
		await expect(first.client.instagram.creatorItems('nike', { posts: 2, followers: 2 }).next()).rejects.toThrow(
			'reads one list part',
		);
	});

	it("reads a list part sent raw as a Page of the network's own pages, which reads on with the cursor", async () => {
		const sent = rawAds([adPage(['1000000000000001', '1000000000000002']), adPage(['1000000000000003'])], 'c1');
		const { client, urls } = replay(sent, rawAds([adPage(['1000000000000004'])], null));
		const answer = await client.metaAds.advertiser('15087023444', { ads: 30, raw: ['ads'] });
		const ads = answer.data.ads!;
		expect(ads).toBeInstanceOf(Page);
		expect(ads.items.map(adIds)).toEqual([['1000000000000001', '1000000000000002'], ['1000000000000003']]);
		expect(JSON.parse(JSON.stringify(ads))).toEqual(sent.body.data.ads);
		const next = await ads.nextPage();
		expect([next?.items.map(adIds), next?.hasMore]).toEqual([[['1000000000000004']], false]);
		expect(urls.map((u) => [u.searchParams.get('include'), u.searchParams.get('cursor')])).toEqual([
			['ads:30:raw', null],
			['ads:30:raw', 'c1'],
		]);
	});

	it("yields the network's own pages of a list read raw with the items method", async () => {
		const { client } = replay(
			rawAds([adPage(['1000000000000001']), adPage(['1000000000000003'])], 'c1'),
			rawAds([], null),
		);
		const seen = [];
		for await (const native of client.metaAds.advertiserItems('15087023444', { ads: 30, raw: ['ads'] }))
			seen.push(adIds(native));
		expect(seen).toEqual([['1000000000000001'], ['1000000000000003']]);
	});

	it('hands over the items that fit before it throws for the job that reads the rest', async () => {
		const jobbed = { body: { ...page([1, 2], 'c1').body, jobs: [{ part: 'posts', id: 'job_1' }] } };
		const { client, urls } = replay(jobbed);
		const seen: unknown[] = [];
		const read = async () => {
			for await (const post of client.instagram.creatorItems('nike', { posts: 5000 })) seen.push(post);
		};
		await expect(read()).rejects.toThrow('crawl job job_1 reads the rest');
		expect(seen).toEqual([1, 2]);
		expect(urls).toHaveLength(1);
	});

	it('throws when the next page became a crawl job', async () => {
		const jobbed = { body: { data: { posts: null }, meta: {}, jobs: [{ part: 'posts', id: 'job_1' }] } };
		const { client } = replay(page([1], 'c1'), jobbed);
		const answer = await client.instagram.creator('nike', { posts: 1 });
		await expect(answer.data.posts!.nextPage()).rejects.toThrow('posts became crawl job job_1');
	});
});

describe('errors', () => {
	it.each([
		[400, BadRequestError],
		[401, AuthenticationError],
		[402, InsufficientBalanceError],
		[403, PermissionDeniedError],
		[404, NotFoundError],
		[429, RateLimitError],
		[500, ServerError],
		[503, ServerError],
		[409, VirevError],
	])('throws a %i as %o with its code, status and request id', async (status, Kind) => {
		const body = { error: { code: `code_${status}`, message: 'm', request_id: `req_${status}` } };
		const { client } = replay({ status, body });
		const err = await client.instagram.creator('nike').catch((e: unknown) => e);
		expect(err).toBeInstanceOf(Kind);
		expect(err).toBeInstanceOf(VirevError);
		expect(err).toMatchObject({ status, code: `code_${status}`, requestId: `req_${status}`, name: Kind.name });
	});

	it.each(['invalid_api_key', 'key_expired', 'key_deactivated'])(
		'throws a refused key whose body has only %s and its request id as an AuthenticationError',
		async (code) => {
			const body = { error: { code, request_id: 'req_401' } };
			const { client } = replay({ status: 401, body });
			const err = await client.instagram.creator('nike').catch((e: unknown) => e);
			expect(err).toBeInstanceOf(AuthenticationError);
			expect(err).toMatchObject({ status: 401, code, requestId: 'req_401', body });
		},
	);
});
