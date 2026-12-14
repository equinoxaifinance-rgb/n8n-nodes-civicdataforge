export const APIFY_BASE = 'https://api.apify.com/v2/acts';

export type OperationId =
	| 'aiCitationQa'
	| 'amazonReviewDefects'
	| 'atsJobs'
	| 'buildingPermits'
	| 'bulkEmailVerifier'
	| 'googleAdsTransparency'
	| 'linkedinAds'
	| 'mobileReleaseBugs'
	| 'redditBuyingIntent'
	| 'retailPriceWatch'
	| 'rfpAlerts'
	| 'shortformTranscripts';

export interface ActorRequestPlan {
	operation: OperationId;
	actorSlug: string;
	url: string;
	timeoutMs: number;
	body: Record<string, unknown>;
}

export class ValidationFailure extends Error {
	readonly code: string;

	constructor(code: string, message?: string) {
		super(message ?? code);
		this.code = code;
	}
}

export function parseList(raw: unknown): string[] {
	if (Array.isArray(raw)) {
		return raw.map((item) => String(item ?? '').trim()).filter(Boolean);
	}
	if (typeof raw !== 'string') return [];
	return raw
		.split(/[\r\n,]+/)
		.map((item) => item.trim())
		.filter(Boolean);
}

export function clampInt(raw: unknown, fallback: number, min: number, max: number): number {
	const num = Number(raw);
	if (!Number.isFinite(num)) return fallback;
	return Math.min(max, Math.max(min, Math.trunc(num)));
}

