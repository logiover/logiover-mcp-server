# Logiover MCP Server — 20 Real-Time Web Data Tools for Claude, Cursor & Windsurf

Give your AI agents sub-second access to 20 edge-cached JSON REST APIs across Logiover's **30-API RapidAPI Fleet** (free BASIC tier on every API, Zero-500 JSON envelope) with zero headless browser or proxy maintenance.

- **Free RapidAPI Keys ($0 BASIC Tier on All 30 APIs):** https://rapidapi.com/user/logiover
- **Full OpenAPI Docs & n8n Templates:** https://logiover.com/apis/
- **Machine-Readable Catalog (`llms.txt`):** https://logiover.com/llms.txt

## Included MCP Tools (20)

| Tool | Description | RapidAPI Hub |
|---|---|---|
| `url_to_markdown` | Convert any URL to clean LLM Markdown for RAG | [Subscribe Free](https://rapidapi.com/logiover/api/web-page-to-clean-llm-markdown-api) |
| `youtube_transcript` | Timestamped YouTube transcripts & captions (no v3 quota) | [Subscribe Free](https://rapidapi.com/logiover/api/youtube-transcript-chapters-video-data) |
| `google_serp_search` | Live Google SERP, PAA & AI Overview | [Subscribe Free](https://rapidapi.com/logiover/api/google-serp-ai-overview-real-time-scraper) |
| `shopify_bestsellers` | Competitor Shopify best sellers, SKU pricing & stock | [Subscribe Free](https://rapidapi.com/logiover/api/shopify-store-spy-best-sellers-tracker) |
| `amazon_product_details` | Real-time Amazon ASIN BuyBox prices & ratings | [Subscribe Free](https://rapidapi.com/logiover/api/real-time-amazon-product-offers-reviews) |
| `google_maps_search` | Local business discovery, websites & ratings | [Subscribe Free](https://rapidapi.com/logiover/api/google-maps-local-business-reviews-scraper1) |
| `company_enrich_domain` | Company domain to public emails & social profiles | [Subscribe Free](https://rapidapi.com/logiover/api/company-domain-to-email-socials-finder) |
| `validate_email_mx_rdap` | Disposable email, live MX & RDAP domain age check | [Subscribe Free](https://rapidapi.com/logiover/api/disposable-email-domain-age-mx-validator) |
| `extract_pdf_text` | Remote PDF URL to structured text & tables | [Subscribe Free](https://rapidapi.com/logiover/api/pdf-table-structured-text-extractor-api) |
| `search_remote_tech_jobs` | Live remote tech & AI jobs across ATS feeds | [Subscribe Free](https://rapidapi.com/logiover/api/remote-tech-jobs-hiring-feed-aggregator) |
| `sec_edgar_filings` | SEC EDGAR 10-K/10-Q/8-K filings & archive URLs | [Subscribe Free](https://rapidapi.com/logiover/api/sec-edgar-filings-xbrl-financials-api) |
| `sec_edgar_financials` | Historical US-GAAP XBRL company financial time-series | [Subscribe Free](https://rapidapi.com/logiover/api/sec-edgar-filings-xbrl-financials-api) |
| `audit_security_headers` | Live HTTP security header audit (A+ to F grade) | [Subscribe Free](https://rapidapi.com/logiover/api/ssl-certificate-dns-security-headers-api) |
| `dns_security_lookup` | Live DNS, MX, SPF & DMARC records over DoH | [Subscribe Free](https://rapidapi.com/logiover/api/ssl-certificate-dns-security-headers-api) |
| `search_academic_papers` | 250M+ peer-reviewed papers, DOIs & citations | [Subscribe Free](https://rapidapi.com/logiover/api/academic-papers-citations-arxiv-research-api) |
| `search_arxiv_preprints` | Live arXiv preprints normalized from XML to JSON | [Subscribe Free](https://rapidapi.com/logiover/api/academic-papers-citations-arxiv-research-api) |
| `scan_package_cve_osv` | Scan npm/PyPI/Go/Maven/Cargo packages via OSV.dev | [Subscribe Free](https://rapidapi.com/logiover/api/open-source-packages-github-cve-scanner-api) |
| `validate_eu_vat` | Live EU VIES VAT number verification | [Subscribe Free](https://rapidapi.com/logiover/api/global-lei-company-registry-eu-vat-validator-api) |
| `search_gleif_lei` | Official GLEIF LEI global legal entity search | [Subscribe Free](https://rapidapi.com/logiover/api/global-lei-company-registry-eu-vat-validator-api) |
| `parse_rss_feed_json` | Convert any RSS 2.0 / Atom XML feed to clean JSON | [Subscribe Free](https://rapidapi.com/logiover/api/podcast-directory-episodes-rss-feed-json-api) |

## Quick Setup (Claude Desktop / Cursor / Windsurf)

1. Subscribe to the free BASIC plan ($0/mo) on [RapidAPI Hub](https://rapidapi.com/user/logiover) to obtain your `RAPIDAPI_KEY`.
2. Build locally:

```bash
git clone https://github.com/logiover/logiover-mcp-server.git
cd logiover-mcp-server
npm install && npm run build
```

3. Add to your `claude_desktop_config.json` or Cursor `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "logiover": {
      "command": "node",
      "args": ["/absolute/path/to/logiover-mcp-server/dist/index.js"],
      "env": {
        "RAPIDAPI_KEY": "YOUR_RAPIDAPI_KEY"
      }
    }
  }
}
```

## License

MIT — client-side MCP wrapper only.
