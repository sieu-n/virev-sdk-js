// Compile-time tests of the SDK's typing, run by the package's check (tsc -p tsconfig.json), never executed. Each
// `@ts-expect-error` line is a call the compiler must refuse, and tsc fails when one of them compiles.
import {
	Page,
	Virev,
	type ContactFindResult,
	type InstagramCreatorAnswer,
	type JsonObject,
	type InstagramPost,
	type InstagramProfile,
} from '../src/index.ts';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
const same = <A, B>(_proof: Equal<A, B>) => undefined;

declare const client: Virev;

export async function firstCall() {
	// The parts as options, and the answer as typed objects.
	const answer = await client.instagram.creator('noorexample', { account: true, posts: 20 });
	same<typeof answer.data.account, InstagramProfile | null | undefined>(true);
	same<typeof answer.data.posts, Page<InstagramPost> | null | undefined>(true);
	const followers: number | null | undefined = answer.data.account?.followers;
	const firstCaption: string | null | undefined = answer.data.posts?.items[0]?.caption;
	const cost: string = answer.cost;
	const requestId: string = answer.requestId;
	const more: boolean | undefined = answer.data.posts?.hasMore;
	const next: Promise<Page<InstagramPost> | null> | undefined = answer.data.posts?.nextPage();
	for await (const post of answer.data.posts ?? []) {
		const id: string | null = post.id;
		void id;
	}
	void [followers, firstCaption, cost, requestId, more, next];
}

export async function webSearch() {
	const answer = await client.search.google('"Noemi Haverford"', { country: 'US', cached: 'live' });
	const dropped: boolean | null | undefined = answer.data.quotes_dropped;
	const url: string | null = answer.data.items[0].url;
	// @ts-expect-error mode=raw answers another shape, which client.request reads
	await client.search.google('nike', { mode: 'raw' });
	void [dropped, url];
}

export async function optionsTypeCheck() {
	await client.instagram.creator('@nike', { email: 'thorough', account: 'post_count', posts: true });
	await client.instagram.creator('https://www.instagram.com/nike/', {
		posts: 50,
		posts_since: new Date(),
		posts_until: '2025-09-30',
	});
	await client.instagram.creator('nike', { files: ['thumbnail', 'video'], cached: { posts: 'live' }, raw: ['posts'] });
	await client.instagram.creator({ url: 'https://www.instagram.com/nike/', ai: true });
	await client.tiktok.creator({ sec_uid: 'MS4wLjAB', posts: 5 });
	await client.metaAds.advertiser('Liquid Death', { ads: 20 });
	// The first form: an object with the subject field and the include string.
	const old = await client.instagram.creator({ handle: 'nike', include: 'account,posts:20' });
	same<typeof old.data.account, InstagramProfile | JsonObject | null | undefined>(true);

	// @ts-expect-error email takes true, 'fast' or 'thorough'
	await client.instagram.creator('nike', { email: 'deep' });
	// @ts-expect-error a count is a number, not a string
	await client.instagram.creator('nike', { posts: '20' });
	// @ts-expect-error ai takes only true or false
	await client.instagram.creator('nike', { ai: 3 });
	// @ts-expect-error email has no raw form
	await client.instagram.creator('nike', { email: true, raw: ['email'] });
	// @ts-expect-error ai keeps its own saved answer, so it takes no per-part cached
	await client.instagram.creator('nike', { ai: true, cached: { ai: 'live' } });
	// @ts-expect-error cached takes live, auto or cache_only
	await client.instagram.creator('nike', { cached: 'fresh' });
	// @ts-expect-error files takes the subject's file kinds
	await client.instagram.creator('nike', { files: ['banner'] });
	// @ts-expect-error a misspelled part
	await client.instagram.creator('nike', { post: 20 });
	// @ts-expect-error a misspelled option beside a right one
	await client.instagram.creator('nike', { posts: 20, posts_sinse: '2025-01-01' });
	// @ts-expect-error the subject goes first or in the object, not both
	await client.instagram.creator('nike', { url: 'https://www.instagram.com/nike/' });
	// @ts-expect-error an object call names its subject
	await client.instagram.creator({ posts: 20 });
	// @ts-expect-error a TikTok Shop has no raw form
	await client.tiktokShop.shop('7495993271965420185', { raw: true });
	// @ts-expect-error a YouTube channel has no tagged part
	await client.youtube.creator('@NASA', { tagged: true });
}

export async function storedViews() {
	const answer = await client.instagram.post('https://www.instagram.com/reel/AAAAAAAAAAA/', {
		views: true,
		cached: 'cache_only',
	});
	same<typeof answer.data.views, { count: number } | null | undefined>(true);
	const readAt: string | null | undefined = answer.meta.parts.find((p) => p.part === 'views')?.fetched_at;
	void readAt;
	await client.instagram.creator('nike', { posts: 20, posts_speed: 'fast' });

	// @ts-expect-error views answers our stored count, so it takes no per-part cached
	await client.instagram.post('AAAAAAAAAAA', { views: true, cached: { views: 'live' } });
	// @ts-expect-error views is not a list, so it takes no count
	await client.instagram.post('AAAAAAAAAAA', { views: 5 });
	// @ts-expect-error posts_speed takes only 'fast'
	await client.instagram.creator('nike', { posts: 20, posts_speed: 'slow' });
}

export async function rawParts() {
	const some = await client.instagram.creator('nike', { account: true, posts: 5, raw: ['posts'] });
	same<typeof some.data.account, InstagramProfile | null | undefined>(true);
	same<typeof some.data.posts, Page<JsonObject> | null | undefined>(true);
	const ads = await client.metaAds.advertiser('15087023444', { ads: 30, raw: ['ads'] });
	same<typeof ads.data.ads, Page<JsonObject> | null | undefined>(true);
	const all = await client.instagram.creator('nike', { account: true, raw: true });
	same<typeof all.data.account, JsonObject | null | undefined>(true);
	same<typeof all.data.email, ContactFindResult | null | undefined>(true);
	const answer: InstagramCreatorAnswer = await client.instagram.creator('nike');
	void answer;
}

export async function items() {
	for await (const post of client.instagram.creatorItems('nike', { posts: 200 })) {
		same<typeof post, InstagramPost>(true);
		// @ts-expect-error a list item carries no key, because /v2 answers stopped sending it
		void post.key;
	}
	for await (const item of client.instagram.creatorItems({ handle: 'nike', include: 'followers:500' })) void item;
	// @ts-expect-error account is not a list
	client.instagram.creatorItems('nike', { account: true });
	// @ts-expect-error the items iterator follows the cursor itself
	client.instagram.creatorItems('nike', { posts: 20, cursor: 'c1' });
}
