import { afterEach, describe, expect, it, vi } from 'vitest';
import { VERSION, Virev, VirevError } from '../src/index.ts';

type Call = { url: string; init: RequestInit };

function fakeFetch(...answers: Array<Response | Error>) {
	const calls: Call[] = [];
	const fetch = async (url: string, init: RequestInit) => {
		calls.push({ url, init });
		const answer = answers.shift();
		if (!answer) throw new Error(`no answer left for ${url}`);
		if (answer instanceof Error) throw answer;
		return answer;
	};
	return { calls, fetch };
}

const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
	new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });
const ok = (data: unknown) =>
	json(200, { data, meta: { cost: '$0.0005', balance: '$9.9995', request_id: 'req_1', parts: [] } });
const failure = (status: number, code: string, headers: Record<string, string> = {}) =>
	json(status, { error: { code, message: `${code} message`, request_id: `req_${status}` } }, headers);

function client(...answers: Array<Response | Error>) {
	const fake = fakeFetch(...answers);
	return { ...fake, virev: new Virev({ apiKey: 'kb_live_test', baseUrl: 'https://api.example/', fetch: fake.fetch }) };
}

afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllEnvs();
});

describe('requests', () => {
	it('sends the subject and the parts to read as the query, with the key and the SDK version', async () => {
		const { virev, calls } = client(ok({ account: { username: 'instagram' } }));
		const answer = await virev.instagram.creator({ handle: 'instagram', include: 'account,email,ai' });
		expect(answer.data.account).toEqual({ username: 'instagram' });
		expect(calls[0].url).toBe('https://api.example/v2/instagram/creator?handle=instagram&include=account%2Cemail%2Cai');
		const headers = calls[0].init.headers as Record<string, string>;
		expect(headers.Authorization).toBe('Bearer kb_live_test');
		expect(headers['User-Agent']).toBe(`virev-js/${VERSION}`);
		expect(calls[0].init.method).toBe('GET');
	});

	it('sends a web search with its options and answers the rows, with quotes_dropped beside them', async () => {
		const items = [{ rank: 1, title: 'Houston homes', url: 'https://www.instagram.com/p/1/' }];
		const { virev, calls } = client(ok({ query: '"Noemi Haverford"', quotes_dropped: true, items }));
		const answer = await virev.search.google('"Noemi Haverford"', { country: 'US', resolve_links: false });
		expect(calls[0].url).toBe(
			'https://api.example/v2/search/google?country=US&resolve_links=false&q=%22Noemi+Haverford%22',
		);
		expect([answer.data.quotes_dropped, answer.data.items[0].title, answer.cost]).toEqual([
			true,
			'Houston homes',
			'$0.0005',
		]);
	});

	it('names a snake_case platform in camelCase and keeps wire names in the query', async () => {
		const { virev, calls } = client(ok({ advertiser: null }));
		await virev.metaAds.advertiser({ name: 'Liquid Death', include: 'ads:20' });
		expect(calls[0].url).toBe('https://api.example/v2/meta_ads/advertiser?name=Liquid+Death&include=ads%3A20');
	});

	it('reads the key and base URL from the environment', async () => {
		vi.stubEnv('VIREV_API_KEY', 'kb_live_env');
		vi.stubEnv('VIREV_BASE_URL', 'https://staging.example');
		const fake = fakeFetch(ok({}));
		await new Virev({ fetch: fake.fetch }).request('GET', '/v1/account');
		expect(fake.calls[0].url).toBe('https://staging.example/v1/account');
		expect((fake.calls[0].init.headers as Record<string, string>).Authorization).toBe('Bearer kb_live_env');
	});

	it('refuses to start without a key', () => {
		vi.stubEnv('VIREV_API_KEY', '');
		expect(() => new Virev()).toThrow(/VIREV_API_KEY/);
	});

	it('sends a POST of the escape hatch as a JSON body', async () => {
		const { virev, calls } = client(ok({ id: 'x' }));
		await virev.request('POST', '/v1/contacts/find', { handle: 'nike', platform: 'instagram' });
		expect(calls[0].url).toBe('https://api.example/v1/contacts/find');
		expect(calls[0].init.body).toBe('{"handle":"nike","platform":"instagram"}');
	});

	it('returns a 202 answer whose lists became jobs as it is', async () => {
		const job = { id: 'job_1', status: 'queued', status_url: '/v1/jobs/job_1', results_url: '/v1/jobs/job_1/results' };
		const answer = {
			data: { posts: null },
			meta: { cost: '$0.0000', request_id: 'r' },
			jobs: [{ part: 'posts', ...job }],
		};
		const { virev, calls } = client(json(202, answer), json(200, { data: { batch_id: 'job_1' } }));
		expect(await virev.instagram.creator({ handle: 'instagram', include: 'posts:5000' })).toEqual(answer);
		await virev.jobs.get('job_1');
		expect(calls[1].url).toBe('https://api.example/v1/jobs/job_1');
	});
});

