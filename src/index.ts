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
  version: '1.11.0',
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

// 21. Live Stock Market Quote & OHLCV
server.tool(
  'stock_quote',
  'Fetch live US or global stock market quote, price change, volume, and market cap for any ticker.',
  { symbol: z.string().min(1).describe('Stock ticker symbol (e.g. AAPL, NVDA, MSFT)') },
  async ({ symbol }) =>
    callRapidApi('stock-market-quotes-ohlcv-history-screener-api.p.rapidapi.com', `/quote?symbol=${encodeURIComponent(symbol)}`)
);

// 22. Live Forex Currency Converter (160+ Currencies)
server.tool(
  'forex_convert',
  'Convert amounts across 160+ world currencies using live open FX and ECB reference rates.',
  {
    from: z.string().length(3).describe('Source 3-letter ISO currency code (e.g. USD)'),
    to: z.string().length(3).describe('Target 3-letter ISO currency code (e.g. EUR)'),
    amount: z.number().positive().optional().default(100),
  },
  async ({ from, to, amount }) =>
    callRapidApi(
      'live-forex-exchange-rates-currency-converter-api.p.rapidapi.com',
      `/convert?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&amount=${amount}`
    )
);

// 23. Global Weather & Air Quality by City
server.tool(
  'weather_current',
  'Get live current weather conditions for any city name worldwide using commercially licensed MET Norway data.',
  {
    city: z.string().min(2).describe('City name (e.g. London, Tokyo, Istanbul)'),
    units: z.enum(['metric', 'imperial']).optional().default('metric'),
  },
  async ({ city, units }) =>
    callRapidApi('global-weather-forecast-air-quality-api.p.rapidapi.com', `/current?city=${encodeURIComponent(city)}&units=${units}`)
);

// 24. IP Geolocation, ASN & Threat Intelligence
server.tool(
  'ip_threat_lookup',
  'Geo-locate an IP address and inspect ASN routing, Tor exit status, Spamhaus DROP, and threat risk score.',
  { ip: z.string().min(7).describe('IPv4 or IPv6 address (e.g. 8.8.8.8)') },
  async ({ ip }) =>
    callRapidApi('ip-geolocation-asn-vpn-threat-intelligence-api.p.rapidapi.com', `/lookup?ip=${encodeURIComponent(ip)}`)
);

// 25. International IBAN Mod-97 & Bank Validator
server.tool(
  'validate_iban',
  'Validate an international IBAN across 75+ countries with ISO 13616 Mod-97 checksum and bank/BIC resolution.',
  { iban: z.string().min(10).describe('International Bank Account Number (e.g. DE89370400440532013000)') },
  async ({ iban }) =>
    callRapidApi('iban-bic-swift-credit-card-bin-validator-api.p.rapidapi.com', `/iban/validate?iban=${encodeURIComponent(iban)}`)
);

// 26. US FDA Drug Prescribing Labels & Safety Recalls
server.tool(
  'fda_drug_labels',
  'Search official US FDA drug prescribing labels, active ingredients, and warnings in clean JSON.',
  {
    q: z.string().min(2).describe('Drug brand or generic name (e.g. ibuprofen, amoxicillin)'),
    limit: z.number().int().min(1).max(10).optional().default(3),
  },
  async ({ q, limit }) =>
    callRapidApi('fda-drugs-ndc-safety-recalls-api.p.rapidapi.com', `/drug/label?q=${encodeURIComponent(q)}&limit=${limit}`)
);

// 27. World Bank Country GDP & Macro Indicators
server.tool(
  'world_bank_gdp',
  'Query official World Bank Open Data v2 GDP, inflation, population, or unemployment time-series for any country.',
  {
    country: z.string().min(2).max(3).describe('ISO-2 or ISO-3 country code (e.g. US, DE, TR)'),
    indicator: z.enum(['gdp', 'gdp_per_capita', 'inflation', 'population', 'unemployment']).optional().default('gdp'),
    years: z.number().int().min(1).max(20).optional().default(5),
  },
  async ({ country, indicator, years }) =>
    callRapidApi(
      'world-bank-countries-gdp-macro-data-api.p.rapidapi.com',
      `/indicators?country=${encodeURIComponent(country)}&indicator=${indicator}&years=${years}`
    )
);

// 28. US DOT NHTSA Vehicle VIN Decoder
server.tool(
  'decode_vehicle_vin',
  'Decode any 17-character vehicle VIN into make, model, year, trim, engine, and plant specs using US DOT NHTSA data.',
  { vin: z.string().length(17).describe('17-character Vehicle Identification Number') },
  async ({ vin }) =>
    callRapidApi('vehicle-vin-decoder-models-recalls-api.p.rapidapi.com', `/vin/decode?vin=${encodeURIComponent(vin)}`)
);

