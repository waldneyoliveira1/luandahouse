import type { APIRoute } from 'astro';
import { deleteAgent } from '../../../../lib/queries';

export const POST: APIRoute = async ({ request, redirect, session }) => {
  const user = await session?.get('adminUser');
  if (!user) return new Response('Unauthorized', { status: 401 });

  const form = await request.formData();
  const id = Number(form.get('id'));
  if (id) deleteAgent(id);

  return redirect('/admin/agentes?msg=deleted');
};
