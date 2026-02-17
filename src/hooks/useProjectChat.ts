import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface ChatMessage {
  id: string;
  chat_group_id: string;
  sender_id: string;
  content: string | null;
  message_type: string;
  reply_to_id: string | null;
  is_edited: boolean;
  is_deleted: boolean;
  edited_at: string | null;
  created_at: string;
  sender?: { full_name: string; avatar_url: string | null; email: string | null };
  reply_to?: { content: string | null; sender_name: string } | null;
  attachments?: ChatAttachment[];
}

export interface ChatAttachment {
  id: string;
  message_id: string;
  file_name: string;
  file_type: string;
  file_size: number;
  storage_path: string;
  uploaded_by: string;
  created_at: string;
}

export function useProjectChat(projectId: string | undefined) {
  const { user, hasRole } = useAuth();
  const [chatGroupId, setChatGroupId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const channelRef = useRef<any>(null);

  // Get or create chat group
  useEffect(() => {
    if (!projectId || !user) return;
    const init = async () => {
      setLoading(true);
      // Check existing group
      const { data: group } = await supabase
        .from('chat_groups')
        .select('id, status')
        .eq('project_id', projectId)
        .eq('name', 'General')
        .maybeSingle();

      if (group) {
        setChatGroupId(group.id);
      } else {
        // Create default group
        const { data: newGroup, error } = await supabase
          .from('chat_groups')
          .insert({ project_id: projectId, name: 'General' })
          .select('id')
          .single();
        if (newGroup) setChatGroupId(newGroup.id);
      }
      setLoading(false);
    };
    init();
  }, [projectId, user]);

  // Fetch messages
  const fetchMessages = useCallback(async () => {
    if (!chatGroupId) return;
    const { data: msgs } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('chat_group_id', chatGroupId)
      .order('created_at', { ascending: true })
      .limit(200);

    if (!msgs) { setMessages([]); return; }

    // Fetch sender profiles
    const senderIds = [...new Set(msgs.map(m => m.sender_id))];
    const { data: profiles } = await supabase
      .from('profiles')
      .select('user_id, full_name, avatar_url, email')
      .in('user_id', senderIds);
    const profileMap = new Map((profiles || []).map(p => [p.user_id, p]));

    // Fetch reply targets
    const replyIds = msgs.filter(m => m.reply_to_id).map(m => m.reply_to_id!);
    let replyMap = new Map<string, { content: string | null; sender_name: string }>();
    if (replyIds.length > 0) {
      const { data: replies } = await supabase
        .from('chat_messages')
        .select('id, content, sender_id')
        .in('id', replyIds);
      (replies || []).forEach(r => {
        const sender = profileMap.get(r.sender_id);
        replyMap.set(r.id, { content: r.content, sender_name: sender?.full_name || 'Unknown' });
      });
    }

    // Fetch attachments
    const msgIds = msgs.map(m => m.id);
    const { data: attachments } = await supabase
      .from('chat_attachments')
      .select('*')
      .in('message_id', msgIds);
    const attachMap = new Map<string, ChatAttachment[]>();
    (attachments || []).forEach(a => {
      if (!attachMap.has(a.message_id)) attachMap.set(a.message_id, []);
      attachMap.get(a.message_id)!.push(a as ChatAttachment);
    });

    const enriched: ChatMessage[] = msgs.map(m => ({
      ...m,
      sender: profileMap.get(m.sender_id) || { full_name: 'Unknown', avatar_url: null, email: null },
      reply_to: m.reply_to_id ? replyMap.get(m.reply_to_id) || null : null,
      attachments: attachMap.get(m.id) || [],
    }));

    setMessages(enriched);
  }, [chatGroupId]);

  useEffect(() => { fetchMessages(); }, [fetchMessages]);

  // Realtime subscription
  useEffect(() => {
    if (!chatGroupId) return;
    channelRef.current = supabase
      .channel(`chat-${chatGroupId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'chat_messages',
        filter: `chat_group_id=eq.${chatGroupId}`,
      }, () => {
        fetchMessages();
      })
      .subscribe();

    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current);
    };
  }, [chatGroupId, fetchMessages]);

  // Send message
  const sendMessage = async (content: string, replyToId?: string, files?: File[]) => {
    if (!chatGroupId || !user) return;
    setSending(true);
    const hasFiles = files && files.length > 0;
    const msgType = hasFiles && !content.trim() ? 'file' : 'text';

    const { data: msg, error } = await supabase
      .from('chat_messages')
      .insert({
        chat_group_id: chatGroupId,
        sender_id: user.id,
        content: content.trim() || null,
        message_type: msgType,
        reply_to_id: replyToId || null,
      })
      .select()
      .single();

    if (error || !msg) { setSending(false); return; }

    // Upload attachments
    if (hasFiles) {
      for (const file of files!) {
        const path = `${user.id}/${chatGroupId}/${Date.now()}_${file.name}`;
        const { error: uploadErr } = await supabase.storage
          .from('chat-attachments')
          .upload(path, file);
        if (!uploadErr) {
          await supabase.from('chat_attachments').insert({
            message_id: msg.id,
            file_name: file.name,
            file_type: file.type,
            file_size: file.size,
            storage_path: path,
            uploaded_by: user.id,
          });
        }
      }
    }

    setSending(false);
  };

  // Edit message
  const editMessage = async (messageId: string, newContent: string) => {
    await supabase.from('chat_messages').update({
      content: newContent,
      is_edited: true,
      edited_at: new Date().toISOString(),
    }).eq('id', messageId);
  };

  // Delete message (soft delete)
  const deleteMessage = async (messageId: string) => {
    await supabase.from('chat_messages').update({
      is_deleted: true,
      content: null,
    }).eq('id', messageId);
  };

  // Search
  const filteredMessages = searchQuery
    ? messages.filter(m =>
        !m.is_deleted && m.content?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : messages;

  const isAdmin = hasRole?.('admin') || hasRole?.('manager');

  return {
    chatGroupId,
    messages: filteredMessages,
    loading,
    sending,
    searchQuery,
    setSearchQuery,
    sendMessage,
    editMessage,
    deleteMessage,
    isAdmin,
  };
}