// 29. Live Aviation METAR Station Weather (NOAA)
server.tool(
  'aviation_metar',
  'Fetch live parsed NOAA Aviation Weather Center METAR observation and flight category for an ICAO station.',
  { station: z.string().min(3).max(4).describe('4-letter ICAO station code (e.g. KJFK, EGLL, LTFM)') },
  async ({ station }) =>
    callRapidApi('airports-directory-live-metar-taf-api.p.rapidapi.com', `/metar?station=${encodeURIComponent(station)}`)
);

// 30. English Dictionary & Edge NLP Definitions
server.tool(
  'english_dictionary_define',
  'Fetch English dictionary definitions, phonetics, and parts of speech for any word.',
  { word: z.string().min(1).describe('English word to define (e.g. serendipity)') },
  async ({ word }) =>
    callRapidApi('english-dictionary-thesaurus-text-nlp-api.p.rapidapi.com', `/define?word=${encodeURIComponent(word)}`)
);

// 31. Global Postal Code & US ZIP Geocoder
server.tool(
  'postal_zip_lookup',
  'Resolve any international postal code (60+ countries) or U.S. ZIP code into city, state, coordinates, and IANA timezone.',
  {
    country: z.string().length(2).optional().default('US').describe('2-letter ISO country code (e.g. US, DE, GB, FR)'),
    code: z.string().min(2).describe('Postal code or U.S. ZIP code (e.g. 90210, 10115, SW1A 1AA)'),
  },
  async ({ country, code }) =>
    callRapidApi(
      'global-postal-code-us-zip-distance-geocoder-api.p.rapidapi.com',
      country.toUpperCase() === 'US'
        ? `/us/zip?zip=${encodeURIComponent(code)}`
        : `/lookup?country=${encodeURIComponent(country)}&code=${encodeURIComponent(code)}`
    )
);

// 32. NIH ClinicalTrials.gov v2 Study Search
server.tool(
  'clinical_trials_search',
  'Search official U.S. NIH ClinicalTrials.gov v2 studies by medical condition and recruitment status.',
  {
    condition: z.string().min(2).describe('Disease or medical condition (e.g. diabetes, oncology, obesity)'),
    status: z.string().optional().default('RECRUITING').describe('Study status (e.g. RECRUITING, COMPLETED)'),
    limit: z.number().int().min(1).max(20).optional().default(5),
  },
  async ({ condition, status, limit }) =>
    callRapidApi(
      'clinicaltrials-gov-studies-phases-sponsors-api.p.rapidapi.com',
      `/search?condition=${encodeURIComponent(condition)}&status=${encodeURIComponent(status)}&limit=${limit}`
    )
);

// 33. Live USGS Earthquakes & Natural Hazards
server.tool(
  'usgs_earthquakes_live',
  'Fetch live global USGS earthquakes filtered by minimum magnitude and recent lookback days.',
  {
    min_magnitude: z.number().min(1).max(9).optional().default(4.5),
    days: z.number().int().min(1).max(30).optional().default(7),
    limit: z.number().int().min(1).max(25).optional().default(10),
  },
  async ({ min_magnitude, days, limit }) =>
    callRapidApi(
      'global-earthquakes-natural-events-space-weather-api.p.rapidapi.com',
      `/earthquakes?min_magnitude=${min_magnitude}&days=${days}&limit=${limit}`
    )
);

// 34. Wikipedia Summary & Wikidata Knowledge Graph
server.tool(
  'wikipedia_summary',
  'Fetch clean multilingual Wikipedia summaries, extract text, and Wikidata QID for RAG grounding.',
  {
    title: z.string().min(1).describe('Topic or article title (e.g. Cloudflare, Artificial intelligence)'),
    lang: z.string().min(2).max(5).optional().default('en'),
  },
  async ({ title, lang }) =>
    callRapidApi(
      'wikipedia-summaries-wikidata-knowledge-graph-api.p.rapidapi.com',
      `/summary?title=${encodeURIComponent(title)}&lang=${encodeURIComponent(lang)}`
    )
);

// 35. US Federal Register Regulations & Executive Orders
server.tool(
  'federal_register_search',
  'Search official U.S. Federal Register rules, proposed regulations, agency notices, and Presidential Executive Orders.',
  {
    q: z.string().min(2).describe('Search keyword (e.g. artificial intelligence, cybersecurity, healthcare)'),
    limit: z.number().int().min(1).max(20).optional().default(5),
  },
  async ({ q, limit }) =>
    callRapidApi(
      'us-federal-register-executive-orders-agency-rules-api.p.rapidapi.com',
      `/documents?q=${encodeURIComponent(q)}&type=ALL&limit=${limit}`
    )
);

// 36. US Treasury National Debt & IRS Exchange Rates
server.tool(
  'us_treasury_debt_and_rates',
  'Fetch official U.S. Treasury daily National Debt to the Penny or IRS reporting foreign exchange rates.',
  {
    mode: z.enum(['debt', 'interest-rates', 'exchange-rates', 'budget']).optional().default('debt'),
    q: z.string().optional().describe('Optional country/currency filter for exchange-rates (e.g. Euro, Japan)'),
  },
  async ({ mode, q }) => {
    const path =
      mode === 'exchange-rates'
        ? `/exchange-rates?q=${encodeURIComponent(q || 'Euro')}&limit=5`
        : mode === 'interest-rates'
          ? '/interest-rates?security_type=Marketable&limit=10'
          : mode === 'budget'
            ? '/budget?months=6'
            : '/debt?days=5';
    return callRapidApi('us-treasury-debt-interest-rates-irs-fx-api.p.rapidapi.com', path);
  }
);

