import type { APIRoute } from 'astro';
import { setFeatured } from '../../../../lib/queries';

export const POST: APIRoute = async ({ request, redirect, session }) => {
  const user = await session?.get('adminUser');
  if (!user) return new Response('Unauthorized', { status: 401 });

  const form = await request.formData();
  const id = Number(form.get('id'));
  const featured = form.get('featured') === '1' ? 1 : 0;

  if (id) setFeatured(id, featured);

  const back = form.get('back')?.toString() ?? '/admin/destaques';
  return redirect(back);
};
