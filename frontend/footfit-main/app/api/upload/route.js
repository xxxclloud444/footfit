import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req) {
  try {
    const form = await req.formData();
    const file = form.get('file');
    if (!file) {
      return NextResponse.json({ message: 'no file' }, { status: 400 });
    }

    const buf = Buffer.from(await file.arrayBuffer());
    // TODO: buf를 분석 모델로 넘기거나 저장 처리
    return NextResponse.json({ ok: true, size: buf.length });
  } catch (e) {
    console.error('upload error:', e);
    return NextResponse.json({ message: 'server error' }, { status: 500 });
  }
}
