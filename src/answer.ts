/** The answer of one subject call and its list parts, as typed objects over the JSON the API sent. */

/** A JSON object whose fields the SDK does not type, such as a part read with `raw`, the platform's own answer. */
export type JsonObject = { [key: string]: unknown };

/** A list part read with `raw`: the network's own pages, with the list's cursor. */
export type RawListJson = { pages: JsonObject[]; next_cursor?: string | null; has_more?: boolean };

/** Reads the next page of one list part with the call that answered it. */
export type ReadOn<T> = (cursor: string) => Promise<Page<T>>;

/**
 * One list part of an answer, such as `answer.data.posts`. It keeps the API's `items`, `next_cursor` and `has_more`, and
 * adds `hasMore`, `nextCursor`, `nextPage()` and `for await`, which yields every item from this page on across as many
 * calls as the list needs. Stop the loop when you have enough, because each call bills the items it reads. When a crawl
 * job reads the rest of the list, reading on past this page's items throws and names the job.
 */
export class Page<T> implements AsyncIterable<T> {
	readonly items: T[];
	readonly next_cursor: string | null;
	readonly has_more: boolean;
	/** Set when the list stopped because every source that reads it used its pages for the day. */
	declare readonly resumes_at?: string | null;
	/** The network's own count of the whole list as its first page states it, such as a TikTok video's comment total. Set
	 *  only where the network states one. */
	declare readonly total?: number | null;
	readonly #readOn: ReadOn<T> | null;
	readonly #reachedSince: boolean;
	readonly #jobId: string | null;

	constructor(
		json: { items: T[]; next_cursor?: string | null; has_more?: boolean },
		readOn: ReadOn<T> | null = null,
		reachedSince = false,
		jobId: string | null = null,
	) {
		Object.assign(this, json);
		this.items = json.items;
		this.next_cursor = json.next_cursor ?? null;
		this.has_more = Boolean(json.has_more);
		this.#readOn = readOn;
		this.#reachedSince = reachedSince;
		this.#jobId = jobId;
	}

	/** A list part read with `raw`, which the API sends as `{ pages, next_cursor, has_more }`: its items are the network's
	 *  own pages, and `toJSON()` gives the list as the API sent it. */
	static raw(
		json: RawListJson,
		readOn: ReadOn<JsonObject> | null = null,
		reachedSince = false,
		jobId: string | null = null,
	): Page<JsonObject> {
		const page = new Page<JsonObject>({ ...json, items: json.pages }, readOn, reachedSince, jobId);
		Object.defineProperty(page, 'items', { value: json.pages, enumerable: false });
		return page;
	}

	/** Whether the list goes on past this page. When a crawl job reads the rest, `nextPage()` throws and names it. False once the list reached the `since` date of the call, where `has_more` stays true
	 *  because `next_cursor` reads the older items. */
	get hasMore(): boolean {
		return !this.#reachedSince && this.has_more && this.next_cursor !== null;
	}

	get nextCursor(): string | null {
		return this.next_cursor;
	}

	get resumesAt(): string | null {
		return this.resumes_at ?? null;
	}

	/** The next items of this list, read with the same call and this page's cursor, or null at the end of the list or at the
	 *  `since` date of the call. Throws when a crawl job reads the rest. */
	async nextPage(): Promise<Page<T> | null> {
		if (this.#jobId)
			throw new Error(
				`crawl job ${this.#jobId} reads the rest of this list, because its count is past what one call answers; read it with jobs.results or ask for fewer`,
			);
		if (!this.hasMore) return null;
		if (!this.#readOn) throw new Error('this page did not come from a call, so it cannot read on');
		return this.#readOn(this.next_cursor!);
	}

	async *[Symbol.asyncIterator](): AsyncGenerator<T, void, undefined> {
		for (let page: Page<T> | null = this; page; page = await page.nextPage()) yield* page.items;
	}

	/** The list as the API sent it. */
	toJSON(): { items: T[]; next_cursor: string | null; has_more: boolean } {
		return { ...this };
	}
}

/** The fields of `meta` the answer reads its own getters from. */
interface MetaFields {
	cost: string;
	balance?: string;
	request_id: string;
}

/**
 * The answer of one subject call. `data`, `meta`, `errors` and `jobs` are the JSON the API sent, with each list part in
 * `data` a {@link Page}. A part that failed is null and named in `errors`, and a list past what one call answers
 * holds the items that fit, null when none did, and `jobs` names the crawl job that reads the rest.
 */
export class Answer<D> {
	declare readonly data: D;
	declare readonly meta: MetaFields;

	constructor(json: { data?: unknown; meta?: unknown }, data: D) {
		Object.assign(this, json);
		Object.defineProperty(this, 'data', { value: data, enumerable: true });
	}

	/** What the call cost, such as `$0.0505`. */
	get cost(): string {
		return this.meta?.cost;
	}

	/** The balance left after the call, such as `$9.95`. */
	get balance(): string | undefined {
		return this.meta?.balance;
	}

	get requestId(): string {
		return this.meta?.request_id;
	}
}

/** A subject's answer type: the JSON of `R` with `data` typed as `D`, whose list parts are pages. */
export type SubjectAnswer<R extends { data: unknown }, D> = Answer<D> & Omit<R, 'data'>;

/** A date as an ISO 8601 string, such as `2025-09-01`, or a `Date`, which the SDK sends as its ISO 8601 moment. */
export type DateInput = string | Date;

/** The parts `O` reads with `raw: true` or a `raw` list. */
export type RawNamed<O, All extends string> = O extends { raw: true }
	? All
	: O extends { raw: readonly (infer K)[] }
		? K & All
		: never;

type AsRaw<V> = NonNullable<V> extends Page<unknown> ? Page<JsonObject> | null : JsonObject | null;
type OrRaw<V> = NonNullable<V> extends Page<infer T> ? Page<T | JsonObject> | null : V | JsonObject;

/** `D`, the `data` of a call with options `O`, where a part read with `raw` is the platform's own JSON. An `include`
 *  string may name any part `:raw`, so with one each part in `All` may be either. */
export type Answered<D, O, All extends string> = [All] extends [never]
	? D
	: O extends { include: string }
		? { [K in keyof D]: K extends All ? OrRaw<D[K]> : D[K] }
		: [RawNamed<O, All>] extends [never]
			? D
			: { [K in keyof D]: K extends RawNamed<O, All> ? AsRaw<D[K]> : D[K] };

/** The item type of the list part `O` names, for an items iterator. */
export type ItemOf<D, O, Lists extends keyof D> = O extends { include: string }
	? { [K in Lists]: NonNullable<D[K]> extends Page<infer T> ? T : never }[Lists] | JsonObject
	: {
			[K in Lists & keyof O]: O extends { raw: true | readonly unknown[] }
				? JsonObject | (NonNullable<D[K]> extends Page<infer T> ? T : never)
				: NonNullable<D[K]> extends Page<infer T>
					? T
					: never;
		}[Lists & keyof O];

/** `O` with every key its options type `T` does not know typed `never`, so a misspelled option fails to compile. */
export type Exact<O, T> = O & { [K in Exclude<keyof O, keyof T>]: never };
