import { NextResponse } from 'next/server';
import { authenticateCompanionRequest } from '@/lib/companion/auth';
import { syncAllLifeContextToKiaMemory } from '@/lib/lifeContext/lifeContextMemorySync';

export async function POST(request) {
  try {
    const auth = await authenticateCompanionRequest(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const body = await request.json().catch(() => ({}));
    const autoFormat = body?.autoFormat !== false;

    const result = await syncAllLifeContextToKiaMemory(
      auth.authedSupabase,
      auth.user.id,
      { autoFormat }
    );

    if (result.tableMissing) {
      return NextResponse.json(
        { error: 'personal_facts table missing. Run life_context_schema.sql.' },
        { status: 503 }
      );
    }

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Failed to sync life context to Kia memory.' },
      { status: 500 }
    );
  }
}
