import type { APIRoute } from 'astro';
import { updateAgent } from '../../../../lib/queries';

export const POST: APIRoute = async ({ request, redirect, session, params }) => {
  const user = await session?.get('adminUser');
  if (!user) return new Response('Unauthorized', { status: 401 });

  const id = Number(params.id);
  if (!id) return redirect('/admin/agentes');

  const form = await request.formData();
  const name  = form.get('name')?.toString().trim() ?? '';
  const email = form.get('email')?.toString().trim() ?? '';

  if (!name || !email) return redirect(`/admin/agentes/${id}?error=missing`);

  try {
    updateAgent(id, {
      name,
      email,
      phone:     form.get('phone')?.toString() ?? '',
      bio:       form.get('bio')?.toString() ?? '',
      photo_url: form.get('photo_url')?.toString() ?? '',
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : '';
    if (msg.includes('UNIQUE')) return redirect(`/admin/agentes/${id}?error=email_exists`);
    throw e;
  }

  return redirect(`/admin/agentes/${id}?msg=updated`);
};
