'use server';

import { prisma } from '@/lib/prisma';
import { getCurrentUser } from './auth';

export async function clearAllUserData() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { error: 'Unauthorized' };
    }

    // Delete all sales data
    await prisma.sale.deleteMany({
      where: { userId: user.id }
    });

    // Delete all cached reports
    await prisma.report.deleteMany({
      where: { userId: user.id }
    });

    return { success: true };
  } catch (error) {
    console.error('Error clearing user data:', error);
    return { error: 'Failed to clear data' };
  }
}
