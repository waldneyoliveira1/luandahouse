import type { APIRoute } from 'astro';
import { getProperties, getNeighborhoods } from '../../../lib/queries';

export const GET: APIRoute = ({ url }) => {
  const q = url.searchParams.get('q') ?? '';

  if (q.length < 2) {
    return new Response(JSON.stringify({ properties: [], neighborhoods: [] }), {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { properties } = getProperties({ q, limit: 5 });
  const allNeighborhoods = getNeighborhoods();
  const neighborhoods = allNeighborhoods.filter(n =>
    n.name.toLowerCase().includes(q.toLowerCase())
  ).slice(0, 3);

  return new Response(JSON.stringify({ properties, neighborhoods }), {
    headers: { 'Content-Type': 'application/json' },
  });
};
