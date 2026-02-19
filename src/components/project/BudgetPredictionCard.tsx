import { useState, useEffect } from 'react';
import { Brain, Loader2, AlertTriangle, TrendingUp, RefreshCw } from 'lucide-react';
// import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';

interface Prediction {
  id: string;
  predicted_final_cost: number;
  budget: number;
  overrun_percentage: number;
  overrun_likelihood: string;
  burn_rate_weekly: number;
  remaining_scope_hours: number;
  recommendations: string[];
  reason: string;
  created_at: string;
}

interface Props {
  projectId: string;
  budget: number | null;
  currency: string;
}

const likelihoodColors: Record<string, string> = {
  low: 'bg-success/10 text-success',
  medium: 'bg-warning/10 text-warning',
  high: 'bg-destructive/10 text-destructive',
  critical: 'bg-destructive text-destructive-foreground',
};

export default function BudgetPredictionCard({ projectId, budget, currency }: Props) {
  const { hasRole } = useAuth();
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const canGenerate = hasRole('admin') || hasRole('manager');

  useEffect(() => {
    // Mock: no prediction loaded by default
    setLoading(false);
  }, [projectId]);

  const generate = async () => {
    setGenerating(true);
    try {
      // Mock prediction data
      const mockPrediction: Prediction = {
        id: 'mock-pred-1',
        predicted_final_cost: budget ? budget * 1.12 : 50000,
        budget: budget || 50000,
        overrun_percentage: 12,
        overrun_likelihood: 'medium',
        burn_rate_weekly: budget ? budget / 20 : 2500,
        remaining_scope_hours: 80,
        recommendations: [
          'Review resource allocation for the next sprint',
          'Consider reducing scope for non-critical features',
          'Schedule a budget review meeting with stakeholders',
        ],
        reason: 'Based on current burn rate and remaining scope, the project is trending slightly over budget.',
        created_at: new Date().toISOString(),
      };
      setPrediction(mockPrediction);
      toast.success('Budget prediction generated');
    } catch (e: any) {
      toast.error(e.message || 'Failed to generate prediction');
    }
    setGenerating(false);
  };

  if (loading) return null;
  if (!budget || budget <= 0) return null;

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm flex items-center gap-2">
            <Brain className="w-4 h-4 text-primary" /> AI Budget Prediction
          </CardTitle>
          {canGenerate && (
            <Button variant="outline" size="sm" onClick={generate} disabled={generating} className="gap-1 text-xs">
              {generating ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
              {prediction ? 'Refresh' : 'Generate'}
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {!prediction ? (
          <p className="text-sm text-muted-foreground">
            No prediction yet. {canGenerate ? 'Click Generate to run AI analysis.' : 'Ask a project admin to generate one.'}
          </p>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Badge className={`${likelihoodColors[prediction.overrun_likelihood] || ''}`}>
                {prediction.overrun_likelihood} risk
              </Badge>
              <span className="text-xs text-muted-foreground">
                Generated {new Date(prediction.created_at).toLocaleDateString()}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <p className="text-xs text-muted-foreground">Predicted Cost</p>
                <p className="text-sm font-bold text-foreground">
                  {currency} {prediction.predicted_final_cost.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Budget</p>
                <p className="text-sm font-bold text-foreground">
                  {currency} {prediction.budget.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Overrun</p>
                <p className={`text-sm font-bold ${prediction.overrun_percentage > 0 ? 'text-destructive' : 'text-success'}`}>
                  {prediction.overrun_percentage > 0 ? '+' : ''}{prediction.overrun_percentage.toFixed(1)}%
                </p>
              </div>
            </div>

            {prediction.reason && (
              <p className="text-xs text-muted-foreground bg-muted/50 p-2 rounded">{prediction.reason}</p>
            )}

            {prediction.recommendations && (prediction.recommendations as string[]).length > 0 && (
              <div>
                <p className="text-xs font-medium text-foreground mb-1">AI Recommendations:</p>
                <ul className="space-y-0.5">
                  {(prediction.recommendations as string[]).map((r, i) => (
                    <li key={i} className="text-xs text-muted-foreground">• {r}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
