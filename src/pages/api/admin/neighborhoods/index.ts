import type { APIRoute } from 'astro';
import { createNeighborhood } from '../../../../lib/queries';

export const POST: APIRoute = async ({ request, redirect, session }) => {
  const user = await session?.get('adminUser');
  if (!user) return new Response('Unauthorized', { status: 401 });

  const form = await request.formData();
  const name = form.get('name')?.toString().trim() ?? '';
  if (!name) return redirect('/admin/bairros?error=missing');

  try {
    createNeighborhood({
      name,
      description: form.get('description')?.toString() ?? '',
      zone:        form.get('zone')?.toString() ?? '',
      district:    form.get('district')?.toString() ?? '',
      image_url:   form.get('image_url')?.toString() ?? '',
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : '';
    if (msg.includes('UNIQUE')) return redirect('/admin/bairros?error=name_exists');
    throw e;
  }

  return redirect('/admin/bairros?msg=created');
};
