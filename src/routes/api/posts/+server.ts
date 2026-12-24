import { json, type RequestHandler } from '@sveltejs/kit';
import { getServerSupabase } from '$lib/server/sync';

const DEFAULT_LIMIT = 40;
const MAX_LIMIT = 100;

export const GET: RequestHandler = async ({ url }) => {
  const account = url.searchParams.get('account') || 'copiumbuilder';
  const status = url.searchParams.get('status');
  const cursor = url.searchParams.get('cursor');
  const rawLimit = parseInt(url.searchParams.get('limit') || String(DEFAULT_LIMIT), 10);
  const limit = Math.min(Math.max(1, isNaN(rawLimit) ? DEFAULT_LIMIT : rawLimit), MAX_LIMIT);

  try {
    const supabase = getServerSupabase();
    let query = supabase
      .from('content_posts')
      .select('id, title, status, scheduled_date, description, likes, comments, shares, thumbnail, transcript, created_at')
      .eq('account_id', account)
      .order('created_at', { ascending: false })
      .limit(limit + 1);

    if (status && status !== 'ALL') {
      query = query.eq('status', status);
    }

    if (cursor) {
      query = query.lt('created_at', cursor);
    }

    const { data: rows, error } = await query;
    if (error) {
      return json({ error: error.message }, { status: 500 });
    }

    const list = rows || [];
    const hasMore = list.length > limit;
    const pageRows = hasMore ? list.slice(0, limit) : list;
    const nextCursor = hasMore ? pageRows[pageRows.length - 1]?.created_at ?? null : null;

    const items = pageRows.map((p: any) => ({
      id: p.id,
      title: p.title,
      status: p.status,
      scheduledDate: p.scheduled_date,
      description: p.description,
      likes: p.likes ?? 0,
      comments: p.comments ?? 0,
      shares: p.shares ?? 0,
      thumbnail: p.thumbnail ?? '',
      transcript: p.transcript ?? null
    }));

    return json({ items, nextCursor, hasMore });
  } catch (err: any) {
    return json({ error: err?.message || 'Failed to fetch posts' }, { status: 500 });
  }
};
