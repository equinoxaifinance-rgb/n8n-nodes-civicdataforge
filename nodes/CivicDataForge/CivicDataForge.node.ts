import type {
	IDataObject,
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';
import {
	buildActorPlan,
	normalizeDatasetItems,
	ValidationFailure,
	type OperationId,
} from './core';

export class CivicDataForge implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'CivicDataForge',
		name: 'civicDataForge',
		icon: { light: 'file:cdf.svg', dark: 'file:cdf.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Run CivicDataForge live intelligence Actors for B2B leads, ad monitoring, e-commerce defects, and US public records',
		defaults: {
			name: 'CivicDataForge',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'civicDataForgeApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				default: 'publicRecords',
				options: [
					{
						name: 'Ad Intelligence',
						value: 'adIntelligence',
					},
					{
						name: 'E-Commerce & App',
						value: 'ecommerceApps',
					},
					{
						name: 'Lead Generation',
						value: 'leadGeneration',
					},
					{
						name: 'Public Records & AI QA',
						value: 'publicRecords',
					},
				],
			},

			// --- Operations per Resource ---
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['adIntelligence'] } },
				default: 'googleAdsTransparency',
				options: [
					{
						name: 'Google Ads Transparency',
						value: 'googleAdsTransparency',
						description: 'Extract live Google Ads Transparency Center creatives by domain with optional pixel audit',
						action: 'Scrape google ads transparency creatives',
					},
					{
						name: 'LinkedIn Ad Library',
						value: 'linkedinAds',
						description: 'Scrape LinkedIn Ad Library creatives with watchlist diffing and landing-page tech stack',
						action: 'Scrape linkedin ad library',
					},
					{
						name: 'Shortform Video Transcripts',
						value: 'shortformTranscripts',
						description: 'Extract YouTube, TikTok, and Reels transcripts with opening hook and CTA analysis',
						action: 'Extract shortform video transcripts',
					},
				],
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['ecommerceApps'] } },
				default: 'amazonReviewDefects',
				options: [
					{
						name: 'Amazon Review Defect Audit',
						value: 'amazonReviewDefects',
						description: 'Extract Amazon 5-star histograms, aspect pos/neg counts, and defect spikes with zero login',
						action: 'Audit amazon review defects',
					},
					{
						name: 'Mobile App Release Bugs',
						value: 'mobileReleaseBugs',
						description: 'Scrape live iOS App Store or Google Play reviews clustered by app version for bug spikes',
						action: 'Audit mobile app release bugs',
					},
					{
						name: 'Retail Price & Stock Watch',
						value: 'retailPriceWatch',
						description: 'Monitor product URLs or Shopify collections for price drops and restock changes',
						action: 'Monitor retail prices and stock',
					},
				],
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['leadGeneration'] } },
				default: 'redditBuyingIntent',
				options: [
					{
						name: 'ATS Jobs Scraper',
						value: 'atsJobs',
						description: 'Scrape live open roles from Greenhouse, Lever, Ashby, SmartRecruiters, and Workable',
						action: 'Scrape live ats job boards',
					},
					{
						name: 'Bulk Email Verifier',
						value: 'bulkEmailVerifier',
						description: 'Verify email deliverability, MX/SMTP, disposable domains, and catch-all status',
						action: 'Verify email addresses',
					},
					{
						name: 'Reddit Buying-Intent Leads',
						value: 'redditBuyingIntent',
						description: 'Scrape Reddit with built-in buying-intent scoring and scheduled watchlist deduplication',
						action: 'Find reddit buying intent leads',
					},
				],
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['publicRecords'] } },
				default: 'buildingPermits',
				options: [
					{
						name: 'AI Citation QA',
						value: 'aiCitationQa',
						description: 'Verify cited URLs from AI answers for HTTP status, canonicals, and soft-404s',
						action: 'Verify ai answer citations',
					},
					{
						name: 'Government RFP Tracker',
						value: 'rfpAlerts',
						description: 'Search live US federal RFPs on Grants.gov with deadline amendment diffing',
						action: 'Search and track federal rfps',
					},
					{
						name: 'US Building Permit Leads',
						value: 'buildingPermits',
						description: 'Extract live construction permits across 10 major US cities with project valuation filters',
						action: 'Fetch us building permit leads',
					},
				],
			},

			// --- US Building Permit Leads ---
			{
				displayName: 'City',
				name: 'city',
				type: 'options',
				default: 'chicago',
				displayOptions: { show: { resource: ['publicRecords'], operation: ['buildingPermits'] } },
				options: [
					{ name: 'Austin', value: 'austin' },
					{ name: 'Chicago', value: 'chicago' },
					{ name: 'Cincinnati', value: 'cincinnati' },
					{ name: 'Dallas', value: 'dallas' },
					{ name: 'DC Metro (Montgomery MD)', value: 'dc_metro_md' },
					{ name: 'Los Angeles', value: 'los_angeles' },
					{ name: 'New Orleans', value: 'new_orleans' },
					{ name: 'New York City', value: 'nyc' },
					{ name: 'San Francisco', value: 'san_francisco' },
					{ name: 'Seattle', value: 'seattle' },
				],
				description: 'US city open-data building permit feed to query',
			},
			{
				displayName: 'Minimum Project Value (USD)',
				name: 'minEstimatedCost',
				type: 'number',
				default: 0,
				displayOptions: { show: { resource: ['publicRecords'], operation: ['buildingPermits'] } },
				description: 'Only return permits with estimated project cost at or above this amount (0 for all)',
			},
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				default: 50,
				typeOptions: { minValue: 1, maxValue: 2000 },
				displayOptions: { show: { resource: ['publicRecords'], operation: ['buildingPermits'] } },
				description: 'Max number of results to return',
			},

			// --- Amazon Review Defect Audit ---
			{
				displayName: 'Amazon ASINs',
				name: 'asins',
				type: 'string',
				default: 'B09G9FPHY6',
				required: true,
				displayOptions: { show: { resource: ['ecommerceApps'], operation: ['amazonReviewDefects'] } },
				description: 'Comma-separated 10-character Amazon ASINs (e.g. B09G9FPHY6)',
			},
			{
				displayName: 'Marketplace',
				name: 'marketplace',
				type: 'options',
				default: 'US',
				displayOptions: { show: { resource: ['ecommerceApps'], operation: ['amazonReviewDefects'] } },
				options: [
					{ name: 'Australia (AU)', value: 'AU' },
					{ name: 'Canada (CA)', value: 'CA' },
					{ name: 'France (FR)', value: 'FR' },
					{ name: 'Germany (DE)', value: 'DE' },
					{ name: 'Japan (JP)', value: 'JP' },
					{ name: 'United Kingdom (UK)', value: 'UK' },
					{ name: 'United States (US)', value: 'US' },
				],
				description: 'Amazon storefront marketplace',
			},

			// --- Reddit Buying-Intent Leads ---
			{
				displayName: 'Subreddits',
				name: 'subreddits',
				type: 'string',
				default: 'smallbusiness, SaaS',
				displayOptions: { show: { resource: ['leadGeneration'], operation: ['redditBuyingIntent'] } },
				description: 'Comma-separated subreddit names without r/ prefix',
			},
			{
				displayName: 'Search Queries',
				name: 'queries',
				type: 'string',
				default: 'recommend',
				displayOptions: { show: { resource: ['leadGeneration'], operation: ['redditBuyingIntent'] } },
				description: 'Comma-separated keywords or buying-intent phrases',
			},
			{
				displayName: 'Max Posts Per Source',
				name: 'maxPostsPerSource',
				type: 'number',
				default: 10,
				typeOptions: { minValue: 1, maxValue: 250 },
				displayOptions: { show: { resource: ['leadGeneration'], operation: ['redditBuyingIntent'] } },
				description: 'Maximum Reddit posts to fetch per query/subreddit',
			},
			{
				displayName: 'Minimum Intent Score',
				name: 'minIntentScore',
				type: 'number',
				default: 0,
				typeOptions: { minValue: 0, maxValue: 100 },
				displayOptions: { show: { resource: ['leadGeneration'], operation: ['redditBuyingIntent'] } },
				description: 'Filter posts to those scoring at or above this buying-intent threshold (0-100)',
			},
			{
				displayName: 'Only Export New Posts',
				name: 'onlyNewPosts',
				type: 'boolean',
				default: false,
				displayOptions: { show: { resource: ['leadGeneration'], operation: ['redditBuyingIntent'] } },
				description: 'Whether to skip post IDs already exported in previous runs of this watchlist',
			},

			// --- Google Ads Transparency ---
			{
				displayName: 'Advertiser Domains',
				name: 'domains',
				type: 'string',
				default: 'hubspot.com',
				required: true,
				displayOptions: { show: { resource: ['adIntelligence'], operation: ['googleAdsTransparency'] } },
				description: 'Comma-separated advertiser domains (e.g. hubspot.com, shopify.com)',
			},
			{
				displayName: 'Max Ads Per Domain',
				name: 'maxAdsPerTarget',
				type: 'number',
				default: 20,
				typeOptions: { minValue: 1, maxValue: 500 },
				displayOptions: { show: { resource: ['adIntelligence'], operation: ['googleAdsTransparency'] } },
				description: 'Maximum Google Ads creatives to return per domain',
			},
			{
				displayName: 'Audit Landing Page Pixels',
				name: 'auditLandingPage',
				type: 'boolean',
				default: false,
				displayOptions: { show: { resource: ['adIntelligence'], operation: ['googleAdsTransparency'] } },
				description: 'Whether to inspect advertiser domains for CMS and ad tracking pixels',
			},

			// --- LinkedIn Ad Library / ATS / RFP Keyword ---
			{
				displayName: 'Keyword',
				name: 'keyword',
				type: 'string',
				default: 'hubspot',
				displayOptions: { show: { operation: ['linkedinAds', 'atsJobs', 'rfpAlerts'] } },
				description: 'Search keyword to filter results',
			},
			{
				displayName: 'Advertiser Name',
				name: 'advertiser',
				type: 'string',
				default: '',
				displayOptions: { show: { resource: ['adIntelligence'], operation: ['linkedinAds'] } },
				description: 'Optional exact advertiser name in LinkedIn Ad Library',
			},
			{
				displayName: 'Max Ads',
				name: 'maxAds',
				type: 'number',
				default: 10,
				typeOptions: { minValue: 1, maxValue: 500 },
				displayOptions: { show: { resource: ['adIntelligence'], operation: ['linkedinAds'] } },
				description: 'Maximum LinkedIn ads to extract',
			},
			{
				displayName: 'Enrich Landing Page Tech Stack',
				name: 'enrichLandingPage',
				type: 'boolean',
				default: false,
				displayOptions: { show: { resource: ['adIntelligence'], operation: ['linkedinAds'] } },
				description: 'Whether to detect CRM and analytics pixels on each ad landing page',
			},

			// --- ATS Jobs Scraper ---
			{
				displayName: 'ATS Boards',
				name: 'boards',
				type: 'string',
				default: 'greenhouse:stripe, ashby:notion',
				required: true,
				displayOptions: { show: { resource: ['leadGeneration'], operation: ['atsJobs'] } },
				description: 'Comma-separated boards in provider:token format (greenhouse, lever, ashby, smartrecruiters, workable)',
			},
			{
				displayName: 'Max Jobs Per Board',
				name: 'maxJobsPerBoard',
				type: 'number',
				default: 25,
				typeOptions: { minValue: 1, maxValue: 500 },
				displayOptions: { show: { resource: ['leadGeneration'], operation: ['atsJobs'] } },
				description: 'Maximum open roles to export per board',
			},
			{
				displayName: 'Only New Since Last Run',
				name: 'onlyNewSinceLastRun',
				type: 'boolean',
				default: false,
				displayOptions: { show: { resource: ['leadGeneration'], operation: ['atsJobs'] } },
				description: 'Whether to export only newly posted roles not seen in prior watchlist runs',
			},

			// --- Bulk Email Verifier ---
			{
				displayName: 'Email Addresses',
				name: 'emails',
				type: 'string',
				default: 'support@apify.com',
				required: true,
				displayOptions: { show: { resource: ['leadGeneration'], operation: ['bulkEmailVerifier'] } },
				description: 'Comma-separated email addresses to verify',
			},

			// --- Shortform Video Transcripts ---
			{
				displayName: 'Video URLs',
				name: 'videoUrls',
				type: 'string',
				default: 'https://www.youtube.com/watch?v=jNQXAC9IVRw',
				required: true,
				displayOptions: { show: { resource: ['adIntelligence'], operation: ['shortformTranscripts'] } },
				description: 'Comma-separated YouTube, TikTok, or Instagram Reels URLs',
			},

			// --- Mobile App Release Bugs ---
			{
				displayName: 'App ID',
				name: 'appId',
				type: 'string',
				default: '324684580',
				required: true,
				displayOptions: { show: { resource: ['ecommerceApps'], operation: ['mobileReleaseBugs'] } },
				description: 'Numeric Apple App Store ID or Google Play package ID',
			},
			{
				displayName: 'Platform',
				name: 'platform',
				type: 'options',
				default: 'ios',
				displayOptions: { show: { resource: ['ecommerceApps'], operation: ['mobileReleaseBugs'] } },
				options: [
					{ name: 'Android (Google Play)', value: 'android' },
					{ name: 'iOS (App Store)', value: 'ios' },
				],
				description: 'Mobile app store to scrape live reviews from',
			},
			{
				displayName: 'Max Reviews',
				name: 'maxReviews',
				type: 'number',
				default: 50,
				typeOptions: { minValue: 10, maxValue: 500 },
				displayOptions: { show: { resource: ['ecommerceApps'], operation: ['mobileReleaseBugs'] } },
				description: 'Maximum recent reviews to fetch and group by app version',
			},

			// --- Retail Price & Stock Watch ---
			{
				displayName: 'Product or Shopify Collection URLs',
				name: 'productUrls',
				type: 'string',
				default: 'https://www.scrapingcourse.com/ecommerce/product/abominable-hoodie/',
				required: true,
				displayOptions: { show: { resource: ['ecommerceApps'], operation: ['retailPriceWatch'] } },
				description: 'Comma-separated product URLs or Shopify collection URLs',
			},

			// --- Government RFP Tracker ---
			{
				displayName: 'Max Opportunities',
				name: 'maxResults',
				type: 'number',
				default: 10,
				typeOptions: { minValue: 1, maxValue: 100 },
				displayOptions: { show: { resource: ['publicRecords'], operation: ['rfpAlerts'] } },
				description: 'Maximum live federal RFP opportunities to return',
			},

			// --- AI Citation QA ---
			{
				displayName: 'Cited URLs',
				name: 'urls',
				type: 'string',
				default: 'https://apify.com/, https://docs.apify.com/',
				displayOptions: { show: { resource: ['publicRecords'], operation: ['aiCitationQa'] } },
				description: 'Comma-separated cited URLs to verify',
			},
			{
				displayName: 'Expected Claim Terms',
				name: 'expectedTerms',
				type: 'string',
				default: 'Apify',
				displayOptions: { show: { resource: ['publicRecords'], operation: ['aiCitationQa'] } },
				description: 'Optional comma-separated terms that should appear on the live cited page',
			},

			// --- Shared Watchlist Name ---
			{
				displayName: 'Watchlist Name',
				name: 'watchlist',
				type: 'string',
				default: 'n8n-default',
				displayOptions: {
					show: {
						operation: [
							'amazonReviewDefects',
							'atsJobs',
							'linkedinAds',
							'redditBuyingIntent',
							'retailPriceWatch',
							'rfpAlerts',
						],
					},
				},
				description: 'Reuse the same watchlist name across scheduled runs for stateful change tracking and deduplication',
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const operation = this.getNodeParameter('operation', i) as OperationId;
				const params: Record<string, unknown> = {};

				const getOpt = (name: string): unknown => {
					try {
						return this.getNodeParameter(name, i);
					} catch {
						return undefined;
					}
				};

				for (const field of [
					'city',
					'minEstimatedCost',
					'limit',
					'asins',
					'marketplace',
					'subreddits',
					'queries',
					'maxPostsPerSource',
					'minIntentScore',
					'onlyNewPosts',
					'domains',
					'maxAdsPerTarget',
					'auditLandingPage',
					'keyword',
					'advertiser',
					'maxAds',
					'enrichLandingPage',
					'boards',
					'maxJobsPerBoard',
					'onlyNewSinceLastRun',
					'emails',
					'videoUrls',
					'appId',
					'platform',
					'maxReviews',
					'productUrls',
					'maxResults',
					'urls',
					'expectedTerms',
					'watchlist',
				]) {
					const val = getOpt(field);
					if (val !== undefined) params[field] = val;
				}

				const plan = buildActorPlan(operation, params);
				const response = await this.helpers.httpRequestWithAuthentication.call(
					this,
					'civicDataForgeApi',
					{
						method: 'POST',
						url: plan.url,
						body: plan.body,
						json: true,
						timeout: plan.timeoutMs,
					},
				);

				const rows = normalizeDatasetItems(response);
				for (const row of rows) {
					returnData.push({
						json: row as IDataObject,
						pairedItem: { item: i },
					});
				}
			} catch (error) {
				const message =
					error instanceof ValidationFailure
						? error.message
						: error instanceof Error
							? error.message
							: 'CivicDataForge request failed';
				if (this.continueOnFail()) {
					returnData.push({
						json: { error: message },
						pairedItem: { item: i },
					});
					continue;
				}
				throw new NodeOperationError(this.getNode(), message, { itemIndex: i });
			}
		}

		return [returnData];
	}
}
