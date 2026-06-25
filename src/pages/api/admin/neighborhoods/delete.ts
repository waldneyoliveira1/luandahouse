import type { APIRoute } from 'astro';
import { deleteNeighborhood } from '../../../../lib/queries';

export const POST: APIRoute = async ({ request, redirect, session }) => {
  const user = await session?.get('adminUser');
  if (!user) return new Response('Unauthorized', { status: 401 });

  const form = await request.formData();
  const id = Number(form.get('id'));
  if (id) deleteNeighborhood(id);

  return redirect('/admin/bairros?msg=deleted');
};
