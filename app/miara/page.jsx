import MiaraStudio from '@/components/miara/MiaraStudio';

export const metadata = {
  title: 'Miara Studio — Live2D Character Playground',
  description:
    'Isolated full-body Live2D character studio for Miara with expression, animation, physics, and appearance controls.',
};

export default function MiaraPage() {
  return <MiaraStudio />;
}
