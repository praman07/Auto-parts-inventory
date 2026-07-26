import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const dateStr = searchParams.get('date');

        if (!dateStr) {
            return NextResponse.json({ error: 'Date is required' }, { status: 400 });
        }

        const startDate = new Date(dateStr);
        startDate.setUTCHours(0, 0, 0, 0);

        const endDate = new Date(dateStr);
        endDate.setUTCHours(23, 59, 59, 999);

        // Fetch items for sales on this date in a single joined query
        const { data: items, error: itemsError } = await supabase
            .from('sale_items')
            .select(`
                id,
                sale_id,
                product_id,
                quantity,
                unit_price,
                subtotal,
                products (
                    name,
                    part_number,
                    sku
                ),
                sales!inner (
                    id,
                    created_at,
                    total_amount
                )
            `)
            .gte('sales.created_at', startDate.toISOString())
            .lte('sales.created_at', endDate.toISOString())
            .order('created_at', { ascending: false });

        if (itemsError) throw itemsError;

        return NextResponse.json({ data: items || [] });
    } catch (e: any) {
        console.error('Error fetching daily sales:', e);
        return NextResponse.json({ error: e.message || 'Server Error' }, { status: 500 });
    }
}

export async function PATCH(request: Request) {
    try {
        const body = await request.json();
        const { itemId, newQuantity, productId, oldQuantity, saleId, unitPrice, newUnitPrice } = body;

        if (!itemId || newQuantity === undefined || newQuantity < 0) {
            return NextResponse.json({ error: 'Invalid parameters' }, { status: 400 });
        }

        const effectiveUnitPrice = newUnitPrice !== undefined ? Number(newUnitPrice) : Number(unitPrice);
        const oldSubtotal = oldQuantity * (unitPrice || 0);
        const newSubtotal = newQuantity * effectiveUnitPrice;
        const subtotalDiff = newSubtotal - oldSubtotal;
        const quantityDiff = newQuantity - oldQuantity;

        if (newQuantity === 0) {
            // Delete item
            await supabase.from('sale_items').delete().eq('id', itemId);
        } else {
            // Update quantity & unit price
            await supabase
                .from('sale_items')
                .update({ 
                    quantity: newQuantity, 
                    unit_price: effectiveUnitPrice,
                    subtotal: newSubtotal 
                })
                .eq('id', itemId);
        }

        // Adjust product stock (sold more = reduce stock; sold less = restore stock)
        if (quantityDiff !== 0 && productId) {
            const { data: product } = await supabase.from('products').select('stock_quantity').eq('id', productId).single();
            if (product) {
                const newStock = (product.stock_quantity || 0) - quantityDiff;
                await supabase.from('products').update({ stock_quantity: Math.max(0, newStock) }).eq('id', productId);
            }
        }

        // Adjust Sale Total Amount
        if (saleId && subtotalDiff !== 0) {
            const { data: sale } = await supabase.from('sales').select('total_amount').eq('id', saleId).single();
            if (sale) {
                const updatedTotal = Math.max(0, (sale.total_amount || 0) + subtotalDiff);
                await supabase.from('sales').update({ total_amount: updatedTotal }).eq('id', saleId);
            }
        }

        return NextResponse.json({ success: true });
    } catch (e: any) {
        console.error('Error updating sale item:', e);
        return NextResponse.json({ error: e.message || 'Server Error' }, { status: 500 });
    }
}

