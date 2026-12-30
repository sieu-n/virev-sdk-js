# Creator Search API for TypeScript and JavaScript

[All docs](README.md) · [API reference](https://api.virev.ai/docs) · [README](../README.md)

Find creators and their posts in our index by words, niche, country, followers, engagement and brand work. Searches cost $1.00 per 1,000 searches with the Creator Search plan.

Install it with `npm install @virev/sdk` and set `VIREV_API_KEY` to your key from https://api.virev.ai/dashboard/keys.

```ts
import { Virev } from '@virev/sdk';

const client = new Virev(); // reads VIREV_API_KEY
```

## Endpoints

`client.request` calls each of these with the same key, retries and errors, and returns the JSON answer.

| Endpoint                            | What it reads                | Use it to                                         | Price                 |
| ----------------------------------- | ---------------------------- | ------------------------------------------------- | --------------------- |
| `POST /v2/creators/profiles/search` | Search creators              | Find creators by niche, country and audience size | $1.00 per 1,000 calls |
| `POST /v2/creators/posts/search`    | Search posts                 | Find posts by keyword, author or brand            | $1.00 per 1,000 calls |
| `GET /v2/creators/filter-options`   | Creator search filter values | See which countries and niches you can filter     | Free                  |

```ts
const data = await client.request('POST', '/v2/creators/profiles/search', { query: 'skincare' });
```