// 37. CISA KEV, FIRST EPSS & MITRE CVE Threat Intelligence
server.tool(
  'cve_cisa_kev_epss_triage',
  'Enrich a CVE ID with MITRE CVE 5.1 details, live FIRST.org EPSS 30-day exploit probability, and CISA KEV active exploitation status.',
  {
    cve_id: z.string().min(9).describe('Official CVE identifier (e.g. CVE-2021-44228, CVE-2024-3094)'),
  },
  async ({ cve_id }) =>
    callRapidApi(
      'cisa-kev-epss-exploit-score-cve-threat-intel-api.p.rapidapi.com',
      `/cve?cve_id=${encodeURIComponent(cve_id)}`
    )
);

// 38. USASpending Federal Contracts & Grants
server.tool(
  'usaspending_federal_contracts',
  'Search official USASpending.gov U.S. federal contracts or grants by keyword sorted by largest award amount.',
  {
    q: z.string().min(2).describe('Award keyword (e.g. artificial intelligence, cybersecurity, cloud)'),
    award_type: z.enum(['contracts', 'grants', 'idvs']).optional().default('contracts'),
    limit: z.number().int().min(1).max(20).optional().default(5),
  },
  async ({ q, award_type, limit }) =>
    callRapidApi(
      'us-federal-contracts-grants-spending-api.p.rapidapi.com',
      `/awards?q=${encodeURIComponent(q)}&award_type=${award_type}&limit=${limit}`
    )
);

// 39. Global Universities & Academic .edu Domain Verification (ROR CC0)
server.tool(
  'verify_university_edu_domain',
  'Verify any student email or academic domain (e.g. mit.edu, ox.ac.uk) against 115,000+ ROR global universities.',
  {
    domain: z.string().min(4).describe('University domain or email address (e.g. mit.edu, student@ox.ac.uk)'),
  },
  async ({ domain }) =>
    callRapidApi(
      'global-universities-research-institutions-api.p.rapidapi.com',
      `/by-domain?domain=${encodeURIComponent(domain)}`
    )
);

// 40. TV Shows, Episodes, Cast & Broadcast Schedule
server.tool(
  'search_tv_shows_metadata',
  'Search global TV series with ratings, IMDb/TVDB IDs, genres, networks, posters, and clean plain-text summaries.',
  {
    q: z.string().min(1).describe('TV show title (e.g. Breaking Bad, Severance)'),
    limit: z.number().int().min(1).max(15).optional().default(5),
  },
  async ({ q, limit }) =>
    callRapidApi(
      'tv-shows-episodes-cast-broadcast-schedule-api.p.rapidapi.com',
      `/search?q=${encodeURIComponent(q)}&limit=${limit}`
    )
);

// 41. US Healthcare NPI Registry & Physician Directory
server.tool(
  'us_healthcare_npi_lookup',
  'Lookup and validate 8M+ U.S. doctors, clinics, hospitals, and pharmacies by 10-digit NPI number (CMS NPPES v2.1).',
  {
    npi: z.string().min(10).max(15).describe('10-digit U.S. NPI number such as 1245319599'),
  },
  async ({ npi }) =>
    callRapidApi(
      'us-healthcare-npi-registry-physician-directory-api.p.rapidapi.com',
      `/lookup?npi=${encodeURIComponent(npi)}`
    )
);

// 42. Medical ICD-10-CM, HCPCS & RxNorm Drug Codes
server.tool(
  'medical_icd10_and_rxnorm',
  'Search official NIH ICD-10-CM clinical diagnosis codes by condition keyword or code prefix.',
  {
    q: z.string().min(1).describe('Diagnosis keyword or ICD-10 prefix such as diabetes or E11'),
    limit: z.number().int().min(1).max(25).optional().default(8),
  },
  async ({ q, limit }) =>
    callRapidApi(
      'medical-icd-10-cm-hcpcs-rxnorm-drug-codes-api.p.rapidapi.com',
      `/icd10?q=${encodeURIComponent(q)}&limit=${limit}`
    )
);

// 43. US Nonprofits 501(c)(3) & IRS Form 990
server.tool(
  'verify_us_nonprofit_501c3_ein',
  'Verify U.S. 501(c)(3) charity tax-exempt status and latest IRS Form 990 revenue by 9-digit EIN.',
  {
    ein: z.string().min(9).max(12).describe('9-digit U.S. EIN such as 53-0196605'),
  },
  async ({ ein }) =>
    callRapidApi(
      'us-nonprofits-501-c-3-verification-irs-990-api.p.rapidapi.com',
      `/verify-ein?ein=${encodeURIComponent(ein)}`
    )
);