export async function DELETE(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const itemId = searchParams.get('itemId');

        if (!itemId) {
            return NextResponse.json({ error: 'Item ID is required' }, { status: 400 });
        }

        // Get sale item details before deletion
        const { data: item, error: fetchErr } = await supabase
            .from('sale_items')
            .select('id, sale_id, product_id, quantity, subtotal')
            .eq('id', itemId)
            .single();

        if (fetchErr || !item) {
            return NextResponse.json({ error: 'Sale item not found' }, { status: 404 });
        }

        // 1. Delete the sale item
        const { error: delErr } = await supabase.from('sale_items').delete().eq('id', itemId);
        if (delErr) throw delErr;

        // 2. Restore stock quantity
        if (item.product_id) {
            const { data: prod } = await supabase.from('products').select('stock_quantity').eq('id', item.product_id).single();
            if (prod) {
                await supabase.from('products').update({ stock_quantity: (prod.stock_quantity || 0) + item.quantity }).eq('id', item.product_id);
            }
        }

        // 3. Deduct subtotal from sale total
        if (item.sale_id) {
            const { data: sale } = await supabase.from('sales').select('total_amount').eq('id', item.sale_id).single();
            if (sale) {
                const newTotal = Math.max(0, (sale.total_amount || 0) - item.subtotal);
                await supabase.from('sales').update({ total_amount: newTotal }).eq('id', item.sale_id);
            }
        }

        return NextResponse.json({ success: true, message: 'Sale item deleted and stock restored.' });
    } catch (e: any) {
        console.error('Error deleting sale item:', e);
        return NextResponse.json({ error: e.message || 'Server Error' }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { date, productId, quantity, unitPrice } = body;

        if (!date || !productId || !quantity || quantity <= 0) {
            return NextResponse.json({ error: 'Missing required parameters (date, productId, quantity)' }, { status: 400 });
        }

        const startDate = new Date(date);
        startDate.setUTCHours(0, 0, 0, 0);

        const endDate = new Date(date);
        endDate.setUTCHours(23, 59, 59, 999);

        // 1. Find existing sale record for this date or create a new one
        const { data: sales } = await supabase
            .from('sales')
            .select('id, total_amount')
            .gte('created_at', startDate.toISOString())
            .lte('created_at', endDate.toISOString())
            .order('created_at', { ascending: false })
            .limit(1);

        let saleId: string;
        let currentTotal = 0;

        if (sales && sales.length > 0) {
            saleId = sales[0].id;
            currentTotal = sales[0].total_amount || 0;
        } else {
            const { data: shop } = await supabase.from('shops').select('id').limit(1).single();
            const { data: newSale, error: saleErr } = await supabase
                .from('sales')
                .insert({
                    shop_id: shop?.id || null,
                    total_amount: 0,
                    created_at: new Date(date + "T12:00:00.000Z").toISOString()
                })
                .select('id')
                .single();

            if (saleErr) throw saleErr;
            saleId = newSale.id;
        }

        // 2. Fetch product details
        const { data: product, error: prodErr } = await supabase
            .from('products')
            .select('id, name, selling_price, stock_quantity')
            .eq('id', productId)
            .single();

        if (prodErr || !product) {
            return NextResponse.json({ error: 'Product not found' }, { status: 404 });
        }

        const finalPrice = unitPrice !== undefined && unitPrice !== null && !isNaN(Number(unitPrice)) 
            ? Number(unitPrice) 
            : (product.selling_price || 0);

        const subtotal = finalPrice * quantity;

        // 3. Create sale item
        const { data: newItem, error: itemErr } = await supabase
            .from('sale_items')
            .insert({
                sale_id: saleId,
                product_id: productId,
                quantity,
                unit_price: finalPrice,
                subtotal
            })
            .select(`
                id,
                sale_id,
                product_id,
                quantity,
                unit_price,
                subtotal,
                products (
                    name,
                    part_number,
                    sku
                ),
                sales (
                    created_at,
                    total_amount
                )
            `)
            .single();

        if (itemErr) throw itemErr;

        // 4. Decrement inventory stock
        await supabase
            .from('products')
            .update({ stock_quantity: Math.max(0, (product.stock_quantity || 0) - quantity) })
            .eq('id', productId);

        // 5. Update sale total
        await supabase
            .from('sales')
            .update({ total_amount: currentTotal + subtotal })
            .eq('id', saleId);

        return NextResponse.json({ success: true, item: newItem });
    } catch (e: any) {
        console.error('Error adding sale item:', e);
        return NextResponse.json({ error: e.message || 'Server Error' }, { status: 500 });
    }
}

