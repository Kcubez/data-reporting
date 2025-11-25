import { FileText } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export function GenerateReportCard() {
  return (
    <Card className="flex items-center p-4">
      <div className="h-12 w-12 bg-gray-100 rounded-lg flex items-center justify-center mr-4">
        <FileText className="h-6 w-6 text-gray-600" />
      </div>
      <div>
        <h3 className="font-semibold">Generate Business Report</h3>
        <p className="text-sm text-gray-500">Visualize My Data</p>
      </div>
    </Card>
  );
}
