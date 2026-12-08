import { NextResponse } from 'next/server';
import { InventoryService } from '@/services/inventory.service';
import { CategoryType } from '@/types';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category') as CategoryType | null;
    const format = searchParams.get('format');

    const catalog = await InventoryService.getCatalog(category || undefined);

    if (format === 'cached') {
      // Flatten for offline IndexedDB cache
      const cached = catalog.flatMap((p: any) =>
        p.variants.map((v: any) => ({
          id: p.id,
          name: p.name,
          brandName: p.brand,
          categoryType: p.categoryType,
          variantId: v.id,
          sku: v.sku,
          variantName: v.variantName,
          wholesalePrice: v.wholesalePrice,
          availableStock: v.inStock,
        }))
      );
      return NextResponse.json(cached);
    }

    return NextResponse.json(catalog);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const result = await InventoryService.receiveStock(body);
    return NextResponse.json(result, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
