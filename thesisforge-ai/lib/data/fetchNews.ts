import type { NewsHeadline } from '@/types';
import { XMLParser } from 'fast-xml-parser';

/**
 * Fetch recent news headlines from Google News RSS feed.
 * Returns top 5 headlines for sentiment color.
 */
export async function fetchNews(ticker: string): Promise<NewsHeadline[]> {
  try {
    const query = encodeURIComponent(`${ticker} stock`);
    const url = `https://news.google.com/rss/search?q=${query}&hl=en-IN&gl=IN&ceid=IN:en`;

    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; ThesisForgeAI/1.0)',
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      console.warn(`News fetch returned ${response.status}`);
      return [];
    }

    const xml = await response.text();
    const parser = new XMLParser({
      ignoreAttributes: false,
      isArray: (name) => name === 'item',
    });

    const parsed = parser.parse(xml);
    const items = parsed?.rss?.channel?.item || [];

    const headlines: NewsHeadline[] = items
      .slice(0, 5)
      .map((item: { title?: string; pubDate?: string }) => ({
        title: (item.title || '').replace(/ - .*$/, ''), // Remove source suffix
        pubDate: item.pubDate || '',
      }));

    return headlines;
  } catch (error) {
    console.warn('News fetch failed:', error);
    return [];
  }
}
