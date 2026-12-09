#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY || '';

async function callRapidApi(host: string, pathAndQuery: string, options?: { method?: 'GET' | 'POST'; body?: unknown }) {
  if (!RAPIDAPI_KEY) {
    return {
      content: [
        {
          type: 'text' as const,
          text: 'Missing RAPIDAPI_KEY environment variable. Get a free API key at https://rapidapi.com/user/logiover',
        },
      ],
      isError: true,
    };
  }

  const method = options?.method || 'GET';
  const headers: Record<string, string> = {
    'X-RapidAPI-Key': RAPIDAPI_KEY,
    'X-RapidAPI-Host': host,
  };
  if (method === 'POST') headers['Content-Type'] = 'application/json';

  const res = await fetch(`https://${host}${pathAndQuery}`, {
    method,
    headers,
    body: method === 'POST' ? JSON.stringify(options?.body ?? {}) : undefined,
  });

  const text = await res.text();
  return {
    content: [{ type: 'text' as const, text: text.slice(0, 40000) }],
    isError: !res.ok,
  };
}

const server = new McpServer({
  name: 'logiover-mcp-server',
  version: '1.1.0',
});

// 1. Web Page to Clean LLM Markdown
server.tool(
  'url_to_markdown',
  'Convert any public URL into clean, token-optimized Markdown and structured metadata for RAG & AI agents.',
  { url: z.string().url().describe('Target public web page URL') },
  async ({ url }) =>
    callRapidApi('web-page-to-clean-llm-markdown-api.p.rapidapi.com', `/extract?url=${encodeURIComponent(url)}`)
);

// 2. YouTube Transcript & Chapters
server.tool(
  'youtube_transcript',
  'Extract timestamped transcripts and captions from any public YouTube video URL or 11-character ID.',
  {
    url_or_id: z.string().min(5).describe('YouTube video URL or 11-character video ID'),
    lang: z.string().optional().default('en').describe('ISO language code (default: en)'),
  },
  async ({ url_or_id, lang }) =>
    callRapidApi(
      'youtube-transcript-chapters-video-data.p.rapidapi.com',
      `/transcript?url_or_id=${encodeURIComponent(url_or_id)}&lang=${encodeURIComponent(lang)}`
    )
);

// 3. Google SERP & AI Overview
server.tool(
  'google_serp_search',
  'Fetch live Google Search results, organic rankings, People Also Ask, and AI Overview snapshots.',
  {
    q: z.string().min(1).describe('Search query'),
    gl: z.string().optional().default('us').describe('Country code (default: us)'),
    limit: z.number().int().min(1).max(20).optional().default(10),
  },
  async ({ q, gl, limit }) =>
    callRapidApi(
      'google-serp-ai-overview-real-time-scraper.p.rapidapi.com',
      `/search?q=${encodeURIComponent(q)}&gl=${encodeURIComponent(gl)}&limit=${limit}`
    )
);

// 4. Shopify Store Spy & Best Sellers
server.tool(
  'shopify_bestsellers',
  'Retrieve live ranked best-selling products, SKU pricing, discounts, and stock flags from any public Shopify store.',
  {
    store_url: z.string().min(3).describe('Public Shopify domain (e.g. allbirds.com)'),
    limit: z.number().int().min(1).max(30).optional().default(10),
  },
  async ({ store_url, limit }) =>
    callRapidApi(
      'shopify-store-spy-best-sellers-tracker.p.rapidapi.com',
      `/store/best-sellers?store_url=${encodeURIComponent(store_url)}&limit=${limit}`
    )
);

// 5. Real-Time Amazon Product Details
server.tool(
  'amazon_product_details',
  'Fetch live Amazon product title, BuyBox price, star rating, review count, and specifications by ASIN.',
  {
    asin: z.string().min(10).max(10).describe('10-character Amazon ASIN (e.g. B08N5WRWNW)'),
    country: z.string().optional().default('US').describe('Marketplace country code (US, UK, DE, FR, JP)'),
  },
  async ({ asin, country }) =>
    callRapidApi(
      'real-time-amazon-product-offers-reviews.p.rapidapi.com',
      `/product/details?asin=${encodeURIComponent(asin)}&country=${encodeURIComponent(country)}`
    )
);

// 6. Google Maps Local Business Search
server.tool(
  'google_maps_search',
  'Search local businesses by keyword and city to retrieve coordinates, addresses, websites, and ratings.',
  {
    query: z.string().min(2).describe('Business type and location (e.g. coffee shops Austin TX)'),
    limit: z.number().int().min(1).max(20).optional().default(10),
  },
  async ({ query, limit }) =>
    callRapidApi(
      'google-maps-local-business-reviews-scraper1.p.rapidapi.com',
      `/search?query=${encodeURIComponent(query)}&limit=${limit}`
    )
);

