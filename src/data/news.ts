export type NewsRegion = 'world' | 'india';
export type NewsArticle = { title: string; source: string; url: string; published: number };

export function parseNewsFeed(xml: string): NewsArticle[] {
  const document = new DOMParser().parseFromString(xml, 'application/xml');
  if (document.querySelector('parsererror') || document.documentElement.tagName !== 'rss' || !document.querySelector('channel')) {
    throw new Error('Unexpected news feed.');
  }
  const seen = new Set<string>();
  const articles: NewsArticle[] = [];
  const items = document.querySelectorAll('channel > item');
  for (const item of items) {
    let title = item.querySelector('title')?.textContent?.trim() ?? '';
    const source = item.querySelector('source')?.textContent?.trim() || 'Publisher not listed';
    const link = item.querySelector('link')?.textContent?.trim() ?? '';
    const published = Date.parse(item.querySelector('pubDate')?.textContent ?? '');
    let url: URL;
    try { url = new URL(link); } catch { continue; }
    if (!title || !Number.isFinite(published) || url.protocol !== 'https:' ||
      url.hostname !== 'news.google.com' || seen.has(url.href)) continue;
    const suffix = ` - ${source}`;
    if (title.endsWith(suffix)) title = title.slice(0, -suffix.length).trim();
    if (!title) continue;
    seen.add(url.href);
    articles.push({ title, source, url: url.href, published });
  }
  if (items.length && !articles.length) throw new Error('No usable articles in news feed.');
  return articles.sort((a, b) => b.published - a.published).slice(0, 30);
}