// 44. US FDIC Banks, Branches & Call Report Financials
server.tool(
  'fdic_us_bank_financials',
  'Retrieve official quarterly FDIC Call Report assets, deposits, ROA, and ROE for any U.S. insured bank by CERT.',
  {
    cert: z.string().min(1).max(12).describe('FDIC CERT number such as 628 for JPMorgan Chase Bank'),
    quarters: z.number().int().min(1).max(12).optional().default(4),
  },
  async ({ cert, quarters }) =>
    callRapidApi(
      'us-fdic-banks-branches-financials-failures-api.p.rapidapi.com',
      `/financials?cert=${encodeURIComponent(cert)}&quarters=${quarters}`
    )
);

// 45. Song Lyrics, Synced LRC & Music Track Metadata
server.tool(
  'get_synced_song_lyrics',
  'Fetch plain lyrics and millisecond-synced LRC karaoke timestamps for any song by artist and track title.',
  {
    artist: z.string().min(1).describe('Artist name such as Queen'),
    track: z.string().min(1).describe('Track title such as Bohemian Rhapsody'),
  },
  async ({ artist, track }) =>
    callRapidApi(
      'song-lyrics-synced-lrc-music-track-metadata-api.p.rapidapi.com',
      `/lyrics/get?artist=${encodeURIComponent(artist)}&track=${encodeURIComponent(track)}`
    )
);

server.tool(
  'global_macro_cpi_and_rates',
  'Fetch annual CPI inflation history & IMF forecasts for any ISO-3 country plus ECB policy rates and US Treasury yields.',
  {
    country: z.string().default('USA').describe('ISO-3 country code such as USA, GBR, DEU, JPN'),
    years: z.number().int().min(3).max(30).default(10).describe('Number of years to return'),
  },
  async ({ country, years }) =>
    callRapidApi(
      'global-macro-economy-cpi-inflation-central-bank-rates.p.rapidapi.com',
      `/cpi-inflation?country=${encodeURIComponent(country)}&years=${years}`
    )
);

server.tool(
  'us_cfpb_bank_complaints',
  'Search official US CFPB consumer complaints against banks, credit cards, and fintechs or inspect company risk profiles.',
  {
    name: z.string().min(2).describe('Financial institution name such as JPMORGAN CHASE or Wells Fargo'),
  },
  async ({ name }) =>
    callRapidApi(
      'us-cfpb-bank-fintech-credit-complaints-api.p.rapidapi.com',
      `/company?name=${encodeURIComponent(name)}`
    )
);

server.tool(
  'tech_news_hackernews_trends',
  'Fetch live Hacker News + Lobste.rs tech frontpage or search trending AI & startup stories.',
  {
    q: z.string().optional().describe('Optional search query; omit for live unified frontpage'),
    limit: z.number().int().min(1).max(30).default(10).describe('Maximum stories to return'),
  },
  async ({ q, limit }) =>
    callRapidApi(
      'tech-news-hacker-news-trends-startup-buzz-api.p.rapidapi.com',
      q ? `/search?q=${encodeURIComponent(q)}&limit=${limit}` : `/frontpage?feed=all&limit=${limit}`
    )
);

server.tool(
  'space_satellites_iss_tracker',
  'Track live International Space Station telemetry or look up active NORAD satellite TLE orbital parameters.',
  {
    norad_id: z.number().int().optional().describe('Optional NORAD ID (e.g. 25544); omit for live ISS coordinates'),
  },
  async ({ norad_id }) =>
    callRapidApi(
      'space-satellites-live-iss-tracker-solar-astronomy-api.p.rapidapi.com',
      norad_id ? `/satellite?norad_id=${norad_id}` : '/iss-live?units=kilometers'
    )
);

server.tool(
  'noaa_coastal_tides_marine',
  'Retrieve official NOAA high/low tide predictions or find the nearest coastal tide station by coordinates.',
  {
    station_id: z.string().default('9414290').describe('NOAA coastal station ID (e.g. 9414290 for San Francisco)'),
    days: z.number().int().min(1).max(7).default(2).describe('Forecast horizon in days'),
  },
  async ({ station_id, days }) =>
    callRapidApi(
      'noaa-coastal-tides-water-levels-marine-sensors-api.p.rapidapi.com',
      `/tides?station_id=${encodeURIComponent(station_id)}&days=${days}&units=metric`
    )
);

server.tool(
  'nws_severe_weather_alerts',
  'Fetch active U.S. NOAA National Weather Service severe weather alerts by state or 7-day point forecast by coordinates.',
  {
    area: z.string().optional().default('CA').describe('2-letter U.S. state code (e.g. CA, TX, FL, NY)'),
    limit: z.number().int().min(1).max(25).default(10).describe('Maximum active alerts'),
  },
  async ({ area, limit }) =>
    callRapidApi(
      'us-national-weather-service-alerts-point-forecasts-api.p.rapidapi.com',
      `/alerts?area=${encodeURIComponent(area)}&limit=${limit}`
    )
);

