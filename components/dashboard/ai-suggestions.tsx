import { RefreshCw, Sparkles } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

interface AISuggestionsProps {
  suggestions?: {
    title: string
    content: string
  }[] | null
  onRefresh?: () => void
  isLoading?: boolean
}

export function AISuggestions({ suggestions, onRefresh, isLoading }: AISuggestionsProps) {
  return (
    <Card className="h-full border-0 shadow-lg bg-gradient-to-br from-purple-50 to-pink-50 backdrop-blur-sm overflow-hidden">
      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-purple-400 to-pink-400 opacity-10 rounded-full -mr-16 -mt-16" />
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative">
        <CardTitle className="text-base font-medium flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          AI Suggestions
        </CardTitle>
        {onRefresh && (
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-8 w-8 hover:bg-white/50" 
            onClick={onRefresh}
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span className="sr-only">Refresh AI Insights</span>
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4 pt-0 relative">
        {suggestions && suggestions.length > 0 ? (
          suggestions.map((suggestion, index) => (
            <div key={index} className="space-y-1 p-3 rounded-lg bg-white/60 backdrop-blur-sm border border-purple-100 hover:border-purple-200 transition-colors">
              <h4 className="font-semibold text-sm text-purple-900">{suggestion.title}</h4>
              <p className="text-sm text-gray-700 leading-relaxed">{suggestion.content}</p>
            </div>
          ))
        ) : (
          <div className="text-sm text-gray-500 text-center py-8">
            Generate a report to see AI insights.
          </div>
        )}
      </CardContent>
    </Card>
  )
}
