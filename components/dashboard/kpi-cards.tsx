import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { TrendingUp, TrendingDown, DollarSign, Users, ShoppingCart, BarChart3 } from 'lucide-react'

export interface KPICardData {
  title: string;
  value: string | number;
  change?: string;
  trend?: 'up' | 'down' | 'neutral';
}

interface KPICardsProps {
  cards?: KPICardData[];
}

const GRADIENT_COLORS = [
  'from-blue-500 to-cyan-500',
  'from-purple-500 to-pink-500',
  'from-orange-500 to-red-500',
  'from-green-500 to-emerald-500',
];

const ICONS = [DollarSign, BarChart3, Users, ShoppingCart];

export function KPICards({ cards }: KPICardsProps) {
  if (!cards || cards.length === 0) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">-</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">-</div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card, index) => {
        const Icon = ICONS[index % ICONS.length];
        const gradient = GRADIENT_COLORS[index % GRADIENT_COLORS.length];
        
        return (
          <Card key={index} className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 bg-white/80 backdrop-blur-sm overflow-hidden group">
            <div className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-br ${gradient} opacity-10 rounded-full -mr-8 -mt-8 group-hover:scale-110 transition-transform duration-300`} />
            <CardHeader className="pb-2 relative">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-gray-600">{card.title}</CardTitle>
                <div className={`p-2 rounded-lg bg-gradient-to-br ${gradient}`}>
                  <Icon className="h-4 w-4 text-white" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="relative">
              <div className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                {card.value}
              </div>
              {card.change && (
                <div className="flex items-center gap-1 mt-2">
                  {card.trend === 'up' && <TrendingUp className="h-3 w-3 text-green-600" />}
                  {card.trend === 'down' && <TrendingDown className="h-3 w-3 text-red-600" />}
                  <p className={`text-xs font-medium ${
                    card.trend === 'up' ? 'text-green-600' : 
                    card.trend === 'down' ? 'text-red-600' : 'text-gray-500'
                  }`}>
                    {card.change}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  )
}
