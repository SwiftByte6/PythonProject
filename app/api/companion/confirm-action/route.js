import { NextResponse } from 'next/server';
import { z } from 'zod';
import { authenticateCompanionRequest } from '@/lib/companion/auth';

export async function POST(request) {
  try {
    const auth = await authenticateCompanionRequest(request);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = await request.json();
    const parsed = z
      .object({
        actionType: z.literal('confirm_delete_task'),
        taskId: z.string().uuid(),
      })
      .safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid confirmation payload.' }, { status: 400 });
    }

    const { data, error } = await auth.authedSupabase
      .from('todos')
      .delete()
      .eq('id', parsed.data.taskId)
      .eq('user_id', auth.user.id)
      .select('id, title')
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json({ error: 'Task not found for your account.' }, { status: 404 });
    }

    return NextResponse.json({ deleted: true, task: data }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: error?.message || 'Failed to confirm action.' },
      { status: 500 }
    );
  }
}
