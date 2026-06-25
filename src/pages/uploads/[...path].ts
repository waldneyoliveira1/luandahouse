import type { APIRoute } from 'astro';
import { existsSync, createReadStream } from 'fs';
import { join, extname, resolve } from 'path';

const MIME: Record<string, string> = {
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif',
};

export const GET: APIRoute = ({ params }) => {
  // Only active when DATA_DIR is set (production); dev uses public/uploads/ statically
  const DATA_DIR = process.env.DATA_DIR;
  if (!DATA_DIR) return new Response('Not found', { status: 404 });

  const uploadsDir = join(DATA_DIR, 'uploads');
  const requested  = resolve(join(uploadsDir, params.path ?? ''));

  // Prevent path traversal
  if (!requested.startsWith(uploadsDir)) {
    return new Response('Forbidden', { status: 403 });
  }

  if (!existsSync(requested)) {
    return new Response('Not found', { status: 404 });
  }

  const ext         = extname(requested).toLowerCase();
  const contentType = MIME[ext] ?? 'application/octet-stream';

  return new Response(createReadStream(requested) as unknown as ReadableStream, {
    headers: {
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
};
