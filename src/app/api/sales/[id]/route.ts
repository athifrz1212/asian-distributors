import { NextResponse } from 'next/server';
import { SalesService } from '@/services/sales.service';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const order = await SalesService.getOrderById(params.id);
    if (!order) {
      return NextResponse.json({ error: 'Sales order not found' }, { status: 404 });
    }
    return NextResponse.json(order);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
