'use server';

import { prisma } from '@/lib/prisma';
import { getCurrentUser } from './auth';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function uploadFileToStorage(file: File) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { error: 'Unauthorized' };
    }

    const fileName = `${user.id}/${Date.now()}_${file.name}`;
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const { data, error } = await supabase.storage
      .from('sales-data')
      .upload(fileName, buffer, {
        contentType: file.type,
        upsert: false
      });

    if (error) {
      console.error('Storage error:', error);
      return { error: error.message };
    }

    return { success: true, filePath: data.path };
  } catch (error) {
    console.error('Upload error:', error);
    return { error: 'Failed to upload file' };
  }
}

export async function saveSalesData(transactions: any[]) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { error: 'Unauthorized' };
    }

    // Delete existing sales data for this user
    await prisma.sale.deleteMany({
      where: { userId: user.id }
    });

    // Insert new sales data
    const salesData = transactions.map(t => ({
      userId: user.id,
      date: new Date(t.date),
      invoiceNo: t.invoiceNo,
      customerName: t.customerName,
      customerPhone: t.customerPhone || '',
      productName: t.productName,
      category: t.category || '',
      quantity: t.quantity,
      unitPrice: t.unitPrice || t.sellingPrice || 0,
      totalPrice: t.totalPrice || 0, // Don't fallback to totalRevenue!
      costPrice: t.costPrice,
      paymentMethod: t.paymentMethod || 'Cash',
      status: t.status || 'Paid'
    }));

    // Debug: Log first Oct 2025 transaction
    const oct2025Sample = salesData.find(s => s.date >= new Date('2025-10-01') && s.date < new Date('2025-11-01'));
    if (oct2025Sample) {
      console.log('💾 Sample Oct 2025 transaction being saved:', {
        date: oct2025Sample.date,
        invoice: oct2025Sample.invoiceNo,
        totalPrice: oct2025Sample.totalPrice
      });
    }

    await prisma.sale.createMany({
      data: salesData,
      skipDuplicates: true
    });

    return { success: true, count: salesData.length };
  } catch (error) {
    console.error('Error saving sales data:', error);
    return { error: 'Failed to save sales data' };
  }
}

export async function getSalesData(startDate?: string, endDate?: string) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return null;
    }

    const where: any = { userId: user.id };

    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate);
      if (endDate) where.date.lte = new Date(endDate);
    }

    const sales = await prisma.sale.findMany({
      where,
      orderBy: { date: 'desc' }
    });

    return sales;
  } catch (error) {
    console.error('Error getting sales data:', error);
    return null;
  }
}
