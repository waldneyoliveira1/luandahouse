import type { APIRoute } from 'astro';
import { getPropertyById } from '../../../lib/queries';

export const GET: APIRoute = ({ params }) => {
  const id = Number(params.id);
  if (isNaN(id)) {
    return new Response(JSON.stringify({ error: 'ID inválido' }), { status: 400 });
  }

  const property = getPropertyById(id);
  if (!property) {
    return new Response(JSON.stringify({ error: 'Imóvel não encontrado' }), { status: 404 });
  }

  return new Response(JSON.stringify(property), {
    headers: { 'Content-Type': 'application/json' },
  });
};
