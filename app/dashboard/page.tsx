'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { Download, Calendar as CalendarIcon, Loader2 } from 'lucide-react';
import * as XLSX from 'xlsx';

import { Sidebar } from '@/components/dashboard/sidebar';
import { Header } from '@/components/dashboard/header';
import { KPICards, type KPICardData } from '@/components/dashboard/kpi-cards';
import { SalesChart } from '@/components/dashboard/sales-chart';
import { AISuggestions } from '@/components/dashboard/ai-suggestions';
import { DataTable, type Column } from '@/components/dashboard/data-table';
import type { ReportType, TransactionRow } from '@/lib/report-types';
import { REPORT_CONFIGS } from '@/lib/report-types';
import { ActionCard } from '@/components/dashboard/action-card';
import { GenerateReportCard } from '@/components/dashboard/generate-report-card';
import { parseTransactionData } from '@/lib/csv-parsers';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { generateAIInsights } from '@/app/actions/ai-insights';
import { saveReport, getReport } from '@/app/actions/reports';
import { uploadFileToStorage, saveSalesData, getSalesData } from '@/app/actions/sales';
import { clearAllUserData } from '@/app/actions/clear-data';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type ReportData = {
  kpi: KPICardData[];
  chart: { month: string; sales: number }[];
  suggestions: { title: string; content: string }[];
  tableData: any[];
  tableColumns: Column[];
};

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

const ALL_REPORT_TYPES: ReportType[] = [
  'daily-sales',
  'product-sales',
  'customer-sales',
  'profit-analysis'
];

// Overview is generated separately as it uses daily-sales data
const OVERVIEW_TYPE = 'daily-sales';

