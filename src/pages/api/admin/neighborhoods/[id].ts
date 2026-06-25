import type { APIRoute } from 'astro';
import { updateNeighborhood } from '../../../../lib/queries';

export const POST: APIRoute = async ({ request, redirect, session, params }) => {
  const user = await session?.get('adminUser');
  if (!user) return new Response('Unauthorized', { status: 401 });

  const id = Number(params.id);
  if (!id) return redirect('/admin/bairros');

  const form = await request.formData();
  const name = form.get('name')?.toString().trim() ?? '';
  if (!name) return redirect(`/admin/bairros/${id}?error=missing`);

  try {
    updateNeighborhood(id, {
      name,
      description: form.get('description')?.toString() ?? '',
      zone:        form.get('zone')?.toString() ?? '',
      district:    form.get('district')?.toString() ?? '',
      image_url:   form.get('image_url')?.toString() ?? '',
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : '';
    if (msg.includes('UNIQUE')) return redirect(`/admin/bairros/${id}?error=name_exists`);
    throw e;
  }

  return redirect('/admin/bairros?msg=updated');
};