// 7. Company Domain to Email & Socials Finder
server.tool(
  'company_enrich_domain',
  'Extract public contact emails, phone numbers, social media profiles, and metadata from any company domain.',
  { domain: z.string().min(3).describe('Company domain (e.g. stripe.com)') },
  async ({ domain }) =>
    callRapidApi(
      'company-domain-to-email-socials-finder.p.rapidapi.com',
      `/enrich?domain=${encodeURIComponent(domain)}`
    )
);

// 8. Disposable Email, Domain Age & MX Validator
server.tool(
  'validate_email_mx_rdap',
  'Verify email syntax, disposable burner status, live DNS MX records, SPF/DMARC posture, and RDAP domain age.',
  { email: z.string().email().describe('Email address to validate') },
  async ({ email }) =>
    callRapidApi(
      'disposable-email-domain-age-mx-validator.p.rapidapi.com',
      `/verify?email=${encodeURIComponent(email)}`
    )
);

// 9. PDF Structured Text Extractor
server.tool(
  'extract_pdf_text',
  'Extract clean structured text, tables, and page counts from any remote PDF URL.',
  { url: z.string().url().describe('Public PDF URL') },
  async ({ url }) =>
    callRapidApi('pdf-table-structured-text-extractor-api.p.rapidapi.com', '/extract/url', {
      method: 'POST',
      body: { url },
    })
);

// 10. Remote Tech Jobs Aggregator
server.tool(
  'search_remote_tech_jobs',
  'Search live remote software engineering, AI, DevOps, and product jobs across multiple ATS and remote boards.',
  {
    q: z.string().min(1).describe('Role or skill keyword (e.g. typescript, python, llm)'),
    limit: z.number().int().min(1).max(30).optional().default(10),
  },
  async ({ q, limit }) =>
    callRapidApi(
      'remote-tech-jobs-hiring-feed-aggregator.p.rapidapi.com',
      `/search?q=${encodeURIComponent(q)}&limit=${limit}`
    )
);

// 11. SEC EDGAR Company Filings (10-K, 10-Q, 8-K)
server.tool(
  'sec_edgar_filings',
  'Fetch SEC EDGAR 10-K, 10-Q, and 8-K filings history with direct SEC archive document URLs by ticker or CIK.',
  {
    ticker_or_cik: z.string().min(1).describe('US stock ticker (e.g. AAPL, NVDA) or 10-digit CIK'),
    form_type: z.string().optional().default('10-K').describe('SEC form type (10-K, 10-Q, 8-K)'),
    limit: z.number().int().min(1).max(20).optional().default(5),
  },
  async ({ ticker_or_cik, form_type, limit }) =>
    callRapidApi(
      'sec-edgar-filings-xbrl-financials-api.p.rapidapi.com',
      `/company/filings?ticker_or_cik=${encodeURIComponent(ticker_or_cik)}&form_type=${encodeURIComponent(form_type)}&limit=${limit}`
    )
);

// 12. SEC EDGAR XBRL Financial Time-Series
server.tool(
  'sec_edgar_financials',
  'Fetch historical US-GAAP XBRL financial time-series (Revenues, NetIncomeLoss, Assets) for any US public company.',
  {
    ticker_or_cik: z.string().min(1).describe('US stock ticker (e.g. MSFT, AAPL) or CIK'),
    concept: z.string().optional().default('NetIncomeLoss').describe('US-GAAP XBRL concept name'),
    limit: z.number().int().min(1).max(20).optional().default(8),
  },
  async ({ ticker_or_cik, concept, limit }) =>
    callRapidApi(
      'sec-edgar-filings-xbrl-financials-api.p.rapidapi.com',
      `/company/financials?ticker_or_cik=${encodeURIComponent(ticker_or_cik)}&concept=${encodeURIComponent(concept)}&limit=${limit}`
    )
);

// 13. HTTP Security Headers Audit
server.tool(
  'audit_security_headers',
  'Audit live HTTP security headers (HSTS, CSP, X-Frame-Options) and return an A+ to F security grade.',
  { domain_or_url: z.string().min(3).describe('Target domain or URL (e.g. stripe.com)') },
  async ({ domain_or_url }) =>
    callRapidApi(
      'ssl-certificate-dns-security-headers-api.p.rapidapi.com',
      `/headers?domain_or_url=${encodeURIComponent(domain_or_url)}`
    )
);