server.tool(
  'uk_grid_carbon_intensity',
  'Retrieve live Great Britain electricity carbon intensity (gCO2/kWh), greenest charging window, or postcode grid mix.',
  {
    postcode: z.string().optional().describe('Optional UK outward postcode (e.g. SW1A, M1, EH1)'),
    horizon: z.enum(['current', '24h', '48h']).optional().default('24h').describe('Forecast horizon when no postcode is provided'),
  },
  async ({ postcode, horizon }) =>
    callRapidApi(
      'uk-grid-carbon-intensity-renewable-fuel-mix-api.p.rapidapi.com',
      postcode ? `/postcode?postcode=${encodeURIComponent(postcode)}` : `/intensity?horizon=${horizon}`
    )
);

server.tool(
  'uk_parliament_lookup',
  'Search UK Members of Parliament (MPs/Lords) or retrieve recent House of Commons voting divisions.',
  {
    q: z.string().optional().describe('Optional MP surname (e.g. Starmer) — leave empty to fetch recent Commons votes'),
    limit: z.number().int().min(1).max(20).default(5).describe('Maximum results'),
  },
  async ({ q, limit }) =>
    callRapidApi(
      'uk-parliament-mps-constituencies-commons-votes-api.p.rapidapi.com',
      q ? `/members?q=${encodeURIComponent(q)}&limit=${limit}` : `/votes?limit=${limit}`
    )
);

server.tool(
  'open_access_art_museum',
  'Search 60,000+ CC0 Public Domain fine art paintings and sculptures with high-resolution commercial-safe image URLs.',
  {
    q: z.string().default('Monet').describe('Artist, painting, or movement keyword'),
    limit: z.number().int().min(1).max(20).default(5).describe('Maximum artworks'),
  },
  async ({ q, limit }) =>
    callRapidApi(
      'open-access-fine-art-museum-cc0-paintings-api.p.rapidapi.com',
      `/search?q=${encodeURIComponent(q)}&cc0_only=true&limit=${limit}`
    )
);

server.tool(
  'pubchem_chemical_compound',
  'Query NIH PubChem by chemical/drug name, CID, or InChIKey for formula, SMILES, IUPAC name, and Lipinski Rule-of-5 score.',
  {
    q: z.string().default('aspirin').describe('Compound name (e.g. aspirin, caffeine), numeric CID, or InChIKey'),
  },
  async ({ q }) =>
    callRapidApi(
      'pubchem-chemical-compounds-smiles-lipinski-api.p.rapidapi.com',
      `/compound?q=${encodeURIComponent(q)}`
    )
);

server.tool(
  'osv_package_vulnerability_scan',
  'Scan any open-source package (npm, PyPI, Go, Maven, crates.io, NuGet) and optional version for real-time CVEs and fixed versions via OSV.dev.',
  {
    ecosystem: z.string().default('npm').describe('Package ecosystem (npm, PyPI, Go, Maven, crates.io, NuGet)'),
    package_name: z.string().default('lodash').describe('Package name'),
    version: z.string().optional().describe('Optional exact package version'),
  },
  async ({ ecosystem, package_name, version }) =>
    callRapidApi(
      'open-source-package-vulnerability-sbom-security-api.p.rapidapi.com',
      `/check?ecosystem=${encodeURIComponent(ecosystem)}&package_name=${encodeURIComponent(package_name)}${version ? `&version=${encodeURIComponent(version)}` : ''}`
    )
);

server.tool(
  'eu_vat_number_verify',
  'Verify an EU VAT number live via European Commission VIES and retrieve legal company name and registered address.',
  {
    vat_number: z.string().default('IE6388047V').describe('Full EU VAT number with 2-letter country prefix (e.g. IE6388047V)'),
  },
  async ({ vat_number }) =>
    callRapidApi(
      'eu-vat-number-validator-global-tax-id-verification-api.p.rapidapi.com',
      `/verify?vat_number=${encodeURIComponent(vat_number)}`
    )
);

server.tool(
  'uk_street_crime_safety_score',
  'Retrieve official UK street-level crime breakdown and computed 0-100 area safety score for any UK postcode.',
  {
    postcode: z.string().default('SW1A 1AA').describe('UK postcode (e.g. SW1A 1AA, M1 1AE)'),
    limit: z.number().int().min(1).max(30).default(10).describe('Maximum street incidents to return'),
  },
  async ({ postcode, limit }) =>
    callRapidApi(
      'uk-street-crime-safety-score-police-neighborhoods-api.p.rapidapi.com',
      `/street-crimes?postcode=${encodeURIComponent(postcode)}&limit=${limit}`
    )
);

server.tool(
  'uk_food_hygiene_search',
  'Search 600,000+ UK restaurants, cafes, hotels, and takeaways for official FSA 0-5 food hygiene ratings and sub-scores.',
  {
    name: z.string().default('Dishoom').describe('Business or restaurant name'),
    address: z.string().optional().default('London').describe('City, street, or postcode filter'),
    limit: z.number().int().min(1).max(25).default(10).describe('Maximum results'),
  },
  async ({ name, address, limit }) =>
    callRapidApi(
      'uk-food-hygiene-ratings-restaurant-inspection-api.p.rapidapi.com',
      `/search?name=${encodeURIComponent(name)}&address=${encodeURIComponent(address)}&limit=${limit}`
    )
);

