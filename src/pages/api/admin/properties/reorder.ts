import type { APIRoute } from 'astro';
import { updateFeaturedOrder } from '../../../../lib/queries';

export const POST: APIRoute = async ({ request, session }) => {
  const user = await session?.get('adminUser');
  if (!user) return new Response('Unauthorized', { status: 401 });

  const { ids } = await request.json() as { ids: number[] };

  if (!Array.isArray(ids) || ids.length === 0) {
    return new Response(JSON.stringify({ error: 'ids required' }), { status: 400 });
  }

  updateFeaturedOrder(ids);

  return new Response(JSON.stringify({ ok: true }), {
    headers: { 'Content-Type': 'application/json' },
  });
};