export function buildActorPlan(
	operation: OperationId,
	params: Record<string, unknown>,
): ActorRequestPlan {
	let actorSlug = '';
	let timeoutMs = 120_000;
	let body: Record<string, unknown> = {};

	switch (operation) {
		case 'aiCitationQa': {
			actorSlug = 'civicdataforge~ai-citation-qa';
			const urls = parseList(params.urls);
			const answerText = String(params.answerText ?? '').trim();
			const expectedTerms = parseList(params.expectedTerms);
			if (!urls.length && !answerText) {
				throw new ValidationFailure('MISSING_URLS', 'Provide at least one URL or AI answer text.');
			}
			body = {
				...(urls.length ? { urls } : {}),
				...(answerText ? { answerText } : {}),
				...(expectedTerms.length ? { expectedTerms } : {}),
			};
			break;
		}
		case 'amazonReviewDefects': {
			actorSlug = 'civicdataforge~amazon-review-defect-alerts';
			timeoutMs = 180_000;
			const asins = parseList(params.asins).map((a) => a.toUpperCase());
			if (!asins.length || asins.some((a) => !/^[A-Z0-9]{10}$/.test(a))) {
				throw new ValidationFailure('INVALID_ASIN', 'Provide one or more valid 10-character Amazon ASINs.');
			}
			body = {
				asins,
				marketplace: String(params.marketplace ?? 'US').toUpperCase(),
				watchlist: String(params.watchlist ?? 'fba-watch').trim() || 'fba-watch',
				maxReviewsPerAsin: clampInt(params.maxReviewsPerAsin, 25, 5, 100),
			};
			break;
		}
		case 'atsJobs': {
			actorSlug = 'civicdataforge~job-feed-cleanup';
			const boards = parseList(params.boards);
			if (!boards.length) {
				throw new ValidationFailure('MISSING_BOARDS', 'Provide at least one board (e.g. greenhouse:stripe, ashby:notion).');
			}
			const keyword = String(params.keyword ?? '').trim();
			body = {
				boards,
				...(keyword ? { keyword } : {}),
				maxJobsPerBoard: clampInt(params.maxJobsPerBoard, 50, 1, 500),
				watchlist: String(params.watchlist ?? 'ats-live').trim() || 'ats-live',
				onlyNewSinceLastRun: params.onlyNewSinceLastRun === true,
			};
			break;
		}
		case 'buildingPermits': {
			actorSlug = 'civicdataforge~permit-milestone-leads';
			const city = String(params.city ?? 'chicago').trim().toLowerCase();
			body = {
				city,
				limit: clampInt(params.limit, 25, 1, 2000),
				minEstimatedCost: clampInt(params.minEstimatedCost, 0, 0, 100_000_000),
				includeStreet: params.includeStreet !== false,
				...(city === 'nyc' ? { borough: String(params.borough ?? 'brooklyn').toLowerCase(), watchlist: String(params.watchlist ?? 'nyc-brooklyn').trim() || 'nyc-brooklyn' } : {}),
			};
			break;
		}
		case 'bulkEmailVerifier': {
			actorSlug = 'civicdataforge~bulk-email-verifier-deliverability';
			const emails = parseList(params.emails);
			if (!emails.length) {
				throw new ValidationFailure('MISSING_EMAILS', 'Provide at least one email address to verify.');
			}
			body = {
				emails,
				checkSmtp: params.checkSmtp !== false,
				checkCatchAll: params.checkCatchAll !== false,
				deduplicate: true,
			};
			break;
		}
		case 'googleAdsTransparency': {
			actorSlug = 'civicdataforge~google-ads-transparency-all-in';
			const domains = parseList(params.domains);
			if (!domains.length) {
				throw new ValidationFailure('MISSING_DOMAINS', 'Provide at least one advertiser domain (e.g. hubspot.com).');
			}
			body = {
				domains,
				region: String(params.region ?? '2840').trim() || '2840',
				maxAdsPerTarget: clampInt(params.maxAdsPerTarget, 40, 1, 500),
				auditLandingPage: params.auditLandingPage === true,
			};
			break;
		}
		case 'linkedinAds': {
			actorSlug = 'civicdataforge~linkedin-ad-change-watch';
			timeoutMs = 180_000;
			const keyword = String(params.keyword ?? '').trim();
			const advertiser = String(params.advertiser ?? '').trim();
			if (!keyword && !advertiser) {
				throw new ValidationFailure('MISSING_LINKEDIN_QUERY', 'Provide an advertiser name or keyword.');
			}
			body = {
				...(advertiser ? { advertiser } : {}),
				...(keyword ? { keyword } : {}),
				maxAds: clampInt(params.maxAds, 10, 1, 500),
				mode: String(params.mode ?? 'all'),
				enrichLandingPage: params.enrichLandingPage === true,
				...(params.watchlist ? { watchlist: String(params.watchlist).trim() } : {}),
			};
			break;
		}
		case 'mobileReleaseBugs': {
			actorSlug = 'civicdataforge~mobile-release-incident-feed';
			const appId = String(params.appId ?? '').trim();
			if (!appId) {
				throw new ValidationFailure('MISSING_APP_ID', 'Provide an iOS App Store ID or Google Play package ID.');
			}
			body = {
				appId,
				platform: String(params.platform ?? 'ios').toLowerCase() === 'android' ? 'android' : 'ios',
				country: String(params.country ?? 'us').trim().toLowerCase() || 'us',
				maxReviews: clampInt(params.maxReviews, 100, 10, 500),
			};
			break;
		}
		case 'redditBuyingIntent': {
			actorSlug = 'civicdataforge~reddit-buying-intent-fast-scraper';
			const queries = parseList(params.queries);
			const subreddits = parseList(params.subreddits).map((s) => s.replace(/^r\//i, ''));
			if (!queries.length && !subreddits.length) {
				throw new ValidationFailure('MISSING_REDDIT_TARGET', 'Provide at least one subreddit or search query.');
			}
			body = {
				...(queries.length ? { queries } : {}),
				...(subreddits.length ? { subreddits } : {}),
				sort: String(params.sort ?? 'new'),
				timeRange: String(params.timeRange ?? 'week'),
				maxPostsPerSource: clampInt(params.maxPostsPerSource, 25, 1, 250),
				classifyBuyingIntent: params.classifyBuyingIntent !== false,
				minIntentScore: clampInt(params.minIntentScore, 0, 0, 100),
				watchlist: String(params.watchlist ?? '').trim(),
				onlyNewPosts: params.onlyNewPosts === true,
			};
			break;
		}
		case 'retailPriceWatch': {
			actorSlug = 'civicdataforge~retail-price-stock-watch';
			const productUrls = parseList(params.productUrls);
			if (!productUrls.length) {
				throw new ValidationFailure('MISSING_PRODUCT_URLS', 'Provide at least one product or Shopify collection URL.');
			}
			body = {
				productUrls,
				maxCatalogProducts: clampInt(params.maxCatalogProducts, 50, 1, 250),
				watchlist: String(params.watchlist ?? 'retail-live').trim() || 'retail-live',
			};
			break;
		}
		case 'rfpAlerts': {
			actorSlug = 'civicdataforge~rfp-amendment-alerts';
			const keyword = String(params.keyword ?? '').trim();
			if (!keyword) {
				throw new ValidationFailure('MISSING_RFP_KEYWORD', 'Provide a search keyword for federal RFPs.');
			}
			body = {
				keyword,
				maxResults: clampInt(params.maxResults, 20, 1, 100),
				watchlist: String(params.watchlist ?? 'federal-rfp').trim() || 'federal-rfp',
			};
			break;
		}
		case 'shortformTranscripts': {
			actorSlug = 'civicdataforge~shortform-video-transcript-extractor';
			const videoUrls = parseList(params.videoUrls);
			if (!videoUrls.length) {
				throw new ValidationFailure('MISSING_VIDEO_URLS', 'Provide at least one YouTube, TikTok, or Reels URL.');
			}
			body = {
				videoUrls,
				extractHookAndCta: params.extractHookAndCta !== false,
				includeTimestamps: params.includeTimestamps !== false,
			};
			break;
		}
		default:
			throw new ValidationFailure('UNKNOWN_OPERATION', `Unsupported operation: ${String(operation)}`);
	}

	const timeoutSec = Math.floor(timeoutMs / 1000);
	return {
		operation,
		actorSlug,
		url: `${APIFY_BASE}/${actorSlug}/run-sync-get-dataset-items?timeout=${timeoutSec}`,
		timeoutMs,
		body,
	};
}

export function normalizeDatasetItems(response: unknown): Array<Record<string, unknown>> {
	if (Array.isArray(response)) {
		return response.map((item) =>
			item && typeof item === 'object' && !Array.isArray(item)
				? (item as Record<string, unknown>)
				: { value: item },
		);
	}
	if (response && typeof response === 'object') {
		return [response as Record<string, unknown>];
	}
	return [];
}
