import fs from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';

const OFFICIAL_CDN_CORE_URL =
  'https://cubism.live2d.com/sdk-web/cubismcore/live2dcubismcore.min.js';

export async function GET() {
  const candidates = [
    {
      diskPath: path.join(process.cwd(), 'public', 'live2d', 'live2dcubismcore.min.js'),
      publicUrl: '/live2d/live2dcubismcore.min.js',
    },
    {
      diskPath: path.join(process.cwd(), 'public', 'live2dcubismcore.min.js'),
      publicUrl: '/live2dcubismcore.min.js',
    },
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate.diskPath)) {
      return NextResponse.json({ url: candidate.publicUrl }, { status: 200 });
    }
  }

  return NextResponse.json({ url: OFFICIAL_CDN_CORE_URL }, { status: 200 });
}
