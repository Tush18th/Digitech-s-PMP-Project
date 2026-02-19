import { useState, useEffect, useCallback } from 'react';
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

  // Mock init
  useEffect(() => {
    if (!projectId || !user) return;
    setLoading(true);
    setTimeout(() => {
      setChatGroupId('mock-group-id');
      setLoading(false);
    }, 500);
  }, [projectId, user]);

  // Mock fetch messages
  const fetchMessages = useCallback(async () => {
    if (!chatGroupId) return;
    // Mock data
    setMessages([]);
  }, [chatGroupId]);

  useEffect(() => { fetchMessages(); }, [fetchMessages]);

  // Send message
  const sendMessage = async (content: string, replyToId?: string, files?: File[]) => {
    if (!chatGroupId || !user) return;
    setSending(true);

    // Mock send
    const newMessage: ChatMessage = {
      id: crypto.randomUUID(),
      chat_group_id: chatGroupId,
      sender_id: user.id,
      content,
      message_type: files?.length ? 'file' : 'text',
      reply_to_id: replyToId || null,
      is_edited: false,
      is_deleted: false,
      edited_at: null,
      created_at: new Date().toISOString(),
      sender: { full_name: 'Mock User', avatar_url: null, email: 'user@example.com' },
      attachments: []
    };

    setMessages(prev => [...prev, newMessage]);
    setSending(false);
  };

  // Edit message
  const editMessage = async (messageId: string, newContent: string) => {
    setMessages(prev => prev.map(m => m.id === messageId ? { ...m, content: newContent, is_edited: true } : m));
  };

  // Delete message (soft delete)
  const deleteMessage = async (messageId: string) => {
    setMessages(prev => prev.filter(m => m.id !== messageId));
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
