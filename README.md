# n8n-nodes-civicdataforge

Official n8n community node for **[CivicDataForge](https://apify.com/civicdataforge)** — run 12 live intelligence Apify Actors directly inside n8n workflows and AI Agents (`usableAsTool: true`) with zero external runtime dependencies.

## Resources & Operations

| Resource | Operation | Backing Actor |
|---|---|---|
| **Ad Intelligence** | Google Ads Transparency | `civicdataforge/google-ads-transparency-all-in` |
| **Ad Intelligence** | LinkedIn Ad Library | `civicdataforge/linkedin-ad-change-watch` |
| **Ad Intelligence** | Shortform Video Transcripts | `civicdataforge/shortform-video-transcript-extractor` |
| **E-Commerce & App** | Amazon Review Defect Audit | `civicdataforge/amazon-review-defect-alerts` |
| **E-Commerce & App** | Mobile App Release Bugs | `civicdataforge/mobile-release-incident-feed` |
| **E-Commerce & App** | Retail Price & Stock Watch | `civicdataforge/retail-price-stock-watch` |
| **Lead Generation** | ATS Jobs Scraper | `civicdataforge/job-feed-cleanup` |
| **Lead Generation** | Bulk Email Verifier | `civicdataforge/bulk-email-verifier-deliverability` |
| **Lead Generation** | Reddit Buying-Intent Leads | `civicdataforge/reddit-buying-intent-fast-scraper` |
| **Public Records & AI QA** | AI Citation QA | `civicdataforge/ai-citation-qa` |
| **Public Records & AI QA** | Government RFP Tracker | `civicdataforge/rfp-amendment-alerts` |
| **Public Records & AI QA** | US Building Permit Leads | `civicdataforge/permit-milestone-leads` |

## Installation

### Self-Hosted n8n
1. Open **Settings → Community Nodes** in your n8n instance.
2. Select **Install** and enter `n8n-nodes-civicdataforge`.
3. Restart or reload the editor if prompted.

### Credential Setup
1. Create a free or paid Apify account at [apify.com](https://apify.com) and copy your personal API token from **Settings → Integrations**.
2. In n8n, create a new **CivicDataForge API** credential and paste your token into **Apify API Token**.
3. Click **Test** — n8n verifies the token with a read-only `GET https://api.apify.com/v2/users/me` request.

## AI Agent Tool Usage

This node sets `usableAsTool: true`, so you can attach **CivicDataForge** directly as a tool to any n8n AI Agent node alongside your workflows.

## Stateful Watchlists

Operations that support change-tracking (`Amazon Review Defect Audit`, `ATS Jobs Scraper`, `LinkedIn Ad Library`, `Reddit Buying-Intent Leads`, `Retail Price & Stock Watch`, and `Government RFP Tracker`) accept a **Watchlist Name**. Reuse the same watchlist name across scheduled n8n runs to track deltas, detect spikes, and avoid duplicate exports.

## Development & Verification

This package has **zero runtime dependencies** (`peerDependencies: { "n8n-workflow": "*" }`) and publishes from GitHub Actions with npm SLSA `--provenance` attestation.

```bash
npm ci --ignore-scripts
npm run typecheck
npm run build
npm test
npm run lint
```

## License

MIT — see [LICENSE](LICENSE).
