import { guard, json, parseSymbols } from '../lib/guard';
import { collectNews } from '../lib/newsSources';

export const config = { path: '/api/news' };

// GET /api/news?symbols=AAPL,MSFT  ->  { headlines, errors }
export default async (req: Request): Promise<Response> => {
  const blocked = guard(req, 'news', 60);
  if (blocked) return blocked;
  const symbols = parseSymbols(new URL(req.url).searchParams.get('symbols'));
  if (!symbols.length) return json({ error: 'Provide ?symbols=AAPL,MSFT' }, 400);
  const { headlines, errors } = await collectNews(symbols);
  // Short shared cache so frequent polling does not hammer the upstream sources.
  return json({ headlines, errors }, 200, { 'Cache-Control': 'private, max-age=25' });
};
