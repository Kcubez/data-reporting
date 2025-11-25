import type {
  DailySalesRow,
  ProductSalesRow,
  CategorySalesRow,
  CustomerSalesRow,
  ProfitAnalysisRow,
  ReportType,
  TransactionRow,
} from './report-types';
import { REPORT_CONFIGS } from './report-types';
import * as XLSX from 'xlsx';

export async function parseTransactionData(file: File): Promise<TransactionRow[]> {
  const extension = file.name.split('.').pop()?.toLowerCase();
  
  if (!extension || !['csv', 'xlsx', 'xls'].includes(extension)) {
    throw new Error('Only CSV and Excel files (.xlsx, .xls) are supported.');
  }

  let content: string;
  if (extension === 'csv') {
    content = await file.text();
  } else {
    content = await parseExcelFileToString(file);
  }

  return parseTransactionCSV(content);
}

function parseTransactionCSV(content: string): TransactionRow[] {
  const lines = splitLines(content);
  if (lines.length < 2) return [];

  const headers = normalizeHeaders(splitCSVLine(lines[0]));
  const rows: TransactionRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cells = splitCSVLine(lines[i]);
    if (cells.length === 0) continue;

    const row: TransactionRow = {
      date: getCell(cells, headers, ['date']),
      invoiceNo: getCell(cells, headers, ['invoiceno', 'invoice']),
      customerName: getCell(cells, headers, ['customername', 'customer']),
      phone: getCell(cells, headers, ['phone', 'mobile']),
      productName: getCell(cells, headers, ['productname', 'product']),
      category: getCell(cells, headers, ['category', 'categoryname']),
      quantity: parseNumber(getCell(cells, headers, ['quantity', 'qty'])),
      unitPrice: parseNumber(getCell(cells, headers, ['unitprice', 'price', 'sellingprice'])),
      totalPrice: parseNumber(getCell(cells, headers, ['totalprice'])), // Only accept exact 'Total Price' column
      costPrice: parseNumberOptional(getCell(cells, headers, ['costprice', 'cost'])),
      profit: parseNumberOptional(getCell(cells, headers, ['profit'])),
      profitMargin: parseNumberOptional(getCell(cells, headers, ['profitmargin', 'profitmarginpercent', 'margin'])),
      paymentMethod: getCell(cells, headers, ['paymentmethod', 'payment']) as any,
      status: getCell(cells, headers, ['status']) as any,
    };

    if (row.invoiceNo || row.productName) {
      rows.push(row);
    }
  }

  return rows;
}

export async function parseReportFile(file: File, reportType: ReportType): Promise<any[]> {
  const extension = file.name.split('.').pop()?.toLowerCase();

  if (!extension || !['csv', 'xlsx', 'xls'].includes(extension)) {
    throw new Error(
      'Only CSV and Excel files (.xlsx, .xls) are supported. Please export your data as CSV or Excel.'
    );
  }

  let content: string;

  if (extension === 'csv') {
    content = await file.text();
  } else {
    // Handle Excel files
    content = await parseExcelFileToString(file);
  }

  switch (reportType) {
    case 'daily-sales':
      return parseDailySalesCSV(content);
    case 'product-sales':
      return parseProductSalesCSV(content);
    case 'category-sales':
      return parseCategorySalesCSV(content);
    case 'customer-sales':
      return parseCustomerSalesCSV(content);
    case 'profit-analysis':
      return parseProfitAnalysisCSV(content);
    default:
      throw new Error(`Unknown report type: ${reportType}`);
  }
}

function parseDailySalesCSV(content: string): DailySalesRow[] {
  const lines = splitLines(content);
  if (lines.length < 2) return [];

  const headers = normalizeHeaders(splitCSVLine(lines[0]));

  const rows: DailySalesRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cells = splitCSVLine(lines[i]);
    if (cells.length === 0) continue;

    const row: DailySalesRow = {
      date: getCell(cells, headers, ['date']),
      invoiceNo: getCell(cells, headers, ['invoiceno', 'invoice']),
      customerName: getCell(cells, headers, ['customername', 'customer']),
      productName: getCell(cells, headers, ['productname', 'product']),
      quantity: parseNumber(getCell(cells, headers, ['quantity', 'qty'])),
      unitPrice: parseNumber(getCell(cells, headers, ['unitprice', 'price'])),
      totalPrice: parseNumber(getCell(cells, headers, ['totalprice', 'total', 'amount'])),
      paymentMethod: getCell(cells, headers, ['paymentmethod', 'payment']) as any,
      status: getCell(cells, headers, ['status']) as any,
    };

    if (row.invoiceNo && row.productName) {
      rows.push(row);
    }
  }

  return rows;
}

function parseProductSalesCSV(content: string): ProductSalesRow[] {
  const lines = splitLines(content);
  if (lines.length < 2) return [];

  const headers = normalizeHeaders(splitCSVLine(lines[0]));

  const rows: ProductSalesRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cells = splitCSVLine(lines[i]);
    if (cells.length === 0) continue;

    const row: ProductSalesRow = {
      productName: getCell(cells, headers, ['productname', 'product']),
      category: getCell(cells, headers, ['category']),
      totalQuantitySold: parseNumber(
        getCell(cells, headers, ['totalquantitysold', 'quantity', 'qty'])
      ),
      totalSalesAmount: parseNumber(
        getCell(cells, headers, ['totalsalesamount', 'totalsales', 'sales'])
      ),
      averageSellingPrice: parseNumber(
        getCell(cells, headers, ['averagesellingprice', 'avgprice', 'price'])
      ),
      costPrice: parseNumberOptional(getCell(cells, headers, ['costprice', 'cost'])),
      profit: parseNumberOptional(getCell(cells, headers, ['profit'])),
    };

    if (row.productName) {
      rows.push(row);
    }
  }

  return rows;
}

