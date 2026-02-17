import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Upload, FileText, FileSpreadsheet, File, Download, Trash2, Loader2, Eye } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { toast } from 'sonner';

interface Attachment {
  id: string;
  sow_id: string;
  file_name: string;
  file_type: string;
  file_size: number;
  storage_path: string;
  uploaded_by: string;
  created_at: string;
}

interface Props {
  sowId: string;
  canManage: boolean;
}

const FILE_ICONS: Record<string, typeof FileText> = {
  'application/pdf': FileText,
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': FileText,
  'application/msword': FileText,
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': FileSpreadsheet,
  'application/vnd.ms-excel': FileSpreadsheet,
};

const ACCEPTED_TYPES = '.pdf,.doc,.docx,.xls,.xlsx';

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileExtension(name: string): string {
  return name.split('.').pop()?.toUpperCase() || 'FILE';
}

export default function SOWAttachments({ sowId, canManage }: Props) {
  const { user } = useAuth();
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [profiles, setProfiles] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const fetchAttachments = useCallback(async () => {
    const { data } = await supabase
      .from('sow_attachments')
      .select('*')
      .eq('sow_id', sowId)
      .order('created_at', { ascending: false });
    const items = (data as unknown as Attachment[]) || [];
    setAttachments(items);

    const userIds = [...new Set(items.map(a => a.uploaded_by))];
    if (userIds.length > 0) {
      const { data: profs } = await supabase
        .from('profiles')
        .select('user_id, full_name')
        .in('user_id', userIds);
      const map: Record<string, string> = {};
      (profs || []).forEach((p: any) => { map[p.user_id] = p.full_name; });
      setProfiles(map);
    }
    setLoading(false);
  }, [sowId]);

  useEffect(() => { fetchAttachments(); }, [fetchAttachments]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    const maxSize = 20 * 1024 * 1024; // 20MB
    if (file.size > maxSize) {
      toast.error('File size must be under 20MB');
      return;
    }

    setUploading(true);
    const ext = file.name.split('.').pop();
    const storagePath = `${sowId}/${Date.now()}_${file.name}`;

    const { error: uploadError } = await supabase.storage
      .from('sow-documents')
      .upload(storagePath, file);

    if (uploadError) {
      toast.error(`Upload failed: ${uploadError.message}`);
      setUploading(false);
      return;
    }

    const { error: dbError } = await supabase.from('sow_attachments').insert({
      sow_id: sowId,
      file_name: file.name,
      file_type: file.type || `application/${ext}`,
      file_size: file.size,
      storage_path: storagePath,
      uploaded_by: user.id,
    });

    if (dbError) {
      toast.error(`Failed to save attachment: ${dbError.message}`);
      setUploading(false);
      return;
    }

    await supabase.from('sow_activity').insert({
      sow_id: sowId,
      action: 'file_uploaded',
      detail: `File uploaded: ${file.name}`,
      user_id: user.id,
    });

    toast.success('File uploaded');
    setUploading(false);
    e.target.value = '';
    fetchAttachments();
  };

  const handleDownload = async (attachment: Attachment) => {
    const { data, error } = await supabase.storage
      .from('sow-documents')
      .createSignedUrl(attachment.storage_path, 300);

    if (error || !data?.signedUrl) {
      toast.error('Failed to generate download link');
      return;
    }

    const a = document.createElement('a');
    a.href = data.signedUrl;
    a.download = attachment.file_name;
    a.click();
  };

  const handlePreview = async (attachment: Attachment) => {
    if (!attachment.file_type.includes('pdf')) {
      handleDownload(attachment);
      return;
    }

    const { data, error } = await supabase.storage
      .from('sow-documents')
      .createSignedUrl(attachment.storage_path, 300);

    if (error || !data?.signedUrl) {
      toast.error('Failed to generate preview link');
      return;
    }
    setPreviewUrl(data.signedUrl);
  };

  const handleDelete = async () => {
    if (!deleteId || !user) return;
    const attachment = attachments.find(a => a.id === deleteId);
    if (!attachment) return;

    await supabase.storage.from('sow-documents').remove([attachment.storage_path]);
    const { error } = await supabase.from('sow_attachments').delete().eq('id', deleteId);
    if (error) { toast.error('Failed to delete'); return; }

    await supabase.from('sow_activity').insert({
      sow_id: sowId,
      action: 'file_removed',
      detail: `File removed: ${attachment.file_name}`,
      user_id: user.id,
    });

    setDeleteId(null);
    toast.success('File removed');
    fetchAttachments();
  };

  if (loading) return <div className="text-xs text-muted-foreground py-4 text-center">Loading attachments...</div>;

  return (
    <div className="space-y-3">
      {canManage && (
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="gap-1.5 text-xs relative" disabled={uploading}>
            {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            {uploading ? 'Uploading...' : 'Upload Document'}
            <input
              type="file"
              accept={ACCEPTED_TYPES}
              onChange={handleUpload}
              className="absolute inset-0 opacity-0 cursor-pointer"
              disabled={uploading}
            />
          </Button>
          <span className="text-[10px] text-muted-foreground">Supports PDF, Word, Excel (max 20MB)</span>
        </div>
      )}

      {attachments.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-6">No documents attached</p>
      ) : (
        <div className="space-y-2">
          {attachments.map(att => {
            const Icon = FILE_ICONS[att.file_type] || File;
            return (
              <Card key={att.id}>
                <CardContent className="p-3 flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{att.file_name}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <Badge variant="outline" className="text-[10px]">{getFileExtension(att.file_name)}</Badge>
                      <span className="text-[10px] text-muted-foreground">{formatFileSize(att.file_size)}</span>
                      <span className="text-[10px] text-muted-foreground">by {profiles[att.uploaded_by] || 'Unknown'}</span>
                      <span className="text-[10px] text-muted-foreground">{new Date(att.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {att.file_type.includes('pdf') && (
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handlePreview(att)} title="Preview">
                        <Eye className="w-3.5 h-3.5" />
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDownload(att)} title="Download">
                      <Download className="w-3.5 h-3.5" />
                    </Button>
                    {canManage && (
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDeleteId(att.id)} title="Delete">
                        <Trash2 className="w-3.5 h-3.5 text-destructive" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* PDF Preview Modal */}
      {previewUrl && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setPreviewUrl(null)}>
          <div className="bg-card border border-border rounded-xl shadow-xl w-full max-w-4xl h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-3 border-b border-border">
              <span className="text-sm font-medium text-foreground">PDF Preview</span>
              <Button variant="ghost" size="sm" onClick={() => setPreviewUrl(null)}>Close</Button>
            </div>
            <iframe src={previewUrl} className="flex-1 w-full rounded-b-xl" title="PDF Preview" />
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={open => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Document?</AlertDialogTitle>
            <AlertDialogDescription>This will permanently remove this document from the SOW.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={handleDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
