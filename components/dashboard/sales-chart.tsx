'use client';

import { TrendingUp } from 'lucide-react';
import { CartesianGrid, Line, LineChart, XAxis, Bar, BarChart, Pie, PieChart, Cell, Area, AreaChart } from 'recharts';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';


const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

interface SalesChartProps {
  data?: { month: string; sales: number }[] | null;
  reportType?: string;
  chartType?: 'line' | 'bar' | 'pie' | 'area';
  onBarClick?: (data: any) => void;
}

const CHART_TITLES = {
  'overview': 'Sales Trend (Last 6 months)',
  'daily-sales': 'Order Trend (Last 6 months)',
  'product-sales': 'Product Performance',
  'category-sales': 'Category Analysis',
  'customer-sales': 'Customer Overview',
  'profit-analysis': 'Profit Analysis',
} as const;

const VALUE_LABELS = {
  'overview': 'Sales',
  'daily-sales': 'Orders',
  'product-sales': 'Sales',
  'category-sales': 'Sales',
  'customer-sales': 'Sales',
  'profit-analysis': 'Profit',
} as const;

export function SalesChart({ data, reportType, chartType = 'line', onBarClick }: SalesChartProps) {
  const title =
    reportType && CHART_TITLES[reportType as keyof typeof CHART_TITLES]
      ? CHART_TITLES[reportType as keyof typeof CHART_TITLES]
      : 'Data Overview';
  
  const valueLabel =
    reportType && VALUE_LABELS[reportType as keyof typeof VALUE_LABELS]
      ? VALUE_LABELS[reportType as keyof typeof VALUE_LABELS]
      : 'Sales';

  const chartConfig = {
    sales: {
      label: valueLabel,
      color: 'hsl(var(--chart-1))',
    },
  } satisfies ChartConfig;

  if (!data || data.length === 0) {
    return (
      <Card className="h-full flex items-center justify-center min-h-[300px]">
        <div className="text-gray-400 text-sm">No chart data available</div>
      </Card>
    );
  }

  const renderChart = () => {
    switch (chartType) {
      case 'pie':
        return (
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ month, sales }) => `${month}: ${sales}`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="sales"
              onClick={(data) => onBarClick?.(data)}
              className="cursor-pointer"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
          </PieChart>
        );
      case 'bar':
        return (
          <BarChart data={data} margin={{ left: 12, right: 12, bottom: 20 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="month"
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              tickFormatter={value => value.slice(0, 20)}
              angle={-45}
              textAnchor="end"
              height={70}
              interval={0}
            />
            <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
            <Bar 
              dataKey="sales" 
              fill="#2563eb" 
              radius={[4, 4, 0, 0]} 
              onClick={(data) => onBarClick?.(data)}
              className="cursor-pointer"
            />
          </BarChart>
        );
      case 'area':
        return (
          <AreaChart
            accessibilityLayer
            data={data}
            margin={{
              left: 12,
              right: 12,
            }}
          >
            <defs>
              <linearGradient id="fillSales" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.1}/>
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="month"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={value => value.slice(0, 3)}
              interval={0}
            />
            <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
            <Area
              dataKey="sales"
              type="monotone"
              fill="url(#fillSales)"
              fillOpacity={0.4}
              stroke="#3b82f6"
              strokeWidth={2}
              dot={{ fill: '#3b82f6', r: 4 }}
              activeDot={{ r: 8, onClick: (e, payload) => onBarClick?.(payload) }}
            />
          </AreaChart>
        );
      case 'line':
      default:
        return (
          <LineChart
            accessibilityLayer
            data={data}
            margin={{
              left: 12,
              right: 12,
            }}
          >
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="month"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={value => value.slice(0, 3)}
              interval={0}
            />
            <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
            <Line
              dataKey="sales"
              type="monotone"
              stroke="#2563eb"
              strokeWidth={3}
              dot={{ fill: '#2563eb', r: 4 }}
              activeDot={{ r: 8, onClick: (e, payload) => onBarClick?.(payload) }}
            />
          </LineChart>
        );
    }
  };

  return (
    <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-cyan-50 backdrop-blur-sm overflow-hidden">
      <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-blue-400 to-cyan-400 opacity-10 rounded-full -mr-20 -mt-20" />
      <CardHeader className="relative">
        <CardTitle className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500">
            <TrendingUp className="h-4 w-4 text-white" />
          </div>
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="relative">
        <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
          {renderChart()}
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
