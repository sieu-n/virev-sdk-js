# @virev/sdk

The TypeScript client for the api.virev.ai v2 Social Data API. It has one namespace per network and one method per subject, such as `client.instagram.creator` and `client.instagram.post`, and it needs Node 18 or later, or any runtime with a global `fetch`. It has no runtime dependencies.

## Install

```sh
npm install @virev/sdk
```

The package ships ES modules with type declarations, built by `pnpm build` into `dist/`.

<!-- sdk-docs:start: scripts/repo/sdk-docs.mjs writes this block from openapi.json -->

## Platforms and endpoints

The API has 404 endpoints. The SDK has a typed method for 31 of them, and `client.request` calls the rest with the same key, retries and errors. Each page below lists one platform's endpoints with their prices.

### Networks

| Network                                                                                             | What you can read                                                                                                                                                                                                   | Typed methods | Endpoints |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | --------- |
| [Instagram](https://github.com/sieu-n/virev-sdk-js/blob/main/docs/instagram.md)                     | Creator, Post, Profile, Posts and reels, Story highlights, All story highlights, Post comments, Related accounts, Stories in a highlight, Profile from embed page and 29 more                                       | 2             | 40        |
| [Instagram DM](https://github.com/sieu-n/virev-sdk-js/blob/main/docs/instagram-dm.md)               | Send outreach and Check conversation                                                                                                                                                                                | 0             | 2         |
| [TikTok](https://github.com/sieu-n/virev-sdk-js/blob/main/docs/tiktok.md)                           | Creator, Video, Profile, Video transcript, Videos, Hashtag videos, Hashtag views and video count, Videos using a sound, Video search, Account search and 34 more                                                    | 2             | 45        |
| [YouTube](https://github.com/sieu-n/virev-sdk-js/blob/main/docs/youtube.md)                         | Channel, Video, Channel videos, Channel Shorts, Channel live streams, Channel playlists, Channel community posts, Community post, Playlist videos, Video search and 29 more                                         | 2             | 41        |
| [Meta Ads](https://github.com/sieu-n/virev-sdk-js/blob/main/docs/meta-ads.md)                       | Advertiser, Ad, Advertiser ads, Search ads, Advertiser suggestions, Ad reach and payer, Ad versions, Ad count, About an advertiser, Political ad targeting and 9 more                                               | 2             | 20        |
| [TikTok Shop](https://github.com/sieu-n/virev-sdk-js/blob/main/docs/tiktok-shop.md)                 | Product, Shop, Creator, TikTok Shop product search, TikTok Shop shop search, TikTok Shop category tree, TikTok Shop product, TikTok Shop product videos, TikTok Shop product creators, TikTok Shop shop and 13 more | 3             | 23        |
| [LinkedIn](https://github.com/sieu-n/virev-sdk-js/blob/main/docs/linkedin.md)                       | Person, Company, Post, Job, Member profile, Company with posts and stats, Open job count, Company jobs, Company by website, Company people and 15 more                                                              | 4             | 28        |
| [Facebook](https://github.com/sieu-n/virev-sdk-js/blob/main/docs/facebook.md)                       | Page, Post, Page photos, Page posts, Page reels, Page events, Group front page, Post comments, Comment replies, Video transcript and 31 more                                                                        | 2             | 43        |
| [Threads](https://github.com/sieu-n/virev-sdk-js/blob/main/docs/threads.md)                         | Person, Post, Profile, User posts, User replies, User reposts, User photos and videos, Post details, Post views, Post replies and 10 more                                                                           | 2             | 20        |
| [X (Twitter)](https://github.com/sieu-n/virev-sdk-js/blob/main/docs/x-twitter.md)                   | Person, Tweet, Tweet details, Tweet replies, Tweet thread, Tweet author, Profile, User tweets, Most liked tweets, User highlights and 21 more                                                                       | 2             | 31        |
| [Xiaohongshu](https://github.com/sieu-n/virev-sdk-js/blob/main/docs/xiaohongshu.md)                 | Creator, Note, Explore feed, Comment replies, Search suggestions, Hot searches, Note comments, Note transcript, Board notes, Search notes and 8 more                                                                | 2             | 20        |
| [Douyin](https://github.com/sieu-n/virev-sdk-js/blob/main/docs/douyin.md)                           | Creator, Video, Profile, Posts, Comments, Similar videos, Comment replies, Collection, Collections, Collection videos and 11 more                                                                                   | 2             | 22        |
| [Google Ads](https://github.com/sieu-n/virev-sdk-js/blob/main/docs/google-ads.md)                   | Advertiser ads, Ad, Advertiser, Advertiser search, Election ads, Election ad totals, Removed ads and Removed ad                                                                                                     | 0             | 8         |
| [LinkedIn Ad Library](https://github.com/sieu-n/virev-sdk-js/blob/main/docs/linkedin-ad-library.md) | Ad, Ad search, Company ads, Stored company ads and Stored ad                                                                                                                                                        | 0             | 5         |
| [TikTok Ad Library](https://github.com/sieu-n/virev-sdk-js/blob/main/docs/tiktok-ad-library.md)     | Top ads, Top ad, Top ad by second, Ad Library advertisers, Ad Library report and Ad Library totals                                                                                                                  | 0             | 6         |
| [Google Play](https://github.com/sieu-n/virev-sdk-js/blob/main/docs/google-play.md)                 | App reviews, Store charts, Search apps, Search suggestions, Developer's apps and Google Play app                                                                                                                    | 0             | 6         |
| [Google News](https://github.com/sieu-n/virev-sdk-js/blob/main/docs/google-news.md)                 | Google News search                                                                                                                                                                                                  | 0             | 1         |

### Tools

| Tool                                                                                                      | What it does                                                                                               | Typed methods | Endpoints |
| --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------- | --------- |
| [Web Search, Google and Bing](https://github.com/sieu-n/virev-sdk-js/blob/main/docs/web-search.md)        | Live Google and Bing organic results, one row per result.                                                  | 3             | 4         |
| [Creator Search, Find creators](https://github.com/sieu-n/virev-sdk-js/blob/main/docs/creator-search.md)  | Find creators and their posts in our index by words, niche, country, followers, engagement and brand work. | 0             | 3         |
| [Contacts, Find emails](https://github.com/sieu-n/virev-sdk-js/blob/main/docs/contacts.md)                | Emails, handles, websites and phones of a creator or brand, each with the page we found it on.             | 0             | 2         |
| [Datasets](https://github.com/sieu-n/virev-sdk-js/blob/main/docs/datasets.md)                             | Buy a list of creators or posts as CSV, JSON or NDJSON.                                                    | 0             | 6         |
| [Files, Delete files](https://github.com/sieu-n/virev-sdk-js/blob/main/docs/files.md)                     | Delete the files your calls saved to your workspace.                                                       | 0             | 1         |
| [Batch, Batch crawl API](https://github.com/sieu-n/virev-sdk-js/blob/main/docs/batch.md)                  | Run one call over a list of inputs as one job.                                                             | 0             | 10        |
| [Track](https://github.com/sieu-n/virev-sdk-js/blob/main/docs/track.md)                                   | Run a batch on a schedule and keep every run, so a follower count becomes a series.                        | 0             | 7         |
| [Crawl, Scrape a URL](https://github.com/sieu-n/virev-sdk-js/blob/main/docs/crawl.md)                     | Scrape any URL with `POST /v2/raw/crawl/web-scraping-api`.                                                 | 0             | 1         |
| [Crawl jobs, Job status and results](https://github.com/sieu-n/virev-sdk-js/blob/main/docs/crawl-jobs.md) | Check a job and download its results.                                                                      | 3             | 3         |
| [Account, Balance, usage and billing](https://github.com/sieu-n/virev-sdk-js/blob/main/docs/account.md)   | Read your organization's balance, usage and billing.                                                       | 0             | 6         |

## Typed methods

| Method                         | Endpoint                        | Use it to                                         | Parts                                                                                                                            |
| ------------------------------ | ------------------------------- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `client.instagram.creator()`   | `GET /v2/instagram/creator`     | Vet a creator's stats, posts and email            | account, posts, followers, following, email, ai, similar, tagged, highlights, stories, about                                     |
| `client.instagram.post()`      | `GET /v2/instagram/post`        | Check how one post performed and who engaged      | post, comments, likers, shares, views                                                                                            |
| `client.tiktok.creator()`      | `GET /v2/tiktok/creator`        | Vet a creator's reach, videos and email           | account, posts, followers, following, email, playlists, reposts, stories, mentions, stats, live, collections, liked, transcripts |
| `client.tiktok.post()`         | `GET /v2/tiktok/post`           | Check how one video performed and why             | post, comments, transcript, related                                                                                              |
| `client.youtube.creator()`     | `GET /v2/youtube/creator`       | Get a channel's videos, stats and contact email   | account, posts, shorts, lives, email, stats, playlists, podcasts, releases, courses, featured_channels, community_posts, store   |
| `client.youtube.post()`        | `GET /v2/youtube/post`          | Check a video's comments, transcript and sponsors | post, comments, related, live_chat, transcript, subtitles, sponsors                                                              |
| `client.metaAds.advertiser()`  | `GET /v2/meta_ads/advertiser`   | See every ad a brand runs on Meta                 | advertiser, ads, about, targeting, ads_count, email                                                                              |
| `client.metaAds.ad()`          | `GET /v2/meta_ads/ad`           | Study one ad's copy, creative and countries       | ad, audience, products, versions                                                                                                 |
| `client.tiktokShop.product()`  | `GET /v2/tiktok_shop/product`   | Check a product's price, sales and its sellers    | product, videos, creators                                                                                                        |
| `client.tiktokShop.shop()`     | `GET /v2/tiktok_shop/shop`      | Size up a shop from its saved data                | shop, products, creators, videos                                                                                                 |
| `client.tiktokShop.creator()`  | `GET /v2/tiktok_shop/creator`   | See what a creator sells, from saved data         | creator, videos, email                                                                                                           |
| `client.linkedin.person()`     | `GET /v2/linkedin/person`       | Research a decision maker before you pitch        | profile                                                                                                                          |
| `client.linkedin.company()`    | `GET /v2/linkedin/company`      | Research a company's posts, hiring and ads        | account, posts, jobs, job_count, ads, people                                                                                     |
| `client.linkedin.post()`       | `GET /v2/linkedin/post`         | Read a post and its first 10 comments             | post, author                                                                                                                     |
| `client.linkedin.job()`        | `GET /v2/linkedin/job`          | Read one opening to spot buying signals           | job                                                                                                                              |
| `client.facebook.page()`       | `GET /v2/facebook/page`         | Research a Page's followers, posts and events     | page, posts, reels, photos, events, videos, albums, tagged_photos, about, followers, following, email                            |
| `client.facebook.post()`       | `GET /v2/facebook/post`         | Check one post and what people say                | post, comments, transcript, author, reactions, shares                                                                            |
| `client.threads.creator()`     | `GET /v2/threads/creator`       | Vet a person's reach and posts on Threads         | account, posts, replies, reposts, media, email, about                                                                            |
| `client.threads.post()`        | `GET /v2/threads/post`          | Check how one post did and who replied            | post, views, comments, thread, parents                                                                                           |
| `client.x.creator()`           | `GET /v2/x/creator`             | Vet a person's reach and tweets on X              | account, posts, top_posts, highlights, similar                                                                                   |
| `client.x.post()`              | `GET /v2/x/post`                | Check how one tweet did and who replied           | post, comments, thread, author, transcript, edits                                                                                |
| `client.xiaohongshu.creator()` | `GET /v2/xiaohongshu/creator`   | Vet a Xiaohongshu creator's reach and notes       | account                                                                                                                          |
| `client.xiaohongshu.note()`    | `GET /v2/xiaohongshu/note`      | Check how one note performed and who engaged      | note, comments                                                                                                                   |
| `client.douyin.creator()`      | `GET /v2/douyin/creator`        | Vet a Douyin creator's reach and videos           | account, posts                                                                                                                   |
| `client.douyin.post()`         | `GET /v2/douyin/post`           | Check how one video performed and who commented   | post, comments, related                                                                                                          |
| `client.search.google()`       | `GET /v2/search/google`         | See who ranks on Google for a keyword             |                                                                                                                                  |
| `client.search.bing()`         | `GET /v2/search/bing`           | See who ranks on Bing for a keyword               |                                                                                                                                  |
| `client.search.duckduckgo()`   | `GET /v2/search/duckduckgo`     | See who ranks on DuckDuckGo for a keyword         |                                                                                                                                  |
| `client.jobs.get()`            | `GET /v1/jobs/{job_id}`         | Read a crawl job                                  |                                                                                                                                  |
| `client.jobs.results()`        | `GET /v1/jobs/{job_id}/results` | Read a crawl job's results                        |                                                                                                                                  |
| `client.jobs.cancel()`         | `POST /v1/jobs/{job_id}/cancel` | Stop a crawl job                                  |                                                                                                                                  |

## Example notebooks

| Notebook                                                                                                      | What it shows                             |
| ------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| [examples/01_quickstart.ipynb](https://github.com/sieu-n/virev-sdk-js/blob/main/examples/01_quickstart.ipynb) | Get started with the Virev TypeScript SDK |

[docs/README.md](https://github.com/sieu-n/virev-sdk-js/blob/main/docs/README.md) is the map of these pages, which describe version 0.7.0, and https://api.virev.ai/docs is the full API reference.

<!-- sdk-docs:end -->

## First call

The client reads `VIREV_API_KEY` and `VIREV_BASE_URL` from the environment when you pass no options. The base URL defaults to `https://api.virev.ai`.

```ts
import { Virev } from '@virev/sdk';

const client = new Virev({ apiKey: 'kb_live_...' });

const answer = await client.instagram.creator('nike', { account: true, posts: 20 });
console.log(answer.data.account?.followers, answer.data.posts?.items[0]?.caption);
console.log(answer.cost, answer.requestId);
```

Each network is a namespace and each subject a method, such as `client.instagram.creator` and `client.metaAds.advertiser`. The first argument is the subject: a handle, `@handle` or a profile link for a creator, and a link for a post. To pass the subject by another field, such as TikTok's `sec_uid`, put it in the options object instead: `client.tiktok.creator({ sec_uid: 'MS4wLjAB...', posts: 5 })`.

## Options

Each part of a subject is its own option. `true` reads the part, a list part takes a count (`posts: 200`), and a part with settings takes the word, such as `email: 'thorough'` or `account: 'post_count'`. With no part named, the call reads the subject's default parts. Your editor completes every part and option, and a wrong word, such as `email: 'deep'`, fails to compile.

```ts
await client.instagram.creator('@nike', {
	posts: 100,
	email: 'thorough',
	posts_since: new Date('2025-09-01'),
	files: ['thumbnail', 'video'],
	cached: 'live',
});
```

- `raw: true` or `raw: ['posts']` reads those parts as the platform sent them. Such a part answers the platform's own JSON object, and a list part answers a `Page` whose items are the network's own pages, typed `JsonObject`.
- `cached` takes `'live'`, `'auto'` or `'cache_only'` for the whole call, or an object such as `{ posts: 'live' }` for single parts.
- A `<part>_since` or `<part>_until` option takes a `Date` or an ISO 8601 string such as `'2025-09-01'`.
- Options keep the API's names, such as `posts_since` and `callback_url`.
- `callback_authorization` is the `Authorization` header of the POST to `callback_url`, such as `'Bearer <your secret>'`. The client sends it as a header, never in the URL.

The API's comma list still works: `client.instagram.creator({ handle: 'nike', include: 'account,posts:20' })` sends the same query as `client.instagram.creator('nike', { account: true, posts: 20 })`. Part options, `raw` or a per-part `cached` beside `include` throw a `TypeError` before any request, and a value the API would refuse, such as `posts: 0`, throws a `RangeError`.

## Answers

`answer.data` holds each part you asked for under its key, typed from the API's answer schemas. `answer.cost`, `answer.balance` and `answer.requestId` come from `answer.meta`. A part that failed is `null`, costs nothing and is named in `answer.errors`. The call still answers 200 and the client does not throw. A field the API adds after your SDK version stays in the object, so `JSON.stringify(answer)` gives the JSON the API sent.

## Lists

A list part, such as `answer.data.posts`, is a `Page` with `items`, `hasMore`, `nextCursor` and `nextPage()`, which reads the next items with the same call and returns `null` at the end. `for await` over a page yields every item from that page on, across as many calls as the list needs.

```ts
const answer = await client.instagram.creator('nike', { posts: 50 });
let seen = 0;
for await (const post of answer.data.posts ?? []) {
	console.log(post.id, post.caption);
	if (++seen === 100) break;
}
```

The `...Items` method of a subject takes one list part and yields each item, so `client.instagram.creatorItems('nike', { posts: 200 })` starts the same loop without the first answer. Neither has a limit of its own, and each call bills the items it reads, so stop the loop when you have what you need.

## Jobs

A count past the most one call answers gives you the items that fit, and a crawl job reads the rest. The list's key in `data` holds those items, or is `null` when none came back, and `answer.jobs` names the job. When nothing but jobs came back, the call answers 202, and the method returns that answer as it is. A `for await` loop over the page and the `...Items` methods yield the items that fit and then throw an error that names the job. `nextPage()` throws the same error.

```ts
const answer = await client.instagram.creator('nike', { posts: 5000 });
for (const { id } of answer.jobs ?? []) {
	const job = await client.jobs.get(id);
	if (job.data.status === 'ready') console.log((await client.jobs.results(id)).data.results);
}
```

`client.jobs.cancel(id)` cancels a job.

## Errors

A non-2xx answer throws `VirevError` with `status`, `code`, `message`, `requestId` and the raw `body`. Each common status throws its own subclass: `BadRequestError` 400, `AuthenticationError` 401, `InsufficientBalanceError` 402, `PermissionDeniedError` 403, `NotFoundError` 404, `RateLimitError` 429 and `ServerError` for a 5xx. When a share link opens another kind than the call reads, `link_opens` says which, such as `account`; it is `null` on every other error.

```ts
import { InsufficientBalanceError, NotFoundError, VirevError } from '@virev/sdk';

try {
	await client.instagram.creator('no-such-account-here', { account: true });
} catch (err) {
	if (err instanceof NotFoundError) console.log('no such account');
	else if (err instanceof InsufficientBalanceError) console.log('top up at https://api.virev.ai/dashboard');
	else if (err instanceof VirevError) console.log(err.status, err.code, err.requestId);
	else throw err;
}
```

## Retries and timeouts

The client retries a 429, 500, 502, 503 or 504 answer. A failed read is never billed, and every retry of a POST sends the same `Idempotency-Key`, so a batch or dataset is bought once. A start the API could not confirm answers `billing_unconfirmed`: a 503 when the call has a key, which the client retries, and a 409 when it has none. It also retries a connection that failed before the request was sent, such as a refused connection or a DNS error. A connection that drops after the request was sent is not retried, because the server may have billed the read. It waits the `Retry-After` seconds of the answer, or 0.5 s, 1 s and so on with jitter when there is none. It retries twice by default; set `maxRetries` to change that. It does not retry any other 4xx answer.

The client sets no timeout, because an `email: 'thorough'` read can take about 30 s. Pass `timeout` in milliseconds to set one. A timed-out request is not retried, for the same reason.

## Other routes

`client.request(method, path, params)` calls any route, typed or not, with the same key, retries and errors. GET sends `params` as the query, and POST sends them as a JSON body.

```ts
const profile = await client.request('GET', '/v2/stored/instagram/profile', { handle: 'nike' });
```

To repeat a batch or a dataset buy yourself, such as after a crash or a timeout, pass your own `idempotencyKey`. The same key with the same order answers the first batch and is not charged again.

```ts
const body = { endpoint: '/v2/instagram/creator', inputs: ['nike', 'adidas'] };
const orderId = 'creators-2026-12-26';
const batch = await client.request('POST', '/v2/batch', body, { idempotencyKey: orderId });
```

## Development

`src/generated.ts` holds every type, part and option, and `scripts/generate.mjs` writes it from `openapi.json`, a trimmed copy of the API's OpenAPI document. Each subject's parts and their settings come from its `x-parts`, and the answer types from its answer schemas, so a new part, setting or field arrives by regenerating. `src/client.ts`, `src/query.ts` and `src/answer.ts` are the hand-written part.

1. To refresh the snapshot and the code, set `VIREV_OPENAPI_URL` to the OpenAPI document to read and run `node scripts/generate.mjs` in this folder.
2. To rebuild the code from the committed snapshot only, run `node scripts/generate.mjs --from-snapshot`.
3. To run the offline tests, run `npm install`, then `npx vitest run tests/client.test.ts tests/named-options.test.ts tests/answers.test.ts`. Each run writes `src/generated.ts` from the snapshot first.
4. To check the types, run `npm run check`, which writes `src/generated.ts` from the snapshot and runs `tsc`. `tests/types.check.ts` holds calls that must not compile, such as `email: 'deep'`.
5. The tables between the `sdk-docs` markers in this README and every page under `docs/` are written from the same `openapi.json` in Virev's main repository, which keeps it once for both SDKs in `packages/virev-sdk-shared`, so edit it there. The answers in `tests/fixtures/answers.json` are invented from it, and the notebooks under `examples/` keep no outputs, so run a cell to see its answer.

## Source

Each release copies this SDK here from Virev's main repository, where it is written, so a pull request here is overwritten by the next release. Write to team@virev.ai about a bug or a change.