server.tool(
  'eurostat_eu_inflation_gdp',
  'Retrieve official Eurostat monthly HICP inflation or multi-country EU economic benchmarks.',
  {
    country: z.string().default('DE').describe('EU country code (DE, FR, IT, ES, NL, PL, EA20, EU27_2020)'),
    since: z.string().default('2024-01').describe('Start month YYYY-MM'),
  },
  async ({ country, since }) =>
    callRapidApi(
      'eu-economic-indicators-hicp-inflation-gdp-stats-api.p.rapidapi.com',
      `/inflation?country=${encodeURIComponent(country)}&since=${encodeURIComponent(since)}`
    )
);


// 61. Domain WHOIS, RDAP Expiry & IP Netblock Intelligence
server.tool(
  'whois_rdap_domain_lookup',
  'Query authoritative IANA/TLD RDAP domain registration data (registrar, creation/expiration dates, domain age in days, EPP locks, DNSSEC, nameservers).',
  { domain: z.string().default('cloudflare.com').describe('Domain name (e.g. cloudflare.com, stripe.com)') },
  async ({ domain }) => callRapidApi('domain-whois-rdap-expiry-registrar-ip-netblock-api.p.rapidapi.com', `/domain?domain=${encodeURIComponent(domain)}`)
);

// 62. DMARC, SPF, DKIM, BIMI & Email Security Deliverability Audit
server.tool(
  'email_security_dmarc_spf_dkim_audit',
  'Run a full 0-100 email authentication & anti-spoofing audit (MX provider, recursive RFC 7208 SPF 10-lookup count, DMARC policy, DKIM RSA bit strength, BIMI, MTA-STS).',
  {
    domain: z.string().default('github.com').describe('Domain to audit'),
    selectors: z.string().optional().describe('Optional comma-separated custom DKIM selectors'),
  },
  async ({ domain, selectors }) =>
    callRapidApi('dmarc-spf-dkim-bimi-email-security-audit-api.p.rapidapi.com', `/audit?domain=${encodeURIComponent(domain)}${selectors ? `&selectors=${encodeURIComponent(selectors)}` : ''}`)
);

// 63. PubMed & Europe PMC Biomedical Literature Search (37M+ Papers)
server.tool(
  'pubmed_biomedical_search',
  'Search 37M+ peer-reviewed biomedical & clinical research papers from NIH PubMed and Europe PMC with PMIDs, DOIs, abstracts, and citation counts.',
  {
    q: z.string().default('crispr gene therapy').describe('Biomedical search query'),
    open_access_only: z.boolean().optional().default(false),
    limit: z.number().int().min(1).max(25).optional().default(10),
  },
  async ({ q, open_access_only, limit }) =>
    callRapidApi('pubmed-biomedical-research-abstracts-citations-api.p.rapidapi.com', `/search?q=${encodeURIComponent(q)}&open_access_only=${open_access_only}&limit=${limit}`)
);

// 64. PeeringDB Global Data Centers, IXP Peering & Carrier ASN Lookup
server.tool(
  'peeringdb_asn_datacenter_lookup',
  'Inspect any cloud, ISP, or telecom Autonomous System Number (ASN) for PeeringDB colocation data centers, connected IXPs, peering policy, and NOC contacts.',
  { asn: z.string().default('13335').describe('Autonomous System Number (e.g. 13335 for Cloudflare)') },
  async ({ asn }) => callRapidApi('global-data-centers-ixp-peering-carrier-asn-api.p.rapidapi.com', `/asn?asn=${encodeURIComponent(asn)}`)
);

// 65. US Census Street Geocoder & 11/15-Digit FIPS Census Tract Lookup (HMDA/CRA)
server.tool(
  'us_census_fips_street_geocode',
  'Geocode a U.S. street address via official U.S. Census Bureau TIGER/Line into coordinates plus State, County, 11-digit Census Tract, and 15-digit Census Block FIPS GEOIDs.',
  { address: z.string().default('4600 Silver Hill Rd, Washington, DC 20233').describe('Full U.S. street address') },
  async ({ address }) => callRapidApi('us-census-street-geocoder-fips-tracts-counties-api.p.rapidapi.com', `/geocode?address=${encodeURIComponent(address)}`)
);

// 66. Federal Reserve NY Fed SOFR, EFFR & SOMA Balance Sheet Reference Rates
server.tool(
  'nyfed_sofr_effr_rates',
  'Fetch latest official NY Fed daily SOFR, 30/90/180-day compounded SOFR Averages & Index, Effective Federal Funds Rate (EFFR) FOMC target band, OBFR, and SOFR-EFFR spread.',
  {},
  async () => callRapidApi('federal-reserve-sofr-effr-balance-sheet-rates-api.p.rapidapi.com', '/latest')
);

