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
  version: '1.0.0',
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

const transport = new StdioServerTransport();
await server.connect(transport);
