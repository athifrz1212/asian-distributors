import { NextResponse } from 'next/server';
import { BillingService } from '@/services/billing.service';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const view = searchParams.get('view');

    if (view === 'cheques') {
      const pending = await BillingService.getPendingCheques();
      return NextResponse.json(pending);
    }

    if (view === 'aging') {
      const aging = await BillingService.getCustomerAgingReport();
      return NextResponse.json(aging);
    }

    const pending = await BillingService.getPendingCheques();
    return NextResponse.json(pending);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const payment = await BillingService.processPayment(body);
    return NextResponse.json(payment, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { chequeId, status, bounceReason } = body;
    const updated = await BillingService.updateChequeStatus(chequeId, status, bounceReason);
    return NextResponse.json(updated);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
