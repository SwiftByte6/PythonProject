import { NextResponse } from 'next/server';
import { authenticateCompanionRequest } from '@/lib/companion/auth';
import { getLifeTimeline } from '@/lib/lifeContext/timelineService';

export async function GET(request) {
  try {
    const auth = await authenticateCompanionRequest(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const { searchParams } = new URL(request.url);
    const year = searchParams.get('year') || '';
    const category = searchParams.get('category') || '';

    const result = await getLifeTimeline(auth.authedSupabase, auth.user.id, {
      year,
      category,
    });

    return NextResponse.json(
      {
        items: result.items,
        years: result.years,
        schemaReady: !result.schemaMissing,
      },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Failed to load life timeline.' },
      { status: 500 }
    );
  }
}
