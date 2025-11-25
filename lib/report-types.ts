export type ReportType =
  | 'daily-sales'
  | 'product-sales'
  | 'category-sales'
  | 'customer-sales'
  | 'profit-analysis';

export type PaymentMethod = 'Cash' | 'KBZ' | 'Wave' | 'Bank';
export type SaleStatus = 'Paid' | 'Credit';

export interface DailySalesRow {
  date: string;
  invoiceNo: string;
  customerName: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  paymentMethod: PaymentMethod;
  status: SaleStatus;
}

export interface ProductSalesRow {
  productName: string;
  category: string;
  totalQuantitySold: number;
  totalSalesAmount: number;
  averageSellingPrice: number;
  costPrice?: number;
  profit?: number;
}

export interface CategorySalesRow {
  categoryName: string;
  totalQuantitySold: number;
  totalSales: number;
  contributionPercent: number;
}

export interface CustomerSalesRow {
  customerName: string;
  phone: string;
  totalOrders: number;
  totalAmountPurchased: number;
  lastPurchaseDate: string;
  averageOrderValue: number;
}

export interface ProfitAnalysisRow {
  productName: string;
  costPrice: number;
  sellingPrice: number;
  quantitySold: number;
  totalCost: number;
  totalRevenue: number;
  profit: number;
  profitMarginPercent: number;
}

export interface TransactionRow {
  date: string;
  invoiceNo: string;
  customerName: string;
  phone?: string;
  productName: string;
  category?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  costPrice?: number;
  profit?: number;
  profitMargin?: number;
  paymentMethod: PaymentMethod;
  status: SaleStatus;
}

export const REPORT_CONFIGS = {
  'daily-sales': {
    title: 'Daily/Weekly/Monthly Sales Report',
    description: 'Detailed transaction-level sales data',
    requiredColumns: [
      'date',
      'invoiceno',
      'customername',
      'productname',
      'quantity',
      'unitprice',
      'totalprice',
      'paymentmethod',
      'status',
    ],
    displayColumns: [
      'Date',
      'Invoice No.',
      'Customer Name',
      'Product Name',
      'Quantity',
      'Unit Price',
      'Total Price',
      'Payment Method (Cash / KBZ / Wave / Bank)',
      'Status (Paid / Credit)',
    ],
  },
  'product-sales': {
    title: 'Product-wise Sales Report',
    description: 'Sales performance by product',
    requiredColumns: [
      'productname',
      'category',
      'totalquantitysold',
      'totalsalesamount',
      'averagesellingprice',
    ],
    displayColumns: [
      'Product Name',
      'Category',
      'Total Quantity Sold',
      'Total Sales Amount',
      'Average Selling Price',
      'Cost Price (optional)',
      'Profit',
    ],
  },
  'category-sales': {
    title: 'Category-wise Sales Report',
    description: 'Sales performance by category',
    requiredColumns: ['categoryname', 'totalquantitysold', 'totalsales', 'contributionpercent'],
    displayColumns: ['Category Name', 'Total Quantity Sold', 'Total Sales', 'Contribution %'],
  },
  'customer-sales': {
    title: 'Customer-wise Sales Report',
    description: 'Customer purchase behavior analysis',
    requiredColumns: [
      'customername',
      'phone',
      'totalorders',
      'totalamountpurchased',
      'lastpurchasedate',
      'averageordervalue',
    ],
    displayColumns: [
      'Customer Name',
      'Phone',
      'Total Orders',
      'Total Amount Purchased',
      'Last Purchase Date',
      'Average Order Value (AOV)',
    ],
  },
  'profit-analysis': {
    title: 'Sales vs Cost (Profit Report)',
    description: 'Profitability analysis by product',
    requiredColumns: [
      'productname',
      'costprice',
      'sellingprice',
      'quantitysold',
      'totalcost',
      'totalrevenue',
      'profit',
      'profitmarginpercent',
    ],
    displayColumns: [
      'Product Name',
      'Cost Price',
      'Selling Price',
      'Quantity Sold',
      'Total Cost',
      'Total Revenue',
      'Profit',
      'Profit Margin %',
    ],
  },
} as const;
