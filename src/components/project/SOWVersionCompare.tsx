import { useState } from 'react';
import { SOW_SECTIONS, type SOWVersion } from '@/hooks/useSOW';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { GitCompare, Plus, Minus, PenLine } from 'lucide-react';

interface Props {
  versions: SOWVersion[];
}

export default function SOWVersionCompare({ versions }: Props) {
  const [leftId, setLeftId] = useState<string>(versions[1]?.id || '');
  const [rightId, setRightId] = useState<string>(versions[0]?.id || '');

  const leftVersion = versions.find(v => v.id === leftId);
  const rightVersion = versions.find(v => v.id === rightId);

  if (versions.length < 2) {
    return (
      <div className="text-center py-8 text-sm text-muted-foreground">
        <GitCompare className="w-8 h-8 mx-auto mb-2 opacity-40" />
        Need at least 2 versions to compare
      </div>
    );
  }

  const allKeys = new Set([
    ...Object.keys(leftVersion?.content || {}),
    ...Object.keys(rightVersion?.content || {}),
  ]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <div className="flex-1 space-y-1">
          <Label className="text-xs">Left (older)</Label>
          <Select value={leftId} onValueChange={setLeftId}>
            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {versions.map(v => (
                <SelectItem key={v.id} value={v.id}>{v.version_number} — {new Date(v.created_at).toLocaleDateString()}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <GitCompare className="w-5 h-5 text-muted-foreground mt-5" />
        <div className="flex-1 space-y-1">
          <Label className="text-xs">Right (newer)</Label>
          <Select value={rightId} onValueChange={setRightId}>
            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {versions.map(v => (
                <SelectItem key={v.id} value={v.id}>{v.version_number} — {new Date(v.created_at).toLocaleDateString()}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {leftVersion && rightVersion && (
        <div className="space-y-3">
          {SOW_SECTIONS.map(section => {
            if (!allKeys.has(section.key)) return null;
            const leftText = leftVersion.content[section.key] || '';
            const rightText = rightVersion.content[section.key] || '';
            const isNew = !leftText && rightText;
            const isRemoved = leftText && !rightText;
            const isChanged = leftText && rightText && leftText !== rightText;
            const isUnchanged = leftText === rightText;

            if (isUnchanged && leftText) {
              return (
                <Card key={section.key} className="opacity-60">
                  <CardHeader className="py-2 px-4">
                    <CardTitle className="text-xs font-medium flex items-center gap-2">
                      {section.label}
                      <Badge variant="outline" className="text-[10px]">Unchanged</Badge>
                    </CardTitle>
                  </CardHeader>
                </Card>
              );
            }

            return (
              <Card key={section.key} className={isNew ? 'border-success/30' : isRemoved ? 'border-destructive/30' : isChanged ? 'border-warning/30' : ''}>
                <CardHeader className="py-2 px-4">
                  <CardTitle className="text-xs font-medium flex items-center gap-2">
                    {section.label}
                    {isNew && <Badge className="text-[10px] bg-success/10 text-success gap-1"><Plus className="w-2.5 h-2.5" /> Added</Badge>}
                    {isRemoved && <Badge className="text-[10px] bg-destructive/10 text-destructive gap-1"><Minus className="w-2.5 h-2.5" /> Removed</Badge>}
                    {isChanged && <Badge className="text-[10px] bg-warning/10 text-warning gap-1"><PenLine className="w-2.5 h-2.5" /> Modified</Badge>}
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-3 pt-0">
                  <div className="grid grid-cols-2 gap-3">
                    <div className={`p-2 rounded text-xs whitespace-pre-wrap ${isRemoved || isChanged ? 'bg-destructive/5 border border-destructive/10' : 'bg-muted/50'}`}>
                      {leftText || <span className="text-muted-foreground italic">Not present</span>}
                    </div>
                    <div className={`p-2 rounded text-xs whitespace-pre-wrap ${isNew || isChanged ? 'bg-success/5 border border-success/10' : 'bg-muted/50'}`}>
                      {rightText || <span className="text-muted-foreground italic">Not present</span>}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}

          {/* AI Impact Summary for the right version */}
          {rightVersion.ai_impact_summary && (
            <Card className="border-primary/30 bg-primary/5">
              <CardHeader className="py-2 px-4">
                <CardTitle className="text-xs font-medium">AI Impact Analysis for {rightVersion.version_number}</CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-3 pt-0 text-xs space-y-1">
                {rightVersion.ai_impact_summary.summary && <p>{rightVersion.ai_impact_summary.summary}</p>}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
