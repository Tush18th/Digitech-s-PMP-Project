import { SOW_SECTIONS, type SOWVersion } from '@/hooks/useSOW';
import DOMPurify from 'dompurify';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

interface Props {
  title: string;
  clientName: string;
  projectName: string;
  status: string;
  version: SOWVersion | null;
  effectiveDate: string | null;
}

export default function SOWDocumentView({ title, clientName, projectName, status, version, effectiveDate }: Props) {
  const content = (version?.content || {}) as Record<string, string>;
  const hasContent = Object.keys(content).some(k => content[k]);

  if (!hasContent) {
    return (
      <div className="text-center py-16 text-muted-foreground text-sm">
        No content available to display.
      </div>
    );
  }

  return (
    <ScrollArea className="h-[calc(100vh-260px)]">
      <div className="max-w-[800px] mx-auto bg-card border border-border rounded-xl shadow-sm">
        {/* Document Header */}
        <div className="px-10 pt-10 pb-6 border-b border-border">
          <div className="text-center space-y-2">
            <h1 className="text-2xl font-heading font-bold text-foreground tracking-tight">
              {title}
            </h1>
            <p className="text-sm text-muted-foreground">{projectName}</p>
            {clientName && (
              <p className="text-sm text-muted-foreground">
                Prepared for: <span className="font-medium text-foreground">{clientName}</span>
              </p>
            )}
            <div className="flex items-center justify-center gap-3 pt-2">
              <Badge variant="outline" className="text-xs capitalize">
                {status.replace('_', ' ')}
              </Badge>
              {version && (
                <span className="text-xs text-muted-foreground">{version.version_number}</span>
              )}
              {effectiveDate && (
                <span className="text-xs text-muted-foreground">
                  Effective: {new Date(effectiveDate).toLocaleDateString()}
                </span>
              )}
              {version && (
                <span className="text-xs text-muted-foreground">
                  Last updated: {new Date(version.created_at).toLocaleDateString()}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Document Body */}
        <div className="px-10 py-8 space-y-8">
          {SOW_SECTIONS.map((section, idx) => {
            const sectionContent = content[section.key];
            if (!sectionContent) return null;

            return (
              <div key={section.key}>
                {idx > 0 && <Separator className="mb-8" />}
                <div className="space-y-3">
                  <h2 className="text-lg font-heading font-semibold text-foreground tracking-tight">
                    {idx + 1}. {section.label}
                  </h2>
                  <div
                    className="prose prose-sm max-w-none dark:prose-invert text-foreground/90 leading-relaxed
                      [&_p]:mb-3 [&_ul]:mb-3 [&_ol]:mb-3 [&_li]:mb-1
                      [&_h3]:text-base [&_h3]:font-semibold [&_h3]:mt-4 [&_h3]:mb-2
                      [&_table]:border-collapse [&_table]:w-full [&_table]:my-3
                      [&_th]:border [&_th]:border-border [&_th]:px-3 [&_th]:py-2 [&_th]:bg-muted/50 [&_th]:text-left [&_th]:text-xs [&_th]:font-medium
                      [&_td]:border [&_td]:border-border [&_td]:px-3 [&_td]:py-2 [&_td]:text-sm"
                    dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(sectionContent) }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Document Footer */}
        <div className="px-10 py-4 border-t border-border text-center">
          <p className="text-[10px] text-muted-foreground">
            This document is confidential and intended for authorized personnel only.
          </p>
          {version && (
            <p className="text-[10px] text-muted-foreground mt-1">
              {version.version_number} • Generated {new Date().toLocaleDateString()}
            </p>
          )}
        </div>
      </div>
    </ScrollArea>
  );
}