// 67. US OpenFEMA Disaster Declarations & ZIP Flood/Hurricane Property Damage
server.tool(
  'fema_disaster_zip_damage',
  'Query official OpenFEMA homeowner flood/hurricane property damage inspections, loss totals, and approved housing payouts by 5-digit U.S. ZIP code.',
  {
    zip_code: z.string().default('33908').describe('5-digit U.S. ZIP code'),
    limit: z.number().int().min(1).max(40).optional().default(10),
  },
  async ({ zip_code, limit }) =>
    callRapidApi('us-fema-disasters-property-damage-flood-aid-api.p.rapidapi.com', `/housing-assistance?zip_code=${encodeURIComponent(zip_code)}&limit=${limit}`)
);

// 68. France Company Registry (15M+ SIREN/SIRET, EU VAT, Directors & Financials)
server.tool(
  'france_siren_company_kyb',
  'Verify a French company by 9-digit SIREN or 14-digit SIRET (INSEE SIRENE & RNE): active status, computed FR EU VAT ID, headquarters GPS, directors (dirigeants), and revenue.',
  { id: z.string().default('775670417').describe('9-digit French SIREN or 14-digit SIRET') },
  async ({ id }) => callRapidApi('france-company-registry-siren-siret-directors-kyb-api.p.rapidapi.com', `/company?id=${encodeURIComponent(id)}`)
);

// 69. Norway BRREG Company Registry (Org Number, Solvency, CEO & Board)
server.tool(
  'norway_brreg_company_kyb',
  'Verify a Norwegian company by 9-digit organization number (Brønnøysundregistrene): active solvency status, bankruptcy/liquidation flags, MVA VAT ID, share capital, and NACE code.',
  { org_number: z.string().default('923609016').describe('9-digit Norwegian organization number') },
  async ({ org_number }) => callRapidApi('norway-company-registry-org-number-ceo-board-kyb-api.p.rapidapi.com', `/company?org_number=${encodeURIComponent(org_number)}`)
);

// 70. UK HM Land Registry House Price Index (UKHPI Regional Valuations)
server.tool(
  'uk_land_registry_house_prices',
  'Retrieve official HM Land Registry UK House Price Index (UKHPI) average sold prices in GBP, 12-month appreciation, and Detached/Semi-Detached/Terraced/Flat valuations for any UK city or London borough.',
  { region: z.string().default('manchester').describe('UK local authority, city, or London borough slug (e.g. manchester, london, city-of-westminster)') },
  async ({ region }) => callRapidApi('uk-land-registry-house-price-index-valuations-api.p.rapidapi.com', `/region-latest?region=${encodeURIComponent(region)}`)
);


// 71. Bank of Canada CORRA, Policy Rate, CAD FX & CPI Inflation
server.tool(
  'boc_corra_fx_rates',
  'Fetch latest official Bank of Canada daily CORRA overnight repo rate & volume, BoC Target Policy Rate, USD/EUR/GBP/JPY CAD FX rates, and Canadian core CPI.',
  {},
  async () => callRapidApi('bank-of-canada-corra-policy-rate-cad-fx-cpi-api.p.rapidapi.com', '/latest')
);

// 72. ECB Euro Short-Term Rate (ESTR), AAA Euro Yield Curve & Euribor
server.tool(
  'ecb_estr_euro_yield_curve',
  'Query official European Central Bank daily Euro Short-Term Rate (ESTR) fixings, transaction volumes, and reporting bank metrics.',
  { days: z.number().int().min(1).max(60).optional().default(10).describe('Recent business days to return (1-60)') },
  async ({ days }) => callRapidApi('ecb-euro-short-term-rate-estr-yield-curve-euribor-api.p.rapidapi.com', `/estr?days=${days}`)
);

// 73. Rooftop Solar PV kWh Output, Tilted Irradiance & 90m DEM Elevation
server.tool(
  'solar_pv_rooftop_estimate',
  'Estimate annual and 12-month rooftop solar PV kWh electricity output, optimal panel tilt, specific yield (kWh/kWp), financial savings, and CO2 offset for any coordinates.',
  {
    lat: z.number().default(37.7749).describe('Site latitude (-66.5 to 66.5)'),
    lng: z.number().default(-122.4194).describe('Site longitude (-180 to 180)'),
    capacity_kwp: z.number().optional().default(6.5).describe('Installed DC PV capacity in kWp'),
  },
  async ({ lat, lng, capacity_kwp }) =>
    callRapidApi('solar-pv-output-rooftop-irradiance-elevation-api.p.rapidapi.com', `/pv-estimate?lat=${lat}&lng=${lng}&capacity_kwp=${capacity_kwp}`)
);

// 74. Finland PRH / YTJ Company Registry (Y-tunnus, FI EU VAT & Prepayment Tax KYB)
server.tool(
  'finland_prh_company_kyb',
  'Verify a Finnish company by Y-tunnus (0112038-9) or FI EU VAT ID (FI01120389) against official PRH/YTJ Open Data: Trade Register, Prepayment Tax Register, VAT status, and NACE.',
  { business_id: z.string().default('0112038-9').describe('Finnish Y-tunnus (0112038-9) or FI EU VAT ID (FI01120389)') },
  async ({ business_id }) => callRapidApi('finland-company-registry-y-tunnus-eu-vat-tax-kyb-api.p.rapidapi.com', `/company?business_id=${encodeURIComponent(business_id)}`)
);

