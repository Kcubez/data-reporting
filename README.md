# Data Reporting App

A comprehensive business intelligence dashboard for analyzing sales data with AI-powered insights.

## Features

### 5 Report Types Supported

1. **Daily/Weekly/Monthly Sales Report**
   - Transaction-level sales data
   - Payment method breakdown (Cash, KBZ, Wave, Bank)
   - Order status tracking (Paid/Credit)

2. **Product-wise Sales Report**
   - Sales performance by product
   - Profitability analysis
   - Top-selling products

3. **Category-wise Sales Report**
   - Category performance metrics
   - Contribution percentage analysis
   - Category diversification insights

4. **Customer-wise Sales Report**
   - Customer purchase behavior
   - Average Order Value (AOV)
   - Customer lifetime value

5. **Sales vs Cost (Profit Report)**
   - Detailed profitability analysis
   - Profit margin calculations
   - Cost optimization insights

## Tech Stack

- **Frontend**: Next.js 16, React 19, Tailwind CSS v4
- **UI Components**: shadcn/ui
- **Database**: PostgreSQL (Supabase)
- **ORM**: Prisma 6
- **AI**: Google Gemini API
- **Charts**: Recharts

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL database (Supabase recommended)
- Gemini API key

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables in `.env.local`:
   ```env
   DATABASE_URL="your_supabase_connection_string"
   DIRECT_URL="your_supabase_direct_connection_string"
   GEMINI_API_KEY="your_gemini_api_key"
   ```

4. Run database migrations:
   ```bash
   npx prisma migrate dev
   ```

5. Generate Prisma client:
   ```bash
   npx prisma generate
   ```

6. Start the development server:
   ```bash
   npm run dev
   ```

7. Open [http://localhost:3000](http://localhost:3000)

## Usage

### Uploading Data

1. **Select Report Type**: Choose from the 5 available report types in the sidebar
2. **Download Template**: Click "Download CSV template" to get the correct format
3. **Upload CSV**: Click "Upload Excel / CSV" and select your data file
4. **Generate Report**: Click "Generate Business Report" to analyze the data

### CSV Format Requirements

Each report type has specific column requirements. Download the templates from:
- `/templates/daily-sales-template.csv`
- `/templates/product-sales-template.csv`
- `/templates/category-sales-template.csv`
- `/templates/customer-sales-template.csv`
- `/templates/profit-analysis-template.csv`

### Example: Daily Sales Report

```csv
Date,Invoice No.,Customer Name,Product Name,Quantity,Unit Price,Total Price,Payment Method,Status
2024-01-15,INV-001,John Doe,Laptop,1,1200,1200,Cash,Paid
2024-01-16,INV-002,Jane Smith,Mouse,2,25,50,KBZ,Paid
```

## Database Schema

### Core Models

- **User**: User management
- **Sale**: Transaction records
- **DailySalesReport**: Aggregated daily metrics
- **ProductSalesReport**: Product performance
- **CategorySalesReport**: Category analytics
- **CustomerSalesReport**: Customer behavior
- **Insight**: AI-generated insights

## AI Insights

The system automatically generates contextual insights based on your data:

- **Sales Trends**: Growth patterns and momentum analysis
- **Cost Efficiency**: Expense ratio and margin optimization
- **Customer Behavior**: Purchase patterns and retention metrics
- **Product Performance**: Top performers and profitability
- **Risk Alerts**: Inventory warnings and credit management

## API Routes (Coming Soon)

- `POST /api/reports/upload` - Upload and parse CSV files
- `POST /api/reports/generate` - Generate AI insights
- `GET /api/reports/:type` - Fetch report data
- `GET /api/insights` - Get AI-generated insights

## Development

### Project Structure

```
├── app/                    # Next.js app router
│   └── page.tsx           # Main dashboard
├── components/
│   └── dashboard/         # Dashboard components
├── lib/
│   ├── csv-parsers.ts    # CSV parsing logic
│   └── report-types.ts   # Type definitions
├── prisma/
│   └── schema.prisma     # Database schema
└── public/
    └── templates/        # CSV templates
```

### Adding New Report Types

1. Add type definition in `lib/report-types.ts`
2. Create parser in `lib/csv-parsers.ts`
3. Add report builder in `app/page.tsx`
4. Create CSV template in `public/templates/`
5. Update database schema if needed

## License

MIT

## Support

For issues and questions, please open an issue on GitHub.
