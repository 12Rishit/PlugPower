import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Newspaper } from 'lucide-react';
import { parseNewsFeed, type NewsArticle, type NewsRegion } from '../data/news';

const feedEndpoint = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/news`;
const queries: Record<NewsRegion, string> = {
  world: '("electric vehicle" OR "electric car" OR "EV charging") when:14d',
  india: '("electric vehicle" OR "electric car" OR "EV charging") India when:14d',
};

function googleNewsUrl(region: NewsRegion) {
  const params = new URLSearchParams({
    q: queries[region],
    hl: region === 'india' ? 'en-IN' : 'en-US',
    gl: region === 'india' ? 'IN' : 'US',
    ceid: region === 'india' ? 'IN:en' : 'US:en',
  });
  return `https://news.google.com/search?${params}`;
}

export default function EvNews({ region }: { region: NewsRegion }) {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setArticles([]);
    const load = async () => {
      try {
        const response = await fetch(`${feedEndpoint}?region=${region}`, {
          signal: controller.signal,
          headers: { Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}` },
        });
        if (!response.ok) throw new Error(`News service request failed (${response.status})`);
        const items = parseNewsFeed(await response.text());
        if (!controller.signal.aborted) setArticles(items);
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error('EV news loading failed', err);
        setError('Could not load Google News. Please retry or open the search directly.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void load();
    return () => controller.abort();
  }, [region, retry]);

  return <main className="min-h-screen bg-gray-50 pt-24">
    <div className="mx-auto max-w-5xl space-y-6 px-4 pb-16 sm:px-6">
      <div>
        <div className="flex items-center gap-2 text-sm font-semibold text-green-700"><Newspaper className="h-5 w-5" /> EV UPDATES</div>
        <h1 className="mt-2 text-3xl font-bold text-gray-900">Electric vehicle news</h1>
        <p className="mt-2 text-gray-600">Recent English-language headlines from Google News. Open a story to read it at its source.</p>
      </div>
      <nav aria-label="News regions" className="flex flex-wrap gap-2 rounded-xl bg-white p-2 shadow-sm">
        {([{ value: 'world', label: 'Worldwide' }, { value: 'india', label: 'India' }] as const).map((tab) =>
          <Link key={tab.value} to={`/updates/${tab.value}`} aria-current={region === tab.value ? 'page' : undefined}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${region === tab.value ? 'bg-green-600 text-white' : 'text-gray-700 hover:bg-gray-100'}`}>
            {tab.label}
          </Link>)}
      </nav>
      <section aria-labelledby="news-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 id="news-heading" className="text-xl font-semibold text-gray-900">{region === 'india' ? 'India' : 'Worldwide'} EV news</h2>
            <p className="mt-1 text-sm text-gray-600">Up to 30 headlines from a Google News search for the past 14 days.</p>
          </div>
          <a href={googleNewsUrl(region)} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-green-700 underline">Open Google News</a>
        </div>
        {loading && <p role="status" className="rounded-xl bg-white p-5 text-gray-600 shadow-sm">Loading news…</p>}
        {error && <div role="alert" className="rounded-xl bg-red-50 p-5 text-red-800">
          <p>{error}</p><button type="button" className="mt-2 font-semibold underline" onClick={() => setRetry((count) => count + 1)}>Retry</button>
        </div>}
        {!loading && !error && articles.length === 0 && <p className="rounded-xl bg-white p-5 text-gray-600 shadow-sm">No headlines are available right now. Try the Google News search above.</p>}
        {articles.length > 0 && <ul className="grid gap-3">
          {articles.map((article) => <li key={article.url} className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-600">{article.source} · <time dateTime={new Date(article.published).toISOString()}>{new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(article.published)}</time></p>
            <a href={article.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-start gap-2 text-lg font-semibold text-gray-900 hover:text-green-700">
              <span>{article.title}</span><ExternalLink className="mt-1 h-4 w-4 shrink-0" aria-label="Opens in a new tab" />
            </a>
          </li>)}
        </ul>}
      </section>
    </div>
  </main>;
}
