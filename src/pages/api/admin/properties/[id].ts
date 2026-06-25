import type { APIRoute } from 'astro';
import { updateProperty, deleteProperty } from '../../../../lib/queries';

function toNullableInt(val: FormDataEntryValue | null): number | null {
  const n = Number(val);
  return val && n > 0 ? n : null;
}

export const POST: APIRoute = async ({ request, params, redirect, session }) => {
  const user = await session?.get('adminUser');
  if (!user) return new Response('Unauthorized', { status: 401 });

  const id = Number(params.id);
  const form = await request.formData();

  const images = (form.get('images')?.toString() ?? '').split('\n').map(s => s.trim()).filter(Boolean);
  const features = (form.get('features')?.toString() ?? '').split('\n').map(s => s.trim()).filter(Boolean);

  updateProperty(id, {
    title: form.get('title')?.toString(),
    description: form.get('description')?.toString(),
    price: Number(form.get('price') ?? 0),
    price_currency: form.get('price_currency')?.toString(),
    transaction_type: form.get('transaction_type')?.toString(),
    property_type: form.get('property_type')?.toString(),
    bedrooms: Number(form.get('bedrooms') ?? 0),
    bathrooms: Number(form.get('bathrooms') ?? 0),
    area: Number(form.get('area') ?? 0),
    floor: Number(form.get('floor') ?? 0),
    total_floors: Number(form.get('total_floors') ?? 0),
    parking: Number(form.get('parking') ?? 0),
    address: form.get('address')?.toString(),
    neighborhood_id: toNullableInt(form.get('neighborhood_id')),
    images: JSON.stringify(images),
    features: JSON.stringify(features),
    status: form.get('status')?.toString(),
    featured: form.get('featured') === '1' ? 1 : 0,
    agent_id: toNullableInt(form.get('agent_id')),
  });

  return redirect(`/admin/imoveis?msg=updated`);
};

export const DELETE: APIRoute = async ({ params, session }) => {
  const user = await session?.get('adminUser');
  if (!user) return new Response('Unauthorized', { status: 401 });

  deleteProperty(Number(params.id));
  return new Response(JSON.stringify({ success: true }), {
    headers: { 'Content-Type': 'application/json' },
  });
};
