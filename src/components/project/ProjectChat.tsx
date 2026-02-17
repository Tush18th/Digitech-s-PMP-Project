import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  Send, Paperclip, Smile, Search, Reply, Pencil, Trash2,
  X, Download, FileText, Image as ImageIcon, File, Loader2,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useProjectChat, type ChatMessage } from '@/hooks/useProjectChat';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import { format, isToday, isYesterday } from 'date-fns';

const EMOJI_LIST = ['😀', '😂', '❤️', '👍', '👎', '🎉', '🔥', '👀', '✅', '❌', '💡', '🚀', '⭐', '🙏', '💪', '🤔'];

const FILE_ICONS: Record<string, typeof FileText> = {
  'application/pdf': FileText,
  'image/': ImageIcon,
};

function getFileIcon(type: string) {
  if (type.startsWith('image/')) return ImageIcon;
  if (type === 'application/pdf') return FileText;
  return File;
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / 1048576).toFixed(1)}MB`;
}

function groupMessagesByDate(messages: ChatMessage[]) {
  const groups: { date: string; label: string; messages: ChatMessage[] }[] = [];
  let currentDate = '';

  messages.forEach(msg => {
    const msgDate = new Date(msg.created_at);
    const dateStr = format(msgDate, 'yyyy-MM-dd');
    if (dateStr !== currentDate) {
      currentDate = dateStr;
      let label = format(msgDate, 'MMMM d, yyyy');
      if (isToday(msgDate)) label = 'Today';
      else if (isYesterday(msgDate)) label = 'Yesterday';
      groups.push({ date: dateStr, label, messages: [] });
    }
    groups[groups.length - 1].messages.push(msg);
  });

  return groups;
}

interface Props {
  projectId: string;
  projectStatus: string;
}

export default function ProjectChat({ projectId, projectStatus }: Props) {
  const { user } = useAuth();
  const {
    messages, loading, sending, searchQuery, setSearchQuery,
    sendMessage, editMessage, deleteMessage, isAdmin,
  } = useProjectChat(projectId);

  const [input, setInput] = useState('');
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [editingMsg, setEditingMsg] = useState<ChatMessage | null>(null);
  const [editText, setEditText] = useState('');
  const [showEmojis, setShowEmojis] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const emojiRef = useRef<HTMLDivElement>(null);

  const isReadOnly = projectStatus === 'archived';

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Close emoji picker on outside click
  useEffect(() => {
    if (!showEmojis) return;
    const handler = (e: MouseEvent) => {
      if (emojiRef.current && !emojiRef.current.contains(e.target as Node)) {
        setShowEmojis(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showEmojis]);

  const handleSend = async () => {
    if ((!input.trim() && files.length === 0) || isReadOnly) return;
    await sendMessage(input, replyTo?.id, files.length > 0 ? files : undefined);
    setInput('');
    setReplyTo(null);
    setFiles([]);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleEditSave = async () => {
    if (!editingMsg || !editText.trim()) return;
    await editMessage(editingMsg.id, editText);
    setEditingMsg(null);
    setEditText('');
    toast.success('Message updated');
  };

  const handleDelete = async (msg: ChatMessage) => {
    await deleteMessage(msg.id);
    toast.success('Message deleted');
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    const maxSize = 20 * 1024 * 1024; // 20MB
    const valid = selected.filter(f => {
      if (f.size > maxSize) { toast.error(`${f.name} exceeds 20MB limit`); return false; }
      return true;
    });
    setFiles(prev => [...prev, ...valid]);
    e.target.value = '';
  };

  const downloadAttachment = async (path: string, fileName: string) => {
    const { data, error } = await supabase.storage.from('chat-attachments').download(path);
    if (error || !data) { toast.error('Download failed'); return; }
    const url = URL.createObjectURL(data);
    const a = document.createElement('a');
    a.href = url; a.download = fileName; a.click();
    URL.revokeObjectURL(url);
  };

  const dateGroups = useMemo(() => groupMessagesByDate(messages), [messages]);

  if (loading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  }

  return (
    <div className="flex flex-col h-[calc(100vh-280px)] min-h-[400px] rounded-lg border border-border bg-card">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-border">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-foreground">💬 Project Chat</span>
          <span className="text-xs text-muted-foreground">({messages.length} messages)</span>
          {isReadOnly && <span className="text-[10px] bg-warning/10 text-warning px-2 py-0.5 rounded">Read-only (archived)</span>}
        </div>
        <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => setShowSearch(v => !v)}>
          <Search className="w-3.5 h-3.5" />
        </Button>
      </div>

      {/* Search bar */}
      {showSearch && (
        <div className="px-4 py-2 border-b border-border flex items-center gap-2">
          <Search className="w-3.5 h-3.5 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search messages..."
            className="h-7 text-xs"
            autoFocus
          />
          <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => { setShowSearch(false); setSearchQuery(''); }}>
            <X className="w-3.5 h-3.5" />
          </Button>
        </div>
      )}

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-1">
        {dateGroups.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <span className="text-3xl mb-2">💬</span>
            <p className="text-sm font-medium text-foreground">No messages yet</p>
            <p className="text-xs text-muted-foreground">Start a conversation with your team</p>
          </div>
        ) : (
          dateGroups.map(group => (
            <div key={group.date}>
              <div className="flex items-center gap-2 my-3">
                <div className="flex-1 h-px bg-border" />
                <span className="text-[10px] font-medium text-muted-foreground">{group.label}</span>
                <div className="flex-1 h-px bg-border" />
              </div>
              {group.messages.map(msg => (
                <MessageBubble
                  key={msg.id}
                  msg={msg}
                  isOwn={msg.sender_id === user?.id}
                  isAdmin={isAdmin ?? false}
                  onReply={() => { setReplyTo(msg); inputRef.current?.focus(); }}
                  onEdit={() => { setEditingMsg(msg); setEditText(msg.content || ''); }}
                  onDelete={() => handleDelete(msg)}
                  onDownload={downloadAttachment}
                  isReadOnly={isReadOnly}
                />
              ))}
            </div>
          ))
        )}
      </div>

      {/* Edit bar */}
      {editingMsg && (
        <div className="px-4 py-2 border-t border-border bg-muted/30 flex items-center gap-2">
          <Pencil className="w-3.5 h-3.5 text-primary" />
          <span className="text-xs text-muted-foreground flex-1 truncate">Editing: {editingMsg.content}</span>
          <Input
            value={editText}
            onChange={e => setEditText(e.target.value)}
            className="h-7 text-xs flex-1"
            onKeyDown={e => { if (e.key === 'Enter') handleEditSave(); }}
          />
          <Button size="sm" className="h-7 text-xs" onClick={handleEditSave}>Save</Button>
          <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => setEditingMsg(null)}>
            <X className="w-3.5 h-3.5" />
          </Button>
        </div>
      )}

      {/* Reply bar */}
      {replyTo && !editingMsg && (
        <div className="px-4 py-1.5 border-t border-border bg-muted/30 flex items-center gap-2">
          <Reply className="w-3.5 h-3.5 text-primary" />
          <span className="text-xs text-muted-foreground flex-1 truncate">
            Replying to <strong>{replyTo.sender?.full_name}</strong>: {replyTo.content}
          </span>
          <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => setReplyTo(null)}>
            <X className="w-3 h-3" />
          </Button>
        </div>
      )}

      {/* File preview */}
      {files.length > 0 && (
        <div className="px-4 py-1.5 border-t border-border flex items-center gap-2 flex-wrap">
          {files.map((f, i) => (
            <div key={i} className="flex items-center gap-1 bg-muted rounded px-2 py-0.5 text-xs">
              <Paperclip className="w-3 h-3" />
              <span className="truncate max-w-[120px]">{f.name}</span>
              <button onClick={() => setFiles(prev => prev.filter((_, j) => j !== i))} className="ml-1">
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Input area */}
      {!isReadOnly && !editingMsg && (
        <div className="px-4 py-2 border-t border-border flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={handleFileSelect}
            accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.zip,.mp4"
          />
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => fileInputRef.current?.click()}>
            <Paperclip className="w-4 h-4 text-muted-foreground" />
          </Button>

          <div className="relative" ref={emojiRef}>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => setShowEmojis(v => !v)}>
              <Smile className="w-4 h-4 text-muted-foreground" />
            </Button>
            {showEmojis && (
              <div className="absolute bottom-10 left-0 bg-popover border border-border rounded-lg shadow-lg p-2 grid grid-cols-8 gap-1 z-50">
                {EMOJI_LIST.map(e => (
                  <button
                    key={e}
                    className="w-7 h-7 flex items-center justify-center hover:bg-muted rounded text-sm"
                    onClick={() => { setInput(prev => prev + e); setShowEmojis(false); inputRef.current?.focus(); }}
                  >
                    {e}
                  </button>
                ))}
              </div>
            )}
          </div>

          <Input
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            className="h-8 text-sm flex-1"
          />
          <Button
            size="sm"
            className="h-8 gap-1 text-xs"
            onClick={handleSend}
            disabled={sending || (!input.trim() && files.length === 0)}
          >
            {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            Send
          </Button>
        </div>
      )}
    </div>
  );
}

// --- Signed Image Component for private bucket ---
function SignedImage({ storagePath, fileName, onDownload }: { storagePath: string; fileName: string; onDownload: (path: string, name: string) => void }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    supabase.storage.from('chat-attachments').createSignedUrl(storagePath, 3600).then(({ data }) => {
      if (!cancelled && data?.signedUrl) setUrl(data.signedUrl);
    });
    return () => { cancelled = true; };
  }, [storagePath]);

  if (!url) return <div className="w-[250px] h-[150px] rounded mt-1 bg-muted animate-pulse" />;
  return (
    <img
      src={url}
      alt={fileName}
      className="max-w-[250px] rounded mt-1 cursor-pointer"
      onClick={() => onDownload(storagePath, fileName)}
    />
  );
}

// --- Message Bubble Component ---
interface BubbleProps {
  msg: ChatMessage;
  isOwn: boolean;
  isAdmin: boolean;
  onReply: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onDownload: (path: string, name: string) => void;
  isReadOnly: boolean;
}

function MessageBubble({ msg, isOwn, isAdmin, onReply, onEdit, onDelete, onDownload, isReadOnly }: BubbleProps) {
  const initials = (msg.sender?.full_name || '?').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  const time = format(new Date(msg.created_at), 'h:mm a');

  // Check if edit is within 10 minutes
  const canEdit = isOwn && !msg.is_deleted && (Date.now() - new Date(msg.created_at).getTime()) < 600000;
  const canDelete = (isOwn || isAdmin) && !msg.is_deleted;

  if (msg.is_deleted) {
    return (
      <div className="flex items-center gap-2 py-1 opacity-50">
        <Avatar className="w-6 h-6">
          <AvatarFallback className="text-[10px] bg-muted">{initials}</AvatarFallback>
        </Avatar>
        <span className="text-xs italic text-muted-foreground">This message was deleted</span>
        <span className="text-[10px] text-muted-foreground">{time}</span>
      </div>
    );
  }

  return (
    <div className={`group flex gap-2 py-1.5 ${isOwn ? 'flex-row-reverse' : ''}`}>
      <Avatar className="w-7 h-7 shrink-0 mt-0.5">
        <AvatarFallback className="text-[10px] bg-primary/10 text-primary">{initials}</AvatarFallback>
      </Avatar>
      <div className={`max-w-[70%] ${isOwn ? 'items-end' : 'items-start'} flex flex-col`}>
        <div className="flex items-center gap-1.5 mb-0.5">
          <span className="text-xs font-medium text-foreground">{msg.sender?.full_name}</span>
          <span className="text-[10px] text-muted-foreground">{time}</span>
          {msg.is_edited && <span className="text-[10px] italic text-muted-foreground">(edited)</span>}
        </div>

        {/* Reply reference */}
        {msg.reply_to && (
          <div className="mb-1 px-2 py-1 rounded bg-muted/50 border-l-2 border-primary/30 text-[11px]">
            <span className="font-medium text-primary">{msg.reply_to.sender_name}</span>
            <p className="text-muted-foreground truncate">{msg.reply_to.content}</p>
          </div>
        )}

        {/* Content */}
        <div className={`rounded-lg px-3 py-1.5 text-sm ${isOwn ? 'bg-primary/10 text-foreground' : 'bg-muted/50 text-foreground'}`}>
          {msg.content && <p className="whitespace-pre-wrap break-words">{msg.content}</p>}

          {/* Attachments */}
          {msg.attachments && msg.attachments.length > 0 && (
            <div className="mt-1.5 space-y-1">
              {msg.attachments.map(att => {
                const Icon = getFileIcon(att.file_type);
                const isImage = att.file_type.startsWith('image/');
                return (
                  <div key={att.id}>
                    {isImage && (
                      <SignedImage storagePath={att.storage_path} fileName={att.file_name} onDownload={onDownload} />
                    )}
                    <div
                      className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer mt-0.5"
                      onClick={() => onDownload(att.storage_path, att.file_name)}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span className="truncate max-w-[180px]">{att.file_name}</span>
                      <span className="text-[10px]">({formatFileSize(att.file_size)})</span>
                      <Download className="w-3 h-3 ml-1" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Actions */}
        {!isReadOnly && (canEdit || canDelete) && (
          <div className="flex items-center gap-0.5 mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button variant="ghost" size="sm" className="h-5 w-5 p-0" onClick={onReply} title="Reply">
              <Reply className="w-3 h-3" />
            </Button>
            {canEdit && (
              <Button variant="ghost" size="sm" className="h-5 w-5 p-0" onClick={onEdit} title="Edit">
                <Pencil className="w-3 h-3" />
              </Button>
            )}
            {canDelete && (
              <Button variant="ghost" size="sm" className="h-5 w-5 p-0 text-destructive" onClick={onDelete} title="Delete">
                <Trash2 className="w-3 h-3" />
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
