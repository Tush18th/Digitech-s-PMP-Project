import { useState, useEffect } from 'react';
import { Check, X, Clock, AlertCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface ShiftSwapRequest {
  id: string;
  from_employee_id: string;
  to_employee_id: string | null;
  shift_date: string;
  reason: string;
  status: string;
  created_at: string;
  profiles?: { full_name: string };
}

export default function ShiftSwapManager() {
  const { user, hasRole } = useAuth();
  const isManager = hasRole('manager') || hasRole('admin');
  const [requests, setRequests] = useState<ShiftSwapRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<ShiftSwapRequest | null>(null);
  const [actionDialogOpen, setActionDialogOpen] = useState(false);
  const [actionReason, setActionReason] = useState('');
  const [actionType, setActionType] = useState<'approve' | 'reject' | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchRequests = async () => {
    setLoading(true);
    let query = (supabase as any)
      .from('shift_swap_requests')
      .select('id, from_employee_id, to_employee_id, shift_date, reason, status, created_at')
      .order('created_at', { ascending: false });

    if (!isManager) {
      query = query.eq('from_employee_id', user?.id);
    }

    const { data, error } = await query;
    if (!error) {
      setRequests((data || []) as ShiftSwapRequest[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchRequests();
  }, [user, isManager]);

  const handleAction = async () => {
    if (!selectedRequest || !actionType) return;

    setSubmitting(true);
    const updateData: any = { status: actionType === 'approve' ? 'approved' : 'rejected' };
    if (actionReason) updateData.admin_notes = actionReason;

    const { error } = await (supabase as any)
      .from('shift_swap_requests')
      .update(updateData)
      .eq('id', selectedRequest.id);

    if (error) {
      toast.error(`Failed to ${actionType} swap request`);
    } else {
      toast.success(`Swap request ${actionType}ed`);
      setActionDialogOpen(false);
      setActionReason('');
      setActionType(null);
      setSelectedRequest(null);
      await fetchRequests();
    }
    setSubmitting(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-warning/10 text-warning border-warning/30';
      case 'approved': return 'bg-success/10 text-success border-success/30';
      case 'rejected': return 'bg-destructive/10 text-destructive border-destructive/30';
      default: return 'bg-muted text-muted-foreground border-border';
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-heading font-semibold text-foreground">
          {isManager ? 'Shift Swap Requests' : 'My Swap Requests'}
        </h2>
        <div className="text-sm text-muted-foreground">
          {requests.length} {requests.length === 1 ? 'request' : 'requests'}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-8 text-muted-foreground">Loading...</div>
      ) : requests.length === 0 ? (
        <Card className="p-8 text-center">
          <AlertCircle className="w-8 h-8 text-muted-foreground mx-auto mb-2 opacity-50" />
          <p className="text-muted-foreground">
            {isManager ? 'No pending swap requests' : 'You have no swap requests'}
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {requests.map(request => (
            <Card key={request.id} className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={getStatusColor(request.status)}>
                      {request.status}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="w-4 h-4" />
                    {format(new Date(request.shift_date), 'MMM d, yyyy')}
                  </div>
                  <p className="text-sm text-foreground">{request.reason}</p>
                  <p className="text-xs text-muted-foreground">
                    Requested {format(new Date(request.created_at), 'MMM d, yyyy p')}
                  </p>
                </div>

                {isManager && request.status === 'pending' && (
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-success hover:text-success hover:bg-success/10"
                      onClick={() => {
                        setSelectedRequest(request);
                        setActionType('approve');
                        setActionDialogOpen(true);
                      }}
                    >
                      <Check className="w-4 h-4 mr-1" /> Approve
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => {
                        setSelectedRequest(request);
                        setActionType('reject');
                        setActionDialogOpen(true);
                      }}
                    >
                      <X className="w-4 h-4 mr-1" /> Reject
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={actionDialogOpen} onOpenChange={setActionDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionType === 'approve' ? 'Approve' : 'Reject'} Shift Swap Request
            </DialogTitle>
          </DialogHeader>
          {selectedRequest && (
            <div className="space-y-4 mt-4">
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-xs text-muted-foreground mt-1">
                  {format(new Date(selectedRequest.shift_date), 'MMM d, yyyy')}
                </p>
              </div>
              <div className="space-y-2">
                <Label>Notes {actionType === 'approve' ? '(optional)' : '(required for rejection)'}</Label>
                <Textarea
                  value={actionReason}
                  onChange={e => setActionReason(e.target.value)}
                  placeholder={actionType === 'reject' ? 'Explain why you are rejecting...' : 'Add notes (optional)...'}
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setActionDialogOpen(false)}>Cancel</Button>
                <Button
                  onClick={handleAction}
                  disabled={submitting || (actionType === 'reject' && !actionReason.trim())}
                  className={actionType === 'approve' ? 'bg-success hover:bg-success/90' : 'bg-destructive hover:bg-destructive/90'}
                >
                  {submitting ? 'Processing...' : actionType === 'approve' ? 'Approve' : 'Reject'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
