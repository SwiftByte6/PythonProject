import { NextResponse } from 'next/server';
import { authenticateCompanionRequest } from '@/lib/companion/auth';

const ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(request) {
  try {
    const auth = await authenticateCompanionRequest(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'Image file is required.' }, { status: 400 });
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: 'Only PNG, JPEG, WEBP, and GIF images are supported.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: 'Image size must be 5 MB or less.' },
        { status: 400 }
      );
    }

    const safeName = String(file.name || 'image.png').replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `${auth.user.id}/${Date.now()}-${safeName}`;
    const bytes = new Uint8Array(await file.arrayBuffer());

    const { error: uploadErr } = await auth.authedSupabase.storage
      .from('journal-attachments')
      .upload(path, bytes, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadErr) {
      return NextResponse.json(
        {
          error:
            uploadErr.message ||
            'Upload failed. Ensure life_context_schema.sql created the journal-attachments bucket.',
        },
        { status: 500 }
      );
    }

    const { data: signed } = await auth.authedSupabase.storage
      .from('journal-attachments')
      .createSignedUrl(path, 3600);

    return NextResponse.json(
      {
        attachment: {
          path,
          name: file.name || safeName,
          size: file.size,
          contentType: file.type,
          url: signed?.signedUrl || null,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Failed to upload attachment.' },
      { status: 500 }
    );
  }
}
