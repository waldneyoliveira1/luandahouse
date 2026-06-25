import type { APIRoute } from 'astro';
import { writeFile, mkdir } from 'fs/promises';
import { join, extname } from 'path';
import { randomBytes } from 'crypto';

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
const MAX_SIZE = 10 * 1024 * 1024; // 10 MB

export const POST: APIRoute = async ({ request, session }) => {
  const user = await session?.get('adminUser');
  if (!user) return new Response(JSON.stringify({ error: 'Não autorizado' }), { status: 401 });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return new Response(JSON.stringify({ error: 'Pedido inválido' }), { status: 400 });
  }

  const files = form.getAll('files');
  if (!files.length) {
    return new Response(JSON.stringify({ error: 'Nenhum ficheiro enviado' }), { status: 400 });
  }

  const DATA_DIR  = process.env.DATA_DIR ?? join(process.cwd(), 'public');
  const uploadDir = join(DATA_DIR, 'uploads');
  await mkdir(uploadDir, { recursive: true });

  const paths: string[] = [];
  const errors: string[] = [];

  for (const entry of files) {
    if (!(entry instanceof File)) continue;

    if (!ALLOWED_TYPES.includes(entry.type)) {
      errors.push(`${entry.name}: tipo não suportado (${entry.type})`);
      continue;
    }

    if (entry.size > MAX_SIZE) {
      errors.push(`${entry.name}: ficheiro muito grande (máx. 10 MB)`);
      continue;
    }

    const ext = extname(entry.name).toLowerCase() || '.jpg';
    const filename = `${Date.now()}-${randomBytes(6).toString('hex')}${ext}`;
    const filepath = join(uploadDir, filename);

    await writeFile(filepath, Buffer.from(await entry.arrayBuffer()));
    paths.push(`/uploads/${filename}`);
  }

  return new Response(JSON.stringify({ paths, errors }), {
    headers: { 'Content-Type': 'application/json' },
  });
};
