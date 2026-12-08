import { NextResponse } from 'next/server';
import { DashboardService } from '@/services/dashboard.service';

export async function GET() {
  try {
    const metrics = await DashboardService.getMetrics();
    return NextResponse.json(metrics);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
