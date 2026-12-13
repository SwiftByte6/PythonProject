import { NextResponse } from 'next/server';
import { authenticateCompanionRequest } from '@/lib/companion/auth';
import { getAiStatus } from '@/lib/ai/client';

export async function GET(request) {
  try {
    const auth = await authenticateCompanionRequest(request);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const status = await getAiStatus();
    return NextResponse.json(status, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: error?.message || 'Failed to check AI provider status.' },
      { status: 500 }
    );
  }
}
