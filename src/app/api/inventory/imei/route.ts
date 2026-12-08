import { NextResponse } from 'next/server';
import { InventoryService } from '@/services/inventory.service';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const imei = searchParams.get('imei');
    const variantId = searchParams.get('variantId');

    if (imei) {
      const trace = await InventoryService.traceIMEI(imei);
      if (!trace) {
        return NextResponse.json({ error: `IMEI ${imei} not found in system` }, { status: 404 });
      }
      return NextResponse.json(trace);
    }

    if (variantId) {
      const serials = await InventoryService.getAvailableSerials(variantId);
      return NextResponse.json(serials);
    }

    return NextResponse.json({ error: 'Please provide either ?imei= or ?variantId=' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