export default function DashboardPage() {
  const searchParams = useSearchParams();
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [reportType, setReportType] = useState<ReportType>('daily-sales');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  
  // Date Filter State
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  useEffect(() => {
    const type = (searchParams.get('report') as ReportType) || 'daily-sales';
    setReportType(type);
    
    const loadData = async () => {
      // First check if we have any sales data in database
      const salesData = await getSalesData(startDate, endDate);
      
      if (!salesData || salesData.length === 0) {
        // No data in database - clear everything
        setReportData(null);
        setUploadedFile(null);
        return;
      }

      // We have data - transform and generate report
      const transactions: TransactionRow[] = salesData.map(sale => ({
        date: sale.date.toISOString(),
        invoiceNo: sale.invoiceNo,
        customerName: sale.customerName,
        customerPhone: sale.customerPhone || undefined,
        productName: sale.productName,
        category: sale.category || undefined,
        quantity: sale.quantity,
        unitPrice: sale.unitPrice,
        totalPrice: sale.totalPrice,
        costPrice: sale.costPrice || undefined,
        paymentMethod: sale.paymentMethod as any,
        status: sale.status as any,
        profit: sale.totalPrice - (sale.costPrice || 0) * sale.quantity,
        profitMarginPercent: sale.costPrice ? ((sale.totalPrice - sale.costPrice * sale.quantity) / sale.totalPrice) * 100 : undefined
      }));
      
      const isOverview = !searchParams.get('report');
      const report = generateReport(transactions, type, isOverview, startDate, endDate);
      setReportData(report);
    };
    
    loadData();
  }, [searchParams, startDate, endDate]);


  const handleUpload = (file: File) => {
    setUploadedFile(file);
  };

  const handleRemoveFile = async () => {
    setUploadedFile(null);
    setReportData(null);
    
    // Clear all data from database
    await clearAllUserData();
  };

  const handleChartClick = (data: any) => {
    const item = data.payload || data;
    
    if (!item || !item.month) return;
    
    const date = new Date(item.month);
    if (!isNaN(date.getTime())) {
      const start = new Date(date.getFullYear(), date.getMonth(), 1);
      const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
      
      const formatDate = (d: Date) => {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      };
      
      setStartDate(formatDate(start));
      setEndDate(formatDate(end));
    }
  };

  const handleRefreshAI = async () => {
    if (!reportData) return;
    
    setIsGenerating(true); 
    try {
      const context = JSON.stringify({
        reportType,
        kpis: reportData.kpi,
        topChartItems: reportData.chart.slice(0, 5)
      });
      
      const insights = await generateAIInsights(context);
      setReportData(prev => prev ? { ...prev, suggestions: insights } : null);
    } catch (error) {
      console.error("Failed to refresh AI insights", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerate = async () => {
    if (!uploadedFile) return;

    setIsGenerating(true);
    try {
      // 1. Upload file to Supabase Storage
      const uploadResult = await uploadFileToStorage(uploadedFile);
      if (uploadResult.error) {
        throw new Error(uploadResult.error);
      }
      
      // 2. Parse CSV/Excel data
      const transactions = await parseTransactionData(uploadedFile);
      console.log(`📊 Parsed ${transactions.length} transactions from CSV`);
      console.log(`📊 Oct 2025 transactions:`, transactions.filter(t => t.date?.startsWith('2025-10')).length);
      console.log(`📊 Oct 2025 unique invoices:`, new Set(transactions.filter(t => t.date?.startsWith('2025-10')).map(t => t.invoiceNo)).size);
      
      // 3. Save individual sales records to database
      const saveResult = await saveSalesData(transactions);
      console.log(`💾 Saved ${saveResult.count} records to database`);
      if (saveResult.error) {
        throw new Error(saveResult.error);
      }
      
      // 4. Pre-calculate and cache ALL report types including overview
      // Generate overview first (with isOverview=true)
      const overviewReport = await generateReportWithAI(transactions, 'daily-sales', true);
      await saveReport('overview', overviewReport, uploadedFile.name);
      
      // Then generate all specific report types in parallel
      await Promise.all(ALL_REPORT_TYPES.map(async (type) => {
        const report = await generateReportWithAI(transactions, type, false);
        await saveReport(type, report, uploadedFile.name);
      }));

      // Display the overview report initially
      if (!searchParams.get('report')) {
        setReportData(overviewReport);
      }
      
      toast.success(`Successfully processed ${saveResult.count} records and generated all reports!`, {
        duration: 4000,
      });
    } catch (error) {
      console.error('Error generating report:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to generate report', {
        duration: 4000,
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExport = () => {
    if (!reportData?.tableData) return;

    const ws = XLSX.utils.json_to_sheet(reportData.tableData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Report Data");
    
    const dateStr = new Date().toISOString().split('T')[0];
    const fileName = `${reportType}_report_${dateStr}.xlsx`;
    
    XLSX.writeFile(wb, fileName);
  };

  return (
    <div className="flex h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Mobile Sidebar Overlay */}
      {isMobileSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}
      
      {/* Sidebar */}
      <div className={cn(
        "fixed lg:static inset-y-0 left-0 z-50 transform transition-transform duration-300 ease-in-out lg:transform-none",
        isMobileSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      )}>
        <Sidebar hasData={!!reportData} />
      </div>
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        
        {/* Mobile Menu Button */}
        <button
          onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
          className="lg:hidden fixed bottom-6 right-6 z-30 p-4 rounded-full bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-lg hover:shadow-xl transition-all"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6">
            
            {reportData && (
              <>
                {/* Controls Section: Date Filter & Export */}
                <div className="flex flex-col md:flex-row gap-4">
                  {/* Date Filter Card */}
                  <div className="bg-white/60 backdrop-blur-sm p-5 rounded-xl border-0 shadow-md">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                      <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-lg border border-blue-100 shadow-sm">
                        <CalendarIcon className="h-4 w-4 text-blue-600" />
                        <span className="text-sm font-medium text-gray-700">From:</span>
                        <Input 
                          type="date" 
                          value={startDate} 
                          onChange={(e) => setStartDate(e.target.value)}
                          className="w-auto border-0 focus-visible:ring-0 p-0 h-auto"
                        />
                      </div>
                      <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-lg border border-blue-100 shadow-sm">
                        <CalendarIcon className="h-4 w-4 text-blue-600" />
                        <span className="text-sm font-medium text-gray-700">To:</span>
                        <Input 
                          type="date" 
                          value={endDate} 
                          onChange={(e) => setEndDate(e.target.value)}
                          className="w-auto border-0 focus-visible:ring-0 p-0 h-auto"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Spacer */}
                  <div className="flex-1 hidden md:block"></div>

                  {/* Export Button Card */}
                  <div className="bg-white/60 backdrop-blur-sm p-5 rounded-xl border-0 shadow-md flex items-center">
                    <Button 
                      onClick={handleExport} 
                      className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 shadow-lg shadow-blue-500/30 text-white w-full md:w-auto" 
                      disabled={!reportData?.tableData}
                    >
                      <Download className="h-4 w-4" />
                      Export to Excel
                    </Button>
                  </div>
                </div>

                <div className="mb-6">
                  <h2 className="text-xl font-bold mb-4 bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent">
                    {!searchParams.get('report') ? 'Overview KPIs' : REPORT_CONFIGS[reportType].title}
                  </h2>
                  <KPICards cards={reportData?.kpi} />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2">
                    <SalesChart 
                      data={reportData?.chart} 
                      reportType={!searchParams.get('report') ? 'overview' : reportType}
                      chartType={
                        !searchParams.get('report') ? 'area' :
                        reportType === 'daily-sales' ? 'area' :
                        reportType === 'category-sales' ? 'pie' : 'bar'
                      }
                      onBarClick={handleChartClick}
                    />
                  </div>
                  <div>
                    <AISuggestions 
                      suggestions={reportData?.suggestions} 
                      onRefresh={handleRefreshAI}
                      isLoading={isGenerating}
                    />
                  </div>
                </div>

                {/* Detailed Data Table */}
                {reportData?.tableData && (
                  <div className="mt-6">
                    <DataTable 
                      title="Detailed Report Data" 
                      columns={reportData.tableColumns} 
                      data={reportData.tableData} 
                    />
                  </div>
                )}
                
                {/* Upload Card - Only show on dashboard/overview page */}
                {!searchParams.get('report') && (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 -mt-24">
                    <div className="lg:col-span-2">
                      <ActionCard 
                        onUpload={handleUpload}
                        onRemoveFile={handleRemoveFile}
                        onGenerate={handleGenerate}
                        uploadedFile={uploadedFile}
                        isGenerating={isGenerating}
                        canGenerateReport={!!uploadedFile}
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Upload Card - Show when no data exists */}
            {!reportData && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                  <ActionCard 
                    onUpload={handleUpload}
                    onRemoveFile={handleRemoveFile}
                    onGenerate={handleGenerate}
                    uploadedFile={uploadedFile}
                    isGenerating={isGenerating}
                    canGenerateReport={!!uploadedFile}
                  />
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

async function generateReportWithAI(transactions: TransactionRow[], reportType: ReportType, isOverview: boolean = false, startDate?: string, endDate?: string): Promise<ReportData> {
  // Generate base report
  const report = generateReport(transactions, reportType, isOverview, startDate, endDate);
  
  // Auto-generate AI suggestions
  try {
    const context = JSON.stringify({
      reportType,
      kpis: report.kpi,
      topChartItems: report.chart.slice(0, 5)
    });
    
    const aiSuggestions = await generateAIInsights(context);
    return { ...report, suggestions: aiSuggestions };
  } catch (error) {
    console.error('Failed to generate AI insights:', error);
    // Return report with default suggestions if AI fails
    return report;
  }
}

function filterRowsByDate(rows: TransactionRow[], startDate?: string, endDate?: string): TransactionRow[] {
  if (!startDate && !endDate) return rows;

  const start = startDate ? new Date(startDate).getTime() : -Infinity;
  const end = endDate ? new Date(endDate).getTime() : Infinity;

  return rows.filter(row => {
    if (!row.date) return false;
    const rowDate = new Date(row.date).getTime();
    // Adjust end date to include the entire day
    const adjustedEnd = endDate ? new Date(new Date(endDate).setHours(23, 59, 59, 999)).getTime() : Infinity;
    return rowDate >= start && rowDate <= adjustedEnd;
  });
}

function generateReport(transactions: TransactionRow[], reportType: ReportType, isOverview: boolean = false, startDate?: string, endDate?: string): ReportData {
  const filteredTransactions = filterRowsByDate(transactions, startDate, endDate);

  if (isOverview) {
    return generateOverviewReport(filteredTransactions);
  }

  switch (reportType) {
    case 'daily-sales':
      return generateDailySalesReport(filteredTransactions);
    case 'product-sales':
      return generateProductSalesReport(filteredTransactions);
    case 'category-sales':
      return generateCategorySalesReport(filteredTransactions);
    case 'customer-sales':
      return generateCustomerSalesReport(filteredTransactions);
    case 'profit-analysis':
      return generateProfitAnalysisReport(filteredTransactions);
    default:
      return generateDailySalesReport(filteredTransactions);
  }
}

function generateOverviewReport(rows: TransactionRow[]): ReportData {
  console.log('📊 Total rows in generateOverviewReport:', rows.length);
  const oct2025Rows = rows.filter(r => r.date?.startsWith('2025-10'));
  console.log('📊 Oct 2025 rows:', oct2025Rows.length);
  console.log('📊 Oct 2025 total sales:', oct2025Rows.reduce((sum, r) => sum + (r.totalPrice || 0), 0));
  
  const totalSales = rows.reduce((sum, row) => sum + (row.totalPrice || 0), 0);
  const totalProfit = rows.reduce((sum, row) => sum + (row.profit || 0), 0);
  const uniqueCustomers = new Set(rows.map(r => r.customerName)).size;
  
  // Aggregate by Month for sales (same logic as Daily Sales but for revenue)
  const salesByMonth: Record<string, { total: number, year: number, month: number }> = {};
  rows.forEach(row => {
    if (!row.date || row.totalPrice === undefined) return;
    const date = new Date(row.date);
    if (isNaN(date.getTime())) return;
    
    // Use YYYY-MM format as key to separate years properly
    const year = date.getFullYear();
    const month = date.getMonth();
    const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`;
    
    if (!salesByMonth[monthKey]) {
      salesByMonth[monthKey] = {
        total: 0,
        year,
        month
      };
    }
    salesByMonth[monthKey].total += (row.totalPrice || 0);
  });

  const chart = Object.entries(salesByMonth)
    .map(([key, data]) => {
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const displayMonth = `${monthNames[data.month]} ${data.year}`;
      return {
        month: displayMonth,
        sales: Number(data.total.toFixed(2)),
        sortKey: key
      };
    })
    .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
    .map(({ month, sales }) => ({ month, sales }))
    .slice(-6); // Last 6 months

  console.log('📊 Dashboard Sales Trend (last 6 months):', chart);

  const growth = chart.length >= 2
      ? ((chart[chart.length - 1].sales - chart[0].sales) / chart[0].sales) * 100
      : 0;

  return {
    kpi: [
      { title: 'Total Sales', value: formatCurrency(totalSales), change: `${growth.toFixed(1)}%`, trend: growth >= 0 ? 'up' : 'down' },
      { title: 'Total Profit', value: formatCurrency(totalProfit), change: 'Estimated', trend: 'neutral' },
      { title: 'New Customers', value: uniqueCustomers, change: 'Active', trend: 'up' },
      { title: 'Sales Growth', value: `${growth.toFixed(1)}%`, change: 'vs last period', trend: growth >= 0 ? 'up' : 'down' },
    ],
    chart,
    suggestions: [
      { title: 'Overview', content: 'This is a general overview of your business performance.' },
      { title: 'Action', content: 'Select a specific report from the sidebar for more details.' },
      { title: 'Trend', content: `Sales have changed by ${growth.toFixed(1)}% over the last period.` }
    ],
    tableData: [], // Overview doesn't need a specific table, or we could show recent transactions
    tableColumns: []
  };
}

function generateDailySalesReport(rows: TransactionRow[]): ReportData {
  const totalSales = rows.reduce((sum, row) => sum + (row.totalPrice || 0), 0);
  const totalQuantity = rows.reduce((sum, row) => sum + (row.quantity || 0), 0);
  const uniqueInvoices = new Set(rows.map(r => r.invoiceNo)).size;
  
  // Count unique credit invoices, not total credit rows
  const creditInvoices = new Set(
    rows.filter(r => r.status === 'Credit').map(r => r.invoiceNo)
  ).size;

  // Aggregate by Month for order count (number of unique invoices per month)
  const ordersByMonth: Record<string, { invoices: Set<string>, year: number, month: number }> = {};
  rows.forEach(row => {
    if (!row.date) return;
    const date = new Date(row.date);
    if (isNaN(date.getTime())) return;
    
    // Use YYYY-MM format as key to separate years properly
    const year = date.getFullYear();
    const month = date.getMonth();
    const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`;
    
    if (!ordersByMonth[monthKey]) {
      ordersByMonth[monthKey] = {
        invoices: new Set(),
        year,
        month
      };
    }
    ordersByMonth[monthKey].invoices.add(row.invoiceNo);
  });

  const chart = Object.entries(ordersByMonth)
    .map(([key, data]) => {
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const displayMonth = `${monthNames[data.month]} ${data.year}`;
      return {
        month: displayMonth,
        sales: data.invoices.size,
        sortKey: key
      };
    })
    .sort((a, b) => a.sortKey.localeCompare(b.sortKey));
  
  const chartData = chart.map(({ month, sales }) => ({ month, sales })).slice(-6);

  // Table Data: Daily Breakdown
  const tableData = rows.map(row => ({
    date: row.date ? new Date(row.date).toLocaleDateString() : '-',
    invoiceNo: row.invoiceNo,
    customerName: row.customerName,
    productName: row.productName,
    quantity: row.quantity,
    totalPrice: row.totalPrice,
    status: row.status
  })).slice(0, 100); // Limit to 100 for performance if needed, or implement pagination later

  const tableColumns: Column[] = [
    { key: 'date', label: 'Date' },
    { key: 'invoiceNo', label: 'Invoice No' },
    { key: 'customerName', label: 'Customer' },
    { key: 'productName', label: 'Product' },
    { key: 'quantity', label: 'Qty' },
    { key: 'totalPrice', label: 'Total', format: (val) => formatCurrency(val) },
    { key: 'status', label: 'Status' },
  ];

  return {
    kpi: [
      { title: 'Total Revenue', value: formatCurrency(totalSales), trend: 'up' },
      { title: 'Total Orders', value: uniqueInvoices, change: 'Invoices', trend: 'neutral' },
      { title: 'Total Items Sold', value: totalQuantity, change: 'Units', trend: 'neutral' },
      { title: 'Credit Orders', value: creditInvoices, change: 'Pending Payment', trend: creditInvoices > 0 ? 'down' : 'neutral' },
    ],
    chart: chartData,
    suggestions: [
      { title: 'Order Volume', content: `${uniqueInvoices} orders processed with consistent monthly trends.` },
      { title: 'Credit Risk', content: `${creditInvoices} orders are on credit and require follow-up.` },
      { title: 'Order Trend', content: `Order count is tracking for the last 6 months to identify patterns.` },
    ],
    tableData,
    tableColumns
  };
}

function generateProductSalesReport(rows: TransactionRow[]): ReportData {
  const productMap = new Map<string, { name: string; sales: number; profit: number; quantity: number; category: string }>();
  rows.forEach(row => {
    const current = productMap.get(row.productName) || { name: row.productName, sales: 0, profit: 0, quantity: 0, category: row.category || '-' };
    current.sales += row.totalPrice || 0;
    current.profit += row.profit || 0;
    current.quantity += row.quantity || 0;
    productMap.set(row.productName, current);
  });

  const products = Array.from(productMap.values());
  const totalRevenue = products.reduce((sum, p) => sum + p.sales, 0);
  const totalProfit = products.reduce((sum, p) => sum + p.profit, 0);
  const topProduct = products.reduce((best, p) => (p.sales > (best?.sales || 0) ? p : best), products[0]);
  
  const chart = products
    .sort((a, b) => b.sales - a.sales)
    .slice(0, 10)
    .map(p => ({ month: p.name.substring(0, 15), sales: p.sales }));

  const tableData = products.sort((a, b) => b.sales - a.sales);
  const tableColumns: Column[] = [
    { key: 'name', label: 'Product Name' },
    { key: 'category', label: 'Category' },
    { key: 'quantity', label: 'Qty Sold' },
    { key: 'sales', label: 'Total Sales', format: (val) => formatCurrency(val) },
    { key: 'profit', label: 'Profit', format: (val) => formatCurrency(val) },
  ];

  return {
    kpi: [
      { title: 'Total Revenue', value: formatCurrency(totalRevenue), trend: 'up' },
      { title: 'Total Profit', value: formatCurrency(totalProfit), trend: 'up' },
      { title: 'Top Product', value: topProduct?.name || '-', change: formatCurrency(topProduct?.sales || 0), trend: 'up' },
      { title: 'Total Products', value: products.length, change: 'Active Items', trend: 'neutral' },
    ],
    chart,
    suggestions: [
      { title: 'Top Performer', content: `${topProduct?.name} is the best selling product.` },
      { title: 'Profitability', content: `Total profit generated: ${formatCurrency(totalProfit)}` },
      { title: 'Inventory', content: `${products.length} unique products sold.` },
    ],
    tableData,
    tableColumns
  };
}

function generateCategorySalesReport(rows: TransactionRow[]): ReportData {
  const categoryMap = new Map<string, { name: string; sales: number; quantity: number }>();
  rows.forEach(row => {
    const cat = row.category || 'Uncategorized';
    const current = categoryMap.get(cat) || { name: cat, sales: 0, quantity: 0 };
    current.sales += row.totalPrice || 0;
    current.quantity += row.quantity || 0;
    categoryMap.set(cat, current);
  });
  
  const categories = Array.from(categoryMap.values());
  const totalSales = categories.reduce((sum, c) => sum + c.sales, 0);
  const topCategory = categories.reduce((best, c) => (c.sales > (best?.sales || 0) ? c : best), categories[0]);

  const chart = categories.map(c => ({ month: c.name, sales: c.sales }));

  const tableData = categories.sort((a, b) => b.sales - a.sales);
  const tableColumns: Column[] = [
    { key: 'name', label: 'Category' },
    { key: 'quantity', label: 'Qty Sold' },
    { key: 'sales', label: 'Total Sales', format: (val) => formatCurrency(val) },
  ];

  return {
    kpi: [
      { title: 'Total Sales', value: formatCurrency(totalSales), trend: 'up' },
      { title: 'Top Category', value: topCategory?.name || '-', change: formatCurrency(topCategory?.sales || 0), trend: 'up' },
      { title: 'Active Categories', value: categories.length, trend: 'neutral' },
      { title: 'Avg Sales/Category', value: formatCurrency(totalSales / (categories.length || 1)), trend: 'neutral' },
    ],
    chart,
    suggestions: [
      { title: 'Category Leader', content: `${topCategory?.name} is the top category.` },
      { title: 'Diversity', content: `${categories.length} categories active.` },
      { title: 'Strategy', content: 'Focus on expanding top performing categories.' },
    ],
    tableData,
    tableColumns
  };
}

function generateCustomerSalesReport(rows: TransactionRow[]): ReportData {
  const customerMap = new Map<string, { name: string; sales: number; orders: number; lastPurchase: Date }>();
  const uniqueInvoices = new Set<string>();
  
  rows.forEach(row => {
    const current = customerMap.get(row.customerName) || { name: row.customerName, sales: 0, orders: 0, lastPurchase: new Date(0) };
    current.sales += row.totalPrice || 0;
    
    // Track unique orders per customer if possible, or just count rows
    // Here we just count rows as items, but let's try to be smarter if we can.
    // We can't easily track unique invoices inside this map without a Set inside the value.
    // Simplified:
    
    if (row.date) {
        const d = new Date(row.date);
        if (d > current.lastPurchase) current.lastPurchase = d;
    }
    
    customerMap.set(row.customerName, current);
    uniqueInvoices.add(row.invoiceNo);
  });

  // Re-iterate to count orders properly
  const customerInvoices = new Map<string, Set<string>>();
  rows.forEach(row => {
      if (!customerInvoices.has(row.customerName)) customerInvoices.set(row.customerName, new Set());
      customerInvoices.get(row.customerName)?.add(row.invoiceNo);
  });

  const customers = Array.from(customerMap.values()).map(c => ({
      ...c,
      orders: customerInvoices.get(c.name)?.size || 0,
      lastPurchaseDate: c.lastPurchase.getTime() > 0 ? c.lastPurchase.toLocaleDateString() : '-'
  }));

  const totalRevenue = customers.reduce((sum, c) => sum + c.sales, 0);
  const totalOrders = uniqueInvoices.size;
  const avgAOV = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  const chart = customers
    .sort((a, b) => b.sales - a.sales)
    .slice(0, 10)
    .map(c => ({ month: c.name.substring(0, 15), sales: c.sales }));

  const tableData = customers.sort((a, b) => b.sales - a.sales);
  const tableColumns: Column[] = [
    { key: 'name', label: 'Customer Name' },
    { key: 'orders', label: 'Total Orders' },
    { key: 'sales', label: 'Total Spent', format: (val) => formatCurrency(val) },
    { key: 'lastPurchaseDate', label: 'Last Purchase' },
  ];

  return {
    kpi: [
      { title: 'Total Revenue', value: formatCurrency(totalRevenue), trend: 'up' },
      { title: 'Total Customers', value: customers.length, change: 'Unique', trend: 'up' },
      { title: 'Total Orders', value: totalOrders, change: 'Invoices', trend: 'neutral' },
      { title: 'Avg Order Value', value: formatCurrency(avgAOV), trend: 'neutral' },
    ],
    chart,
    suggestions: [
      { title: 'Customer Base', content: `${customers.length} unique customers served.` },
      { title: 'Order Value', content: `Average transaction value is ${formatCurrency(avgAOV)}.` },
      { title: 'Retention', content: 'Consider loyalty programs for top customers.' },
    ],
    tableData,
    tableColumns
  };
}

function generateProfitAnalysisReport(rows: TransactionRow[]): ReportData {
  const totalRevenue = rows.reduce((sum, row) => sum + (row.totalPrice || 0), 0);
  const totalProfit = rows.reduce((sum, row) => sum + (row.profit || 0), 0);
  const totalCost = rows.reduce((sum, row) => {
    if (row.costPrice !== undefined && row.quantity) {
      return sum + (row.costPrice * row.quantity);
    } else if (row.totalPrice !== undefined && row.profit !== undefined) {
      return sum + (row.totalPrice - row.profit);
    }
    return sum;
  }, 0);

  const profitMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;

  const productProfitMap = new Map<string, { name: string; revenue: number; cost: number; profit: number; margin: number }>();
  rows.forEach(row => {
    const current = productProfitMap.get(row.productName) || { name: row.productName, revenue: 0, cost: 0, profit: 0, margin: 0 };
    const revenue = row.totalPrice || 0;
    const profit = row.profit || 0;
    const cost = (row.totalPrice !== undefined && row.profit !== undefined) ? (row.totalPrice - row.profit) : ((row.costPrice || 0) * (row.quantity || 0)); 
    
    current.revenue += revenue;
    current.profit += profit;
    current.cost += cost;
    
    productProfitMap.set(row.productName, current);
  });

  const products = Array.from(productProfitMap.values()).map(p => ({
      ...p,
      margin: p.revenue > 0 ? (p.profit / p.revenue) * 100 : 0
  }));
  
  const chart = products
    .sort((a, b) => b.profit - a.profit)
    .slice(0, 10)
    .map(p => ({ month: p.name.substring(0, 15), sales: p.profit }));

  const tableData = products.sort((a, b) => b.profit - a.profit);
  const tableColumns: Column[] = [
    { key: 'name', label: 'Product Name' },
    { key: 'cost', label: 'Total Cost', format: (val) => formatCurrency(val) },
    { key: 'revenue', label: 'Total Revenue', format: (val) => formatCurrency(val) },
    { key: 'profit', label: 'Total Profit', format: (val) => formatCurrency(val) },
    { key: 'margin', label: 'Margin %', format: (val) => `${val.toFixed(1)}%` },
  ];

  return {
    kpi: [
      { title: 'Total Revenue', value: formatCurrency(totalRevenue), trend: 'up' },
      { title: 'Total Cost', value: formatCurrency(totalCost), trend: 'neutral' },
      { title: 'Total Profit', value: formatCurrency(totalProfit), trend: 'up' },
      { title: 'Profit Margin', value: `${profitMargin.toFixed(1)}%`, trend: profitMargin > 20 ? 'up' : 'neutral' },
    ],
    chart,
    suggestions: [
      { title: 'Margin Analysis', content: `Overall profit margin is ${profitMargin.toFixed(1)}%.` },
      { title: 'Cost Efficiency', content: `Costs represent ${((totalCost/totalRevenue)*100).toFixed(1)}% of revenue.` },
      { title: 'Strategy', content: 'Focus on high-margin products to boost profitability.' },
    ],
    tableData,
    tableColumns
  };
}

function formatCurrency(value: number) {
  return currencyFormatter.format(Math.round(value));
}
