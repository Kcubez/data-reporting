import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table } from 'lucide-react';

export interface Column {
  key: string;
  label: string;
  format?: (value: any) => string;
}

interface DataTableProps {
  title: string;
  columns: Column[];
  data: any[];
}

export function DataTable({ title, columns, data }: DataTableProps) {
  if (!data || data.length === 0) {
    return null;
  }

  return (
    <Card className="w-full border-0 shadow-lg bg-gradient-to-br from-green-50 to-emerald-50 backdrop-blur-sm overflow-hidden">
      <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-green-400 to-emerald-400 opacity-10 rounded-full -mr-20 -mt-20" />
      <CardHeader className="relative">
        <CardTitle className="text-lg font-medium flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-gradient-to-br from-green-500 to-emerald-500">
            <Table className="h-4 w-4 text-white" />
          </div>
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="relative">
        <div className="overflow-x-auto rounded-lg border border-green-100">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-700 uppercase bg-white/60 backdrop-blur-sm border-b border-green-200">
              <tr>
                {columns.map((col) => (
                  <th key={col.key} className="px-6 py-3 font-semibold">
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row, rowIndex) => (
                <tr key={rowIndex} className="bg-white/40 backdrop-blur-sm border-b border-green-100 hover:bg-white/60 transition-colors">
                  {columns.map((col) => (
                    <td key={col.key} className="px-6 py-4 text-gray-700">
                      {col.format ? col.format(row[col.key]) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
