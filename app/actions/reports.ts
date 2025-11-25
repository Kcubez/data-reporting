'use server';

import { prisma } from '@/lib/prisma';
import { getCurrentUser } from './auth';

export async function saveReport(reportType: string, reportData: any, fileName?: string) {
  try {
    const user = await getCurrentUser();
    
    if (!user) {
      return { error: 'Unauthorized' };
    }

    // Check if report exists for this user and type
    const existingReport = await prisma.report.findFirst({
      where: {
        userId: user.id,
        reportType
      }
    });

    if (existingReport) {
      // Update existing report
      await prisma.report.update({
        where: { id: existingReport.id },
        data: { 
          reportData,
          fileName: fileName || existingReport.fileName
        }
      });
    } else {
      // Create new report
      await prisma.report.create({
        data: {
          userId: user.id,
          reportType,
          reportData,
          fileName
        }
      });
    }

    return { success: true };
  } catch (error) {
    console.error('Error saving report:', error);
    return { error: 'Failed to save report' };
  }
}

export async function getReport(reportType: string) {
  try {
    const user = await getCurrentUser();
    
    if (!user) {
      return null;
    }

    const report = await prisma.report.findFirst({
      where: {
        userId: user.id,
        reportType
      },
      orderBy: {
        updatedAt: 'desc'
      }
    });

    return report?.reportData || null;
  } catch (error) {
    console.error('Error getting report:', error);
    return null;
  }
}

export async function saveMasterData(transactions: any[]) {
  try {
    const user = await getCurrentUser();
    
    if (!user) {
      return { error: 'Unauthorized' };
    }

    await saveReport('master-data', { transactions });
    return { success: true };
  } catch (error) {
    console.error('Error saving master data:', error);
    return { error: 'Failed to save data' };
  }
}

export async function getMasterData() {
  try {
    const data = await getReport('master-data');
    return (data as any)?.transactions || null;
  } catch (error) {
    console.error('Error getting master data:', error);
    return null;
  }
}
