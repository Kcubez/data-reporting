'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileText, Package, FolderTree, Users, TrendingUp } from 'lucide-react';
import type { ReportType } from '@/lib/report-types';
import { REPORT_CONFIGS } from '@/lib/report-types';

interface ReportSelectorProps {
  selectedReport: ReportType;
  onSelectReport: (reportType: ReportType) => void;
}

const REPORT_ICONS: Record<ReportType, any> = {
  'daily-sales': FileText,
  'product-sales': Package,
  'category-sales': FolderTree,
  'customer-sales': Users,
  'profit-analysis': TrendingUp,
};

export function ReportSelector({ selectedReport, onSelectReport }: ReportSelectorProps) {
  const reportTypes: ReportType[] = [
    'daily-sales',
    'product-sales',
    'category-sales',
    'customer-sales',
    'profit-analysis',
  ];

  return (
    <div className="space-y-2">
      {reportTypes.map(reportType => {
        const config = REPORT_CONFIGS[reportType];
        const Icon = REPORT_ICONS[reportType];
        const isSelected = selectedReport === reportType;

        return (
          <Button
            key={reportType}
            variant={isSelected ? 'default' : 'outline'}
            className="w-full justify-start h-auto py-3 px-4"
            onClick={() => onSelectReport(reportType)}
          >
            <div className="flex items-start gap-3 text-left w-full">
              <Icon className="h-5 w-5 mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm">{config.title}</div>
                <div className="text-xs opacity-80 mt-0.5">{config.description}</div>
              </div>
            </div>
          </Button>
        );
      })}
    </div>
  );
}
