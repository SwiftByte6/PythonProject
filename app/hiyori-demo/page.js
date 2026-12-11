import fs from 'fs';
import path from 'path';
import HiyoriDemo from '@/components/hiyori/HiyoriDemo';

export const metadata = {
  title: 'Kia Live2D Demo',
  description: 'Interactive Live2D Kia expression and motion demo.',
};

function resolveCubismCoreUrl() {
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
      return candidate.publicUrl;
    }
  }

  return 'https://cubism.live2d.com/sdk-web/cubismcore/live2dcubismcore.min.js';
}

export default function HiyoriDemoPage() {
  const coreScriptUrl = resolveCubismCoreUrl();
  return <HiyoriDemo coreScriptUrl={coreScriptUrl} />;
}