function parseCategorySalesCSV(content: string): CategorySalesRow[] {
  const lines = splitLines(content);
  if (lines.length < 2) return [];

  const headers = normalizeHeaders(splitCSVLine(lines[0]));

  const rows: CategorySalesRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cells = splitCSVLine(lines[i]);
    if (cells.length === 0) continue;

    const row: CategorySalesRow = {
      categoryName: getCell(cells, headers, ['categoryname', 'category']),
      totalQuantitySold: parseNumber(
        getCell(cells, headers, ['totalquantitysold', 'quantity', 'qty'])
      ),
      totalSales: parseNumber(getCell(cells, headers, ['totalsales', 'sales'])),
      contributionPercent: parseNumber(
        getCell(cells, headers, [
          'contributionpercent',
          'contribution',
          'percent',
          'contribute',
          'Contribution %',
        ])
      ),
    };

    if (row.categoryName) {
      rows.push(row);
    }
  }

  return rows;
}

function parseCustomerSalesCSV(content: string): CustomerSalesRow[] {
  const lines = splitLines(content);
  if (lines.length < 2) return [];

  const headers = normalizeHeaders(splitCSVLine(lines[0]));

  const rows: CustomerSalesRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cells = splitCSVLine(lines[i]);
    if (cells.length === 0) continue;

    const row: CustomerSalesRow = {
      customerName: getCell(cells, headers, ['customername', 'customer']),
      phone: getCell(cells, headers, ['phone', 'mobile', 'contact']),
      totalOrders: parseNumber(getCell(cells, headers, ['totalorders', 'orders'])),
      totalAmountPurchased: parseNumber(
        getCell(cells, headers, ['totalamountpurchased', 'totalamount', 'amount'])
      ),
      lastPurchaseDate: getCell(cells, headers, ['lastpurchasedate', 'lastpurchase', 'lastdate']),
      averageOrderValue: parseNumber(
        getCell(cells, headers, ['averageordervalue', 'aov', 'avgorder', 'averageorder'])
      ),
    };

    if (row.customerName) {
      rows.push(row);
    }
  }

  return rows;
}

function parseProfitAnalysisCSV(content: string): ProfitAnalysisRow[] {
  const lines = splitLines(content);
  if (lines.length < 2) return [];

  const headers = normalizeHeaders(splitCSVLine(lines[0]));

  const rows: ProfitAnalysisRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cells = splitCSVLine(lines[i]);
    if (cells.length === 0) continue;

    const row: ProfitAnalysisRow = {
      productName: getCell(cells, headers, ['productname', 'product']),
      costPrice: parseNumber(getCell(cells, headers, ['costprice', 'cost'])),
      sellingPrice: parseNumber(getCell(cells, headers, ['sellingprice', 'price', 'unitprice'])),
      quantitySold: parseNumber(getCell(cells, headers, ['quantitysold', 'quantity', 'qty'])),
      totalCost: parseNumber(getCell(cells, headers, ['totalcost'])),
      totalRevenue: parseNumber(getCell(cells, headers, ['totalrevenue', 'revenue', 'totalprice'])),
      profit: parseNumber(getCell(cells, headers, ['profit'])),
      profitMarginPercent: parseNumber(
        getCell(cells, headers, [
          'profitmarginpercent',
          'profitmargin',
          'margin',
          'profitmarginpercentage',
          'profit %',
        ])
      ),
    };

    if (row.productName) {
      rows.push(row);
    }
  }

  return rows;
}

// Helper functions
function splitLines(content: string): string[] {
  return content
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean);
}

function splitCSVLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
        continue;
      }
      inQuotes = !inQuotes;
      continue;
    }

    if (char === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  cells.push(current.trim());
  return cells;
}

function normalizeHeaders(headers: string[]): string[] {
  return headers.map(h => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
}

function validateHeaders(headers: string[], required: string[]): void {
  const missing = required.filter(req => !headers.includes(req));
  if (missing.length > 0) {
    throw new Error(
      `Missing required columns: ${missing.join(', ')}. Please check your CSV headers.`
    );
  }
}

function getCell(cells: string[], headers: string[], acceptable: string[]): string {
  const index = headers.findIndex(h => acceptable.includes(h));
  return index >= 0 ? cells[index] || '' : '';
}

function parseNumber(value: string): number {
  if (!value) return 0;
  const cleaned = value.replace(/[^0-9.-]/g, '');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

function parseNumberOptional(value: string): number | undefined {
  if (!value) return undefined;
  const num = parseNumber(value);
  return num === 0 ? undefined : num;
}

// Excel file parsing helper
async function parseExcelFileToString(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = e => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });

        // Get the first worksheet
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];

        // Convert worksheet to CSV format
        const csvContent = XLSX.utils.sheet_to_csv(worksheet);
        resolve(csvContent);
      } catch (error) {
        reject(new Error('Failed to parse Excel file. Please ensure it is a valid Excel file.'));
      }
    };

    reader.onerror = () => {
      reject(new Error('Failed to read Excel file.'));
    };

    reader.readAsArrayBuffer(file);
  });
}
