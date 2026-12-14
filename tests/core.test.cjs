const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
	APIFY_BASE,
	buildActorPlan,
	clampInt,
	normalizeDatasetItems,
	parseList,
	ValidationFailure,
} = require('../dist/nodes/CivicDataForge/core.js');

test('parseList splits commas and newlines and trims blanks', () => {
	assert.deepEqual(parseList(' a, b\n c , , '), ['a', 'b', 'c']);
	assert.deepEqual(parseList([' x ', '', 'y']), ['x', 'y']);
	assert.deepEqual(parseList(null), []);
});

test('clampInt bounds values and handles invalid input', () => {
	assert.equal(clampInt(500, 25, 1, 100), 100);
	assert.equal(clampInt(-5, 25, 1, 100), 1);
	assert.equal(clampInt('not-a-number', 25, 1, 100), 25);
	assert.equal(clampInt(42.9, 25, 1, 100), 42);
});

test('normalizeDatasetItems handles arrays, objects, primitives, and null', () => {
	assert.deepEqual(normalizeDatasetItems([{ a: 1 }, 'raw']), [{ a: 1 }, { value: 'raw' }]);
	assert.deepEqual(normalizeDatasetItems({ ok: true }), [{ ok: true }]);
	assert.deepEqual(normalizeDatasetItems(null), []);
});

test('buildActorPlan builds valid plans for all 12 CivicDataForge actors', () => {
	const cases = [
		[
			'aiCitationQa',
			{ urls: 'https://apify.com/, https://docs.apify.com/', expectedTerms: 'Apify' },
			'civicdataforge~ai-citation-qa',
			(b) => assert.deepEqual(b.urls, ['https://apify.com/', 'https://docs.apify.com/']),
		],
		[
			'amazonReviewDefects',
			{ asins: 'b09g9fphy6', marketplace: 'us', watchlist: 'fba-1' },
			'civicdataforge~amazon-review-defect-alerts',
			(b) => {
				assert.deepEqual(b.asins, ['B09G9FPHY6']);
				assert.equal(b.marketplace, 'US');
				assert.equal(b.watchlist, 'fba-1');
			},
		],
		[
			'atsJobs',
			{ boards: 'greenhouse:stripe, ashby:notion', keyword: 'engineer', onlyNewSinceLastRun: true },
			'civicdataforge~job-feed-cleanup',
			(b) => {
				assert.deepEqual(b.boards, ['greenhouse:stripe', 'ashby:notion']);
				assert.equal(b.onlyNewSinceLastRun, true);
			},
		],
		[
			'buildingPermits',
			{ city: 'chicago', limit: 15, minEstimatedCost: 50000 },
			'civicdataforge~permit-milestone-leads',
			(b) => {
				assert.equal(b.city, 'chicago');
				assert.equal(b.limit, 15);
				assert.equal(b.minEstimatedCost, 50000);
				assert.equal(b.includeStreet, true);
			},
		],
		[
			'bulkEmailVerifier',
			{ emails: 'support@apify.com, sales@apify.com' },
			'civicdataforge~bulk-email-verifier-deliverability',
			(b) => {
				assert.deepEqual(b.emails, ['support@apify.com', 'sales@apify.com']);
				assert.equal(b.deduplicate, true);
			},
		],
		[
			'googleAdsTransparency',
			{ domains: 'hubspot.com', maxAdsPerTarget: 25, auditLandingPage: true },
			'civicdataforge~google-ads-transparency-all-in',
			(b) => {
				assert.deepEqual(b.domains, ['hubspot.com']);
				assert.equal(b.maxAdsPerTarget, 25);
				assert.equal(b.auditLandingPage, true);
			},
		],
		[
			'linkedinAds',
			{ keyword: 'hubspot', maxAds: 12, enrichLandingPage: true, watchlist: 'li-1' },
			'civicdataforge~linkedin-ad-change-watch',
			(b) => {
				assert.equal(b.keyword, 'hubspot');
				assert.equal(b.maxAds, 12);
				assert.equal(b.enrichLandingPage, true);
			},
		],
		[
			'mobileReleaseBugs',
			{ appId: '324684580', platform: 'ios', maxReviews: 40 },
			'civicdataforge~mobile-release-incident-feed',
			(b) => {
				assert.equal(b.appId, '324684580');
				assert.equal(b.platform, 'ios');
				assert.equal(b.maxReviews, 40);
			},
		],
		[
			'redditBuyingIntent',
			{ subreddits: 'r/SaaS, smallbusiness', queries: 'recommend', minIntentScore: 40, onlyNewPosts: true },
			'civicdataforge~reddit-buying-intent-fast-scraper',
			(b) => {
				assert.deepEqual(b.subreddits, ['SaaS', 'smallbusiness']);
				assert.deepEqual(b.queries, ['recommend']);
				assert.equal(b.minIntentScore, 40);
				assert.equal(b.onlyNewPosts, true);
			},
		],
		[
			'retailPriceWatch',
			{ productUrls: 'https://www.scrapingcourse.com/ecommerce/product/abominable-hoodie/' },
			'civicdataforge~retail-price-stock-watch',
			(b) => assert.equal(b.productUrls.length, 1),
		],
		[
			'rfpAlerts',
			{ keyword: 'cybersecurity', maxResults: 10 },
			'civicdataforge~rfp-amendment-alerts',
			(b) => {
				assert.equal(b.keyword, 'cybersecurity');
				assert.equal(b.maxResults, 10);
			},
		],
		[
			'shortformTranscripts',
			{ videoUrls: 'https://www.youtube.com/watch?v=jNQXAC9IVRw' },
			'civicdataforge~shortform-video-transcript-extractor',
			(b) => {
				assert.deepEqual(b.videoUrls, ['https://www.youtube.com/watch?v=jNQXAC9IVRw']);
				assert.equal(b.extractHookAndCta, true);
			},
		],
	];

	for (const [op, params, expectedSlug, checkBody] of cases) {
		const plan = buildActorPlan(op, params);
		assert.equal(plan.operation, op);
		assert.equal(plan.actorSlug, expectedSlug);
		assert.ok(plan.url.startsWith(`${APIFY_BASE}/${expectedSlug}/run-sync-get-dataset-items?timeout=`));
		checkBody(plan.body);
	}
});

test('buildActorPlan rejects missing or invalid required inputs with ValidationFailure', () => {
	const badCases = [
		['aiCitationQa', {}, 'MISSING_URLS'],
		['amazonReviewDefects', { asins: 'BAD' }, 'INVALID_ASIN'],
		['atsJobs', { boards: '' }, 'MISSING_BOARDS'],
		['bulkEmailVerifier', { emails: '' }, 'MISSING_EMAILS'],
		['googleAdsTransparency', { domains: '' }, 'MISSING_DOMAINS'],
		['linkedinAds', {}, 'MISSING_LINKEDIN_QUERY'],
		['mobileReleaseBugs', { appId: '' }, 'MISSING_APP_ID'],
		['redditBuyingIntent', {}, 'MISSING_REDDIT_TARGET'],
		['retailPriceWatch', { productUrls: '' }, 'MISSING_PRODUCT_URLS'],
		['rfpAlerts', { keyword: '' }, 'MISSING_RFP_KEYWORD'],
		['shortformTranscripts', { videoUrls: '' }, 'MISSING_VIDEO_URLS'],
		['unknownOp', {}, 'UNKNOWN_OPERATION'],
	];

	for (const [op, params, expectedCode] of badCases) {
		assert.throws(
			() => buildActorPlan(op, params),
			(err) => err instanceof ValidationFailure && err.code === expectedCode,
		);
	}
});