describe('errors and retries', () => {
	it('throws VirevError with the error envelope and does not retry a 400', async () => {
		const { virev, calls } = client(failure(400, 'invalid_request'));
		const err = await virev.instagram.creator({ handle: '' }).catch((e: unknown) => e);
		expect(err).toBeInstanceOf(VirevError);
		expect(err).toMatchObject({
			status: 400,
			code: 'invalid_request',
			message: 'invalid_request message',
			request_id: 'req_400',
		});
		expect(calls).toHaveLength(1);
	});

	it('names what a refused share link opens, and nothing on any other error', async () => {
		const refused = (error: object) =>
			client(json(400, { error })).virev.douyin.post({ url: 'https://v.douyin.com/x/' });
		const error = { code: 'invalid_request', message: 'm', request_id: 'r' };
		await expect(refused({ ...error, link_opens: 'account' })).rejects.toMatchObject({ link_opens: 'account' });
		await expect(refused(error)).rejects.toMatchObject({ link_opens: null });
	});

	it('waits the Retry-After seconds of a 429 before the retry', async () => {
		vi.useFakeTimers();
		const { virev, calls } = client(failure(429, 'rate_limited', { 'retry-after': '3' }), ok({ account: {} }));
		const pending = virev.instagram.creator({ handle: 'instagram' });
		await vi.advanceTimersByTimeAsync(0);
		expect(calls).toHaveLength(1);
		await vi.advanceTimersByTimeAsync(2999);
		expect(calls).toHaveLength(1);
		await vi.advanceTimersByTimeAsync(1);
		expect((await pending).data).toEqual({ account: {} });
		expect(calls).toHaveLength(2);
	});

	it('retries a 503 and a connection error, then gives up after maxRetries', async () => {
		vi.useFakeTimers();
		const { virev, calls } = client(
			failure(503, 'billing_unavailable'),
			new TypeError('fetch failed', { cause: { code: 'ECONNREFUSED' } }),
			failure(503, 'billing_unavailable'),
		);
		const pending = virev.youtube.creator({ handle: '@NASA' }).catch((e: unknown) => e);
		await vi.runAllTimersAsync();
		expect(await pending).toMatchObject({ status: 503, code: 'billing_unavailable' });
		expect(calls).toHaveLength(3);
	});

	const keysOf = (calls: Call[]) =>
		calls.map(({ init }) => (init.headers as Record<string, string>)['Idempotency-Key']);
	const BATCH = { endpoint: '/v2/instagram/creator', inputs: ['nike'] };

	it('sends every retry of a POST under one new Idempotency-Key, so a start whose answer was lost is bought once', async () => {
		vi.useFakeTimers();
		const { virev, calls } = client(
			failure(503, 'billing_unconfirmed'),
			ok({ batch_id: 's_1' }),
			ok({ batch_id: 's_2' }),
		);
		const pending = virev.request('POST', '/v2/batch', BATCH);
		await vi.runAllTimersAsync();
		expect(await pending).toMatchObject({ data: { batch_id: 's_1' } });
		await virev.request('POST', '/v2/batch', BATCH);
		const [first, retry, next] = keysOf(calls);
		expect(first).toMatch(/^[\x21-\x7e]{16,200}$/);
		expect(retry).toBe(first);
		expect(next).not.toBe(first);
	});

	it("sends the caller's own idempotencyKey, and no key with a GET that names none", async () => {
		const { virev, calls } = client(ok({}), ok({}));
		await virev.request('POST', '/v1/batch/trigger?operation=instagram.web_profile_info', [{ handle: 'nike' }], {
			idempotencyKey: 'order-1',
		});
		await virev.request('GET', '/v2/batch');
		expect(keysOf(calls)).toEqual(['order-1', undefined]);
		expect(calls[0].init.body).toBe('[{"handle":"nike"}]');
	});

	it('makes a key where there is no global crypto, as on Node 18', async () => {
		vi.stubGlobal('crypto', undefined);
		const { virev, calls } = client(ok({}), ok({}));
		await virev.request('POST', '/v2/batch', BATCH);
		await virev.request('POST', '/v2/batch', BATCH);
		vi.unstubAllGlobals();
		const keys = keysOf(calls);
		expect(new Set(keys).size).toBe(2);
		for (const key of keys) expect(key).toMatch(/^[\x21-\x7e]{16,200}$/);
	});

	it('does not retry a connection that dropped after the request was sent', async () => {
		const dropped = new TypeError('fetch failed', { cause: { code: 'ECONNRESET' } });
		const { virev, calls } = client(dropped, ok({ account: {} }));
		expect(await virev.instagram.creator({ handle: 'instagram' }).catch((e: unknown) => e)).toBe(dropped);
		expect(calls).toHaveLength(1);
	});

	it('maps a non-JSON error body to an http_<status> code', async () => {
		const fake = fakeFetch(new Response('<html>bad gateway</html>', { status: 502 }));
		const virev = new Virev({ apiKey: 'kb_live_test', maxRetries: 0, fetch: fake.fetch });
		const err = await virev.request('GET', '/v1/account').catch((e: unknown) => e);
		expect(err).toMatchObject({ status: 502, code: 'http_502', body: '<html>bad gateway</html>' });
	});
});

describe('items', () => {
	const read = (cursor: string | null, items: unknown[], key = 'posts') =>
		ok({ [key]: { items, next_cursor: cursor, has_more: cursor !== null } });

	it('stops when has_more is true but next_cursor is null, and when the caller breaks', async () => {
		const stalled = ok({ posts: { items: [2], next_cursor: null, has_more: true } });
		const first = client(read('c1', [1]), stalled, read('c3', [3]));
		const seen = [];
		for await (const item of first.virev.instagram.creatorItems({ handle: 'instagram', include: 'posts' }))
			seen.push(item);
		expect([seen, first.calls.length]).toEqual([[1, 2], 2]);
		const second = client(read('c1', [1, 2], 'ads'), read('c2', [3], 'ads'));
		for await (const item of second.virev.metaAds.advertiserItems({ name: '1', include: 'ads' })) if (item) break;
		expect(second.calls).toHaveLength(1);
	});

	it('throws when the list became a crawl job, because its count is past what one call answers', async () => {
		const jobbed = json(202, { data: { posts: null }, meta: {}, jobs: [{ part: 'posts', id: 'job_1' }] });
		const { virev } = client(jobbed);
		const items = virev.instagram.creatorItems({ handle: 'instagram', include: 'posts:5000' });
		await expect(items.next()).rejects.toThrow(/posts became crawl job job_1/);
	});
});