// 14. DNS, MX, SPF & DMARC Security Lookup
server.tool(
  'dns_security_lookup',
  'Inspect live DNS A/AAAA/MX/NS/TXT/SPF/DMARC records for any domain via DNS-over-HTTPS.',
  { domain: z.string().min(3).describe('Target domain (e.g. cloudflare.com)') },
  async ({ domain }) =>
    callRapidApi(
      'ssl-certificate-dns-security-headers-api.p.rapidapi.com',
      `/dns?domain=${encodeURIComponent(domain)}`
    )
);

// 15. Academic Papers & Citations Search
server.tool(
  'search_academic_papers',
  'Search 250M+ peer-reviewed academic papers with DOIs, abstracts, citation counts, and open-access PDF links.',
  {
    q: z.string().min(2).describe('Research keyword or topic'),
    year_from: z.number().int().min(1900).max(2030).optional().default(2022),
    limit: z.number().int().min(1).max(20).optional().default(5),
  },
  async ({ q, year_from, limit }) =>
    callRapidApi(
      'academic-papers-citations-arxiv-research-api.p.rapidapi.com',
      `/works/search?q=${encodeURIComponent(q)}&year_from=${year_from}&limit=${limit}`
    )
);

// 16. Live arXiv Preprints JSON Search
server.tool(
  'search_arxiv_preprints',
  'Query live arXiv AI, ML, CS, and physics preprints converted from Atom XML into clean JSON with PDF URLs.',
  {
    q: z.string().min(2).describe('Research topic or query'),
    limit: z.number().int().min(1).max(20).optional().default(5),
  },
  async ({ q, limit }) =>
    callRapidApi(
      'academic-papers-citations-arxiv-research-api.p.rapidapi.com',
      `/arxiv/search?q=${encodeURIComponent(q)}&limit=${limit}`
    )
);

// 17. Open Source Package CVE Vulnerability Scanner (OSV.dev)
server.tool(
  'scan_package_cve_osv',
  'Scan npm, PyPI, Go, Maven, or Cargo packages for known CVE/GHSA security vulnerabilities via Google OSV.dev.',
  {
    package: z.string().min(1).describe('Package name (e.g. lodash, django)'),
    ecosystem: z.string().optional().default('npm').describe('Ecosystem (npm, PyPI, Go, Maven, crates.io)'),
    version: z.string().optional().default('').describe('Optional exact package version'),
  },
  async ({ package: pkg, ecosystem, version }) =>
    callRapidApi(
      'open-source-packages-github-cve-scanner-api.p.rapidapi.com',
      `/osv/vulnerabilities?package=${encodeURIComponent(pkg)}&ecosystem=${encodeURIComponent(ecosystem)}${version ? `&version=${encodeURIComponent(version)}` : ''}`
    )
);

// 18. EU VIES VAT Number Live Validator
server.tool(
  'validate_eu_vat',
  'Validate European Union VAT numbers live against official European Commission VIES.',
  { vat_number: z.string().min(4).describe('EU VAT number with 2-letter country prefix (e.g. IE6388047V)') },
  async ({ vat_number }) =>
    callRapidApi(
      'global-lei-company-registry-eu-vat-validator-api.p.rapidapi.com',
      `/vat/validate?vat_number=${encodeURIComponent(vat_number)}`
    )
);

// 19. Global GLEIF LEI Corporate Registry Search
server.tool(
  'search_gleif_lei',
  'Search 2.5M+ verified global legal entities in the official GLEIF LEI corporate registry.',
  {
    q: z.string().min(2).describe('Company legal name (e.g. Siemens)'),
    country: z.string().optional().default('').describe('Optional 2-letter ISO country code (e.g. DE, US)'),
    limit: z.number().int().min(1).max(20).optional().default(5),
  },
  async ({ q, country, limit }) =>
    callRapidApi(
      'global-lei-company-registry-eu-vat-validator-api.p.rapidapi.com',
      `/lei/search?q=${encodeURIComponent(q)}${country ? `&country=${encodeURIComponent(country)}` : ''}&limit=${limit}`
    )
);

// 20. Universal RSS / Atom XML to Clean JSON Parser
server.tool(
  'parse_rss_feed_json',
  'Convert any podcast, news, or blog RSS 2.0 / Atom XML feed into normalized JSON with audio/article links.',
  {
    url: z.string().url().describe('Public RSS or Atom XML feed URL'),
    limit: z.number().int().min(1).max(30).optional().default(10),
  },
  async ({ url, limit }) =>
    callRapidApi(
      'podcast-directory-episodes-rss-feed-json-api.p.rapidapi.com',
      `/rss/parse?url=${encodeURIComponent(url)}&limit=${limit}`
    )
);

const transport = new StdioServerTransport();
await server.connect(transport);