// 75. Czech ARES Company Registry (8-Digit ICO, CZ VAT, Directors & Insolvency KYB)
server.tool(
  'czech_ares_company_kyb',
  'Verify a Czech company by 8-digit ICO or CZ VAT (DIC) against Ministry of Finance ARES v3: active status, CZ-NACE industries, VAT reliability, and Insolvency Register flags.',
  { ico: z.string().default('00177041').describe('8-digit Czech company ICO (e.g. 00177041 for Skoda Auto)') },
  async ({ ico }) => callRapidApi('czech-company-registry-ares-ico-vat-board-kyb-api.p.rapidapi.com', `/company?ico=${encodeURIComponent(ico)}`)
);

// 76. EU TED Public Procurement Tenders & Contracts (27 EU Member States + EEA)
server.tool(
  'eu_ted_public_tenders',
  'Search official European Union TED public procurement notices across 27 EU member states & EEA by keyword, ISO country (e.g. DEU, FRA, POL), and CPV sector code.',
  {
    q: z.string().default('software').describe('Tender keyword (e.g. software, solar, cloud)'),
    country: z.string().optional().describe('Optional ISO-2 or ISO-3 country code (e.g. DEU, FRA, POL)'),
    limit: z.number().int().min(1).max(50).optional().default(10),
  },
  async ({ q, country, limit }) => {
    const qs = new URLSearchParams({ q, limit: String(limit) });
    if (country) qs.set('country', country);
    return callRapidApi('eu-ted-public-procurement-tenders-contracts-api.p.rapidapi.com', `/search?${qs}`);
  }
);

// 77. Norges Bank Policy Rate, 40+ Daily NOK FX & Norwegian Sovereign Bond Yields
server.tool(
  'norges_bank_rates_fx',
  'Retrieve official Norges Bank Key Policy Rate (styringsrente), 3M-10Y Norwegian sovereign bond yields, and 40+ daily NOK foreign exchange rates.',
  {},
  async () => callRapidApi('norges-bank-policy-rate-nok-fx-government-bonds-api.p.rapidapi.com', '/latest')
);

// 78. World Bank Global Projects, IBRD/IDA Loans & International Procurement Tenders
server.tool(
  'world_bank_global_tenders',
  'Search 20,000+ international World Bank procurement tenders across 150+ countries by keyword and optional 2-letter ISO country code.',
  {
    q: z.string().default('software').describe('Procurement keyword (e.g. software, solar, hospital)'),
    country_code: z.string().optional().describe('Optional 2-letter ISO country code (e.g. IN, KE, BR, TR)'),
    limit: z.number().int().min(1).max(50).optional().default(10),
  },
  async ({ q, country_code, limit }) => {
    const qs = new URLSearchParams({ q, limit: String(limit) });
    if (country_code) qs.set('country_code', country_code);
    return callRapidApi('world-bank-projects-loans-global-procurement-tenders-api.p.rapidapi.com', `/tenders?${qs}`);
  }
);

// 79. US EPA Environmental Compliance (TRI Toxic Industrial Facilities & SDWIS Water)
server.tool(
  'us_epa_tri_facilities',
  'Search U.S. EPA Toxic Release Inventory (TRI) industrial facilities by 2-letter U.S. state and optional city for property and ESG environmental due diligence.',
  {
    state: z.string().default('TX').describe('2-letter U.S. state code (e.g. TX, CA, NY)'),
    city: z.string().optional().describe('Optional city name (e.g. HOUSTON)'),
    limit: z.number().int().min(1).max(50).optional().default(10),
  },
  async ({ state, city, limit }) => {
    const qs = new URLSearchParams({ state, limit: String(limit) });
    if (city) qs.set('city', city);
    return callRapidApi('us-epa-toxic-releases-water-systems-esg-compliance-api.p.rapidapi.com', `/tri-facilities?${qs}`);
  }
);

// 80. Poland KRS Official Company Registry, Board, Capital & Insolvency KYB
server.tool(
  'poland_krs_company_kyb',
  'Verify a Polish company by 1-to-10 digit KRS number against the Ministry of Justice Open KRS API: legal name, NIP, EU PL VAT ID, REGON, share capital, and address.',
  {
    krs: z.string().default('0000028860').describe('Polish KRS number (auto-padded to 10 digits, e.g. 0000028860)'),
    registry: z.enum(['P', 'S']).optional().default('P'),
  },
  async ({ krs, registry }) =>
    callRapidApi('poland-krs-company-registry-board-capital-kyb-api.p.rapidapi.com', `/company?krs=${encodeURIComponent(krs)}&registry=${registry}`)
);

const transport = new StdioServerTransport();
await server.connect(transport);
