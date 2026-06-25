import type { APIRoute } from 'astro';
import { getProperties } from '../../../lib/queries';

export const GET: APIRoute = ({ url }) => {
  const p = url.searchParams;
  const { properties, total } = getProperties({
    type: p.get('type') ?? undefined,
    property_type: p.get('property_type') ?? undefined,
    neighborhood: p.get('neighborhood') ?? undefined,
    q: p.get('q') ?? undefined,
    bedrooms: p.get('bedrooms') ? Number(p.get('bedrooms')) : undefined,
    min_price: p.get('min_price') ? Number(p.get('min_price')) : undefined,
    max_price: p.get('max_price') ? Number(p.get('max_price')) : undefined,
    page: p.get('page') ? Number(p.get('page')) : 1,
    limit: p.get('limit') ? Number(p.get('limit')) : 12,
  });

  return new Response(JSON.stringify({ properties, total, page: Number(p.get('page') ?? 1) }), {
    headers: { 'Content-Type': 'application/json' },
  });
};
